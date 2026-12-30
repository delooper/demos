import { mat4, vec3 } from "gl-matrix";


import { DiagramEditor } from "../diagram/DiagramEditor"
import { Relaxation } from "../diagram/Lift"
import { FourierKnot, ThinRadius } from "../knot/FourierKnot"
import { countColors, CountColors, EnergyScale, Gray, KnotColor, KnotColoring, Unsure } from "../knot/Coloring"
import { Quintuples, WebGPUCalc } from "../knot/Quintuples"

import { Loader, DropDown } from "../controls/Overlay"
import { Lamp } from "../models/Lamp"

const HoldTime = 900;           // milliseconds to show the diagram before it starts to move
const Pace = 0.08/1000;         // how fast corners may move, in knot lengths per millisecond
const FrameBudget = 12;         // milliseconds of computing per drawn frame

type SceneType = "Linked Knot" | "Fourier Knot" | "Quintuples";

export class Scene{

    private _editor : DiagramEditor;
    // The closed polygon in space behind the current Fourier knot, and its number of terms.
    private _nodeArr : vec3[];
    private _terms : number;
    private _fourierKnot : FourierKnot;

    // The drawn knot on its way from the flat diagram to a relaxed shape, and the curve that shows it.
    private _relaxation : Relaxation | null;
    private _flowing : boolean;
    private _flowKnot : FourierKnot;
    private _energyScale : EnergyScale | null;
    private _energyColor : KnotColor | null;    // for the Fourier knot, once it has been fitted

    // How the Fourier knot is coloured now, and the data behind it.
    private _shown : { style : KnotColoring | "energy" | ""; data : unknown };
    private _lamp : Lamp;
    private _lastFrame : number;
    private _hold : number;
    public onFlowStart : () => void;
    public onFlowMove : () => void;

    private _webGPUCalc : WebGPUCalc;
    private _quintpules : Quintuples;

    private _freeze : boolean;

    private _knotMenu : KnotMenu;
    private _loader : Loader;

    private _exportData : HTMLElement | null;


    constructor(){

        this._loader = new Loader();
        this._loader.initCallback();
        this._editor = new DiagramEditor(() => {this._knotMenu.diagramChanged();});
        this._nodeArr = [];
        this._terms = 6;
        this._fourierKnot = new FourierKnot();
        this._relaxation = null;
        this._flowing = false;
        this._flowKnot = new FourierKnot();
        this._energyScale = null;
        this._energyColor = null;
        this._shown = {style : "", data : null};
        this._lamp = new Lamp();
        this._lastFrame = 0;
        this._hold = 0;
        this.onFlowStart = () => {};
        this.onFlowMove = () => {};
        this._quintpules = new Quintuples();
        this._webGPUCalc = new WebGPUCalc();

        this._freeze = false;

        this._knotMenu = new KnotMenu(this);
        this._knotMenu.initCallback();
        this._editor.initCallback();

        this._exportData = document.getElementById("export-data");
        this._exportData?.addEventListener("click", () =>{this.exportData();})

    }


    get sceneType(){
        return this._knotMenu.sceneType;
    }

    public async advanceScene(str : SceneType){

        this._freeze = true;
        this.editor.Disable(true);

        if(str === "Quintuples"){

            if(!this.fourierKnot.calculated || this.fourierKnot.intersecting){
                alert("Tried to find circles on incomplete knot");
                this._knotMenu.sceneType = "Fourier Knot";
                this._freeze = false;
                return;
            }

            this._loader.load(true);
            await Loader.timeout(10);

            this._webGPUCalc.initKnot(this.fourierKnot.exportKIArr());
            await this._webGPUCalc.findCircles(this.quintuples, this._knotMenu.doubleCheck, this._knotMenu.maxCircles, this._knotMenu.knotDivision, this._loader);

            this._loader.load(false);
            this._knotMenu.resetCircleOption();
            

            if(!this._webGPUCalc.calculated){
                this._knotMenu.sceneType = "Fourier Knot";
                this._freeze = false;
                return;
            }
            this._knotMenu.sceneType = "Quintuples";
            this.quintuples.player.reset();
            
        }else if(str === "Fourier Knot"){

            this._loader.load(true);
            this._loader.text = "laying out the diagram";
            await Loader.timeout(10);
            this.startFlow();
            this._loader.load(false);
        }
        this._freeze = false;
    }


    // Lays out the drawn diagram and lets it go.
    public startFlow(){
        this._fourierKnot.deleteData();
        try{
            this._relaxation = new Relaxation(this.editor.diagram);
        }catch(e){
            this._relaxation = null;
            this._knotMenu.sceneType = "Linked Knot";
            alert((e as Error).message + " Try spreading the strands and crossings further apart, or removing some crossings.");
            return;
        }
        this._energyScale = new EnergyScale(this._relaxation.flow.density);
        this.showFlow();
        this._flowing = true;
        this._hold = HoldTime;
        this._lastFrame = performance.now();
        this._knotMenu.sceneType = "Fourier Knot";
        this._knotMenu.forgetCircles();
        this.showFlowStatus();
        this.onFlowStart();
    }

    // Stops where the knot is now, so that its circles can be computed, or carries on.
    public toggleFlow(){
        if(this._flowing){
            this.finishFlow();
        }else if(this._relaxation && !this._relaxation.settled){
            this._fourierKnot.deleteData();
            this._flowing = true;
            this._lastFrame = performance.now();
            this._knotMenu.forgetCircles();
            this._knotMenu.resetCircleOption();
            this.showFlowStatus();
        }
    }

    // The diagram changed, so the curve no longer belongs to it.
    public dropFlow(){
        this._relaxation = null;
        this._flowing = false;
        this._fourierKnot.deleteData();
    }

    get flowing(){
        return this._flowing;
    }

    get canFlow(){
        return this._relaxation !== null && (this._flowing || !this._relaxation.settled);
    }

    // Takes as many steps as the time since the last frame allows.
    private flow(){
        const relaxation = <Relaxation>this._relaxation;
        const start = performance.now(), elapsed = Math.min(100, start - this._lastFrame);
        this._lastFrame = start;
        if(this._hold > 0){
            this._hold -= elapsed;
            if(this._hold <= 0){
                this.onFlowMove();
            }
            return;
        }
        let distance = elapsed*Pace;
        while(distance > 0 && !relaxation.settled && performance.now() - start < FrameBudget){
            distance -= relaxation.advance();
        }
        this.showFlow();
        if(relaxation.settled){
            this.finishFlow();
        }else{
            this.showFlowStatus();
        }
    }

    private showFlow(){
        const flow = (<Relaxation>this._relaxation).flow;
        this._flowKnot.showPoints(flow.points, (<EnergyScale>this._energyScale).color(flow.density));
    }

    // Replaces the polygon by the Fourier series that the circle finder needs.
    private finishFlow(){
        const relaxation = <Relaxation>this._relaxation;
        this._flowing = false;
        const fit = relaxation.fit();
        if(fit){
            this._nodeArr = fit.nodeArr;
            this._terms = fit.terms;
            this._fourierKnot.calcFourierFromLinked(fit.nodeArr, fit.terms);
            // The Fourier series starts at the last corner.
            const density = relaxation.flow.density;
            this._energyColor = (<EnergyScale>this._energyScale).color(density, 1/density.length);
        }
        this.showFlowStatus(fit !== null);
    }

    private showFlowStatus(fitted : boolean = false){
        const relaxation = <Relaxation>this._relaxation;
        const energy = "energy " + relaxation.flow.energy.toFixed(1);
        let text = `Relaxing: step ${relaxation.steps}, ${energy}`;
        if(!this._flowing){
            text = `${relaxation.settled ? "Settled" : "Paused"} after ${relaxation.steps} steps, ${energy}. `;
            if(!fitted){
                text += relaxation.settled ? "No Fourier series follows this curve closely enough to find circles on it."
                    : "The strands are still too close together to find circles. Let it relax further.";
            }else if(this._fourierKnot.isRound){
                text += "This is a round circle. Any five of its points lie on a common circle, so there are none to find.";
            }else{
                text += `Fitted with ${this._terms} Fourier terms. Same Jones polynomial as the diagram.`
                    + (this.webGPUCalc.ready ? "" : " Finding circles needs WebGPU, which this browser lacks.");
            }
        }
        this._knotMenu.flowStatus(text);
    }

    public setPresetData(frames : Frames, knotDivision: number, nodeArr : vec3[], terms : number = 6){

        this._knotMenu.sceneType = "Quintuples";
        this._nodeArr = nodeArr;
        this._terms = terms;
        this.fourierKnot.calcFourierFromLinked(nodeArr, terms);
        this.quintuples.setFrameData(frames, knotDivision, this.fourierKnot.curve);

    }

    // Gives the Fourier knot the colours that suit the scene, if it does not have them yet.
    private colorKnot(style : KnotColoring | "energy", data : unknown){
        if(this._shown.style === style && this._shown.data === data){
            return;
        }
        this._shown = {style, data};
        const knot = this._fourierKnot;
        if(style === "gray"){
            knot.restyle(() => Gray, knot.thickRadius);
        }else if(style === "count"){
            const colors = countColors(this.quintuples.frames, this.quintuples.mu);
            this._knotMenu.showCounts(colors);
            knot.restyle(colors.color);
        }else{
            knot.restyle(style === "energy" ? this._energyColor : null);
        }
        this.quintuples.extraRadius = knot.radius - ThinRadius;
    }

    public drawScene(gl : WebGLRenderingContext, program : WebGLProgram, view : mat4, preset: boolean) {

        if(this._freeze){
            return;
        }
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

        if((this.sceneType == "Quintuples") || preset){
            const style = this._knotMenu.coloring;
            this.colorKnot(style, this._quintpules.frames);
            const draw = (withProgram : WebGLProgram) => {
                this._fourierKnot.draw(gl, withProgram);
                this._quintpules.draw(gl, withProgram);
            };
            if(style === "gray"){
                this._lamp.size = this._knotMenu.lampSize;
                this._lamp.light(gl, program, view, this._fourierKnot.extent, draw);
            }
            this._fourierKnot.draw(gl, program);
            this._quintpules.draw(gl, program, () => {
                if(style === "gray"){
                    this._lamp.brighten(gl, program);
                }
            });
            this._lamp.off(gl, program);
            this._quintpules.advance();

        }else if(this.sceneType == "Fourier Knot"){
            if(this._flowing){
                this.flow();
            }
            if(this._fourierKnot.hasCurve){
                this.colorKnot("energy", this._energyColor);
            }
            (this._fourierKnot.hasCurve ? this._fourierKnot : this._flowKnot).draw(gl, program);
        }

    }


    get editor(){
        return this._editor;
    }

    get fourierKnot(){
        return this._fourierKnot;
    }

    get quintuples(){
        return this._quintpules;
    }

    get webGPUCalc(){
        return this._webGPUCalc;
    }

    get knotMenu(){
        return this._knotMenu;
    }

    public btnManager(){
        this._knotMenu.disableAdvance();
        this._knotMenu.disableDelete();
        
    }

    private exportData() {
        const data = {
            wrongPolyList : this.webGPUCalc.wrongPoly,
            frames : this.quintuples.frames,
            knotDivision : this.quintuples.player.max,
            nodeArr : this._nodeArr,
            terms : this._terms,
        };
      
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], {
          type: "text/plain"
        }));
        a.setAttribute("download", "data.knot");
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }


}




export class KnotMenu{
    
    private _advance : HTMLButtonElement;
    private _delete : HTMLElement;
    private _flowPanel : HTMLElement;
    private _flowStatus : HTMLElement;
    private _flowPause : HTMLButtonElement;
    private _flowRestart : HTMLButtonElement;
    private _cameraButton : HTMLElement;
    private _colorTools : HTMLElement;
    private _coloring : KnotColoring;
    private _lampSize : HTMLInputElement;

    private _doubleCheck : {

        overlay : HTMLElement;
        confirm : HTMLElement;
        cancel : HTMLElement;
    };

    private _slider :{
        linkedKnot : HTMLInputElement;
        fourierKnot : HTMLInputElement;
        quintuples : HTMLInputElement;
    }

    private _circleOptions:{
        overlay : HTMLElement;
        doubleCheck : HTMLInputElement;
        maxCircles : DropDown;
        knotDivision : DropDown;
        submit : HTMLElement;
        cancel : HTMLElement;
    }



    private _scene : Scene;
    private _sceneType : SceneType;
    

    constructor(scene : Scene){
        this._scene = scene;
        this._sceneType = "Linked Knot";

        this._advance = <HTMLButtonElement>document.getElementById("advance scene");
        this._delete = <HTMLElement>document.getElementById("delete scene");
        this._flowPanel = <HTMLElement>document.getElementById("flow-panel");
        this._flowStatus = <HTMLElement>document.getElementById("flow-status");
        this._flowPause = <HTMLButtonElement>document.getElementById("flow-pause");
        this._flowRestart = <HTMLButtonElement>document.getElementById("flow-restart");
        this._colorTools = <HTMLElement>document.getElementById("color-tools");
        this._coloring = "gray";
        this._lampSize = <HTMLInputElement>document.getElementById("lamp-size");
        this._cameraButton = <HTMLElement>document.getElementById("camera button");
        this._doubleCheck = {
            overlay : <HTMLElement>document.getElementById("delete-check"),
            confirm : <HTMLElement>document.getElementById("delete-confirm"),
            cancel : <HTMLElement>document.getElementById("delete-cancel"),
        };

        this._slider = {
            linkedKnot : <HTMLInputElement>document.getElementById("Linked Knot"),
            fourierKnot : <HTMLInputElement>document.getElementById("Fourier Knot"),
            quintuples : <HTMLInputElement>document.getElementById("Quintuples"),
        };

        this._slider.fourierKnot.disabled = true;
        this._slider.quintuples.disabled = true;


        this._circleOptions = {
            overlay : <HTMLElement>document.getElementById("circle options"),
            doubleCheck : <HTMLInputElement>document.getElementById("double check box"),
            maxCircles : new DropDown("circle max dropdown", 16),
            knotDivision : new DropDown("knotDivision", 2000),
            submit : <HTMLElement>document.getElementById("confirm calculate"),
            cancel: <HTMLElement>document.getElementById("cancel calculate"),
        }
        this.sceneType = "Linked Knot";
        this.cancelBtnResponse();
    }

    public Disable(bool : boolean){
        document.getElementById("scene manager")?.classList.toggle("hidden", bool);
    }


    public initCallback(){
        this._advance.addEventListener('click', () => {this.advanceBtnResponse();});
        this._delete.addEventListener('click', ()=>{this.deleteBtnResponse();});

        this._flowPause.addEventListener('click', () => {this._scene.toggleFlow();});
        this._flowRestart.addEventListener('click', () => {this._scene.startFlow();});

        this._doubleCheck.confirm.addEventListener('click', () => {this.confirmBtnResponse();});
        this._doubleCheck.cancel.addEventListener('click', () => {this.cancelBtnResponse();});

        this._colorTools.querySelectorAll("button").forEach((b) => {
            b.addEventListener('click', () => {
                this.coloring = b.value as KnotColoring;
                b.blur();       // so that the space bar still pauses the animation
            });
        });

        this._lampSize.addEventListener('change', () => {this._lampSize.blur();});

        document.addEventListener('mousedown', (event) => {   
            if ((this.sceneType === "Linked Knot") && !(this._doubleCheck.overlay.contains(event.target as Node)) && !(this._doubleCheck.overlay.classList.contains("hidden"))){
  
                this._doubleCheck.overlay.classList.toggle("hidden", true);
            }
        });

        this._slider.linkedKnot.addEventListener('click', ()=>{this.sceneSelect();});
        this._slider.fourierKnot.addEventListener('click', ()=>{this.sceneSelect();});
        this._slider.quintuples.addEventListener('click', ()=>{this.sceneSelect();});


        this._circleOptions.submit.addEventListener('click', () => {this._circleOptions.overlay.classList.toggle('hidden', true); this._scene.advanceScene("Quintuples");});
        this._circleOptions.cancel.addEventListener('click', () => {this.resetCircleOption();});

    }

    get coloring(){
        return this._coloring;
    }

    private set coloring(coloring : KnotColoring){
        this._coloring = coloring;
        this._colorTools.querySelectorAll("button").forEach((b) => {
            b.setAttribute("aria-pressed", String(b.value === coloring));
        });
        document.getElementById("count-legend")?.classList.toggle("hidden", coloring !== "count");
        document.getElementById("lamp-tools")?.classList.toggle("hidden", coloring !== "gray");
    }

    // The radius of the lamp divided by its distance. The slider is finer at the small end.
    get lampSize(){
        return 0.15*Math.pow(Number(this._lampSize.value)/100, 2);
    }

    // The legend for the numbers of circles. With many different numbers it only shows some of them.
    public showCounts({legend, unsure} : CountColors){
        const most = 8, step = Math.max(1, (legend.length - 1)/(most - 1));
        const shown = Array.from({length : Math.min(most, legend.length)}, (_, i) => legend[Math.round(i*step)]);
        const entries : [string, vec3][] = shown.map(({count, color}) => [String(count), color]);
        if(unsure > 0){
            const percent = 100*unsure;
            entries.push([`circles missed here (${percent < 1 ? "under 1" : percent.toFixed(0)}%)`, Unsure]);
        }
        const place = <HTMLElement>document.getElementById("count-colors");
        place.replaceChildren(...entries.map(([text, color]) => {
            const entry = document.createElement("span");
            entry.textContent = text;
            entry.style.setProperty("--swatch", `rgb(${Array.from(color, (c) => Math.round(255*c)).join(",")})`);
            return entry;
        }));
    }

    // The smooth curve and its circles belong to the old diagram once the diagram changes.
    public diagramChanged(){
        this._scene.dropFlow();
        this._slider.fourierKnot.disabled = true;
        this.forgetCircles();
        this.disableAdvance();
        this.disableDelete();
    }

    // The circles belong to the curve they were computed on.
    public forgetCircles(){
        this._slider.quintuples.disabled = true;
    }

    public flowStatus(text : string){
        this._flowStatus.textContent = text;
        this._flowPause.textContent = this._scene.flowing ? "Pause" : "Resume";
        this._flowPause.disabled = !this._scene.canFlow;
        this.disableAdvance();
    }

    private advanceBtnResponse(){
        if(this.sceneType === "Linked Knot"){
            this._scene.advanceScene("Fourier Knot");
        }else if(this.sceneType === "Fourier Knot"){
            this._circleOptions.overlay.classList.toggle('hidden', false);
        }
    }

    public resetCircleOption(){
        this._circleOptions.knotDivision.reset();
        this._circleOptions.maxCircles.reset();
        this._circleOptions.doubleCheck.checked = true;
        this._circleOptions.overlay.classList.toggle('hidden', true);
    }

    get knotDivision(){
        return this._circleOptions.knotDivision.value;
    }

    get maxCircles(){
        return this._circleOptions.maxCircles.value;
    }

    get doubleCheck(){
        return this._circleOptions.doubleCheck.checked;
    }


    private deleteBtnResponse(){
        if(this.sceneType === "Linked Knot"){
            this._doubleCheck.overlay.classList.toggle('hidden', false);
        }
    }

    private confirmBtnResponse(){
        if(this.sceneType === "Linked Knot"){
            this._scene.editor.clear();
            this._doubleCheck.overlay.classList.toggle("hidden", true);
            this.disableDelete();
            this.disableAdvance();
        }
    }
    
    private cancelBtnResponse(){
        this._doubleCheck.overlay.classList.toggle('hidden', true);
    }

    public disableDelete(){
        if((this.sceneType == "Linked Knot") && !this._scene.editor.diagram.isEmpty){
            this._delete.classList.toggle('hidden', false);
        }else{
            this._delete.classList.toggle('hidden', true);
        }
    }

    public disableAdvance(){
        if(this.sceneType == "Linked Knot"){
            this._advance.disabled = !this._scene.editor.diagram.isKnot;
        }else if(this.sceneType == "Fourier Knot"){
            const knot = this._scene.fourierKnot;
            this._advance.disabled = !knot.hasCurve || knot.intersecting || knot.isRound || !this._scene.webGPUCalc.ready;
        }
    }

    public sceneSelect(){
        if(this._slider.linkedKnot.checked){
            this.sceneType = "Linked Knot";
        }else if(this._slider.fourierKnot.checked){
            this.sceneType = "Fourier Knot";
        }else if(this._slider.quintuples.checked){
            this.sceneType = "Quintuples";
        }
    }

    
    get sceneType(){
        return this._sceneType;
    }

    set sceneType(scenetype : SceneType){
        this._sceneType = scenetype;
        if(this.sceneType == "Linked Knot"){
            this._slider.linkedKnot.checked = true;
            this._scene.editor.Disable(false);
            this._scene.quintuples.player.Disable(true);
            this._advance.textContent = "Relax Knot"
        }else if(this.sceneType == "Fourier Knot"){
            this._slider.fourierKnot.disabled = false;
            this._slider.fourierKnot.checked = true;
            this._scene.editor.Disable(true);
            this._scene.quintuples.player.Disable(true);
            this._advance.textContent = "Find Circles"
        }else if(this.sceneType == "Quintuples"){
            this._slider.quintuples.disabled = false;
            this._slider.quintuples.checked = true;
            this._scene.editor.Disable(true);
            this._scene.quintuples.player.Disable(false);
        }
        this._flowPanel.classList.toggle("hidden", this.sceneType != "Fourier Knot");
        document.getElementById("circle-legends")?.classList.toggle("hidden", this.sceneType != "Quintuples");
        this._cameraButton.classList.toggle("hidden", this.sceneType == "Linked Knot");
        this._advance.setAttribute('sceneType', this._sceneType);
        this.disableAdvance();
        this.disableDelete();
        this.resetCircleOption();
        this._circleOptions.overlay.classList.toggle('hidden', true);
    }


    

}
