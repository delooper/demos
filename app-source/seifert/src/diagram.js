// A link diagram drawn in the plane: polygons, open or closed, with over/under data at each crossing.
// The y-axis points down, as on screen. Pure data; editor.js does the drawing and the mouse handling.

export const Clearance = 8;     // vertices, edges and crossings stay at least this far apart

const dist = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);

function distToSegment(p, a, b){
    const dx = b.x - a.x, dy = b.y - a.y, len2 = dx*dx + dy*dy;
    const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x)*dx + (p.y - a.y)*dy)/len2));
    return dist(p, { x : a.x + t*dx, y : a.y + t*dy });
}

function meet(a, b, c, d){
    const rx = b.x - a.x, ry = b.y - a.y, sx = d.x - c.x, sy = d.y - c.y;
    const det = rx*sy - ry*sx;
    if(Math.abs(det) < 1e-12) return null;
    const t = ((c.x - a.x)*sy - (c.y - a.y)*sx)/det, u = ((c.x - a.x)*ry - (c.y - a.y)*rx)/det;
    return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [t, u] : null;
}

const key = (a, b) => a < b ? a + "," + b : b + "," + a;

export class Diagram{
    constructor(){
        // Edge ids[i] leaves points[i]. A closed component has as many edges as points, an open one has
        // one fewer.
        this.comps = [];
        this.crossings = [];    // { over, under : { c, i, t }, point }
        this._next = 1;
        this._over = new Map(); // for each pair of crossing edges, the id of the one on top
    }

    get isEmpty(){ return this.comps.length === 0; }
    get openComp(){ return this.comps.findIndex((c) => !c.closed); }
    get isLink(){ return !this.isEmpty && this.openComp < 0; }

    save(){
        return JSON.stringify({ comps : this.comps, next : this._next, over : [...this._over] });
    }

    restore(text){
        const s = JSON.parse(text);
        this.comps = s.comps;
        this._next = s.next;
        this._over = new Map(s.over);
        this.update();
    }

    ends(c, i){
        const p = this.comps[c].points;
        return [p[i], p[(i + 1) % p.length]];
    }

    begin(p){
        this.comps.push({ points : [{ x : p.x, y : p.y }], ids : [], closed : false });
        this.update();
        return this.comps.length - 1;
    }

    append(c, p){
        this.comps[c].ids.push(this._next++);
        this.comps[c].points.push({ x : p.x, y : p.y });
        this.update();
    }

    close(c){
        this.comps[c].ids.push(this._next++);
        this.comps[c].closed = true;
        this.update();
    }

    removeLast(c){
        const k = this.comps[c];
        k.points.pop();
        k.ids.pop();
        if(k.points.length === 0) this.comps.splice(c, 1);
        this.update();
    }

    removeComp(c){
        this.comps.splice(c, 1);
        this.update();
    }

    reverse(c){
        const k = this.comps[c];
        k.points.reverse();
        // Edge i joined points i and i + 1; keep each id on its own segment.
        if(k.closed) k.ids = k.ids.slice(0, -1).reverse().concat(k.ids.slice(-1));
        else k.ids.reverse();
        this.update();
    }

    // Opens a component by removing the edge that leaves point i, which becomes the last point.
    cut(c, i){
        const k = this.comps[c];
        k.points = k.points.slice(i + 1).concat(k.points.slice(0, i + 1));
        k.ids = k.ids.slice(i + 1).concat(k.ids.slice(0, i));
        k.closed = false;
        this.update();
    }

    move(c, i, p){
        const k = this.comps[c], n = k.points.length;
        k.points[i] = { x : p.x, y : p.y };
        this.update([k.ids[i], k.ids[(i + n - 1) % n]]);
    }

    subdivide(c, i, p){
        const k = this.comps[c], old = k.ids[i], added = this._next++;
        for(const [pair, top] of [...this._over]){
            const [a, b] = pair.split(",").map(Number);
            if(a === old || b === old){
                const other = a === old ? b : a;
                this._over.set(key(added, other), top === old ? added : other);
            }
        }
        k.points.splice(i + 1, 0, { x : p.x, y : p.y });
        k.ids.splice(i + 1, 0, added);
        this.update();
    }

    removePoint(c, i){
        const k = this.comps[c], n = k.points.length;
        if(!k.closed && i === n - 1) return this.removeLast(c);
        k.points.splice(i, 1);
        k.ids.splice(i, 1);
        if(k.points.length === 0 || (k.closed && k.points.length < 3)) return this.removeComp(c);
        this.update();
    }

    id(end){ return this.comps[end.c].ids[end.i]; }

    flip(x){
        this._over.set(key(this.id(x.over), this.id(x.under)), this.id(x.under));
        this.update();
    }

    flipAll(){
        for(const x of this.crossings) this._over.set(key(this.id(x.over), this.id(x.under)), this.id(x.under));
        this.update();
    }

    // Makes over and under alternate along every component.
    makeAlternating(){
        const { comps } = this.code(), n = this.crossings.length;
        const near = Array.from({ length : n }, () => []);
        // Consecutive visits should differ: flip(x) xor flip(y) = 1 xor over(x) xor over(y).
        for(const comp of comps) comp.forEach((v, k) => {
            const w = comp[(k + 1) % comp.length], differ = v.over === w.over;
            near[v.x].push([w.x, differ]);
            near[w.x].push([v.x, differ]);
        });
        const flip = new Array(n).fill(null);
        for(let s = 0; s < n; s++){
            if(flip[s] !== null) continue;
            flip[s] = false;
            const stack = [s];
            while(stack.length){
                const x = stack.pop();
                for(const [y, differ] of near[x]) if(flip[y] === null){
                    flip[y] = flip[x] !== differ;
                    stack.push(y);
                }
            }
        }
        this.crossings.forEach((x, k) => {
            if(flip[k]) this._over.set(key(this.id(x.over), this.id(x.under)), this.id(x.under));
        });
        this.update();
    }

    // The link code of the closed components. `outer` says, for each component, which arc passes its
    // leftmost point and whether the unbounded side is on the left of it.
    code(){
        const hits = this.comps.map(() => []);
        const signs = this.crossings.map((x, k) => {
            hits[x.over.c].push({ at : x.over.i + x.over.t, x : k, over : true });
            hits[x.under.c].push({ at : x.under.i + x.under.t, x : k, over : false });
            const [a, b] = this.ends(x.over.c, x.over.i), [c, d] = this.ends(x.under.c, x.under.i);
            return (b.x - a.x)*(d.y - c.y) - (b.y - a.y)*(d.x - c.x) < 0 ? 1 : -1;     // y points down
        });
        hits.forEach((h) => h.sort((a, b) => a.at - b.at));
        const outer = this.comps.map(({ points : p }, c) => {
            const n = p.length;
            let m = 0;
            p.forEach((q, i) => { if(q.x < p[m].x) m = i; });
            const a = p[(m + n - 1) % n], b = p[(m + 1) % n];
            const turn = -((p[m].x - a.x)*(b.y - p[m].y) - (p[m].y - a.y)*(b.x - p[m].x));
            // The arc before the first visit is the last one.
            const count = hits[c].filter((h) => h.at <= m).length, k = hits[c].length;
            return { x : p[m].x, arc : k ? (count + k - 1) % k : 0, left : turn < 0 };
        });
        return { signs, comps : hits.map((h) => h.map(({ x, over }) => ({ x, over }))), outer };
    }

    // Nothing too close to anything else to read clearly. Loaded diagrams may start out tighter, so the
    // limit is relative to `than`, an earlier measure().
    measure(){
        let least = Infinity;
        const all = [];
        this.comps.forEach((k, c) => k.points.forEach((p, i) => all.push({ p, c, i, n : k.points.length })));
        for(let a = 0; a < all.length; a++) for(let b = a + 1; b < all.length; b++) least = Math.min(least, dist(all[a].p, all[b].p));
        this.comps.forEach((k, c) => k.ids.forEach((_, e) => {
            const [a, b] = this.ends(c, e), n = k.points.length;
            for(const v of all){
                if(v.c === c && (v.i === e || v.i === (e + 1) % n)) continue;
                least = Math.min(least, distToSegment(v.p, a, b));
            }
        }));
        const xs = this.crossings;
        for(let a = 0; a < xs.length; a++) for(let b = a + 1; b < xs.length; b++) least = Math.min(least, dist(xs[a].point, xs[b].point));
        return least;
    }

    // Recomputes the crossings. A crossing that has just appeared inherits from one that slid off a
    // neighbouring edge, if there is one. Otherwise a moved edge, or else the newer edge, goes on top.
    update(moved = []){
        const edges = [];
        this.comps.forEach((k, c) => k.ids.forEach((id, i) => {
            const n = k.points.length, m = k.ids.length;
            const beside = [i - 1, i + 1].map((j) => k.closed ? (j + m) % m : j).filter((j) => j >= 0 && j < m).map((j) => k.ids[j]);
            edges.push({ c, i, id, n, closed : k.closed, a : k.points[i], b : k.points[(i + 1) % n], beside });
        }));
        const next = new Map(), fresh = [];
        this.crossings = [];
        const record = (e, f, t, eOver) => {
            next.set(key(e.id, f.id), eOver ? e.id : f.id);
            const x = { c : e.c, i : e.i, t : t[0] }, y = { c : f.c, i : f.i, t : t[1] };
            this.crossings.push({ over : eOver ? x : y, under : eOver ? y : x,
                point : { x : e.a.x + t[0]*(e.b.x - e.a.x), y : e.a.y + t[0]*(e.b.y - e.a.y) } });
        };
        for(let p = 0; p < edges.length; p++) for(let q = p + 1; q < edges.length; q++){
            const e = edges[p], f = edges[q];
            if(e.c === f.c && (f.i === e.i + 1 || (e.closed && e.i === 0 && f.i === e.n - 1))) continue;
            const t = meet(e.a, e.b, f.a, f.b);
            if(!t) continue;
            const over = this._over.get(key(e.id, f.id));
            if(over === undefined) fresh.push([e, f, t]);
            else record(e, f, t, over === e.id);
        }
        for(const [e, f, t] of fresh){
            let eOver = null;
            for(const s of e.beside){
                const k = key(s, f.id);
                if(this._over.has(k) && !next.has(k)) eOver = this._over.get(k) !== f.id;
            }
            for(const s of f.beside){
                const k = key(s, e.id);
                if(this._over.has(k) && !next.has(k)) eOver = this._over.get(k) === e.id;
            }
            if(eOver === null){
                const me = moved.includes(e.id), mf = moved.includes(f.id);
                eOver = me !== mf ? me : e.id > f.id;
            }
            record(e, f, t, eOver);
        }
        this._over = next;
    }

    // Builds a diagram from polygons, where isOver(crossing) tells whether the strand listed as `over`
    // really is on top.
    static fromPolygons(polygons, isOver){
        const d = new Diagram();
        for(const points of polygons) d.comps.push({ points, ids : points.map(() => d._next++), closed : true });
        d.update();
        for(const x of d.crossings) if(!isOver(x)) d._over.set(key(d.id(x.over), d.id(x.under)), d.id(x.under));
        d.update();
        return d;
    }
}
