// The worker does all long computations: the flow, building the surface, and its evolution. The page
// evaluates the solid angle on the GPU when asked.

import { layoutLink, liftLayout, CoarseSamples } from "./packing.js";
import { Relaxation, clearance, curveLength } from "./flow.js";
import { buildSurface, describe } from "./surface.js";
import { sampleCPU } from "./field.js";
import { Surface, shape } from "./evolve.js";
import { Dots } from "./dots.js";
import { printable, objText } from "./solid.js";
import { normBound, fingerprint, codeFromCurves } from "./link.js";

export function runWorker(self){
    let code = null, relax = null, curves = null, surface = null, holes = null, cls = null, dots = new Dots(), shown = null, flat = null;
    let mode = "idle", look = { spacing : 0, fill : 0.7 }, bend = 0, unit = 1, fieldReady = null, job = 0, ticking = false, waiting = 0;
    const say = (kind, data = {}, transfer = []) => self.postMessage({ kind, ...data }, transfer);

    // Puts the link in a box of side 2 around the origin, for display.
    const frame = (list) => {
        const lo = [0, 1, 2].map((k) => Math.min(...list.map((c) => c.reduce((m, p) => Math.min(m, p[k]), Infinity))));
        const hi = [0, 1, 2].map((k) => Math.max(...list.map((c) => c.reduce((m, p) => Math.max(m, p[k]), -Infinity))));
        return { mid : lo.map((l, k) => (l + hi[k])/2), scale : 2/Math.max(...lo.map((l, k) => hi[k] - l)) };
    };
    const normalise = (list) => { const { mid, scale } = frame(list); return list.map((c) => c.map((p) => p.map((v, k) => scale*(v - mid[k])))); };

    const showCurves = () => say("curves", { curves : normalise(curves), steps : relax ? relax.steps : 0, energy : relax ? relax.energy : NaN,
        stage : relax && !relax.flow ? "loosening" : "flow" });

    const showSurface = (numbers = {}) => {
        const { normal, H, K } = shape(surface);
        const d = look.spacing > 0 ? dots.update(surface, look.spacing, look.fill, 3) : null;
        shown = d && { centers : d.centers.slice(), near : d.near.slice(), fill : d.fill };      // the originals go to the page
        const pos = Float32Array.from(surface.pos), tri = Uint32Array.from(surface.tri);
        say("surface", { pos, normal, H, K, tri, dots : d, fixed : surface.fixed, rims : surface.rims, steps : surface.steps, vertices : surface.count, ...numbers },
            [pos.buffer, normal.buffer, H.buffer, K.buffer, tri.buffer, ...(d ? [d.centers.buffer, d.near.buffer] : [])]);
    };

    const stop = (why) => { if(mode !== "idle"){ mode = "idle"; say("stopped", { why }); } };

    const tick = () => {
        ticking = false;
        const until = Date.now() + 28;
        try{
            if(mode === "flow"){
                do relax.advance(); while(!relax.settled && Date.now() < until);
                curves = relax.curves;
                showCurves();
                if(relax.settled) stop("settled");
            }else if(mode === "evolve"){
                let r;
                do{ r = surface.advance(bend); if(r && surface.steps % 10 === 0) surface.remesh(); }while(r && Date.now() < until);
                quiet = r && r.moved < 2e-4 ? quiet + 1 : 0;
                showSurface(r || {});
                if(!r || quiet > 15) stop("rest");
            }
        }catch(e){ mode = "idle"; say("error", { text : e.message }); }
        schedule();
    };
    let quiet = 0;
    // Messages from the page get in between ticks.
    const schedule = () => { if(mode !== "idle" && !ticking){ ticking = true; setTimeout(tick, 0); } };

    const dropSurface = () => { surface = null; holes = null; dots = new Dots(); };

    const act = {
        link({ link }){
            mode = "idle";
            code = link;
            dropSurface();
            const layout = layoutLink(code);
            curves = liftLayout(layout);
            flat = { curves, coarse : liftLayout(layout, CoarseSamples) };
            relax = null;
            showCurves();
        },
        flow(){
            if(!relax || !relax.flow && relax.stopped) relax = new Relaxation(flat.curves, flat.coarse);
            dropSurface();
            mode = "flow";
        },
        pause(){ stop("paused"); },
        async build({ cls : wanted, detail, gpu, maxGrid }){
            stop("paused");
            const mine = ++job;
            cls = wanted;
            const start = Date.now(), list = normalise(curves);
            const sample = gpu ? (segs, reach, grid) => new Promise((resolve, reject) => { fieldReady = { resolve, reject }; say("field", { segs, reach, grid }); })
                : async (...a) => sampleCPU(...a);
            const made = await buildSurface(list, cls, sample, { detail, maxGrid, progress : (text) => say("progress", { text }) });
            if(mine !== job) return;
            say("progress", { text : "Evening out the triangles" });
            curves = made.curves;
            unit = 2;
            surface = new Surface(made.mesh, made.edge, unit);
            holes = made.holes;
            dots = new Dots();
            surface.remesh(4);
            const bound = normBound(code, cls);
            // The flow never lets strands cross; this checks the outcome independently.
            const turn = curves.map((c) => c.map(([x, y, z]) => [0.8*x + 0.6*z + 0.001*y, y + 0.2*x, -0.6*x + 0.8*z + 0.13*y]));
            const same = code.signs.length > 60 ? null : fingerprint(codeFromCurves(turn)) === fingerprint({ signs : code.signs, comps : code.comps });
            say("curves", { curves, steps : relax ? relax.steps : 0, energy : relax ? relax.energy : NaN, stage : "fixed" });
            showSurface();
            say("built", { report : { ...made.report, ...describe(surface, holes), bound, same, cls, crossings : surface.contacts(surface.pos).length/2, ms : Date.now() - start } });
        },
        field({ data, error }){ if(fieldReady){ error ? fieldReady.reject(new Error(error)) : fieldReady.resolve(data); fieldReady = null; } },
        evolve(){ if(surface){ quiet = 0; mode = "evolve"; } },
        step(){ if(surface){ mode = "idle"; showSurface(surface.advance(bend) || {}); } },
        bend({ value }){ bend = value; quiet = 0; if(surface) surface.time = Math.max(surface.time, surface.edge**2); },
        look({ spacing, fill }){
            look = { spacing, fill };
            // A dragged slider sends many of these; answer only the last.
            clearTimeout(waiting);
            waiting = setTimeout(() => { if(surface && mode === "idle") showSurface(); }, 30);
        },
        print({ diameter, thickness, tube, holes : perforated }){
            if(!surface) return;
            try{
                const { pos, tri, ...facts } = printable(surface, diameter, thickness, {
                    tube : { curves, radius : tube, free : cls.map((a) => a === 0) }, dots : perforated ? shown : null,
                    pierced : describe(surface, holes).pierced.reduce((a, b) => a + b, 0) });
                const file = new Blob(objText({ pos, tri }, `Seifert surface, diameter ${diameter} mm, thickness ${thickness} mm`), { type : "text/plain" });
                say("printed", { file, facts : { ...facts, tube : tube > 0, thickness, triangles : tri.length/3 } });
            }catch(e){ say("printed", { problem : e.message }); }
        },
        equiangulate(){ if(surface){ surface.equiangulate(); showSurface(); } },
        average(){ if(surface){ surface.averageVertices(); showSurface(); } },
        refine(){
            if(!surface) return;
            if(surface.count > 30000){ say("error", { text : "The mesh is already very fine." }); return; }
            const spans = [];
            let at = 0;
            // Midpoints from the four-point rule, which keeps the link smooth.
            const middle = curves.flatMap((c) => c.map((_, i) => { const n = c.length, [a, b, d, e] = [-1, 0, 1, 2].map((k) => c[(i + k + n) % n]); return b.map((v, k) => (9*(v + d[k]) - a[k] - e[k])/16); }));
            for(const c of curves){ spans.push({ start : at, count : c.length }); at += c.length; }
            surface.refine(middle, (v) => spans.find((s) => v < s.start + s.count));
            at = 0;
            curves = curves.map((c) => c.flatMap((p) => [p, middle[at++]]));
            surface.remesh(1);
            say("curves", { curves, steps : 0, energy : NaN, stage : "fixed" });
            showSurface();
        },
    };

    self.onmessage = async ({ data }) => {
        try{ await act[data.kind](data); }
        catch(e){ mode = "idle"; say("error", { text : e.message, stack : e.stack }); }
        schedule();
    };
    say("ready");
}
