// Surface evolution in the manner of Brakke's Surface Evolver, with the link held fixed. The energy is
//
//     E = (1 - s) * area  +  s * B * bending,
//
// where bending is the integral of the squared mean curvature H, discretised as the sum over free vertices
// of |dA/dx|^2 / (4 * vertex area / 3 ...); see energyAndGradient. Each step solves a linear system built
// from the cotangent Laplacian, so that it can take long steps, and is refused if the energy rises or if the
// surface would cross itself.

const BendScale = 0.02;         // B, for a link whose longest side is 1

export class Surface{
    constructor({ pos, tri, fixed, canon, rims }, edge, size){
        this.pos = Float64Array.from(pos);
        this.tri = Int32Array.from(tri);
        this.fixed = fixed;                     // the first `fixed` vertices lie on the link
        this.canon = canon;                     // equal for copies of the same point of the link
        this.rims = rims;
        this.edge = edge;                       // the wanted edge length
        this.size = size;
        this.time = (2*edge)**2;
        this.steps = 0;
        this.build();
    }

    get count(){ return this.pos.length/3; }

    // Vertex neighbours in compressed form, and where each triangle's edges sit in it.
    build(){
        const { tri } = this, n = this.count, sets = Array.from({ length : n }, () => new Map());
        const link = (a, b) => { if(!sets[a].has(b)) sets[a].set(b, 0); };
        for(let t = 0; t < tri.length; t += 3) for(let k = 0; k < 3; k++){
            const a = tri[t + k], b = tri[t + (k + 1) % 3];
            link(a, b); link(b, a);
        }
        this.first = new Int32Array(n + 1);
        let m = 0;
        for(let v = 0; v < n; v++){ this.first[v] = m; for(const u of sets[v].keys()) sets[v].set(u, m++); }
        this.first[n] = m;
        this.near = new Int32Array(m);
        for(let v = 0; v < n; v++) for(const [u, i] of sets[v]) this.near[i] = u;
        // Slots of the entries (a, b) and (b, a) for the edge opposite each corner.
        this.slot = new Int32Array(2*tri.length);
        for(let t = 0; t < tri.length; t += 3) for(let k = 0; k < 3; k++){
            const a = tri[t + (k + 1) % 3], b = tri[t + (k + 2) % 3];
            this.slot[2*(t + k)] = sets[a].get(b);
            this.slot[2*(t + k) + 1] = sets[b].get(a);
        }
        this.last = null;
    }

    weights(bend){ return [1 - bend, bend*BendScale*this.size*this.size]; }

    // Area gradient F and vertex areas A give H^2 ~ |F|^2/(4 A^2), so bending = sum |F|^2/(4 A) over free
    // vertices, with A a third of the area around the vertex. The gradient is exact.
    energyAndGradient(x, bend, gradient){
        const { tri, fixed } = this, n = x.length/3, F = new Float64Array(3*n), A = new Float64Array(n), T = tri.length/3;
        const N = new Float64Array(3*T), twice = new Float64Array(T);
        let area = 0;
        for(let t = 0; t < T; t++){
            const a = 3*tri[3*t], b = 3*tri[3*t + 1], c = 3*tri[3*t + 2];
            const ux = x[b] - x[a], uy = x[b + 1] - x[a + 1], uz = x[b + 2] - x[a + 2], vx = x[c] - x[a], vy = x[c + 1] - x[a + 1], vz = x[c + 2] - x[a + 2];
            let nx = uy*vz - uz*vy, ny = uz*vx - ux*vz, nz = ux*vy - uy*vx;
            const l = Math.sqrt(nx*nx + ny*ny + nz*nz) || 1e-30;
            nx /= l; ny /= l; nz /= l;
            N[3*t] = nx; N[3*t + 1] = ny; N[3*t + 2] = nz; twice[t] = l;
            area += l/2;
            A[a/3] += l/6; A[b/3] += l/6; A[c/3] += l/6;
            // dArea/da = n x (c - b)/2, and so on around the triangle.
            for(const [p, q, r] of [[a, b, c], [b, c, a], [c, a, b]]){
                const ex = x[r] - x[q], ey = x[r + 1] - x[q + 1], ez = x[r + 2] - x[q + 2];
                F[p] += (ny*ez - nz*ey)/2; F[p + 1] += (nz*ex - nx*ez)/2; F[p + 2] += (nx*ey - ny*ex)/2;
            }
        }
        let bending = 0;
        const Y = new Float64Array(3*n), Z = new Float64Array(n);
        for(let v = fixed; v < n; v++){
            const f = F[3*v]**2 + F[3*v + 1]**2 + F[3*v + 2]**2, a = A[v] || 1e-30;
            bending += f/(4*a);
            Z[v] = -f/(4*a*a);                                      // d bending / dA
            for(let k = 0; k < 3; k++) Y[3*v + k] = F[3*v + k]/(2*a);   // d bending / dF
        }
        const [wa, wb] = this.weights(bend);
        if(gradient){
            for(let i = 0; i < 3*n; i++) gradient[i] = wa*F[i];
            if(wb > 0) for(let t = 0; t < T; t++){
                const a = 3*tri[3*t], b = 3*tri[3*t + 1], c = 3*tri[3*t + 2], n0 = N[3*t], n1 = N[3*t + 1], n2 = N[3*t + 2], l = twice[t];
                const z = wb*(Z[a/3] + Z[b/3] + Z[c/3])/3;
                // Derivative of the area gradient in the direction Y; the second derivative is symmetric.
                const px = Y[b] - Y[a], py = Y[b + 1] - Y[a + 1], pz = Y[b + 2] - Y[a + 2], qx = Y[c] - Y[a], qy = Y[c + 1] - Y[a + 1], qz = Y[c + 2] - Y[a + 2];
                const ux = x[b] - x[a], uy = x[b + 1] - x[a + 1], uz = x[b + 2] - x[a + 2], vx = x[c] - x[a], vy = x[c + 1] - x[a + 1], vz = x[c + 2] - x[a + 2];
                let dx = py*vz - pz*vy + uy*qz - uz*qy, dy = pz*vx - px*vz + uz*qx - ux*qz, dz = px*vy - py*vx + ux*qy - uy*qx;
                const s = dx*n0 + dy*n1 + dz*n2;
                dx = (dx - s*n0)/l; dy = (dy - s*n1)/l; dz = (dz - s*n2)/l;
                for(const [p, q, r] of [[a, b, c], [b, c, a], [c, a, b]]){
                    const ex = x[r] - x[q], ey = x[r + 1] - x[q + 1], ez = x[r + 2] - x[q + 2], gx = Y[r] - Y[q], gy = Y[r + 1] - Y[q + 1], gz = Y[r + 2] - Y[q + 2];
                    gradient[p] += wb*(dy*ez - dz*ey + n1*gz - n2*gy)/2 + z*(n1*ez - n2*ey)/2;
                    gradient[p + 1] += wb*(dz*ex - dx*ez + n2*gx - n0*gz)/2 + z*(n2*ex - n0*ez)/2;
                    gradient[p + 2] += wb*(dx*ey - dy*ex + n0*gy - n1*gx)/2 + z*(n0*ey - n1*ex)/2;
                }
            }
            for(let i = 0; i < 3*fixed; i++) gradient[i] = 0;
        }
        return { energy : wa*area + wb*bending, area, bending, F, A };
    }

    // Cotangent weights, kept positive so that the system below is definite.
    laplacian(x){
        const { tri, slot } = this, w = new Float64Array(this.near.length), diagonal = new Float64Array(this.count);
        for(let t = 0; t < tri.length; t += 3) for(let k = 0; k < 3; k++){
            const o = 3*tri[t + k], a = 3*tri[t + (k + 1) % 3], b = 3*tri[t + (k + 2) % 3];
            const ux = x[a] - x[o], uy = x[a + 1] - x[o + 1], uz = x[a + 2] - x[o + 2], vx = x[b] - x[o], vy = x[b + 1] - x[o + 1], vz = x[b + 2] - x[o + 2];
            const cx = uy*vz - uz*vy, cy = uz*vx - ux*vz, cz = ux*vy - uy*vx;
            const c = Math.max(0.02, Math.min(5, (ux*vx + uy*vy + uz*vz)/(Math.sqrt(cx*cx + cy*cy + cz*cz) || 1e-30)))/2;
            w[slot[2*(t + k)]] += c; w[slot[2*(t + k) + 1]] += c;
            diagonal[a/3] += c; diagonal[b/3] += c;
        }
        return { w, diagonal };
    }

    // One step. Returns { moved, energy, area, bending } or null if no step was possible.
    advance(bend){
        const { pos : x, fixed, first, near } = this, n = this.count, g = new Float64Array(3*n);
        const now = this.energyAndGradient(x, bend, g), { w, diagonal } = this.laplacian(x), mass = now.A;
        const [wa, wb] = this.weights(bend);
        const applyL = (p, out) => {
            for(let v = 0; v < n; v++){
                let a = diagonal[v]*p[3*v], b = diagonal[v]*p[3*v + 1], c = diagonal[v]*p[3*v + 2];
                for(let i = first[v]; i < first[v + 1]; i++){ const u = 3*near[i], c0 = w[i]; a -= c0*p[u]; b -= c0*p[u + 1]; c -= c0*p[u + 2]; }
                out[3*v] = a; out[3*v + 1] = b; out[3*v + 2] = c;
            }
        };
        const one = new Float64Array(3*n), two = new Float64Array(3*n);
        for(let attempt = 0; attempt < 12; attempt++, this.time /= 2){
            // Solve (M + time (wa L + wb L M^-1 L / 2)) d = -time g on the free vertices.
            const time = this.time, d = new Float64Array(3*n), r = new Float64Array(3*n), p = new Float64Array(3*n), q = new Float64Array(3*n), inv = new Float64Array(n);
            const apply = (p, out) => {
                applyL(p, one);
                if(wb > 0){
                    for(let v = 0; v < n; v++){ const m = v < fixed ? 0 : 1/mass[v]; two[3*v] = one[3*v]*m; two[3*v + 1] = one[3*v + 1]*m; two[3*v + 2] = one[3*v + 2]*m; }
                    applyL(two, out);
                    for(let i = 3*fixed; i < 3*n; i++) out[i] = mass[(i/3) | 0]*p[i] + time*(wa*one[i] + wb/2*out[i]);
                }else for(let i = 3*fixed; i < 3*n; i++) out[i] = mass[(i/3) | 0]*p[i] + time*wa*one[i];
                for(let i = 0; i < 3*fixed; i++) out[i] = 0;
            };
            for(let v = fixed; v < n; v++){
                let extra = 0;
                if(wb > 0){ extra = diagonal[v]**2/mass[v]; for(let i = first[v]; i < first[v + 1]; i++) if(near[i] >= fixed) extra += w[i]**2/mass[near[i]]; }
                inv[v] = 1/(mass[v] + time*(wa*diagonal[v] + wb/2*extra));
            }
            let rz = 0;
            for(let i = 3*fixed; i < 3*n; i++){ r[i] = -time*g[i]; p[i] = r[i]*inv[(i/3) | 0]; rz += r[i]*p[i]; }
            const goal = rz*1e-6;
            for(let round = 0; round < 80 && rz > goal; round++){
                apply(p, q);
                let pq = 0;
                for(let i = 3*fixed; i < 3*n; i++) pq += p[i]*q[i];
                const a = rz/pq;
                let next = 0;
                for(let i = 3*fixed; i < 3*n; i++){ d[i] += a*p[i]; r[i] -= a*q[i]; next += r[i]*r[i]*inv[(i/3) | 0]; }
                const b = next/rz;
                rz = next;
                for(let i = 3*fixed; i < 3*n; i++) p[i] = r[i]*inv[(i/3) | 0] + b*p[i];
            }
            let most = 0;
            for(let i = 3*fixed; i < 3*n; i += 3) most = Math.max(most, Math.hypot(d[i], d[i + 1], d[i + 2]));
            const limit = 0.75*this.edge;
            if(most > limit) for(let i = 0; i < d.length; i++) d[i] *= limit/most;
            const y = x.map((v, i) => v + d[i]), then = this.energyAndGradient(y, bend, null);
            if(!(then.energy < now.energy)) continue;
            // Where the surface would touch itself, hold it still and let the rest go on.
            const held = this.holdContacts(x, y);
            if(held < 0) continue;
            if(held > 0 && !(this.energyAndGradient(y, bend, null).energy < now.energy)) continue;
            this.pos = y;
            this.steps++;
            if(attempt === 0 && most <= limit) this.time = Math.min(this.time*1.5, 4*this.size*this.size);
            return { moved : Math.min(most, limit)/this.size, held, energy : then.energy, area : then.area, bending : then.bending };
        }
        this.time = this.edge**2;
        return null;
    }

    // Moves vertices of crossing triangles, and then growing neighbourhoods of them, back from y to x.
    // Returns how many were moved back, or -1 if that did not help.
    holdContacts(x, y){
        let bad = this.contacts(y);
        if(!bad.length) return 0;
        const still = new Set();
        for(let round = 0; round < 5; round++){
            for(const t of bad) for(let k = 0; k < 3; k++) still.add(this.tri[3*t + k]);
            for(let ring = 0; ring < round; ring++) for(const v of [...still]) for(let i = this.first[v]; i < this.first[v + 1]; i++) still.add(this.near[i]);
            for(const v of still) for(let k = 0; k < 3; k++) y[3*v + k] = x[3*v + k];
            bad = this.contacts(y);
            if(!bad.length) return still.size;
        }
        return -1;
    }

    contacts(x){ return crossingTriangles(x, this.tri, this.canon, this.fixed); }

    // ---- remeshing: split long edges, collapse short ones, flip edges, average vertices

    // Runs a change of the mesh, and undoes it if the surface then crosses itself.
    guarded(change){
        const { pos, tri } = this, clean = this.contacts(pos).length === 0;
        change();
        if(clean && this.contacts(this.pos).length > 0){ this.pos = pos; this.tri = tri; this.build(); return false; }
        this.build();
        return true;
    }

    remesh(rounds = 1){
        return this.guarded(() => { for(let i = 0; i < rounds; i++){ this.split(4/3*this.edge); this.collapse(0.75*this.edge); this.flip(); this.average(0.5); } });
    }

    equiangulate(){ return this.guarded(() => this.flip()); }
    averageVertices(){ return this.guarded(() => this.average(0.7)); }

    // Divides every triangle into four. The link itself is subdivided by the caller's `points`, which gives
    // the midpoint after each canonical link vertex.
    refine(points, canonStart){
        const { tri, fixed } = this, middle = new Map(), old = this.count;
        const added = [], key = (a, b) => a < b ? a*old + b : b*old + a, rimNext = new Map(), pos = [], canon = [], rims = [];
        for(const r of this.rims) for(let i = 0; i < r.count; i++) rimNext.set(key(r.first + i, r.first + (i + 1) % r.count), true);
        const name = new Int32Array(old);
        for(const r of this.rims){
            const first = canon.length;
            for(let i = 0; i < r.count; i++){
                const a = r.first + i, b = r.first + (i + 1) % r.count, ca = this.canon[a], cb = this.canon[b];
                name[a] = canon.length;
                pos.push(this.pos[3*a], this.pos[3*a + 1], this.pos[3*a + 2]);
                canon.push(2*ca);
                middle.set(key(a, b), canon.length);
                // The midpoint belongs to whichever of the two comes first along the component.
                const { start, count } = canonStart(ca), forward = (ca - start + 1) % count === cb - start, lead = forward ? ca : cb;
                pos.push(...points[lead]);
                canon.push(2*lead + 1);
            }
            rims.push({ first, count : 2*r.count, comp : r.comp });
        }
        const newFixed = canon.length;
        for(let v = fixed; v < old; v++){ name[v] = newFixed + v - fixed; pos.push(this.pos[3*v], this.pos[3*v + 1], this.pos[3*v + 2]); }
        let next = newFixed + old - fixed;
        for(let t = 0; t < tri.length; t += 3){
            const v = [tri[t], tri[t + 1], tri[t + 2]], m = v.map((a, k) => {
                const b = v[(k + 1) % 3], id = key(a, b);
                if(!middle.has(id)){ middle.set(id, next++); pos.push((this.pos[3*a] + this.pos[3*b])/2, (this.pos[3*a + 1] + this.pos[3*b + 1])/2, (this.pos[3*a + 2] + this.pos[3*b + 2])/2); }
                return middle.get(id);
            }), [a, b, c] = v.map((u) => name[u]);
            added.push(a, m[0], m[2], m[0], b, m[1], m[2], m[1], c, m[0], m[1], m[2]);
        }
        this.pos = Float64Array.from(pos);
        this.tri = Int32Array.from(added);
        this.fixed = newFixed;
        this.canon = Int32Array.from(canon);
        this.rims = rims;
        this.edge /= 2;
        this.time /= 4;
        this.build();
    }

    edgeMap(){
        const { tri } = this, n = this.count, map = new Map();
        for(let t = 0; t < tri.length; t += 3) for(let k = 0; k < 3; k++){
            const a = tri[t + k], b = tri[t + (k + 1) % 3], id = a < b ? a*n + b : b*n + a, e = map.get(id);
            if(e) e.push(t + k); else map.set(id, [t + k]);
        }
        return map;
    }

    distance(a, b){ const { pos } = this; return Math.hypot(pos[3*a] - pos[3*b], pos[3*a + 1] - pos[3*b + 1], pos[3*a + 2] - pos[3*b + 2]); }

    split(limit){
        for(let round = 0; round < 6; round++){
            const n = this.count, long = [];
            for(const [id, sides] of this.edgeMap()) if(sides.length === 2){ const l = this.distance(Math.floor(id/n), id % n); if(l > limit) long.push([l, sides]); }
            if(!long.length) return;
            long.sort((p, q) => q[0] - p[0]);
            const busy = new Uint8Array(this.tri.length/3), tri = Array.from(this.tri), pos = Array.from(this.pos);
            for(const [, [s, u]] of long){
                const t = (s/3) | 0, r = (u/3) | 0;
                if(busy[t] || busy[r]) continue;
                busy[t] = busy[r] = 1;
                const a = tri[s], b = tri[3*t + (s + 1) % 3], m = pos.length/3;
                for(let k = 0; k < 3; k++) pos.push((pos[3*a + k] + pos[3*b + k])/2);
                for(const [f, e] of [[t, s], [r, u]]){
                    const p = tri[e], q = tri[3*f + (e + 1) % 3], o = tri[3*f + (e + 2) % 3];
                    tri[3*f] = p; tri[3*f + 1] = m; tri[3*f + 2] = o;
                    tri.push(m, q, o);
                }
            }
            this.tri = Int32Array.from(tri);
            this.pos = Float64Array.from(pos);
        }
    }

    collapse(limit){
        for(let round = 0; round < 6; round++){
            const n = this.count, { tri, pos, fixed } = this, around = Array.from({ length : n }, () => []), short = [];
            for(let t = 0; t < tri.length; t++) around[tri[t]].push((t/3) | 0);
            for(const [id, sides] of this.edgeMap()) if(sides.length === 2){ const l = this.distance(Math.floor(id/n), id % n); if(l < limit) short.push([l, Math.floor(id/n), id % n]); }
            short.sort((p, q) => p[0] - q[0]);
            const busy = new Uint8Array(n), into = Int32Array.from({ length : n }, (_, v) => v);
            let done = 0;
            const ring = (v) => { const s = new Set(); for(const t of around[v]) for(let k = 0; k < 3; k++) s.add(tri[3*t + k]); s.delete(v); return s; };
            for(const [, a, b] of short){
                if(busy[a] || busy[b] || b < fixed) continue;       // a < b, so then both are on the link
                const ra = ring(a), rb = ring(b), both = [...ra].filter((v) => rb.has(v));
                if(both.length !== 2 || ra.size + rb.size < 8) continue;
                const p = [0, 1, 2].map((k) => a < fixed ? pos[3*a + k] : (pos[3*a + k] + pos[3*b + k])/2);
                // Refuse if a surviving triangle would turn over or grow a long edge.
                let ok = true;
                for(const v of [a, b]) for(const t of around[v]){
                    const c = [tri[3*t], tri[3*t + 1], tri[3*t + 2]];
                    if(c.includes(a) && c.includes(b)) continue;
                    const old = c.map((u) => [pos[3*u], pos[3*u + 1], pos[3*u + 2]]), now = c.map((u, k) => u === v ? p : old[k]);
                    const m = normalOf(old), q = normalOf(now);
                    if(m[0]*q[0] + m[1]*q[1] + m[2]*q[2] < 0.5*Math.hypot(...m)*Math.hypot(...q) || Math.hypot(...q) < 1e-4*limit*limit) ok = false;
                    if(now.some((u, k) => c[k] !== v && Math.hypot(u[0] - p[0], u[1] - p[1], u[2] - p[2]) > 1.8*limit)) ok = false;
                }
                if(!ok) continue;
                for(const v of [a, b, ...ra, ...rb]) busy[v] = 1;
                into[b] = a;
                pos[3*a] = p[0]; pos[3*a + 1] = p[1]; pos[3*a + 2] = p[2];
                done++;
            }
            if(!done) return;
            const name = new Int32Array(n), keep = [], out = [];
            let m = 0;
            for(let v = 0; v < n; v++) if(into[v] === v){ name[v] = m++; keep.push(pos[3*v], pos[3*v + 1], pos[3*v + 2]); }
            for(let t = 0; t < tri.length; t += 3){
                const a = into[tri[t]], b = into[tri[t + 1]], c = into[tri[t + 2]];
                if(a !== b && b !== c && c !== a) out.push(name[a], name[b], name[c]);
            }
            this.pos = Float64Array.from(keep);
            this.tri = Int32Array.from(out);
        }
    }

    // Flips edges whose opposite angles add up to more than pi, unless that would fold the surface.
    flip(){
        for(let round = 0; round < 8; round++){
            const { tri, pos } = this, n = this.count, map = this.edgeMap(), busy = new Uint8Array(tri.length/3);
            const point = (v) => [pos[3*v], pos[3*v + 1], pos[3*v + 2]];
            const angle = (o, a, b) => { const p = point(o), u = point(a).map((v, k) => v - p[k]), w = point(b).map((v, k) => v - p[k]); return Math.acos(Math.max(-1, Math.min(1, (u[0]*w[0] + u[1]*w[1] + u[2]*w[2])/(Math.hypot(...u)*Math.hypot(...w) || 1e-30)))); };
            let done = 0;
            for(const [, sides] of map){
                if(sides.length !== 2) continue;
                const [s, u] = sides, t = (s/3) | 0, r = (u/3) | 0;
                if(busy[t] || busy[r]) continue;
                const a = tri[s], b = tri[3*t + (s + 1) % 3], c = tri[3*t + (s + 2) % 3], d = tri[3*r + (u + 2) % 3];
                if(c === d || map.has(c < d ? c*n + d : d*n + c)) continue;
                if(angle(c, a, b) + angle(d, a, b) < Math.PI + 0.05) continue;
                const [pa, pb, pc, pd] = [a, b, c, d].map(point), m1 = normalOf([pa, pb, pc]), m2 = normalOf([pb, pa, pd]), q1 = normalOf([pc, pd, pb]), q2 = normalOf([pd, pc, pa]);
                const dot = (p, q) => (p[0]*q[0] + p[1]*q[1] + p[2]*q[2])/(Math.hypot(...p)*Math.hypot(...q) || 1e-30), mean = m1.map((v, k) => v + m2[k]);
                if(dot(m1, m2) < 0.6 || dot(q1, mean) < 0.6 || dot(q2, mean) < 0.6) continue;
                tri[3*t] = c; tri[3*t + 1] = d; tri[3*t + 2] = b;
                tri[3*r] = d; tri[3*r + 1] = c; tri[3*r + 2] = a;
                busy[t] = busy[r] = 1;
                map.set(c < d ? c*n + d : d*n + c, [0]);
                done++;
            }
            if(done < 1) break;
            this.tri = Int32Array.from(this.tri);
        }
    }

    // Moves free vertices along the surface towards the middle of their triangles.
    average(amount){
        const { tri, fixed } = this, n = this.count, x = this.pos, m = new Float64Array(3*n), normal = new Float64Array(3*n), total = new Float64Array(n);
        for(let t = 0; t < tri.length; t += 3){
            const v = [tri[t], tri[t + 1], tri[t + 2]], p = v.map((u) => [x[3*u], x[3*u + 1], x[3*u + 2]]), q = normalOf(p), area = Math.hypot(...q);
            for(const u of v){ total[u] += area; for(let k = 0; k < 3; k++){ m[3*u + k] += area*(p[0][k] + p[1][k] + p[2][k])/3; normal[3*u + k] += q[k]; } }
        }
        const y = x.slice();
        for(let v = fixed; v < n; v++){
            if(!(total[v] > 0)) continue;
            const q = [normal[3*v], normal[3*v + 1], normal[3*v + 2]], l = Math.hypot(...q) || 1, d = [0, 1, 2].map((k) => m[3*v + k]/total[v] - x[3*v + k]);
            const s = (d[0]*q[0] + d[1]*q[1] + d[2]*q[2])/(l*l);
            for(let k = 0; k < 3; k++) y[3*v + k] += amount*(d[k] - s*q[k]);
        }
        this.pos = y;
    }
}

function normalOf([a, b, c]){
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    return [uy*vz - uz*vy, uz*vx - ux*vz, ux*vy - uy*vx];
}

// Does the segment pq meet the triangle abc?
function pierces(x, p, q, a, b, c){
    const ux = x[b] - x[a], uy = x[b + 1] - x[a + 1], uz = x[b + 2] - x[a + 2], vx = x[c] - x[a], vy = x[c + 1] - x[a + 1], vz = x[c + 2] - x[a + 2];
    const dx = x[q] - x[p], dy = x[q + 1] - x[p + 1], dz = x[q + 2] - x[p + 2], wx = x[p] - x[a], wy = x[p + 1] - x[a + 1], wz = x[p + 2] - x[a + 2];
    const nx = uy*vz - uz*vy, ny = uz*vx - ux*vz, nz = ux*vy - uy*vx, det = -(dx*nx + dy*ny + dz*nz);
    if(det === 0) return false;
    const t = (wx*nx + wy*ny + wz*nz)/det;
    if(t < 0 || t > 1) return false;
    const ex = wy*dz - wz*dy, ey = wz*dx - wx*dz, ez = wx*dy - wy*dx;
    const s = (vx*ex + vy*ey + vz*ez)/det, r = -(ux*ex + uy*ey + uz*ez)/det;
    return s >= 0 && r >= 0 && s + r <= 1;
}

// Triangles that meet another triangle with which they share no point. Stops early once it has `enough`.
export function crossingTriangles(x, tri, canon, fixed, enough = Infinity){
    const T = tri.length/3, lo = new Float64Array(3*T), hi = new Float64Array(3*T), same = (v) => v < fixed ? canon[v] : fixed + v;
    let span = 0;
    for(let t = 0; t < T; t++) for(let k = 0; k < 3; k++){
        const a = x[3*tri[3*t] + k], b = x[3*tri[3*t + 1] + k], c = x[3*tri[3*t + 2] + k];
        lo[3*t + k] = Math.min(a, b, c); hi[3*t + k] = Math.max(a, b, c);
        span += hi[3*t + k] - lo[3*t + k];
    }
    const cell = 1.5*span/(3*T), size = 1 << Math.ceil(Math.log2(2*T + 16)), heads = new Int32Array(size).fill(-1), next = [], who = [];
    const hash = (i, j, k) => (Math.imul(i, 73856093) ^ Math.imul(j, 19349663) ^ Math.imul(k, 83492791)) & (size - 1);
    const seen = new Int32Array(T).fill(-1), bad = new Set();
    for(let t = 0; t < T; t++){
        const a = 3*tri[3*t], b = 3*tri[3*t + 1], c = 3*tri[3*t + 2], sa = same(a/3), sb = same(b/3), sc = same(c/3);
        const r = [0, 1, 2].map((k) => [Math.floor(lo[3*t + k]/cell), Math.floor(hi[3*t + k]/cell)]), spots = [];
        for(let i = r[0][0]; i <= r[0][1]; i++) for(let j = r[1][0]; j <= r[1][1]; j++) for(let k = r[2][0]; k <= r[2][1]; k++){
            const h = hash(i, j, k);
            spots.push(h);
            for(let e = heads[h]; e >= 0; e = next[e]){
                const u = who[e];
                if(seen[u] === t) continue;
                seen[u] = t;
                if(lo[3*t] > hi[3*u] || lo[3*u] > hi[3*t] || lo[3*t + 1] > hi[3*u + 1] || lo[3*u + 1] > hi[3*t + 1] || lo[3*t + 2] > hi[3*u + 2] || lo[3*u + 2] > hi[3*t + 2]) continue;
                const p = 3*tri[3*u], q = 3*tri[3*u + 1], s = 3*tri[3*u + 2], sp = same(p/3), sq = same(q/3), ss = same(s/3);
                if(sa === sp || sa === sq || sa === ss || sb === sp || sb === sq || sb === ss || sc === sp || sc === sq || sc === ss) continue;
                if(pierces(x, a, b, p, q, s) || pierces(x, b, c, p, q, s) || pierces(x, c, a, p, q, s) || pierces(x, p, q, a, b, c) || pierces(x, q, s, a, b, c) || pierces(x, s, p, a, b, c)){ bad.add(t); bad.add(u); }
            }
        }
        if(bad.size >= enough) break;
        for(const h of spots){ who.push(t); next.push(heads[h]); heads[h] = who.length - 1; }
    }
    return [...bad];
}

// Unit normals, mean curvature (signed, from the side the normals point to) and Gauss curvature.
export function shape(surface){
    const { pos : x, tri, fixed } = surface, n = surface.count, normal = new Float32Array(3*n), H = new Float32Array(n), K = new Float32Array(n);
    const { F, A } = surface.energyAndGradient(x, 0, null), angle = new Float64Array(n), sum = new Float64Array(3*n);
    for(let t = 0; t < tri.length; t += 3){
        const v = [tri[t], tri[t + 1], tri[t + 2]], p = v.map((u) => [x[3*u], x[3*u + 1], x[3*u + 2]]), q = normalOf(p), l = Math.hypot(...q) || 1e-30;
        v.forEach((u, k) => {
            const a = p[k], b = p[(k + 1) % 3], c = p[(k + 2) % 3], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2];
            const w = Math.atan2(l, ux*wx + uy*wy + uz*wz);
            angle[u] += w;
            for(let j = 0; j < 3; j++) sum[3*u + j] += w*q[j]/l;
        });
    }
    for(let v = 0; v < n; v++){
        const l = Math.hypot(sum[3*v], sum[3*v + 1], sum[3*v + 2]) || 1;
        for(let k = 0; k < 3; k++) normal[3*v + k] = sum[3*v + k]/l;
        if(v >= fixed){
            H[v] = (F[3*v]*normal[3*v] + F[3*v + 1]*normal[3*v + 1] + F[3*v + 2]*normal[3*v + 2])/(2*A[v]);
            K[v] = (2*Math.PI - angle[v])/A[v];
        }
    }
    // The formulas fail on the link, so copy the values from neighbours. Then smooth a little.
    for(const f of [H, K]) for(let round = 0; round < 3; round++){
        const g = f.slice();
        for(let v = 0; v < n; v++){
            let s = v < fixed ? 0 : f[v], c = v < fixed ? 0 : 1;
            for(let i = surface.first[v]; i < surface.first[v + 1]; i++) if(surface.near[i] >= fixed){ s += f[surface.near[i]]; c++; }
            if(c) g[v] = s/c;
        }
        f.set(g);
    }
    return { normal, H, K };
}
