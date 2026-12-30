// The solid angle of a link, as in Binysh and Alexander, "Maxwell's theory of solid angle and the
// construction of knotted fields" (2018). Component c subtends a solid angle Omega_c at a point x off the
// link, defined modulo 4 pi, that grows by 4 pi around the component. For integers a_c, put
//
//     psi = sum_c a_c Omega_c / 2   (mod 2 pi).
//
// A regular level set of psi is a surface dual to the class (a_c) in H^1 of the link exterior. When all
// a_c are 1 it is a Seifert surface.
//
// exp(i Omega_c/2) is a product over the edges ab of the component of the numbers D + iN, where
// D = 1 + k.u + u.v + v.k and N = k.(u x v), u and v are the unit vectors from x to a and b, and k is any
// fixed unit vector (van Oosterom and Strackee 1983, with one corner of each triangle at infinity).

export const Direction = [0.36, 0.48, 0.8];

// Lists the edges of the components in the class as flat [ax, ay, az, bx, by, bz, a_c, c].
export function segmentList(curves, cls){
    const out = [];
    curves.forEach((p, c) => {
        if(cls[c]) p.forEach((a, i) => { const b = p[(i + 1) % p.length]; out.push(...a, ...b, cls[c], c); });
    });
    return Float64Array.from(out);
}

export function phaseAt(segs, x, y, z){
    const [kx, ky, kz] = Direction;
    let phase = 0;
    for(let s = 0; s < segs.length; s += 8){
        let ux = segs[s] - x, uy = segs[s + 1] - y, uz = segs[s + 2] - z, vx = segs[s + 3] - x, vy = segs[s + 4] - y, vz = segs[s + 5] - z;
        const ul = 1/Math.sqrt(ux*ux + uy*uy + uz*uz), vl = 1/Math.sqrt(vx*vx + vy*vy + vz*vz);
        ux *= ul; uy *= ul; uz *= ul; vx *= vl; vy *= vl; vz *= vl;
        const d = 1 + kx*(ux + vx) + ky*(uy + vy) + kz*(uz + vz) + ux*vx + uy*vy + uz*vz;
        const n = kx*(uy*vz - uz*vy) + ky*(uz*vx - ux*vz) + kz*(ux*vy - uy*vx);
        phase += segs[s + 6]*Math.atan2(n, d);
    }
    return phase;
}

// The gradient of psi, by the law of Biot and Savart.
export function gradientAt(segs, x, y, z, out){
    let gx = 0, gy = 0, gz = 0;
    for(let s = 0; s < segs.length; s += 8){
        const ax = segs[s] - x, ay = segs[s + 1] - y, az = segs[s + 2] - z, bx = segs[s + 3] - x, by = segs[s + 4] - y, bz = segs[s + 5] - z;
        const a = Math.sqrt(ax*ax + ay*ay + az*az), b = Math.sqrt(bx*bx + by*by + bz*bz);
        const f = segs[s + 6]*(a + b)/(a*b*(a*b + ax*bx + ay*by + az*bz));
        gx += f*(ay*bz - az*by); gy += f*(az*bx - ax*bz); gz += f*(ax*by - ay*bx);
    }
    out[0] = gx/2; out[1] = gy/2; out[2] = gz/2;
}

// Nearest edge: returns [distance, segment index, position along it].
export function nearestSegment(segs, x, y, z){
    let best = Infinity, at = 0, along = 0;
    for(let s = 0; s < segs.length; s += 8){
        const dx = segs[s + 3] - segs[s], dy = segs[s + 4] - segs[s + 1], dz = segs[s + 5] - segs[s + 2];
        const px = x - segs[s], py = y - segs[s + 1], pz = z - segs[s + 2];
        const t = Math.max(0, Math.min(1, (px*dx + py*dy + pz*dz)/(dx*dx + dy*dy + dz*dz)));
        const ex = px - t*dx, ey = py - t*dy, ez = pz - t*dz, d = ex*ex + ey*ey + ez*ez;
        if(d < best){ best = d; at = s/8; along = t; }
    }
    return [Math.sqrt(best), at, along];
}

// The same on a grid, on the GPU. The result has two numbers per point: psi modulo 2 pi, and the distance to
// the nearest component with a_c non-zero, divided by `reach` of that component.
const Shader = /* wgsl */`
struct Params { origin : vec3f, h : f32, size : vec3u, count : u32, first : u32, planes : u32, pad : vec2u };
@group(0) @binding(0) var<uniform> P : Params;
@group(0) @binding(1) var<storage, read> segs : array<vec4f>;
@group(0) @binding(2) var<storage, read_write> result : array<vec2f>;
const K = vec3f(${Direction.join(", ")});
@compute @workgroup_size(8, 8, 1)
fn main(@builtin(global_invocation_id) id : vec3u){
    if(id.x >= P.size.x || id.y >= P.size.y || id.z >= P.planes){ return; }
    let x = P.origin + P.h*vec3f(id + vec3u(0u, 0u, P.first));
    var z = vec2f(1.0, 0.0);
    var nearest = 1e30;
    for(var s = 0u; s < P.count; s++){
        let a4 = segs[2u*s]; let b4 = segs[2u*s + 1u];
        let a = a4.xyz - x; let b = b4.xyz - x;
        let u = normalize(a); let v = normalize(b);
        let w = vec2f(1.0 + dot(K, u) + dot(u, v) + dot(v, K), dot(K, cross(u, v)));
        let turns = i32(a4.w);
        let f = normalize(vec2f(w.x, select(w.y, -w.y, turns < 0)));
        for(var i = 0; i < abs(turns); i++){ z = vec2f(z.x*f.x - z.y*f.y, z.x*f.y + z.y*f.x); }
        if((s & 15u) == 15u){ z = normalize(z); }
        let d = b - a;
        let e = a + clamp(-dot(a, d)/dot(d, d), 0.0, 1.0)*d;
        nearest = min(nearest, dot(e, e)*b4.w);
    }
    result[id.x + P.size.x*(id.y + P.size.y*id.z)] = vec2f(atan2(z.y, z.x), sqrt(nearest));
}`;

export class FieldGPU{
    constructor(device){ this.device = device; this.pipeline = null; }

    async sample(segs, reach, grid){
        const { device } = this, { origin, h, size } = grid, [nx, ny, nz] = size, count = segs.length/8;
        if(!this.pipeline) this.pipeline = await device.createComputePipelineAsync({ layout : "auto",
            compute : { module : device.createShaderModule({ code : Shader }), entryPoint : "main" } });
        const list = new Float32Array(8*count);
        for(let s = 0; s < count; s++){
            const r = reach[segs[8*s + 7]];
            list.set([segs[8*s], segs[8*s + 1], segs[8*s + 2], segs[8*s + 6], segs[8*s + 3], segs[8*s + 4], segs[8*s + 5], 1/(r*r)], 8*s);
        }
        const make = (size, usage) => device.createBuffer({ size, usage });
        const input = make(list.byteLength, GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST);
        device.queue.writeBuffer(input, 0, list);
        // Short dispatches, so that the driver does not take a long one for a hang.
        const planes = Math.max(1, Math.min(nz, Math.floor(4e8/(nx*ny*count)), Math.floor(1.2e8/(8*nx*ny)))), bytes = 8*nx*ny*planes;
        const output = make(bytes, GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC);
        const read = make(bytes, GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST);
        const uniform = make(48, GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST);
        const group = device.createBindGroup({ layout : this.pipeline.getBindGroupLayout(0),
            entries : [uniform, input, output].map((buffer, binding) => ({ binding, resource : { buffer } })) });
        const all = new Float32Array(2*nx*ny*nz);
        for(let first = 0; first < nz; first += planes){
            const now = Math.min(planes, nz - first), params = new ArrayBuffer(48);
            new Float32Array(params, 0, 4).set([...origin, h]);
            new Uint32Array(params, 16, 6).set([nx, ny, nz, count, first, now]);
            device.queue.writeBuffer(uniform, 0, params);
            const encoder = device.createCommandEncoder(), pass = encoder.beginComputePass();
            pass.setPipeline(this.pipeline);
            pass.setBindGroup(0, group);
            pass.dispatchWorkgroups(Math.ceil(nx/8), Math.ceil(ny/8), now);
            pass.end();
            encoder.copyBufferToBuffer(output, 0, read, 0, 8*nx*ny*now);
            device.queue.submit([encoder.finish()]);
            await read.mapAsync(GPUMapMode.READ, 0, 8*nx*ny*now);
            all.set(new Float32Array(read.getMappedRange(0, 8*nx*ny*now)), 2*nx*ny*first);
            read.unmap();
        }
        for(const b of [input, output, read, uniform]) b.destroy();
        return all;
    }
}

export function sampleCPU(segs, reach, grid){
    const { origin, h, size : [nx, ny, nz] } = grid, all = new Float32Array(2*nx*ny*nz), two = 2*Math.PI;
    let at = 0;
    for(let k = 0; k < nz; k++) for(let j = 0; j < ny; j++) for(let i = 0; i < nx; i++, at += 2){
        const x = origin[0] + h*i, y = origin[1] + h*j, z = origin[2] + h*k, p = phaseAt(segs, x, y, z);
        let near = Infinity;
        for(let s = 0; s < segs.length; s += 8){
            const dx = segs[s + 3] - segs[s], dy = segs[s + 4] - segs[s + 1], dz = segs[s + 5] - segs[s + 2];
            const px = x - segs[s], py = y - segs[s + 1], pz = z - segs[s + 2];
            const t = Math.max(0, Math.min(1, (px*dx + py*dy + pz*dz)/(dx*dx + dy*dy + dz*dz))), r = reach[segs[s + 7]];
            near = Math.min(near, ((px - t*dx)**2 + (py - t*dy)**2 + (pz - t*dz)**2)/(r*r));
        }
        all[at] = p - two*Math.round(p/two);
        all[at + 1] = Math.sqrt(near);
    }
    return all;
}
