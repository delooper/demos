// Lays out a link diagram by circle packing, and lifts the result to a curve in space.
//
// The diagram cuts the sphere into faces. One face is removed, the rest are triangulated, and every
// vertex gets a circle so that adjacent circles touch. The radii come from the iteration of Collins and
// Stephenson, "A circle packing algorithm" (2003). Started from CirclePacking.ts and Lift.ts of
// qsec-vis, which follow Regina's Link::svg() and Link::spatial().

import { Diagram } from "./diagram.js";

const ArcPoints = 2;            // circles along the arc between two crossings
const LoopPoints = 6;           // the same for an arc that returns to its own crossing
const Tolerance = 1e-7;
const MaxSweeps = 6000;
const PreferDrawn = 2;          // how much better another outer face has to be than the drawn one
const Bump = 0.6;               // height at a crossing, as a fraction of the radius of its circle
export const CoarseSamples = 4;  // enough to keep the link type: each stretch stays in its own circle
const SamplesPerCircle = 12;

function packRadii(count, triangles, boundary){
    const petals = Array.from({ length : count }, () => []);
    for(const [a, b, c] of triangles){
        petals[a].push(b, c);
        petals[b].push(c, a);
        petals[c].push(a, b);
    }
    const aim = new Float64Array(count).fill(2*Math.PI);
    for(const v of boundary) aim[v] = Math.PI*(1 - 2/boundary.length);
    const r = new Float64Array(count).fill(1);
    for(let sweep = 0; sweep < MaxSweeps; sweep++){
        let worst = 0;
        for(let v = 0; v < count; v++){
            const around = petals[v], k = around.length/2;
            if(k === 0) continue;
            let angle = 0;
            for(let i = 0; i < around.length; i += 2){
                const p = r[around[i]], q = r[around[i + 1]];
                angle += 2*Math.asin(Math.min(1, Math.sqrt(p*q/((r[v] + p)*(r[v] + q)))));
            }
            worst = Math.max(worst, Math.abs(angle - aim[v]));
            const now = Math.sin(angle/(2*k)), then = Math.sin(aim[v]/(2*k));
            r[v] *= now/(1 - now)*(1 - then)/then;
        }
        if(worst < Tolerance) break;
    }
    return r;
}

function placeCenters(r, triangles){
    const across = new Map();
    triangles.forEach((t, i) => { for(let k = 0; k < 3; k++) across.set(t[k] + "," + t[(k + 1) % 3], i); });
    const at = new Array(r.length), [a, b] = triangles[0];
    at[a] = { x : 0, y : 0 };
    at[b] = { x : r[a] + r[b], y : 0 };
    const seen = new Set([0]), queue = [0];
    for(let head = 0; head < queue.length; head++){
        const t = triangles[queue[head]];
        for(let k = 0; k < 3; k++){
            const u = t[k], v = t[(k + 1) % 3], w = t[(k + 2) % 3], p = at[u], q = at[v];
            if(p && q && !at[w]){
                const uv = r[u] + r[v], uw = r[u] + r[w], vw = r[v] + r[w];
                const c = Math.max(-1, Math.min(1, (uv*uv + uw*uw - vw*vw)/(2*uv*uw))), s = Math.sqrt(1 - c*c);
                const dx = (q.x - p.x)/uv, dy = (q.y - p.y)/uv;
                at[w] = { x : p.x + uw*(dx*c - dy*s), y : p.y + uw*(dx*s + dy*c) };
            }
        }
        for(let k = 0; k < 3; k++){
            const next = across.get(t[(k + 1) % 3] + "," + t[k]);
            if(next !== undefined && !seen.has(next)){ seen.add(next); queue.push(next); }
        }
    }
    return at.map((p) => p || { x : 0, y : 0 });
}

function triangulate(count, faces, outer){
    const triangles = [];
    let boundary = [];
    faces.forEach((walk, f) => {
        if(new Set(walk).size < walk.length){
            // The face touches a crossing twice. A ring of new vertices keeps the edges distinct.
            const ring = walk.map(() => count++);
            walk.forEach((v, i) => {
                const j = (i + 1) % walk.length;
                triangles.push([v, walk[j], ring[j]], [v, ring[j], ring[i]]);
            });
            walk = ring;
        }
        if(f === outer) boundary = walk;
        else{
            const middle = count++;
            walk.forEach((v, i) => triangles.push([v, walk[(i + 1) % walk.length], middle]));
        }
    });
    return { count, triangles, boundary };
}

// Packs one connected piece. `visits` is a flat list { x, over, next, comp, k }. Returns the circles that
// each arc and crossing got.
function packPiece(signs, visits, hint){
    const xs = [...new Set(visits.map((v) => v.x))], index = new Map(xs.map((x, k) => [x, k]));
    const node = visits.map((v) => index.get(v.x)), arcs = visits.length;
    let count = xs.length;
    const along = visits.map((v, k) => {
        const points = node[k] === node[v.next] ? LoopPoints : ArcPoints;
        return Array.from({ length : points }, () => count++);
    });
    const previous = [];
    visits.forEach((v, k) => { previous[v.next] = k; });

    // Half-edge 2k leaves visit k along arc k; 2k + 1 leaves the visit after it, backwards.
    const cw = [];              // the next half-edge clockwise around the same crossing
    const at = xs.map(() => ({}));
    visits.forEach((v, k) => { at[node[k]][v.over ? "over" : "under"] = k; });
    at.forEach(({ over, under }, k) => {
        const out = (v) => 2*v, back = (v) => 2*previous[v] + 1;
        const around = signs[xs[k]] > 0
            ? [out(over), out(under), back(over), back(under)]
            : [out(over), back(under), back(over), out(under)];
        around.forEach((h, i) => { cw[around[(i + 1) % 4]] = h; });
    });

    const faces = [], faceOf = [];
    for(let start = 0; start < 2*arcs; start++){
        if(faceOf[start] !== undefined) continue;
        const walk = [];
        let h = start;
        do{
            faceOf[h] = faces.length;
            const k = h >> 1, forward = h % 2 === 0;
            walk.push(node[forward ? k : visits[k].next], ...(forward ? along[k] : along[k].slice().reverse()));
            h = cw[h ^ 1];
        }while(h !== start);
        faces.push(walk);
    }
    if(xs.length - arcs + faces.length !== 2) throw new Error("This code does not describe a diagram in the plane.");

    const drawn = hint ? faceOf[2*hint.arc + (hint.left ? 0 : 1)] : -1;
    const candidates = faces.map((_, f) => f).filter((f) => f !== drawn)
        .sort((f, g) => faces[g].length - faces[f].length).slice(0, drawn < 0 ? 4 : 2);
    if(drawn >= 0) candidates.unshift(drawn);
    let best = null, bestScore = 0;
    for(const outer of candidates){
        const disc = triangulate(count, faces, outer);
        const radius = packRadii(disc.count, disc.triangles, disc.boundary);
        const centers = placeCenters(radius, disc.triangles);
        const px = centers.map((p) => p.x), py = centers.map((p) => p.y);
        const size = Math.max(Math.max(...px) - Math.min(...px), Math.max(...py) - Math.min(...py));
        const score = Math.min(...xs.map((_, k) => radius[k]))/size*(outer === drawn ? PreferDrawn : 1);
        if(score > bestScore){
            bestScore = score;
            best = centers.map((c, v) => ({ x : c.x, y : c.y, r : radius[v] }));
        }
    }
    if(!best) throw new Error("The circle packing did not converge.");
    return { circles : best, stops : visits.map((v, k) => [{ circle : node[k], x : v.x, side : v.over ? 1 : -1 },
        ...along[k].map((circle) => ({ circle, x : -1, side : 0 }))]) };
}

// Lays out a whole link. The result has one list of stops { x, y, r, side, crossing } per component;
// the y-axis points up. Pieces of the diagram that do not touch are placed side by side.
export function layoutLink(code){
    const comps = code.comps, parent = comps.map((_, c) => c);
    const find = (c) => parent[c] === c ? c : (parent[c] = find(parent[c]));
    const owner = [];
    comps.forEach((comp, c) => comp.forEach((v) => {
        if(owner[v.x] === undefined) owner[v.x] = c;
        else parent[find(c)] = find(owner[v.x]);
    }));
    const result = comps.map(() => null);
    let edge = 0;
    for(const root of comps.map((_, c) => c).filter((c) => find(c) === c)){
        const members = comps.map((_, c) => c).filter((c) => find(c) === root);
        let lists;
        if(comps[root].length === 0){
            const r = 1/(1 + Math.sin(Math.PI/12))*Math.sin(Math.PI/12);
            lists = [Array.from({ length : 12 }, (_, i) => ({ x : Math.cos(i*Math.PI/6)*(1 - r), y : Math.sin(i*Math.PI/6)*(1 - r), r, side : 0, crossing : -1 }))];
        }else{
            const visits = [], start = {};
            for(const c of members){
                start[c] = visits.length;
                comps[c].forEach((v, k) => visits.push({ ...v, next : start[c] + (k + 1) % comps[c].length }));
            }
            let hint = null;
            if(code.outer){
                const first = members.reduce((a, b) => code.outer[b].x < code.outer[a].x ? b : a);
                hint = { arc : start[first] + code.outer[first].arc, left : code.outer[first].left };
            }
            const { circles, stops } = packPiece(code.signs, visits, hint);
            // Give every piece the same mean crossing size.
            const used = new Set(visits.map((v, k) => stops[k][0].circle));
            const mean = [...used].reduce((s, k) => s + circles[k].r, 0)/used.size, f = 0.25/mean;
            lists = members.map((c) => comps[c].flatMap((_, k) => stops[start[c] + k]).map((s) => {
                const o = circles[s.circle];
                return { x : f*o.x, y : f*o.y, r : f*o.r, side : s.side, crossing : s.x };
            }));
        }
        const all = lists.flat(), lo = Math.min(...all.map((s) => s.x - s.r)), hi = Math.max(...all.map((s) => s.x + s.r));
        const mid = (Math.min(...all.map((s) => s.y)) + Math.max(...all.map((s) => s.y)))/2;
        members.forEach((c, i) => { result[c] = lists[i].map((s) => ({ ...s, x : s.x - lo + edge, y : s.y - mid })); });
        edge += hi - lo + 0.3;
    }
    return result;
}

const touch = (stops) => stops.map((a, k) => {
    const b = stops[(k + 1) % stops.length], t = a.r/(a.r + b.r);
    return { x : a.x + t*(b.x - a.x), y : a.y + t*(b.y - a.y) };
});

// Closed polygons in space. In each circle the curve is a parabola between the points where it touches
// the circles before and after, and at a crossing it bulges up or down.
export function liftLayout(layout, samples = SamplesPerCircle){
    return layout.map((stops) => {
        const at = touch(stops), points = [];
        stops.forEach((s, k) => {
            const from = at[(k + at.length - 1) % at.length], to = at[k];
            for(let i = 0; i < samples; i++){
                const t = i/samples, a = (1 - t)*(1 - t), b = 2*t*(1 - t), c = t*t;
                points.push([a*from.x + b*s.x + c*to.x, a*from.y + b*s.y + c*to.y, s.side*Bump*s.r*(1 - Math.cos(2*Math.PI*t))/2]);
            }
        });
        return points;
    });
}

// A drawing of a link code that the editor can work on.
export function drawCode(code){
    const layout = layoutLink(code), least = Math.min(...layout.flat().map((s) => s.r));
    const scale = Math.max(150, 14/least);
    const polygons = layout.map((stops) => touch(stops).map((p) => ({ x : scale*p.x, y : -scale*p.y })));
    // Edge i of a polygon runs through circle i + 1.
    const stop = (end) => layout[end.c][(end.i + 1) % layout[end.c].length];
    return Diagram.fromPolygons(polygons, (x) => stop(x.over).side > stop(x.under).side);
}
