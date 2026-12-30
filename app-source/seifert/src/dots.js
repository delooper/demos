// Spreads dots evenly over a surface, for holes and dimples: Lloyd's method, with regions grown along the
// mesh so that nearby sheets do not share dots.

export class Dots{
    constructor(){ this.centers = []; }

    // Moves the dots to suit `surface`, keeping earlier positions where possible. `spacing` is the wanted
    // distance between neighbours. Returns { centers : [x, y, z, radius] per dot, near : three dots per
    // triangle, or -1 }, with radii as large as a fraction `fill` of the spacing allows.
    update(surface, spacing, fill, rounds){
        const { pos : x, tri, fixed, first, near } = surface, n = surface.count;
        const area = new Float64Array(n);
        let total = 0;
        for(let t = 0; t < tri.length; t += 3){
            const a = 3*tri[t], b = 3*tri[t + 1], c = 3*tri[t + 2];
            const ux = x[b] - x[a], uy = x[b + 1] - x[a + 1], uz = x[b + 2] - x[a + 2], vx = x[c] - x[a], vy = x[c + 1] - x[a + 1], vz = x[c + 2] - x[a + 2];
            const s = Math.hypot(uy*vz - uz*vy, uz*vx - ux*vz, ux*vy - uy*vx)/2;
            total += s;
            for(const v of [a, b, c]) area[v/3] += s/3;
        }
        const count = Math.max(1, Math.min(4000, Math.round(total/(0.866*spacing*spacing))));
        let dots = this.count === count && this.centers.length === count ? this.centers : null;
        if(!dots){
            // Start with vertices spaced by equal steps of accumulated area, in a scattered order.
            dots = [];
            let sum = 0, seed = 1;
            const order = Array.from({ length : n }, (_, v) => v);
            for(let i = n - 1; i > 0; i--){ seed = seed*48271 % 2147483647; const j = seed % (i + 1); [order[i], order[j]] = [order[j], order[i]]; }
            for(const v of order){ sum += area[v]; if(dots.length < count && sum > dots.length*total/count) dots.push([x[3*v], x[3*v + 1], x[3*v + 2]]); }
            rounds = Math.max(rounds, Math.min(40, Math.ceil(4e5/n)));
        }
        this.count = count;
        const owner = new Int32Array(n), away = new Float64Array(n);
        for(let round = 0; ; round++){
            this.grow(surface, dots, owner, away);
            if(round === rounds) break;
            const sum = new Float64Array(4*dots.length);
            for(let v = 0; v < n; v++) if(owner[v] >= 0){ const o = 4*owner[v]; for(let k = 0; k < 3; k++) sum[o + k] += area[v]*x[3*v + k]; sum[o + 3] += area[v]; }
            dots = dots.map((p, i) => sum[4*i + 3] > 0 ? [0, 1, 2].map((k) => sum[4*i + k]/sum[4*i + 3]) : p);
        }
        // Put each dot on the surface: the nearest point of the triangles around its nearest vertex.
        const best = new Int32Array(dots.length).fill(-1), around = new Map();
        for(let v = 0; v < n; v++) if(owner[v] >= 0 && (best[owner[v]] < 0 || away[v] < away[best[owner[v]]])) best[owner[v]] = v;
        for(let v of best) if(v >= 0) around.set(v, []);
        for(let t = 0; t < tri.length; t++) if(around.has(tri[t])) around.get(tri[t]).push((t/3) | 0);
        dots = dots.map((p, i) => {
            if(best[i] < 0) return p;
            let close = Infinity, q = p;
            for(const t of around.get(best[i])){
                const c = nearestOnTriangle(p, ...[0, 1, 2].map((k) => { const v = 3*tri[3*t + k]; return [x[v], x[v + 1], x[v + 2]]; }));
                const d = Math.hypot(c[0] - p[0], c[1] - p[1], c[2] - p[2]);
                if(d < close){ close = d; q = c; }
            }
            return q;
        });
        this.centers = dots;
        // Room up to the link and to neighbouring dots.
        const room = dots.map(() => Infinity), rim = [];
        for(let v = 0; v < fixed; v++) rim.push([x[3*v], x[3*v + 1], x[3*v + 2]]);
        dots.forEach((p, i) => {
            for(const q of rim) room[i] = Math.min(room[i], Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])*0.95);
        });
        for(let v = 0; v < n; v++) for(let i = first[v]; i < first[v + 1]; i++){
            const a = owner[v], b = owner[near[i]];
            if(a !== b && a >= 0 && b >= 0){
                const d = Math.hypot(...dots[a].map((s, k) => s - dots[b][k]))/2;
                room[a] = Math.min(room[a], d); room[b] = Math.min(room[b], d);
            }
        }
        const centers = new Float32Array(4*dots.length), list = new Int32Array(tri.length).fill(-1);
        dots.forEach((p, i) => { const r = fill*Math.min(room[i], 0.62*spacing); centers.set([...p, best[i] < 0 || r < 0.12*spacing ? 0 : r], 4*i); });
        for(let t = 0; t < tri.length; t += 3){
            const own = [...new Set([owner[tri[t]], owner[tri[t + 1]], owner[tri[t + 2]]])];
            own.forEach((o, k) => { list[t + k] = o; });
        }
        return { centers, near : list, fill };
    }

    // Assigns every vertex to the nearest dot that can be reached through vertices it also owns.
    grow(surface, dots, owner, away){
        const { pos : x, first, near } = surface, n = surface.count;
        owner.fill(-1);
        away.fill(Infinity);
        // A dot starts at its nearest vertex, looked up through a grid.
        const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
        for(let i = 0; i < 3*n; i++){ lo[i % 3] = Math.min(lo[i % 3], x[i]); hi[i % 3] = Math.max(hi[i % 3], x[i]); }
        const cell = Math.max(...hi.map((h, k) => h - lo[k]))/40, grid = new Map(), id = (i, j, k) => i + 64*(j + 64*k);
        for(let v = 0; v < n; v++){ const c = id(...[0, 1, 2].map((k) => Math.floor((x[3*v + k] - lo[k])/cell))); if(!grid.has(c)) grid.set(c, []); grid.get(c).push(v); }
        const heap = new Heap();
        dots.forEach((p, i) => {
            const c = p.map((s, k) => Math.floor((s - lo[k])/cell));
            let best = -1, d = Infinity;
            for(let r = 1; r < 8 && best < 0; r += 2) for(let a = -r; a <= r; a++) for(let b = -r; b <= r; b++) for(let e = -r; e <= r; e++)
                for(const v of grid.get(id(c[0] + a, c[1] + b, c[2] + e)) || []){ const s = (x[3*v] - p[0])**2 + (x[3*v + 1] - p[1])**2 + (x[3*v + 2] - p[2])**2; if(s < d){ d = s; best = v; } }
            if(best >= 0) heap.push(Math.sqrt(d), best, i);
        });
        while(heap.size){
            const [d, v, o] = heap.pop();
            if(owner[v] >= 0) continue;
            owner[v] = o;
            away[v] = d;
            const p = dots[o];
            for(let i = first[v]; i < first[v + 1]; i++){
                const u = near[i];
                if(owner[u] < 0){ const e = Math.hypot(x[3*u] - p[0], x[3*u + 1] - p[1], x[3*u + 2] - p[2]); if(e < away[u]){ away[u] = e; heap.push(e, u, o); } }
            }
        }
    }
}

class Heap{
    constructor(){ this.items = []; }
    get size(){ return this.items.length; }
    push(...e){
        const h = this.items;
        let i = h.length;
        h.push(e);
        while(i > 0){ const p = (i - 1) >> 1; if(h[p][0] <= e[0]) break; h[i] = h[p]; i = p; }
        h[i] = e;
    }
    pop(){
        const h = this.items, top = h[0], e = h.pop(), n = h.length;
        if(n){
            let i = 0;
            for(;;){ let c = 2*i + 1; if(c >= n) break; if(c + 1 < n && h[c + 1][0] < h[c][0]) c++; if(h[c][0] >= e[0]) break; h[i] = h[c]; i = c; }
            h[i] = e;
        }
        return top;
    }
}

// After Ericson, "Real-Time Collision Detection" (2005), section 5.1.5.
function nearestOnTriangle(p, a, b, c){
    const sub = (u, v) => u.map((s, k) => s - v[k]), dot = (u, v) => u[0]*v[0] + u[1]*v[1] + u[2]*v[2], along = (u, d, t) => u.map((s, k) => s + t*d[k]);
    const ab = sub(b, a), ac = sub(c, a), ap = sub(p, a), d1 = dot(ab, ap), d2 = dot(ac, ap);
    if(d1 <= 0 && d2 <= 0) return a;
    const bp = sub(p, b), d3 = dot(ab, bp), d4 = dot(ac, bp);
    if(d3 >= 0 && d4 <= d3) return b;
    const vc = d1*d4 - d3*d2;
    if(vc <= 0 && d1 >= 0 && d3 <= 0) return along(a, ab, d1/(d1 - d3));
    const cp = sub(p, c), d5 = dot(ab, cp), d6 = dot(ac, cp);
    if(d6 >= 0 && d5 <= d6) return c;
    const vb = d5*d2 - d1*d6;
    if(vb <= 0 && d2 >= 0 && d6 <= 0) return along(a, ac, d2/(d2 - d6));
    const va = d3*d6 - d5*d4;
    if(va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) return along(b, sub(c, b), (d4 - d3)/(d4 - d3 + d5 - d6));
    const s = va + vb + vc;
    return along(along(a, ab, vb/s), ac, vc/s);
}
