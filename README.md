# last-layer

A phone app for learning all 57 OLL and 21 PLL Rubik's cube algorithms: short lessons, spaced review, and a case library.

It is a static site with no build step. Progress is stored in the browser on your device.

- `cube.js`: cube simulator
- `data.js`: cases and algorithms
- `app.js`, `index.html`: the app
- `sw.js`: offline support. Raise the cache number when the file list changes.

Check every algorithm with `node tests/test.js`.

The Fredoka font is under the SIL Open Font License (`fredoka-LICENSE.txt`).
