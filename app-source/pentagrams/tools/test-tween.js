// Checks in-between animation positions on the presets: gjs tools/test-tween.js
// It drops every second stored frame, rebuilds it from its neighbours and compares. Real playback
// interpolates over half that gap, so it should do better. Run tools/build-offline.js first.
const GLib = imports.gi.GLib;
const read = (p) => imports.byteArray.toString(GLib.file_get_contents(p)[1]);
const src = read("dist/main.js").replace(/load\("[^"]*main"\);\s*\}\)\(\);\s*$/, "return load;})()").replace(/^\(\(\) =>/, "return (() =>");
const load = new Function(src)();
const prefix = /define\("((?:.*\/)?)main"/.exec(src)[1];
const { Tween } = load(prefix + "libs/knot/Tween");
const { FourierKnot } = load(prefix + "libs/knot/FourierKnot");
const vec = (p) => [p[0], p[1], p[2]];
const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
for(const name of ["trefoil(3_1)", "figure_eight(4_1)", "(4_1)", "(5_1)", "(5_2)", "(6_1)", "(6_3)", "(8_21)"]){
    const preset = JSON.parse(read("knot_preset/" + name + ".knot"));
    const coef = FourierKnot.coefficients(preset.nodeArr.map(vec), 6);
    const curve = (t) => FourierKnot.evaluate(coef, t);
    const frames = preset.frames.map((f) => ({
        redPoints : { position : vec(f.redPoints.position) },
        blackPoints : f.blackPoints.map((b) => ({ position : vec(b.position) })),
        circles : f.circles.map((c) => ({ ...c, center : vec(c.center), normal : vec(c.normal) })),
    }));
    const tween = new Tween(frames.filter((_, i) => i % 2 === 0), curve);
    const red = Math.max(...frames.map((f, i) => dist(f.redPoints.position, curve(i/frames.length))));
    const errors = [];
    let pairs = 0, unmatched = 0, slowest = 0;
    for(let k = 1; k < frames.length; k += 10){
        const start = GLib.get_monotonic_time();
        const made = tween.at(k/2);
        slowest = Math.max(slowest, GLib.get_monotonic_time() - start);
        pairs += tween._last.pairs.length;
        unmatched += Math.max(tween._last.before.length, tween._last.after.length);
        if(tween._last.before.length + tween._last.after.length === 0)
            for(const b of frames[k].blackPoints) errors.push(Math.min(...made.blackPoints.map((m) => dist(m.position, b.position))));
    }
    errors.sort((a, b) => a - b);
    const at = (q) => errors[Math.min(errors.length - 1, Math.floor(q*errors.length))].toFixed(5);
    print(`${name}: red ${red.toExponential(1)}, black median ${at(0.5)} 99% ${at(0.99)} max ${at(1)}, ${pairs} matched ${unmatched} unmatched, slowest ${(slowest/1000).toFixed(1)} ms`);
}
