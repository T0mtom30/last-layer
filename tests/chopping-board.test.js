// Checks every design at every size: the pattern fills the board exactly, and the cut list holds enough wood to make it.
const B = require('../chopping-board/designs.js');
let bad = 0, n = 0, maxLen = 0, thin = 99, maxPieces = 0, edge = {};
const fail = (...a) => { if (bad++ < 25) console.log('BAD', ...a); };
for (const d of B.LIST) for (const scale in B.SCALES) for (let W = 300; W <= 600; W += 25) for (let L = 200; L <= 400; L += 20) for (const H of [30, 45, 60]) {
  const r = B.build(d.id, { W, L, H, scale }), at = `${d.id} ${scale} ${W}x${L}x${H}`; n++;
  const total = r.pieces.reduce((s, p) => s + B.area(p.p), 0);
  if (Math.abs(total - W * L) > 1) fail(at, 'area', total, W * L);
  for (const w in B.WOODS) {
    const need = r.pieces.filter(p => p.wood === w).reduce((s, p) => s + B.area(p.p) * H, 0);
    // a bevelled strip's section is t x face width, the same as a square one
    const have = r.cuts.filter(c => c.wood === w).reduce((s, c) => s + c.t * c.w * c.len * c.qty, 0);
    if (have < need) fail(at, w, 'cut list too small', have / need);
    const buy = r.buy.filter(c => c.wood === w).reduce((s, c) => s + c.sawn * 150 * c.m * 1000, 0);
    if (buy < have) fail(at, w, 'timber too small', buy / have);
  }
  for (const c of r.cuts) { if (!c.sawn || !(c.t >= 3) || !Number.isInteger(c.qty) || (c.t * 10 % 1 > 1e-6 && c.t * 10 % 1 < 1 - 1e-6 && d.id !== 'cubes')) fail(at, JSON.stringify(c)); maxLen = Math.max(maxLen, c.len); thin = Math.min(thin, c.t); }
  if (r.slab && r.slab.cuts * r.slab.pitch > r.slab.len) fail(at, 'slab too short');
  if (JSON.stringify(r.steps).match(/undefined|NaN/)) fail(at, 'step text');
  if (r.steps.filter(s => s.glue).length !== r.stages) fail(at, 'stages');
  if (r.flips) edge[d.id] = Math.max(edge[d.id] || 0, 1 - (r.flips[0].x + r.flips[0].w) / r.flips[0].w);
  maxPieces = Math.max(maxPieces, r.pieces.length);
}
for (const [n, g] of [[6, 1], [7, 2], [24, 4]]) if (B.groups(n).length !== g || B.groups(n).at(-1)[1] !== n) fail('groups', n);
if (B.build('plain', { W: 9999, L: 1, H: 45 }).W !== 600) fail('limits');
console.log(n, 'boards,', bad, 'problems; longest part', maxLen, 'thinnest', thin, 'most pieces', maxPieces, 'most trimmed off outer slice', edge);
process.exitCode = bad ? 1 : 0;
