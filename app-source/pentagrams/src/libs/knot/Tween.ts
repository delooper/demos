// Positions between two stored animation frames, so that slow playback moves smoothly.
//
// Each circle meets the knot in the red point and four black points. Between frames the black points
// slide along the knot, and the circle is drawn through three of the five points. At a stored frame
// this gives back the stored circle.

import { vec3 } from "gl-matrix";
import { circleSign } from "./Sign";

type Curve = (param : number) => vec3;
type Frame = Frames[number];
type CircleData = Frame["circles"][number];
type Track = { circle : CircleData; params : number[] };    // params increase from 0 to 1
type Pair = { from : Track; slides : number[] };              // how far each point moves along the knot

const CurveSamples = 2000;
const MaxOffCircle = 0.01;      // how far a point may be from a circle and still belong to it
const MaxSlide = 0.05;          // how far along the knot a point may slide in one frame

// I created {circleRadLimit} number of circles at load, where each circle has major radius 2^((i-5)/10).
// This is because when we need to stretch the circles to certain major radius, the minor radius only gets streched
// at most 2^(1/5). 
export const circleRadLimit = 80;

export function radiusID(r : number) : number{
    return Math.max(0, Math.min(Math.floor(5*Math.log2(r)) + 10, circleRadLimit-1));
}

function distToCircle(p : vec3, c : CircleData) : number{
    const d = vec3.subtract(vec3.create(), p, c.center);
    const height = vec3.dot(d, c.normal)/vec3.length(c.normal);
    const inPlane = Math.sqrt(Math.max(0, vec3.squaredLength(d) - height*height));
    return Math.hypot(height, inPlane - c.radius);
}

function circleThrough(p : vec3, q : vec3, r : vec3) : CircleData | null{
    const a = vec3.subtract(vec3.create(), q, p);
    const b = vec3.subtract(vec3.create(), r, p);
    const n = vec3.cross(vec3.create(), a, b);
    const n2 = vec3.squaredLength(n);
    if(n2 < 1e-12){
        return null;
    }
    const offset = vec3.cross(vec3.create(), n, a);
    vec3.scale(offset, offset, vec3.squaredLength(b)/(2*n2));
    vec3.scaleAndAdd(offset, offset, vec3.cross(vec3.create(), b, n), vec3.squaredLength(a)/(2*n2));
    const radius = vec3.length(offset);
    return {
        center : vec3.add(vec3.create(), p, offset),
        normal : vec3.normalize(vec3.create(), n),
        radius,
        radID : radiusID(radius),
    };
}

export class Tween{

    private _frames : Frames;
    private _curve : Curve;
    private _samples : vec3[];
    private _last : { index : number; pairs : Pair[]; before : Track[]; after : Track[] } | null;

    private _ahead : { index : number; tracks : Track[] } | null;

    constructor(frames : Frames, curve : Curve){
        this._frames = frames;
        this._curve = curve;
        this._samples = [];
        for(let i = 0; i <= CurveSamples; i++){
            this._samples.push(curve(i/CurveSamples));
        }
        this._last = null;
        this._ahead = null;
        this.addSigns();
    }

    // Older files have no signs.
    private addSigns(){
        this._frames.forEach((frame, index) => {
            if(frame.circles.some((c) => c.sign === undefined)){
                for(const {circle, params} of this.tracks(index)){
                    circle.sign = params.length === 4 ? circleSign(this._curve, index/this._frames.length, params) : 0;
                }
            }
        });
    }

    // The frame at a position that need not be a whole number. The last frame runs into the first.
    public at(position : number) : Frame{
        const index = Math.floor(position);
        const f = position - index;
        if(f < 1e-6){
            return this._frames[index];
        }
        if(!this._last || this._last.index !== index){
            this._last = this.match(index);
        }

        const red = this._curve(position/this._frames.length);
        const frame : Frame = {redPoints : {position : red}, blackPoints : [], circles : []};
        const add = (circle : CircleData, points : vec3[]) => {
            frame.circles.push(circle);
            for(const p of points){
                frame.blackPoints.push({position : p});
            }
        };

        for(const {from, slides} of this._last.pairs){
            const points = from.params.map((t, i) => this._curve(t + f*slides[i]));
            const circle = this.circle(from, red, points);
            add(circle ? {...circle, sign : from.circle.sign} : from.circle, points);
        }
        // Circles that appear or vanish between the two frames stay put in the nearer one.
        for(const track of (f < 0.5 ? this._last.before : this._last.after)){
            add(track.circle, track.params.map((t) => this._curve(t)));
        }
        return frame;
    }

    // The choice of three points depends only on the stored frame, so the circle does not jump.
    private circle(from : Track, red : vec3, points : vec3[]) : CircleData | null{
        const start = from.params.map((t) => this._curve(t));
        const all = [red].concat(points);
        const initial = [this._curve(this._last!.index/this._frames.length)].concat(start);
        let best = [0, 1, 2], most = -1;
        for(let i = 0; i < 5; i++){
            for(let j = i + 1; j < 5; j++){
                for(let k = j + 1; k < 5; k++){
                    const a = vec3.subtract(vec3.create(), initial[j], initial[i]);
                    const b = vec3.subtract(vec3.create(), initial[k], initial[i]);
                    const area = vec3.length(vec3.cross(a, a, b));
                    if(area > most){
                        most = area;
                        best = [i, j, k];
                    }
                }
            }
        }
        return circleThrough(all[best[0]], all[best[1]], all[best[2]]);
    }

    private match(index : number){
        const next = (index + 1) % this._frames.length;
        // In normal playback the old "next" frame is the new current one.
        const before = this._ahead && this._ahead.index === index ? this._ahead.tracks : this.tracks(index);
        const after = this.tracks(next);
        this._ahead = {index : next, tracks : after};
        const candidates : { a : Track; b : Track; slides : number[]; largest : number }[] = [];
        for(const a of before){
            for(const b of after){
                // A circle keeps its sign as it moves.
                if(a.params.length !== 4 || b.params.length !== 4 || a.circle.sign !== b.circle.sign){
                    continue;
                }
                // A point that passes the start of the knot goes to the other end of the list.
                for(let shift = 0; shift < 4; shift++){
                    const slides = a.params.map((t, i) => {
                        const d = b.params[(i + shift) % 4] - t;
                        return d - Math.round(d);
                    });
                    const largest = Math.max(...slides.map(Math.abs));
                    if(largest < MaxSlide){
                        candidates.push({a, b, slides, largest});
                    }
                }
            }
        }
        candidates.sort((p, q) => p.largest - q.largest);

        const pairs : Pair[] = [];
        const used = new Set<Track>();
        for(const {a, b, slides} of candidates){
            if(!used.has(a) && !used.has(b)){
                used.add(a);
                used.add(b);
                pairs.push({from : a, slides});
            }
        }
        return {
            index, pairs,
            before : before.filter((t) => !used.has(t)),
            after : after.filter((t) => !used.has(t)),
        };
    }

    // The stored frames do not say which black points lie on which circle, so work it out.
    private tracks(index : number) : Track[]{
        const frame = this._frames[index];
        const params = frame.blackPoints.map((p) => this.paramOf(p.position));
        return frame.circles.map((circle) => ({
            circle,
            params : frame.blackPoints
                .map((p, i) => ({off : distToCircle(p.position, circle), t : params[i]}))
                .filter((x) => x.off < MaxOffCircle)
                .sort((x, y) => x.off - y.off)
                .slice(0, 4)
                .map((x) => x.t)
                .sort((x, y) => x - y),
        }));
    }

    // Position along the knot of a point that lies on it.
    private paramOf(p : vec3) : number{
        let nearest = 0, least = Infinity;
        for(let i = 0; i < CurveSamples; i++){
            const a = this._samples[i];
            const x = p[0] - a[0], y = p[1] - a[1], z = p[2] - a[2];
            const gap = x*x + y*y + z*z;
            if(gap < least){
                least = gap;
                nearest = i;
            }
        }

        // Then the closest place on the two segments that meet at that sample.
        let best = 0;
        least = Infinity;
        for(const i of [nearest === 0 ? CurveSamples - 1 : nearest - 1, nearest]){
            const a = this._samples[i];
            const d = vec3.subtract(vec3.create(), this._samples[i + 1], a);
            const s = Math.max(0, Math.min(1,
                vec3.dot(vec3.subtract(vec3.create(), p, a), d)/vec3.squaredLength(d)));
            const gap = vec3.squaredDistance(p, vec3.scaleAndAdd(vec3.create(), a, d, s));
            if(gap < least){
                least = gap;
                best = (i + s)/CurveSamples;
            }
        }
        return best;
    }
}
