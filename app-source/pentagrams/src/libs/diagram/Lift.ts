// From a knot diagram to a curve in space, and from a relaxed curve to the Fourier series that the
// circle finder works on.

import { vec3 } from "gl-matrix";
import { Diagram } from "./Diagram";
import { packDiagram, Layout } from "./CirclePacking";
import { EnergyFlow } from "./EnergyFlow";
import { jonesPolynomial, jonesFromBestSide } from "./KnotType";
import { FourierKnot } from "../knot/FourierKnot";

const SamplesPerCircle = 12;
const Bump = 0.6;               // height at a crossing, as a fraction of the radius of its circle
const CornerCounts = [160, 200, 260, 340, 440, 560];
const FinestCorners = 340;     // for the last stage
const FineRoom = 2.5;          // wanted room between strands at the end, in edges
const AdaptEvery = 5;           // steps between checks of the number of corners
// Room between strands, in edges. The energy only sees the corners, so strands closer than one edge
// could slip in between them.
const LeastRoom = 1;
const CoarsenRoom = 1.6;

const MinTerms = 6;
const MaxTerms = 32;
const Samples = 400;
// How far the Fourier curve may stray, as a fraction of the room between strands.
const Tolerance = 0.05;
const LooseTolerance = 0.4;

export type Fit = { terms : number; error : number; nodeArr : vec3[] };

// Follows the circles of a layout. In each circle the curve is a parabola between the points where it
// touches the previous and the next one, and at a crossing it bulges up or down.
export function liftLayout(layout : Layout) : vec3[]{
    const stops = layout.path.map((stop) => ({side : stop.side, ...layout.circles[stop.circle]}));
    const touch = stops.map((a, k) => {
        const b = stops[(k + 1) % stops.length], t = a.radius/(a.radius + b.radius);
        return {x : a.center.x + t*(b.center.x - a.center.x), y : a.center.y + t*(b.center.y - a.center.y)};
    });
    const points : vec3[] = [];
    stops.forEach(({center, radius, side}, k) => {
        const from = touch[(k + stops.length - 1) % stops.length], to = touch[k];
        for(let i = 0; i < SamplesPerCircle; i++){
            const t = i/SamplesPerCircle;
            const a = (1 - t)*(1 - t), b = 2*t*(1 - t), c = t*t;
            const height = side*Bump*radius*(1 - Math.cos(2*Math.PI*t))/2;
            points.push([a*from.x + b*center.x + c*to.x, a*from.y + b*center.y + c*to.y, height]);
        }
    });
    return points;
}

// The drawn diagram as a closed polygon in space, laid out by circle packing.
export function liftDiagram(diagram : Diagram) : vec3[]{
    if(diagram.crossings.length === 0){
        return diagram.vertices.map((p) : vec3 => [p.x, -p.y, 0]);
    }
    return liftLayout(packDiagram(diagram));
}

// A drawn knot on its way to a relaxed shape.
export class Relaxation{

    private _flow : EnergyFlow;
    private _jones : string;
    private _steps : number;
    private _stopped : boolean;
    private _refined : boolean;

    // Throws an error if the diagram is too complicated.
    constructor(diagram : Diagram){
        const points = liftDiagram(diagram);
        const jones = jonesPolynomial(points);
        if(jones === null){
            throw new Error("The diagram has too many crossings.");
        }
        this._jones = jones;
        this._steps = 0;
        this._stopped = false;
        this._refined = false;

        // Fewer corners make faster steps, so take the smallest number that suits the layout.
        let flow : EnergyFlow | null = null;
        for(const corners of CornerCounts){
            const next = new EnergyFlow(points, corners);
            if(jonesPolynomial(next.points) === jones){
                flow = next;
                if(flow.clearance() > LeastRoom*flow.edgeLength){
                    break;
                }
            }
        }
        if(!flow){
            throw new Error("Some strands are too close together.");
        }
        this._flow = flow;
    }

    get flow(){
        return this._flow;
    }

    get jones(){
        return this._jones;
    }

    get steps(){
        return this._steps;
    }

    get settled(){
        return this._stopped || this._flow.settled;
    }

    // Takes one step and returns how far the knot moved, as a fraction of its length.
    public advance() : number{
        if(!this._flow.advance()){
            this._stopped = true;
            return 0;
        }
        const moved = this._flow.moved;
        this._steps++;
        if(this._flow.settled){
            this.refine();
        }else if(this._steps % AdaptEvery === 0){
            this.adapt();
        }
        return moved;
    }

    public fit() : Fit | null{
        return fitCurve(this._flow.points, this._flow.clearance(), this._jones);
    }

    // Uses fewer corners once the strands have moved apart, and more if they come close.
    private adapt(){
        const edge = this._flow.edgeLength, room = this._flow.clearance();
        if(room < LeastRoom*edge){
            const finer = CornerCounts.find((c) => c > this._flow.corners);
            if(finer){
                this.change(finer);
            }
        }else if(!this._refined){
            const coarser = CornerCounts.find((c) => room > CoarsenRoom*this._flow.length/c);
            if(coarser && coarser < this._flow.corners){
                this.change(coarser);
            }
        }
    }

    private change(corners : number){
        const flow = new EnergyFlow(this._flow.points, corners);
        if(jonesFromBestSide(flow.points) === this._jones){
            this._flow = flow;
        }
    }

    // A knot with many crossings settles with its strands close together, compared to its edges. Then it
    // is given more corners, once, and has to settle again.
    private refine(){
        const room = this._flow.clearance();
        const corners = CornerCounts.find((c) => room > FineRoom*this._flow.length/c) || FinestCorners;
        if(!this._refined && corners > this._flow.corners){
            this._refined = true;
            this.change(Math.min(corners, FinestCorners));
        }
    }
}

// Finds the fewest Fourier terms that follow a curve closely and keep its Jones polynomial. If none do,
// takes the closest curve that is not too far off.
export function fitCurve(points : vec3[], clearance : number, jones : string) : Fit | null{
    let loose : Fit | null = null;
    const n = points.length;
    const center = points.reduce((s, p) => vec3.scaleAndAdd(s, s, p, 1/n), vec3.create());
    for(let terms = MinTerms; terms <= MaxTerms; terms++){
        const coef = FourierKnot.coefficients(points, terms);
        let worst = 0;
        points.forEach((p, i) => {
            // The coefficients start at the last point of the polygon.
            const q = FourierKnot.evaluate(coef, (i + 1)/n);
            const wanted = vec3.scale(vec3.create(), vec3.subtract(vec3.create(), p, center), coef.factor);
            worst = Math.max(worst, vec3.dist(q, wanted));
        });
        const error = worst/(clearance*coef.factor);
        if(error < (loose ? Math.max(Tolerance, 0.8*loose.error) : LooseTolerance)
            && jonesFromBestSide(FourierKnot.sample(coef, Samples)) === jones){
            const fit = {terms, error, nodeArr : points};
            if(error < Tolerance){
                return fit;
            }
            loose = fit;
        }
    }
    return loose;
}
