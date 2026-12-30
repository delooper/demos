// The 3D view: tubes along the link and the surface, drawn with WebGPU.

const Common = /* wgsl */`
struct Scene {
    view : mat4x4f, light : mat4x4f,
    eye : vec4f, sun : vec4f, right : vec4f, up : vec4f,
    front : vec4f, back : vec4f, ground : vec4f,
    opacity : f32, material : f32, scheme : f32, pattern : f32,
    gloss : f32, lines : f32, rangeH : f32, rangeK : f32,
    pixel : f32, shadow : f32, lamp : f32, pad : f32,       // lamp : the radius of the light divided by its distance
    window : vec4f,     // half the size of the window where it meets the wall, and the shift of the view
    wall : vec4f,       // height of the wall along the line of sight, half the side of its shadow map, 1 if there is a wall
};
@group(0) @binding(0) var<uniform> S : Scene;
`;

const Lighting = /* wgsl */`
@group(0) @binding(1) var depthMap : texture_depth_2d;
@group(0) @binding(2) var depthTest : sampler_comparison;

// Point i of n, spread evenly over a unit disc.
fn onDisc(i : f32, n : f32, turn : f32) -> vec2f { let a = 2.39996*i + turn; return sqrt((i + 0.5)/n)*vec2f(cos(a), sin(a)); }
// Differs between neighbouring pixels, to hide the pattern of the points.
fn noise(at : vec4f) -> f32 { return fract(52.9829*fract(dot(at.xy, vec2f(0.06711, 0.00584)))); }

fn lit(p : vec3f, n : vec3f, at : vec4f) -> f32 {
    if(S.shadow < 0.5){ return 1.0; }
    let q = S.light*vec4f(p + 0.012*n, 1.0);
    let uv = vec2f(0.5 + 0.5*q.x, 0.5 - 0.5*q.y);
    var sum = 0.0;
    if(S.wall.z > 0.5){
        // A light of some size: find how far away the things in between are, and blur in proportion.
        // The map is as deep as it is wide, so depths and widths compare directly.
        let c = max(abs(dot(n, S.sun.xyz)), 0.2); let slope = sqrt(1.0 - c*c)/c; let turn = 6.2832*noise(at);
        let size = vec2f(textureDimensions(depthMap)); let least = 1.5/size.x;
        var radius = max(least, S.lamp*min(q.z, 0.9)); var found = 0.0;
        for(var i = 0; i < 24; i++){
            let e = radius*onDisc(f32(i), 24.0, turn); let z = textureLoad(depthMap, vec2i(clamp(uv + e, vec2f(0.0), vec2f(0.9999))*size), 0);
            if(z < q.z - 0.002 - slope*length(e)){ sum += z; found += 1.0; }
        }
        if(found == 0.0){ return 1.0; }
        radius = max(least, S.lamp*(q.z - sum/found)); sum = 0.0;
        for(var i = 0; i < 40; i++){
            let e = radius*onDisc(f32(i), 40.0, turn);
            sum += textureSampleCompareLevel(depthMap, depthTest, uv + e, q.z - 0.002 - slope*length(e));
        }
        return sum/40.0;
    }
    for(var i = -2; i <= 2; i++){ for(var j = -2; j <= 2; j++){
        sum += textureSampleCompareLevel(depthMap, depthTest, uv + vec2f(f32(i), f32(j))*0.0011, q.z - 0.0015);
    } }
    return sum/25.0;
}

fn highlight(n : vec3f, v : vec3f, l : vec3f, gloss : f32) -> f32 {
    let power = exp2(3.0 + 7.0*gloss);
    return pow(max(dot(n, normalize(l + v)), 0.0), power)*(power + 8.0)/60.0;
}

// Light from the sun, a soft light at the side, and the sky. n faces the viewer; through is the share of light
// that shines through from behind.
fn shade(at : vec4f, base : vec3f, p : vec3f, n : vec3f, v : vec3f, gloss : f32, through : f32) -> vec3f {
    let sun = S.sun.xyz; let side = normalize(-1.2*S.right.xyz + 0.1*S.up.xyz + 0.5*v);
    let s = lit(p, n*sign(dot(n, sun)), at); let d = dot(n, sun);
    var light = vec3f(1.0, 0.97, 0.92)*1.75*s*(max(d, 0.0) + through*max(-d, 0.0));
    light += vec3f(0.80, 0.88, 1.0)*0.42*max(dot(n, side), 0.0);
    light += mix(vec3f(0.30, 0.28, 0.27), vec3f(0.52, 0.55, 0.60), 0.5 + 0.5*dot(n, S.up.xyz));
    let rim = pow(1.0 - max(dot(n, v), 0.0), 4.0);
    let shine = gloss*(s*highlight(n, v, sun, gloss) + 0.35*highlight(n, v, side, gloss) + 0.35*rim);
    return base*base*light + vec3f(shine);
}

fn develop(c : vec3f) -> vec3f { let x = c*0.62; return sqrt(clamp(x*(2.51*x + 0.03)/(x*(2.43*x + 0.59) + 0.14), vec3f(0.0), vec3f(1.0))); }
`;

const Dots = /* wgsl */`
struct Vertex { px : f32, py : f32, pz : f32, nx : f32, ny : f32, nz : f32, h : f32, k : f32 };
@group(1) @binding(0) var<storage, read> vertices : array<Vertex>;
@group(1) @binding(1) var<storage, read> corners : array<u32>;
@group(1) @binding(2) var<storage, read> order : array<u32>;
@group(1) @binding(3) var<storage, read> centers : array<vec4f>;
@group(1) @binding(4) var<storage, read> near : array<i32>;
struct Point { @builtin(position) at : vec4f, @location(0) p : vec3f, @location(1) n : vec3f, @location(2) hk : vec2f,
    @location(3) bary : vec3f, @location(4) @interpolate(flat, either) tri : u32 };
fn corner(i : u32) -> Point {
    let t = order[i/3u]; let v = vertices[corners[3u*t + i%3u]];
    var o : Point;
    o.p = vec3f(v.px, v.py, v.pz); o.n = vec3f(v.nx, v.ny, v.nz); o.hk = vec2f(v.h, v.k); o.tri = t;
    o.bary = vec3f(f32(i%3u == 0u), f32(i%3u == 1u), f32(i%3u == 2u));
    return o;
}
// The dot around p, as its centre and radius; radius 0 if there is none.
fn dotAt(t : u32, p : vec3f) -> vec4f {
    var best = vec4f(0.0); var least = 1e9;
    for(var k = 0u; k < 3u; k++){
        let i = near[3u*t + k];
        if(i >= 0){ let c = centers[i]; let d = distance(c.xyz, p); if(d < least){ least = d; best = c; } }
    }
    return best;
}
`;

// The shadow map of the wall. A point falls along the light onto the wall, which gives its place in the map. The
// map holds the sums of cover*height and cover over everything on the way, and the share of light that gets through.
const WallMap = /* wgsl */`
fn height(p : vec3f) -> f32 { return dot(p, cross(S.right.xyz, S.up.xyz)) - S.wall.x; }
fn drift() -> vec2f { let l = S.sun.xyz; return vec2f(dot(l, S.right.xyz), dot(l, S.up.xyz))/dot(l, cross(S.right.xyz, S.up.xyz)); }
fn onWall(p : vec3f) -> vec4f {
    let q = vec2f(dot(p, S.right.xyz), dot(p, S.up.xyz)) - (height(p) + S.wall.x)*drift();       // the map is centred on the shadow of the origin
    return vec4f(q/S.wall.y, 0.5, 1.0);
}
fn shadowOf(p : vec3f, cover : f32) -> vec4f { return vec4f(cover*height(p), cover, 0.0, 1.0 - cover); }
`;

const WallShader = Common + Lighting + WallMap + /* wgsl */`
@group(1) @binding(0) var fallen : texture_2d<f32>;
@group(1) @binding(1) var smooth_ : sampler;
struct Point { @builtin(position) at : vec4f, @location(0) c : vec2f };
@vertex fn vs(@builtin(vertex_index) i : u32) -> Point { let c = vec2f(f32(i & 1u)*4.0 - 1.0, f32(i >> 1u)*4.0 - 1.0); return Point(vec4f(c, 1.0, 1.0), c); }
@fragment fn fs(o : Point) -> @location(0) vec4f {
    var light = 1.0;
    let turn = 6.2832*noise(o.at);
    if(S.shadow > 0.5){
        let q = (o.c*S.window.xy - S.window.zw - S.wall.x*drift())/S.wall.y; let uv = vec2f(0.5 + 0.5*q.x, 0.5 - 0.5*q.y);
        let texel = 1.0/f32(textureDimensions(fallen).x);
        // First the mean height of what is in the way, then the light that gets past it. Coarser levels of the
        // map fill the space between the sample points.
        var radius = max(1.5*texel, S.lamp*(-2.0*S.wall.x)*0.5/S.wall.y); var sum = vec2f(0.0);
        var level = clamp(log2(radius/texel/3.0), 0.0, Levels - 1.0);
        for(var i = 0; i < 32; i++){ sum += textureSampleLevel(fallen, smooth_, uv + radius*onDisc(f32(i), 32.0, turn), level).xy; }
        if(sum.y > 1e-4){
            radius = max(1.0*texel, S.lamp*sum.x/sum.y*0.5/S.wall.y); level = clamp(log2(radius/texel/4.0), 0.0, Levels - 1.0); light = 0.0;
            for(var i = 0; i < 64; i++){ light += textureSampleLevel(fallen, smooth_, uv + radius*onDisc(f32(i), 64.0, turn), level).a; }
            light /= 64.0;
        }
    }
    return vec4f(vec3f(0.68 + 0.31*light + (noise(o.at.yxzw) - 0.5)/255.0), 1.0);
}
`;

const HalveShader = /* wgsl */`
@group(0) @binding(0) var finer : texture_2d<f32>;
@group(0) @binding(1) var smooth_ : sampler;
@vertex fn vs(@builtin(vertex_index) i : u32) -> @builtin(position) vec4f { return vec4f(f32(i & 1u)*4.0 - 1.0, f32(i >> 1u)*4.0 - 1.0, 0.5, 1.0); }
@fragment fn fs(@builtin(position) at : vec4f) -> @location(0) vec4f { return textureSampleLevel(finer, smooth_, 2.0*at.xy/vec2f(textureDimensions(finer)), 0.0); }
`;

const SurfaceShader = Common + Lighting + Dots + /* wgsl */`
@vertex fn vs(@builtin(vertex_index) i : u32) -> Point { var o = corner(i); o.at = S.view*vec4f(o.p, 1.0); return o; }

fn diverging(x : f32) -> vec3f {
    let t = clamp(x, -1.0, 1.0); let a = sqrt(abs(t));
    return mix(vec3f(0.93, 0.92, 0.88), select(vec3f(0.13, 0.42, 0.75), vec3f(0.85, 0.30, 0.16), t > 0.0), a);
}

@fragment fn fs(o : Point, @builtin(front_facing) facing : bool) -> @location(0) vec4f {
    let v = normalize(S.eye.xyz - o.p);
    var n = normalize(o.n);
    let c = dotAt(o.tri, o.p); let d = distance(c.xyz, o.p); let soft = max(length(fwidth(o.p))*0.6, 1e-5);
    let edges = fwidth(o.bary);
    var alpha = 1.0; var rim = 0.0;
    if(S.pattern > 0.5 && c.w > 0.0){
        if(S.pattern < 1.5){
            alpha = smoothstep(c.w - soft, c.w + soft, d);
            rim = 1.0 - smoothstep(c.w*1.05, c.w*1.16 + soft, d);
        }else if(d < c.w){
            let t = d/c.w; let away = (o.p - c.xyz)/max(d, 1e-6);
            n = normalize(n - 0.75*t*(1.0 - smoothstep(0.88, 1.0, t))*away);
        }
    }
    if(alpha < 0.02){ discard; }
    if(!facing){ n = -n; }
    if(dot(n, v) < 0.0){ n = normalize(n - 1.02*dot(n, v)*v); }

    var base = select(S.back.rgb, S.front.rgb, facing);
    let scheme = i32(S.scheme + 0.5);
    if(scheme == 1){ base = S.front.rgb; }
    else if(scheme == 2){ base = diverging(o.hk.x*S.rangeH); }
    else if(scheme == 3){ base = diverging(o.hk.y*S.rangeK); }
    else if(scheme == 4){ let m = normalize(o.n); base = 0.60 + 0.36*m; }
    else if(scheme == 5){ base = 0.58 + 0.38*cos(6.2832*(vec3f(0.0, 0.33, 0.67) + 0.45*o.p.y + 0.10*o.p.x)); }
    base = mix(base, base*0.72, rim*0.8);

    var color : vec3f; var cover = S.opacity;
    let grazing = 1.0 - abs(dot(n, v));
    if(S.material > 0.5){
        // Interference in a film of water whose thickness varies slowly, for red, green and blue light.
        let thick = 330.0 + 130.0*sin(2.3*o.p.y + 1.1*o.p.x) + 70.0*sin(3.1*o.p.z - 1.7*o.p.y) + 40.0*o.p.y;
        let inside = sqrt(1.0 - (1.0 - pow(abs(dot(n, v)), 2.0))/1.77);
        let phase = 12.566*1.33*thick*inside/vec3f(640.0, 540.0, 450.0);
        let film = 0.5 - 0.5*cos(phase);
        let mirror = 0.10 + 0.90*pow(grazing, 3.0);
        color = film*(0.55 + 0.9*mirror) + vec3f(0.9*lit(o.p, n, o.at)*highlight(n, v, S.sun.xyz, 0.9) + 0.5*highlight(-n, v, S.sun.xyz, 0.9));
        cover = clamp(S.opacity*(0.35 + 1.1*mirror), 0.0, 1.0);
        color = sqrt(clamp(color, vec3f(0.0), vec3f(1.0)));
    }else{
        color = develop(shade(o.at, base, o.p, n, v, S.gloss, 0.30));
        if(S.opacity < 0.995){ cover = mix(S.opacity, 1.0, 0.65*pow(grazing, 2.5)); }
    }
    if(S.lines > 0.5){
        let b = o.bary/max(edges, vec3f(1e-6)); let line = 1.0 - smoothstep(0.4, 1.3, min(b.x, min(b.y, b.z)));
        color = mix(color, vec3f(0.08, 0.09, 0.12), 0.6*line); cover = max(cover, 0.6*line);
    }
    return vec4f(color, cover*alpha);
}
`;

const SurfaceDepth = Common + Dots + WallMap + /* wgsl */`
@vertex fn vs(@builtin(vertex_index) i : u32) -> Point { var o = corner(i); o.at = S.light*vec4f(o.p, 1.0); return o; }
@fragment fn fs(o : Point) { let c = dotAt(o.tri, o.p); if(S.pattern > 0.5 && S.pattern < 1.5 && distance(c.xyz, o.p) < c.w){ discard; } }
@vertex fn vsWall(@builtin(vertex_index) i : u32) -> Point { var o = corner(i); o.at = onWall(o.p); return o; }
@fragment fn fsWall(o : Point) -> @location(0) vec4f {
    let c = dotAt(o.tri, o.p); let soft = max(length(fwidth(o.p))*0.6, 1e-5); let grazing = 1.0 - abs(dot(normalize(o.n), S.sun.xyz));
    var cover = S.opacity;
    if(S.material > 0.5){ cover = S.opacity*(0.22 + 0.7*pow(grazing, 3.0)); }
    else if(S.opacity < 0.995){ cover = mix(S.opacity, 1.0, 0.65*pow(grazing, 2.5)); }
    if(S.pattern > 0.5 && S.pattern < 1.5 && c.w > 0.0){ cover *= smoothstep(c.w - soft, c.w + soft, distance(c.xyz, o.p)); }
    return shadowOf(o.p, cover);
}
`;

const TubeShader = Common + Lighting + WallMap + /* wgsl */`
struct Point { @builtin(position) at : vec4f, @location(0) p : vec3f, @location(1) n : vec3f, @location(2) c : vec3f };
@vertex fn vs(@location(0) p : vec3f, @location(1) n : vec3f, @location(2) c : vec3f) -> Point { return Point(S.view*vec4f(p, 1.0), p, n, c); }
struct Falling { @builtin(position) at : vec4f, @location(0) p : vec3f };
@vertex fn vsWall(@location(0) p : vec3f) -> Falling { return Falling(onWall(p), p); }
@fragment fn fsWall(o : Falling) -> @location(0) vec4f { return shadowOf(o.p, 1.0); }
@vertex fn depth(@location(0) p : vec3f) -> @builtin(position) vec4f { return S.light*vec4f(p, 1.0); }
@fragment fn fs(o : Point) -> @location(0) vec4f {
    return vec4f(develop(shade(o.at, o.c, o.p, normalize(o.n), normalize(S.eye.xyz - o.p), 0.55, 0.0)), 1.0);
}
`;

const WallLevels = 6, WallFormat = "rgba16float", WallDistance = 1.1;      // the last: from the origin, in radii of the object
const Sun = [0.55, 0.85, 0.75], Lamp = [0.5, 0.6, 1];                      // towards the light: right, up, to the viewer
const ShadowSize = 2048, Samples = 4, Sides = 16;
const cross = (a, b) => [a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0]];
const dot = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v/l); };
export const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)/255);

export class View{
    constructor(canvas, device){
        this.canvas = canvas;
        this.device = device;
        this.format = navigator.gpu.getPreferredCanvasFormat();
        this.context = canvas.getContext("webgpu");
        this.context.configure({ device, format : this.format, alphaMode : "opaque" });
        this.turn = [[0.86, 0.2, -0.47], [-0.28, 0.955, -0.1], [0.43, 0.22, 0.88]];     // rows: right, up, towards the viewer
        this.orthonormalise();
        this.away = 4.6;
        this.shift = [0, 0];
        this.look = { opacity : 1, material : 0, scheme : 0, pattern : 0, gloss : 0.5, lines : false, shadow : true, front : "#e8a33d", back : "#3f7fbf", ground : "#f3f1ec",
            tube : 0.028, surface : true, link : true, wall : false, lamp : 0.06 };
        this.colors = ["#888888"];
        this.curves = [];
        this.mesh = null;
        this.tubeCount = 0;
        this.dirty = true;

        const make = (size, usage) => device.createBuffer({ size, usage : usage | GPUBufferUsage.COPY_DST });
        this.make = make;
        this.uniform = make(320, GPUBufferUsage.UNIFORM);
        this.shadowMap = device.createTexture({ size : [ShadowSize, ShadowSize], format : "depth32float", usage : GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING });
        const both = GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT;
        const plain = device.createBindGroupLayout({ entries : [{ binding : 0, visibility : both, buffer : { type : "uniform" } }] });
        const scene = device.createBindGroupLayout({ entries : [{ binding : 0, visibility : both, buffer : { type : "uniform" } },
            { binding : 1, visibility : GPUShaderStage.FRAGMENT, texture : { sampleType : "depth" } }, { binding : 2, visibility : GPUShaderStage.FRAGMENT, sampler : { type : "comparison" } }] });
        this.meshLayout = device.createBindGroupLayout({ entries : [0, 1, 2, 3, 4].map((binding) => ({ binding, visibility : both, buffer : { type : "read-only-storage" } })) });
        const buffer = { binding : 0, resource : { buffer : this.uniform } };
        this.plainGroup = device.createBindGroup({ layout : plain, entries : [buffer] });
        this.sceneGroup = device.createBindGroup({ layout : scene, entries : [buffer, { binding : 1, resource : this.shadowMap.createView() },
            { binding : 2, resource : device.createSampler({ compare : "less", magFilter : "linear", minFilter : "linear" }) }] });

        const module = (code) => device.createShaderModule({ code });
        const surface = module(SurfaceShader), surfaceDepth = module(SurfaceDepth), tube = module(TubeShader);
        const layout = (...l) => device.createPipelineLayout({ bindGroupLayouts : l });
        const tubeBuffers = [{ arrayStride : 36, attributes : [0, 1, 2].map((k) => ({ shaderLocation : k, offset : 12*k, format : "float32x3" })) }];
        const main = (depthWriteEnabled) => ({ primitive : { topology : "triangle-list" }, multisample : { count : Samples }, depthStencil : { format : "depth32float", depthWriteEnabled, depthCompare : "less-equal" } });
        const shadow = { primitive : { topology : "triangle-list" }, depthStencil : { format : "depth32float", depthWriteEnabled : true, depthCompare : "less", depthBias : 2, depthBiasSlopeScale : 2 } };
        const blend = { color : { srcFactor : "src-alpha", dstFactor : "one-minus-src-alpha" }, alpha : { srcFactor : "one", dstFactor : "one-minus-src-alpha" } };
        const pipe = (d) => device.createRenderPipeline(d);
        const solid = main(true);
        this.pipes = {
            solid : pipe({ layout : layout(scene, this.meshLayout), vertex : { module : surface, entryPoint : "vs" }, fragment : { module : surface, entryPoint : "fs", targets : [{ format : this.format }] },
                ...solid, multisample : { count : Samples, alphaToCoverageEnabled : true } }),
            clear : pipe({ layout : layout(scene, this.meshLayout), vertex : { module : surface, entryPoint : "vs" }, fragment : { module : surface, entryPoint : "fs", targets : [{ format : this.format, blend }] }, ...main(false) }),
            tube : pipe({ layout : layout(scene), vertex : { module : tube, entryPoint : "vs", buffers : tubeBuffers }, fragment : { module : tube, entryPoint : "fs", targets : [{ format : this.format }] }, ...main(true) }),
            surfaceShadow : pipe({ layout : layout(plain, this.meshLayout), vertex : { module : surfaceDepth, entryPoint : "vs" }, fragment : { module : surfaceDepth, entryPoint : "fs", targets : [] }, ...shadow }),
            tubeShadow : pipe({ layout : layout(plain), vertex : { module : tube, entryPoint : "depth", buffers : [{ arrayStride : 36, attributes : [{ shaderLocation : 0, offset : 0, format : "float32x3" }] }] }, ...shadow }),
        };
        // The wall behind the object, and its shadow map with coarser copies.
        const wall = module(WallShader.replaceAll("Levels", WallLevels.toFixed(1))), halve = module(HalveShader), smooth = device.createSampler({ magFilter : "linear", minFilter : "linear", mipmapFilter : "linear" });
        const add = { srcFactor : "one", dstFactor : "one" }, through = { srcFactor : "zero", dstFactor : "src-alpha" }, falling = [{ format : WallFormat, blend : { color : add, alpha : through } }];
        const picture = device.createBindGroupLayout({ entries : [{ binding : 0, visibility : GPUShaderStage.FRAGMENT, texture : {} }, { binding : 1, visibility : GPUShaderStage.FRAGMENT, sampler : {} }] });
        this.wallMap = device.createTexture({ size : [ShadowSize, ShadowSize], format : WallFormat, mipLevelCount : WallLevels, usage : GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING });
        this.wallViews = Array.from({ length : WallLevels }, (_, baseMipLevel) => this.wallMap.createView({ baseMipLevel, mipLevelCount : 1 }));
        const show = (resource) => device.createBindGroup({ layout : picture, entries : [{ binding : 0, resource }, { binding : 1, resource : smooth }] });
        this.wallGroup = show(this.wallMap.createView());
        this.halveGroups = this.wallViews.slice(0, -1).map(show);
        Object.assign(this.pipes, {
            wall : pipe({ layout : layout(scene, picture), vertex : { module : wall, entryPoint : "vs" }, fragment : { module : wall, entryPoint : "fs", targets : [{ format : this.format }] },
                ...main(false), depthStencil : { format : "depth32float", depthWriteEnabled : false, depthCompare : "always" } }),
            halve : pipe({ layout : layout(picture), vertex : { module : halve, entryPoint : "vs" }, fragment : { module : halve, entryPoint : "fs", targets : [{ format : WallFormat }] } }),
            surfaceWall : pipe({ layout : layout(plain, this.meshLayout), vertex : { module : surfaceDepth, entryPoint : "vsWall" }, fragment : { module : surfaceDepth, entryPoint : "fsWall", targets : falling } }),
            tubeWall : pipe({ layout : layout(plain), vertex : { module : tube, entryPoint : "vsWall", buffers : [{ arrayStride : 36, attributes : [{ shaderLocation : 0, offset : 0, format : "float32x3" }] }] }, fragment : { module : tube, entryPoint : "fsWall", targets : falling } }),
        });
        this.buffers = {};
        this.mouse();
    }

    // ---- data

    put(name, data, usage){
        const old = this.buffers[name];
        if(!old || old.size < data.byteLength){
            if(old) old.destroy();
            this.buffers[name] = this.make(Math.max(64, Math.ceil(data.byteLength*1.3/16)*16), usage);
            this.group = null;
        }
        this.device.queue.writeBuffer(this.buffers[name], 0, data);
    }

    setCurves(curves){ this.curves = curves; this.buildTubes(); }

    // A tube around each component, carried along by parallel transport and closed up with a small twist.
    buildTubes(){
        const data = [], index = [], r = this.look.tube;
        this.curves.forEach((p, c) => {
            const n = p.length, base = data.length/9, color = rgb(this.colors[c % this.colors.length]);
            const along = p.map((_, i) => unit(p[(i + 1) % n].map((v, k) => v - p[(i + n - 1) % n][k])));
            let u = unit(cross(along[0], Math.abs(along[0][0]) < 0.8 ? [1, 0, 0] : [0, 1, 0]));
            const frames = [];
            for(let i = 0; i <= n; i++){
                const t = along[i % n], s = dot(u, t);
                u = unit(u.map((v, k) => v - s*t[k]));
                frames.push(u);
            }
            const w0 = cross(along[0], frames[0]), miss = Math.atan2(dot(frames[n], w0), dot(frames[n], frames[0]));
            for(let i = 0; i < n; i++){
                const a = frames[i], b = cross(along[i], a);
                for(let j = 0; j < Sides; j++){
                    const angle = 2*Math.PI*j/Sides - miss*i/n, m = a.map((v, k) => Math.cos(angle)*v + Math.sin(angle)*b[k]);
                    data.push(...p[i].map((v, k) => v + r*m[k]), ...m, ...color);
                    const i2 = (i + 1) % n, j2 = (j + 1) % Sides, q = (x, y) => base + x*Sides + y;
                    index.push(q(i, j), q(i2, j), q(i2, j2), q(i, j), q(i2, j2), q(i, j2));
                }
            }
        });
        if(index.length){
            this.put("tube", Float32Array.from(data), GPUBufferUsage.VERTEX);
            this.put("tubeIndex", Uint32Array.from(index), GPUBufferUsage.INDEX);
        }
        this.tubeCount = index.length;
        this.dirty = true;
    }

    setMesh(mesh){
        this.mesh = mesh;
        this.dirty = true;
        if(!mesh) return;
        const n = mesh.H.length, v = new Float32Array(8*n), T = mesh.tri.length/3;
        for(let i = 0; i < n; i++){ v.set(mesh.pos.subarray(3*i, 3*i + 3), 8*i); v.set(mesh.normal.subarray(3*i, 3*i + 3), 8*i + 3); v[8*i + 6] = mesh.H[i]; v[8*i + 7] = mesh.K[i]; }
        const use = GPUBufferUsage.STORAGE;
        this.put("vertices", v, use);
        this.put("corners", mesh.tri, use);
        this.put("near", mesh.dots ? mesh.dots.near : new Int32Array(mesh.tri.length).fill(-1), use);
        this.put("centers", mesh.dots ? mesh.dots.centers : new Float32Array(4), use);
        this.middles = new Float32Array(3*T);
        for(let t = 0; t < T; t++) for(let k = 0; k < 3; k++) this.middles[3*t + k] = (mesh.pos[3*mesh.tri[3*t] + k] + mesh.pos[3*mesh.tri[3*t + 1] + k] + mesh.pos[3*mesh.tri[3*t + 2] + k])/3;
        this.keys = new Uint16Array(T);
        this.order = new Uint32Array(T);
        // Colour ranges that a few extreme vertices cannot spoil.
        const range = (a) => { const s = Float32Array.from(a, Math.abs).sort(); return 1/Math.max(s[Math.floor(0.95*s.length)], 0.05); };
        this.rangeH = range(mesh.H);
        this.rangeK = range(mesh.K);
    }

    // Triangles from back to front, by a counting sort.
    sort(){
        const T = this.order.length, [x, y, z] = this.turn[2], m = this.middles, count = new Uint32Array(65537);
        for(let t = 0; t < T; t++){ const d = Math.max(0, Math.min(65535, Math.floor((m[3*t]*x + m[3*t + 1]*y + m[3*t + 2]*z + 4)*8192))); this.keys[t] = d; count[d + 1]++; }
        for(let i = 0; i < 65536; i++) count[i + 1] += count[i];
        for(let t = 0; t < T; t++) this.order[count[this.keys[t]]++] = t;
        this.put("order", this.order, GPUBufferUsage.STORAGE);
    }

    // ---- camera

    orthonormalise(){
        const z = unit(this.turn[2]), x = unit(cross(this.turn[1], z));
        this.turn = [x, cross(z, x), z];
    }

    rotate(dx, dy){
        const [x, y, z] = this.turn, spin = (a, b, t) => { const c = Math.cos(t), s = Math.sin(t); return [a.map((v, k) => c*v + s*b[k]), b.map((v, k) => c*v - s*a[k])]; };
        const [z1, x1] = spin(z, x, -dx), [z2, y1] = spin(z1, y, dy);
        this.turn = [x1, y1, z2];
        this.orthonormalise();
        this.dirty = true;
    }

    mouse(){
        const held = new Map(), c = this.canvas;
        let pinch = 0;
        c.addEventListener("contextmenu", (e) => e.preventDefault());
        c.addEventListener("pointerdown", (e) => { c.setPointerCapture(e.pointerId); held.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; });
        for(const name of ["pointerup", "pointercancel"]) c.addEventListener(name, (e) => { held.delete(e.pointerId); pinch = 0; });
        c.addEventListener("pointermove", (e) => {
            const old = held.get(e.pointerId);
            if(!old) return;
            const dx = e.clientX - old[0], dy = e.clientY - old[1], pan = e.buttons & 6 || e.shiftKey;
            held.set(e.pointerId, [e.clientX, e.clientY]);
            if(held.size === 2){
                const [a, b] = [...held.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
                if(pinch) this.zoom(pinch/d);
                pinch = d;
            }else if(pan){ const s = 0.75*this.away/c.clientHeight; this.shift[0] += s*dx; this.shift[1] -= s*dy; this.dirty = true; }
            else this.rotate(0.008*dx, 0.008*dy);
        });
        c.addEventListener("wheel", (e) => { e.preventDefault(); this.zoom(Math.exp(Math.max(-100, Math.min(100, e.deltaY))*0.0012)); }, { passive : false });
        c.addEventListener("dblclick", () => { this.shift = [0, 0]; this.away = 4.6; this.dirty = true; });
    }

    zoom(f){ this.away = Math.max(1.2, Math.min(25, this.away*f)); this.dirty = true; }

    // How far the object reaches from the origin.
    reach(){
        let most = 0.1;
        for(const c of this.curves) for(const p of c) most = Math.max(most, Math.hypot(...p) + this.look.tube);
        if(this.mesh){ const p = this.mesh.pos; for(let i = 0; i < p.length; i += 3) most = Math.max(most, Math.hypot(p[i], p[i + 1], p[i + 2])); }
        return most;
    }

    // ---- drawing

    frame(){
        const dpr = Math.min(2, window.devicePixelRatio || 1), w = Math.round(this.canvas.clientWidth*dpr), h = Math.round(this.canvas.clientHeight*dpr);
        if(!w || !h) return;
        if(this.canvas.width !== w || this.canvas.height !== h || !this.color){
            this.canvas.width = w;
            this.canvas.height = h;
            if(this.color){ this.color.destroy(); this.depth.destroy(); }
            const target = (format) => this.device.createTexture({ size : [w, h], format, sampleCount : Samples, usage : GPUTextureUsage.RENDER_ATTACHMENT });
            this.color = target(this.format);
            this.depth = target("depth32float");
            this.dirty = true;
        }
        if(!this.dirty) return;
        this.dirty = false;
        this.draw(w/h, h);
    }

    draw(aspect, height){
        const { device, look, turn : [x, y, z] } = this, e = this.away, near = 0.05, far = e + 8, f = 1/Math.tan(0.32), fx = aspect < 1 ? f : f/aspect, fy = aspect < 1 ? f*aspect : f;
        const [sx, sy] = this.shift, a = far/(near - far), u = new Float32Array(80);
        // Columns of projection * view, where view(p) = (x.p + sx, y.p + sy, z.p - e).
        for(let k = 0; k < 3; k++) u.set([fx*x[k], fy*y[k], a*z[k], -z[k]], 4*k);
        u.set([fx*sx, fy*sy, -a*e + a*near, e], 12);
        const eye = [0, 1, 2].map((k) => z[k]*e - sx*x[k] - sy*y[k]);
        const toward = look.wall ? Lamp : Sun;
        const sun = unit([0, 1, 2].map((k) => toward[0]*x[k] + toward[1]*y[k] + toward[2]*z[k])), lx = unit(cross(y, sun)), ly = cross(sun, lx), r = 1.85;
        for(let k = 0; k < 3; k++) u.set([lx[k]/r, ly[k]/r, -sun[k]/(2*r), 0], 16 + 4*k);
        u.set([0, 0, 0.5, 1], 28);
        u.set([...eye, 0, ...sun, 0, ...x, 0, ...y, 0, ...rgb(look.front), 0, ...rgb(look.back), 0, ...rgb(look.ground), 0], 32);
        u.set([look.opacity, look.material, look.scheme, look.pattern, look.gloss, look.lines ? 1 : 0, this.rangeH || 1, this.rangeK || 1, 2/(fy*height), look.shadow ? 1 : 0, look.lamp, 0], 60);
        if(look.wall){
            // The shadow of a ball of radius R is an ellipse; the map leaves a margin around it.
            const R = this.reach(), w = -WallDistance*R, half = 1.25*R*Math.hypot(1, Lamp[0]/Lamp[2], Lamp[1]/Lamp[2]);
            u.set([(e - w)/fx, (e - w)/fy, sx, sy, w, half, 1, 0], 72);
        }
        device.queue.writeBuffer(this.uniform, 0, u);

        const surface = this.mesh && look.surface, tubes = this.tubeCount && look.link, seeThrough = look.opacity < 0.995 || look.material > 0;
        if(surface){
            this.sort();
            if(!this.group) this.group = device.createBindGroup({ layout : this.meshLayout,
                entries : ["vertices", "corners", "order", "centers", "near"].map((name, binding) => ({ binding, resource : { buffer : this.buffers[name] } })) });
        }
        const encoder = device.createCommandEncoder();
        const drawTubes = (pass) => { pass.setVertexBuffer(0, this.buffers.tube); pass.setIndexBuffer(this.buffers.tubeIndex, "uint32"); pass.drawIndexed(this.tubeCount); };
        const dark = encoder.beginRenderPass({ colorAttachments : [], depthStencilAttachment : { view : this.shadowMap.createView(), depthClearValue : 1, depthLoadOp : "clear", depthStoreOp : "store" } });
        dark.setBindGroup(0, this.plainGroup);
        if(tubes){ dark.setPipeline(this.pipes.tubeShadow); drawTubes(dark); }
        if(surface && !seeThrough){ dark.setPipeline(this.pipes.surfaceShadow); dark.setBindGroup(1, this.group); dark.draw(this.mesh.tri.length); }
        dark.end();
        if(look.wall && look.shadow){
            const onto = (view) => encoder.beginRenderPass({ colorAttachments : [{ view, clearValue : { r : 0, g : 0, b : 0, a : 1 }, loadOp : "clear", storeOp : "store" }] });
            const fall = onto(this.wallViews[0]);
            fall.setBindGroup(0, this.plainGroup);
            if(tubes){ fall.setPipeline(this.pipes.tubeWall); drawTubes(fall); }
            if(surface){ fall.setPipeline(this.pipes.surfaceWall); fall.setBindGroup(1, this.group); fall.draw(this.mesh.tri.length); }
            fall.end();
            this.halveGroups.forEach((group, i) => { const next = onto(this.wallViews[i + 1]); next.setPipeline(this.pipes.halve); next.setBindGroup(0, group); next.draw(3); next.end(); });
        }
        const g = rgb(look.ground);
        const pass = encoder.beginRenderPass({
            colorAttachments : [{ view : this.color.createView(), resolveTarget : this.context.getCurrentTexture().createView(), clearValue : { r : g[0], g : g[1], b : g[2], a : 1 }, loadOp : "clear", storeOp : "discard" }],
            depthStencilAttachment : { view : this.depth.createView(), depthClearValue : 1, depthLoadOp : "clear", depthStoreOp : "discard" } });
        pass.setBindGroup(0, this.sceneGroup);
        if(look.wall){ pass.setPipeline(this.pipes.wall); pass.setBindGroup(1, this.wallGroup); pass.draw(3); }
        if(tubes){ pass.setPipeline(this.pipes.tube); drawTubes(pass); }
        if(surface){ pass.setPipeline(seeThrough ? this.pipes.clear : this.pipes.solid); pass.setBindGroup(1, this.group); pass.draw(this.mesh.tri.length); }
        pass.end();
        device.queue.submit([encoder.finish()]);
    }
}
