// Links as combinatorial objects.
//
// A link code is { comps, signs }. comps[c] lists the crossings that component c visits, in order, as
// { x : crossing index, over : boolean }, and signs[x] is +1 or -1. This is a signed Gauss code; it
// determines the diagram up to isotopy of the sphere, provided the diagram is connected.

export function codeFromGauss(signs, comps){
    // Regina's convention: 1-based crossings, positive for the upper strand.
    return { signs : signs.slice(), comps : comps.map((c) => c.map((v) => ({ x : Math.abs(v) - 1, over : v > 0 }))) };
}

// The closure of a braid. The letter k > 0 is a positive crossing of strands k and k + 1.
export function codeFromBraid(word, strands = 0){
    if(word.some((k) => !Number.isInteger(k) || k === 0)) throw new Error("A braid word is a list of non-zero integers.");
    const n = Math.max(strands, 1, ...word.map((k) => Math.abs(k) + 1));
    if(n > 30 || word.length > 200) throw new Error("That braid is too large.");
    const comps = [], seen = new Set();
    for(let s = 0; s < n; s++){
        if(seen.has(s)) continue;
        const comp = [];
        let p = s;
        do{
            seen.add(p);
            word.forEach((k, x) => {
                const i = Math.abs(k) - 1;
                if(p === i){ comp.push({ x, over : k > 0 }); p = i + 1; }
                else if(p === i + 1){ comp.push({ x, over : k < 0 }); p = i; }
            });
        }while(p !== s);
        comps.push(comp);
    }
    return { signs : word.map(Math.sign), comps };
}

export function codeFromTorus(p, q){
    if(!(p >= 1 && Math.abs(q) >= 1)) throw new Error("Torus link parameters must be non-zero.");
    const s = Math.sign(q);
    q = Math.abs(q);
    if(p > q) [p, q] = [q, p];
    const word = [];
    for(let i = 0; i < q; i++) for(let k = 1; k < p; k++) word.push(s*k);
    return codeFromBraid(word, p);
}

// Planar diagram code: each crossing lists its four arcs anticlockwise from the incoming lower strand.
export function codeFromPD(pd){
    const where = new Map();
    pd.forEach((c, x) => {
        if(c.length !== 4) throw new Error("Each crossing of a PD code needs four numbers.");
        c.forEach((arc, slot) => {
            if(!where.has(arc)) where.set(arc, []);
            where.get(arc).push([x, slot]);
        });
    });
    for(const [arc, ends] of where) if(ends.length !== 2) throw new Error(`Arc ${arc} should appear exactly twice.`);
    const entered = pd.map(() => [false, false, false, false]), signs = [], comps = [];
    const trace = (x, slot) => {
        const comp = [];
        while(!entered[x][slot]){
            entered[x][slot] = true;
            comp.push({ x, over : slot % 2 === 1 });
            const out = (slot + 2) % 4, [p, q] = where.get(pd[x][out]);
            [x, slot] = p[0] === x && p[1] === out ? q : p;
        }
        comps.push(comp);
    };
    pd.forEach((_, x) => { if(!entered[x][0] && !entered[x][2]) trace(x, 0); });
    // What is left lies on top everywhere, so follow the numbering to orient it.
    pd.forEach((c, x) => {
        if(!entered[x][1] && !entered[x][3]) trace(x, c[3] - c[1] === 1 || c[1] - c[3] > 1 ? 1 : 3);
    });
    pd.forEach((_, x) => { signs[x] = entered[x][0] === entered[x][3] ? 1 : -1; });
    return { signs, comps };
}

// Reads a PD code, a braid word, or a signed Gauss code from text.
export function parseCode(text){
    const t = text.trim();
    const numbers = (s) => (s.match(/-?\d+/g) || []).map(Number);
    if(!t) throw new Error("Type a code first.");
    if(/^T\s*\(/i.test(t)){
        const [p, q] = numbers(t);
        return codeFromTorus(p, q);
    }
    if(/pd|x\s*[\[(]/i.test(t) || /^\s*[\[(]{2}/.test(t)){
        const n = numbers(t);
        if(n.length === 0 || n.length % 4) throw new Error("A PD code needs four numbers for each crossing.");
        return codeFromPD(Array.from({ length : n.length/4 }, (_, i) => n.slice(4*i, 4*i + 4)));
    }
    if(/^[\s\d,;\[\](){}+-]+$/.test(t) && numbers(t).length) return codeFromBraid(numbers(t));
    throw new Error("Not recognised. Use a PD code such as X[1,5,2,4]…, a braid word such as 1 -2 1 -2, or T(3,4).");
}

// ---- invariants

const P = 67108859;         // a prime below 2^26, so that products stay exact

function power(a, e){
    let r = 1;
    for(a %= P; e > 0; e = Math.floor(e/2)){
        if(e % 2) r = r*a % P;
        a = a*a % P;
    }
    return r;
}

function determinant(m){
    const n = m.length;
    let det = 1;
    for(let c = 0; c < n; c++){
        let r = c;
        while(r < n && m[r][c] === 0) r++;
        if(r === n) return 0;
        if(r !== c){ [m[r], m[c]] = [m[c], m[r]]; det = (P - det) % P; }
        det = det*m[c][c] % P;
        const inv = power(m[c][c], P - 2), top = m[c];
        for(r = c + 1; r < n; r++){
            const row = m[r];
            if(row[c] === 0) continue;
            const f = P - row[c]*inv % P;
            for(let k = c; k < n; k++) if(top[k]) row[k] = (row[k] + f*top[k]) % P;
        }
    }
    return det;
}

// Coefficients, lowest degree first, of a generator of the first elementary ideal of the link group's
// Alexander matrix with the meridian of component c sent to at1[c]*t^cls[c]. It returns [] if that is zero. For
// cls = (1, ..., 1) this is the one-variable Alexander polynomial. In general it is the multivariable one
// evaluated at t^cls, times t^cls[last] - 1, where `last` is the last component with a non-zero entry.
//
// It is computed modulo a large prime. Its span can then only come out too small, never too large, so
// the bound below stays valid.
export function alexander(code, cls = code.comps.map(() => 1), at1 = cls.map(() => 1)){
    const n = code.signs.length;
    let arcs = 0;
    const over = [], from = [], to = [], owner = [];
    code.comps.forEach((comp, c) => {
        const first = arcs++;
        owner[first] = c;
        let now = first, left = comp.filter((v) => !v.over).length;
        for(const v of comp){
            if(v.over) over[v.x] = now;
            else{
                from[v.x] = now;
                now = --left === 0 ? first : arcs++;
                owner[now] = c;
                to[v.x] = now;
            }
        }
    });
    const size = arcs - 1;
    if(n < size) return [];
    const drop = owner.findLastIndex((c) => cls[c] !== 0);
    if(drop < 0) return [];
    // At a positive crossing the arcs satisfy k j = i k, and at a negative one k i = j k.
    const rows = Array.from({ length : size }, (_, x) => {
        const [i, j] = code.signs[x] > 0 ? [from[x], to[x]] : [to[x], from[x]], k = over[x];
        return { i, j, k, a : cls[owner[i]], b : cls[owner[k]], ca : at1[owner[i]], cb : at1[owner[k]] };
    });
    // Multiplying each row by a power of t makes every exponent non-negative.
    let degree = 0;
    for(const r of rows){
        const low = Math.min(0, r.a, r.b), high = Math.max(0, r.a, r.b);
        degree += high - low;
        r.shift = -low;
    }
    const at = (t) => determinant(rows.map((r) => {
        const row = new Array(arcs).fill(0), unit = power(t, r.shift);
        row[r.k] += unit + P - r.ca*power(t, r.a + r.shift) % P;
        row[r.j] += r.cb*power(t, r.b + r.shift) % P;
        row[r.i] += P - unit;
        row.splice(drop, 1);
        return row.map((v) => v % P);
    }));
    // Newton interpolation at 0, 1, ..., degree.
    const d = Array.from({ length : degree + 1 }, (_, t) => at(t));
    for(let k = 1; k <= degree; k++){
        const inv = power(k, P - 2);
        for(let i = degree; i >= k; i--) d[i] = (d[i] + P - d[i - 1]) % P*inv % P;
    }
    let poly = [d[degree]];
    for(let k = degree - 1; k >= 0; k--){
        const next = [0].concat(poly);
        poly.forEach((c, i) => { next[i] = (next[i] + (P - k)*c) % P; });
        next[0] = (next[0] + d[k]) % P;
        poly = next;
    }
    while(poly.length && poly[poly.length - 1] === 0) poly.pop();
    while(poly.length && poly[0] === 0) poly.shift();
    poly = poly.map((c) => c > P/2 ? c - P : c);
    return poly.length && poly[poly.length - 1] < 0 ? poly.map((c) => -c) : poly;
}

// A lower bound for the Thurston norm of a class: its Alexander norm (McMullen 2002), the width of the
// Newton polytope of the multivariable Alexander polynomial in the direction cls. Putting x_c = k_c t^cls[c]
// with arbitrary constants k_c gives that width, or less if the constants are unlucky.
// A surface in the link exterior has norm sum max(0, -chi) over its connected pieces.
export function normBound(code, cls){
    const last = cls.findLastIndex((a) => a !== 0);
    if(last < 0) return 0;
    const poly = alexander(code, cls, cls.length > 1 ? cls.map((_, c) => (7919*(c + 2)*(c + 5) + 104729) % P) : [1]);
    return poly.length === 0 ? 0 : Math.max(0, poly.length - 1 - Math.abs(cls[last]));
}

export function polynomialText(poly){
    if(poly.length === 0) return "0";
    const up = "⁰¹²³⁴⁵⁶⁷⁸⁹";
    const terms = poly.map((c, e) => {
        if(c === 0) return "";
        const v = e === 0 ? "" : e === 1 ? "t" : "t" + String(e).split("").map((d) => up[d]).join("");
        return (c < 0 ? " − " : " + ") + (Math.abs(c) === 1 && v ? "" : Math.abs(c)) + v;
    }).reverse().join("");
    return terms.replace(/^ \+ /, "").replace(/^ − /, "−");
}

export function linkingNumbers(code){
    const k = code.comps.length, lk = Array.from({ length : k }, () => new Array(k).fill(0));
    const owner = code.signs.map(() => []);
    code.comps.forEach((comp, c) => comp.forEach((v) => owner[v.x].push(c)));
    owner.forEach(([a, b], x) => { if(a !== b){ lk[a][b] += code.signs[x]/2; lk[b][a] += code.signs[x]/2; } });
    return lk;
}

// The link code of closed polygons in space (arrays of [x, y, z]), seen along the z-axis.
export function codeFromCurves(curves){
    const segs = [];
    curves.forEach((pts, c) => pts.forEach((a, i) => segs.push({ c, i, n : pts.length, a, b : pts[(i + 1) % pts.length] })));
    const hits = curves.map(() => []), signs = [];
    for(let p = 0; p < segs.length; p++){
        const s = segs[p], rx = s.b[0] - s.a[0], ry = s.b[1] - s.a[1];
        const lox = Math.min(s.a[0], s.b[0]), hix = Math.max(s.a[0], s.b[0]);
        for(let q = p + 1; q < segs.length; q++){
            const o = segs[q];
            if((o.a[0] < lox && o.b[0] < lox) || (o.a[0] > hix && o.b[0] > hix)) continue;
            if(s.c === o.c && (o.i - s.i === 1 || o.i - s.i === s.n - 1)) continue;
            const sx = o.b[0] - o.a[0], sy = o.b[1] - o.a[1], det = rx*sy - ry*sx;
            if(det === 0) continue;
            const wx = o.a[0] - s.a[0], wy = o.a[1] - s.a[1];
            const t = (wx*sy - wy*sx)/det, u = (wx*ry - wy*rx)/det;
            if(t < 0 || t >= 1 || u < 0 || u >= 1) continue;
            const first = s.a[2] + t*(s.b[2] - s.a[2]) > o.a[2] + u*(o.b[2] - o.a[2]);
            hits[s.c].push({ at : s.i + t, x : signs.length, over : first });
            hits[o.c].push({ at : o.i + u, x : signs.length, over : !first });
            signs.push((first ? det : -det) > 0 ? 1 : -1);
        }
    }
    return { signs, comps : hits.map((h) => h.sort((a, b) => a.at - b.at).map(({ x, over }) => ({ x, over }))) };
}

// Text that is equal for equal links. The converse fails, for instance for the Conway knot and the unknot.
export function fingerprint(code){
    return alexander(code).join(",") + "|" + linkingNumbers(code).map((r) => r.join(",")).join(";");
}

// ---- examples

const g = codeFromGauss, b = codeFromBraid;
export const Examples = [
    ["Knots", [
        ["Unknot", () => ({ signs : [], comps : [[]] })],
        ["Trefoil (right) 3₁", () => b([1, 1, 1])],
        ["Trefoil (left) 3₁", () => b([-1, -1, -1])],
        ["Figure eight 4₁", () => b([1, -2, 1, -2])],
        ["5₁ = T(2,5)", () => codeFromTorus(2, 5)],
        ["5₂", () => b([1, 1, 1, 2, -1, 2])],
        ["Stevedore 6₁", () => b([1, 1, 2, -1, -3, 2, -3])],
        ["6₂", () => b([1, 1, 1, -2, 1, -2])],
        ["6₃", () => b([1, 1, -2, 1, -2, -2])],
        ["7₁ = T(2,7)", () => codeFromTorus(2, 7)],
        ["8₁₈", () => b([1, -2, 1, -2, 1, -2, 1, -2])],
        ["8₁₉ = T(3,4)", () => codeFromTorus(3, 4)],
        ["T(3,5)", () => codeFromTorus(3, 5)],
        ["Conway knot", () => g([1, -1, -1, -1, -1, -1, -1, 1, 1, 1, 1],
            [[1, -2, 3, 4, -5, -6, 7, -1, 8, -3, 6, -7, 2, -8, -9, 10, -11, 9, -4, 5, -10, 11]])],
        ["Kinoshita–Terasaka knot", () => g([-1, -1, 1, -1, -1, 1, -1, 1, 1, 1, -1],
            [[1, -2, 3, 4, -5, -6, 2, -7, -8, 9, -4, 5, -10, 8, -9, 10, 11, -1, 6, -3, 7, -11]])],
        ["Unknot (10-crossing monster)", () => g([-1, -1, 1, -1, 1, 1, 1, 1, 1, -1],
            [[1, -2, 3, 4, 5, -6, 7, -8, 9, -3, 10, -1, 2, -10, -4, -9, 8, -5, 6, -7]])],
        ["Gompf–Scharlemann–Thompson (48 crossings)", () => g(
            [-1, -1, -1, 1, 1, -1, -1, -1, -1, -1, 1, -1, 1, 1, 1, -1, -1, -1, 1, -1, 1, 1, 1, -1, 1, -1, 1, 1, 1, -1,
                -1, 1, -1, -1, 1, 1, 1, 1, 1, 1, -1, -1, -1, -1, 1, 1, 1, 1],
            [[-1, -2, -3, -4, 5, 6, 7, 8, -9, -10, 11, -12, -13, -14, 15, 16, 2, -7, 17, 9, -18, 19, -20, -21,
                -22, 23, 24, 1, -8, -17, 10, 18, 25, -26, -27, -28, 29, 30, -31, -32, -33, 27, 21, 13, 34, -5, 4, -15,
                    -23, -29, 32, 35, 36, -37, -38, 33, 28, 22, 14, -34, -39, -11, -19, -25, 40, -41, -42, 43, 44, 31,
                    -30, -24, -16, 3, -6, 39, 12, 20, 26, -40, 45, 46, -43, -36, 37, 42, -46, -47, 48, -44, -35, 38, 41,
                    -45, 47, -48]])],
    ]],
    ["Links", [
        ["Hopf link", () => b([1, 1])],
        ["Solomon's link T(2,4)", () => codeFromTorus(2, 4)],
        ["Whitehead link", () => g([-1, -1, 1, 1, -1], [[1, -2, 5, -4, 3, -5], [-1, 2, -3, 4]])],
        ["Borromean rings", () => g([1, -1, 1, -1, 1, -1], [[1, -2, 4, -5], [3, -4, 6, -1], [5, -6, 2, -3]])],
        ["Three Hopf fibres T(3,3)", () => codeFromTorus(3, 3)],
        ["T(4,4)", () => codeFromTorus(4, 4)],
        ["T(4,6)", () => codeFromTorus(4, 6)],
        ["Chain of three", () => b([1, 1, 2, 2])],
        ["Turk's head, 3 strands × 6", () => b([1, -2, 1, -2, 1, -2, 1, -2, 1, -2, 1, -2])],
    ]],
];
