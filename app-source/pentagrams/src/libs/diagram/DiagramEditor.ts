// The 2D knot editor. It follows the way SnapPy's link editor works: click to place vertices, click
// the first vertex to close up, click a crossing to change it, drag a vertex to move it.

import { Diagram, Crossing, Point } from "./Diagram";

const HitRadius = 9;            // pixels
const ClickDistance = 4;        // a press that moves less than this is a click
const DoubleClickTime = 350;    // milliseconds
const StrandWidth = 4;
const StrandColor = "#2a6ad1";
const InvalidColor = "#d13a2a";

type Target =
    { kind : "vertex"; index : number } |
    { kind : "crossing"; crossing : Crossing } |
    { kind : "edge"; index : number; point : Point } |
    { kind : "none" };

type Press = {
    x : number;
    y : number;
    target : Target;
    moved : boolean;
    pan : boolean;
    before : string;
};

export class DiagramEditor{

    public readonly diagram : Diagram;

    private _overlay : HTMLElement;
    private _canvas : HTMLCanvasElement;
    private _hint : HTMLElement;
    private _buttons : { [name : string] : HTMLButtonElement };

    private _drawing : boolean;
    private _cursor : Point | null;
    private _press : Press | null;
    private _lastClick : { x : number; y : number; time : number } | null;
    private _history : string[];
    private _view : { scale : number; x : number; y : number };
    private _message : string;
    private _active : boolean;

    private _onChange : () => void;

    constructor(onChange : () => void){
        this.diagram = new Diagram();
        this._onChange = onChange;

        this._overlay = <HTMLElement>document.getElementById("diagram-editor");
        this._canvas = <HTMLCanvasElement>document.getElementById("diagram-canvas");
        this._hint = <HTMLElement>document.getElementById("diagram-hint");
        this._buttons = {
            undo : <HTMLButtonElement>document.getElementById("diagram-undo"),
            alternate : <HTMLButtonElement>document.getElementById("diagram-alternate"),
            mirror : <HTMLButtonElement>document.getElementById("diagram-mirror"),
            fit : <HTMLButtonElement>document.getElementById("diagram-fit"),
        };

        this._drawing = false;
        this._cursor = null;
        this._press = null;
        this._lastClick = null;
        this._history = [];
        this._view = {scale : 1, x : 0, y : 0};
        this._message = "";
        this._active = false;
    }

    public initCallback(){
        this._canvas.addEventListener("mousedown", (event) => {this.mouseDown(event);});
        document.addEventListener("mousemove", (event) => {this.mouseMove(event);});
        document.addEventListener("mouseup", (event) => {this.mouseUp(event);});
        document.addEventListener("keydown", (event) => {this.keyDown(event);});
        this._canvas.addEventListener("wheel", (event) => {this.wheel(event);}, {passive : false});

        this._buttons.undo.addEventListener("click", () => {this.undo();});
        this._buttons.alternate.addEventListener("click", () => {
            this.edit(() => {this.diagram.makeAlternating();});
        });
        this._buttons.mirror.addEventListener("click", () => {
            this.edit(() => {this.diagram.flipAll();});
        });
        this._buttons.fit.addEventListener("click", () => {this.fitView();});

        new ResizeObserver(() => {this.draw();}).observe(this._canvas);
        this.draw();
    }

    public Disable(disable : boolean){
        this._active = !disable;
        this._press = null;
        this._overlay.classList.toggle("hidden", disable);
        this.draw();
    }

    public clear(){
        this.edit(() => {this.diagram.restore(new Diagram().save());});
        this._drawing = false;
        this.draw();
    }

    // ---- changes and undo

    private edit(change : () => void){
        const before = this.diagram.save();
        change();
        this.commit(before);
    }

    private commit(before : string){
        if(this.diagram.save() !== before){
            this._history.push(before);
            this._onChange();
        }
        this.draw();
    }

    private undo(){
        const saved = this._history.pop();
        if(saved === undefined){
            return;
        }
        this.diagram.restore(saved);
        this._drawing = this._drawing && !this.diagram.closed && !this.diagram.isEmpty;
        this._message = "";
        this._onChange();
        this.draw();
    }

    // Applies a change only if the diagram stays readable.
    private tryEdit(change : () => void) : boolean{
        const before = this.diagram.save();
        change();
        if(!this.diagram.isValid){
            this.diagram.restore(before);
            this._message = "Too close to another vertex, strand or crossing.";
            this.draw();
            return false;
        }
        this._message = "";
        this.commit(before);
        return true;
    }

    // ---- coordinates

    private toScreen(p : Point) : Point{
        return {x : p.x*this._view.scale + this._view.x, y : p.y*this._view.scale + this._view.y};
    }

    private toDiagram(p : Point) : Point{
        return {x : (p.x - this._view.x)/this._view.scale, y : (p.y - this._view.y)/this._view.scale};
    }

    private position(event : MouseEvent) : Point{
        const rect = this._canvas.getBoundingClientRect();
        return {x : event.clientX - rect.left, y : event.clientY - rect.top};
    }

    private fitView(){
        const {width, height} = this._canvas.getBoundingClientRect();
        if(this.diagram.vertices.length < 2){
            this._view = {scale : 1, x : 0, y : 0};
        }else{
            const xs = this.diagram.vertices.map((p) => p.x);
            const ys = this.diagram.vertices.map((p) => p.y);
            const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
            const scale = Math.min(0.6*width/(right - left || 1), 0.6*height/(bottom - top || 1), 10);
            this._view = {scale, x : width/2 - scale*(left + right)/2, y : height/2 - scale*(top + bottom)/2};
        }
        this.draw();
    }

    private pick(at : Point) : Target{
        const near = (p : Point) => Math.hypot(this.toScreen(p).x - at.x, this.toScreen(p).y - at.y);

        let best : Target = {kind : "none"}, least = HitRadius;
        this.diagram.vertices.forEach((v, index) => {
            if(near(v) < least){
                least = near(v);
                best = {kind : "vertex", index};
            }
        });
        if(least < HitRadius){
            return best;
        }
        for(const crossing of this.diagram.crossings){
            if(near(crossing.point) < least){
                least = near(crossing.point);
                best = {kind : "crossing", crossing};
            }
        }
        if(least < HitRadius){
            return best;
        }
        const p = this.toDiagram(at);
        this.diagram.edges.forEach((_, index) => {
            const [a, b] = this.diagram.ends(index);
            const dx = b.x - a.x, dy = b.y - a.y;
            const t = Math.max(0, Math.min(1, ((p.x - a.x)*dx + (p.y - a.y)*dy)/(dx*dx + dy*dy)));
            const point = {x : a.x + t*dx, y : a.y + t*dy};
            if(near(point) < least){
                least = near(point);
                best = {kind : "edge", index, point};
            }
        });
        return best;
    }

    // ---- mouse and keyboard

    private mouseDown(event : MouseEvent){
        if(event.button > 1){
            return;
        }
        event.preventDefault();
        const at = this.position(event);
        const target = this.pick(at);
        this._press = {
            x : at.x, y : at.y, target,
            moved : false,
            pan : event.button === 1 || this._drawing || target.kind !== "vertex",
            before : this.diagram.save(),
        };
    }

    private mouseMove(event : MouseEvent){
        if(!this._active){
            return;
        }
        const at = this.position(event);
        const last = this._cursor ? this.toScreen(this._cursor) : at;
        this._cursor = this.toDiagram(at);

        const press = this._press;
        if(press){
            if(!press.moved && Math.hypot(at.x - press.x, at.y - press.y) >= ClickDistance){
                press.moved = true;
            }
            if(press.moved && press.pan){
                this._view.x += at.x - last.x;
                this._view.y += at.y - last.y;
                this._cursor = this.toDiagram(at);
            }else if(press.moved && press.target.kind === "vertex"){
                this.diagram.move(press.target.index, this._cursor);
            }
        }
        this.draw();
    }

    private mouseUp(event : MouseEvent){
        const press = this._press;
        this._press = null;
        if(!press || !this._active){
            return;
        }
        if(press.moved){
            if(!press.pan){
                if(this.diagram.isValid){
                    this._message = "";
                    this.commit(press.before);
                }else{
                    this.diagram.restore(press.before);
                    this._message = "Too close to another vertex, strand or crossing.";
                }
            }
            this.draw();
            return;
        }
        if(event.button !== 0){
            return;
        }

        const last = this._lastClick;
        const double = last !== null && event.timeStamp - last.time < DoubleClickTime
            && Math.hypot(press.x - last.x, press.y - last.y) < ClickDistance;
        this._lastClick = double ? null : {x : press.x, y : press.y, time : event.timeStamp};

        if(this._drawing){
            this.drawingClick(press);
        }else if(double){
            this.doubleClick(press.target);
        }else{
            this.click(press);
        }
        this.draw();
    }

    private drawingClick(press : Press){
        const d = this.diagram;
        if(press.target.kind === "vertex"){
            if(press.target.index === d.vertices.length - 1){
                // Clicking the last vertex again, which a double click also does, stops drawing.
                this.stopDrawing();
                return;
            }
            if(press.target.index === 0 && d.vertices.length > 2){
                if(this.tryEdit(() => {d.close();})){
                    this._drawing = false;
                }
                return;
            }
        }
        this.tryEdit(() => {d.append(this.toDiagram(press));});
    }

    private click(press : Press){
        const d = this.diagram;
        const target = press.target;
        this._message = "";
        if(d.isEmpty){
            this.edit(() => {d.append(this.toDiagram(press));});
            this._drawing = true;
        }else if(target.kind === "crossing"){
            this.edit(() => {d.flip(target.crossing);});
        }else if(!d.closed && target.kind === "vertex"){
            if(target.index === 0 && d.vertices.length > 1){
                d.reverse();
                this._drawing = true;
            }else if(target.index === d.vertices.length - 1){
                this._drawing = true;
            }
        }
    }

    private doubleClick(target : Target){
        const d = this.diagram;
        if(target.kind === "vertex" && d.closed){
            this.edit(() => {d.cut(target.index);});
            this._drawing = true;
        }else if(target.kind === "edge"){
            this.tryEdit(() => {d.subdivide(target.index, target.point);});
        }
    }

    private stopDrawing(){
        this._drawing = false;
        this._message = "";
        if(this.diagram.vertices.length === 1){
            this.edit(() => {this.diagram.removeLast();});
        }
        this.draw();
    }

    private keyDown(event : KeyboardEvent){
        if(!this._active || this._press){
            return;
        }
        if(event.key === "Escape" && this._drawing){
            this.stopDrawing();
        }else if(event.key === "Backspace" || event.key === "Delete"){
            event.preventDefault();
            if(this._drawing){
                this.edit(() => {this.diagram.removeLast();});
                this._drawing = !this.diagram.isEmpty;
            }else if(this._cursor){
                const target = this.pick(this.toScreen(this._cursor));
                if(target.kind === "vertex"){
                    this.tryEdit(() => {this.diagram.removeVertex(target.index);});
                }
            }
            this.draw();
        }else if(event.key.toLowerCase() === "z" && (event.ctrlKey || event.metaKey)){
            event.preventDefault();
            this.undo();
        }
    }

    private wheel(event : WheelEvent){
        event.preventDefault();
        const at = this.position(event);
        const fixed = this.toDiagram(at);
        const factor = Math.exp(-Math.max(-100, Math.min(100, event.deltaY))*0.0015);
        this._view.scale = Math.max(0.1, Math.min(20, this._view.scale*factor));
        this._view.x = at.x - fixed.x*this._view.scale;
        this._view.y = at.y - fixed.y*this._view.scale;
        this.draw();
    }

    // ---- display

    private hintText(hover : Target) : string{
        const d = this.diagram;
        if(this._message){
            return this._message;
        }
        if(d.isEmpty){
            return "Click to place the first vertex.";
        }
        if(this._drawing){
            return d.vertices.length > 2
                ? "Click to add vertices. Click the first vertex to close the knot. Backspace removes the last one, Esc stops."
                : "Click to add vertices.";
        }
        if(hover.kind === "crossing"){
            return "Click to switch over and under.";
        }
        if(hover.kind === "vertex"){
            if(d.closed){
                return "Drag to move. Double-click to cut here and redraw. Delete removes the vertex.";
            }
            const end = hover.index === 0 || hover.index === d.vertices.length - 1;
            return end ? "Click to continue drawing from here. Drag to move." : "Drag to move. Delete removes the vertex.";
        }
        if(hover.kind === "edge"){
            return "Double-click to add a vertex.";
        }
        return d.closed
            ? "Drag vertices to move them. Click a crossing to switch it. Scroll to zoom, drag the background to pan."
            : "The curve is open. Click one of its ends to continue drawing.";
    }

    private draw(){
        const hover = this._cursor ? this.pick(this.toScreen(this._cursor)) : <Target>{kind : "none"};
        this._hint.textContent = this.hintText(hover);
        this._buttons.undo.disabled = this._history.length === 0;
        this._buttons.alternate.disabled = !this.diagram.closed || this.diagram.crossings.length === 0;
        this._buttons.mirror.disabled = this.diagram.crossings.length === 0;

        const {width, height} = this._canvas.getBoundingClientRect();
        if(width === 0 || height === 0){
            return;
        }
        const dpr = window.devicePixelRatio || 1;
        const w = Math.round(width*dpr), h = Math.round(height*dpr);
        if(this._canvas.width !== w || this._canvas.height !== h){
            this._canvas.width = w;
            this._canvas.height = h;
        }
        const g = <CanvasRenderingContext2D>this._canvas.getContext("2d");
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.clearRect(0, 0, width, height);
        g.lineCap = "round";
        g.lineJoin = "round";

        const d = this.diagram;
        const dragging = this._press !== null && this._press.moved && !this._press.pan;
        const color = dragging && !d.isValid ? InvalidColor : StrandColor;

        // Strands, with a gap where one passes under another.
        d.edges.forEach((_, i) => {
            const [a, b] = d.ends(i).map((p) => this.toScreen(p));
            const length = Math.hypot(b.x - a.x, b.y - a.y);
            const gaps = d.crossings.filter((c) => c.under === i).map((c) => {
                const [p, q] = d.ends(c.over).map((v) => this.toScreen(v));
                const sine = Math.abs((b.x - a.x)*(q.y - p.y) - (b.y - a.y)*(q.x - p.x))
                    /(length*Math.hypot(q.x - p.x, q.y - p.y));
                const half = Math.min(2*StrandWidth/Math.max(sine, 0.25), 0.4*length)/length;
                return [c.tUnder - half, c.tUnder + half];
            }).sort((u, v) => u[0] - v[0]);

            g.strokeStyle = color;
            g.lineWidth = StrandWidth;
            g.beginPath();
            let from = 0;
            for(const [start, end] of gaps.concat([[1, 1]])){
                if(start > from){
                    g.moveTo(a.x + from*(b.x - a.x), a.y + from*(b.y - a.y));
                    g.lineTo(a.x + start*(b.x - a.x), a.y + start*(b.y - a.y));
                }
                from = Math.max(from, end);
            }
            g.stroke();
        });

        // The edge that the next click would add.
        if(this._drawing && this._cursor && !d.isEmpty){
            const a = this.toScreen(d.vertices[d.vertices.length - 1]);
            const b = this.toScreen(this._cursor);
            g.strokeStyle = "rgba(42, 106, 209, 0.45)";
            g.lineWidth = StrandWidth;
            g.setLineDash([6, 8]);
            g.beginPath();
            g.moveTo(a.x, a.y);
            g.lineTo(b.x, b.y);
            g.stroke();
            g.setLineDash([]);
        }

        d.vertices.forEach((v, i) => {
            const p = this.toScreen(v);
            const end = !d.closed && (i === 0 || i === d.vertices.length - 1);
            const hot = hover.kind === "vertex" && hover.index === i;
            g.beginPath();
            g.arc(p.x, p.y, hot ? 7 : 5, 0, 2*Math.PI);
            g.fillStyle = end ? "white" : color;
            g.fill();
            g.lineWidth = 2;
            g.strokeStyle = color;
            g.stroke();
        });

        if(hover.kind === "crossing" && !this._drawing){
            const p = this.toScreen(hover.crossing.point);
            g.beginPath();
            g.arc(p.x, p.y, 14, 0, 2*Math.PI);
            g.lineWidth = 1.5;
            g.strokeStyle = "#666666";
            g.stroke();
        }
        this._canvas.style.cursor = hover.kind === "none" ? (this._drawing || d.isEmpty ? "crosshair" : "grab") : "pointer";
    }
}
