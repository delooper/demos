// A lamp a little over the viewer's shoulder. It moves with the camera and casts shadows, also
// on a white wall that stays behind the knot.

import { mat3, mat4, vec3 } from "gl-matrix";
import ShadowVertexShader from "../../shaders/ShadowVertex.glsl"
import ShadowFragShader from "../../shaders/ShadowFrag.glsl"
import { glUtils } from "../utils/glUtils"
import { FieldOfView } from "./Camera"

const Direction : vec3 = [0.5, 0.6, 1];     // towards the lamp: right, up and back, as the viewer sees it
const MapSize = 4096;
const WallDistance = 1.1;                   // from the origin, in units of the size of the knot

// Ambient, diffuse and specular light.
const OnKnot : vec3 = [0.42, 0.68, 0.5];
const OnCircles : vec3 = [0.95, 0.45, 0.25];    // bright even in the shade, unlike a shadow
const OnWall : vec3 = [0.72, 0.36, 0];

export class Lamp{

    public size : number;       // radius divided by distance; a small lamp casts sharp shadows

    private _program : WebGLProgram | null;
    private _target : WebGLFramebuffer | null;
    private _map : WebGLTexture | null;
    private _size : number;
    private _wall : { [name : string] : WebGLBuffer };

    constructor(){
        this.size = 0;
        this._program = null;
        this._target = null;
        this._map = null;
        this._size = MapSize;
        this._wall = {};
    }

    private prepare(gl : WebGLRenderingContext) : WebGLProgram{
        if(this._program){
            return this._program;
        }
        this._size = Math.min(MapSize, gl.getParameter(gl.MAX_TEXTURE_SIZE), gl.getParameter(gl.MAX_RENDERBUFFER_SIZE));
        this._map = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, this._map);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, this._size, this._size, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        for(const name of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]){
            gl.texParameteri(gl.TEXTURE_2D, name, gl.NEAREST);
        }
        for(const name of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]){
            gl.texParameteri(gl.TEXTURE_2D, name, gl.CLAMP_TO_EDGE);
        }
        const depth = gl.createRenderbuffer();
        gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
        gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, this._size, this._size);
        this._target = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, this._target);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this._map, 0);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        return this._program = <WebGLProgram>glUtils.createProgram(gl, ShadowVertexShader, ShadowFragShader);
    }

    // Draws the wall with its shadows, and lights the main program with the lamp. `size` is how far the
    // knot reaches from the origin. Everything that casts a shadow is drawn by `casters`.
    public light(gl : WebGLRenderingContext, program : WebGLProgram, view : mat4, size : number,
            casters : (program : WebGLProgram) => void){
        const toWorld = mat4.invert(mat4.create(), view) as mat4;
        const eye = vec3.transformMat4(vec3.create(), [0, 0, 0], toWorld);
        const lamp = vec3.transformMat4(vec3.create(), Direction, toWorld);
        const direction = vec3.normalize(vec3.create(), vec3.subtract(vec3.create(), lamp, eye));
        const up = vec3.subtract(vec3.create(), vec3.transformMat4(vec3.create(), [0, 1, 0], toWorld), eye);
        // Coordinates as seen from the lamp, with the third one increasing towards it.
        const from = mat4.lookAt(mat4.create(), [0, 0, 0], vec3.negate(vec3.create(), direction), up) as mat4;

        gl.useProgram(program);
        const at = (name : string) => gl.getUniformLocation(program, name);
        gl.uniform1i(at("uLamp"), 1);
        gl.uniform3fv(at("uLampDirection"), direction);
        gl.uniform3fv(at("uEye"), eye);
        gl.uniform1f(at("uLampSize"), this.size);

        // The shadows of large circles fall far from the knot, so the wall has a map of its own, which
        // covers all of the wall that is in the window.
        const wall = vec3.transformMat4(vec3.create(), [0, 0, 0], view)[2] - WallDistance*size;
        const high = Math.abs(wall)*Math.tan(FieldOfView/2), wide = high*gl.canvas.width/gl.canvas.height;
        const corners = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, y]) => {
            const p = vec3.transformMat4(vec3.create(), [x*wide, y*high, wall], toWorld);
            return vec3.transformMat4(p, p, from);
        });
        const [low, top] = [Math.min, Math.max].map((most) => [0, 1, 2].map((k) => most(...corners.map((c) => c[k]))));
        const half = 1.05*Math.max(top[0] - low[0], top[1] - low[1])/2;
        gl.uniform3fv(at("uLampLight"), OnWall);
        this.drawMap(gl, program, from, [(low[0] + top[0])/2, (low[1] + top[1])/2], half, 4*size, 1 - low[2], size, casters);
        this.drawWall(gl, program, toWorld, wall);

        // A sharper map for the shadows that the knot and the circles cast on each other.
        const reach = 1.6*size;
        gl.uniform3fv(at("uLampLight"), OnKnot);
        this.drawMap(gl, program, from, [0, 0], reach, 2*reach, 2*reach, size, casters);
    }

    // Draws the shadow map of a square around `center`, as seen from the lamp, and gives it to the main
    // program. It reaches from `front` before the origin to `back` behind it.
    private drawMap(gl : WebGLRenderingContext, program : WebGLProgram, from : mat4, center : [number, number],
            half : number, front : number, back : number, size : number, casters : (program : WebGLProgram) => void){
        const shadow = this.prepare(gl);
        const box = mat4.ortho(mat4.create(), center[0] - half, center[0] + half, center[1] - half, center[1] + half, -front, back);
        const shadowView = mat4.multiply(mat4.create(), box, from);

        gl.useProgram(shadow);
        gl.bindTexture(gl.TEXTURE_2D, null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, this._target);
        gl.viewport(0, 0, this._size, this._size);
        const clear = gl.getParameter(gl.COLOR_CLEAR_VALUE);
        gl.clearColor(1, 1, 1, 1);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.uniformMatrix4fv(gl.getUniformLocation(shadow, "uShadowView"), false, shadowView);
        // Arrays that only the main program uses would refer to deleted buffers.
        for(let i = 0; i < gl.getParameter(gl.MAX_VERTEX_ATTRIBS); i++){
            gl.disableVertexAttribArray(i);
        }
        casters(shadow);

        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
        gl.clearColor(clear[0], clear[1], clear[2], clear[3]);
        gl.useProgram(program);
        const at = (name : string) => gl.getUniformLocation(program, name);
        const texel = 2*half/this._size, deep = front + back;
        gl.uniformMatrix4fv(at("uShadowView"), false, shadowView);
        gl.uniform1f(at("uShadowTexel"), 1/this._size);
        gl.uniform1f(at("uShadowOffset"), 1.5*texel);
        gl.uniform1f(at("uShadowBias"), 4*texel/deep);
        gl.uniform1f(at("uShadowDeep"), deep/(2*half));
        gl.uniform1f(at("uShadowFront"), (front - size)/deep);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, this._map);
        gl.uniform1i(at("uShadowMap"), 0);
    }

    // Fills the window with a wall that faces the viewer, at height z in the viewer's coordinates. It
    // never hides anything, so a circle that is larger than the knot can pass through it.
    private drawWall(gl : WebGLRenderingContext, program : WebGLProgram, toWorld : mat4, z : number){
        const corners = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
        const list = (f : (c : number[]) => number[]) => new Float32Array(corners.map(f).reduce((a, b) => a.concat(b), []));
        const attributes : { [name : string] : Attribute } = {
            aPosition : {size : 3, offset : 0, bufferData : list((c) => [c[0], c[1], 0])},
            aNormal : {size : 3, offset : 0, bufferData : list(() => [0, 0, 1])},
            aColor : {size : 4, offset : 0, bufferData : list(() => [1, 1, 1, 1])},
        };
        if(!this._wall.aPosition){
            this._wall = glUtils.initBuffers(gl, program, attributes)[0];
        }
        glUtils.bindBuffers(gl, program, attributes, this._wall);
        const wide = 10*Math.abs(z);
        const world = mat4.translate(mat4.create(), toWorld, [0, 0, z]);
        gl.uniformMatrix3fv(gl.getUniformLocation(program, "uNormalMatrix"), false, mat3.fromMat4(mat3.create(), toWorld));
        gl.uniformMatrix4fv(gl.getUniformLocation(program, "mWorld"), false, mat4.scale(world, world, [wide, wide, 1]));
        gl.depthMask(false);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        gl.depthMask(true);
    }

    // Lights whatever is drawn next so that it does not look like a shadow.
    public brighten(gl : WebGLRenderingContext, program : WebGLProgram){
        gl.uniform3fv(gl.getUniformLocation(program, "uLampLight"), OnCircles);
    }

    // Goes back to the ordinary light.
    public off(gl : WebGLRenderingContext, program : WebGLProgram){
        gl.uniform1i(gl.getUniformLocation(program, "uLamp"), 0);
    }
}
