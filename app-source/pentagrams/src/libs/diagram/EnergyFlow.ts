// Gradient flow of O'Hara's knot energy with exponent 5/2 on a closed polygon with equal edges:
//
//     E = sum over pairs of corners of  l^2 (1/|x - y|^a - 1/d(x, y)^a) L^(a - 2),   a = 5/2,
//
// where l is the edge length, L the total length and d the distance along the knot. The last factor
// makes E independent of scale. L is kept fixed, so only the first term changes.
//
// The gradient of this energy behaves like a derivative of order a + 1, so plain descent would need
// tiny steps. Each step instead divides the k-th Fourier mode of the gradient by k^(a + 1), and moves
// only in directions that keep the edge lengths to first order.

import { vec3 } from "gl-matrix";

const Exponent = 2.5;
const Skip = 3;                 // corners this close along the knot do not interact
const LengthTolerance = 1e-7;
const SafeFraction = 0.9;
const MostMotion = 0.002;       // the furthest a corner moves in one step, as a fraction of the length
const Window = 30;              // steps to look back when deciding whether the knot has settled
const SettledDrop = 2e-4;       // relative energy drop over the window that counts as settled

// Distance between the segments that start at corners i and j.
function edgeDistance(x : Float64Array, n : number, i : number, j : number) : number{
    const a = 3*i, b = 3*((i + 1) % n), c = 3*j, d = 3*((j + 1) % n);
    const ux = x[b] - x[a], uy = x[b + 1] - x[a + 1], uz = x[b + 2] - x[a + 2];
    const vx = x[d] - x[c], vy = x[d + 1] - x[c + 1], vz = x[d + 2] - x[c + 2];
    const wx = x[a] - x[c], wy = x[a + 1] - x[c + 1], wz = x[a + 2] - x[c + 2];
    const uu = ux*ux + uy*uy + uz*uz, vv = vx*vx + vy*vy + vz*vz, uv = ux*vx + uy*vy + uz*vz;
    const uw = ux*wx + uy*wy + uz*wz, vw = vx*wx + vy*wy + vz*wz;
    const clamp = (t : number) => Math.max(0, Math.min(1, t));
    const det = uu*vv - uv*uv;
    let s = det > 1e-12*uu*vv ? clamp((uv*vw - vv*uw)/det) : 0;
    const t = clamp((uv*s + vw)/vv);
    s = clamp((uv*t - uw)/uu);
    return Math.hypot(wx + s*ux - t*vx, wy + s*uy - t*vy, wz + s*uz - t*vz);
}

function dot(a : Float64Array, b : Float64Array) : number{
    let sum = 0;
    for(let i = 0; i < a.length; i++){
        sum += a[i]*b[i];
    }
    return sum;
}

export class EnergyFlow{

    private _n : number;
    private _x : Float64Array;
    private _edge : number;             // the common edge length
    private _kernel : Float64Array;     // smooths a gradient, as a function of the corner offset
    private _edgeKernel : Float64Array; // its second difference, for the edge length equations
    private _raw : number;
    private _renormalising : number;
    private _step : number;
    private _steps : number;
    private _moved : number;
    private _history : number[];
    private _previous : { gradient : Float64Array; direction : Float64Array; size : number } | null;

    constructor(points : vec3[], corners : number){
        const n = corners;
        this._n = n;
        this._x = new Float64Array(3*n);
        resample(points, n).forEach((p, i) => {this._x.set([p[0], p[1], p[2]], 3*i);});

        let total = 0;
        for(let i = 0; i < n; i++){
            total += this.lengthOf(this._x, i);
        }
        this._edge = total/n;

        this._kernel = new Float64Array(n);
        for(let m = 0; m < n; m++){
            for(let k = 1; k < n; k++){
                this._kernel[m] += Math.cos(2*Math.PI*k*m/n)/Math.pow(Math.min(k, n - k), Exponent + 1);
            }
        }
        this._edgeKernel = this._kernel.map((p, m, all) => 2*p - all[(m + 1) % n] - all[(m + n - 1) % n]);

        this._renormalising = 0;
        for(let m = Skip + 1; m < n - Skip; m++){
            this._renormalising += n/2*Math.pow(Math.min(m, n - m)*this._edge, -Exponent);
        }
        this._raw = Infinity;
        this._step = -1;
        this._steps = 0;
        this._moved = 0;
        this._history = [];
        this._previous = null;

        // Resampling left the edges slightly unequal.
        const factor = this.factorise(this._x);
        if(factor){
            this.restoreLengths(this._x, this._x, factor);
        }
        this._raw = this.evaluate(this._x, null);
    }

    get energy(){
        return (this._raw - this._renormalising)*this._edge*this._edge*Math.pow(this.length, Exponent - 2);
    }

    // The share of each corner in the energy, scaled so that the average is the energy.
    get density() : Float64Array{
        const n = this._n, x = this._x, shares = new Float64Array(n);
        for(let i = 0; i < n; i++){
            for(let j = i + Skip + 1; j < Math.min(n, i + n - Skip); j++){
                const dx = x[3*i] - x[3*j], dy = x[3*i + 1] - x[3*j + 1], dz = x[3*i + 2] - x[3*j + 2];
                const d2 = dx*dx + dy*dy + dz*dz;
                const term = 1/(d2*Math.sqrt(Math.sqrt(d2)));
                shares[i] += term/2;
                shares[j] += term/2;
            }
        }
        const scale = n*this._edge*this._edge*Math.pow(this.length, Exponent - 2);
        return shares.map((s) => (s - this._renormalising/n)*scale);
    }

    get steps(){
        return this._steps;
    }

    // How far the last step moved the fastest corner, as a fraction of the length.
    get moved(){
        return this._moved/this.length;
    }

    get settled(){
        const last = this._history.length - 1;
        return last >= Window && this._history[last - Window] - this._history[last] < SettledDrop*this._history[last];
    }

    get length(){
        return this._n*this._edge;
    }

    get corners(){
        return this._n;
    }

    get edgeLength(){
        return this._edge;
    }

    get points() : vec3[]{
        return Array.from({length : this._n}, (_, i) : vec3 => [this._x[3*i], this._x[3*i + 1], this._x[3*i + 2]]);
    }

    // Smallest distance between two parts of the knot that are at least `apart` of the length from each
    // other along it.
    public clearance(apart : number = 0.05) : number{
        const n = this._n, x = this._x, gap = Math.max(Skip, Math.round(apart*n));
        let least = Infinity;
        for(let i = 0; i < n; i++){
            for(let j = i + gap + 1; j < n && j < i + n - gap; j++){
                const dx = x[3*i] - x[3*j], dy = x[3*i + 1] - x[3*j + 1], dz = x[3*i + 2] - x[3*j + 2];
                const reach = least + 2*this._edge;
                if(dx*dx + dy*dy + dz*dz < reach*reach){
                    least = Math.min(least, edgeDistance(x, n, i, j));
                }
            }
        }
        return least;
    }

    // Moves the knot downhill once. Returns false if no downhill step was found.
    public advance() : boolean{
        const n = this._n, x = this._x;
        const gradient = new Float64Array(3*n);
        this.evaluate(x, gradient);
        const factor = this.factorise(x);
        if(!factor){
            return false;
        }

        // The downhill direction P(g - C^T m), where P smooths, C is the derivative of the edge lengths,
        // and m is chosen so that C applied to the direction is zero.
        const downhill = this.smooth(gradient);
        this.correct(x, downhill, this.stretch(x, downhill), factor, -1);
        const size = dot(gradient, downhill);

        // Conjugate gradients (Polak and Ribiere): keep part of the previous direction.
        let direction = downhill.slice();
        if(this._previous){
            const {gradient : g, direction : d, size : was} = this._previous;
            const keep = Math.max(0, (size - dot(g, downhill))/was);
            for(let i = 0; i < 3*n; i++){
                direction[i] += keep*d[i];
            }
            this.correct(x, direction, this.stretch(x, direction), factor, -1);
            if(!(dot(gradient, direction) > 0.1*size)){
                direction = downhill;
            }
        }
        const slope = dot(gradient, direction);
        let fastest = 0;
        for(let i = 0; i < n; i++){
            fastest = Math.max(fastest, Math.hypot(direction[3*i], direction[3*i + 1], direction[3*i + 2]));
        }
        if(!(slope > 0) || !(fastest > 0)){
            return false;
        }

        if(this._step < 0){
            this._step = this._edge/fastest;
        }
        this._step = Math.min(this._step, MostMotion*this.length/fastest);
        for(let attempt = 0; attempt < 40; attempt++, this._step /= 2){
            const next = x.map((v, i) => v - this._step*direction[i]);
            if(!this.restoreLengths(next, x, factor)){
                continue;
            }
            const energy = this.evaluate(next, null);
            if(!(energy < this._raw - 0.1*this._step*slope) || !this.isSafe(x, next)){
                continue;
            }
            this._x = next;
            this._raw = energy;
            this._step *= 1.6;
            this._steps++;
            this._history.push(this.energy);
            this._moved = this._step/1.6*fastest;
            this._previous = {gradient, direction, size};
            return true;
        }
        this._step = -1;
        const retry = this._previous !== null;
        this._previous = null;
        return retry && this.advance();
    }

    // Sum of 1/|x - y|^a over the pairs, and its gradient if asked for.
    private evaluate(x : Float64Array, gradient : Float64Array | null) : number{
        const n = this._n;
        let sum = 0;
        for(let i = 0; i < n; i++){
            const xi = x[3*i], yi = x[3*i + 1], zi = x[3*i + 2];
            const end = Math.min(n, i + n - Skip);
            let gx = 0, gy = 0, gz = 0;
            for(let j = i + Skip + 1; j < end; j++){
                const dx = xi - x[3*j], dy = yi - x[3*j + 1], dz = zi - x[3*j + 2];
                const d2 = dx*dx + dy*dy + dz*dz;
                const term = 1/(d2*Math.sqrt(Math.sqrt(d2)));   // |x - y|^(-5/2)
                sum += term;
                if(gradient){
                    const f = -Exponent*term/d2;
                    gx += f*dx;
                    gy += f*dy;
                    gz += f*dz;
                    gradient[3*j] -= f*dx;
                    gradient[3*j + 1] -= f*dy;
                    gradient[3*j + 2] -= f*dz;
                }
            }
            if(gradient){
                gradient[3*i] += gx;
                gradient[3*i + 1] += gy;
                gradient[3*i + 2] += gz;
            }
        }
        return sum;
    }

    private lengthOf(x : Float64Array, e : number) : number{
        const a = 3*e, b = 3*((e + 1) % this._n);
        return Math.hypot(x[b] - x[a], x[b + 1] - x[a + 1], x[b + 2] - x[a + 2]);
    }

    private smooth(g : Float64Array) : Float64Array{
        const n = this._n, p = this._kernel, out = new Float64Array(3*n);
        for(let i = 0; i < n; i++){
            let a = 0, b = 0, c = 0;
            for(let j = 0; j < n; j++){
                const w = p[i >= j ? i - j : j - i];
                a += w*g[3*j];
                b += w*g[3*j + 1];
                c += w*g[3*j + 2];
            }
            out[3*i] = a;
            out[3*i + 1] = b;
            out[3*i + 2] = c;
        }
        return out;
    }

    private directions(x : Float64Array) : Float64Array{
        const n = this._n, u = new Float64Array(3*n);
        for(let e = 0; e < n; e++){
            const length = this.lengthOf(x, e);
            for(let k = 0; k < 3; k++){
                u[3*e + k] = (x[3*((e + 1) % n) + k] - x[3*e + k])/length;
            }
        }
        return u;
    }

    // How fast each edge grows when the corners move with velocity v.
    private stretch(x : Float64Array, v : Float64Array) : Float64Array{
        const n = this._n, u = this.directions(x), out = new Float64Array(n);
        for(let e = 0; e < n; e++){
            const f = (e + 1) % n;
            for(let k = 0; k < 3; k++){
                out[e] += u[3*e + k]*(v[3*f + k] - v[3*e + k]);
            }
        }
        return out;
    }

    // Cholesky factor of C P C^T at x, or null if it is singular.
    private factorise(x : Float64Array) : Float64Array | null{
        const n = this._n, u = this.directions(x), q = this._edgeKernel;
        const m = new Float64Array(n*n);
        for(let i = 0; i < n; i++){
            for(let j = 0; j <= i; j++){
                m[i*n + j] = q[i - j]*(u[3*i]*u[3*j] + u[3*i + 1]*u[3*j + 1] + u[3*i + 2]*u[3*j + 2]);
            }
            m[i*n + i] *= 1 + 1e-10;
        }
        for(let i = 0; i < n; i++){
            for(let j = 0; j <= i; j++){
                let sum = m[i*n + j];
                for(let k = 0, a = i*n, b = j*n; k < j; k++){
                    sum -= m[a + k]*m[b + k];
                }
                if(i > j){
                    m[i*n + j] = sum/m[j*n + j];
                }else if(sum > 0){
                    m[i*n + i] = Math.sqrt(sum);
                }else{
                    return null;
                }
            }
        }
        return m;
    }

    // Adds sign * P C^T (C P C^T)^-1 change to `target`: the smoothest motion that changes the edge
    // lengths at x by `change`.
    private correct(x : Float64Array, target : Float64Array, change : Float64Array, factor : Float64Array, sign : number){
        const n = this._n, y = change.slice();
        for(let i = 0; i < n; i++){
            for(let k = 0; k < i; k++){
                y[i] -= factor[i*n + k]*y[k];
            }
            y[i] /= factor[i*n + i];
        }
        for(let i = n - 1; i >= 0; i--){
            y[i] /= factor[i*n + i];
            for(let k = 0; k < i; k++){
                y[k] -= factor[i*n + k]*y[i];
            }
        }
        const u = this.directions(x), force = new Float64Array(3*n);
        for(let e = 0; e < n; e++){
            const f = (e + 1) % n;
            for(let k = 0; k < 3; k++){
                force[3*e + k] -= y[e]*u[3*e + k];
                force[3*f + k] += y[e]*u[3*e + k];
            }
        }
        const move = this.smooth(force);
        for(let i = 0; i < 3*n; i++){
            target[i] += sign*move[i];
        }
    }

    // Brings every edge of `next` back to the common length, using the factor computed at `x`.
    private restoreLengths(next : Float64Array, x : Float64Array, factor : Float64Array) : boolean{
        const at = x.slice();
        let last = Infinity;
        for(let round = 0; round < 25; round++){
            const missing = new Float64Array(this._n);
            let worst = 0;
            for(let e = 0; e < this._n; e++){
                missing[e] = this._edge - this.lengthOf(next, e);
                worst = Math.max(worst, Math.abs(missing[e]));
            }
            if(worst < LengthTolerance*this._edge){
                return true;
            }
            if(!(worst < last)){
                return false;
            }
            last = worst;
            this.correct(at, next, missing, factor, 1);
        }
        return false;
    }

    // Whether the straight motion from x to y keeps all pairs of edges apart. Two edges can only meet if
    // some two of their corners move, relative to each other, by at least the distance between them.
    private isSafe(x : Float64Array, y : Float64Array) : boolean{
        const n = this._n;
        const d = y.map((v, i) => v - x[i]);
        let most = 0;
        for(let i = 0; i < n; i++){
            most = Math.max(most, Math.hypot(d[3*i], d[3*i + 1], d[3*i + 2]));
        }
        const reach = 2*most/SafeFraction + 2*this._edge;
        for(let i = 0; i < n; i++){
            for(let j = i + 2; j < n && j < i + n - 1; j++){
                const dx = x[3*i] - x[3*j], dy = x[3*i + 1] - x[3*j + 1], dz = x[3*i + 2] - x[3*j + 2];
                if(dx*dx + dy*dy + dz*dz > reach*reach){
                    continue;
                }
                let relative = 0;
                for(const p of [i, (i + 1) % n]){
                    for(const q of [j, (j + 1) % n]){
                        relative = Math.max(relative, Math.hypot(d[3*p] - d[3*q], d[3*p + 1] - d[3*q + 1], d[3*p + 2] - d[3*q + 2]));
                    }
                }
                if(relative >= SafeFraction*edgeDistance(x, n, i, j)){
                    return false;
                }
            }
        }
        return true;
    }
}

// Points equally spaced along a closed polygon.
export function resample(points : vec3[], count : number) : vec3[]{
    const n = points.length;
    const starts = [0];
    points.forEach((p, i) => {starts.push(starts[i] + vec3.dist(p, points[(i + 1) % n]));});
    const out : vec3[] = [];
    let e = 0;
    for(let k = 0; k < count; k++){
        const s = starts[n]*k/count;
        while(e < n - 1 && starts[e + 1] <= s){
            e++;
        }
        const t = (s - starts[e])/(starts[e + 1] - starts[e] || 1);
        out.push(vec3.lerp(vec3.create(), points[e], points[(e + 1) % n], t));
    }
    return out;
}
