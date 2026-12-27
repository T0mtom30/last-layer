// Cube simulator. Sticker = position (x right, y up, z front) + outward normal.
const CUBE = (() => {
  const S = [], idx = {};
  const N = [[0,1,0],[1,0,0],[0,0,1],[0,-1,0],[-1,0,0],[0,0,-1]]; // U R F D L B
  const key = (p, n) => p.join() + '|' + n.join();
  N.forEach((n, f) => {
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) {
      const ax = n.findIndex(v => v), p = [0, 0, 0], o = [0, 1, 2].filter(i => i !== ax);
      p[ax] = n[ax]; p[o[0]] = a; p[o[1]] = b;
      idx[key(p, n)] = S.length; S.push({ p, n, f });
    }
  });
  // quarter turn about an axis; dir -1 = clockwise seen from the positive end
  const rot = (v, ax, dir) => {
    const [x, y, z] = v, s = dir;
    const r = ax === 0 ? [x, -s * z, s * y] : ax === 1 ? [s * z, y, -s * x] : [-s * y, s * x, z];
    return r.map(q => q + 0);
  };
  const B = {
    R: [0, -1, [1]], L: [0, 1, [-1]], U: [1, -1, [1]], D: [1, 1, [-1]], F: [2, -1, [1]], B: [2, 1, [-1]],
    M: [0, 1, [0]], E: [1, 1, [0]], S: [2, -1, [0]],
    r: [0, -1, [0, 1]], l: [0, 1, [-1, 0]], u: [1, -1, [0, 1]], d: [1, 1, [-1, 0]], f: [2, -1, [0, 1]], b: [2, 1, [-1, 0]],
    x: [0, -1, [-1, 0, 1]], y: [1, -1, [-1, 0, 1]], z: [2, -1, [-1, 0, 1]],
  };
  const PERM = {};
  for (const k in B) {
    const [ax, dir, ly] = B[k];
    PERM[k] = S.map(({ p, n }, i) => ly.includes(p[ax]) ? idx[key(rot(p, ax, dir), rot(n, ax, dir))] : i);
  }
  const parse = str => {
    const s = String(str).replace(/[’′`]/g, "'").replace(/[(),\[\]\s]+/g, ' ').trim();
    if (!s) return [];
    const out = [];
    let rest = s.replace(/ /g, '');
    while (rest) {
      const m = /^([RLUDFB])w('?)([23]?)('?)|^([RLUDFBMESrludfbxyz])([23]?)('?)/.exec(rest);
      if (!m) return null;
      let c = m[1] ? m[1].toLowerCase() : m[5], n = +(m[1] ? m[3] : m[6]) || 1;
      if ((m[1] ? (m[2] || m[4]) : m[7])) n = 4 - n;
      n = (n + 4) % 4;
      out.push(c + (n === 2 ? '2' : n === 3 ? "'" : ''));
      rest = rest.slice(m[0].length);
    }
    return out;
  };
  const inv = mv => mv.slice().reverse().map(m => m[1] === '2' ? m : m[1] === "'" ? m[0] : m + "'");
  const solved = () => S.map(s => s.f);
  const turn = (st, m) => {
    const P = PERM[m[0]], n = m[1] === '2' ? 2 : m[1] === "'" ? 3 : 1;
    for (let k = 0; k < n; k++) { const o = new Array(54); for (let i = 0; i < 54; i++) o[P[i]] = st[i]; st = o; }
    return st;
  };
  const run = (st, mv) => mv.reduce(turn, st);
  const at = (p, n) => idx[key(p, n)];
  const C = N.map(n => at(n, n));
  // rename colours so that every centre shows its own face
  const recolour = st => { const m = {}; C.forEach((c, f) => m[st[c]] = f); return st.map(v => m[v]); };
  const caseOf = mv => recolour(run(solved(), inv(mv)));
  const f2l = st => S.every((s, i) => s.p[1] === 1 || st[i] === st[C[s.f]]);
  const topDone = st => S.every((s, i) => s.f !== 0 || st[i] === st[C[0]]);
  const isSolved = st => S.every((s, i) => st[i] === st[C[s.f]]);
  const AUF = [[], ['U'], ['U2'], ["U'"]];
  // does mv solve this case? returns null, or the pre-turn it needed
  const solves = (st, mv, set) => {
    for (const pre of AUF) {
      const e = run(run(st, pre), mv);
      // a rotation inside the algorithm may leave the cube held another way
      const r = recolour(e);
      if (!f2l(r) || !topDone(r) || e[C[0]] !== 0) continue;
      if (set === 'OLL' || AUF.some(a => isSolved(run(r, a)))) return pre[0] || '';
    }
    return null;
  };
  return { S, N, B, C, rot, parse, inv, solved, turn, run, at, caseOf, f2l, topDone, isSolved, AUF, solves, recolour };
})();
if (typeof module !== 'undefined') module.exports = CUBE;
