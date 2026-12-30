// Lays out a closed knot diagram by circle packing. The diagram cuts the plane into faces, which are
// triangulated; every vertex of the triangulation gets a circle, and circles joined by an edge touch.
// The radii come from the iteration of Collins and Stephenson, "A circle packing algorithm" (2003).

import { Diagram, Crossing, Point } from "./Diagram";

type Triangle = [number, number, number];

export type Circle = { center : Point; radius : number };

// One circle that the curve passes through. `side` is +1 on an overpass, -1 on an underpass, else 0.
export type Stop = { circle : number; side : number };

// The y-axis points up here, unlike in Diagram.
export type Layout = { circles : Circle[]; path : Stop[] };

const ArcPoints = 2;            // circles along the arc between two crossings
const LoopPoints = 6;           // the same for an arc that returns to its own crossing
const Tolerance = 1e-8;
const MaxSweeps = 20000;
const PreferDrawn = 2;          // how much better another outer face has to be than the drawn one

// Radii for a triangulated disc. Angles add up to 2 pi inside, and to those of a regular polygon on
// the boundary.
function packRadii(count : number, triangles : Triangle[], boundary : number[]) : Float64Array{
    const petals : number[][] = Array.from({length : count}, () => []);
    for(const [a, b, c] of triangles){
        petals[a].push(b, c);
        petals[b].push(c, a);
        petals[c].push(a, b);
    }
    const aim = new Float64Array(count).fill(2*Math.PI);
    for(const v of boundary){
        aim[v] = Math.PI*(1 - 2/boundary.length);
    }

    const r = new Float64Array(count).fill(1);
    for(let sweep = 0; sweep < MaxSweeps; sweep++){
        let worst = 0;
        for(let v = 0; v < count; v++){
            const around = petals[v], k = around.length/2;
            if(k === 0){
                continue;
            }
            let angle = 0;
            for(let i = 0; i < around.length; i += 2){
                const p = r[around[i]], q = r[around[i + 1]];
                angle += 2*Math.asin(Math.min(1, Math.sqrt(p*q/((r[v] + p)*(r[v] + q)))));
            }
            worst = Math.max(worst, Math.abs(angle - aim[v]));
            // Replace the neighbours by k equal circles with the same total angle, then solve for r[v].
            const now = Math.sin(angle/(2*k)), then = Math.sin(aim[v]/(2*k));
            r[v] *= now/(1 - now)*(1 - then)/then;
        }
        if(worst < Tolerance){
            break;
        }
    }
    return r;
}

// Places the circles one triangle at a time. Every triangle is listed anticlockwise.
function placeCenters(r : Float64Array, triangles : Triangle[]) : Point[]{
    const across : Map<string, number> = new Map();
    triangles.forEach((t, i) => {
        for(let k = 0; k < 3; k++){
            across.set(t[k] + "," + t[(k + 1) % 3], i);
        }
    });
    const at : (Point | undefined)[] = new Array(r.length);
    const [a, b] = triangles[0];
    at[a] = {x : 0, y : 0};
    at[b] = {x : r[a] + r[b], y : 0};

    const seen = new Set<number>([0]);
    const queue = [0];
    for(let head = 0; head < queue.length; head++){
        const t = triangles[queue[head]];
        for(let k = 0; k < 3; k++){
            const u = t[k], v = t[(k + 1) % 3], w = t[(k + 2) % 3];
            const p = at[u], q = at[v];
            if(p && q && !at[w]){
                const uv = r[u] + r[v], uw = r[u] + r[w], vw = r[v] + r[w];
                const c = Math.max(-1, Math.min(1, (uv*uv + uw*uw - vw*vw)/(2*uv*uw)));
                const s = Math.sqrt(1 - c*c);
                const dx = (q.x - p.x)/uv, dy = (q.y - p.y)/uv;
                at[w] = {x : p.x + uw*(dx*c - dy*s), y : p.y + uw*(dx*s + dy*c)};
            }
        }
        for(let k = 0; k < 3; k++){
            const next = across.get(t[(k + 1) % 3] + "," + t[k]);
            if(next !== undefined && !seen.has(next)){
                seen.add(next);
                queue.push(next);
            }
        }
    }
    return at.map((p) => p || {x : 0, y : 0});
}

// Triangulates the disc left by removing one face. Faces are walks with the face on the left.
function triangulate(count : number, faces : number[][], outer : number){
    const triangles : Triangle[] = [];
    let boundary : number[] = [];
    faces.forEach((walk, f) => {
        // A face can touch the same crossing twice. A ring of new vertices keeps the edges distinct.
        if(new Set(walk).size < walk.length){
            const ring = walk.map(() => count++);
            walk.forEach((v, i) => {
                const j = (i + 1) % walk.length;
                triangles.push([v, walk[j], ring[j]], [v, ring[j], ring[i]]);
            });
            walk = ring;
        }
        if(f === outer){
            boundary = walk;
        }else{
            const middle = count++;
            walk.forEach((v, i) => {triangles.push([v, walk[(i + 1) % walk.length], middle]);});
        }
    });
    return {count, triangles, boundary};
}

function signedArea(polygon : Point[]) : number{
    return polygon.reduce((sum, p, i) => {
        const q = polygon[(i + 1) % polygon.length];
        return sum + (p.x*q.y - p.y*q.x)/2;
    }, 0);
}

// Turns the layout so that its crossings line up with the drawn ones as well as possible.
function alignTo(drawn : Point[], circles : Circle[]) : Circle[]{
    const mean = (list : Point[]) => ({
        x : list.reduce((s, p) => s + p.x, 0)/list.length,
        y : list.reduce((s, p) => s + p.y, 0)/list.length,
    });
    const placed = drawn.map((_, k) => circles[k].center);
    const a = mean(drawn), b = mean(placed);
    let along = 0, across = 0;
    drawn.forEach((p, k) => {
        const q = placed[k];
        along += (q.x - b.x)*(p.x - a.x) + (q.y - b.y)*(p.y - a.y);
        across += (q.x - b.x)*(p.y - a.y) - (q.y - b.y)*(p.x - a.x);
    });
    const angle = Math.atan2(across, along), c = Math.cos(angle), s = Math.sin(angle);
    return circles.map(({center, radius}) => {
        const x = center.x - b.x, y = center.y - b.y;
        return {center : {x : c*x - s*y, y : s*x + c*y}, radius};
    });
}

// Packs a closed diagram with at least one crossing. Circles 0, 1, ... belong to its crossings.
export function packDiagram(diagram : Diagram) : Layout{
    const crossings = diagram.crossings;
    const visits = diagram.visits();
    const arcs = visits.length;
    const index = new Map<Crossing, number>();
    crossings.forEach((c, k) => {index.set(c, k);});
    const node = visits.map((v) => <number>index.get(v.crossing));

    // Arc k runs from visit k to visit k + 1. Its circles are numbered after the crossings.
    let count = crossings.length;
    const along = visits.map((_, k) => {
        const points = node[k] === node[(k + 1) % arcs] ? LoopPoints : ArcPoints;
        return Array.from({length : points}, () => count++);
    });

    // Half-edge 2k leaves visit k along arc k, and half-edge 2k + 1 leaves visit k + 1 backwards.
    // turn[h] is the next half-edge anticlockwise around the crossing that h leaves.
    const turn : number[] = new Array(2*arcs);
    crossings.forEach((c, k) => {
        const over = visits.findIndex((v, i) => node[i] === k && v.over);
        const under = visits.findIndex((v, i) => node[i] === k && !v.over);
        const direction = (e : number) => {
            const [a, b] = diagram.ends(e);
            return {x : b.x - a.x, y : a.y - b.y};
        };
        const o = direction(c.over), u = direction(c.under);
        const out = (v : number) => 2*v, back = (v : number) => 2*((v + arcs - 1) % arcs) + 1;
        const around = u.x*o.y - u.y*o.x > 0
            ? [out(under), out(over), back(under), back(over)]
            : [out(under), back(over), back(under), out(over)];
        around.forEach((h, i) => {turn[h] = around[(i + 1) % 4];});
    });
    const before = (h : number) => {    // the next half-edge clockwise
        let g = h;
        while(turn[g] !== h){
            g = turn[g];
        }
        return g;
    };

    const bend = visits.map((v, k) => {
        // The drawn corners of arc k, for telling which face is the outer one.
        const w = visits[(k + 1) % arcs], n = diagram.vertices.length;
        const from = Math.min(Math.floor(v.at), n - 1), span = (w.at - v.at + n) % n || n;
        const corners : Point[] = [];
        for(let i = from + 1; i < v.at + span; i++){
            corners.push(diagram.vertices[i % n]);
        }
        return corners;
    });

    const faces : number[][] = [];
    const areas : number[] = [];
    const used = new Set<number>();
    for(let start = 0; start < 2*arcs; start++){
        if(used.has(start)){
            continue;
        }
        const walk : number[] = [], outline : Point[] = [];
        let h = start;
        do{
            used.add(h);
            const k = h >> 1, forward = h % 2 === 0;
            const from = forward ? k : (k + 1) % arcs;
            walk.push(node[from], ...(forward ? along[k] : along[k].slice().reverse()));
            outline.push(visits[from].crossing.point, ...(forward ? bend[k] : bend[k].slice().reverse()));
            h = before(h ^ 1);
        }while(h !== start);
        faces.push(walk);
        areas.push(-signedArea(outline));
    }
    // With faces on the left, only the outer face runs clockwise.
    const drawn = areas.indexOf(Math.min(...areas));

    const candidates = faces.map((_, f) => f).filter((f) => f !== drawn)
        .sort((f, g) => faces[g].length - faces[f].length).slice(0, 2);
    let best : Circle[] = [], bestScore = 0;
    for(const outer of [drawn].concat(candidates)){
        const disc = triangulate(count, faces, outer);
        const radius = packRadii(disc.count, disc.triangles, disc.boundary);
        const centers = placeCenters(radius, disc.triangles);
        const xs = centers.map((p) => p.x), ys = centers.map((p) => p.y);
        const size = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
        const score = Math.min(...crossings.map((_, k) => radius[k]))/size*(outer === drawn ? PreferDrawn : 1);
        if(score > bestScore){
            bestScore = score;
            best = centers.map((center, v) => ({center, radius : radius[v]}));
        }
    }

    const path : Stop[] = [];
    visits.forEach((v, k) => {
        path.push({circle : node[k], side : v.over ? 1 : -1});
        along[k].forEach((circle) => {path.push({circle, side : 0});});
    });
    return {circles : alignTo(crossings.map((c) => ({x : c.point.x, y : -c.point.y})), best), path};
}
