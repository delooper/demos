// The page: connects the diagram editor, the worker and the 3D view.

import { Examples, parseCode, alexander, polynomialText, linkingNumbers } from "./link.js";
import { drawCode } from "./packing.js";
import { Editor } from "./editor.js";
import { View } from "./render.js";
import { FieldGPU } from "./field.js";

const Colors = ["#2a6ad1", "#cf4a2a", "#2a9568", "#8f4bc4", "#b98a12", "#c0397a", "#3aa0b5", "#6b6f7a"];
const MostSheets = 4;
const FirstNote = "Lays the diagram out by circle packing, then relaxes it.";
const Presets = {
    "Two-tone" : { material : 0, scheme : 0, pattern : 0, opacity : 1, gloss : 0.5, front : "#e8a33d", back : "#3f7fbf", ground : "#f3f1ec" },
    "Glass" : { material : 0, scheme : 0, pattern : 0, opacity : 0.45, gloss : 0.85, front : "#5bb8c9", back : "#d98cb3", ground : "#f3f1ec" },
    "Soap film" : { material : 1, scheme : 0, pattern : 0, opacity : 0.8, gloss : 0.9, front : "#e8a33d", back : "#3f7fbf", ground : "#10131a" },
    "Perforated" : { material : 0, scheme : 0, pattern : 1, opacity : 1, gloss : 0.45, front : "#d9523c", back : "#e9c46a", ground : "#f3f1ec" },
    "Golf ball" : { material : 0, scheme : 1, pattern : 2, opacity : 1, gloss : 0.6, front : "#f4f4f0", back : "#f4f4f0", ground : "#3d6b4f" },
    "Curvature" : { material : 0, scheme : 3, pattern : 0, opacity : 1, gloss : 0.3, front : "#e8a33d", back : "#3f7fbf", ground : "#f3f1ec" },
    "Rainbow" : { material : 0, scheme : 5, pattern : 1, opacity : 1, gloss : 0.6, front : "#e8a33d", back : "#3f7fbf", ground : "#1b1e27" },
};

export async function runPage(source){
    const $ = (id) => document.getElementById(id);
    const state = { cls : [], embedded : false, stale : true, running : "", built : false, busy : false, mesh : null, tab : "diagram" };
    let view = null, field = null, errorTimer = 0;

    const fail = (text, stay = false) => {
        $("error").textContent = text;
        $("error").hidden = false;
        clearTimeout(errorTimer);
        if(!stay) errorTimer = setTimeout(() => { $("error").hidden = true; }, 9000);
    };

    const worker = new Worker(URL.createObjectURL(new Blob([source], { type : "text/javascript" })));
    worker.onerror = (e) => fail("The computation stopped: " + e.message);
    const send = (kind, data = {}) => worker.postMessage({ kind, ...data });

    const editor = new Editor($("diagram"), $("hint"), Colors, () => {
        if(state.running) send("pause");
        state.stale = true;
        $("flow-note").textContent = state.embedded ? "The diagram has changed since it was embedded." : FirstNote;
        $("example").value = "";
        while(state.cls.length < editor.diagram.comps.length) state.cls.push(1);
        state.cls.length = editor.diagram.comps.length;
        describeDiagram();
        refresh();
    });

    // ---- the four panels

    function describeDiagram(){
        const d = editor.diagram, box = $("components");
        box.replaceChildren(...d.comps.map((k, c) => {
            const row = document.createElement("div");
            row.className = "component";
            const chip = document.createElement("i"), name = document.createElement("span"), less = document.createElement("button"), value = document.createElement("output"), more = document.createElement("button"), remove = document.createElement("button");
            chip.style.background = Colors[c % Colors.length];
            name.textContent = d.comps.length > 1 ? "Component " + (c + 1) : "Knot";
            if(!k.closed) name.textContent += " (open)";
            less.textContent = "−"; more.textContent = "+"; remove.textContent = "Remove"; remove.className = "remove";
            less.ariaLabel = `Lower the class of component ${c + 1}`; more.ariaLabel = `Raise the class of component ${c + 1}`;
            value.textContent = String(state.cls[c]).replace("-", "−");
            const change = (by) => { state.cls[c] = Math.max(-MostSheets, Math.min(MostSheets, state.cls[c] + by)); describeDiagram(); refresh(); };
            less.onclick = () => change(-1);
            more.onclick = () => change(1);
            remove.onclick = () => { state.cls.splice(c, 1); editor.drawing = -1; editor.edit(() => d.removeComp(c)); };
            row.append(chip, name, ...(d.comps.length > 1 ? [less, value, more] : []), remove);
            return row;
        }));
        const note = $("invariants");
        note.replaceChildren();
        const say = (text) => { const p = document.createElement("div"); p.textContent = text; note.append(p); };
        if(d.comps.length > 1) say("The numbers choose the homology class: how many sheets meet along each component, and in which direction. All ±1 gives a Seifert surface; 0 lets the component pass through.");
        if(!d.isLink) return;
        const code = d.code(), n = code.signs.length;
        const lk = d.comps.length > 1 ? linkingNumbers(code) : null;
        say(`${n} crossing${n === 1 ? "" : "s"}` + (d.comps.length > 1 ? `, ${d.comps.length} components` : ""));
        if(lk && d.comps.length <= 5) say("Linking numbers: " + lk.flatMap((r, a) => r.slice(a + 1).map((v, b) => `${a + 1}–${a + b + 2}: ${v}`)).join(", "));
        if(n <= 40) say("Alexander polynomial: " + polynomialText(alexander(code)));
    }

    function refresh(){
        const link = editor.diagram.isLink, flowing = state.running === "flow", evolving = state.running === "evolve", ready = link || (state.embedded && !state.stale);
        $("embed").disabled = !link || state.busy;
        $("flow").disabled = !ready || state.busy || evolving;
        $("flow").textContent = flowing ? "Pause" : "Flow 2.5 energy";
        $("build").disabled = !ready || state.busy || evolving || !view || state.cls.every((a) => a === 0);
        $("evolve-box").hidden = !state.built;
        $("evolve").textContent = evolving ? "Pause" : "Evolve";
        for(const id of ["step", "refine", "equiangulate", "average"]) $(id).disabled = evolving || state.busy;
        $("obj").disabled = !state.built;
        $("png").disabled = !state.embedded || !view;
        $("undo").disabled = editor.past.length === 0;
        $("alternate").disabled = !link || editor.diagram.crossings.length === 0;
        $("mirror").disabled = editor.diagram.crossings.length === 0;
        $("lamp-box").hidden = $("scene").value !== "wall";
        $("ground-box").hidden = $("scene").value === "wall";
        $("dot-box").hidden = $("pattern").value === "0";
        $("front").hidden = +$("scheme").value > 1 || $("material").value === "1";
        $("back").hidden = +$("scheme").value > 0 || $("material").value === "1";
        $("tab-diagram").ariaSelected = state.tab === "diagram";
        $("tab-space").ariaSelected = state.tab === "space";
        $("tab-space").disabled = !state.embedded;
        $("diagram").hidden = $("diagram-tools").hidden = state.tab !== "diagram";
        $("space").hidden = state.tab !== "space";
    }

    function show(tab){
        state.tab = tab;
        refresh();
        if(tab === "diagram") editor.draw();
        else{ $("hint").textContent = "Drag to turn, scroll to zoom, right-drag to move, double-click to reset."; if(view) view.dirty = true; }
    }

    function embed(){
        if(!editor.diagram.isLink){ fail("Close every component of the diagram first."); return false; }
        const code = editor.diagram.code();
        state.stale = false;
        state.embedded = true;
        state.running = "";
        dropSurface();
        send("link", { link : code });
        show("space");
        return true;
    }

    function dropSurface(){
        state.built = false;
        state.mesh = null;
        if(view) view.setMesh(null);
        $("surface-note").textContent = "Best after the flow has settled.";
        $("evolve-note").textContent = "";
    }

    const ensure = () => state.embedded && !state.stale || embed();

    $("embed").onclick = embed;
    $("flow").onclick = () => {
        if(state.running === "flow"){ send("pause"); return; }
        if(!ensure()) return;
        dropSurface();
        state.running = "flow";
        send("flow");
        show("space");
    };
    $("build").onclick = () => {
        if(!ensure()) return;
        dropSurface();
        state.running = "";
        state.busy = true;
        send("build", { cls : state.cls.slice(), detail : +$("detail").value, gpu : field !== null, maxGrid : field ? 200 : 96 });
        show("space");
    };
    $("evolve").onclick = () => {
        if(state.running === "evolve"){ send("pause"); return; }
        state.running = "evolve";
        send("evolve");
        refresh();
    };
    for(const id of ["step", "refine", "equiangulate", "average"]) $(id).onclick = () => send(id);
    $("bend").oninput = () => send("bend", { value : +$("bend").value });

    // ---- messages from the worker

    const minus = (v) => String(v).replace("-", "−");
    function describeSurface(r){
        const plain = r.cls.every((a) => Math.abs(a) === 1), parts = r.chi.length, holes = r.pierced.reduce((a, b) => a + b, 0);
        const genus = r.genus.reduce((a, b) => a + b, 0), rims = r.rims.reduce((a, b) => a + b, 0), chi = r.chi.reduce((a, b) => a + b, 0);
        const text = [`Genus ${genus}, ${rims} boundary curve${rims === 1 ? "" : "s"}` + (parts > 1 ? `, in ${parts} pieces` : "") + (holes ? `, crossed ${holes} time${holes === 1 ? "" : "s"} by the link` : "") + "."];
        text.push(`Euler characteristic ${minus(chi)}` + (plain ? "." : " in the link exterior."));
        text.push(r.norm === r.bound ? "No surface in this class is simpler: it meets the bound from the Alexander polynomial."
            : `The Alexander polynomial only shows that complexity (−χ) is at least ${r.bound}; this surface has ${r.norm}.`);
        if(r.crossings) text.push(`Warning: the surface crosses itself in ${r.crossings} places.`);
        if(r.same === false) text.push("Warning: the embedded curve does not match the diagram.");
        text.push(`Made in ${(r.ms/1000).toFixed(1)} s on a ${r.grid.join(" × ")} grid.`);
        $("surface-note").textContent = text.join(" ");
    }

    const on = {
        ready(){},
        curves({ curves, steps, energy, stage }){
            if(view) view.setCurves(curves);
            if(stage !== "fixed") $("flow-note").textContent = steps === 0 ? "Circle packing done. The flow relaxes the link further."
                : stage === "loosening" ? `Loosening tight strands, step ${steps}.` : `Step ${steps}, energy ${energy.toFixed(2)}.`;
        },
        async field({ segs, reach, grid }){
            try{ const data = await field.sample(segs, reach, grid); worker.postMessage({ kind : "field", data }, [data.buffer]); }
            catch(e){ send("field", { error : e.message }); }
        },
        progress({ text }){ $("surface-note").textContent = text + "…"; },
        surface(mesh){
            state.mesh = mesh;
            if(view) view.setMesh(mesh);
            const area = mesh.area ? `, area ${mesh.area.toFixed(3)}, bending ${mesh.bending.toFixed(2)}` : "";
            $("evolve-note").textContent = `${mesh.vertices} vertices, ${mesh.steps} steps${area}` + (mesh.held ? `, ${mesh.held} vertices held back to avoid a crossing` : "") + ".";
        },
        built({ report }){ state.busy = false; state.built = true; describeSurface(report); refresh(); },
        stopped({ why }){
            const was = state.running;
            state.running = "";
            if(why === "settled") $("flow-note").textContent += " Settled.";
            if(why === "rest" && was === "evolve") $("evolve-note").textContent += " At rest.";
            refresh();
        },
        printed({ file, facts, problem }){
            $("print-save").disabled = false;
            if(problem){ $("print-note").textContent = problem; return; }
            save(file, "seifert-surface.obj");
            const text = [`Saved. The box around it is ${facts.box.map((v) => v.toFixed(1)).join(" × ")} mm.`];
            text.push(`${facts.triangles.toLocaleString("en")} triangles, ${(file.size/1e6).toFixed(1)} MB` + (facts.volume ? `, ${(facts.volume/1000).toFixed(1)} cm³ of material.` : "."));
            if(facts.pieces > 1) text.push(`It consists of ${facts.pieces} separate pieces.`);
            if(facts.tube && facts.radius) text.push(`The tube is ${(2*facts.radius).toFixed(1)} mm thick` + (2*facts.radius <= facts.thickness ? ", so it hardly shows beside the sheet. The Link slider makes it thicker." : "."));
            if(facts.fused) text.push("Parts closer together than their thickness are fused. A thinner sheet, a thinner tube or a larger diameter may keep them apart.");
            $("print-note").textContent = text.join(" ");
        },
        error({ text, stack }){ $("print-save").disabled = false; if(stack) console.error(stack); state.busy = false; state.running = ""; if(!state.built) $("surface-note").textContent = text; fail(text); refresh(); },
    };
    worker.onmessage = ({ data }) => on[data.kind](data);

    // ---- diagram controls

    const list = [];
    for(const [group, items] of Examples){
        const g = document.createElement("optgroup");
        g.label = group;
        for(const [name, make] of items){ const o = document.createElement("option"); o.value = String(list.length); o.textContent = name; list.push(make); g.append(o); }
        $("example").append(g);
    }
    const loadCode = (code) => { state.cls = code.comps.map(() => 1); show("diagram"); editor.load(drawCode(code)); };
    $("example").onchange = () => { const v = $("example").value; if(v !== ""){ loadCode(list[+v]()); $("example").value = v; } };
    $("code-form").onsubmit = (e) => { e.preventDefault(); try{ loadCode(parseCode($("code").value)); }catch(x){ fail(x.message); } };
    $("undo").onclick = () => editor.undo();
    $("alternate").onclick = () => editor.edit(() => editor.diagram.makeAlternating());
    $("mirror").onclick = () => editor.edit(() => editor.diagram.flipAll());
    $("fit").onclick = () => editor.fit();
    $("clear").onclick = () => editor.clear();
    $("tab-diagram").onclick = () => show("diagram");
    $("tab-space").onclick = () => show("space");

    // ---- appearance

    const dots = () => send("look", { spacing : $("pattern").value === "0" ? 0 : +$("spacing").value, fill : +$("fill").value });
    const looks = () => {
        if(view){
            const old = view.look.tube;
            Object.assign(view.look, { opacity : +$("opacity").value, gloss : +$("gloss").value, material : +$("material").value, scheme : +$("scheme").value, pattern : +$("pattern").value,
                front : $("front").value, back : $("back").value, ground : $("ground").value, wall : $("scene").value === "wall", lamp : +$("lamp").value, tube : +$("tube").value, link : +$("tube").value > 0, lines : $("lines").checked, shadow : $("shadow").checked });
            if(old !== view.look.tube) view.buildTubes();
            view.dirty = true;
        }
        refresh();
    };
    for(const id of ["opacity", "gloss", "material", "scheme", "front", "back", "ground", "tube", "lines", "shadow", "lamp"]) $(id).oninput = looks;
    $("scene").oninput = () => { if($("scene").value === "wall") $("shadow").checked = true; looks(); };
    $("pattern").oninput = () => { looks(); dots(); };
    $("spacing").oninput = $("fill").oninput = dots;
    for(const name of Object.keys(Presets)) $("preset").append(new Option(name));
    $("preset").onchange = () => { for(const [id, v] of Object.entries(Presets[$("preset").value])) $(id).value = v; looks(); dots(); };

    const save = (blob, name) => { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
    $("png").onclick = () => { show("space"); view.dirty = true; view.frame(); $("space").toBlob((b) => save(b, "seifert-surface.png")); };
    $("obj").onclick = () => { 
        const tube = +$("tube").value > 0, holes = $("pattern").value === "1";
        $("print-parts").textContent = tube && holes ? "The print includes the tube around the link and the holes, in proportion to the picture."
            : tube ? "The print includes the tube around the link, in proportion to the picture. For holes, choose the Perforated preset."
            : holes ? "The print has the holes of the picture. For a tube around the link, raise the Link slider."
            : "The print is a plain sheet. The Link slider adds a tube around the link, and the Perforated preset adds holes.";
        $("print-note").textContent = "";
        $("print").showModal();
    };
    $("print-close").onclick = () => $("print").close();
    $("print-form").onsubmit = (e) => {
        e.preventDefault();
        $("print-save").disabled = true;
        $("print-note").textContent = "Building the solid…";
        send("print", { diameter : +$("print-diameter").value, thickness : +$("print-thickness").value, tube : +$("tube").value, holes : $("pattern").value === "1" });
    };

    // ---- start

    show("diagram");
    $("example").value = "3";
    loadCode(list[3]());
    $("example").value = "3";
    try{
        const adapter = navigator.gpu && await navigator.gpu.requestAdapter({ powerPreference : "high-performance" });
        if(!adapter) throw new Error("This browser has no WebGPU, which the 3D view needs. The diagram editor still works.");
        const { maxBufferSize, maxStorageBufferBindingSize } = adapter.limits;
        const device = await adapter.requestDevice({ requiredLimits : { maxBufferSize, maxStorageBufferBindingSize } });
        device.lost.then((i) => { if(i.reason !== "destroyed") fail("The graphics device was lost. Reload the page to go on.", true); });
        device.onuncapturederror = (e) => { console.error(e.error.message); fail("Graphics error: " + e.error.message.slice(0, 200)); };
        field = new FieldGPU(device);
        view = new View($("space"), device);
        view.colors = Colors;
        $("preset").value = "Two-tone";
        $("preset").onchange();
    }catch(e){ fail(e.message, true); refresh(); return; }

    let last = 0;
    const loop = (now) => {
        if(state.tab === "space"){
            if($("spin").checked) view.rotate(Math.min(50, now - last)*0.0005, 0);
            view.frame();
        }
        last = now;
        requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
}
