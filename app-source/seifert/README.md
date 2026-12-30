# Seifert surfaces

A web page that draws a knot or link, relaxes it in space, spans it with a surface and lets the surface
evolve. Open `index.html` in a browser with WebGPU. Nothing needs installing, and it works from disk.

1. **Diagram.** Click to draw, with any number of components, or load an example, a PD code, a braid word
   (`1 -2 1 -2`) or a torus link (`T(3,4)`).
2. **Embedding.** Circle packing lays the diagram out. The flow then lowers O'Hara's energy with exponent 5/2.
   Strands cannot cross: every step is checked.
3. **Surface.** A level set of the solid angle of the link, weighted by one integer per component. The
   integers choose the class in H₂ of the exterior. All ±1 gives a Seifert surface. The page compares the
   surface with the lower bound from the Alexander norm. If they agree, the surface is provably simplest in
   its class; if not, a simpler one may or may not exist.
4. **Evolution.** The surface moves downhill for area, bending, or a mix, with the link fixed. Steps that would
   make it cross itself are refused or held back locally.

**Save for printing** asks for a diameter and a thickness in millimetres and writes a closed solid as an OBJ
file. The diameter is the largest distance between two points of the print. The tube around the link and
the holes come along, in proportion to the picture; dimples do not. Parts that touch are fused into one body.
Thickness 0 saves the bare surface alone.

**Scene** puts the object in front of a white wall. The wall stays behind it and the light stays over the viewer's
shoulder as the object turns. **Light size** goes from sharp to soft shadows. Glass and soap film let part of the
light through.

## Code

`src/` holds plain JavaScript modules. `python3 tools/build.py` joins them into `index.html`.

| File | What it does |
| --- | --- |
| `link.js` | link codes, Alexander polynomials, the norm bound, examples |
| `diagram.js`, `editor.js` | the drawn diagram and its editor |
| `packing.js` | circle packing and the lift to space |
| `flow.js` | the energy flow |
| `field.js` | the solid angle, on the GPU and on the CPU |
| `surface.js` | level set, collar, topology |
| `evolve.js` | evolution, remeshing, curvature |
| `solid.js`, `simplify.js` | the solid for printing, its mesh, and the OBJ file |
| `dots.js` | evenly spaced holes and dimples |
| `render.js` | the 3D view |
| `worker.js`, `main.js` | background computation and the page |

`gjs -m tools/test.js` checks the mathematics without a browser (about two minutes).

## Origin and licence

`diagram.js`, `editor.js`, `packing.js` and `flow.js` started from the qsec-vis code. The packing and the lift
there follow Regina's `Link::svg()` and `Link::spatial()` closely, and Regina is under the GPL (version 2 or
later), so treat this app as GPL unless those parts are rewritten. The surface code was written from the
published mathematics, not from Regina's source.

- J. Binysh and G. Alexander, Maxwell's theory of solid angle and the construction of knotted fields (2018)
- C. Collins and K. Stephenson, A circle packing algorithm (2003)
- C. McMullen, The Alexander polynomial of a 3-manifold and the Thurston norm on cohomology (2002)
- K. Brakke, The Surface Evolver (1992)
