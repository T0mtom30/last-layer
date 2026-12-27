# last-layer

Two phone apps for learning the Rubik's cube. Both are static sites with no build step, work offline, and store progress only in the browser on your device.

- **Cube School** (`cube-school/`): from nothing to full CFOP, in three levels. Beginner teaches layer by layer, Intermediate teaches F2L and the two-step last layer, Advanced teaches every F2L, OLL and PLL case.
- **Last Layer** (this folder): all 57 OLL and 21 PLL algorithms.

There is also a woodworking tool that shares nothing with the cube apps:

- **Chopping board designer** (`chopping-board/`): ten board patterns in maple, cherry and American walnut, with a cut list, the timber to buy, and the assembly and glue order. `designs.js` holds the board maths and `app.js` the page. Check it with `node tests/chopping-board.test.js`. Its fonts, Archivo and Zilla Slab, are under the SIL Open Font License (licences in that folder).

Shared files (cube apps): `cube.js` (cube simulator), `data.js` (OLL and PLL cases), `hold.js` (hold-to-start timer) and `fredoka.woff2` (font).
Each app has its own `index.html`, `app.js` and `sw.js` (offline support; raise the cache number when its file list changes). Cube School's lessons are in `content.js`, and `goals.js` says what counts as solved at each stage.

Check the algorithms with `node tests/test.js` and `node tests/cube-school.test.js`.

The Fredoka font is under the SIL Open Font License (`fredoka-LICENSE.txt`).
