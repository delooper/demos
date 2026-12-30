#!/usr/bin/env python3
"""Joins src/ into one self-contained page, index.html. Needs only Python 3.

The modules are concatenated in order of dependency. Each becomes a function that returns its exports, so
names clash only if two modules export the same one. The same script runs in the page and in the worker.
"""
import pathlib, re, sys

root = pathlib.Path(__file__).resolve().parent.parent
order = []


def visit(name):
    if name in order:
        return
    for other in re.findall(r'^import .*? from "\./([\w.]+)";', (root / "src" / name).read_text(), re.M):
        visit(other)
    order.append(name)


visit("worker.js")
visit("main.js")

body = []
for name in order:
    text = (root / "src" / name).read_text()
    out = ", ".join(re.findall(r"^export (?:async )?(?:function|class|const|let) (\w+)", text, re.M))
    text = re.sub(r'^import .*? from "[^"]+";\n', "", text, flags=re.M)
    text = re.sub(r"^export (?=(async |function|class|const|let))", "", text, flags=re.M)
    body.append(f"// ---- {name}\nconst {{ {out} }} = (() => {{\n{text}\nreturn {{ {out} }};\n}})();\n")

script = "\"use strict\";\n" + "\n".join(body) + """
if(typeof document === "undefined") runWorker(self);
else runPage(document.getElementById("app").textContent);
"""
if "</script" in script:
    sys.exit("The script must not contain a closing script tag.")
page = (root / "src/page.html").read_text()
page = page.replace("/*STYLE*/", (root / "src/style.css").read_text()).replace("/*SCRIPT*/", script)
(root / "index.html").write_text(page)
print("Wrote index.html,", len(page) // 1024, "KB")
