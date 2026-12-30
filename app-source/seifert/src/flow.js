// Gradient flow of O'Hara's energy with exponent 5/2 for links. Each component is a closed polygon with
// equal edges. For corners x, y on components c, d with edge lengths l_c, l_d,
//
//     E = L^(a-2) * sum over pairs of  l_c l_d (1/|x - y|^a - [c = d]/d(x, y)^a),   a = 5/2,
//
// where L is the total length and d the distance along the component. L stays fixed, but components may
// trade length with each other.
//
// The gradient behaves like a derivative of order a + 1, so each step divides the k-th Fourier mode of
// the gradient on a component by k^(a+1), and moves only in directions that keep each component's edges
// equal to first order. Started from EnergyFlow.ts of qsec-vis, which handles knots.

const Exponent = 2.5;
const Skip = 3;                 // corners this close along a component do not interact
const LengthTolerance = 1e-7;
const SafeFraction = 0.9;
const MostMotion = 0.004;       // the furthest a corner moves in one step, as a fraction of the length
const Window = 30;              // steps to look back when deciding whether the link has settled
const SettledDrop = 5e-5;
const CornerCounts = [160, 200, 260, 340, 440, 560, 720];
const LeastCorners = 36;        // per component
const LeastRoom = 1;            // room between strands, in edges
const CoarsenRoom = 1.7;
const FineRoom = 2.5;
const FinestCorners = 340;      // for the last stage
const AdaptEvery = 5;
const Repulsion = 0.35;        // in the loosening stage, relative to the pull between neighbours

// Distance between the segments ab and cd of a coordinate array.
export function segmentDistance(x, a, b, y, c, d){
    const ux = x[b] - x[a], uy = x[b + 1] - x[a + 1], uz = x[b + 2] - x[a + 2];
    const vx = y[d] - y[c], vy = y[d + 1] - y[c + 1], vz = y[d + 2] - y[c + 2];
    const wx = x[a] - y[c], wy = x[a + 1] - y[c + 1], wz = x[a + 2] - y[c + 2];
    const uu = ux*ux + uy*uy + uz*uz, vv = vx*vx + vy*vy + vz*vz, uv = ux*vx + uy*vy + uz*vz;
    const uw = ux*wx + uy*wy + uz*wz, vw = vx*wx + vy*wy + vz*wz, det = uu*vv - uv*uv;
    let s = det > 1e-12*uu*vv ? Math.max(0, Math.min(1, (uv*vw - vv*uw)/det)) : 0;
    const t = Math.max(0, Math.min(1, (uv*s + vw)/vv));
    s = Math.max(0, Math.min(1, (uv*t - uw)/uu));
    const dx = wx + s*ux - t*vx, dy = wy + s*uy - t*vy, dz = wz + s*uz - t*vz;
    return Math.sqrt(dx*dx + dy*dy + dz*dz);
}

const dot = (a, b) => { let s = 0; for(let i = 0; i < a.length; i++) s += a[i]*b[i]; return s; };
const d3 = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);

export const curveLength = (points) => points.reduce((s, p, i) => s + d3(p, points[(i + 1) % points.length]), 0);

// Points equally spaced along a closed polygon.
export function resample(points, count){
    const n = points.length, starts = [0];
    points.forEach((p, i) => starts.push(starts[i] + d3(p, points[(i + 1) % n])));
    const out = [];
    let e = 0;
    for(let k = 0; k < count; k++){
        const s = starts[n]*k/count;
        while(e < n - 1 && starts[e + 1] <= s) e++;
        const t = (s - starts[e])/(starts[e + 1] - starts[e] || 1), a = points[e], b = points[(e + 1) % n];
        out.push([a[0] + t*(b[0] - a[0]), a[1] + t*(b[1] - a[1]), a[2] + t*(b[2] - a[2])]);
    }
    return out;
}

// The furthest that a resampled polygon strays from the original, comparing points at equal fractions of
// the length.
function strays(points, corners){
    const fine = Math.max(4*corners.length, 2*points.length), a = resample(points, fine), n = corners.length;
    let worst = 0;
    a.forEach((p, i) => {
        const s = i*n/fine, k = Math.floor(s), t = s - k, u = corners[k], v = corners[(k + 1) % n];
        worst = Math.max(worst, Math.hypot(...p.map((c, j) => c - u[j] - t*(v[j] - u[j]))));
    });
    return worst;
}

// Smallest distance between two strands: parts on different components, or parts of one component that are
// more than twice as far from each other along it as straight across. So a hairpin counts as two strands, and
// a round arc does not.
export function clearance(curves){
    const segs = [], lengths = [];
    curves.forEach((p, c) => {
        let at = 0;
        p.forEach((a, i) => { const b = p[(i + 1) % p.length], l = d3(a, b); segs.push([...a, ...b, c, i, l, at]); at += l; });
        lengths.push(at);
    });
    let least = Math.max(...lengths)/6;
    for(let i = 0; i < segs.length; i++) for(let j = i + 1; j < segs.length; j++){
        const s = segs[i], o = segs[j], dx = s[0] - o[0], dy = s[1] - o[1], dz = s[2] - o[2], reach = least + s[8] + o[8], d2 = dx*dx + dy*dy + dz*dz;
        if(d2 >= reach*reach) continue;
        if(s[6] === o[6]){
            const n = curves[s[6]].length, k = o[7] - s[7], apart = o[9] - s[9];
            if(Math.min(k, n - k) < 3 || Math.min(apart, lengths[s[6]] - apart) < 2*Math.sqrt(d2)) continue;
        }
        least = Math.min(least, segmentDistance(s, 0, 3, o, 0, 3));
    }
    return least;
}

export class LinkFlow{
    constructor(curves, corners){
        const lengths = curves.map(curveLength), total = lengths.reduce((a, b) => a + b, 0);
        this.sizes = lengths.map((l) => Math.max(LeastCorners, Math.round(corners*l/total)));
        this.start = [0];
        this.sizes.forEach((n, c) => this.start.push(this.start[c] + n));
        this.n = this.start[curves.length];
        this.wanted = corners;
        this.x = new Float64Array(3*this.n);
        const polygons = curves.map((p, c) => resample(p, this.sizes[c]));
        this.error = Math.max(...curves.map((p, c) => strays(p, polygons[c])));
        polygons.forEach((p, c) => p.forEach((q, i) => this.x.set(q, 3*(this.start[c] + i))));
        this.edges = this.sizes.map((n, c) => {
            let s = 0;
            for(let i = 0; i < n; i++) s += this.lengthOf(this.x, c, i);
            return s/n;
        });
        this.length = this.edges.reduce((s, l, c) => s + l*this.sizes[c], 0);

        this.kernels = this.sizes.map((n, c) => {
            const k = new Float64Array(n), L = n*this.edges[c]/(2*Math.PI), unit = 1/this.length;
            const mode = Array.from({ length : n }, (_, f) => unit*Math.pow((f ? L : this.length/(2*Math.PI))/Math.max(1, Math.min(f, n - f)), Exponent + 1));
            for(let m = 0; m < n; m++) for(let f = 0; f < n; f++) k[m] += Math.cos(2*Math.PI*f*m/n)*mode[f];
            return k;
        });
        this.edgeKernels = this.kernels.map((k) => k.map((p, m) => 2*p - k[(m + 1) % k.length] - k[(m + k.length - 1) % k.length]));
        this.scaleRate = Math.pow(this.length/(2*Math.PI), Exponent - 1)/this.length;
        this.renormalising = this.sizes.map((n) => {
            let s = 0;
            for(let m = Skip + 1; m < n - Skip; m++) s += n/2*Math.pow(Math.min(m, n - m), -Exponent);
            return s;
        });
        this.step = -1;
        this.steps = 0;
        this.moved = 0;
        this.history = [];
        this.previous = null;
        const factors = this.factorise(this.x);
        if(factors) this.restoreLengths(this.x, this.x, factors, this.edges);
        this.raw = this.evaluate(this.x, this.edges, null, null);
    }

    get energy(){ return this.raw*Math.pow(this.length, Exponent - 2); }
    get edgeLength(){ return this.length/this.n; }

    get settled(){
        const last = this.history.length - 1;
        return last >= Window && this.history[last - Window] - this.history[last] < SettledDrop*this.history[last];
    }

    get curves(){
        return this.sizes.map((n, c) => Array.from({ length : n }, (_, i) => Array.from(this.x.subarray(3*(this.start[c] + i), 3*(this.start[c] + i) + 3))));
    }

    lengthOf(x, c, i){
        const s = this.start[c], a = 3*(s + i), b = 3*(s + (i + 1) % this.sizes[c]);
        return Math.hypot(x[b] - x[a], x[b + 1] - x[a + 1], x[b + 2] - x[a + 2]);
    }

    // The energy without its power of L. Fills in its gradient, and its derivative as each component's
    // edges get longer while the corners stay where they are.
    evaluate(x, edges, gradient, byLength){
        let energy = 0;
        const k = this.sizes.length;
        for(let c = 0; c < k; c++) for(let d = c; d < k; d++){
            const weight = edges[c]*edges[d], n = this.sizes[c];
            let sum = 0;
            for(let i = 0; i < n; i++){
                const p = 3*(this.start[c] + i), xi = x[p], yi = x[p + 1], zi = x[p + 2];
                const from = c === d ? i + Skip + 1 : 0, end = c === d ? Math.min(n, i + n - Skip) : this.sizes[d];
                let gx = 0, gy = 0, gz = 0;
                for(let j = from, q = 3*(this.start[d] + from); j < end; j++, q += 3){
                    const dx = xi - x[q], dy = yi - x[q + 1], dz = zi - x[q + 2], r2 = dx*dx + dy*dy + dz*dz;
                    const term = 1/(r2*Math.sqrt(Math.sqrt(r2)));       // |x - y|^(-5/2)
                    sum += term;
                    if(gradient){
                        const f = -Exponent*weight*term/r2;
                        gx += f*dx; gy += f*dy; gz += f*dz;
                        gradient[q] -= f*dx; gradient[q + 1] -= f*dy; gradient[q + 2] -= f*dz;
                    }
                }
                if(gradient){ gradient[p] += gx; gradient[p + 1] += gy; gradient[p + 2] += gz; }
            }
            energy += weight*sum;
            if(byLength){ byLength[c] += weight*sum; byLength[d] += weight*sum; }
        }
        for(let c = 0; c < k; c++){
            const self = this.renormalising[c]*Math.pow(edges[c], 2 - Exponent);
            energy -= self;
            if(byLength) byLength[c] -= (2 - Exponent)*self;
        }
        return energy;
    }

    smooth(g){
        const out = new Float64Array(g.length);
        this.sizes.forEach((n, c) => {
            const p = this.kernels[c], s = this.start[c];
            for(let i = 0; i < n; i++){
                let a = 0, b = 0, d = 0;
                for(let j = 0, q = 3*s; j < n; j++, q += 3){
                    const w = p[i >= j ? i - j : j - i];
                    a += w*g[q]; b += w*g[q + 1]; d += w*g[q + 2];
                }
                out[3*(s + i)] = a; out[3*(s + i) + 1] = b; out[3*(s + i) + 2] = d;
            }
        });
        return out;
    }

    directions(x){
        const u = new Float64Array(3*this.n);
        this.sizes.forEach((n, c) => {
            for(let i = 0; i < n; i++){
                const s = this.start[c], a = 3*(s + i), b = 3*(s + (i + 1) % n), l = this.lengthOf(x, c, i);
                for(let k = 0; k < 3; k++) u[a + k] = (x[b + k] - x[a + k])/l;
            }
        });
        return u;
    }

    // How fast each edge grows when the corners move with velocity v, minus the rate for its component.
    stretch(x, v, rates){
        const u = this.directions(x), out = new Float64Array(this.n);
        this.sizes.forEach((n, c) => {
            const s = this.start[c];
            for(let i = 0; i < n; i++){
                const a = 3*(s + i), b = 3*(s + (i + 1) % n);
                out[s + i] = u[a]*(v[b] - v[a]) + u[a + 1]*(v[b + 1] - v[a + 1]) + u[a + 2]*(v[b + 2] - v[a + 2])
                    - rates[c]*this.edges[c];
            }
        });
        return out;
    }

    // Cholesky factors of C P C^T for each component, where P smooths and C is the derivative of the edge
    // lengths; or null if one is singular.
    factorise(x){
        const u = this.directions(x), all = [];
        for(let c = 0; c < this.sizes.length; c++){
            const n = this.sizes[c], q = this.edgeKernels[c], s = 3*this.start[c], m = new Float64Array(n*n);
            for(let i = 0; i < n; i++){
                const a = s + 3*i;
                for(let j = 0; j <= i; j++){
                    const b = s + 3*j;
                    m[i*n + j] = q[i - j]*(u[a]*u[b] + u[a + 1]*u[b + 1] + u[a + 2]*u[b + 2]);
                }
                m[i*n + i] *= 1 + 1e-10;
            }
            for(let i = 0; i < n; i++) for(let j = 0; j <= i; j++){
                let sum = m[i*n + j];
                for(let k = 0, a = i*n, b = j*n; k < j; k++) sum -= m[a + k]*m[b + k];
                if(i > j) m[i*n + j] = sum/m[j*n + j];
                else if(sum > 0) m[i*n + i] = Math.sqrt(sum);
                else return null;
            }
            all.push(m);
        }
        return all;
    }

    // Adds sign times the smoothest motion that changes the edge lengths at x by `change`.
    correct(x, target, change, factors, sign){
        const u = this.directions(x), force = new Float64Array(3*this.n);
        this.sizes.forEach((n, c) => {
            const s = this.start[c], m = factors[c], y = change.slice(s, s + n);
            for(let i = 0; i < n; i++){
                let v = y[i];
                for(let k = 0, a = i*n; k < i; k++) v -= m[a + k]*y[k];
                y[i] = v/m[i*n + i];
            }
            for(let i = n - 1; i >= 0; i--){
                const v = y[i] /= m[i*n + i];
                for(let k = 0, a = i*n; k < i; k++) y[k] -= m[a + k]*v;
            }
            for(let e = 0; e < n; e++){
                const a = 3*(s + e), b = 3*(s + (e + 1) % n);
                for(let k = 0; k < 3; k++){ force[a + k] -= y[e]*u[a + k]; force[b + k] += y[e]*u[a + k]; }
            }
        });
        const move = this.smooth(force);
        for(let i = 0; i < move.length; i++) target[i] += sign*move[i];
    }

    restoreLengths(next, x, factors, edges){
        const at = x.slice();
        let last = Infinity;
        for(let round = 0; round < 25; round++){
            const missing = new Float64Array(this.n);
            let worst = 0;
            this.sizes.forEach((n, c) => {
                for(let i = 0; i < n; i++){
                    const m = missing[this.start[c] + i] = edges[c] - this.lengthOf(next, c, i);
                    worst = Math.max(worst, Math.abs(m)/edges[c]);
                }
            });
            if(worst < LengthTolerance) return true;
            if(!(worst < last)) return false;
            last = worst;
            this.correct(at, next, missing, factors, 1);
        }
        return false;
    }

    // Each component scaled about its centre, one field for all of them.
    scaling(x){
        const out = new Float64Array(x.length);
        this.sizes.forEach((n, c) => {
            for(let k = 0; k < 3; k++){
                let mean = 0;
                for(let i = 0; i < n; i++) mean += x[3*(this.start[c] + i) + k]/n;
                for(let i = 0; i < n; i++) out[3*(this.start[c] + i) + k] = x[3*(this.start[c] + i) + k] - mean;
            }
        });
        return out;
    }

    // Moves the link downhill once. Returns false if no downhill step was found.
    advance(){
        const x = this.x, k = this.sizes.length;
        const gradient = new Float64Array(3*this.n), byLength = new Float64Array(k);
        this.evaluate(x, this.edges, gradient, byLength);
        const factors = this.factorise(x);
        if(!factors) return false;

        const none = new Float64Array(k), scaled = this.scaling(x);
        const addScaling = (v, rates) => this.sizes.forEach((n, c) => {
            for(let i = 3*this.start[c]; i < 3*this.start[c + 1]; i++) v[i] += rates[c]*scaled[i];
        });
        const downhill = this.smooth(gradient);
        this.correct(x, downhill, this.stretch(x, downhill, none), factors, -1);
        // The rates at which components grow, with the total length fixed.
        const rates = new Float64Array(k);
        if(k > 1){
            const lengths = this.sizes.map((n, c) => n*this.edges[c]);
            const pull = lengths.map((_, c) => {
                let s = byLength[c];
                for(let i = 3*this.start[c]; i < 3*this.start[c + 1]; i++) s += gradient[i]*scaled[i];
                return s;
            });
            const mu = dot(pull, lengths)/dot(lengths, lengths);
            pull.forEach((p, c) => { rates[c] = this.scaleRate*(p - mu*lengths[c]); });
            addScaling(downhill, rates);
        }
        const size = dot(gradient, downhill) + dot(byLength, rates);

        // Conjugate gradients (Polak and Ribiere).
        let direction = downhill.slice(), grow = rates.slice();
        const old = this.previous;
        if(old){
            const keep = Math.max(0, (size - dot(old.gradient, downhill) - dot(old.byLength, rates))/old.size);
            for(let i = 0; i < direction.length; i++) direction[i] += keep*old.direction[i];
            for(let c = 0; c < k; c++) grow[c] += keep*old.grow[c];
            this.correct(x, direction, this.stretch(x, direction, grow), factors, -1);
            if(!(dot(gradient, direction) + dot(byLength, grow) > 0.1*size)){ direction = downhill; grow = rates; }
        }
        const slope = dot(gradient, direction) + dot(byLength, grow);
        let fastest = 0;
        for(let i = 0; i < 3*this.n; i += 3) fastest = Math.max(fastest, Math.hypot(direction[i], direction[i + 1], direction[i + 2]));
        if(!(slope > 0) || !(fastest > 0)) return false;

        if(this.step < 0) this.step = this.edgeLength/fastest;
        this.step = Math.min(this.step, MostMotion*this.length/fastest);
        for(let attempt = 0; attempt < 40; attempt++, this.step /= 2){
            const next = x.map((v, i) => v - this.step*direction[i]);
            const edges = this.edges.map((l, c) => l*(1 - this.step*grow[c]));
            const total = edges.reduce((s, l, c) => s + l*this.sizes[c], 0);
            if(edges.some((l) => !(l > 0))) continue;
            for(let c = 0; c < k; c++) edges[c] *= this.length/total;
            if(!this.restoreLengths(next, x, factors, edges)) continue;
            const energy = this.evaluate(next, edges, null, null);
            if(!(energy < this.raw - 0.1*this.step*slope) || !this.isSafe(x, next)) continue;
            this.x = next;
            this.edges = edges;
            this.raw = energy;
            this.moved = this.step*fastest/this.length;
            this.step *= 1.6;
            this.steps++;
            this.history.push(this.energy);
            this.previous = { gradient, byLength, direction, grow, size };
            return true;
        }
        this.step = -1;
        const retry = this.previous !== null;
        this.previous = null;
        return retry && this.advance();
    }

    // Whether the straight motion from x to y keeps all pairs of edges apart. Two edges can only meet if
    // some two of their corners move, relative to each other, by at least the distance between them.
    isSafe(x, y){
        const n = this.n, d = y.map((v, i) => v - x[i]), after = new Int32Array(n), longest = Math.max(...this.edges);
        let most = 0;
        this.sizes.forEach((m, c) => { for(let i = 0; i < m; i++) after[this.start[c] + i] = this.start[c] + (i + 1) % m; });
        for(let i = 0; i < 3*n; i += 3) most = Math.max(most, Math.hypot(d[i], d[i + 1], d[i + 2]));
        const reach = 2*most/SafeFraction + 2.01*longest, reach2 = reach*reach;
        for(let i = 0; i < n; i++) for(let j = i + 1; j < n; j++){
            const dx = x[3*i] - x[3*j], dy = x[3*i + 1] - x[3*j + 1], dz = x[3*i + 2] - x[3*j + 2];
            if(dx*dx + dy*dy + dz*dz > reach2 || after[i] === j || after[j] === i) continue;
            let relative = 0;
            for(const p of [3*i, 3*after[i]]) for(const q of [3*j, 3*after[j]])
                relative = Math.max(relative, Math.hypot(d[p] - d[q], d[p + 1] - d[q + 1], d[p + 2] - d[q + 2]));
            if(relative >= SafeFraction*segmentDistance(x, 3*i, 3*after[i], x, 3*j, 3*after[j])) return false;
        }
        return true;
    }
}

// A first stage for layouts whose strands are too close together for equal edges. The corners repel each
// other and neighbours attract, as in Scharein's KnotPlot. Each corner has its own limit on how far it may
// move, a quarter of the distance from its edges to the nearest other edge, so small tangles open up
// without slowing down the rest and strands cannot cross.
class Loosening{
    constructor(curves){
        this.sizes = curves.map((c) => c.length);
        this.x = Float64Array.from(curves.flat(2));
        this.n = this.x.length/3;
        this.after = new Int32Array(this.n);
        this.before = new Int32Array(this.n);
        let s = 0;
        for(const m of this.sizes){
            for(let i = 0; i < m; i++){ this.after[s + i] = s + (i + 1) % m; this.before[s + (i + 1) % m] = s + i; }
            s += m;
        }
        this.steps = 0;
    }

    get curves(){
        let s = 0;
        return this.sizes.map((m) => { const c = Array.from({ length : m }, (_, i) => Array.from(this.x.subarray(3*(s + i), 3*(s + i) + 3))); s += m; return c; });
    }

    advance(){
        const { x, n, after, before } = this, mid = new Float64Array(3*n), edge = new Float64Array(n);
        for(let i = 0; i < n; i++){
            const a = 3*i, b = 3*after[i];
            for(let k = 0; k < 3; k++) mid[a + k] = (x[a + k] + x[b + k])/2;
            edge[i] = Math.hypot(x[b] - x[a], x[b + 1] - x[a + 1], x[b + 2] - x[a + 2]);
        }
        const force = new Float64Array(3*n), room = new Float64Array(n).fill(Infinity);
        let c = 0, end = this.sizes[0];
        for(let i = 0; i < n; i++){
            if(i === end) end += this.sizes[++c];
            const p = 3*i, xi = mid[p], yi = mid[p + 1], zi = mid[p + 2], size = this.sizes[c];
            for(let j = i + 1; j < n; j++){
                const along = j < end ? Math.min(j - i, size - j + i) : n;
                if(along === 1) continue;
                const q = 3*j, dx = xi - mid[q], dy = yi - mid[q + 1], dz = zi - mid[q + 2];
                const r2 = dx*dx + dy*dy + dz*dz, r = Math.sqrt(r2), l = (edge[i] + edge[j])/2;
                let gap = r - l;
                if(gap < room[i] || gap < room[j]){
                    if(gap < 0.7*r) gap = segmentDistance(x, 3*i, 3*after[i], x, 3*j, 3*after[j]);
                    if(gap < room[i]) room[i] = gap;
                    if(gap < room[j]) room[j] = gap;
                }
                if(along < 4) continue;
                const s = l*l/r2, f = Repulsion*s*s*l/r;        // depends only on the ratio of l to r
                force[p] += f*dx; force[p + 1] += f*dy; force[p + 2] += f*dz;
                force[q] -= f*dx; force[q + 1] -= f*dy; force[q + 2] -= f*dz;
            }
        }
        const next = new Float64Array(3*n);
        for(let i = 0; i < n; i++){
            const a = 3*before[i], b = 3*after[i], p = 3*i, limit = 0.24*Math.min(room[i], room[before[i]]);
            const move = [0, 1, 2].map((k) => 0.4*((x[a + k] + x[b + k])/2 - x[p + k]) + (force[p + k] + force[a + k])/2);
            const size = Math.hypot(...move), f = size > limit ? limit/size : 1;
            for(let k = 0; k < 3; k++) next[p + k] = x[p + k] + f*move[k];
        }
        this.x = next;
        this.steps++;
    }
}

// A link on its way to a relaxed shape. It uses few corners where it can, and more where strands are close.
export class Relaxation{
    // `coarse` is the same link with fewer corners, for the loosening stage.
    constructor(curves, coarse = curves){
        this.flow = null;
        this.loosening = null;
        this.steps = 0;
        this.stopped = false;
        this.refined = false;
        if(!this.begin(curves)) this.loosening = new Loosening(coarse);
    }

    // Tries to start the flow. Every point must have more than twice as much room as it has to move to
    // reach the new polygon; then strands cannot cross on the way.
    begin(curves){
        const room = clearance(curves), length = curves.reduce((s, c) => s + curveLength(c), 0);
        for(const count of CornerCounts){
            if(room < LeastRoom*length/count) continue;
            const flow = new LinkFlow(curves, count);
            if(2*flow.error < room && clearance(flow.curves) > LeastRoom*flow.edgeLength){ this.flow = flow; return true; }
        }
        return false;
    }

    get curves(){ return this.flow ? this.flow.curves : this.loosening.curves; }
    get energy(){ return this.flow ? this.flow.energy : NaN; }
    get settled(){ return this.stopped || (this.flow !== null && this.flow.settled); }

    advance(){
        this.steps++;
        if(!this.flow){
            this.loosening.advance();
            if(this.steps % 10 === 0) this.begin(this.loosening.curves);
            if(this.steps > 5000) this.stopped = true;
            return;
        }
        if(!this.flow.advance()){ this.stopped = true; return; }
        const { flow } = this;
        if(flow.settled){
            const room = clearance(flow.curves);
            const count = Math.min(FinestCorners, CornerCounts.find((c) => room > FineRoom*flow.length/c) || FinestCorners);
            if(!this.refined && count > flow.wanted){ this.refined = true; this.change(count); }
        }else if(flow.steps % AdaptEvery === 0){
            const room = clearance(flow.curves);
            if(room < LeastRoom*flow.edgeLength){
                const finer = CornerCounts.find((c) => c > flow.wanted);
                if(finer) this.change(finer);
            }else if(!this.refined){
                const coarser = CornerCounts.find((c) => room > CoarsenRoom*flow.length/c);
                if(coarser && coarser < flow.wanted) this.change(coarser);
            }
        }
    }

    change(count){
        const curves = this.flow.curves, next = new LinkFlow(curves, count);
        if(2*next.error < clearance(curves)) this.flow = next;
    }
}
