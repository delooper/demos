// Checks the mathematics without a browser: gjs -m tools/test.js
import { Examples, fingerprint, codeFromCurves, normBound } from "../src/link.js";
import { layoutLink, liftLayout, drawCode, CoarseSamples } from "../src/packing.js";
import { Relaxation } from "../src/flow.js";
import { sampleCPU } from "../src/field.js";
import { buildSurface, describe } from "../src/surface.js";
import { Surface, crossingTriangles } from "../src/evolve.js";
import { printable } from "../src/solid.js";
import { Dots } from "../src/dots.js";

let failures = 0;
const check = (name, ok) => { if(!ok) failures++; print((ok ? "ok    " : "FAIL  ") + name); };
const examples = Object.fromEntries(Examples.flatMap(([, list]) => list));
const tilt = (curves) => curves.map((c) => c.map(([x, y, z]) => [0.8*x + 0.6*z + 0.001*y, y + 0.2*x, -0.6*x + 0.8*z + 0.13*y]));

// Every example survives being drawn and laid out.
for(const [name, make] of Object.entries(examples)){
    const code = make(), drawn = drawCode(code).code(), lifted = liftLayout(layoutLink(drawn));
    check("layout of " + name, fingerprint(drawn) === fingerprint(code) && fingerprint(codeFromCurves(lifted)) === fingerprint(code));
}

// The norms of the Hopf link, the Whitehead link and the Borromean rings are 0, |a| + |b| and |a| + |b| + |c|.
check("norm of the Hopf link", normBound(examples["Hopf link"](), [2, -3]) === 0);
check("norm of the Whitehead link", normBound(examples["Whitehead link"](), [2, -1]) === 3 && normBound(examples["Whitehead link"](), [1, 0]) === 1);
check("norm of the Borromean rings", normBound(examples["Borromean rings"](), [1, 2, -3]) === 6);

// Flow, surface and evolution. Each class here has a surface that meets the bound.
for(const [name, cls] of [["Trefoil (right) 3₁", [1]], ["Figure eight 4₁", [1]], ["Hopf link", [1, 1]], ["Hopf link", [2, 1]], ["Whitehead link", [1, 0]], ["Borromean rings", [1, 1, 1]]]){
    const code = examples[name](), layout = layoutLink(code), relax = new Relaxation(liftLayout(layout), liftLayout(layout, CoarseSamples));
    while(!relax.settled && relax.steps < 3000) relax.advance();
    check(name + " settles and keeps its type", relax.settled && fingerprint(codeFromCurves(tilt(relax.curves))) === fingerprint(code));
    const made = await buildSurface(relax.curves, cls, async (...a) => sampleCPU(...a), { detail : 45, maxGrid : 100 });
    const side = Math.max(...[0, 1, 2].map((k) => { const v = made.curves.flat().map((p) => p[k]); return Math.max(...v) - Math.min(...v); }));
    const surface = new Surface(made.mesh, made.edge, side), before = describe(surface, made.holes);
    surface.remesh(4);
    const first = surface.energyAndGradient(surface.pos, 0, null).area;
    for(let i = 0; i < 25 && surface.advance(0); i++) if(i % 10 === 9) surface.remesh();
    const after = describe(surface, made.holes), area = surface.energyAndGradient(surface.pos, 0, null).area;
    check(`${name}, class (${cls}): norm ${after.norm}, area ${first.toFixed(2)} to ${area.toFixed(2)}`,
        after.norm === normBound(code, cls) && before.norm === after.norm && area <= first && surface.contacts(surface.pos).length === 0);
    // Prints are closed, consistently oriented, free of self-crossings and of the right size. Marching
    // tetrahedra cannot cross themselves, and the test for crossings is unreliable on their coplanar triangles.
    const pierced = after.pierced.reduce((a, b) => a + b, 0), dots = new Dots().update(surface, 0.075*side, 0.7, 20), holes = dots.centers.filter((r, i) => i % 4 === 3 && r > 0).length;
    const tube = { curves : made.curves, radius : 0.014*side, free : cls.map((a) => a === 0) };
    for(const [wide, thick, more] of [[100, 2, {}], [80, 6, {}], [100, 2, { tube, pierced }], [100, 2, { tube, dots }]]){
        const p = printable(surface, wide, thick, more), n = p.pos.length/3, edges = new Set();
        for(let t = 0; t < p.tri.length; t += 3) for(let k = 0; k < 3; k++) edges.add(p.tri[t + k]*n + p.tri[t + (k + 1) % 3]);
        const closed = edges.size === p.tri.length && [...edges].every((e) => edges.has((e % n)*n + Math.floor(e/n)));
        check(`${name}, class (${cls}): print ${wide} mm, ${thick} mm thick${more.tube ? ", tube" : ""}${more.dots ? `, ${holes} holes` : ""}, ${p.tri.length/3} triangles`, closed && p.volume > 0 && Math.abs(p.diameter - wide) < 0.002*wide
            && (p.grid > 0 || crossingTriangles(p.pos, p.tri, null, 0, 1).length === 0) && (p.fused || cls.some((a) => Math.abs(a) !== 1) || n - edges.size/2 + p.tri.length/3 === 2*(after.chi.reduce((a, b) => a + b, 0) - (more.dots ? holes : 0))));
    }
}
print(failures + " failures");
