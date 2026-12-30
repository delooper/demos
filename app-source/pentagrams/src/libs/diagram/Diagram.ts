// A knot diagram in the plane: one polygonal component, open or closed, with over/under data at
// each crossing. Pure data and geometry; DiagramEditor.ts does the drawing and the mouse handling.

export type Point = { x : number; y : number };
export type Edge = { id : number };

export type Crossing = {
    over : number;      // index of the edge on top
    under : number;     // index of the edge below
    point : Point;
    tOver : number;     // position along each edge, from 0 to 1
    tUnder : number;
};

// Vertices, edges and crossings must stay at least this far apart (diagram units).
export const Clearance = 8;

function dist(p : Point, q : Point) : number{
    return Math.hypot(p.x - q.x, p.y - q.y);
}

function distToSegment(p : Point, a : Point, b : Point) : number{
    const dx = b.x - a.x, dy = b.y - a.y;
    const len2 = dx*dx + dy*dy;
    const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x)*dx + (p.y - a.y)*dy)/len2));
    return dist(p, {x : a.x + t*dx, y : a.y + t*dy});
}

// Positions along ab and cd where the two segments meet, or null.
export function intersect(a : Point, b : Point, c : Point, d : Point) : [number, number] | null{
    const rx = b.x - a.x, ry = b.y - a.y;
    const sx = d.x - c.x, sy = d.y - c.y;
    const det = rx*sy - ry*sx;
    if(Math.abs(det) < 1e-12){
        return null;
    }
    const t = ((c.x - a.x)*sy - (c.y - a.y)*sx)/det;
    const u = ((c.x - a.x)*ry - (c.y - a.y)*rx)/det;
    return (t >= 0 && t <= 1 && u >= 0 && u <= 1) ? [t, u] : null;
}

export class Diagram{

    // edges[i] joins vertices[i] to the next vertex. A closed diagram has as many edges as vertices.
    public vertices : Point[] = [];
    public edges : Edge[] = [];
    public closed : boolean = false;

    private _nextId : number = 1;
    // For each pair of crossing edges, the id of the edge on top.
    private _over : Map<string, number> = new Map();
    private _crossings : Crossing[] = [];

    get crossings(){
        return this._crossings;
    }

    get isEmpty(){
        return this.vertices.length === 0;
    }

    get isKnot(){
        return this.closed;
    }

    public save() : string{
        return JSON.stringify({
            vertices : this.vertices, edges : this.edges, closed : this.closed,
            nextId : this._nextId, over : Array.from(this._over),
        });
    }

    public restore(saved : string){
        const s = JSON.parse(saved);
        this.vertices = s.vertices;
        this.edges = s.edges;
        this.closed = s.closed;
        this._nextId = s.nextId;
        this._over = new Map(s.over);
        this.update();
    }

    public ends(i : number) : [Point, Point]{
        return [this.vertices[i], this.vertices[(i + 1) % this.vertices.length]];
    }

    // Adds a vertex at the end of an open diagram. The new edge passes over whatever it crosses.
    public append(p : Point){
        if(this.vertices.length > 0){
            this.edges.push({id : this._nextId++});
        }
        this.vertices.push({x : p.x, y : p.y});
        this.update();
    }

    public close(){
        this.edges.push({id : this._nextId++});
        this.closed = true;
        this.update();
    }

    public removeLast(){
        this.vertices.pop();
        this.edges.pop();
        this.update();
    }

    public reverse(){
        this.vertices.reverse();
        this.edges.reverse();
        this.update();
    }

    // Opens a closed diagram by removing the edge that leaves vertex i, which becomes the last vertex.
    public cut(i : number){
        this.vertices = this.vertices.slice(i + 1).concat(this.vertices.slice(0, i + 1));
        this.edges = this.edges.slice(i + 1).concat(this.edges.slice(0, i));
        this.closed = false;
        this.update();
    }

    public move(i : number, p : Point){
        this.vertices[i] = {x : p.x, y : p.y};
        this.update(this.edgesAt(i));
    }

    // Splits edge i at p. Crossings on the old edge keep their over/under data.
    public subdivide(i : number, p : Point){
        const old = this.edges[i].id;
        const added = this._nextId++;
        for(const c of this._crossings){
            if(c.over === i || c.under === i){
                const other = this.edges[c.over === i ? c.under : c.over].id;
                this._over.set(Diagram.key(added, other), c.over === i ? added : other);
            }
        }
        this.vertices.splice(i + 1, 0, {x : p.x, y : p.y});
        this.edges.splice(i + 1, 0, {id : added});
        this._over.delete(Diagram.key(old, added));
        this.update();
    }

    // Removes vertex i and joins its neighbours with a straight edge.
    public removeVertex(i : number){
        const n = this.vertices.length;
        if(!this.closed && i === n - 1){
            this.removeLast();
            return;
        }
        this.vertices.splice(i, 1);
        this.edges.splice(i, 1);
        if(this.closed && this.vertices.length < 3){
            this.closed = false;
            this.edges.splice(this.vertices.length - 1);
        }
        this.update();
    }

    public flip(c : Crossing){
        const under = this.edges[c.under].id;
        this._over.set(Diagram.key(this.edges[c.over].id, under), under);
        this.update();
    }

    public flipAll(){
        for(const c of this._crossings.slice()){
            this.flip(c);
        }
    }

    // Makes over and under alternate along the curve. For one closed component this always works,
    // because the two visits to a crossing are an odd number of steps apart.
    public makeAlternating(){
        const visits = this.visits();
        const seen = new Set<Crossing>();
        visits.forEach((v, k) => {
            if(!seen.has(v.crossing)){
                seen.add(v.crossing);
                const wantOver = k % 2 === 0;
                if(wantOver !== v.over){
                    this.flip(v.crossing);
                }
            }
        });
    }

    // Every passage through a crossing, in order along the curve. `at` is edge index + position.
    public visits() : { at : number; over : boolean; crossing : Crossing }[]{
        const list : { at : number; over : boolean; crossing : Crossing }[] = [];
        for(const c of this._crossings){
            list.push({at : c.over + c.tOver, over : true, crossing : c});
            list.push({at : c.under + c.tUnder, over : false, crossing : c});
        }
        return list.sort((a, b) => a.at - b.at);
    }

    // A diagram is valid when no vertex, edge or crossing is too close to another to read clearly.
    get isValid() : boolean{
        const n = this.vertices.length;
        for(let i = 0; i < n; i++){
            for(let j = i + 1; j < n; j++){
                if(dist(this.vertices[i], this.vertices[j]) < Clearance){
                    return false;
                }
            }
            for(let e = 0; e < this.edges.length; e++){
                if(e === i || (e + 1) % n === i){
                    continue;
                }
                const [a, b] = this.ends(e);
                if(distToSegment(this.vertices[i], a, b) < Clearance){
                    return false;
                }
            }
        }
        for(let i = 0; i < this._crossings.length; i++){
            for(let j = i + 1; j < this._crossings.length; j++){
                if(dist(this._crossings[i].point, this._crossings[j].point) < Clearance){
                    return false;
                }
            }
        }
        return true;
    }

    private static key(a : number, b : number) : string{
        return a < b ? a + "," + b : b + "," + a;
    }

    private edgesAt(i : number) : number[]{
        const n = this.vertices.length;
        return [i, (i + n - 1) % n].filter((e) => e < this.edges.length);
    }

    // Recomputes the crossings. A crossing that has just appeared takes its over/under data from a
    // crossing that slid off a neighbouring edge, if there is one. Otherwise `moved` edges, or else
    // the newer edge, go on top.
    private update(moved : number[] = []){
        const m = this.edges.length;
        const next : Map<string, number> = new Map();
        this._crossings = [];
        const fresh : [number, number, [number, number]][] = [];

        const record = (i : number, j : number, t : [number, number], iOver : boolean) => {
            const [a, b] = this.ends(i);
            next.set(Diagram.key(this.edges[i].id, this.edges[j].id), this.edges[iOver ? i : j].id);
            this._crossings.push({
                over : iOver ? i : j,
                under : iOver ? j : i,
                point : {x : a.x + t[0]*(b.x - a.x), y : a.y + t[0]*(b.y - a.y)},
                tOver : iOver ? t[0] : t[1],
                tUnder : iOver ? t[1] : t[0],
            });
        };

        for(let i = 0; i < m; i++){
            for(let j = i + 2; j < m; j++){
                if(this.closed && i === 0 && j === m - 1){
                    continue;
                }
                const [a, b] = this.ends(i);
                const [c, d] = this.ends(j);
                const t = intersect(a, b, c, d);
                if(!t){
                    continue;
                }
                const over = this._over.get(Diagram.key(this.edges[i].id, this.edges[j].id));
                if(over === undefined){
                    fresh.push([i, j, t]);
                }else{
                    record(i, j, t, over === this.edges[i].id);
                }
            }
        }

        const neighbours = (e : number) => [e - 1, e + 1]
            .map((k) => this.closed ? (k + m) % m : k)
            .filter((k) => k >= 0 && k < m);

        for(const [i, j, t] of fresh){
            const idI = this.edges[i].id, idJ = this.edges[j].id;
            let iOver : boolean | null = null;
            for(const k of neighbours(i)){
                const key = Diagram.key(this.edges[k].id, idJ);
                if(this._over.has(key) && !next.has(key)){
                    iOver = this._over.get(key) !== idJ;
                }
            }
            for(const k of neighbours(j)){
                const key = Diagram.key(this.edges[k].id, idI);
                if(this._over.has(key) && !next.has(key)){
                    iOver = this._over.get(key) === idI;
                }
            }
            if(iOver === null){
                const movedI = moved.includes(i), movedJ = moved.includes(j);
                iOver = movedI !== movedJ ? movedI : idI > idJ;
            }
            record(i, j, t, iOver);
        }
        this._over = next;
    }
}
