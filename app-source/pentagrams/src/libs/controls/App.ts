import MainVertexShader from "../../shaders/MainVertex.glsl"
import MainfragShader from "../../shaders/MainFrag.glsl"
import { glUtils } from "../utils/glUtils"
import { Camera } from "../models/Camera"
import { Light } from "../models/Light"
import { Scene } from "./Scene"
import { Loader } from "../controls/Overlay"


export class App {

    private canvas : HTMLCanvasElement;
    private gl : WebGLRenderingContext;
    private programs : {
        render : WebGLProgram;
    };

    private camera! : Camera;
    private scene : Scene;

    private ui : {
        left_down: boolean;
        wheel_down: boolean;
        mouse: {
            lastX: number;
            lastY: number;
        };
        shift: boolean;
        space: boolean;
    };


    private _fps : {
        fpsLimit : number;
        prev: number;
    }

    private _infoPage : {
        hidden : boolean;
        overlay : HTMLElement;
        btn : HTMLElement;
        exit : HTMLElement;
    }

    private _presetPage : {
        preset : boolean;
        presetOverlay : HTMLElement;
    }



    constructor(canvas : HTMLCanvasElement){

        this.canvas = canvas;
        this.gl = <WebGLRenderingContext>glUtils.checkWebGL(this.canvas);
        this.programs = {
            render : <WebGLProgram>glUtils.createProgram(this.gl, MainVertexShader, MainfragShader)
        };

        this.scene = new Scene();

        

        this.ui = {
            left_down: false,
            wheel_down: false,
            mouse: {
                lastX: 0,
                lastY: 0,
            },
            shift: false,
            space: false,
        };

        this._fps = {
            fpsLimit : 30,
            prev: 0,
        }

        this._infoPage = {
            hidden : true,
            overlay : <HTMLElement>document.getElementById("about overlay"),
            btn : <HTMLElement>document.getElementById("about button"),
            exit : <HTMLElement>document.getElementById("info-exit"),
        }

        this._presetPage = {
            preset : false,
            presetOverlay : <HTMLElement>document.getElementById("preset-overlay")
        }

    }

    public Initialize(){
        this.scene.webGPUCalc.Initialize()
            .catch((e) => {console.warn("Circles cannot be computed: " + (e as Error).message);});
        this.initPreLoadCallbacks();
    }
    

     
    private initGL() {
        this.gl.clearColor(0.9855,0.9867,0.9812,1);
        this.gl.enable(this.gl.DEPTH_TEST);
        this.gl.useProgram(this.programs.render);
        Light.setLight(this.gl, this.programs.render, [50, 50, 50]);
        this.gl.blendFunc(this.gl.SRC_ALPHA, this.gl.ONE_MINUS_SRC_ALPHA);
        this.gl.blendEquation(this.gl.FUNC_ADD);
    }

    private initPreLoadCallbacks(){
        document.addEventListener('click', (event) => 
        {   
            if(this._infoPage.btn.contains(event.target as Node)){
                this._infoPage.overlay.classList.toggle("hidden", false); this._infoPage.hidden = false;
                //@ts-ignore
                this._infoPage.overlay.querySelector("#info-content").scrollTop = 0;
                return;
            }else if(this._infoPage.exit.contains(event.target as Node)){
                this._infoPage.overlay.classList.toggle("hidden", true); this._infoPage.hidden = true;
            }else if (!this._infoPage.hidden && !(this._infoPage.overlay.querySelector("#info-content")?.contains(event.target as Node)) && !(this._infoPage.overlay.querySelector("#info-menu")?.contains(event.target as Node))){
                
                this._infoPage.overlay.classList.toggle("hidden", true);
                this._infoPage.hidden = true;
            } 
        });


        
        document.getElementById("camera button")?.addEventListener('click', () => {this.camera.reset = true;})

        const elements = this._presetPage.presetOverlay.querySelectorAll(".button");
        for(let i = 0; i< elements.length; i++){
            let temp = <HTMLElement>elements[i];
            temp.addEventListener('click', ()=>{
                const value = temp.getAttribute("value"); 
                if(value === "New Knot"){
                    window.addEventListener("beforeunload", (event) => {
                        event.returnValue = true;
                    });
                    this._presetPage.preset = false;
                    this.scene.knotMenu.Disable(false);
                    this.run();
                }else{
                    const myRequest = new Request(value?value:"");
                    fetch(myRequest)
                      .then((response) => response.json())
                      .then(async (data) => {
                        const loader = document.getElementById("loader2");
                        loader?.classList.toggle("hidden", false);
                        await Loader.timeout(10);
                        this.scene.setPresetData(data.frames, data.knotDivision, data.nodeArr, data.terms);
                        this._presetPage.preset = true;
                        await Loader.timeout(100);
                        loader?.classList.toggle("hidden", true);
                        await Loader.timeout(10);
                        
                        this.run();
                    }).catch(console.error);
                }
            });
        }


    }


    private initCallbacks() {

    
        this.canvas.addEventListener('mousedown', (event) => {this.mouseDown(event);});

        document.addEventListener("mouseup", (event : MouseEvent) => {this.mouseUp(event);});
        document.addEventListener("click", (event: MouseEvent)=>
        {
            this.scene.btnManager();
            this.configCamera();
        
        });


        document.addEventListener("mousemove", (event : MouseEvent) => {this.mouseMove(event);});

        document.addEventListener("keydown",  (event : KeyboardEvent) => {this.keyDown(event);});
        document.addEventListener("keyup",  (event : KeyboardEvent) => {this.keyUp(event);});

        window.addEventListener("resize",  () => {this.resizer();});

        this.canvas.addEventListener("wheel", (event : WheelEvent) =>
        {
            this.zoom(event);
            if(event.ctrlKey == true)
            {
                event.preventDefault(); 
            }
        },
        {passive : false});


    }
        
    private configCamera() {
        this.camera.update(this.gl, this.programs.render, this.canvas.width, this.canvas.height);
        this.camera.setRay();
    }
        

    private run(){

        this._presetPage.presetOverlay.classList.toggle('hidden', true);

        document.getElementById("container")?.classList.toggle('hidden', false);

        
        this.camera = new Camera();
        if(this._presetPage.preset){
            this.camera.changeBase({
                theta : 0.7,
                phi : 0.7,
                radius : 16,
                trans : [0,0,0],
            })
        }
        this.scene.onFlowStart = () => {this.camera.lookDown(); this.configCamera();};
        this.scene.onFlowMove = () => {this.camera.reset = true;};
        this.initGL();
        this.initCallbacks();
        this.resizer();
        
        requestAnimationFrame(this.animate.bind(this));
    }

   
        
    private animate(time : number) : void {
        requestAnimationFrame(this.animate.bind(this));

        if(this.camera.reset){
            this.camera.resetCam(this.gl, this.programs.render, this.canvas.width, this.canvas.height);
        }
                    
        const deltaTime = (time - this._fps.prev);         
        if (deltaTime < ((1000 / this._fps.fpsLimit)-0.1)) {
            return;
        }

        this.scene.drawScene(this.gl, this.programs.render, this.camera.view, this._presetPage.preset);
        

    }
        
    
        
    private keyDown(event : KeyboardEvent) {
        this.ui.shift = event.shiftKey;   

        if(event.key == " " ||
        event.code == "Space" ||      
        event.keyCode == 32 ){
            this.ui.space = true;
        }

        if((event.key == '=' && event.ctrlKey == true) || (event.key == '-' && event.ctrlKey == true))
        {
            event.preventDefault(); 
        }
    }
    private keyUp(event : KeyboardEvent){
        this.ui.shift = event.shiftKey;
        if(event.key == " " ||
        event.code == "Space" ){
            this.ui.space = false;
            if(this.scene.sceneType == "Quintuples"){
                this.scene.quintuples.player.play = !this.scene.quintuples.player.play;
            }
        }
    }
        
        
    private mouseDown(event : MouseEvent) {
        if(this.camera.reset){
            this.camera.reset = false;
            this.configCamera();
        }
        
        if(event.button == 0){
            this.ui.left_down = true;
        } 

        if(event.button == 1){
            this.ui.wheel_down = true;
        }
        
    }
    
    private mouseUp(event : MouseEvent) {
        if(event.button == 0){
            this.ui.left_down = false;
        }

        if(event.button == 1){
            this.ui.wheel_down = false;
        }

        this.camera.setRay();

    }

    private mouseMove(event : MouseEvent) {
        const x = event.clientX;
        const y = event.clientY;
        if (this.ui.left_down || this.ui.wheel_down) {

            const factor = 1/this.canvas.height;
            const dx = factor * (x - this.ui.mouse.lastX);
            const dy = factor * (y - this.ui.mouse.lastY);

            if (this.ui.left_down && !this.ui.shift) {
                this.camera.addAngle(dx, dy);
            }else{
                this.camera.transform(dx, dy, false);
            }
            this.camera.update(this.gl, this.programs.render, this.canvas.width, this.canvas.height);
        }

        this.ui.mouse.lastX = x;
        this.ui.mouse.lastY = y;
    }
        

    private zoom(event : WheelEvent) {
        this.camera.reset = false;
        this.camera.addRadius(event.deltaY);
        this.configCamera();
    }

    private resizer(){
        this.scene.quintuples.player.resize();
        this.resizeCanvasToDisplaySize();
        this.configCamera();
    }

    private resizeCanvasToDisplaySize() {
        const dpr = window.devicePixelRatio;
        const {width, height} = this.canvas.getBoundingClientRect();
        const displayWidth  = Math.round(width * dpr);
        const displayHeight = Math.round(height * dpr);
  
        this.canvas.width  = displayWidth;
        this.canvas.height = displayHeight;
        
    }

}