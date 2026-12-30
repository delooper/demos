// Adds signs to the circles stored with each preset, and compares the signed count with the known
// type-2 invariant (the z^2 coefficient of the Conway polynomial): gjs tools/test-sign.js
// Run tools/build-offline.js first; this reads the modules out of dist/main.js.
const GLib = imports.gi.GLib;
const read = (p) => imports.byteArray.toString(GLib.file_get_contents(p)[1]);
const src = read("dist/main.js").replace(/load\("[^"]*main"\);\s*\}\)\(\);\s*$/, "return load;})()").replace(/^\(\(\) =>/, "return (() =>");
const load = new Function(src)();
const prefix = /define\("((?:.*\/)?)main"/.exec(src)[1];
const { Tween } = load(prefix + "libs/knot/Tween");
const { FourierKnot } = load(prefix + "libs/knot/FourierKnot");
const { typeTwoInvariant, bestSide } = load(prefix + "libs/diagram/KnotType");
const vec = (p) => [p[0], p[1], p[2]];
const known = {"trefoil(3_1)" : 1, "figure_eight(4_1)" : -1, "(4_1)" : -1, "(5_1)" : 3, "(5_2)" : 2, "(6_1)" : -2, "(6_3)" : 1, "(8_21)" : 0};
let failures = 0;
for(const name of Object.keys(known)){
    const preset = JSON.parse(read("knot_preset/" + name + ".knot"));
    const coef = FourierKnot.coefficients(preset.nodeArr.map(vec), 6);
    const frames = preset.frames.map((f) => ({
        redPoints : { position : vec(f.redPoints.position) },
        blackPoints : f.blackPoints.map((b) => ({ position : vec(b.position) })),
        circles : f.circles.map((c) => ({ ...c, center : vec(c.center), normal : vec(c.normal) })),
    }));
    new Tween(frames, (t) => FourierKnot.evaluate(coef, t));
    const points = FourierKnot.sample(coef, 600);
    if(typeTwoInvariant(points) !== known[name] || typeTwoInvariant(bestSide(points)) !== known[name]){
        failures++;
        print("FAIL  " + name + ": type-2 invariant from the diagram");
    }
    const wrong = frames.filter((f) => f.circles.reduce((s, c) => s + c.sign, 0) !== known[name]).length;
    // The stored data miss a circle in a few frames, near places where two circles appear or vanish.
    const ok = wrong <= 0.002*frames.length;
    if(!ok) failures++;
    print(`${ok ? "ok   " : "FAIL "} ${name}: signed count ${known[name]} in ${frames.length - wrong} of ${frames.length} frames`);
}
print(failures + " failures");
