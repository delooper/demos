// The diagram editor. It follows SnapPy's link editor: click to place vertices, click the first vertex to
// close a component, click a crossing to switch it, drag a vertex to move it. Clicking empty space when no
// component is open starts a new one.

import { Diagram, Clearance } from "./diagram.js";

const HitRadius = 10, ClickDistance = 4, DoubleClickTime = 350, StrandWidth = 4;

export class Editor{
    constructor(canvas, hint, colors, onChange){
        this.canvas = canvas;
        this.hint = hint;
        this.colors = colors;
        this.onChange = onChange;
        this.diagram = new Diagram();
        this.drawing = -1;              // the component being drawn
        this.cursor = null;
        this.press = null;
        this.lastClick = null;
        this.past = [];
        this.view = { scale : 1, x : 0, y : 0 };
        this.message = "";
        canvas.addEventListener("pointerdown", (e) => this.down(e));
        canvas.addEventListener("pointermove", (e) => this.motion(e));
        canvas.addEventListener("pointerup", (e) => this.release(e));
        canvas.addEventListener("pointerleave", () => { if(!this.press){ this.cursor = null; this.draw(); } });
        canvas.addEventListener("wheel", (e) => this.wheel(e), { passive : false });
        document.addEventListener("keydown", (e) => this.key(e));
        new ResizeObserver(() => this.draw()).observe(canvas);
    }

    get shown(){ return this.canvas.clientWidth > 0; }

    load(diagram){
        this.edit(() => this.diagram.restore(diagram.save()));
        this.drawing = -1;
        this.message = "";
        this.fit();
    }

    // Applies a change and records it for undo. With `check`, refuses it if the diagram gets hard to read.
    edit(change, check = false, before = this.diagram.save(), room = check ? this.diagram.measure() : 0){
        change();
        if(check && this.diagram.measure() < Math.min(Clearance, 0.95*room)/Math.max(1, this.view.scale)){
            this.diagram.restore(before);
            this.message = "Too close to another vertex, strand or crossing.";
            this.draw();
            return false;
        }
        this.message = "";
        if(this.diagram.save() !== before){ this.past.push(before); this.onChange(); }
        this.draw();
        return true;
    }

    undo(){
        const saved = this.past.pop();
        if(saved === undefined) return;
        this.diagram.restore(saved);
        this.drawing = -1;
        this.message = "";
        this.onChange();
        this.draw();
    }

    clear(){ this.edit(() => this.diagram.restore(new Diagram().save())); this.drawing = -1; this.view = { scale : 1, x : 0, y : 0 }; this.draw(); }

    toScreen(p){ return { x : p.x*this.view.scale + this.view.x, y : p.y*this.view.scale + this.view.y }; }
    toDiagram(p){ return { x : (p.x - this.view.x)/this.view.scale, y : (p.y - this.view.y)/this.view.scale }; }
    at(e){ const r = this.canvas.getBoundingClientRect(); return { x : e.clientX - r.left, y : e.clientY - r.top }; }

    fit(){
        const w = this.canvas.clientWidth, h = this.canvas.clientHeight, all = this.diagram.comps.flatMap((c) => c.points);
        if(all.length < 2 || !w) this.view = { scale : 1, x : 0, y : 0 };
        else{
            const xs = all.map((p) => p.x), ys = all.map((p) => p.y), l = Math.min(...xs), r = Math.max(...xs), t = Math.min(...ys), b = Math.max(...ys);
            const scale = Math.min(0.78*w/(r - l || 1), 0.74*h/(b - t || 1), 10);
            this.view = { scale, x : w/2 - scale*(l + r)/2, y : h/2 - scale*(t + b)/2 };
        }
        this.draw();
    }

    pick(at){
        const gap = (p) => { const s = this.toScreen(p); return Math.hypot(s.x - at.x, s.y - at.y); };
        let best = { kind : "none" }, least = HitRadius;
        const offer = (p, make) => { const d = gap(p); if(d < least){ least = d; best = make(); } };
        this.diagram.comps.forEach((k, c) => k.points.forEach((p, i) => offer(p, () => ({ kind : "vertex", c, i }))));
        if(best.kind !== "none") return best;
        for(const x of this.diagram.crossings) offer(x.point, () => ({ kind : "crossing", x }));
        if(best.kind !== "none") return best;
        const p = this.toDiagram(at);
        this.diagram.comps.forEach((k, c) => k.ids.forEach((_, i) => {
            const [a, b] = this.diagram.ends(c, i), dx = b.x - a.x, dy = b.y - a.y;
            const t = Math.max(0, Math.min(1, ((p.x - a.x)*dx + (p.y - a.y)*dy)/(dx*dx + dy*dy || 1))), q = { x : a.x + t*dx, y : a.y + t*dy };
            offer(q, () => ({ kind : "edge", c, i, point : q }));
        }));
        return best;
    }

    // ---- mouse and keyboard

    down(e){
        if(e.button > 1) return;
        e.preventDefault();
        this.canvas.setPointerCapture(e.pointerId);
        const at = this.at(e), target = this.pick(at);
        this.cursor = this.toDiagram(at);
        this.press = { ...at, target, moved : false, pan : e.button === 1 || this.drawing >= 0 || target.kind !== "vertex", before : this.diagram.save(), room : this.diagram.measure() };
    }

    motion(e){
        const at = this.at(e), last = this.cursor ? this.toScreen(this.cursor) : at, press = this.press;
        this.cursor = this.toDiagram(at);
        if(press){
            if(Math.hypot(at.x - press.x, at.y - press.y) >= ClickDistance) press.moved = true;
            if(press.moved && press.pan){ this.view.x += at.x - last.x; this.view.y += at.y - last.y; this.cursor = this.toDiagram(at); }
            else if(press.moved) this.diagram.move(press.target.c, press.target.i, this.cursor);
        }
        this.draw();
    }

    release(e){
        const press = this.press;
        this.press = null;
        if(!press) return;
        if(press.moved){
            if(!press.pan) this.edit(() => {}, true, press.before, press.room);
            this.draw();
            return;
        }
        if(e.button !== 0) return;
        const last = this.lastClick, twice = last && e.timeStamp - last.time < DoubleClickTime && Math.hypot(press.x - last.x, press.y - last.y) < ClickDistance;
        this.lastClick = twice ? null : { x : press.x, y : press.y, time : e.timeStamp };
        if(this.drawing >= 0) this.drawingClick(press);
        else if(twice) this.doubleClick(press.target);
        else this.click(press);
        this.draw();
    }

    drawingClick(press){
        const d = this.diagram, c = this.drawing, t = press.target, n = d.comps[c].points.length;
        if(t.kind === "vertex" && t.c === c){
            if(t.i === n - 1) return this.stopDrawing();
            if(t.i === 0 && n > 2){ if(this.edit(() => d.close(c), true)) this.drawing = -1; return; }
        }
        this.edit(() => d.append(c, this.toDiagram(press)), true);
    }

    click(press){
        const d = this.diagram, t = press.target;
        this.message = "";
        if(t.kind === "crossing") this.edit(() => d.flip(t.x));
        else if(t.kind === "vertex" && !d.comps[t.c].closed){
            const n = d.comps[t.c].points.length;
            if(t.i === 0 && n > 1) d.reverse(t.c);
            if(t.i === 0 || t.i === n - 1) this.drawing = t.c;
        }else if(t.kind === "none" && d.openComp < 0){
            this.edit(() => { this.drawing = d.begin(this.toDiagram(press)); });
        }
    }

    doubleClick(t){
        const d = this.diagram;
        if(t.kind === "vertex" && d.comps[t.c].closed && d.openComp < 0){ this.edit(() => d.cut(t.c, t.i)); this.drawing = t.c; }
        else if(t.kind === "edge") this.edit(() => d.subdivide(t.c, t.i, t.point), true);
    }

    stopDrawing(){
        const c = this.drawing;
        this.drawing = -1;
        this.message = "";
        if(c >= 0 && this.diagram.comps[c].points.length === 1) this.edit(() => this.diagram.removeComp(c));
        this.draw();
    }

    key(e){
        if(!this.shown || this.press || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
        if(e.key === "Escape" && this.drawing >= 0) this.stopDrawing();
        else if(e.key === "Backspace" || e.key === "Delete"){
            e.preventDefault();
            const d = this.diagram;
            if(this.drawing >= 0){
                const only = d.comps[this.drawing].points.length === 1;
                this.edit(() => d.removeLast(this.drawing));
                if(only) this.drawing = -1;
            }else if(this.cursor){
                const t = this.pick(this.toScreen(this.cursor));
                if(t.kind === "vertex") this.edit(() => d.removePoint(t.c, t.i), true);
            }
        }else if(e.key.toLowerCase() === "z" && (e.ctrlKey || e.metaKey)){ e.preventDefault(); this.undo(); }
        else return;
        this.draw();
    }

    wheel(e){
        e.preventDefault();
        const at = this.at(e), fixed = this.toDiagram(at);
        this.view.scale = Math.max(0.05, Math.min(20, this.view.scale*Math.exp(-Math.max(-100, Math.min(100, e.deltaY))*0.0015)));
        this.view.x = at.x - fixed.x*this.view.scale;
        this.view.y = at.y - fixed.y*this.view.scale;
        this.draw();
    }

    // ---- display

    hintText(t){
        const d = this.diagram;
        if(this.message) return this.message;
        if(d.isEmpty) return "Click to place the first vertex of a component, or choose an example.";
        if(this.drawing >= 0) return d.comps[this.drawing].points.length > 2 ? "Click to add vertices. Click the first vertex to close up. Backspace removes the last one, Esc stops." : "Click to add vertices.";
        if(t.kind === "crossing") return "Click to switch over and under.";
        if(t.kind === "vertex") return d.comps[t.c].closed ? "Drag to move. Double-click to cut here and redraw. Delete removes the vertex." : "Click an end to continue drawing. Drag to move.";
        if(t.kind === "edge") return "Double-click to add a vertex.";
        return d.openComp >= 0 ? "One component is still open. Click one of its ends to continue drawing." : "Click empty space to start another component. Scroll to zoom, drag to pan.";
    }

    draw(){
        const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
        if(!w || !h) return;
        const hover = this.cursor ? this.pick(this.toScreen(this.cursor)) : { kind : "none" };
        this.hint.textContent = this.hintText(hover);
        const dpr = window.devicePixelRatio || 1, W = Math.round(w*dpr), H = Math.round(h*dpr);
        if(this.canvas.width !== W || this.canvas.height !== H){ this.canvas.width = W; this.canvas.height = H; }
        const g = this.canvas.getContext("2d"), d = this.diagram;
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.clearRect(0, 0, w, h);
        g.lineCap = g.lineJoin = "round";
        const line = (a, b) => { g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); };
        const count = d.comps.reduce((s, c) => s + c.points.length, 0), dense = count > 90;

        d.comps.forEach((k, c) => {
            const color = this.colors[c % this.colors.length];
            k.ids.forEach((_, i) => {
                const [a, b] = d.ends(c, i).map((p) => this.toScreen(p)), length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
                // Leave a gap where the edge passes under another.
                const gaps = d.crossings.filter((x) => x.under.c === c && x.under.i === i).map((x) => {
                    const [p, q] = d.ends(x.over.c, x.over.i).map((v) => this.toScreen(v));
                    const sine = Math.abs((b.x - a.x)*(q.y - p.y) - (b.y - a.y)*(q.x - p.x))/(length*Math.hypot(q.x - p.x, q.y - p.y) || 1);
                    const half = Math.min(2*StrandWidth/Math.max(sine, 0.25), 0.4*length)/length;
                    return [x.under.t - half, x.under.t + half];
                }).sort((u, v) => u[0] - v[0]);
                g.strokeStyle = color;
                g.lineWidth = StrandWidth;
                let from = 0;
                const on = (t) => ({ x : a.x + t*(b.x - a.x), y : a.y + t*(b.y - a.y) });
                for(const [s, e] of [...gaps, [1, 1]]){ if(s > from) line(on(from), on(s)); from = Math.max(from, e); }
            });
            // An arrow on the longest edge shows the direction of the component.
            if(k.closed){
                let best = 0, i0 = 0;
                k.ids.forEach((_, i) => { const [a, b] = d.ends(c, i), l = Math.hypot(b.x - a.x, b.y - a.y) - (d.crossings.some((x) => [x.over, x.under].some((s) => s.c === c && s.i === i)) ? 1e6 : 0); if(i === 0 || l > best){ best = l; i0 = i; } });
                const [a, b] = d.ends(c, i0).map((p) => this.toScreen(p)), l = Math.hypot(b.x - a.x, b.y - a.y) || 1, ux = (b.x - a.x)/l, uy = (b.y - a.y)/l, mx = (a.x + b.x)/2 + 7*ux, my = (a.y + b.y)/2 + 7*uy;
                g.fillStyle = color;
                g.beginPath();
                g.moveTo(mx + 6*ux, my + 6*uy);
                g.lineTo(mx - 9*ux - 8*uy, my - 9*uy + 8*ux);
                g.lineTo(mx - 9*ux + 8*uy, my - 9*uy - 8*ux);
                g.fill();
            }
            k.points.forEach((v, i) => {
                const p = this.toScreen(v), end = !k.closed && (i === 0 || i === k.points.length - 1), hot = hover.kind === "vertex" && hover.c === c && hover.i === i;
                if(dense && !hot && !end) return;
                g.beginPath();
                g.arc(p.x, p.y, hot ? 7 : 4.5, 0, 2*Math.PI);
                g.fillStyle = end ? "white" : color;
                g.fill();
                g.lineWidth = 2;
                g.strokeStyle = color;
                g.stroke();
            });
        });
        if(this.drawing >= 0 && this.cursor){
            const p = d.comps[this.drawing].points;
            g.strokeStyle = this.colors[this.drawing % this.colors.length] + "80";
            g.lineWidth = StrandWidth;
            g.setLineDash([6, 8]);
            line(this.toScreen(p[p.length - 1]), this.toScreen(this.cursor));
            g.setLineDash([]);
        }
        if(hover.kind === "crossing" && this.drawing < 0){
            const p = this.toScreen(hover.x.point);
            g.beginPath();
            g.arc(p.x, p.y, 14, 0, 2*Math.PI);
            g.lineWidth = 1.5;
            g.strokeStyle = "#777777";
            g.stroke();
        }
        this.canvas.style.cursor = hover.kind !== "none" ? "pointer" : this.drawing >= 0 || d.openComp < 0 ? "crosshair" : "grab";
    }
}
