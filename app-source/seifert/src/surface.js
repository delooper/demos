// Builds a triangulated surface in a given class: a level set of the phase in field.js, found by marching
// tetrahedra, cut off a small distance from the link and joined to it by a collar.
//
// Near component c the level set looks like |a_c| half-planes meeting along it. The surface gets a separate
// copy of the link's vertices for each sheet, so it stays a manifold with boundary; `canon` tells which
// vertices are copies of the same point. Where a_c = 0 the component does not bound the surface but may pass
// through it.

import { segmentList, phaseAt, gradientAt, nearestSegment } from "./field.js";
import { crossingTriangles } from "./evolve.js";
import { resample, curveLength, clearance } from "./flow.js";

const TwoPi = 2*Math.PI;
const wrap = (f) => f - TwoPi*Math.round(f/TwoPi);
const LeastReach = 2.2, BestReach = 2.7, ReachPerSheet = 1.1;       // distance of the cut, in grid cells
const Levels = 17;

// The six tetrahedra of a cube each go from corner 0 to corner 7, adding one axis at a time. Corners are
// numbered by bits. Cases[tet][mask of corners where f > 0] lists triangles as six corners: three edges.
export const Tets = [[0, 1, 3, 7], [0, 1, 5, 7], [0, 2, 3, 7], [0, 2, 6, 7], [0, 4, 5, 7], [0, 4, 6, 7]];
export const Cases = Tets.map((tet) => Array.from({ length : 16 }, (_, mask) => {
    const at = (c) => [c & 1, c >> 1 & 1, c >> 2 & 1];
    const up = tet.filter((_, i) => mask >> i & 1), down = tet.filter((_, i) => !(mask >> i & 1));
    if(!up.length || !down.length) return [];
    const quad = up.length === 1 ? down.map((d) => [up[0], d]) : up.length === 3 ? up.map((u) => [u, down[0]])
        : [[up[0], down[0]], [up[0], down[1]], [up[1], down[1]], [up[1], down[0]]];
    const mean = (l) => [0, 1, 2].map((k) => l.reduce((s, c) => s + at(c)[k], 0)/l.length);
    const p = quad.map(mean), a = mean(up), b = mean(down);
    const u = p[1].map((v, k) => v - p[0][k]), v = p[2].map((w, k) => w - p[0][k]);
    const n = [u[1]*v[2] - u[2]*v[1], u[2]*v[0] - u[0]*v[2], u[0]*v[1] - u[1]*v[0]];
    if(n.reduce((s, w, k) => s + w*(a[k] - b[k]), 0) < 0) quad.reverse();       // face the side where f > 0
    return (quad.length === 3 ? [quad] : [[quad[0], quad[1], quad[2]], [quad[0], quad[2], quad[3]]]).map((t) => t.flat());
}));

// Raw level set as { pos, tri, near }, or with `hit` set if it reaches the edge of the grid.
function march(data, grid, level){
    const { origin, h, size : [nx, ny, nz] } = grid, step = [1, nx, nx*ny];
    const offset = Array.from({ length : 8 }, (_, c) => (c & 1)*step[0] + (c >> 1 & 1)*step[1] + (c >> 2 & 1)*step[2]);
    const pos = [], tri = [], near = [], index = new Map(), f = new Float64Array(8), d = new Float64Array(8);
    let hit = false;
    const vertex = (base, i, j, k, p, q) => {
        if(p > q) [p, q] = [q, p];
        const id = 8*(base + offset[p]) + (q ^ p);
        let v = index.get(id);
        if(v === undefined){
            const t = f[p]/(f[p] - f[q]);
            v = near.length;
            index.set(id, v);
            for(let a = 0; a < 3; a++){
                const s = p >> a & 1, e = q >> a & 1;
                pos.push(origin[a] + h*([i, j, k][a] + s + t*(e - s)));
            }
            near.push(d[p] + t*(d[q] - d[p]));
        }
        return v;
    };
    for(let k = 0; k < nz - 1; k++) for(let j = 0; j < ny - 1; j++) for(let i = 0; i < nx - 1; i++){
        const base = i + nx*(j + ny*k);
        let some = 0, all = 1, far = false;
        for(let c = 0; c < 8; c++){
            const at = 2*(base + offset[c]);
            let v = data[at] - level;
            if(v > Math.PI) v -= TwoPi;
            else if(v < -Math.PI) v += TwoPi;
            f[c] = v;
            d[c] = data[at + 1];
            if(v > 0) some = 1; else all = 0;
            if(d[c] >= 1) far = true;
        }
        if(!some || all || !far) continue;
        for(let t = 0; t < 6; t++){
            const tet = Tets[t];
            let mask = 0, low = Infinity, high = -Infinity, reach = 0;
            for(let c = 0; c < 4; c++){
                const v = f[tet[c]];
                if(v > 0) mask |= 1 << c;
                low = Math.min(low, v); high = Math.max(high, v); reach = Math.max(reach, d[tet[c]]);
            }
            if(mask === 0 || mask === 15 || high - low > Math.PI || reach < 1) continue;
            for(const e of Cases[t][mask]) tri.push(vertex(base, i, j, k, e[0], e[1]), vertex(base, i, j, k, e[2], e[3]), vertex(base, i, j, k, e[4], e[5]));
            if(i === 0 || j === 0 || k === 0 || i === nx - 2 || j === ny - 2 || k === nz - 2) hit = true;
        }
    }
    return { pos, tri, near, hit };
}

// Keeps the part of a mesh where near > 1.
function clip({ pos, tri, near }){
    const out = { pos : [], tri : [] }, name = new Map(), cut = new Map();
    const old = (v) => {
        if(!name.has(v)){ name.set(v, out.pos.length/3); out.pos.push(pos[3*v], pos[3*v + 1], pos[3*v + 2]); }
        return name.get(v);
    };
    const between = (u, v) => {
        const id = u < v ? u*near.length + v : v*near.length + u;
        if(!cut.has(id)){
            const t = Math.max(0.05, Math.min(0.95, (near[u] - 1)/(near[u] - near[v])));
            cut.set(id, out.pos.length/3);
            for(let k = 0; k < 3; k++) out.pos.push(pos[3*u + k] + t*(pos[3*v + k] - pos[3*u + k]));
        }
        return cut.get(id);
    };
    for(let t = 0; t < tri.length; t += 3){
        const v = [tri[t], tri[t + 1], tri[t + 2]], keep = v.map((w) => near[w] > 1), count = keep.filter(Boolean).length;
        if(count === 0) continue;
        if(count === 3){ out.tri.push(...v.map(old)); continue; }
        const s = count === 1 ? keep.indexOf(true) : (keep.indexOf(false) + 1) % 3, [a, b, c] = [v[s], v[(s + 1) % 3], v[(s + 2) % 3]];
        if(count === 1) out.tri.push(old(a), between(a, b), between(a, c));
        else{
            const bc = between(b, c), ca = between(a, c);
            out.tri.push(old(a), old(b), bc, old(a), bc, ca);
        }
    }
    return out;
}

// Boundary loops, each in the direction of its triangles.
export function boundaryLoops(tri){
    const next = new Map(), edges = new Set(), size = 1 + tri.reduce((m, v) => Math.max(m, v), 0);
    for(let t = 0; t < tri.length; t += 3) for(let k = 0; k < 3; k++) edges.add(tri[t + k]*size + tri[t + (k + 1) % 3]);
    for(let t = 0; t < tri.length; t += 3) for(let k = 0; k < 3; k++){
        const a = tri[t + k], b = tri[t + (k + 1) % 3];
        if(!edges.has(b*size + a)) next.set(a, b);
    }
    const loops = [];
    while(next.size){
        const loop = [];
        let v = next.keys().next().value;
        while(next.has(v)){ loop.push(v); const w = next.get(v); next.delete(v); v = w; }
        loops.push(loop);
    }
    return loops;
}

// Euler characteristic of each connected piece, and the piece of each vertex.
export function pieces(tri, count){
    const parent = Int32Array.from({ length : count }, (_, i) => i);
    const find = (v) => { while(parent[v] !== v) v = parent[v] = parent[parent[v]]; return v; };
    const chi = new Map(), used = new Uint8Array(count);
    let edges = new Set();
    for(let t = 0; t < tri.length; t += 3) for(let k = 0; k < 3; k++){
        const a = tri[t + k], b = tri[t + (k + 1) % 3];
        used[a] = 1;
        parent[find(a)] = find(b);
        edges.add(a < b ? a*count + b : b*count + a);
    }
    const add = (v, n) => { const r = find(v); chi.set(r, (chi.get(r) || 0) + n); };
    for(let v = 0; v < count; v++) if(used[v]) add(v, 1);
    for(const e of edges) add(Math.floor(e/count), -1);
    for(let t = 0; t < tri.length; t += 3) add(tri[t], 1);
    const names = [...chi.keys()], piece = Int32Array.from({ length : count }, (_, v) => used[v] ? names.indexOf(find(v)) : -1);
    return { chi : names.map((r) => chi.get(r)), piece };
}

// The boundary loops of a clipped mesh, each with the component c it runs along, its positions q there in
// units of edges, and how often it winds around.
function followLoops(mesh, curves, segs, cls){
    const before = [];
    let count = 0;
    curves.forEach((p, c) => { before[c] = count; if(cls[c]) count += p.length; });
    return boundaryLoops(mesh.tri).map((loop) => {
        const where = loop.map((v) => nearestSegment(segs, mesh.pos[3*v], mesh.pos[3*v + 1], mesh.pos[3*v + 2]));
        const c = segs[8*where[0][1] + 7], n = curves[c].length;
        if(where.some((w) => segs[8*w[1] + 7] !== c)) return { loop, c : -1, q : [], wind : NaN };
        const s = where.map((w) => w[1] - before[c] + w[2]), q = [s[0]];
        for(let k = 1; k <= s.length; k++){ const d = s[k % s.length] - s[k - 1]; q.push(q[k - 1] + d - n*Math.round(d/n)); }
        return { loop, c, q, wind : Math.round((q[s.length] - q[0])/n) };
    });
}

// The loops, if every component c has |a_c| sheets that reach it, all on the proper side; or else a string that
// says what is wrong. A stray hole means that the tube around the link is too wide to see how the surface
// meets the link, which calls for a finer grid.
function checkLoops(mesh, curves, segs, cls){
    const loops = followLoops(mesh, curves, segs, cls), turns = curves.map(() => 0), active = curves.map((_, c) => c).filter((c) => cls[c]);
    if(loops.some((l) => l.c < 0 || l.wind === 0)) return "the grid is too coarse near the link";
    for(const l of loops) turns[l.c] += l.wind;
    if(active.some((c) => Math.abs(turns[c]) !== Math.abs(cls[c]))) return "some sheets do not reach the link";
    const sign = Math.sign(turns[active[0]]*cls[active[0]]);
    if(active.some((c) => turns[c] !== sign*cls[c])) return "the surface has inconsistent orientations";
    return { loops, sign };
}

// Joins the cut boundary to the link. Returns the finished mesh, or a string that says what went wrong.
function stitch(mesh, curves, segs, cls){
    const starts = [], checked = checkLoops(mesh, curves, segs, cls);
    if(typeof checked === "string") return checked;
    const { loops : found, sign } = checked;
    let at = 0;
    curves.forEach((p, c) => { starts[c] = at; at += p.length; });

    const pos = [], canon = [], tri = [], rims = [];
    for(const { loop, c, q, wind } of found){
        const n = curves[c].length, dir = Math.sign(wind), total = Math.abs(wind)*n;
        const s = q.map((v) => v*dir);
        for(let k = 1; k < s.length; k++) s[k] = Math.max(s[k], s[k - 1]);
        const from = Math.ceil(s[0]), first = canon.length, node = (i) => (((dir*i) % n) + n) % n;
        for(let i = 0; i < total; i++){
            const m = node(from + i);
            pos.push(...curves[c][m]);
            canon.push(starts[c] + m);
        }
        rims.push({ first, count : total, comp : c });
        const P = (i) => first + i % total, Q = (j) => -1 - loop[j % loop.length];
        for(let i = 0, j = 0; i < total || j < loop.length;){
            if(j === loop.length || (i < total && from + i + 1 <= s[j + 1])){ tri.push(Q(j), P(i), P(i + 1)); i++; }
            else{ tri.push(Q(j + 1), Q(j), P(i)); j++; }
        }
    }
    const fixed = canon.length;
    for(let k = 0; k < tri.length; k++) if(tri[k] < 0) tri[k] = fixed - 1 - tri[k];
    for(const v of mesh.tri) tri.push(fixed + v);
    for(const v of mesh.pos) pos.push(v);
    // Turn the surface so that its boundary runs along a_c times component c.
    if(sign > 0) for(let t = 0; t < tri.length; t += 3) [tri[t], tri[t + 1]] = [tri[t + 1], tri[t]];
    return { pos : Float64Array.from(pos), tri : Int32Array.from(tri), fixed, canon : Int32Array.from(canon), rims };
}

// A smooth closed curve through the corners, sampled at equal steps.
export function smoothCurve(points, count){
    const n = points.length, fine = [], parts = Math.max(4, Math.ceil(6*count/n));
    for(let i = 0; i < n; i++){
        const [a, b, c, d] = [-1, 0, 1, 2].map((k) => points[(i + k + n) % n]);
        for(let j = 0; j < parts; j++){
            const t = j/parts, t2 = t*t, t3 = t2*t;
            fine.push([0, 1, 2].map((k) => (2*b[k] + (c[k] - a[k])*t + (2*a[k] - 5*b[k] + 4*c[k] - d[k])*t2 + (3*b[k] - a[k] - 3*c[k] + d[k])*t3)/2));
        }
    }
    return resample(fine, count);
}

// How often each component with a_c = 0 passes through the level set.
function crossings(curves, cls, phases, level){
    return curves.map((p, c) => {
        if(cls[c]) return [];
        const f = phases[c].map((v) => wrap(v - level)), out = [];
        f.forEach((v, i) => { const w = f[(i + 1) % f.length]; if((v > 0) !== (w > 0) && Math.abs(v - w) < Math.PI) out.push(p[i]); });
        return out;
    });
}

// `sample(segs, reach, grid)` evaluates the field on a grid. `detail` is the number of mesh edges that would
// fit along the link's longest side. Returns the mesh, the smoothed curves and a report.
export async function buildSurface(curves, cls, sample, { detail = 80, maxGrid = 176, progress = () => {} } = {}){
    const active = cls.map((a, c) => a ? c : -1).filter((c) => c >= 0);
    if(!active.length) throw new Error("Choose a non-zero class.");
    const bounds = (list) => [0, 1, 2].map((k) => {
        let lo = Infinity, hi = -Infinity;
        for(const c of list) for(const p of curves[c]){ lo = Math.min(lo, p[k]); hi = Math.max(hi, p[k]); }
        return [lo, hi];
    });
    const box = bounds(active), side = Math.max(...box.map(([l, h]) => h - l)), edge = side/detail;
    const smooth = curves.map((p) => smoothCurve(p, Math.max(24, Math.round(curveLength(p)/edge))));
    const room = clearance(active.map((c) => smooth[c]));
    const segs = segmentList(smooth, cls), sheets = (c) => ReachPerSheet*(Math.abs(cls[c]) - 1), most = Math.max(...active.map(sheets));
    let why = "", margin = 0.3, fine = 1;
    for(let attempt = 0; attempt < 7; attempt++){
        const span = box.map(([l, h]) => h - l + 2*margin*side), longest = Math.max(...span);
        // The cut must leave room for the sheets of the nearest other strand.
        const wanted = fine*Math.max(64*(1 + margin), longest*2.1*(BestReach + most)/room), cells = Math.min(maxGrid, wanted), h = longest/cells;
        const spare = room/(2.05*h) - most;
        if(spare < LeastReach) throw new Error("Some strands are too close together for a surface at this grid size. Let the link flow first.");
        const reach = cls.map((_, c) => (Math.min(BestReach, spare) + sheets(c))*h);
        const grid = { h, origin : box.map(([l], k) => l - margin*side), size : span.map((s) => Math.ceil(s/h) + 1) };
        progress("Computing the solid angle on " + grid.size.join(" × ") + " points");
        const data = await sample(segs, reach, grid);
        const phases = smooth.map((p, c) => cls[c] ? null : p.map((q) => phaseAt(segs, ...q)));

        // Try levels across the circle, staying away from 0, the value at infinity.
        progress("Comparing level sets");
        const tried = [];
        let hits = 0;
        for(let k = 1; k < Levels; k++){
            const level = wrap(TwoPi*k/Levels), raw = march(data, grid, level);
            if(raw.hit){ tried.push(null); hits++; continue; }
            const mesh = clip(raw);
            const checked = checkLoops(mesh, smooth, segs, cls);
            if(typeof checked === "string"){ tried.push(null); why = checked; continue; }
            const { chi } = pieces(mesh.tri, mesh.pos.length/3);
            const holes = crossings(smooth, cls, phases, level).reduce((s, l) => s + l.length, 0);
            tried.push({ level, score : chi.reduce((a, b) => a + b, 0) - holes });
        }
        // Best score first; among equals, the middle of the longest run, where the level is most regular.
        const order = tried.map((t, i) => {
            if(!t) return null;
            let a = i, b = i;
            while(tried[a - 1] && tried[a - 1].score === t.score) a--;
            while(tried[b + 1] && tried[b + 1].score === t.score) b++;
            return { ...t, rank : 1000*t.score + 10*(b - a) - Math.abs(2*i - a - b) - 0.1*Math.abs(i - (Levels - 2)/2) };
        }).filter(Boolean).sort((a, b) => b.rank - a.rank);
        for(const { level } of order){
            progress("Joining the surface to the link");
            const raw = march(data, grid, level), g = [0, 0, 0];
            const crosses = (m, enough) => crossingTriangles(m.pos, m.tri, m.canon, m.fixed, enough).length >= enough;
            // A rough version shows bad failures before the slow part, though it may have a few crossings itself.
            const rough = stitch(clip(raw), smooth, segs, cls);
            if(typeof rough === "string" || crosses(rough, 300)){ why = typeof rough === "string" ? rough : "the surface crosses itself"; continue; }
            for(let v = 0; v < raw.near.length; v++){
                const p = [raw.pos[3*v], raw.pos[3*v + 1], raw.pos[3*v + 2]];
                if(raw.near[v] < 0.8) continue;
                for(let round = 0; round < 2; round++){
                    const f = wrap(phaseAt(segs, ...p) - level);
                    gradientAt(segs, ...p, g);
                    const s = f/(g[0]*g[0] + g[1]*g[1] + g[2]*g[2]), far = Math.abs(s)*Math.hypot(...g), t = far > 0.3*h ? s*0.3*h/far : s;
                    for(let k = 0; k < 3; k++) p[k] -= t*g[k];
                }
                raw.pos[3*v] = p[0]; raw.pos[3*v + 1] = p[1]; raw.pos[3*v + 2] = p[2];
            }
            const mesh = stitch(clip(raw), smooth, segs, cls);
            if(typeof mesh === "string"){ why = mesh; continue; }
            if(crosses(mesh, 1)){ why = "the surface crosses itself"; continue; }
            const holes = crossings(smooth, cls, phases, level);
            return { mesh, curves : smooth, edge, holes, report : { level : ((level + TwoPi) % TwoPi)/TwoPi, grid : grid.size, ...describe(mesh, holes) } };
        }
        if(hits > Levels/2){ why = "the surface leaves the grid"; margin *= 2.2; }
        else if(wanted >= maxGrid) break;
        else fine *= 1.4;
    }
    throw new Error("No clean surface found: " + why + ". Letting the link flow first usually helps.");
}

// Topology of the surface in the exterior of the link.
export function describe(mesh, holes){
    const count = mesh.pos.length/3, { chi, piece } = pieces(mesh.tri, count), pierced = chi.map(() => 0);
    for(const p of holes.flat()){
        let best = Infinity, at = 0;
        for(let v = 0; v < count; v++) if(piece[v] >= 0){
            const d = (mesh.pos[3*v] - p[0])**2 + (mesh.pos[3*v + 1] - p[1])**2 + (mesh.pos[3*v + 2] - p[2])**2;
            if(d < best){ best = d; at = piece[v]; }
        }
        pierced[at]++;
    }
    const rims = chi.map(() => 0);
    for(const r of mesh.rims) rims[piece[r.first]]++;
    return { chi : chi.map((x, i) => x - pierced[i]), genus : chi.map((x, i) => (2 - x - rims[i])/2), rims, pierced,
        norm : chi.reduce((s, x, i) => s + Math.max(0, pierced[i] - x), 0) };
}
