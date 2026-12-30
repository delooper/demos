// Builds dist/ without node, for machines that only have GNOME's gjs: gjs tools/build-offline.js
// It type-checks with the repository's own TypeScript and writes an unminified dist/main.js,
// dist/styles.css and dist/index.html, then copies the page to index.html. The webpack build
// (npm run build) does the same job where node is available.
// With --check it only type-checks. With --out=DIR it writes there and leaves the repository alone.

const { GLib, Gio } = imports.gi;
const System = imports.system;
const ByteArray = imports.byteArray;

const root = GLib.get_current_dir();
const outArg = ARGV.find((a) => a.startsWith("--out="));
const out = outArg ? outArg.slice(6) : root + "/dist";

const bytes = (path) => GLib.file_get_contents(path)[1];
const read = (path) => ByteArray.toString(bytes(path));
const write = (path, text) => GLib.file_set_contents(path, text);
const isFile = (path) => GLib.file_test(path, GLib.FileTest.IS_REGULAR);
const isDir = (path) => GLib.file_test(path, GLib.FileTest.IS_DIR);
const list = (dir) => {
    const names = [], e = Gio.File.new_for_path(dir).enumerate_children("standard::name", 0, null);
    for(let i = e.next_file(null); i; i = e.next_file(null)) names.push(i.get_name());
    return names.sort();
};

const ts = new Function(read(root + "/node_modules/typescript/lib/typescript.js") + "\nreturn ts;")();

const config = ts.parseConfigFileTextToJson("tsconfig.json", read(root + "/tsconfig.json")).config;
const options = ts.convertCompilerOptionsFromJson(config.compilerOptions, root).options;
Object.assign(options, { module : ts.ModuleKind.AMD, outFile : "/bundle.js", sourceMap : false, allowJs : false });

let bundle = "";
const host = {
    getSourceFile : (f, target) => isFile(f) ? ts.createSourceFile(f, read(f), target) : undefined,
    getDefaultLibFileName : () => "lib.d.ts",
    getDefaultLibLocation : () => root + "/node_modules/typescript/lib",
    writeFile : (_, text) => { bundle = text; },
    getCurrentDirectory : () => root,
    getCanonicalFileName : (f) => f,
    useCaseSensitiveFileNames : () => true,
    getNewLine : () => "\n",
    fileExists : isFile,
    readFile : (f) => isFile(f) ? read(f) : undefined,
    directoryExists : isDir,
    getDirectories : (d) => isDir(d) ? list(d).filter((n) => isDir(d + "/" + n)) : [],
};

const types = list(root + "/src/types").filter((n) => n.endsWith(".d.ts")).map((n) => root + "/src/types/" + n);
const program = ts.createProgram([root + "/src/main.ts"].concat(types), options, host);
const problems = ts.getPreEmitDiagnostics(program);
if(problems.length > 0){
    printerr(ts.formatDiagnostics(problems, host));
    System.exit(1);
}
if(ARGV.includes("--check")){
    print("No type errors.");
    System.exit(0);
}
program.emit();

const shaders = list(root + "/src/shaders").filter((n) => /\.(glsl|wgsl)$/.test(n))
    .map((n) => `define(${JSON.stringify("shaders/" + n)}, [], () => ${JSON.stringify(read(root + "/src/shaders/" + n))});`);
const entry = /define\("((?:.*\/)?main)"/.exec(bundle)[1];

GLib.mkdir_with_parents(out, 0o755);
write(out + "/main.js", `(() => {
const modules = {};
const define = (name, deps, factory) => { modules[name] = { deps, factory }; };
const load = (name) => {
    const m = modules[name];
    if(!m) throw new Error("Missing module " + name);
    if(!m.exports){
        m.exports = {};
        const base = name.split("/").slice(0, -1);
        const value = m.factory(...m.deps.map((d) => {
            if(d === "require") return load;
            if(d === "exports") return m.exports;
            if(!d.startsWith(".")) return load(d);
            const path = base.slice();
            for(const part of d.split("/")) part === ".." ? path.pop() : part !== "." && path.push(part);
            return load(path.join("/"));
        }));
        if(value !== undefined) m.exports = value;
    }
    return m.exports;
};
define("gl-matrix", ["exports"], (exports) => { const module = { exports }; const define = undefined;
${read(root + "/node_modules/gl-matrix/gl-matrix-min.js")}
});
${shaders.join("\n")}
${bundle}
load(${JSON.stringify(entry)});
})();
`);

write(out + "/styles.css", read(root + "/src/css/styles.css"));

// webpack names images by hash, so find each one by its content.
const digest = (path) => GLib.compute_checksum_for_bytes(GLib.ChecksumType.SHA256, new GLib.Bytes(bytes(path)));
const hashed = {};
for(const n of list(root + "/dist").filter((n) => /\.(png|ico)$/.test(n))) hashed[digest(root + "/dist/" + n)] = n;
const page = read(root + "/src/index.html")
    .replace(/<!--[^]*?-->/g, "")
    .replace(/(src|href)="(img\/[^"]+)"/g, (_, attribute, path) => {
        const name = hashed[digest(root + "/src/" + path)];
        if(!name) throw new Error("No copy of " + path + " in dist/");
        return `${attribute}="./dist/${name}"`;
    })
    .replace("</head>", '<script defer src="./dist/main.js"></script><link href="./dist/styles.css" rel="stylesheet">\n</head>');
write(out + "/index.html", page);
if(!outArg) write(root + "/index.html", page);
print("Built " + out);
