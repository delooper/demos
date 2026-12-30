import { vec3, mat4, mat3 } from "gl-matrix";
import { glUtils } from "../utils/glUtils"
import { KnotColor } from "./Coloring"


const pi = Math.PI;
function cos(t: number): number{
    return Math.cos(t);
}
function sin(t: number): number{
    return Math.sin(t);
}

const KnotDivision = 600;       // cross sections of the tube while the knot moves
const FineDivision = 2000;      // and once it is still, so that colours can follow each frame of circles
export const ThinRadius = 0.035;
//0.3 for pic

export type Coefficients = { cos : vec3[]; sin : vec3[]; height : number; factor : number };

export class FourierKnot{

    private _cosCoef : vec3[];
    private _sinCoef : vec3[];

    private _attributes : {
        aColor : Attribute;
        aPosition : Attribute;
        aNormal : Attribute;
    };

    private _opacity : number;

    private _indices : Uint16Array;

    private _buffers! : { [name: string]: WebGLBuffer};
    private _indexBuffer! : WebGLBuffer | null;

    private _state : {
        mvp : mat4;
        nm : mat3;
        n : number;
    }


    private _calculated : boolean;
    private _intersecting : boolean;
    private _room : number;             // the smallest distance between strands

    // What the tube was last built from.
    private _shape : { curve : (param : number) => vec3; height : number; stack : number };
    private _radius : number;
    private _color : KnotColor | null;  // by height if there is none


    constructor(){

        this._cosCoef = [];
        this._sinCoef = [];

        this._opacity = 1.0;

        this._attributes = {
            aColor: {
                size:4,
                offset:0,
                bufferData: new Float32Array(),
            },
            aNormal: {
                size:3,
                offset:0,
                bufferData: new Float32Array(),
            },
            aPosition: {
                size:3,
                offset:0,
                bufferData: new Float32Array(),
            },
        };

        this._indices = new Uint16Array();

        this._state = {
            mvp : mat4.create(),
            nm : mat3.create(),
            n : 0,
        }

        this._calculated = false;
        this._intersecting = true;
        this._room = 0;
        this._shape = {curve : () => [0, 0, 0], height : 0, stack : 0};
        this._radius = ThinRadius;
        this._color = null;

    }

    public deleteData(){

        this._calculated = false;
        this._intersecting = true;
        this._cosCoef = [];
        this._sinCoef = [];
    }

    // Whether there is a Fourier series, as opposed to nothing or just points to show.
    get hasCurve(){
        return this._cosCoef.length > 0;
    }

    // Fourier coefficients of a closed polygon, up to the given number of terms, scaled so that the
    // polygon is 10 units across.
    public static coefficients(arr : vec3[], terms : number) : Coefficients{


        var cosCoef : vec3[] = [];
        var sinCoef : vec3[] = [];

        var len =  arr.length;

        var curr : vec3;
        var prev : vec3;
        var L : number = 0;

        var maxDist : vec3 = [0, 0, 0];
    
        for(let i =0; i < len; i++){
            curr = arr[i];
            if(i == 0){
                prev = arr[len-1];
            }else{
                prev = arr[i-1];
            }
            L += vec3.distance(curr, prev);

            for (let j =0; j < len; j++){
                let temp =  vec3.subtract(vec3.create(), curr, arr[j]);
                if(Math.abs(temp[0]) > maxDist[0]){
                    maxDist[0] = Math.abs(temp[0]);
                }
                if(Math.abs(temp[1]) > maxDist[1]){
                    maxDist[1] = Math.abs(temp[1]);
                }
                if(Math.abs(temp[2]) > maxDist[2]){
                    maxDist[2] = Math.abs(temp[2]);
                }
            }
        }

        const factor = 10/Math.max(maxDist[0], maxDist[1], maxDist[2]);

        var a : vec3 = vec3.create();
        var b : vec3 = vec3.create();

        var upper_bound : number = 0;
        var lower_bound : number;

        var upper_sum : vec3 = vec3.create();
        var lower_sum : vec3 = vec3.create();

        for(let n = 1; n <= terms; n++){
            let cos_coef : vec3 = vec3.create();
            let sin_coef : vec3 = vec3.create();

            vec3.zero(cos_coef);
            vec3.zero(sin_coef);  

            for(let i =0; i < len; i++){
                curr = arr[i];
                if(i == 0 ){
                    prev = arr[len-1];
                }else{
                    prev = arr[i-1];
                }
                lower_bound = upper_bound;
                upper_bound += vec3.distance(curr, prev);

                vec3.normalize(a, vec3.subtract(vec3.create(), curr, prev));
                vec3.scaleAndAdd(b, prev, a, -lower_bound);

                vec3.add(upper_sum, vec3.add(vec3.create(), vec3.scale(vec3.create(), b, 2*pi*n*sin(2*pi*n*upper_bound/L)), vec3.scale(vec3.create(), a, 2*pi*n*upper_bound*sin(2*pi*n*upper_bound/L))), vec3.scale(vec3.create(), a, L*cos(2*pi*n*upper_bound/L)));
                vec3.add(lower_sum, vec3.add(vec3.create(), vec3.scale(vec3.create(), b, 2*pi*n*sin(2*pi*n*lower_bound/L)), vec3.scale(vec3.create(), a, 2*pi*n*lower_bound*sin(2*pi*n*lower_bound/L))), vec3.scale(vec3.create(), a, L*cos(2*pi*n*lower_bound/L)));
                
                vec3.scaleAndAdd(cos_coef, cos_coef, vec3.subtract(vec3.create(), upper_sum, lower_sum), 1/(2*pi*pi*n*n));

                vec3.add(upper_sum, vec3.add(vec3.create(), vec3.scale(vec3.create(), b, -2*pi*n*cos(2*pi*n*upper_bound/L)), vec3.scale(vec3.create(), a, -2*pi*n*upper_bound*cos(2*pi*n*upper_bound/L))), vec3.scale(vec3.create(), a, L*sin(2*pi*n*upper_bound/L)));
                vec3.add(lower_sum, vec3.add(vec3.create(), vec3.scale(vec3.create(), b, -2*pi*n*cos(2*pi*n*lower_bound/L)), vec3.scale(vec3.create(), a, -2*pi*n*lower_bound*cos(2*pi*n*lower_bound/L))), vec3.scale(vec3.create(), a, L*sin(2*pi*n*lower_bound/L)));

                vec3.scaleAndAdd(sin_coef, sin_coef, vec3.subtract(vec3.create(), upper_sum, lower_sum), 1/(2*pi*pi*n*n));
            }
            vec3.scale(cos_coef, cos_coef, factor);
            vec3.scale(sin_coef, sin_coef, factor);
            cosCoef.push(cos_coef);
            sinCoef.push(sin_coef);
        }

        return {cos : cosCoef, sin : sinCoef, height : maxDist[2]*factor, factor};
    }

    public static evaluate(coef : Coefficients, param : number) : vec3{
        const t = param * 2 * pi;
        const p : vec3 = [0, 0, 0];
        for(let n = 0; n < coef.cos.length; n++){
            const c = cos((n+1)*t);
            const s = sin((n+1)*t);
            for(let k = 0; k < 3; k++){
                p[k] += coef.cos[n][k]*c + coef.sin[n][k]*s;
            }
        }
        return p;
    }

    public static sample(coef : Coefficients, count : number) : vec3[]{
        const points : vec3[] = [];
        for(let i = 0; i < count; i++){
            points.push(FourierKnot.evaluate(coef, i/count));
        }
        return points;
    }

    // Smallest distance between points of the curve that are at least 1/50 of a turn apart.
    public static clearance(points : vec3[]) : number{
        const gap = Math.round(points.length/50);
        let least = Infinity;
        for(let i = 0; i < points.length; i++){
            for(let j = i + gap; j < points.length && j <= i + points.length - gap; j++){
                least = Math.min(least, vec3.dist(points[i], points[j]));
            }
        }
        return least;
    }

    public calcFourierFromLinked(arr : vec3[], terms : number = 6){

        const coef = FourierKnot.coefficients(arr, terms);
        this._cosCoef = coef.cos;
        this._sinCoef = coef.sin;


        this._shape = {curve : (param) => this.knot(param), height : coef.height, stack : FineDivision};
        this._radius = ThinRadius;
        this._color = null;
        this.buildTube();

        this._intersecting = true;
       
        
        this.checkIntersection();

    }

    // Shows a closed curve given by points instead of a Fourier series. It is centred and scaled the
    // same way as the series fitted to those points.
    public showPoints(points : vec3[], color : KnotColor | null = null){
        const n = points.length;
        const low : vec3 = [Infinity, Infinity, Infinity], high : vec3 = [-Infinity, -Infinity, -Infinity];
        const center = vec3.create();
        for(const p of points){
            vec3.min(low, low, p);
            vec3.max(high, high, p);
            vec3.scaleAndAdd(center, center, p, 1/n);
        }
        const size = vec3.subtract(vec3.create(), high, low);
        const factor = 10/Math.max(size[0], size[1], size[2]);
        const scaled = points.map((p) => vec3.scale(vec3.create(), vec3.subtract(vec3.create(), p, center), factor));

        const curve = (param : number) => {
            const s = ((param % 1) + 1) % 1*n, i = Math.floor(s), t = s - i;
            const [a, b, c, d] = [i - 1, i, i + 1, i + 2].map((k) => scaled[(k + n) % n]);
            // Catmull-Rom spline.
            return [0, 1, 2].map((k) => b[k] + t/2*(c[k] - a[k]
                + t*(2*a[k] - 5*b[k] + 4*c[k] - d[k] + t*(3*(b[k] - c[k]) + d[k] - a[k])))) as vec3;
        };
        this._shape = {curve, height : size[2]*factor, stack : KnotDivision};
        this._color = color;
        this.buildTube();
    }

    // Shows the same curve with other colours or another thickness.
    public restyle(color : KnotColor | null, radius : number = ThinRadius){
        this._color = color;
        this._radius = radius;
        this.buildTube();
    }

    get radius(){
        return this._radius;
    }

    // A thicker tube that still leaves gaps between the strands.
    get thickRadius(){
        return Math.max(ThinRadius, Math.min(0.11, 0.35*this._room));
    }

    // The distance from the origin to the furthest point.
    get extent(){
        const {curve, stack} = this._shape;
        let most = 0;
        for(let i = 0; i < stack; i += 10){
            most = Math.max(most, vec3.length(curve(i/stack)));
        }
        return most;
    }

    private buildTube(){
        const {curve, height, stack} = this._shape;

        this._calculated = false;

        // var color : vec3 = [50, 105, 205];
        // vec3.scale(color, color, 1/255);

        var maxHeight = height*1.1;
        if(maxHeight < 0.01){
            maxHeight = 1;
        }

        
        const sector = this._radius > 2*ThinRadius ? 20 : 12;
        

        var vertices = [];
        var normals = [];
        var colors = [];
        var indices = [];

        var temp = vec3.create();
        var normVec = vec3.create();

        var prevCurvature : vec3 = [0,0,1];
        var t:vec3;
        var n1:vec3;
        var n2:vec3;
        var next : vec3 = curve(0);
        for (let i = 0; i <= stack; i++) {

            const center = next;
            next = curve((i+1)/stack);
            t = vec3.subtract(vec3.create(), center, next);
            vec3.normalize(t, t);
            

            n1 = vec3.subtract(vec3.create(), prevCurvature, vec3.scale(vec3.create(), t, vec3.dot(prevCurvature,t)));
            

            if(vec3.length(n1) < 0.000001){
                
                n1 = vec3.subtract(vec3.create(), [0,1,0], vec3.scale(vec3.create(), t, vec3.dot([0,1,0],t)));
                if(vec3.length(n1) < 0.00001){
                    n1 = [1,0,0];
                    n1 = vec3.subtract(vec3.create(), n1, vec3.scale(vec3.create(), t, vec3.dot(n1,t)));
                }
            }
            vec3.normalize(n1, n1);

            n2 = vec3.cross(vec3.create(), n1, t);
            vec3.normalize(n2, n2);

            prevCurvature = n1;
            const color = this._color ? this._color(i/stack) : null;
      
            for (let j = 0; j <= sector; j++) {

                const u = j / sector;
                const sector_angle = u * 2 * Math.PI;

                vec3.add(temp, vec3.scale(vec3.create(), n1, cos(sector_angle)), vec3.scale(vec3.create(), n2, sin(sector_angle)));
                vec3.copy(normVec, temp);
                vec3.scale(temp, temp, this._radius)

                vec3.add(temp, temp, center)

                vertices.push(temp[0], temp[1], temp[2]);

                
                normals.push(normVec[0], normVec[1], normVec[2])

                if(color){
                    colors.push(color[0], color[1], color[2], this._opacity);
                }else{
                    colors.push(
                        0,
                        0.75 + temp[2]/maxHeight/2,
                        0.75 - temp[2]/maxHeight/2,
                        this._opacity
                    );
                }

            }

            
        }
          
        const vertsPerStack = sector + 1;

        var k1;
        var k2;

        for (let i = 0; i < stack; ++i) {
            k1 = i * vertsPerStack;
            k2 = k1 + vertsPerStack;
            
            for (let j = 0; j < sector; ++j, ++k1, ++k2) {

                indices.push(k1, k1 + 1, k2);
                indices.push(k2, k1 + 1, k2 + 1);

            }
        }


        this._attributes.aColor.bufferData = new Float32Array(colors);
        this._attributes.aNormal.bufferData = new Float32Array(normals);
        this._attributes.aPosition.bufferData = new Float32Array(vertices);
    
        this._indices = new Uint16Array(indices);

        mat4.identity(this._state.mvp);
        mat3.normalFromMat4(this._state.nm, this._state.mvp);
        this._state.n = this._indices.length;

    }


    // The current knot as a function that later changes do not affect.
    get curve() : (param : number) => vec3{
        const coef = {cos : this._cosCoef, sin : this._sinCoef, height : 0, factor : 1};
        return (param) => FourierKnot.evaluate(coef, param);
    }

    private knot(param : number) : vec3{
        return FourierKnot.evaluate({cos : this._cosCoef, sin : this._sinCoef, height : 0, factor : 1}, param);
    }


    public draw(gl: WebGLRenderingContext, program :  WebGLProgram) {

        if(!this.calculated){
            if(this._buffers){
                Object.keys(this._buffers).forEach((name) => {gl.deleteBuffer(this._buffers[name]);});
                gl.deleteBuffer(this._indexBuffer);
            }
            [this._buffers, this._indexBuffer] = glUtils.initBuffers(gl, program, this._attributes, this._indices);
            this._calculated = true;
        }
        
        var matWorldUniformLocation = gl.getUniformLocation(program, 'mWorld');
        var uNormalMatrix = gl.getUniformLocation(program, 'uNormalMatrix'); 

        glUtils.bindBuffers(gl, program, this._attributes, this._buffers, this._indexBuffer);
        
        gl.uniformMatrix4fv(matWorldUniformLocation, false, this._state.mvp);
        gl.uniformMatrix3fv(uNormalMatrix, false, this._state.nm);

        gl.drawElements(gl.TRIANGLES, this._state.n, gl.UNSIGNED_SHORT, 0);
    };


    public exportKIArr(): vec3[][]{

        var dcosCoef : vec3[] = [];
        var dsinCoef : vec3[] = [];

        var d2cosCoef : vec3[] = [];
        var d2sinCoef : vec3[] = [];

        for(let i = 0; i<this._cosCoef.length; i++){
            dcosCoef.push(vec3.scale(vec3.create(), this._sinCoef[i], (i+1)))
            dsinCoef.push(vec3.scale(vec3.create(), this._cosCoef[i], -(i+1)))

            d2cosCoef.push(vec3.scale(vec3.create(), this._cosCoef[i], -(i+1)*(i+1)))
            d2sinCoef.push(vec3.scale(vec3.create(), this._sinCoef[i], -(i+1)*(i+1)))
        }

        return [this._cosCoef, this._sinCoef, dcosCoef, dsinCoef, d2cosCoef, d2sinCoef];
    }

    private checkIntersection(){

        const points = FourierKnot.sample({cos : this._cosCoef, sin : this._sinCoef, height : 0, factor : 1}, KnotDivision*2);
        this._room = FourierKnot.clearance(points);
        this._intersecting = this._room < 0.05;

    }

    // Whether the curve is close to a round circle. Then every five of its points lie on a common
    // circle, so there are no separate circles to find.
    get isRound(){
        const size = (n : number) => Math.hypot(vec3.length(this._cosCoef[n]), vec3.length(this._sinCoef[n]));
        const rest = this._cosCoef.slice(1).reduce((sum, _, n) => sum + size(n + 1), 0);
        const c = this._cosCoef[0], s = this._sinCoef[0];
        return Math.max(rest, Math.abs(vec3.length(c) - vec3.length(s)), Math.sqrt(Math.abs(vec3.dot(c, s)))) < 0.02*size(0);
    }

    get intersecting(){
        return this._intersecting;
    }

    get calculated(){
        return this._calculated;
    }
    
}