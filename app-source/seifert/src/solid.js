// Turns a surface into a closed solid of a given thickness for printing. Lengths are in millimetres.
//
// A plain sheet is made from two copies of the mesh, moved apart along the normals, and a wall along the rim.
// That fails where the surface comes closer to itself than the thickness, where it bends too sharply, and where
// several sheets meet along the link. Then, and whenever there is a tube around the link or a pattern of holes,
// the solid is a set of points described by distances, found by marching tetrahedra on a fine grid. Parts that
// touch fuse into one closed body.

import { Cases, Tets } from "./surface.js";
import { crossingTriangles, shape } from "./evolve.js";
import { simplify } from "./simplify.js";

const CellsPerThickness = 4, CellsPerDiameter = 160;
const MostTriangles = 6e6, TrianglesPerCell = 10.5;      // the second: triangles per grid square of area, measured
const Slack = 0.02;                                       // mm that simplifying the mesh may move it
const Block = 16;                                         // the grid is stored in cubes of this many nodes

// The largest distance between two points of a union of balls with centres x, from the extreme balls in many
// directions. All radii are 0 if none are given.
export function diameter(x, radius = new Float64Array(x.length/3)){
    const Directions = 600, picked = new Set();
    for(let d = 0; d < Directions; d++){
        const c = (d + 0.5)/Directions, r = Math.sqrt(1 - c*c), a = 2.399963*d, u = r*Math.cos(a), v = r*Math.sin(a);
        let lo = Infinity, hi = -Infinity, l = 0, h = 0;
        for(let i = 0; i < x.length; i += 3){
            const s = u*x[i] + v*x[i + 1] + c*x[i + 2], e = radius[i/3];
            if(s - e < lo){ lo = s - e; l = i; }
            if(s + e > hi){ hi = s + e; h = i; }
        }
        picked.add(l); picked.add(h);
    }
    const list = [...picked];
    let best = 0;
    for(const i of list) for(const j of list) best = Math.max(best, Math.hypot(x[i] - x[j], x[i + 1] - x[j + 1], x[i + 2] - x[j + 2]) + radius[i/3] + radius[j/3]);
    return best;
}

// Connected pieces of a triangle mesh, with the volume each encloses.
function pieces(pos, tri){
    const up = Int32Array.from({ length : pos.length/3 }, (_, i) => i), volume = new Map();
    const root = (v) => { while(up[v] !== v) v = up[v] = up[up[v]]; return v; };
    for(let t = 0; t < tri.length; t += 3){ up[root(tri[t])] = root(tri[t + 1]); up[root(tri[t + 1])] = root(tri[t + 2]); }
    for(let t = 0; t < tri.length; t += 3){
        const [a, b, c] = [3*tri[t], 3*tri[t + 1], 3*tri[t + 2]], r = root(tri[t]);
        const v = pos[a]*(pos[b + 1]*pos[c + 2] - pos[b + 2]*pos[c + 1]) + pos[a + 1]*(pos[b + 2]*pos[c] - pos[b]*pos[c + 2]) + pos[a + 2]*(pos[b]*pos[c + 1] - pos[b + 1]*pos[c]);
        volume.set(r, (volume.get(r) || 0) + v/6);
    }
    return { root, volume };
}

// V - E + F, with vertices renamed by `name`.
function euler(tri, name){
    const points = new Set(), edges = new Set();
    let most = 0;
    for(const v of tri) most = Math.max(most, name(v) + 1);
    for(let t = 0; t < tri.length; t += 3) for(let k = 0; k < 3; k++){
        const a = name(tri[t + k]), b = name(tri[t + (k + 1) % 3]);
        points.add(a);
        edges.add(Math.min(a, b)*most + Math.max(a, b));
    }
    return points.size - edges.size + tri.length/3;
}

// Two copies half a thickness to either side, and a wall along the rim.
function sandwich(x, normal, tri, half){
    const n = x.length/3, pos = new Float64Array(6*n), out = [], open = new Map();
    for(let i = 0; i < 3*n; i++){ pos[i] = x[i] + half*normal[i]; pos[3*n + i] = x[i] - half*normal[i]; }
    for(let t = 0; t < tri.length; t += 3){
        const [a, b, c] = [tri[t], tri[t + 1], tri[t + 2]];
        out.push(a, b, c, c + n, b + n, a + n);
        for(const [p, q] of [[a, b], [b, c], [c, a]]) if(!open.delete(q*n + p)) open.set(p*n + q, [p, q]);
    }
    for(const [p, q] of open.values()) out.push(q, p, p + n, q, p + n, q + n);
    return { pos, tri : Int32Array.from(out) };
}

// Averages unit normals over neighbours.
function smooth(normal, { first, near }, rounds){
    for(let round = 0; round < rounds; round++){
        const old = normal.slice();
        for(let v = 0; v < first.length - 1; v++){
            const m = [0, 1, 2].map((k) => { let s = 2*old[3*v + k]; for(let i = first[v]; i < first[v + 1]; i++) s += old[3*near[i] + k]; return s; }), l = Math.hypot(...m) || 1;
            for(let k = 0; k < 3; k++) normal[3*v + k] = m[k]/l;
        }
    }
}

// Is the sandwich free of folds and self-crossings?
function sound(x, tri, solid){
    const n = x.length/3, normal = (p, a, b, c) => {
        const u = [0, 1, 2].map((k) => p[3*b + k] - p[3*a + k]), v = [0, 1, 2].map((k) => p[3*c + k] - p[3*a + k]);
        return [u[1]*v[2] - u[2]*v[1], u[2]*v[0] - u[0]*v[2], u[0]*v[1] - u[1]*v[0]];
    };
    for(let t = 0; t < tri.length; t += 3){
        const [a, b, c] = [tri[t], tri[t + 1], tri[t + 2]], m = normal(x, a, b, c);
        for(const s of [0, n]) if(normal(solid.pos, a + s, b + s, c + s).reduce((r, v, k) => r + v*m[k], 0) <= 0) return false;
    }
    return crossingTriangles(solid.pos, solid.tri, null, 0, 1).length === 0;
}

// Squared distance from the point (px, py, pz) to the triangle with corners at a, b, c in x. Puts the nearest
// point in `at`.
function distance2(x, a, b, c, px, py, pz, at){
    const ux = x[b] - x[a], uy = x[b + 1] - x[a + 1], uz = x[b + 2] - x[a + 2], vx = x[c] - x[a], vy = x[c + 1] - x[a + 1], vz = x[c + 2] - x[a + 2];
    const wx = px - x[a], wy = py - x[a + 1], wz = pz - x[a + 2];
    const uu = ux*ux + uy*uy + uz*uz, uv = ux*vx + uy*vy + uz*vz, vv = vx*vx + vy*vy + vz*vz, wu = wx*ux + wy*uy + wz*uz, wv = wx*vx + wy*vy + wz*vz;
    const det = uu*vv - uv*uv, clip = (v) => v < 0 ? 0 : v > 1 ? 1 : v, to = (s, r) => (wx - s*ux - r*vx)**2 + (wy - s*uy - r*vy)**2 + (wz - s*uz - r*vz)**2;
    let s = (vv*wu - uv*wv)/det, r = (uu*wv - uv*wu)/det, d;
    if(s >= 0 && r >= 0 && s + r <= 1) d = to(s, r);
    else{
        const e = clip((wv - wu + uu - uv)/(uu - 2*uv + vv)), f = clip(wu/uu), g = clip(wv/vv), df = to(f, 0), dg = to(0, g);
        d = to(1 - e, e); s = 1 - e; r = e;
        if(df < d){ d = df; s = f; r = 0; }
        if(dg < d){ d = dg; s = 0; r = g; }
    }
    at[0] = x[a] + s*ux + r*vx; at[1] = x[a + 1] + s*uy + r*vy; at[2] = x[a + 2] + s*uz + r*vz;
    return d;
}

// The points within `half` of the surface, except in its holes, and within `radius` of the curves, on a grid
// with spacing h. A point lies in a hole if the nearest point of the surface does.
function thicken(x, tri, half, h, dots, curves, radius){
    const pad = half + 1.8*h, deep = dots ? -1 : half - 1.8*h, lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for(let i = 0; i < x.length; i++){ lo[i % 3] = Math.min(lo[i % 3], x[i] - pad); hi[i % 3] = Math.max(hi[i % 3], x[i] + pad); }
    for(const c of curves) for(const p of c) for(let k = 0; k < 3; k++){ lo[k] = Math.min(lo[k], p[k] - radius - 1.8*h); hi[k] = Math.max(hi[k], p[k] + radius + 1.8*h); }
    const from = lo.map((v) => v - 1.37*h), blocks = hi.map((v, k) => Math.ceil((v - from[k])/h/Block) + 1);
    // For each node: distance to the surface, the level set by the nearest point if there are holes, and the final level.
    const table = new Int32Array(blocks[0]*blocks[1]*blocks[2]).fill(-1), away = [], level = [], store = [], where = [];
    const [BX, BY] = blocks, place = (i, j, k) => (i >> 4) + BX*((j >> 4) + BY*(k >> 4)), inside = (i, j, k) => (i & 15) + Block*((j & 15) + Block*(k & 15));
    const block = (i, j, k) => {
        const p = place(i, j, k);
        if(table[p] < 0){
            table[p] = store.length;
            where.push([i >> 4, j >> 4, k >> 4]);
            for(const l of dots ? [away, level, store] : [away, store]) l.push(new Float32Array(Block**3).fill(Infinity));
        }
        return table[p];
    };
    const first = [0, 0, 0], last = [0, 0, 0], at = [0, 0, 0];
    for(let t = 0; t < tri.length; t += 3){
        const a = 3*tri[t], b = 3*tri[t + 1], c = 3*tri[t + 2];
        for(let k = 0; k < 3; k++){
            first[k] = Math.ceil((Math.min(x[a + k], x[b + k], x[c + k]) - pad - from[k])/h);
            last[k] = Math.floor((Math.max(x[a + k], x[b + k], x[c + k]) + pad - from[k])/h);
        }
        const ux = x[b] - x[a], uy = x[b + 1] - x[a + 1], uz = x[b + 2] - x[a + 2], vx = x[c] - x[a], vy = x[c + 1] - x[a + 1], vz = x[c + 2] - x[a + 2];
        let nx = uy*vz - uz*vy, ny = uz*vx - ux*vz, nz = ux*vy - uy*vx;
        const l = Math.hypot(nx, ny, nz);
        if(!(l > 0)) continue;                  // its edges belong to other triangles
        nx /= l; ny /= l; nz /= l;
        const near = dots ? [0, 1, 2].map((k) => 4*dots.near[t + k]).filter((o) => o >= 0 && dots.centers[o + 3] > 0) : [];
        // The level at distance d from the surface, if `at` is the nearest point. The edge of a hole is rounded, as
        // the grid would leave a sharp one ragged, but not so far that it reaches the next hole or the link.
        const cut = (d) => {
            let f = d - half;
            for(const o of near){
                const r = dots.centers[o + 3], round = Math.min(half, r*(1/dots.fill - 1)), g = r - Math.hypot(at[0] - dots.centers[o], at[1] - dots.centers[o + 1], at[2] - dots.centers[o + 2]) + round, e = d - half + round;
                f = Math.max(f, Math.min(0, Math.max(e, g)) + Math.hypot(Math.max(0, e), Math.max(0, g)) - round);
            }
            return f;
        };
        for(let k = first[2]; k <= last[2]; k++) for(let j = first[1]; j <= last[1]; j++) for(let i = first[0]; i <= last[0]; i++){
            const px = from[0] + h*i, py = from[1] + h*j, pz = from[2] + h*k, off = Math.abs((px - x[a])*nx + (py - x[a + 1])*ny + (pz - x[a + 2])*nz);
            if(off > pad) continue;
            const s = table[place(i, j, k)], c0 = inside(i, j, k);
            if(!dots && s >= 0 && away[s][c0] <= Math.max(off, deep)) continue;       // below `deep` only the sign matters
            const d = Math.sqrt(distance2(x, a, b, c, px, py, pz, at));
            if(d > pad) continue;
            const m = block(i, j, k);
            if(dots){
                if(d < away[m][c0]) level[m][c0] = cut(d);
                // Another sheet may fill a hole of the nearest one.
                if(d < off + 1e-9*h) store[m][c0] = Math.min(store[m][c0], cut(d));
            }
            if(d < away[m][c0]) away[m][c0] = d;
        }
    }
    for(let m = 0; m < store.length; m++) for(let c = 0; c < Block**3; c++) store[m][c] = Math.min(store[m][c], dots ? level[m][c] : away[m][c] - half);
    for(const curve of curves) curve.forEach((p, i) => {
        const q = curve[(i + 1) % curve.length], u = q.map((v, k) => v - p[k]), uu = u[0]**2 + u[1]**2 + u[2]**2, r = radius + 1.8*h;
        for(let k = 0; k < 3; k++){ first[k] = Math.ceil((Math.min(p[k], q[k]) - r - from[k])/h); last[k] = Math.floor((Math.max(p[k], q[k]) + r - from[k])/h); }
        for(let k = first[2]; k <= last[2]; k++) for(let j = first[1]; j <= last[1]; j++) for(let i = first[0]; i <= last[0]; i++){
            const wx = from[0] + h*i - p[0], wy = from[1] + h*j - p[1], wz = from[2] + h*k - p[2], s = Math.max(0, Math.min(1, (wx*u[0] + wy*u[1] + wz*u[2])/uu));
            const d = Math.hypot(wx - s*u[0], wy - s*u[1], wz - s*u[2]);
            if(d > r) continue;
            const m = block(i, j, k), c = inside(i, j, k);
            store[m][c] = Math.min(store[m][c], d - radius);
        }
    });
    // Keep the level a little away from the nodes, so that no triangle degenerates.
    const value = (i, j, k) => {
        const p = table[place(i, j, k)], f = p < 0 ? Infinity : store[p][inside(i, j, k)];
        return f > 0 ? Math.max(f, 0.05*h) : Math.min(f, -0.05*h);
    };
    const pos = [], out = [], names = new Map(), f = new Float64Array(8), NX = BX*Block, NY = BY*Block;
    for(const [bi, bj, bk] of where) for(let c = 0; c < Block**3; c++){
        const i = bi*Block + (c & 15), j = bj*Block + (c >> 4 & 15), k = bk*Block + (c >> 8);
        if(!(store[table[place(i, j, k)]][c] < Infinity)) continue;
        let up = 0;
        for(let q = 0; q < 8; q++){ f[q] = value(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2)); if(f[q] > 0) up++; }
        if(up === 0 || up === 8) continue;
        const vertex = (p, q) => {
            if(p > q) [p, q] = [q, p];
            const pi = i + (p & 1), pj = j + (p >> 1 & 1), pk = k + (p >> 2), key = 8*(pi + NX*(pj + NY*pk)) + (q ^ p);
            let v = names.get(key);
            if(v === undefined){
                names.set(key, v = pos.length/3);
                const s = f[p]/(f[p] - f[q]), way = q ^ p;
                pos.push(from[0] + h*(pi + s*(way & 1)), from[1] + h*(pj + s*(way >> 1 & 1)), from[2] + h*(pk + s*(way >> 2)));
            }
            return v;
        };
        for(let n = 0; n < 6; n++){
            const mask = Tets[n].reduce((m, q, b) => m | (f[q] > 0) << b, 0);
            for(const e of Cases[n][mask]) out.push(vertex(e[0], e[1]), vertex(e[2], e[3]), vertex(e[4], e[5]));
        }
    }
    return { pos : Float64Array.from(pos), tri : Int32Array.from(out) };
}

// Drops unused vertices, and closed shells that bound a cavity inside the solid.
function tidy({ pos, tri }){
    const { root, volume } = pieces(pos, tri), name = new Int32Array(pos.length/3).fill(-1), p = [], out = [];
    let cavities = 0, total = 0, count = 0;
    for(const v of volume.values()) if(v > 0){ count++; total += v; }else cavities++;
    for(let t = 0; t < tri.length; t++){
        const v = tri[t];
        if(volume.get(root(v)) <= 0) continue;
        if(name[v] < 0){ name[v] = p.length/3; p.push(pos[3*v], pos[3*v + 1], pos[3*v + 2]); }
        out.push(name[v]);
    }
    return { pos : Float64Array.from(p), tri : Int32Array.from(out), cavities, pieces : count, volume : total };
}

// The surface as a print whose two farthest points are `wide` apart, with sheets `thick` thick. Thickness 0
// gives the bare surface. The options, in the units of the surface:
//     tube : { curves, radius, free }     a tube around the link; free[c] if component c does not bound the surface
//     dots : { centers, near, fill }      holes, as made by dots.js
//     pierced                             how often free components pass through the surface
// `fused` tells whether filling in the thickness changed the topology; it is not worked out if there are holes.
export function printable(surface, wide, thick, { tube = null, dots = null, pierced = 0 } = {}){
    if(!(wide >= 1 && wide <= 5000)) throw new Error("Choose a diameter between 1 and 5000 mm.");
    if(!(thick >= 0)) throw new Error("Choose a thickness of 0 mm or more.");
    if(thick > wide/4) throw new Error(`For a diameter of ${wide} mm the thickness can be at most ${wide/4} mm.`);
    if(tube && !(tube.radius > 0) || thick === 0) tube = null;
    const { tri, canon, fixed } = surface, { normal } = shape(surface), across = diameter(surface.pos), half = thick/2;
    const scaled = (s) => surface.pos.map((v) => s*v);
    let scale = (wide - thick)/across, x = scaled(scale), solid = null, fused = false, grid = 0, radius = 0;
    if(thick === 0) solid = { pos : x, tri, pieces : pieces(x, tri).volume.size, volume : 0 };
    else if(!tube && !dots){
        // Smoother normals often cure a fold at the rim, where the surface can twist quickly.
        for(const rounds of [0, 4, 12]){
            smooth(normal, surface, rounds);
            let made;
            x = scaled(scale = (wide - thick)/across);
            for(let round = 0; round < 4; round++){
                made = sandwich(x, normal, tri, half);
                const error = wide - diameter(made.pos);
                if(Math.abs(error) < 1e-4*wide) break;
                x = scaled(scale += error/across);
            }
            if(sound(x, tri, made)){ solid = tidy(made); break; }
        }
    }
    if(!solid){
        const curves = tube ? tube.curves : [], n = surface.pos.length/3, points = Float64Array.from([...surface.pos, ...curves.flat(2)]);
        scale = (wide - thick)/across;
        for(let round = 0; round < 8; round++) scale *= wide/diameter(points.map((v) => scale*v), Float64Array.from({ length : points.length/3 }, (_, i) => i < n ? half : scale*tube.radius));
        x = scaled(scale);
        radius = tube ? scale*tube.radius : 0;
        const laid = curves.map((c) => c.map((p) => p.map((v) => scale*v)));
        let area = 0;
        for(let t = 0; t < tri.length; t += 3){
            const p = [0, 1, 2].map((k) => 3*tri[t + k]), u = [0, 1, 2].map((k) => x[p[1] + k] - x[p[0] + k]), v = [0, 1, 2].map((k) => x[p[2] + k] - x[p[0] + k]);
            area += Math.hypot(u[1]*v[2] - u[2]*v[1], u[2]*v[0] - u[0]*v[2], u[0]*v[1] - u[1]*v[0]);       // both sides
        }
        for(const c of laid) c.forEach((p, i) => { area += 2*Math.PI*radius*Math.hypot(...p.map((v, k) => v - c[(i + 1) % c.length][k])); });
        // A step above 0.29 thicknesses would let a grid edge reach past the middle of the sheet. A tube thinner
        // than the sheet it borders disappears in it.
        const rod = tube && tube.free.some((f) => f) && 2*radius < thick, thin = rod ? 2*radius : thick, least = Math.sqrt(TrianglesPerCell*area/MostTriangles);
        grid = Math.max(Math.min(thin/CellsPerThickness, wide/CellsPerDiameter), least);
        if(grid > 0.29*thin) throw new Error(rod ? "The tube around the link is too thin to print at this size. Make it thicker with the Link slider." :
            `At this size a sheet that thin needs too fine a grid. Use a thickness of at least ${(Math.ceil(10*least/0.29)/10).toFixed(1)} mm or a smaller diameter.`);
        const raw = thicken(x, tri, half, grid, dots && { ...dots, centers : dots.centers.map((v) => scale*v) }, laid, radius);
        fused = !dots && euler(raw.tri, (v) => v) !== 2*(euler(tri, (v) => v < fixed ? canon[v] : fixed + v) - (tube ? pierced : 0));
        const whole = tidy(raw);
        solid = { ...whole, ...simplify(whole.pos, whole.tri, Math.min(Slack, thin/80)) };
    }
    // Stand it on the plane z = 0, centred.
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity], pos = solid.pos;
    for(let i = 0; i < pos.length; i++){ lo[i % 3] = Math.min(lo[i % 3], pos[i]); hi[i % 3] = Math.max(hi[i % 3], pos[i]); }
    const shift = [-(lo[0] + hi[0])/2, -(lo[1] + hi[1])/2, -lo[2]];
    return { pos : pos.map((v, i) => v + shift[i % 3]), tri : solid.tri, box : hi.map((v, k) => v - lo[k]), diameter : diameter(pos), volume : solid.volume, pieces : solid.pieces, fused, grid, radius };
}

// The text of an OBJ file, in parts. One unit is a millimetre.
export function objText({ pos, tri }, title){
    const parts = [];
    let lines = [`# ${title}`, "# Units: millimetres"];
    const add = (line) => { lines.push(line); if(lines.length > 50000){ parts.push(lines.join("\n") + "\n"); lines = []; } };
    for(let i = 0; i < pos.length; i += 3) add(`v ${pos[i].toFixed(4)} ${pos[i + 1].toFixed(4)} ${pos[i + 2].toFixed(4)}`);
    for(let t = 0; t < tri.length; t += 3) add(`f ${tri[t] + 1} ${tri[t + 1] + 1} ${tri[t + 2] + 1}`);
    parts.push(lines.join("\n") + "\n");
    return parts;
}
