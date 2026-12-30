// Jones polynomial of a closed polygon in space, used to compare a drawn diagram with the curve
// fitted to it. Equal polynomials do not prove that two knots are the same; different ones prove
// that they are not.

import { vec3 } from "gl-matrix";

type Poly = Map<number, number>;     // exponent of A -> coefficient
type PDCrossing = [number, number, number, number];

const MaxCrossings = 60;
const MaxStates = 20000;
const Views = 24;

function addScaled(target : Poly, p : Poly, shift : number, scale : number){
    p.forEach((c, e) => {
        const sum = (target.get(e + shift) || 0) + scale*c;
        if(sum === 0){
            target.delete(e + shift);
        }else{
            target.set(e + shift, sum);
        }
    });
}

// Multiplies by the value of a loop, -A^2 - A^-2.
function timesLoop(p : Poly) : Poly{
    const r : Poly = new Map();
    addScaled(r, p, 2, -1);
    addScaled(r, p, -2, -1);
    return r;
}

// Planar diagram code of the projection to the xy-plane. Crossings are [a, b, c, d], anticlockwise
// from the incoming lower strand.
function planarDiagram(points : vec3[]) : { crossings : PDCrossing[]; writhe : number } | null{
    const gauss = gaussCode(points);
    if(!gauss){
        return null;
    }
    const {hits, signs} = gauss;
    const arcs = hits.length;
    const incoming = signs.map(() => ({over : 0, under : 0}));
    hits.forEach((h, k) => {
        incoming[h.index][h.over ? "over" : "under"] = k;
    });
    const crossings = signs.map((sign, k) : PDCrossing => {
        const {over, under} = incoming[k];
        const overOut = (over + 1) % arcs, underOut = (under + 1) % arcs;
        return sign > 0 ? [under, overOut, underOut, over] : [under, over, underOut, overOut];
    });
    return {crossings, writhe : signs.reduce((s, x) => s + x, 0)};
}

// Crossings of the projection to the xy-plane, in the order in which the curve passes them.
function gaussCode(points : vec3[]) : { hits : { at : number; index : number; over : boolean }[]; signs : number[] } | null{
    const n = points.length;
    const hits : { at : number; index : number; over : boolean }[] = [];
    const signs : number[] = [];

    for(let i = 0; i < n; i++){
        const a = points[i], b = points[(i + 1) % n];
        const rx = b[0] - a[0], ry = b[1] - a[1];
        for(let j = i + 2; j < n; j++){
            if(i === 0 && j === n - 1){
                continue;
            }
            const c = points[j], d = points[(j + 1) % n];
            const sx = d[0] - c[0], sy = d[1] - c[1];
            const det = rx*sy - ry*sx;
            if(det === 0){
                continue;
            }
            const t = ((c[0] - a[0])*sy - (c[1] - a[1])*sx)/det;
            const u = ((c[0] - a[0])*ry - (c[1] - a[1])*rx)/det;
            if(t < 0 || t >= 1 || u < 0 || u >= 1){
                continue;
            }
            const iOver = a[2] + t*(b[2] - a[2]) > c[2] + u*(d[2] - c[2]);
            hits.push({at : i + t, index : signs.length, over : iOver});
            hits.push({at : j + u, index : signs.length, over : !iOver});
            signs.push((iOver ? det : -det) > 0 ? 1 : -1);
            if(signs.length > MaxCrossings){
                return null;
            }
        }
    }

    hits.sort((p, q) => p.at - q.at);
    return {hits, signs};
}

// The type-2 invariant, which is the z^2 coefficient of the Conway polynomial, by the formula of Polyak
// and Viro: add up the products of signs over pairs of crossings passed in the order
// A under, B over, A over, B under. Returns null if the projection is too complicated.
export function typeTwoInvariant(points : vec3[]) : number | null{
    const gauss = gaussCode(points);
    if(!gauss){
        return null;
    }
    const over : number[] = [], under : number[] = [];
    gauss.hits.forEach((h, k) => {(h.over ? over : under)[h.index] = k;});
    let sum = 0;
    gauss.signs.forEach((s, a) => {
        gauss.signs.forEach((t, b) => {
            if(under[a] < over[b] && over[b] < over[a] && over[a] < under[b]){
                sum += s*t;
            }
        });
    });
    return sum;
}

// Joins arc ends x and y in a partial matching. Returns true if that closes a loop.
function join(m : Map<number, number>, x : number, y : number) : boolean{
    if(x === y || m.get(x) === y){
        m.delete(x);
        m.delete(y);
        return true;
    }
    const farX = m.has(x) ? <number>m.get(x) : x;
    const farY = m.has(y) ? <number>m.get(y) : y;
    m.delete(x);
    m.delete(y);
    m.set(farX, farY);
    m.set(farY, farX);
    return false;
}

// Number of crossings seen along the z-axis.
function countCrossings(points : vec3[]) : number{
    const gauss = gaussCode(points);
    return gauss ? gauss.signs.length : Infinity;
}

// The same as jonesPolynomial, but looks at the curve from the side that shows the fewest crossings.
// Suits a curve that may be flat or tangled when seen along the z-axis.
export function jonesFromBestSide(points : vec3[]) : string | null{
    return jonesPolynomial(bestSide(points));
}

// Turns a curve so that few crossings show along the z-axis.
export function bestSide(points : vec3[]) : vec3[]{
    let best = points, least = Infinity;
    for(let k = 0; k < Views; k++){
        // Directions spread evenly over a half sphere; none of them is an axis of symmetry.
        const z = 1 - (k + 0.37)/Views, r = Math.sqrt(1 - z*z), a = 2.399963*k + 0.29;
        const w : vec3 = [r*Math.cos(a), r*Math.sin(a), z];
        const u = vec3.normalize(vec3.create(), vec3.cross(vec3.create(), [0.31, 0.95, 0.07], w));
        const v = vec3.cross(vec3.create(), w, u);
        const seen = points.map((p) : vec3 => [vec3.dot(p, u), vec3.dot(p, v), vec3.dot(p, w)]);
        const count = countCrossings(seen);
        if(count < least){
            least = count;
            best = seen;
        }
    }
    return best;
}

// Returns the polynomial as text, or null if the projection is too complicated to evaluate.
export function jonesPolynomial(points : vec3[]) : string | null{
    const pd = planarDiagram(points);
    if(!pd){
        return null;
    }

    type State = { ends : Map<number, number>; poly : Poly };
    let states : State[] = [{ends : new Map(), poly : new Map([[0, 1]])}];
    const remaining = pd.crossings.slice();
    const open = new Set<number>();

    while(remaining.length > 0){
        // Take the crossing with the most arcs already in play, to keep the state list short.
        let best = 0, bestCount = -1;
        remaining.forEach((x, k) => {
            const count = x.filter((arc) => open.has(arc)).length;
            if(count > bestCount){
                best = k;
                bestCount = count;
            }
        });
        const [a, b, c, d] = remaining.splice(best, 1)[0];
        for(const arc of [a, b, c, d]){
            if(!open.delete(arc)){
                open.add(arc);
            }
        }

        const merged : Map<string, State> = new Map();
        for(const s of states){
            for(const [p, q, shift] of [[[a, d], [b, c], -1], [[a, b], [c, d], 1]] as [number[], number[], number][]){
                const ends = new Map(s.ends);
                let poly = s.poly;
                if(join(ends, p[0], p[1])){
                    poly = timesLoop(poly);
                }
                if(join(ends, q[0], q[1])){
                    poly = timesLoop(poly);
                }
                const key = Array.from(ends).filter(([x, y]) => x < y).sort((u, v) => u[0] - v[0]).join(";");
                let target = merged.get(key);
                if(!target){
                    target = {ends, poly : new Map()};
                    merged.set(key, target);
                }
                addScaled(target.poly, poly, shift, 1);
            }
        }
        states = Array.from(merged.values());
        if(states.length > MaxStates){
            return null;
        }
    }

    // A diagram without crossings is a single loop.
    const bracket = pd.crossings.length === 0 ? timesLoop(states[0].poly) : states[0].poly;
    const result : Poly = new Map();
    addScaled(result, bracket, -3*pd.writhe, pd.writhe % 2 === 0 ? 1 : -1);
    return Array.from(result).sort((p, q) => p[0] - q[0]).map(([e, k]) => k + "A" + e).join(" ");
}
