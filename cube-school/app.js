{
const C = CUBE, G = GOALS, $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const rnd = n => Math.floor(Math.random() * n), pick = a => a[rnd(a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- cases and lessons (content.js) ---------- */
const LV = Object.keys(LEVELS), BY = Object.fromEntries(CASES.map(k => [k.id, k])), LS = Object.fromEntries(LESSONS.map(l => [l.id, l]));
const GROUPS = { layer: 'First two layers', eo: 'Yellow cross', last: 'Last layer', easy: 'Ready to insert', side: 'White on the side', up: 'White facing up', cin: 'Corner stuck, edge free', ein: 'Edge stuck, corner free', both: 'Both stuck', dot: 'Dots', square: 'Squares', lightning: 'Small bolts', fish: 'Fish', knight: 'Knight moves', cross: 'Cross', corners: 'Corners done', awkward: 'Awkward', p: 'P shapes', t: 'T shapes', c: 'C shapes', w: 'W shapes', bolt: 'Big bolts', l: 'L shapes', line: 'Lines', edges: 'Edges only', swirl: 'Corners only', adjacent: 'Neighbour swaps', diagonal: 'Diagonal swaps', g: 'G perms' };
const NICK = { 21: 'H', 22: 'Pi', 23: 'Headlights', 24: 'Chameleon', 25: 'Bowtie', 26: 'Antisune', 27: 'Sune' };
const short = k => k.set === 'PLL' ? k.name + ' perm' : k.set === 'OLL' ? NICK[k.name] || 'OLL ' + k.name : k.set === 'F2L' ? 'F2L ' + k.name : k.name;
const label = k => k.set === 'OLL' && NICK[k.name] ? NICK[k.name] + ', OLL ' + k.name : short(k);
const flat = k => ['OLL', 'PLL', 'EO'].includes(k.set);
const titleOf = l => l.test ? UNITS[l.unit].name + ' checkpoint' : l.title || join(l.cases.map(c => short(BY[c])));

/* ---------- saved progress ---------- */
const KEY = 'cube-school-v1', IV = [0, 1, 3, 7, 16, 35, 90], TOP = 6;
const day = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const plus = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return day(d); };
const fresh = (epoch = 0) => ({ v: 1, epoch, days: {}, cases: {}, lessons: {}, algs: {}, sprint: {}, solves: [], set: { goal: 30, cube: true, sound: true, at: 0 } });
const isDay = s => /^\d{4}-\d\d-\d\d$/.test(s);
const num = (v, lo = 0, hi = 1e15) => Number.isFinite(+v) ? Math.min(hi, Math.max(lo, +v)) : lo;
// Rebuild anything read from storage or a pasted backup from known fields only
function clean(x) {
  const o = fresh(num(x?.epoch));
  if (!x || typeof x !== 'object') return o;
  for (const d in x.days || {}) if (isDay(d)) o.days[d] = Math.round(num(x.days[d], 0, 1e6));
  for (const id in x.cases || {}) if (BY[id]) {
    const c = x.cases[id] || {};
    o.cases[id] = { box: Math.round(num(c.box, 0, TOP)), due: isDay(c.due) ? c.due : day(), seen: num(c.seen), right: num(c.right), best: num(c.best), at: num(c.at) };
  }
  for (const id in x.lessons || {}) if (LS[id]) o.lessons[id] = num(x.lessons[id]);
  for (const id in x.algs || {}) if (BY[id]) {
    const a = String(x.algs[id]?.a || ''), m = C.parse(a);
    if (m && m.length < 60) o.algs[id] = { a: a.replace(/[^\w', ]/g, ''), at: num(x.algs[id].at) };
  }
  for (const s of LV) if (x.sprint?.[s]) o.sprint[s] = num(x.sprint[s]);
  if (Array.isArray(x.solves)) o.solves = x.solves.slice(-300).map(q => ({ ms: num(q?.ms, 0, 36e5), at: num(q?.at), lv: LV.includes(q?.lv) ? q.lv : LV[0] })).filter(q => q.ms);
  const t = x.set || {};
  o.set = { goal: [10, 30, 50, 100].includes(+t.goal) ? +t.goal : 30, cube: t.cube !== false, sound: t.sound !== false, at: num(t.at) };
  return o;
}
const canon = v => v && typeof v === 'object' ? '{' + Object.keys(v).sort().map(k => k + ':' + canon(v[k])).join() + '}' : JSON.stringify(v);
const later = (a, b) => !a ? b : !b ? a : a.at !== b.at ? (a.at > b.at ? a : b) : (canon(a) > canon(b) ? a : b);
function merge(a, b) {
  if (a.epoch !== b.epoch) return a.epoch > b.epoch ? a : b;
  const o = fresh(a.epoch), keys = f => new Set([...Object.keys(a[f]), ...Object.keys(b[f])]);
  for (const f of ['days', 'lessons', 'sprint']) for (const k of keys(f)) o[f][k] = Math.max(a[f][k] || 0, b[f][k] || 0);
  for (const f of ['cases', 'algs']) for (const k of keys(f)) o[f][k] = later(a[f][k], b[f][k]);
  o.solves = [...new Map([...a.solves, ...b.solves].map(q => [q.at, q])).values()].sort((x, y) => x.at - y.at).slice(-300);
  o.set = later(a.set, b.set);
  return o;
}
let S = fresh();
try { S = clean(JSON.parse(localStorage.getItem(KEY))); } catch (e) {}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { full = true; } }
let full = false;
const xpAll = () => Object.values(S.days).reduce((a, b) => a + b, 0);
const xpToday = () => S.days[day()] || 0;
function streak() {
  let n = 0, i = S.days[day()] ? 0 : -1;
  while (S.days[plus(i)]) { n++; i--; }
  return n;
}
const box = id => S.cases[id]?.box || 0;
const learned = set => CASES.filter(k => box(k.id) && (!set || k.lv === set)).map(k => k.id);
const due = set => learned(set).filter(id => S.cases[id].due <= day()).sort((a, b) => S.cases[a].due < S.cases[b].due ? -1 : 1);
const lvl = b => b === 0 ? 'New' : b < 3 ? 'Learning' : b < TOP ? 'Solid' : 'Mastered';

/* ---------- a case, with the version of the algorithm in use ---------- */
let byCache = {};
function K(id) {
  if (byCache[id]) return byCache[id];
  const k = BY[id], alg = S.algs[id]?.a || k.algs[0], mv = C.parse(alg);
  const at = m => { const ids = G.before(m); return { ids, st: G.paint(ids, k.goal) }; };
  // For PLL, choose the final U turn that leaves the fewest pieces out of place
  let auf = '', pos = at(mv), n = 99;
  if (k.set === 'PLL') for (const a of C.AUF) {
    const t = at(mv.concat(a)), x = arrowsOf(t.st), c = x.length + x.filter(q => q[2]).length / 10;
    if (c < n) { n = c; pos = t; auf = a[0] || ''; }
  }
  let chunks = alg.split(',').map(s => C.parse(s)).filter(x => x?.length);
  if (chunks.length < 2 && mv.length > 5) { chunks = []; for (let i = 0; i < mv.length; i += 4) chunks.push(mv.slice(i, i + 4)); }
  return byCache[id] = { ...k, alg, mv, ...pos, auf, chunks, full: auf ? mv.concat(auf) : mv };
}
// where the corner and edge of the front right slot are
function pair(ids) {
  const at = home => { const i = ids.indexOf(home); return C.S[i]; };
  const [c, e] = [[1, -1, 1], [1, 0, 1]].map(p => G.pieceAt(p));
  return { white: at(c.find(i => C.S[i].f === 3)), blue: at(e.find(i => C.S[i].f === 2)), red: at(e.find(i => C.S[i].f === 1)) };
}
for (const k of CASES) if (k.set === 'F2L') {
  const { white, blue } = pair(G.before(C.parse(k.algs[0])));
  k.group = +k.name < 5 ? 'easy' : white.p[1] < 0 ? (blue.p[1] === 0 ? 'both' : 'cin') : blue.p[1] === 0 ? 'ein' : white.f === 0 ? 'up' : 'side';
}
const homeOf = (st, p) => {
  const h = [0, 1, 0];
  C.N.forEach(n => { if (n[1] === 0 && n.some((v, i) => v && v === p[i])) { const c = C.N[st[C.at(p, n)]]; h[0] += c[0]; h[2] += c[2]; } });
  return h;
};
function arrowsOf(st) {
  const o = [];
  for (let x = -1; x < 2; x++) for (let z = -1; z < 2; z++) if (x || z) {
    const p = [x, 1, z], h = homeOf(st, p);
    if (h.join() !== p.join()) o.push([p, h, homeOf(st, h).join() === p.join()]);
  }
  return o;
}
// The same case from another angle: turn the top layer, then the whole cube
const view = (st, t) => t ? C.recolour(C.run(C.run(st, C.AUF[t >> 2]), Array(t & 3).fill('y'))) : st;
const ROWS = [ // side, its normal, its three top-row positions from left to right on the diagram
  ['front', [0, 0, 1], [-1, 0, 1].map(x => [x, 1, 1])], ['left', [-1, 0, 0], [-1, 0, 1].map(z => [-1, 1, z])],
  ['right', [1, 0, 0], [-1, 0, 1].map(z => [1, 1, z])], ['back', [0, 0, -1], [-1, 0, 1].map(x => [x, 1, -1])]];
function diagram(k, { turn = 0, arrows = false } = {}) {
  const st = view(k.st, turn), oll = k.set !== 'PLL', col = v => oll ? (v === 0 ? 'c0' : 'cn') : 'c' + v;
  let h = '<rect x="13" y="13" width="94" height="94" rx="9" class="plastic"/>';
  for (let x = -1; x < 2; x++) for (let z = -1; z < 2; z++)
    h += `<rect x="${46 + x * 30}" y="${46 + z * 30}" width="28" height="28" rx="5" class="${col(st[C.at([x, 1, z], [0, 1, 0])])}"/>`;
  for (const [, n, ps] of ROWS) for (const p of ps) {
    const v = st[C.at(p, n)], cx = 60 + p[0] * 30 + n[0] * 22, cy = 60 + p[2] * 30 + n[2] * 22, w = n[0] ? 8 : 26, q = n[0] ? 26 : 8;
    if (!oll || v === 0) h += `<rect x="${cx + n[0] * 3 - w / 2}" y="${cy + n[2] * 3 - q / 2}" width="${w}" height="${q}" rx="3" class="${col(v)} side"/>`;
  }
  if (arrows && !oll) {
    const seen = {};
    for (const [p, q, two] of arrowsOf(st)) {
      if (two && seen[q.join()]) continue;
      seen[p.join()] = 1;
      const a = [60 + p[0] * 30, 60 + p[2] * 30], b = [60 + q[0] * 30, 60 + q[2] * 30], L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
      const head = (e, s) => `<path class="head" d="M${e[0]} ${e[1]}L${e[0] - s * u[0] * 9 - u[1] * 5} ${e[1] - s * u[1] * 9 + u[0] * 5}L${e[0] - s * u[0] * 9 + u[1] * 5} ${e[1] - s * u[1] * 9 - u[0] * 5}Z"/>`;
      const e = [b[0] - u[0] * 3, b[1] - u[1] * 3], s = [a[0] + u[0] * 3, a[1] + u[1] * 3];
      h += `<path class="arrow" d="M${s[0] + (two ? u[0] * 7 : 0)} ${s[1] + (two ? u[1] * 7 : 0)}L${e[0] - u[0] * 7} ${e[1] - u[1] * 7}"/>` + head(e, 1) + (two ? head(s, -1) : '');
    }
  }
  return `<svg class="dg" viewBox="0 0 120 120" role="img" aria-label="${esc(cue(k, st))}">${h}</svg>`;
}
// Three visible sides of the cube, as a still picture
function iso(st, name) {
  const u = 17.4, P = ([x, y, z]) => [60 + (x - z) * .866 * u, 60 + (x + z) * .5 * u - y * u];
  const quad = (p, n, h) => { const a = n.findIndex(v => v), o = [0, 1, 2].filter(i => i !== a); return [[-h, -h], [h, -h], [h, h], [-h, h]].map(([r, s]) => { const t = p.map((v, i) => v + n[i] * .5); t[o[0]] += r; t[o[1]] += s; return P(t).map(v => v.toFixed(1)).join(); }).join(' '); };
  let h = [[0, 1, 0], [1, 0, 0], [0, 0, 1]].map(n => `<polygon class="body" points="${quad(n, n, 1.5)}"/>`).join('');
  C.S.forEach((s, i) => { if (s.f < 3) h += `<polygon class="${st[i] === 6 ? 'cg' : 'c' + st[i]} st s${s.f}" points="${quad(s.p, s.n, .39)}"/>`; });
  return `<svg class="dg iso" viewBox="0 0 120 120" role="img" aria-label="${esc(name || 'Cube with yellow on top, blue in front and red on the right')}">${h}</svg>`;
}
const pic = (k, o) => flat(k) ? diagram(k, o) : iso(k.st, cue(k));
const lessonPic = l => l.cases.length ? pic(K(l.cases[0])) : iso(G.paint(G.before(C.parse(l.alg || ''), C.parse(l.from || '')), l.m));
const join = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
function cue(k, st = k.st) {
  if (k.set === 'F2L') {
    const { white, blue, red } = pair(k.ids), dir = s => ['up', 'right', 'the front', 'down', 'left', 'the back'][s.f], sit = blue.p[1] === 0;
    const spot = p => p[2] > 0 ? 'front' : p[2] < 0 ? 'back' : p[0] > 0 ? 'right' : 'left';
    return (white.p[1] < 0 ? 'Corner in the slot, white facing ' : 'Corner above the slot, white facing ') + dir(white) + '. ' + (sit ? (blue.f === 2 ? 'Edge already in the slot, the right way round.' : 'Edge in the slot, but flipped.') : `Edge on top at the ${spot(blue.p)}, ${blue.f === 0 ? 'blue' : 'red'} facing up.`);
  }
  if (k.tip) return k.tip;
  const up = (x, z) => st[C.at([x, 1, z], [0, 1, 0])] === 0;
  if (k.set === 'OLL') {
    const e = [up(0, -1), up(1, 0), up(0, 1), up(-1, 0)], n = e.filter(Boolean).length, cs = [[-1, -1], [1, -1], [-1, 1], [1, 1]].filter(q => up(...q)), c = cs.length;
    const nm = q => (q[1] < 0 ? 'back' : 'front') + ' ' + (q[0] < 0 ? 'left' : 'right');
    const corners = c === 0 ? 'no corners' : c === 4 ? 'all corners' : c === 1 ? nm(cs[0]) + ' corner' : cs[0][1] === cs[1][1] ? 'both ' + nm(cs[0]).split(' ')[0] + ' corners' : cs[0][0] === cs[1][0] ? 'both ' + nm(cs[0]).split(' ')[1] + ' corners' : nm(cs[0]) + ' and ' + nm(cs[1]) + ' corners';
    const shape = n === 0 ? 'Dot' : n === 4 ? 'Cross' : e[0] === e[2] ? (e[1] ? 'Line running left to right' : 'Line running front to back') : 'L at the ' + (e[0] ? 'back' : 'front') + ' ' + (e[1] ? 'right' : 'left');
    const by = {};
    for (const [name, nrm, ps] of ROWS) {
      const v = ps.map(p => st[C.at(p, nrm)] === 0), t = v[0] && v[1] && v[2] ? 'full yellow bar' : v[0] && v[2] ? 'yellow headlights' : v[1] && (v[0] || v[2]) ? 'yellow pair' : '';
      if (t) (by[t] ??= []).push(name);
    }
    const sides = Object.keys(by).map(t => t + ' on the ' + join(by[t]));
    return `${shape}, ${corners} up. ` + (sides.length ? join(sides).replace(/^./, m => m.toUpperCase()) + '.' : c === 4 ? '' : (f => f.length ? 'The front shows yellow at its ' + join(f) + '.' : 'No yellow on the front.')(ROWS[0][2].map((p, i) => st[C.at(p, ROWS[0][1])] === 0 && ['left end', 'middle', 'right end'][i]).filter(Boolean)));
  }
  const by = {};
  for (const [name, nrm, ps] of ROWS) {
    const v = ps.map(p => st[C.at(p, nrm)]), t = v[0] === v[1] && v[1] === v[2] ? 'solid bar' : v[0] === v[2] ? 'headlights' : v[0] === v[1] || v[1] === v[2] ? 'two-sticker block' : '';
    // front and back read left to right; left and right read back to front
    const end = t[0] === 't' ? (/front|back/.test(name) ? (v[0] === v[1] ? 'left end of the ' : 'right end of the ') : (v[0] === v[1] ? 'back end of the ' : 'front end of the ')) : '';
    if (t) (by[t] ??= []).push(end + name);
  }
  const sides = Object.keys(by).map(t => t + ' on the ' + join(by[t]));
  if (k.group === 'edges') {
    const c = ROWS.map(([name, nrm, ps]) => [name, st[C.at(ps[0], nrm)], st[C.at(ps[1], nrm)]]), f = c.find(q => q[1] !== q[2]);
    sides.push('the middle sticker on the ' + f[0] + ' matches the headlights on the ' + c.find(q => q[1] === f[2])[0]);
  }
  return sides.length ? join(sides).replace(/^./, m => m.toUpperCase()) + '.' : 'No bars, blocks or headlights on any side.';
}
const algHTML = k => `<span class="alg">${k.chunks.map(c => `<span>${c.join(' ')}</span>`).join('')}</span>`;

/* ---------- 3D cube ---------- */
let players = [];
class Player {
  constructor(el, mv, st) {
    this.el = el; this.mv = mv; this.i = 0; this.yaw = -0.62; this.pitch = 0.62; this.t = 0; this.job = null; this.on = null; this.playing = false;
    this.states = [st];
    for (const x of mv) this.states.push(C.turn(this.states[this.states.length - 1], x));
    const cs = getComputedStyle(document.documentElement);
    this.col = ['--c0', '--c1', '--c2', '--c3', '--c4', '--c5', '--cg'].map(v => { const h = cs.getPropertyValue(v).trim().slice(1), f = h.length < 4 ? [...h].map(x => x + x).join('') : h; return [0, 2, 4].map(i => parseInt(f.slice(i, i + 2), 16)); });
    this.ro = new ResizeObserver(() => this.draw()); this.ro.observe(el);
    let p = null;
    el.addEventListener('pointerdown', e => { p = [e.clientX, e.clientY, this.yaw, this.pitch]; el.setPointerCapture(e.pointerId); });
    el.addEventListener('pointermove', e => { if (!p) return; this.yaw = p[2] + (p[0] - e.clientX) / 110 * -1; this.pitch = Math.max(-1.3, Math.min(1.3, p[3] + (e.clientY - p[1]) / 110)); if (!this.job) this.draw(); });
    for (const x of ['pointerup', 'pointercancel']) el.addEventListener(x, () => p = null);
    players.push(this);
  }
  stop() { this.playing = false; cancelAnimationFrame(this.job); this.job = null; this.ro.disconnect(); }
  tell() { this.on?.(this.i, this.playing); }
  seek(i) { cancelAnimationFrame(this.job); this.job = null; this.playing = false; this.i = Math.max(0, Math.min(this.mv.length, i)); this.draw(); this.tell(); }
  step(dir = 1, done) {
    if (this.job) return;
    const j = dir > 0 ? this.i : this.i - 1;
    if (j < 0 || j >= this.mv.length) return;
    const m = this.mv[j], ms = calm() ? 1 : (m[1] === '2' ? 560 : 400) , t0 = performance.now();
    const go = now => {
      const q = Math.min(1, Math.max(0, (now - t0) / ms)), e = q < .5 ? 2 * q * q : 1 - (-2 * q + 2) ** 2 / 2;
      if (q < 1) { this.draw(m, dir > 0 ? e : 1 - e, j); this.job = requestAnimationFrame(go); }
      else { this.job = null; this.i += dir; this.draw(); this.tell(); done?.(); }
    };
    if (dir > 0) this.on?.(this.i, this.playing, j);
    this.job = requestAnimationFrame(go);
  }
  play() {
    if (this.playing) { this.playing = false; this.tell(); return; }
    if (this.i >= this.mv.length) { this.i = 0; this.draw(); }
    this.playing = true;
    const next = () => {
      if (!this.playing) return;
      if (this.i >= this.mv.length) { this.playing = false; this.tell(); return; }
      setTimeout(() => this.playing && this.step(1, next), calm() ? 500 : 110);
    };
    this.tell(); next();
  }
  draw(m, e, j) {
    const c = this.el, r = window.devicePixelRatio || 1, W = c.clientWidth, H = c.clientHeight;
    if (!W) return;
    if (c.width !== Math.round(W * r) || c.height !== Math.round(H * r)) { c.width = Math.round(W * r); c.height = Math.round(H * r); }
    const g = c.getContext('2d'); g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, W, H); g.lineJoin = 'round';
    const st = this.states[m ? j : this.i], cy = Math.cos(this.yaw), sy = Math.sin(this.yaw), cp = Math.cos(this.pitch), sp = Math.sin(this.pitch), D = 11;
    const cam = ([x, y, z]) => { const a = x * cy + z * sy, b = -x * sy + z * cy; return [a, y * cp - b * sp, y * sp + b * cp]; };
    const eye = [-sy * cp * D, sp * D, cy * cp * D], scale = Math.min(W, H) * 1.92;
    const proj = v => { const q = cam(v), k = scale / (D - q[2]); return [W / 2 + q[0] * k, H / 2 - q[1] * k]; };
    let ax = 0, ang = 0, ly = [];
    if (m) { const b = C.B[m[0]], n = m[1] === '2' ? 2 : m[1] === "'" ? -1 : 1; ax = b[0]; ly = b[2]; ang = b[1] * n * e * Math.PI / 2; }
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const tw = v => ax === 0 ? [v[0], v[1] * ca - v[2] * sa, v[1] * sa + v[2] * ca] : ax === 1 ? [v[2] * sa + v[0] * ca, v[1], v[2] * ca - v[0] * sa] : [v[0] * ca - v[1] * sa, v[0] * sa + v[1] * ca, v[2]];
    // split into slabs that move together, then paint those farther from the eye first
    let slabs = [];
    for (const l of [-1, 0, 1]) { const mv = ly.includes(l), s = slabs[slabs.length - 1]; s && s.mv === mv ? s.l.push(l) : slabs.push({ mv, l: [l] }); }
    const q = eye[ax], lo = slabs.filter(s => s.l[s.l.length - 1] + .5 <= q), hi = slabs.filter(s => s.l[0] - .5 >= q).reverse(), mid = slabs.filter(s => !lo.includes(s) && !hi.includes(s));
    for (const s of [...lo, ...hi, ...mid]) {
      const f = s.mv ? tw : v => v, cs = [];
      for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) {
        const p = [x, y, z]; if (!s.l.includes(p[ax])) continue;
        const w = f(p); cs.push([p, (w[0] - eye[0]) ** 2 + (w[1] - eye[1]) ** 2 + (w[2] - eye[2]) ** 2]);
      }
      cs.sort((a, b) => b[1] - a[1]);
      for (const [p] of cs) C.N.forEach(n => {
        const a = n.findIndex(v => v), o = [0, 1, 2].filter(i => i !== a), ctr = p.map((v, i) => v + n[i] * .5), nn = f(n), w = f(ctr);
        if (nn[0] * (eye[0] - w[0]) + nn[1] * (eye[1] - w[1]) + nn[2] * (eye[2] - w[2]) <= 0) return;
        const quad = (h, up) => [[-h, -h], [h, -h], [h, h], [-h, h]].map(([u, v]) => { const t = ctr.map((k, i) => k + n[i] * up); t[o[0]] += u; t[o[1]] += v; return proj(f(t)); });
        const poly = (pt, fill, lw) => { g.beginPath(); pt.forEach((k, i) => i ? g.lineTo(...k) : g.moveTo(...k)); g.closePath(); g.fillStyle = g.strokeStyle = fill; g.lineWidth = lw; g.fill(); g.stroke(); };
        poly(quad(.5, 0), '#131316', 1);
        if (p[a] !== n[a]) return;
        const u = scale / D;
        const light = cam(nn), k = 1 - Math.max(0, Math.min(.24, .12 - .16 * light[1] + .1 * light[0])); // one light, from above left
        poly(quad(.36, .005), `rgb(${this.col[st[C.at(p, n)]].map(v => Math.round(v * k))})`, u * .14);
      });
    }
  }
}
function cubeBox(k, tokens = true) {
  return `<div class="stage"><canvas id="cube" aria-label="3D cube showing the algorithm. Drag to look around."></canvas></div>
  ${tokens ? `<div class="toks" id="toks">${(() => { let i = 0; return [...k.chunks, ...(k.auf ? [[k.auf]] : [])].map(c => `<span>${c.map(m => `<button data-act="seek" data-v="${++i}">${m}</button>`).join('')}</span>`).join(''); })()}</div>` : ''}
  <div class="ctl"><button data-act="cube-reset" aria-label="Back to the start">${ICON.first}</button><button data-act="cube-back" aria-label="One move back">${ICON.prev}</button><button class="play" id="play" data-act="cube-play" aria-label="Play">${ICON.play}</button><button data-act="cube-next" aria-label="One move forward">${ICON.next}</button></div>`;
}
function mountCube(mv, st) {
  const el = $('#cube'); if (!el) return;
  const p = new Player(el, mv, st);
  p.on = (i, playing, now) => {
    document.querySelectorAll('#toks button').forEach((b, j) => { b.classList.toggle('done', j < i); b.classList.toggle('now', now === undefined ? j === i - 1 : j === now); });
    const b = $('#play'); if (b) { b.innerHTML = playing ? ICON.pause : ICON.play; b.setAttribute('aria-label', playing ? 'Pause' : 'Play'); }
  };
  p.draw();
}

/* ---------- drawings ---------- */
const ic = d => `<svg viewBox="0 0 24 24" class="ic" aria-hidden="true">${d}</svg>`;
const ICON = {
  play: ic('<path d="M7 4.5v15l12.5-7.500z"/>'), pause: ic('<path d="M6 5h4.500v14H6zM13.5 5H18v14h-4.500z"/>'),
  next: ic('<path d="M5 5v14l9-7zM16 5h3v14h-3z"/>'), prev: ic('<path d="M19 5v14l-9-7zM5 5h3v14H5z"/>'),
  first: ic('<path d="M12 5a7.5 7.5 0 1 1-7.2 5.400l2.9.8A4.5 4.5 0 1 0 12 8v3.500L6.5 6.5 12 1.500z"/>'),
  close: ic('<path d="M5.6 3.5 12 9.900l6.4-6.4 2.1 2.1-6.4 6.4 6.4 6.4-2.1 2.1-6.4-6.4-6.4 6.4-2.1-2.1 6.4-6.4-6.4-6.400z"/>'),
  flame: ic('<path d="M12.5 1.500c.6 4-5.5 6.5-5.5 12.500a6 6 0 0 0 5.5 7.500c3.8 0 6.5-2.8 6.5-6.5 0-3-1.5-4.8-2.5-6-.2 1.6-.8 2.6-1.8 3.2.6-4.2-.4-8.3-2.2-10.700z"/>'),
  tick: ic('<path d="m9.5 19.5-7-7L5 10l4.5 4.500L19 5l2.5 2.500z"/>'),
  flag: ic('<path d="M5 2h2.500v1.500H20l-3 4.750L20 13H7.500v9H5z"/>'),
  del: ic('<path d="M8 4h14v16H8l-7-8zm3 4.5 2.5 3.500L11 15.500h2.400l1.3-2 1.3 2h2.400L15.9 12l2.5-3.500H16l-1.3 2-1.3-2z"/>'),
  learn: ic('<path d="M3 3h8v8H3zM13 13h8v8h-8zM13 3h8v8h-8z"/><path opacity=".45" d="M3 13h8v8H3z"/>'),
  practice: ic('<path d="M9.5 1h5v2.500h-5zM12 5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17zm-1.3 3.500v6.200h2.600V8.500z"/>'),
  cases: ic('<path d="M3 3h5v5H3zM9.5 3h5v5h-5zM16 3h5v5h-5zM3 9.500h5v5H3zM9.5 9.500h5v5h-5zM16 9.500h5v5h-5zM3 16h5v5H3zM9.5 16h5v5h-5zM16 16h5v5h-5z"/>'),
  me: ic('<path d="M12 2.500a5 5 0 1 1 0 10 5 5 0 0 1 0-10zM2.5 21.500c0-4.5 4-7.5 9.5-7.500s9.5 3 9.5 7.500z"/>'),
};
// Pip, a single cubie with one eye on each side face
function pip(mood = 'happy') {
  const eye = (x, y) => mood === 'cheer' ? `<path d="M${x - 7} ${y + 3}q7-11 14 0" class="ln"/>` : `<ellipse cx="${x}" cy="${y}" rx="8.5" ry="10" fill="#fff"/><circle cx="${x + (x < 60 ? 2.5 : -2.5)}" cy="${y + (mood === 'sad' ? 4 : 1)}" r="4.8" fill="#131316"/><circle cx="${x + (x < 60 ? 4 : -1)}" cy="${y - 1.5}" r="1.6" fill="#fff"/>`;
  const mouth = mood === 'sad' ? 'M50 92q10-9 20 0' : mood === 'cheer' ? 'M47 82q13 20 26 0z' : 'M50 84q10 9 20 0';
  const arm = mood === 'cheer' ? 'M13 66Q0 52 5 34M107 66Q120 52 115 34' : 'M13 74Q0 80 3 94M107 74Q120 80 117 94';
  return `<svg class="pip" viewBox="-4 0 128 142" aria-hidden="true"><ellipse cx="60" cy="134" rx="40" ry="6" fill="#000" opacity=".18"/><path d="${arm}M45 118v13h-7M75 118v13h7" class="ln limb"/>
  <path d="M60 6 110 31q4 2 4 7v52q0 5-4 7L65 120q-5 3-10 0L10 97q-4-2-4-7V38q0-5 4-7L55 8q3-2 5-2z" fill="#131316"/>
  <path d="M60 12 104 34 60 56 16 34z" fill="#ffd21f"/><path d="M60 12 104 34 90 41 46 19z" fill="#ffe36b"/>
  <path d="M12 41 57 63v52L12 92z" fill="#1557d6"/><path d="M108 41 63 63v52l45-23z" fill="#d92b2b"/><path d="M108 41 63 63v9l45-23z" fill="#ee5a4d"/>
  ${eye(38, 72)}${eye(82, 72)}<path d="${mouth}" class="ln" ${mood === 'cheer' ? 'style="fill:#fff"' : ''}/></svg>`;
}

/* ---------- sound ---------- */
let ac;
function beep(ok) {
  if (!S.set.sound) return;
  try {
    ac ??= new (window.AudioContext || window.webkitAudioContext)();
    (ok ? [660, 880] : [220, 180]).forEach((f, i) => {
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * .1;
      o.type = ok ? 'triangle' : 'square'; o.frequency.value = f; g.gain.setValueAtTime(ok ? .14 : .05, t); g.gain.exponentialRampToValueAtTime(.001, t + .18);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .2);
    });
  } catch (e) {}
}

/* ---------- lessons ---------- */
let ses = null;
const others = (id, n) => {
  const k = BY[id], like = c => k.set === 'LBL' || k.set === 'EO' ? c.set === 'LBL' || c.set === 'EO' : c.set === k.set;
  return shuffle(CASES.filter(c => like(c) && c.id !== id)).sort((a, b) => (b.group === k.group) - (a.group === k.group)).slice(0, n).map(c => c.id);
};
function step(t, id, extra = {}) {
  const k = K(id), s = { t, id, ...extra };
  if (box(id) >= 2 && (t === 'alg' || t === 'name') && (k.set === 'OLL' || k.set === 'PLL')) s.turn = 1 + rnd(k.set === 'PLL' ? 15 : 3);
  if (t === 'alg') s.opts = shuffle([id, ...others(id, 2)]);
  if (t === 'case' || t === 'name') s.opts = shuffle([id, ...others(id, 3)]);
  if (t === 'build') {
    const parts = (k.chunks.length > 2 ? k.chunks : k.mv.map(m => [m])).map(c => c.join(' '));
    const extraTiles = shuffle(others(id, 6).flatMap(o => k.chunks.length > 2 ? K(o).chunks.map(c => c.join(' ')) : K(o).mv)).filter(x => !parts.includes(x));
    s.opts = shuffle([...parts, ...[...new Set(extraTiles)].slice(0, 2)]); s.ans = [];
  }
  if (t === 'gap') {
    const n = Math.min(4, Math.max(k.mv.length < 5 ? 1 : 2, Math.round(k.mv.length / 4)));
    s.gaps = shuffle(k.mv.map((_, i) => i)).slice(0, n).sort((a, b) => a - b);
    const good = s.gaps.map(i => k.mv[i]), alt = shuffle(["R", "R'", "U", "U'", "U2", "R2", "F", "F'", ...k.mv]).filter(x => !good.includes(x));
    s.opts = shuffle([...good, ...[...new Set(alt)].slice(0, 2)]); s.ans = [];
  }
  if (t === 'type') s.ans = [];
  if (t === 'cube') s.ph = 'setup';
  return s;
}
// A lesson card becomes a step; c is its place in the lesson's own list
function card(l, part, c) {
  const d = LS[l][part][c], s = { t: d.h ? 'info' : d.q ? 'quiz' : d.move ? 'move' : 'do', l, part, c };
  if (d.q) s.opts = shuffle(d.o.map((_, i) => i));
  if (d.move) { s.mv = pick(d.move); s.opts = shuffle(d.move); }
  return s;
}
const cards = (l, part, ok = () => true) => LS[l][part].map((d, c) => ok(d) && card(l, part, c)).filter(Boolean);
const easy = id => BY[id].lv === LV[0];
const recall = id => step(S.set.cube && !easy(id) ? 'cube' : 'type', id);
const look = id => step(BY[id].set === 'PLL' && Math.random() < .5 ? 'name' : 'alg', id);
function reviewSteps(ids) {
  const a = [], b = [];
  for (const id of ids) {
    if (box(id) <= 2) a.push(Math.random() < .5 ? look(id) : step(pick(['gap', 'build', 'case']), id));
    b.push(box(id) <= 1 ? step('type', id) : pick([recall, x => step('type', x)])(id));
  }
  return [...shuffle(a), ...shuffle(b)];
}
function begin(kind, title, steps, extra = {}) {
  if (!steps.length) return;
  ses = { kind, title, lv: ui.track, steps, i: 0, ok: 0, bad: 0, res: {}, phase: 'ask', start: Date.now(), ...extra };
  sheet = null; render(); scrollTo(0, 0);
}
const isQ = d => d.q || d.move;
function startLesson(id, mode) {
  const l = LS[id], u = UNITS[l.unit];
  if (mode === 'test' || l.test) {
    const from = l.test ? u.lessons.filter(x => !x.test) : [l], q = shuffle(from.flatMap(x => [...cards(x.id, 'pre', isQ), ...cards(x.id, 'post', isQ)]));
    const c = shuffle(l.cases), steps = [...q.slice(0, l.test ? 6 : 8), ...(c.length < 7 && l.test ? c.map(look) : []), ...c.map(recall)];
    return begin('test', titleOf(l), steps, { lesson: id, lv: l.lv });
  }
  const c = l.cases, old = c.length ? due().concat(shuffle(learned(l.lv))).filter((x, i, a) => !c.includes(x) && a.indexOf(x) === i).slice(0, 2) : [];
  const mid = shuffle([...c.map(x => step('alg', x)), ...c.map(x => step('gap', x)), ...(c.length < 3 ? c.map(x => step('case', x)) : []), ...old.map(x => step(box(x) < 3 ? 'gap' : 'type', x, { old: true }))]);
  begin('lesson', u.name, [...cards(id, 'pre'), ...c.flatMap(x => [step('teach', x), step('build', x)]), ...mid, ...shuffle(c).map(x => step('type', x)), ...(S.set.cube ? shuffle(c.filter(x => !easy(x))).map(x => step('cube', x)) : []), ...cards(id, 'post')], { lesson: id, lv: l.lv });
}
function startPractice(kind) {
  const set = ui.scope === 'All' ? '' : ui.scope, all = learned(set), hard = all.filter(x => !easy(x));
  if (kind === 'timer') { ui.timer = { ph: 'idle', scr: scramble() }; render(); scrollTo(0, 0); return; }
  if (kind === 'due') return begin('review', 'Review', reviewSteps(due(set).slice(0, 10)));
  if (kind === 'weak') return begin('review', 'Weak spots', reviewSteps(all.sort((a, b) => box(a) - box(b) || rate(a) - rate(b)).slice(0, 6)));
  if (kind === 'cube') return begin('review', 'Cube drill', shuffle(hard).slice(0, 8).map(x => step('cube', x)));
  if (kind === 'sprint') { begin('sprint', 'Recognition sprint', [look(pick(all))], { ends: Date.now() + 60000, score: 0, miss: 0, pool: all }); tick(); }
}
const rate = id => { const c = S.cases[id]; return c?.seen ? c.right / c.seen : 0; };
const note = (id, ok) => {
  ok ? ses.ok++ : ses.bad++;
  if (!id) return;
  const c = S.cases[id];
  if (c) { c.seen++; if (ok) c.right++; c.at = Date.now(); save(); }
  const r = ses.res[id] ??= { ok: 0, bad: 0 }; ok ? r.ok++ : r.bad++;
};
function answer(ok, msg = '', soft = false) {
  const s = ses.steps[ses.i];
  if (ses.phase !== 'ask') return;
  beep(ok); note(s.id, ok);
  if (soft) ses.res[s.id].slow = true;
  if (ses.kind === 'sprint') { ok ? ses.score++ : ses.miss++; ses.phase = ok ? 'right' : 'wrong'; render(); const me = ses; setTimeout(() => { if (ses !== me || ses.over) return; const p = ses.pool.filter(x => x !== s.id); ses.steps = [look(pick(p.length ? p : ses.pool))]; ses.phase = 'ask'; render(); }, ok ? 300 : 1100); return; }
  ses.phase = ok ? 'right' : 'wrong'; ses.msg = msg;
  if (!ok && ses.kind !== 'test') ses.steps.push(s.id ? step(s.t, s.id, s.old ? { old: true } : {}) : card(s.l, s.part, s.c));
  render();
}
function advance() {
  ses.i++; ses.phase = 'ask'; ses.msg = '';
  if (ses.i >= ses.steps.length) finish(); else { render(); scrollTo(0, 0); }
}
function put(id, b, wait) {
  const c = S.cases[id] ??= { box: 0, due: day(), seen: 0, right: 0, best: 0, at: 0 };
  c.box = b; c.due = plus(wait ?? IV[b]); c.at = Date.now();
}
// Move each answered case along its review schedule
function settle() {
  const left = new Set(ses.steps.slice(ses.i).map(s => s.id));
  for (const id in ses.res) {
    const r = ses.res[id], b = box(id);
    if (left.has(id)) continue;
    if (ses.kind === 'test') { if (!r.bad) put(id, Math.max(b, 3)); else if (b) put(id, Math.max(1, b - 1), 1); }
    else if (!b) { if (ses.kind === 'lesson' && !ses.quit) { put(id, 1); S.cases[id].seen = r.ok + r.bad; S.cases[id].right = r.ok; S.cases[id].best = r.ms || 0; } }
    else if (r.bad) put(id, Math.max(1, b - 2), 1);
    else if (S.cases[id].due <= day()) put(id, r.slow ? b : Math.min(TOP, b + 1));
  }
}
// Knowing every case of a lesson clears it, unless it also explains something new to a beginner
const clearKnown = () => { for (const l of LESSONS) if (!l.test && l.lv !== LV[0] && l.cases.length && l.cases.every(c => box(c))) S.lessons[l.id] ||= Date.now(); };
function finish() {
  const acc = ses.ok + ses.bad ? Math.round(100 * ses.ok / (ses.ok + ses.bad)) : 100, pass = ses.kind !== 'test' || acc >= 80;
  settle();
  if (ses.lesson && pass) {
    S.lessons[ses.lesson] ||= Date.now();
    if (LS[ses.lesson].test) for (const l of UNITS[LS[ses.lesson].unit].lessons) S.lessons[l.id] ||= Date.now();
    clearKnown();
  }
  const xp = ses.ok + (ses.kind === 'lesson' ? 10 : 5) + (ses.bad ? 0 : 5), before = xpToday();
  S.days[day()] = before + xp;
  ses.over = { xp, acc, pass, goal: before < S.set.goal && before + xp >= S.set.goal, secs: Math.round((Date.now() - ses.start) / 1000) };
  save(); beep(pass); render(); scrollTo(0, 0);
}
function endSprint() {
  const set = LV.includes(ui.scope) && ui.scope, xp = Math.min(30, ses.score), old = set ? S.sprint[set] || 0 : 0;
  if (xp) S.days[day()] = xpToday() + xp;
  if (set && ses.score > old) S.sprint[set] = ses.score;
  ses.over = { xp, sprint: true, best: set && ses.score > old };
  save(); render();
}
function tick() {
  if (!ses || ses.kind !== 'sprint' || ses.over) return;
  const left = Math.max(0, ses.ends - Date.now()), e = $('#left'), b = $('#bar');
  if (e) e.textContent = Math.ceil(left / 1000); if (b) b.style.width = left / 600 + '%';
  left ? setTimeout(tick, 200) : endSprint();
}
const sameMoves = (a, b) => a.join(' ') === b.join(' ');
function check() {
  const s = cur();
  if (s.t === 'quiz') return answer(+s.sel === 0);
  if (s.t === 'move') return answer(s.sel === s.mv);
  if (s.t === 'alg' || s.t === 'case' || s.t === 'name') return answer(s.sel === s.id);
  const k = K(s.id); let mv;
  if (s.t === 'build') mv = s.ans.flatMap(i => C.parse(s.opts[i]));
  if (s.t === 'gap') { mv = k.mv.slice(); s.gaps.forEach((g, i) => mv[g] = s.opts[s.ans[i]]); }
  if (s.t === 'type') mv = s.ans;
  if (sameMoves(mv, k.mv)) return answer(true);
  const pre = G.solves(k.ids, mv, k.goal);
  answer(pre !== null, pre === null ? '' : 'Different from your saved version, but it works' + (pre ? ' after ' + pre : '') + '.');
}

/* ---------- solve timer ---------- */
function scramble() {
  const o = [], ax = { R: 0, L: 0, U: 1, D: 1, F: 2, B: 2 };
  while (o.length < 20) {
    const f = pick([...'RLUDFB']), a = o[o.length - 1]?.[0], b = o[o.length - 2]?.[0];
    if (f === a || (ax[f] === ax[a] && f === b)) continue;
    o.push(f + pick(['', "'", '2']));
  }
  return o;
}
const clock = ms => ms >= 60000 ? Math.floor(ms / 60000) + ':' + String(Math.floor(ms / 1000) % 60).padStart(2, '0') + '.' + Math.floor(ms / 100) % 10 : (Math.floor(ms / 100) / 10).toFixed(1);
// average of the last five without the best and the worst
const ao5 = l => l.length < 5 ? 0 : l.slice(-5).map(q => q.ms).sort((a, b) => a - b).slice(1, 4).reduce((a, b) => a + b, 0) / 3;
// the first SOLVE_CAP solves of a day earn XP; every solve counts for times and level
const SOLVE_XP = 5, SOLVE_CAP = 10;
const solvesOn = d => S.solves.filter(q => day(new Date(q.at)) === d).length;
const levelFor = avg => !avg ? '' : avg < 35000 ? LV[2] : avg < 90000 ? LV[1] : LV[0];
function timerPage() {
  const t = ui.timer, l = S.solves, best = l.length ? Math.min(...l.map(q => q.ms)) : 0, avg = ao5(l);
  const lv = levelFor(avg), paid = Math.min(SOLVE_CAP, solvesOn(day())), up = LV.indexOf(lv) > LV.indexOf(ui.track);
  const aim = lv === LV[0] ? `Average under 1:30 to reach ${LV[1]}.` : lv === LV[1] ? `Average under 35 seconds to reach ${LV[2]}.` : lv ? 'That is the top level.' : `${plural(5 - l.length, 'more solve')} to get your level.`;
  return `<main class="case"><div class="col"><div class="bartop"><button class="x" data-act="timer-close" aria-label="Back to practice">${ICON.close}</button><h1>Solve timer</h1></div>
  ${t.ph === 'run' ? '' : `<p>Yellow on top and blue in front. Do these moves, then check your cube against the picture.</p><div class="scr"><span class="alg">${t.scr.map(m => `<span>${m}</span>`).join('')}</span>${iso(C.run(C.solved(), t.scr), 'The cube after this scramble')}</div>`}
  <button class="tap ${t.ph === 'run' ? 'on' : ''}" data-act="tap" ${t.ph === 'run' ? 'data-stop' : 'data-hold'} id="main"><span><span class="clock" id="clock">${t.ph === 'done' ? clock(t.ms) : '0.0'}</span><span class="holdtext">${t.ph === 'run' ? 'Touch anywhere to stop' : t.ph === 'done' ? 'Hold, then let go for the next one' : 'Hold, then let go to start'}</span></span></button>
  ${t.ph === 'run' ? '' : `<div class="nums"><div><b>${best ? clock(best) : '–'}</b>best</div><div><b>${avg ? clock(avg) : '–'}</b>average of 5</div><div><b>${l.length}</b>solves</div></div>
  <div class="lvl"><div><small>Solve level</small><b>${lv || 'Not set yet'}</b><p>${aim}</p>${up ? `<button class="btn wide" data-act="level" data-v="${lv}">Go to ${lv} lessons</button>` : ''}</div>
  <div><small>XP solves today</small><b>${paid} / ${SOLVE_CAP}</b><p>${paid < SOLVE_CAP ? `${SOLVE_XP} XP for each one.` : 'All earned. More solves still change your times and level.'}</p></div></div>
  ${l.length ? `<h2>Latest times</h2><div class="times">${l.slice(-12).reverse().map(q => `<span>${clock(q.ms)}</span>`).join('')}</div><button class="btn ghost" data-act="undo-solve">Remove the last time</button>` : ''}
  <p style="margin-top:18px"><button class="btn ghost" data-act="new-scr">New scramble</button></p>`}</div></main>`;
}

/* ---------- screens ---------- */
const ui = { tab: 'learn', track: LV[0], scope: 'All', lib: LV[0], filter: 'All', q: '', case: null, timer: null, ask: '', msg: '' };
try { const t = localStorage.getItem(KEY + '-level'); if (LV.includes(t)) ui.track = ui.lib = t; } catch (e) {}
let sheet = null;
const seg = (act, opts, cur, name, c = '') => `<div class="seg ${c}" role="group" aria-label="${name}">${opts.map(([v, t]) => `<button data-act="${act}" data-v="${v}" aria-pressed="${v === cur}">${t || v}</button>`).join('')}</div>`;
const pips = b => `<span class="pips" role="img" aria-label="${lvl(b)}">${[1, 2, 3, 4, 5, 6].map(i => `<i class="${i <= b ? 'on' : ''}"></i>`).join('')}</span>`;
function bar() {
  const g = Math.min(100, 100 * xpToday() / S.set.goal);
  return `<header class="top"><div class="col"><span class="stat" title="Day streak">${ICON.flame}<b>${streak()}</b><span class="sr">day streak</span></span><span class="goal"><span class="track"><i style="width:${g}%"></i></span>${g < 100 ? `<b>${xpToday()}</b> / ${S.set.goal} XP` : `<b>Goal met</b> ${xpToday()} XP today`}</span></div></header>`;
}
const nav = () => `<nav class="tabs"><div class="col">${[['learn', 'Learn'], ['practice', 'Practice'], ['cases', 'Cases'], ['me', 'Me']].map(([v, t]) => `<a href="#${v}" ${ui.tab === v ? 'aria-current="page"' : ''}>${ICON[v]}${t}${v === 'practice' && due().length ? `<em>${due().length}</em>` : ''}</a>`).join('')}</div></nav>`;
const steps = l => `<ol class="steps">${l.map(x => `<li>${x}</li>`).join('')}</ol>`;
const count = lv => LESSONS.filter(l => l.lv === lv && S.lessons[l.id]).length + '/' + LESSONS.filter(l => l.lv === lv).length;

function learnPage() {
  const first = LESSONS.find(l => l.lv === ui.track && !S.lessons[l.id]), L = LEVELS[ui.track], n = CASES.filter(k => k.lv === ui.track).length;
  let w = 0;
  const hello = !xpAll() ? `<section class="hello">${pip()}<div><h1>Learn to solve the cube</h1><p>Start from nothing, one small step at a time. Have a cube in your hands.</p><button class="btn dark" data-act="levels">Which level am I?</button></div></section>` : `<h1 class="sr">Learn</h1>`;
  return bar() + `<main class="learn"><div class="col">${hello}
  ${seg('track', LV.map(v => [v, `${v} <small>${count(v)}</small>`]), ui.track, 'Level', 'sm')}
  <section class="level"><b>${L.method}</b><p>${L.about}</p><p>${ui.track === LV[2] ? n + ' new algorithms. ' : ui.track === LV[1] ? n + ' new algorithms. ' : ''}${L.time}</p>${xpAll() ? '<button data-act="levels">Compare levels</button>' : ''}</section>
  ${UNITS.filter(u => u.lv === ui.track).map(u => `<section class="unit"><h2>${u.name}</h2><p>${u.why}</p><ol class="path">${u.lessons.map(l => {
    const done = S.lessons[l.id], now = l === first, x = Math.round(Math.sin(w++ * .9) * 74);
    return `<li style="--x:${x}px" class="${done ? 'done' : now ? 'now' : 'ahead'}">${now ? `<span class="go">${xpAll() ? 'Next' : 'Start'}</span>` : ''}<button class="node ${l.test ? 'cp' : ''}" data-act="lesson" data-v="${l.id}" aria-label="${l.test ? 'Checkpoint' : 'Lesson: ' + titleOf(l)}${done ? ', done' : ''}">${l.test ? ICON.flag : lessonPic(l)}${done ? `<span class="tick">${ICON.tick}</span>` : ''}</button>${now && xpAll() ? `<span class="buddy ${x > 0 ? 'l' : ''}">${pip()}</span>` : ''}</li>`;
  }).join('')}</ol></section>`).join('')}
  ${!first ? `<p class="center"><b>You have finished every ${ui.track} lesson.</b> ${ui.track === LV[2] ? 'Keep them fresh in Practice.' : `Ready for ${LV[LV.indexOf(ui.track) + 1]}?`}</p>` : ''}
  <p class="center"><button class="btn ghost" data-act="notation">How to read the moves</button></p></div></main>` + nav();
}
function practicePage() {
  const set = ui.scope === 'All' ? '' : ui.scope, d = due(set).length, ids = learned(set), n = ids.length, hard = ids.filter(x => !easy(x)).length;
  const soon = ids.map(id => S.cases[id].due).sort()[0], avg = ao5(S.solves);
  const row = (v, t, p, ok, why) => `<button class="mode" data-act="practice" data-v="${v}" ${ok ? '' : 'disabled'}><b>${t}</b><span>${ok ? p : why}</span></button>`;
  const when = soon === plus(1) ? 'tomorrow' : soon ? new Date(soon + 'T12:00').toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }) : '';
  return bar() + `<main><div class="col"><h1>Practice</h1>${seg('scope', [['All'], ...LV.map(v => [v])], ui.scope, 'Which level', 'sm')}
  <section class="due"><div><b class="big">${d}</b><p>${!n ? 'Nothing to review yet. Algorithms from your lessons come back here just before you forget them.' : d ? (d === 1 ? 'algorithm is' : 'algorithms are') + ' ready for review' : 'All caught up. The next review is ' + when + '.'}</p></div>${pip(n && !d ? 'cheer' : 'happy')}
  ${d ? `<button class="btn dark wide" data-act="practice" data-v="due">Review ${d > 10 ? '10 now' : 'now'}</button>` : !n ? `<a class="btn dark wide" href="#learn">Go to lessons</a>` : ''}</section>
  ${row('timer', 'Solve timer', S.solves.length ? plural(S.solves.length, 'solve') + (avg ? ', average of 5 is ' + clock(avg) : '') : 'A scramble, a clock and your averages', true)}
  ${row('weak', 'Weak spots', 'The algorithms you miss most', n > 0, 'Unlocks once you learn an algorithm')}
  ${row('sprint', 'Recognition sprint', '60 seconds, as many as you can' + (set && S.sprint[set] ? '. Best ' + S.sprint[set] : ''), n > 3, 'Unlocks once you know four algorithms')}
  ${row('cube', 'Cube drill', 'Set up, start the timer, solve from memory', hard > 0, 'Unlocks with the Intermediate lessons')}</div></main>` + nav();
}
function libGrid() {
  const q = ui.q.trim().toLowerCase().replace(/[\s,()]/g, ''), f = { All: () => 1, New: b => !b, Learning: b => b > 0 && b < 3, Solid: b => b > 2 }[ui.filter];
  const list = CASES.filter(k => k.lv === ui.lib && f(box(k.id)) && (!q || (label(k) + GROUPS[k.group]).toLowerCase().replace(/[\s,]/g, '').includes(q) || K(k.id).mv.join('').toLowerCase().includes(q)));
  const g = {}; list.forEach(k => (g[(k.set === 'LBL' || k.set === 'EO' ? '' : k.set + ': ') + GROUPS[k.group]] ??= []).push(k));
  const guide = ui.lib === LV[0] && !q && ui.filter === 'All' ? `<h2>The seven steps</h2>${steps(SEVEN)}` : '';
  return guide + Object.keys(g).sort((a, b) => ['F', 'Y', 'L', 'O', 'P'].indexOf(a[0]) - ['F', 'Y', 'L', 'O', 'P'].indexOf(b[0])).map(x => `<h2>${x}</h2><div class="grid">${g[x].map(k => `<button class="tile" data-act="case" data-v="${k.id}" aria-label="${label(k)}, ${lvl(box(k.id))}">${pic(K(k.id), { arrows: true })}<b>${k.lv === LV[0] || k.set === 'EO' || k.set === 'F2L' ? (k.set === 'F2L' ? k.name : `<small style="color:inherit">${k.name}</small>`) : k.name}</b>${pips(box(k.id))}</button>`).join('')}</div>`).join('') || guide || '<p class="center">Nothing matches. Try another filter or fewer moves.</p>';
}
const casesPage = () => bar() + `<main><div class="col wide"><h1>Cases</h1>${seg('lib', LV.map(v => [v]), ui.lib, 'Level', 'sm')}
  <input id="q" type="search" placeholder="Search a name, shape or moves" aria-label="Search cases" value="${esc(ui.q)}" autocomplete="off">${seg('filter', [['All'], ['New'], ['Learning'], ['Solid']], ui.filter, 'Progress')}<div id="lib">${libGrid()}</div></div></main>` + nav();
function casePage() {
  const k = K(ui.case), c = S.cases[k.id], own = !k.algs.includes(k.alg);
  const opt = (a, t) => `<button class="ver" data-act="ver" data-v="${esc(a)}" aria-pressed="${a === k.alg}"><span>${a.split(',').join(' ')}</span><small>${t}</small></button>`;
  return `<main class="case"><div class="col"><div class="bartop"><button class="x" data-act="case-close" aria-label="Back to cases">${ICON.close}</button><h1>${label(k)}</h1></div>
  <div class="pair">${pic(k, { arrows: true })}<p><b>${GROUPS[k.group]}</b><br>${cue(k)}</p></div>
  ${cubeBox(k)}${k.auf ? `<p class="center">Finish by lining up the top with ${k.auf}.</p>` : ''}
  <div class="nums"><div><b>${lvl(c?.box || 0)}</b>${pips(c?.box || 0)}</div><div><b>${c?.seen ? Math.round(100 * rate(k.id)) + '%' : '–'}</b>correct</div><div><b>${c?.best ? (c.best / 1000).toFixed(1) + ' s' : '–'}</b>best time</div></div>
  <button class="btn wide" data-act="drill">Practise this case</button>${c?.box ? '' : `<button class="btn ghost wide" data-act="know">I already know this one</button>`}
  <h2>Your version</h2><p>Lessons and reviews use the one you pick.</p>${k.algs.map((a, i) => opt(a, i ? 'Alternative' : 'Standard')).join('')}${own ? opt(k.alg, 'Yours') : ''}
  <label for="own">Use a different algorithm</label><div class="own"><input id="own" placeholder="R U R' U' …" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="btn" data-act="own">Check</button></div><p id="ownmsg" role="status">${esc(ui.msg)}</p></div></main>`;
}
function mePage() {
  const week = [-6, -5, -4, -3, -2, -1, 0].map(plus);
  const row = s => { const all = CASES.filter(k => k.lv === s), n = f => all.filter(k => f(box(k.id))).length, so = n(b => b > 2), le = n(b => b > 0 && b < 3); return `<p class="lab">${s}, ${count(s)} lessons</p><div class="prog" style="grid-template-columns:1fr"><span class="track two"><i style="width:${100 * so / all.length}%"></i><i class="b" style="width:${100 * le / all.length}%"></i></span><span style="grid-column:1">Algorithms: ${so} solid, ${le} learning, ${all.length - so - le} new</span></div>`; };
  return bar() + `<main><div class="col"><h1>${streak() ? streak() + '-day streak' : 'Your progress'}</h1>
  <div class="week">${week.map(d => { const x = S.days[d] || 0; return `<div><span class="day ${x >= S.set.goal ? 'full' : ''}"><i style="height:${Math.min(100, 100 * x / S.set.goal)}%"></i><b>${x || ''}</b></span>${new Date(d + 'T12:00').toLocaleDateString(undefined, { weekday: 'short' })}</div>`; }).join('')}</div>
  <p>${xpAll().toLocaleString()} XP in total. A tile fills when you reach your daily goal.</p>
  <h2>Levels</h2>${LV.map(row).join('')}
  <h2>Settings</h2><p class="lab">Daily goal, XP</p>${seg('goal', [['10'], ['30'], ['50'], ['100']], String(S.set.goal), 'Daily goal')}
  <button class="sw" role="switch" data-act="toggle" data-v="cube" aria-checked="${S.set.cube}"><span><b>Timed drills on my cube</b>Adds them to Intermediate and Advanced lessons</span><i></i></button>
  <button class="sw" role="switch" data-act="toggle" data-v="sound" aria-checked="${S.set.sound}"><span><b>Sounds</b>A tone for right and wrong answers</span><i></i></button>
  ${matchMedia('(display-mode: standalone)').matches || navigator.standalone ? '' : `<h2>Put it on your phone</h2>${install ? '<button class="btn" data-act="install">Install the app</button>' : `<p>${/iPhone|iPad/.test(navigator.userAgent) ? 'In Safari, tap Share, then Add to Home Screen.' : 'Open this page in your phone browser, then choose Add to Home Screen from its menu.'} It then opens full screen and works offline.</p>`}`}
  <h2>Your data</h2><p>${full ? 'This browser is not letting the app save. Copy a backup before you close it.' : 'Everything stays on this device. Copy a backup to move it to another one.'}</p><button class="btn ghost" data-act="copy">Copy a backup</button>
  <label for="restore">Restore from a backup</label><div class="own"><input id="restore" placeholder="Paste the backup here" autocomplete="off"><button class="btn" data-act="restore">Restore</button></div><p id="datamsg" role="status">${esc(ui.msg)}</p>
  ${ui.ask === 'reset' ? `<div class="danger"><b>Erase all progress on this device?</b><div class="own"><button class="btn red" data-act="reset-yes">Erase everything</button><button class="btn ghost" data-act="reset-no">Keep it</button></div></div>` : `<button class="btn ghost" data-act="reset">Erase my progress</button>`}</div></main>` + nav();
}
function sheetHTML() {
  if (!sheet) return '';
  let h;
  if (sheet.levels) h = `<h2>Which level am I?</h2><div class="lvs">${LV.map(v => `<div><h3>${v}: ${LEVELS[v].method}</h3><p><b>Start here if:</b> ${LEVELS[v].pick}</p><p>${LEVELS[v].about} ${LEVELS[v].time}</p><button class="btn ${v === ui.track ? '' : 'ghost'} wide" data-act="level" data-v="${v}">Go to ${v}</button></div>`).join('')}</div>`;
  else if (sheet.lesson) {
    const l = LS[sheet.lesson], done = S.lessons[l.id], quizzes = l.test || l.cases.length || [...l.pre, ...l.post].filter(isQ).length > 1;
    h = `<h2>${titleOf(l)}</h2><div class="minis">${l.cases.length ? l.cases.slice(0, 8).map(c => pic(K(c), { arrows: true })).join('') : l.test ? '' : lessonPic(l)}</div>
    <p>${l.test ? 'Questions and algorithms from this whole unit. Score 80% to pass. Passing also marks its lessons as done.' : done ? 'You have done this lesson. Run it again to refresh it.' : l.cases.length ? 'See each case solved, build its algorithm, then recall it.' : 'Short explanations and a few questions' + ([...l.pre, ...l.post].some(d => d.d) ? ', then something to try on your own cube.' : '.')}</p>
    <button class="btn wide" data-act="start" data-v="${l.id}">${l.test ? 'Take the checkpoint' : done ? 'Do it again' : 'Start lesson'}</button>${l.test || done || !quizzes ? '' : `<button class="btn ghost wide" data-act="testout" data-v="${l.id}">I know this, test me</button>`}`;
  } else if (sheet.quit) h = `<h2>Leave this ${ses.kind === 'lesson' ? 'lesson' : 'session'}?</h2><p>${ses.kind === 'lesson' ? 'A lesson counts only when you finish it.' : 'What you have already completed stays counted.'}</p><button class="btn wide" data-act="close">Keep going</button><button class="btn ghost wide" data-act="quit-yes">Leave</button>`;
  else {
    const N = [['R', 'Right'], ['L', 'Left'], ['U', 'Top'], ['D', 'Bottom'], ['F', 'Front'], ['B', 'Back'], ['M', 'Middle, follows L'], ['S', 'Slice, follows F'], ['r', 'Right two layers'], ['f', 'Front two layers'], ['x', 'Whole cube, like R'], ['y', 'Whole cube, like U']];
    h = `<h2>How to read the moves</h2><p>A letter is a quarter turn clockwise, as if you were facing that side. <b>R'</b> turns it back the other way and <b>R2</b> turns it twice. Tap one to see it.${ui.track === LV[0] ? ' Beginner lessons only need the first six.' : ''}</p>
    <div class="stage small"><canvas id="cube" aria-label="3D cube"></canvas></div>${seg('mod', [['', 'R'], ["'", "R'"], ['2', 'R2']], sheet.mod, 'Turn')}
    <div class="moves">${N.map(([m, t]) => `<button data-act="demo" data-v="${m}" aria-pressed="${m === sheet.mv}"><b>${m}${sheet.mod}</b>${t}</button>`).join('')}</div>`;
  }
  return `<div class="shade" data-act="close"></div><div class="sheet" role="dialog" aria-modal="true" tabindex="-1"><div class="col">${sheet.quit ? '' : `<button class="x" data-act="close" aria-label="Close">${ICON.close}</button>`}${h}</div></div>`;
}

const KEYS = ['R', 'U', 'F', 'L', 'D', 'B', 'r', 'f', 'l', 'M', 'S', 'x', 'y'];
// Beginners get the six plain sides, unless their own version of an algorithm needs more
const keysFor = k => k.lv === LV[0] && k.mv.every(m => /[RUFLDB]/.test(m[0])) ? KEYS.slice(0, 6) : KEYS;
const chunksOf = a => a.split(',').map(x => C.parse(x));
// the position a card's 3D cube starts in
function scene(d) {
  const mv = C.parse(d.alg);
  return { mv, chunks: chunksOf(d.alg), st: G.paint(d.solved ? G.IDS : G.before(mv, C.parse(d.from || '')), d.m) };
}
function cardHTML(s) {
  const d = LS[s.l][s.part][s.c], ask = ses.phase === 'ask';
  if (s.t === 'info') return `<div class="info"><h1>${d.h}</h1><p>${d.p}</p>${d.list ? steps(d.list) : ''}${d.alg ? cubeBox({ chunks: scene(d).chunks }) : ''}</div>`;
  if (s.t === 'do') return `<div class="info"><span class="tag">On your cube</span><h1>${d.d}</h1>${pip(ask ? 'happy' : 'cheer')}<p style="margin-top:14px">${d.p}</p><details class="tips"><summary>Stuck? Show tips</summary><ul>${d.tips.map(t => `<li>${t}</li>`).join('')}</ul></details></div>`;
  const mark = (v, good) => ask ? '' : v === good ? 'good' : v === s.sel ? 'bad' : 'dim';
  if (s.t === 'move') return `<h1>Which move was that?</h1><div class="stage"><canvas id="cube" aria-label="3D cube making one turn"></canvas></div><p class="center" style="margin:12px 0"><button class="btn ghost" data-act="again">Show it again</button></p><div class="opts four">${s.opts.map(o => `<button data-act="sel" data-v="${o}" aria-pressed="${s.sel === o}" class="${mark(o, s.mv)}"><b>${o}</b></button>`).join('')}</div>`;
  return `<h1>${d.q}</h1><div class="opts say4">${s.opts.map(o => `<button data-act="sel" data-v="${o}" aria-pressed="${s.sel === String(o)}" class="${mark(String(o), '0')}">${d.o[o]}</button>`).join('')}</div>`;
}
function stepHTML(s) {
  if (!s.id) return cardHTML(s);
  const k = K(s.id), ask = ses.phase === 'ask', tag = s.old ? '<span class="tag">From an earlier lesson</span>' : '', ang = s.turn ? '<p class="hint">It may be turned to another angle.</p>' : '';
  const cls = id => ask ? '' : id === s.id ? 'good' : id === s.sel ? 'bad' : 'dim';
  const bank = () => `<div class="bank">${s.opts.map((o, i) => `<button class="tl" data-act="put" data-v="${i}" ${s.ans.includes(i) ? 'disabled' : ''}>${o}</button>`).join('')}</div>`;
  const hero = (c, o) => `<div class="hero ${c}">${pic(k, o)}</div>`;
  if (s.t === 'teach') return `<span class="tag">New ${k.lv === LV[0] ? 'algorithm' : 'case'}</span><h1>${label(k)}</h1><div class="pair">${pic(k, { arrows: true })}<p>${cue(k)}${k.set === 'PLL' ? ' Arrows show where pieces need to go.' : ''}</p></div>${cubeBox(k)}${k.auf ? `<p class="center">Finish by lining up the top with ${k.auf}.</p>` : ''}<p class="hint">Follow along on your cube a few times. Tap a move to jump to it.</p>`;
  if (s.t === 'alg') return `${tag}<h1>Which algorithm fits here?</h1>${hero('', { turn: s.turn })}${ang}<div class="opts">${s.opts.map(o => `<button data-act="sel" data-v="${o}" aria-pressed="${s.sel === o}" class="${cls(o)}">${algHTML(K(o))}</button>`).join('')}</div>`;
  if (s.t === 'name') return `${tag}<h1>Which perm is this?</h1>${hero('', { turn: s.turn })}${ang}<div class="opts four">${s.opts.map(o => `<button data-act="sel" data-v="${o}" aria-pressed="${s.sel === o}" class="${cls(o)}"><b>${BY[o].name}</b></button>`).join('')}</div>`;
  if (s.t === 'case') return `${tag}<h1>When do you use this?</h1><div class="say">${algHTML(k)}</div><div class="opts four pics">${s.opts.map(o => `<button data-act="sel" data-v="${o}" aria-pressed="${s.sel === o}" class="${cls(o)}">${pic(K(o))}</button>`).join('')}</div>`;
  if (s.t === 'build') return `${tag}<h1>Build the algorithm</h1>${hero('sm')}<div class="line">${s.ans.map((o, i) => `<button class="tl" data-act="unput" data-v="${i}">${s.opts[o]}</button>`).join('') || '<span class="hint">Tap the pieces in order</span>'}</div>${bank()}`;
  if (s.t === 'gap') return `${tag}<h1>Fill in the missing moves</h1>${hero('sm')}<div class="line gap">${k.mv.map((m, i) => { const g = s.gaps.indexOf(i); if (g < 0) return `<span>${m}</span>`; const o = s.ans[g]; return `<button class="slot ${o === undefined ? (g === s.ans.length ? 'cur' : '') : 'set'}" data-act="unput" data-v="${g}" aria-label="Blank ${g + 1}">${o === undefined ? '' : s.opts[o]}</button>`; }).join('')}</div>${bank()}`;
  if (s.t === 'type') return `${tag}<h1>${k.lv === LV[0] ? k.name + ', from memory' : 'Solve it from memory'}</h1>${hero('sm')}<div class="line typed" aria-live="polite">${s.ans.map(m => `<span>${m}</span>`).join('') || '<span class="hint">Any algorithm that works is accepted</span>'}</div>
    ${ask ? `<div class="keys ${keysFor(k).length < 7 ? 'six' : ''}">${keysFor(k).map(m => `<button data-act="key" data-v="${m}">${m}</button>`).join('')}<button class="mod" data-act="key" data-v="'" aria-label="Prime, the other way">'</button><button class="mod" data-act="key" data-v="2" aria-label="Twice">2</button><button class="mod" data-act="key" data-v="del" aria-label="Delete">${ICON.del}</button></div>` : ''}`;
  if (s.ph === 'setup') return `${tag}<h1>Get your cube</h1><p>From a solved cube, yellow on top and ${k.set === 'F2L' ? 'blue' : 'any side'} in front, do this setup. Going slowly is fine.</p><div class="say setup"><span class="alg">${C.inv(k.full).join(' ')}</span></div>${hero('')}<p class="hint">${k.set === 'F2L' ? 'This pair should now look like the picture.' : k.set === 'EO' ? 'The yellow edges should now look like this.' : 'The top should now look like this.'}</p>`;
  if (s.ph === 'run') return `<h1>Solve it</h1>${hero('')}<div class="clock" id="clock">0.0</div>`;
  return `<h1>${s.ms ? (s.ms / 1000).toFixed(1) + ' seconds' : 'Here it is'}</h1>${hero('sm')}<div class="say">${algHTML(k)}</div>${k.auf ? `<p class="center">Finish by lining up the top with ${k.auf}.</p>` : ''}${S.cases[k.id]?.best ? `<p class="center">Your best is ${(S.cases[k.id].best / 1000).toFixed(1)} s</p>` : ''}${ask ? '<h2 class="center">How did it go?</h2>' : ''}`;
}
const ready = s => s.t === 'build' ? s.ans.length > 1 : s.t === 'gap' ? s.ans.length === s.gaps.length : s.t === 'type' ? s.ans.length > 0 : s.sel !== undefined;
function footHTML(s) {
  const k = s.id && K(s.id), d = s.l && LS[s.l][s.part][s.c], why = d?.why || '';
  if (ses.phase === 'right') return `<div class="foot good" role="status"><div class="col"><b>${pick(k ? ['Correct', 'Nice turning', 'That solves it'] : ['Correct', "That's right", 'Exactly'])}</b>${why || ses.msg ? `<p>${why || esc(ses.msg)}</p>` : ''}<button class="btn green wide" data-act="next" id="main">Continue</button></div></div>`;
  if (ses.phase === 'wrong') {
    const head = !k ? (s.t === 'move' ? 'That was ' + s.mv : 'Not quite') : s.t === 'case' ? 'It is for: ' + label(k) : 'The answer is ' + (s.t === 'name' ? label(k) : '');
    const body = !k ? (s.t === 'move' ? '' : `<p>${d.o[0]}. ${why}</p>`) : s.t === 'case' || s.t === 'name' ? '' : `<p>${algHTML(k)}</p>`;
    return `<div class="foot bad" role="status"><div class="col"><b>${head}</b>${body}<p>${ses.kind === 'test' ? '' : 'You will see it again before the end.'}</p><button class="btn red wide" data-act="next" id="main">Continue</button></div></div>`;
  }
  let b;
  if (s.t === 'teach' || s.t === 'info') b = `<button class="btn wide" data-act="next" id="main">Got it</button>`;
  else if (s.t === 'do') b = `<button class="btn wide" data-act="next" id="main">Done, it worked</button><button class="btn text wide" data-act="next">I'll try it later</button>`;
  else if (s.t === 'cube') b = s.ph === 'setup' ? `<button class="btn wide tall" data-act="cube-go" data-hold id="main"><span class="holdtext">Hold, then let go to start</span></button><button class="btn text wide" data-act="no-cube">I don't have a cube right now</button>`
    : s.ph === 'run' ? `<button class="btn red wide tall" data-act="cube-stop" data-stop id="main">Touch to stop</button><button class="btn text wide" data-act="cube-give">Show me the algorithm</button>`
    : `<div class="three"><button class="btn red" data-act="grade" data-v="0">Forgot</button><button class="btn yel" data-act="grade" data-v="1">Slow</button><button class="btn green" data-act="grade" data-v="2">Got it</button></div>`;
  else b = `<button class="btn wide" data-act="check" id="main" ${ready(s) ? '' : 'disabled'}>Check</button>${s.t === 'type' ? '<button class="btn text wide" data-act="giveup">I don\'t remember</button>' : ''}`;
  return `<div class="foot"><div class="col">${b}</div></div>`;
}
function sessionPage() {
  if (ses.over) return overPage();
  const s = cur(), sp = ses.kind === 'sprint', done = ses.i + (ses.phase !== 'ask' ? 1 : 0), pc = sp ? 100 * Math.max(0, ses.ends - Date.now()) / 60000 : 100 * done / ses.steps.length;
  return `<header class="run"><div class="col"><button class="x" data-act="quit" aria-label="Leave">${ICON.close}</button><span class="track" role="progressbar" aria-label="Progress" aria-valuenow="${Math.round(pc)}"><i id="bar" style="width:${pc}%"></i></span>${sp ? `<b><span id="left">${Math.ceil((ses.ends - Date.now()) / 1000)}</span> s, ${ses.score} right</b>` : ''}</div></header>
  <main class="q"><div class="col">${stepHTML(s)}</div></main>${sp ? '' : footHTML(s)}`;
}
function overPage() {
  const o = ses.over, ids = Object.keys(ses.res), qs = ses.ok + ses.bad;
  const head = o.sprint ? plural(ses.score, 'case') + ' in 60 seconds' : ses.kind === 'lesson' ? 'Lesson complete' : ses.kind === 'test' ? (o.pass ? 'Passed' : 'Not quite yet') : 'Review complete';
  const sub = o.sprint ? (o.best ? 'A new personal best.' : ses.miss ? 'You missed ' + ses.miss + '.' : ses.score ? 'No mistakes.' : '') : ses.kind === 'test' && !o.pass ? 'You need 80% to pass. Go over the lessons once more and try again.' : o.goal ? 'You reached your daily goal.' : ses.kind === 'lesson' && ids.length ? 'These come back for review tomorrow.' : '';
  return `<main class="over"><div class="col">${pip(o.pass === false ? 'sad' : 'cheer')}<h1>${head}</h1><p>${sub}</p>
  <div class="nums"><div><b>+${o.xp}</b>XP</div>${o.sprint ? '' : `${qs ? `<div><b>${o.acc}%</b>correct</div>` : ''}<div><b>${Math.floor(o.secs / 60)}:${String(o.secs % 60).padStart(2, '0')}</b>time</div>`}<div><b>${streak()}</b>day streak</div></div>
  ${o.sprint ? '' : `<div class="grid">${ids.map(id => `<div class="tile flat ${ses.res[id].bad ? 'miss' : ''}">${pic(K(id))}<b>${flat(BY[id]) && BY[id].set !== 'EO' || BY[id].set === 'F2L' ? BY[id].name : `<small style="color:inherit">${BY[id].name}</small>`}</b>${ses.res[id].bad ? '<small>Missed</small>' : pips(box(id))}</div>`).join('')}</div>`}</div></main>
  <div class="foot"><div class="col"><button class="btn wide" data-act="end" id="main">Continue</button></div></div>`;
}

/* ---------- drawing and events ---------- */
const FIELD = { Beginner: 'OLL', Intermediate: 'PLL', Advanced: 'ADV' };
function render() {
  const a = document.activeElement, was = a?.dataset?.act ? `[data-act="${a.dataset.act}"][data-v="${CSS.escape(a.dataset.v || '')}"]` : a?.id ? '#' + a.id : '';
  players.forEach(p => p.stop()); players = [];
  document.body.dataset.track = FIELD[ses ? ses.lv : ui.case ? BY[ui.case].lv : ui.track]; document.body.dataset.at = ses ? 'run' : ui.case ? 'case' : ui.timer ? 'timer' : ui.tab;
  $('#app').innerHTML = (ses ? sessionPage() : ui.case ? casePage() : ui.timer ? timerPage() : { learn: learnPage, practice: practicePage, cases: casesPage, me: mePage }[ui.tab]()) + sheetHTML();
  document.body.classList.toggle('lock', !!sheet);
  const s = ses && !ses.over && cur(), id = s ? s.t === 'teach' && s.id : ui.case;
  if (sheet && 'mv' in sheet) mountCube([sheet.mv + sheet.mod], C.solved());
  else if (id) mountCube(K(id).full, K(id).st);
  else if (s && s.t === 'info') { const d = LS[s.l][s.part][s.c]; if (d.alg) { const c = scene(d); mountCube(c.mv, c.st); } }
  else if (s && s.t === 'move') { mountCube([s.mv], C.solved()); if (!s.shown) { s.shown = 1; players[0]?.play(); } }
  const run = s && s.t === 'cube' && s.ph === 'run' ? s : !ses && ui.timer?.ph === 'run' ? ui.timer : null;
  if (run) { const go = () => { const c = $('#clock'); if (!c || run.ph !== 'run') return; c.textContent = clock(Date.now() - run.t0); requestAnimationFrame(go); }; go(); }
  const f = was && $(was); (f && !f.disabled ? f : sheet ? $('.sheet') : null)?.focus({ preventScroll: true });
}
const cur = () => ses.steps[ses.i];
const setLevel = v => { ui.track = ui.lib = v; try { localStorage.setItem(KEY + '-level', v); } catch (e) {} };
const A = {
  track: setLevel, level: v => { setLevel(v); sheet = null; ui.timer = null; ui.tab = 'learn'; if (location.hash !== '#learn') location.hash = 'learn'; }, levels: () => sheet = { levels: 1 },
  scope: v => ui.scope = v, lib: v => ui.lib = v, filter: v => ui.filter = v,
  lesson: v => sheet = { lesson: v }, notation: () => sheet = { mv: 'R', mod: '' }, close: () => sheet = null,
  mod: v => sheet.mod = v, demo: v => { sheet.mv = v; }, again: () => { players[0]?.seek(0); players[0]?.play(); return 0; },
  start: v => { startLesson(v); return 0; }, testout: v => { startLesson(v, 'test'); return 0; }, practice: v => { startPractice(v); return 0; },
  case: v => { ui.case = v; ui.msg = ''; ui.y = scrollY; }, 'case-close': () => { ui.case = null; ui.msg = ''; },
  tap: () => {
    const t = ui.timer;
    if (t.ph === 'run') { t.ms = Date.now() - t.t0; t.ph = 'done'; t.scr = scramble(); if (solvesOn(day()) < SOLVE_CAP) S.days[day()] = xpToday() + SOLVE_XP; S.solves.push({ ms: t.ms, at: Date.now(), lv: ui.track }); S.solves = S.solves.slice(-300); save(); }
    else { t.ph = 'run'; t.t0 = Date.now(); }
  },
  'new-scr': () => { ui.timer = { ph: 'idle', scr: scramble() }; }, 'undo-solve': () => {
    const d = day(new Date(S.solves.at(-1)?.at || 0));
    if (S.solves.length && solvesOn(d) <= SOLVE_CAP) S.days[d] = Math.max(0, (S.days[d] || 0) - SOLVE_XP);
    S.solves.pop(); if (ui.timer.ph === 'done') ui.timer.ph = 'idle'; save(); }, 'timer-close': () => { ui.timer = null; },
  drill: () => { begin('review', label(BY[ui.case]), ['gap', 'build', 'type', ...(S.set.cube && !easy(ui.case) ? ['cube'] : [])].map(t => step(t, ui.case)), { lv: BY[ui.case].lv }); return 0; },
  know: () => { put(ui.case, 3); clearKnown(); save(); },
  ver: v => { S.algs[ui.case] = { a: v === BY[ui.case].algs[0] ? '' : v, at: Date.now() }; delete byCache[ui.case]; ui.msg = 'Saved. The picture now shows how to hold the cube for this version.'; save(); },
  own: () => {
    const k = K(ui.case), raw = $('#own').value, mv = C.parse(raw), say = t => { $('#ownmsg').textContent = t; return 0; };
    if (!mv) return say("That has something I can't read. Use letters like R, U', F2, r or M.");
    if (!mv.length) return say('Type an algorithm first.');
    if (mv.length > 40) return say('That is longer than 40 moves.');
    if (G.solves(k.ids, mv, k.goal) === null) return say('That does not solve this case. Check for a missing or extra move.');
    // keep the learner's own brackets as finger-trick groups
    const g = /[()]/.test(raw) ? raw.split(/[()]+/).map(x => C.parse(x) || []).filter(x => x.length).map(x => x.join(' ')).join(', ') : mv.join(' ');
    return A.ver(C.parse(g) && sameMoves(C.parse(g), mv) ? g : mv.join(' '));
  },
  goal: v => { S.set.goal = +v; S.set.at = Date.now(); save(); }, toggle: v => { S.set[v] = !S.set[v]; S.set.at = Date.now(); save(); },
  install: () => { install?.prompt(); install = null; },
  copy: async () => { const t = JSON.stringify({ app: 'cube-school', ...S }); try { await navigator.clipboard.writeText(t); $('#datamsg').textContent = 'Backup copied. Paste it somewhere safe.'; } catch (e) { $('#restore').value = t; $('#restore').select(); $('#datamsg').textContent = 'Copying was blocked. The backup is in the box above, so select and copy it.'; } return 0; },
  restore: () => {
    let x; try { x = JSON.parse($('#restore').value); } catch (e) {}
    if (x?.app !== 'cube-school') { $('#datamsg').textContent = "That isn't a Cube School backup. Paste the whole text you copied."; return 0; }
    const b = clean(x); b.epoch = S.epoch; S = merge(S, b); byCache = {}; ui.msg = 'Restored ' + plural(Object.keys(S.lessons).length, 'lesson') + ' and ' + plural(learned().length, 'algorithm') + '.'; save();
  },
  reset: () => ui.ask = 'reset', 'reset-no': () => ui.ask = '', 'reset-yes': () => { S = { ...fresh(Date.now()), set: S.set }; byCache = {}; ui.ask = ''; ui.msg = 'Progress erased.'; save(); },
  quit: () => { sheet = { quit: true }; if (ses.kind === 'sprint') { ses = null; sheet = null; } },
  'quit-yes': () => { ses.quit = true; settle(); if (ses.kind !== 'lesson' && ses.ok) S.days[day()] = xpToday() + ses.ok; save(); ses = null; sheet = null; },
  end: () => { ses = null; }, next: () => { advance(); return 0; }, check: () => { check(); return 0; },
  sel: v => { if (ses.phase !== 'ask') return 0; cur().sel = v; if (ses.kind === 'sprint') { answer(v === cur().id); return 0; } },
  put: v => { const s = cur(); if (ses.phase !== 'ask' || s.ans.includes(+v) || (s.t === 'gap' && s.ans.length >= s.gaps.length)) return 0; s.ans.push(+v); },
  unput: v => { const s = cur(); if (ses.phase !== 'ask' || +v >= s.ans.length) return 0; s.ans.splice(+v, s.t === 'gap' ? 99 : 1); },
  key: v => {
    const s = cur(), a = s.ans, n = a.length - 1; if (ses.phase !== 'ask') return 0;
    if (v === 'del') a.pop();
    else if (v === "'") { if (n < 0) return 0; a[n] = a[n][1] === "'" ? a[n][0] : a[n][0] + "'"; }
    else if (v === '2') { if (n < 0) return 0; a[n] = a[n][1] === '2' ? a[n][0] : a[n][0] + '2'; }
    else if (a.length < 40) a.push(v);
  },
  giveup: () => { answer(false); return 0; },
  'cube-go': () => { const s = cur(); s.ph = 'run'; s.t0 = Date.now(); }, 'cube-stop': () => { const s = cur(); s.ms = Date.now() - s.t0; s.ph = 'grade'; }, 'cube-give': () => { const s = cur(); s.ms = 0; s.ph = 'grade'; },
  'no-cube': () => { ses.steps = ses.steps.map((s, i) => i >= ses.i && s.t === 'cube' ? step('type', s.id) : s); },
  grade: v => { const s = cur(); if (v === '2' && s.ms) { const c = S.cases[s.id]; if (c && (!c.best || s.ms < c.best)) c.best = s.ms; if (!c) (ses.res[s.id] ??= { ok: 0, bad: 0 }).ms = s.ms; } answer(v !== '0', v === '1' ? 'Slow counts. It will come back sooner.' : '', v === '1'); return 0; },
  seek: v => { players[0]?.seek(+v); return 0; }, 'cube-play': () => { players[0]?.play(); return 0; }, 'cube-next': () => { players[0]?.step(1); return 0; }, 'cube-back': () => { players[0]?.step(-1); return 0; }, 'cube-reset': () => { players[0]?.seek(0); return 0; },
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
  const act = b.dataset.act, y = scrollY;
  if (A[act](b.dataset.v) === 0) return;
  if (['case', 'end', 'quit-yes', 'timer-close', 'level'].includes(act)) { render(); scrollTo(0, 0); }
  else { render(); scrollTo(0, act === 'case-close' ? ui.y || 0 : y); }
  if (act === 'demo' || act === 'mod') players[0]?.play();
  if (act === 'end' || act === 'quit-yes') $('.path .now')?.scrollIntoView({ block: 'center' });
});
document.addEventListener('input', e => { if (e.target.id === 'q') { ui.q = e.target.value; $('#lib').innerHTML = libGrid(); } });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && sheet) { sheet = null; return render(); }
  if (/INPUT/.test(e.target.tagName)) { if (e.key === 'Enter') { const b = e.target.parentElement.querySelector('[data-act]'); b?.click(); } return; }
  if (!ses && ui.timer && e.key === 'Enter' && e.target.tagName !== 'BUTTON') { e.preventDefault(); A.tap(); return render(); }
  if (!ses || sheet || e.ctrlKey || e.metaKey || e.altKey) return;
  const s = !ses.over && cur();
  if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') { e.preventDefault(); const m = $('#main'); if (m && !m.disabled) m.click(); return; }
  if (s?.t === 'type' && ses.phase === 'ask') { const k = e.key === 'Backspace' ? 'del' : e.key; if (keysFor(K(s.id)).includes(k) || ["'", '2', 'del'].includes(k)) { e.preventDefault(); A.key(k); render(); } }
});
holdTimer({
  isRunning: () => !sheet && (ses ? !ses.over && cur().t === 'cube' && cur().ph === 'run' : ui.timer?.ph === 'run'),
  start: () => { ses ? A['cube-go']() : A.tap(); render(); scrollTo(0, 0); }, stop: () => { ses ? A['cube-stop']() : A.tap(); render(); },
});
function route() { const h = location.hash.slice(1); if (['learn', 'practice', 'cases', 'me'].includes(h)) { ui.tab = h; ui.case = ui.timer = null; ui.ask = ui.msg = ''; } if (!ses) { sheet = null; render(); scrollTo(0, 0); } }
addEventListener('hashchange', route);
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => players.forEach(p => p.draw()));

const LIVE = KEY + '-session';
const keep = () => { try { ses && !ses.over && ses.kind !== 'sprint' ? localStorage.setItem(LIVE, JSON.stringify({ at: Date.now(), ses })) : localStorage.removeItem(LIVE); } catch (e) {} };
addEventListener('pagehide', keep);
document.addEventListener('visibilitychange', () => document.hidden && keep());
try {
  const d = JSON.parse(localStorage.getItem(LIVE));
  if (d && Date.now() - d.at < 6 * 36e5 && LV.includes(d.ses.lv) && d.ses.steps.every(s => s.id ? BY[s.id] : LS[s.l]?.[s.part]?.[s.c])) { ses = d.ses; const s = ses.steps[ses.i]; if (s.ph === 'run') s.ph = 'setup'; s.shown = 0; }
} catch (e) {}
let install = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); install = e; if (!ses && ui.tab === 'me') render(); });
addEventListener('appinstalled', () => { install = null; if (!ses) render(); });
navigator.storage?.persist?.().catch(() => {});
if ('serviceWorker' in navigator && location.protocol === 'https:' || location.hostname === 'localhost') navigator.serviceWorker?.register('sw.js').catch(() => {});
route(); if (ses) render();
if (!ses && ui.tab === 'learn' && xpAll()) $('.path .now')?.scrollIntoView({ block: 'center' });
}
