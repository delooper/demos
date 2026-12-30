# Source of the two WebGPU apps

These are the sources that the apps in `../pentagrams/` and `../seifert/` are built from. Both are released under the
GNU General Public License, version 3 (see `../LICENSE`). Their circle packing follows
[Regina](https://regina-normal.github.io/) closely, which is under the GPL, version 3 or later.

- `pentagrams/`: Circular pentagrams on knots, by Sean Lee and Ryan Budney, developed from <https://github.com/sean564/top>.
  Build it with `npm install && npm run build`. The result includes jQuery, which is under the MIT licence. The stored knots are in
  `../pentagrams/knot_preset/`; copy that folder next to `index.html` to run the app on its own.
- `seifert/`: Seifert surfaces. Build it with `python3 tools/build.py`, which writes `index.html`.

The site adds its header bar and a few styles to the built pages.
