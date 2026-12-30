// Checks the diagram, circle packing, energy flow and fit code: gjs tools/test-diagram.js
// Run tools/build-offline.js first; this reads the modules out of dist/main.js.
const GLib = imports.gi.GLib;
const read = (p) => imports.byteArray.toString(GLib.file_get_contents(p)[1]);
const src = read("dist/main.js").replace(/load\("[^"]*main"\);\s*\}\)\(\);\s*$/, "return load;})()").replace(/^\(\(\) =>/, "return (() =>");
const load = new Function(src)();
const prefix = /define\("((?:.*\/)?)main"/.exec(src)[1];
const { Diagram, intersect } = load(prefix + "libs/diagram/Diagram");
const { jonesPolynomial, jonesFromBestSide } = load(prefix + "libs/diagram/KnotType");
const { liftDiagram, Relaxation } = load(prefix + "libs/diagram/Lift");
const { FourierKnot } = load(prefix + "libs/knot/FourierKnot");

let failures = 0;
const check = (name, ok) => { if(!ok) failures++; print((ok ? "ok    " : "FAIL  ") + name); };
const draw = (pts) => { const d = new Diagram(); pts.forEach((p) => d.append(p)); d.close(); return d; };
const star = (n, k) => draw([...Array(n).keys()].map((i) => ({ x : 300 + 200*Math.cos(2*Math.PI*k*i/n), y : 300 + 200*Math.sin(2*Math.PI*k*i/n) })));
const jones = (d) => jonesPolynomial(liftDiagram(d));

// Lets a diagram flow until it settles, then fits a Fourier series. Checks the knot type at both ends.
const relax = (name, d, wanted) => {
    const start = GLib.get_monotonic_time();
    const r = new Relaxation(d);
    let energy = r.flow.energy, rises = 0;
    while(!r.settled && r.steps < 2000){
        const corners = r.flow.corners;
        r.advance();
        // Energies with different numbers of corners do not compare.
        if(r.flow.corners === corners && r.flow.energy > energy) rises++;
        energy = r.flow.energy;
    }
    const fit = r.fit();
    const ms = Math.round((GLib.get_monotonic_time() - start)/1000);
    check(`${name} settled after ${r.steps} steps at energy ${energy.toFixed(1)}, ${fit ? fit.terms : "no"} terms, ${ms} ms`,
        r.settled && rises === 0 && jonesFromBestSide(r.flow.points) === wanted
        && fit !== null && jonesFromBestSide(FourierKnot.sample(FourierKnot.coefficients(fit.nodeArr, fit.terms), 1200)) === wanted);
    return energy;
};

// Polynomial text with A replaced by 1/A, which is what a mirror image should give.
const inverse = (s) => s.split(" ").map((t) => t.split("A")).map(([c, e]) => [c, -e]).sort((a, b) => a[1] - b[1]).map(([c, e]) => c + "A" + e).join(" ");

const circle = draw([{x:0,y:0},{x:100,y:0},{x:100,y:100},{x:0,y:100}]);
const unknot = jones(circle);
const kink = draw([{x:0,y:0},{x:200,y:200},{x:200,y:0},{x:0,y:200}]);
check("kink is unknotted", jones(kink) === unknot);
kink.flipAll();
check("opposite kink is unknotted", jones(kink) === unknot);

const trefoil = star(5, 2);
trefoil.makeAlternating();
check("alternating (5,2) star has 5 crossings", trefoil.crossings.length === 5);
const five = jones(trefoil);
trefoil.flipAll();
check("mirror image inverts the polynomial", jones(trefoil) === inverse(five) && jones(trefoil) !== five);
trefoil.flip(trefoil.crossings[0]);
check("switching one crossing changes it", jones(trefoil) !== inverse(five));

// Known values: V(3_1) = t + t^3 - t^4 and V(4_1) = t^2 - t + 1 - t^-1 + t^-2, with t = A^-4,
// times the value of a loop, up to mirror image.
const timesLoop = (terms) => {
    const r = {};
    for(const [c, e] of terms) for(const s of [2, -2]) r[e + s] = (r[e + s] || 0) - c;
    return Object.keys(r).map(Number).filter((e) => r[e]).sort((a, b) => a - b).map((e) => r[e] + "A" + e).join(" ");
};
const known = {
    "trefoil(3_1)" : timesLoop([[1, -4], [1, -12], [-1, -16]]),
    "figure_eight(4_1)" : timesLoop([[1, -8], [-1, -4], [1, 0], [-1, 4], [1, 8]]),
    "(4_1)" : timesLoop([[1, -8], [-1, -4], [1, 0], [-1, 4], [1, 8]]),
};

// Turn each preset into a drawing with a vertex every few points (coarser ones let strands get too close), then lift and refit it.
const energies = {};
for(const name of ["trefoil(3_1)", "figure_eight(4_1)", "(4_1)", "(5_1)", "(5_2)", "(6_1)", "(6_3)", "(8_21)"]){
    const preset = JSON.parse(read("knot_preset/" + name + ".knot"));
    const curve = FourierKnot.sample(FourierKnot.coefficients(preset.nodeArr.map((p) => [p[0], p[1], p[2]]), 6), 400);
    const wanted = jonesPolynomial(curve);
    if(known[name]) check(name + " has the known Jones polynomial", wanted === known[name] || wanted === inverse(known[name]));

    const coarse = curve.filter((_, i) => i % 5 === 0);
    const d = draw(coarse.map((p) => ({ x : 300 + 40*p[0], y : 300 - 40*p[1] })));
    const z = (v, t) => coarse[v][2] + t*(coarse[(v + 1) % coarse.length][2] - coarse[v][2]);
    for(const c of d.crossings.slice()) if(z(c.over, c.tOver) < z(c.under, c.tUnder)) d.flip(c);
    const same = jones(d) === wanted;
    check(name + " drawn with " + d.vertices.length + " vertices, " + d.crossings.length + " crossings", same);
    energies[name] = relax(name, d, wanted);
}
check("two drawings of the figure eight settle at the same energy",
    Math.abs(energies["figure_eight(4_1)"] - energies["(4_1)"]) < 0.5);
const round = relax("tangled unknot", kink, unknot);
check("the unknot becomes a round circle", Math.abs(round - relax("square", circle, unknot)) < 0.01);

// Editing operations keep the knot.
const d = star(7, 3);
d.makeAlternating();
const before = jones(d);
const e = d.crossings[0].over, [p, q] = d.ends(e);
d.subdivide(e, { x : 0.37*p.x + 0.63*q.x, y : 0.37*p.y + 0.63*q.y });
check("adding a vertex keeps the knot", jones(d) === before);
d.removeVertex(e + 1);
check("removing it again keeps the knot", jones(d) === before);
relax("(7,3) star, " + d.crossings.length + " crossings,", d, before);
const saved = d.save();
d.cut(2);
check("cutting opens the curve", !d.closed && d.edges.length === d.vertices.length - 1);
d.restore(saved);
check("undo restores it", jones(d) === before);
print(failures + " failures");
