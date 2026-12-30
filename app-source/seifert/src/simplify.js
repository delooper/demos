// Thins out a closed triangle mesh by collapsing edges, after Garland and Heckbert, "Surface simplification
// using quadric error metrics" (1997). A vertex may move at most `slack` from every plane it stands for. No
// collapse may turn a triangle over or change the topology.

const MostPasses = 40, Gentle = 12;                      // the bound on the error grows over the first passes

export function simplify(pos, tri, slack){
    const n = pos.length/3, x = Float64Array.from(pos), Q = new Float64Array(10*n), stamp = new Int32Array(n).fill(-1), p = [0, 0, 0], q = new Float64Array(10);
    tri = Int32Array.from(tri);
    for(let t = 0; t < tri.length; t += 3){
        const a = 3*tri[t], b = 3*tri[t + 1], c = 3*tri[t + 2];
        const ux = x[b] - x[a], uy = x[b + 1] - x[a + 1], uz = x[b + 2] - x[a + 2], vx = x[c] - x[a], vy = x[c + 1] - x[a + 1], vz = x[c + 2] - x[a + 2];
        let i = uy*vz - uz*vy, j = uz*vx - ux*vz, k = ux*vy - uy*vx;
        const l = Math.hypot(i, j, k);
        if(!(l > 0)) continue;
        i /= l; j /= l; k /= l;
        const d = -(i*x[a] + j*x[a + 1] + k*x[a + 2]), m = [i*i, i*j, i*k, i*d, j*j, j*k, j*d, k*k, k*d, d*d];
        for(const v of [a, b, c]) for(let e = 0; e < 10; e++) Q[10*v/3 + e] += m[e];
    }
    const error = (X, Y, Z) => q[0]*X*X + q[4]*Y*Y + q[7]*Z*Z + 2*(q[1]*X*Y + q[2]*X*Z + q[5]*Y*Z + q[3]*X + q[6]*Y + q[8]*Z) + q[9];
    // Finds the best place p for the merged vertex, and its error.
    const place = (a, b) => {
        for(let e = 0; e < 10; e++) q[e] = Q[10*a + e] + Q[10*b + e];
        const mx = (x[3*a] + x[3*b])/2, my = (x[3*a + 1] + x[3*b + 1])/2, mz = (x[3*a + 2] + x[3*b + 2])/2, size = q[0] + q[4] + q[7];
        const A = q[4]*q[7] - q[5]*q[5], B = q[2]*q[5] - q[1]*q[7], C = q[1]*q[5] - q[2]*q[4], det = q[0]*A + q[1]*B + q[2]*C;
        if(det > 1e-5*size**3){
            const D = q[0]*q[7] - q[2]*q[2], E = q[1]*q[2] - q[0]*q[5], F = q[0]*q[4] - q[1]*q[1];
            const X = -(A*q[3] + B*q[6] + C*q[8])/det, Y = -(B*q[3] + D*q[6] + E*q[8])/det, Z = -(C*q[3] + E*q[6] + F*q[8])/det;
            const far = (X - mx)**2 + (Y - my)**2 + (Z - mz)**2, long = (x[3*a] - x[3*b])**2 + (x[3*a + 1] - x[3*b + 1])**2 + (x[3*a + 2] - x[3*b + 2])**2;
            if(far < long){ p[0] = X; p[1] = Y; p[2] = Z; return error(X, Y, Z); }
        }
        let best = error(mx, my, mz);
        p[0] = mx; p[1] = my; p[2] = mz;
        for(const v of [3*a, 3*b]){ const e = error(x[v], x[v + 1], x[v + 2]); if(e < best){ best = e; p[0] = x[v]; p[1] = x[v + 1]; p[2] = x[v + 2]; } }
        return best;
    };
    let first, list, mark = 0;
    // Would moving v to p turn over or squash a triangle of v that does not contain w?
    const spoils = (v, w) => {
        for(let i = first[v]; i < first[v + 1]; i++){
            const t = list[i];
            let k = tri[t] === v ? 0 : tri[t + 1] === v ? 1 : 2;
            const b = 3*tri[t + (k + 1) % 3], c = 3*tri[t + (k + 2) % 3];
            if(b === 3*w || c === 3*w) continue;
            const ex = x[c] - x[b], ey = x[c + 1] - x[b + 1], ez = x[c + 2] - x[b + 2], ux = x[3*v] - x[b], uy = x[3*v + 1] - x[b + 1], uz = x[3*v + 2] - x[b + 2], vx = p[0] - x[b], vy = p[1] - x[b + 1], vz = p[2] - x[b + 2];
            const ox = ey*uz - ez*uy, oy = ez*ux - ex*uz, oz = ex*uy - ey*ux, nx = ey*vz - ez*vy, ny = ez*vx - ex*vz, nz = ex*vy - ey*vx;
            const old = Math.hypot(ox, oy, oz), now = Math.hypot(nx, ny, nz), long = Math.max(ex*ex + ey*ey + ez*ez, vx*vx + vy*vy + vz*vz);
            if(ox*nx + oy*ny + oz*nz <= 0.8*old*now || now < 0.08*long && now < old) return true;
        }
        return false;
    };
    for(let pass = 0; pass < MostPasses; pass++){
        first = new Int32Array(n + 1);
        for(const v of tri) first[v + 1]++;
        for(let v = 0; v < n; v++) first[v + 1] += first[v];
        list = new Int32Array(tri.length);
        const fill = first.slice(0, n), busy = new Uint8Array(n), bound = slack*slack*Math.min(1, ((pass + 1)/Gentle)**3);
        for(let t = 0; t < tri.length; t += 3) for(let k = 0; k < 3; k++) list[fill[tri[t + k]]++] = t;
        let done = 0;
        for(let t = 0; t < tri.length; t += 3) for(let k = 0; k < 3; k++){
            const a = tri[t + k], b = tri[t + (k + 1) % 3];
            if(a < 0) break;
            if(a > b || busy[a] || busy[b] || place(a, b) > bound) continue;
            // The two ends may share only the two corners opposite the edge, each with another triangle to spare.
            mark++;
            for(let i = first[a]; i < first[a + 1]; i++) for(let j = 0; j < 3; j++) stamp[tri[list[i] + j]] = mark;
            let shared = 0, thin = false;
            mark++;
            for(let i = first[b]; i < first[b + 1]; i++) for(let j = 0; j < 3; j++){
                const v = tri[list[i] + j];
                if(v !== a && v !== b && stamp[v] === mark - 1){ stamp[v] = mark; shared++; thin ||= first[v + 1] - first[v] < 4; }
            }
            if(shared !== 2 || thin || spoils(a, b) || spoils(b, a)) continue;
            for(const v of [a, b]) for(let i = first[v]; i < first[v + 1]; i++) for(let j = 0; j < 3; j++) busy[tri[list[i] + j]] = 1;
            for(let i = first[b]; i < first[b + 1]; i++){
                const s = list[i];
                if(tri[s] === a || tri[s + 1] === a || tri[s + 2] === a) tri[s] = tri[s + 1] = tri[s + 2] = -1;
                else for(let j = 0; j < 3; j++) if(tri[s + j] === b) tri[s + j] = a;
            }
            for(let e = 0; e < 10; e++) Q[10*a + e] += Q[10*b + e];
            for(let e = 0; e < 3; e++) x[3*a + e] = p[e];
            done++;
            break;
        }
        const before = tri.length/3;
        tri = tri.filter((v) => v >= 0);
        if(pass >= Gentle && done < 0.01*before) break;
    }
    const name = new Int32Array(n).fill(-1), out = [];
    for(let t = 0; t < tri.length; t++){ const v = tri[t]; if(name[v] < 0){ name[v] = out.length/3; out.push(x[3*v], x[3*v + 1], x[3*v + 2]); } tri[t] = name[v]; }
    return { pos : Float64Array.from(out), tri };
}
