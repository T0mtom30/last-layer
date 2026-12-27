// What counts as solved for each kind of case. Works on sticker ids: state[position] = home position of the sticker there.
const GOALS = (() => {
  const C = CUBE, S = C.S, IDS = S.map((_, i) => i), y = i => S[i].p[1], size = i => S[i].p.filter(Boolean).length;
  const pieceAt = p => IDS.filter(i => S[i].p.join() === p.join());
  const SPIN = ['', 'x', 'x2', "x'", 'z', "z'"].flatMap(a => ['', 'y', 'y2', "y'"].map(b => C.parse(a + ' ' + b)));
  // turn the whole cube so that the centres are back in their usual places
  const upright = st => { for (const r of SPIN) { const t = C.run(st, r); if (C.C.every(c => t[c] === c)) return t; } return null; };
  const home = (st, f) => IDS.every(i => !f(i) || st[i] === i);
  const low = i => y(i) <= 0, topEdge = i => y(i) === 1 && size(i) === 2;
  const yellowUp = (st, f) => IDS.every(i => S[i].f !== 0 || !f(i) || S[st[i]].f === 0);
  const auf = (st, f) => C.AUF.some(a => f(C.run(st, a)));
  const DONE = {
    corner: st => home(st, i => y(i) === -1), f2l: st => home(st, low),
    eo: st => home(st, low) && yellowUp(st, topEdge), oll: st => home(st, low) && yellowUp(st, () => true),
    edges: st => auf(st, t => home(t, i => low(i) || topEdge(i))),
    place: st => auf(st, t => home(t, i => low(i) || topEdge(i)) && IDS.every(i => S[t[i]].p.join() === S[i].p.join())),
    twist: st => home(st, i => y(i) === 1), pll: st => auf(st, t => home(t, () => true)),
  };
  // stickers that stay coloured; the rest are drawn grey
  const white = i => size(i) === 2 && y(i) === -1, f0 = i => S[i].f === 0;
  const SHOW = {
    all: () => true, place: () => true, pll: () => true, cen: i => size(i) === 1, edg: i => size(i) === 2, cor: i => size(i) === 3,
    wx: i => size(i) === 1 || white(i), wx3: i => size(i) === 1 || white(i) && S[i].p[2] !== 1,
    corner: i => size(i) === 1 || y(i) === -1, f2l: i => low(i) || size(i) === 1,
    eo: i => low(i) || f0(i) && size(i) < 3, oll: i => low(i) || f0(i), edges: i => low(i) || size(i) < 3 || f0(i), twist: i => size(i) === 1 || y(i) === 1,
  };
  const paint = (st, m) => st.map(id => SHOW[m](id) ? S[id].f : 6);
  const before = (mv, from = []) => upright(C.run(C.run(IDS, from), C.inv(mv)));
  // null, or the turn of the top layer that was needed first
  const solves = (st, mv, goal) => {
    for (const pre of C.AUF) { const e = upright(C.run(C.run(st, pre), mv)); if (e && DONE[goal](e)) return pre[0] || ''; }
    return null;
  };
  return { IDS, pieceAt, upright, paint, before, solves, DONE };
})();
if (typeof module !== 'undefined') module.exports = GOALS;
