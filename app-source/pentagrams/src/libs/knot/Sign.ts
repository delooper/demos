// The sign of a circle through five points of a knot, as it counts towards mu, the type-2 invariant.
//
// Fix the red point and let the other four move. The five points lie on a circle when inversion in
// the red point puts the other four on a line, which is four equations in four unknowns. The sign of a
// circle is the sign of the Jacobian determinant of those equations. It is the local degree of the map
// that takes a circle to its red point, so the signs add up to the same number at every red point.

import { vec3 } from "gl-matrix";

type Curve = (param : number) => vec3;

// gl-matrix makes single precision vectors, which are too coarse here, so these work on plain arrays.
const dot = (a : vec3, b : vec3) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
const add = (a : vec3, b : vec3, scale : number) : vec3 => [a[0] + scale*b[0], a[1] + scale*b[1], a[2] + scale*b[2]];
const unitCross = (a : vec3, b : vec3) : vec3 => {
    const c : vec3 = [a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0]];
    const length = Math.sqrt(dot(c, c));
    return [c[0]/length, c[1]/length, c[2]/length];
};

const Step = 1e-5;
const MaxRounds = 20;
const MostStep = 0.005;         // along the knot, in one round of Newton's method
const LeastGap = 0.0005;        // between two of the five points

// With this choice the trefoil counts +1 and the figure eight -1.
const Convention = -1;

// Row reduces four equations in four unknowns with a right-hand side. Returns the determinant and the
// solution.
function solve(m : number[][]) : { det : number; x : number[] }{
    let det = 1;
    for(let c = 0; c < 4; c++){
        let p = c;
        for(let r = c + 1; r < 4; r++){
            if(Math.abs(m[r][c]) > Math.abs(m[p][c])){
                p = r;
            }
        }
        if(m[p][c] === 0){
            return {det : 0, x : [0, 0, 0, 0]};
        }
        if(p !== c){
            [m[p], m[c]] = [m[c], m[p]];
            det = -det;
        }
        det *= m[c][c];
        for(let r = 0; r < 4; r++){
            if(r !== c){
                const f = m[r][c]/m[c][c];
                for(let k = c; k < 5; k++){
                    m[r][k] -= f*m[c][k];
                }
            }
        }
    }
    return {det, x : m.map((row, i) => row[4]/row[i])};
}

// The Jacobian of the four equations at a circle, solved for how fast the other points move when the
// red point moves at unit speed, and for the Newton step towards an exact circle. `red` and `others` are positions along the knot, from 0 to 1; the
// others are returned in the order in which the knot passes them after the red point.
function linearise(curve : Curve, red : number, others : number[]){
    const after = others.map((t) => (((t - red) % 1) + 1) % 1).sort((s, t) => s - t).map((t) => red + t);
    const invert = (pole : vec3, t : number) : vec3 => {
        const d = add(curve(t), pole, -1);
        return add([0, 0, 0], d, 1/dot(d, d));
    };
    const q = after.map((t) => invert(curve(red), t));

    // On a pentagram the second and third points go to the ends of the row of four. The equations say
    // how far the first and the last are off the line through those two.
    const line = add(q[2], q[1], -1);
    const e1 = unitCross(line, line[0]*line[0] < 0.4*dot(line, line) ? [1, 0, 0] : [0, 1, 0]);
    const e2 = unitCross(line, e1);
    const share = [0, 3].map((k) => dot(add(q[k], q[1], -1), line)/dot(line, line));
    const equations = (r : number, t : number[]) : number[] => {
        const pole = curve(r), p = t.map((x) => invert(pole, x)), values : number[] = [];
        [0, 3].forEach((k, i) => {
            const off = add(add(p[k], p[1], share[i] - 1), p[2], -share[i]);
            values.push(dot(off, e1), dot(off, e2));
        });
        return values;
    };

    const slope = (f : (h : number) => number[]) => {
        const up = f(Step), down = f(-Step);
        return up.map((v, i) => (v - down[i])/(2*Step));
    };
    const columns = after.map((_, k) => slope((h) => equations(red, after.map((t, i) => i === k ? t + h : t))));
    const solveFor = (right : number[]) => solve([0, 1, 2, 3].map((r) => columns.map((c) => c[r]).concat(right[r])));
    const {det, x} = solveFor(slope((h) => equations(red + h, after)).map((v) => -v));
    return {det, after, speeds : x, step : solveFor(equations(red, after).map((v) => -v)).x};
}

export function circleSign(curve : Curve, red : number, others : number[]) : number{
    return Convention*Math.sign(linearise(curve, red, others).det);
}

// Follows a circle while the red point moves by `shift`, and solves for the new circle exactly. Returns
// the other four points, or null if that fails.
export function followCircle(curve : Curve, red : number, others : number[], shift : number) : number[] | null{
    const start = linearise(curve, red, others);
    let t = start.after.map((x, i) => x + start.speeds[i]*shift);
    for(let round = 0; round < MaxRounds; round++){
        const all = [red + shift].concat(t, red + shift + 1);
        if(!all.every((x, i) => i === 0 || x - all[i - 1] > LeastGap)){
            return null;
        }
        const {after, step} = linearise(curve, red + shift, t);
        const largest = Math.max(...step.map(Math.abs));
        if(!(largest < Infinity)){
            return null;
        }
        const scale = Math.min(1, MostStep/largest);
        t = after.map((x, i) => x + scale*step[i]);
        if(largest < 1e-8){
            return t.map((x) => x - Math.floor(x));
        }
    }
    return null;
}
