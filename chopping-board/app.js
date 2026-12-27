{
const { LIST, WOODS, SCALES, LIMITS, build, num, groups } = BOARDS;
const $ = id => document.getElementById(id), KEY = 'chopping-board';
const TONE = { // base, grain line, light
  maple: ['#e9cfa0', '#b98f56', '#f6e4c0'],
  cherry: ['#bd6d3f', '#7f3d1d', '#d58c5b'],
  walnut: ['#64412c', '#341d10', '#83593e'],
};
const DIMS = [['W', 'Width'], ['L', 'Length'], ['H', 'Height']];
const FRESH = { W: 450, L: 300, H: 40, scale: 'medium', id: 'basket', woods: {} };

const S = { ...FRESH, woods: {} };
try {
  const d = JSON.parse(localStorage.getItem(KEY)) || {};
  for (const [k] of DIMS) if (Number.isFinite(d[k])) S[k] = Math.min(LIMITS[k][1], Math.max(LIMITS[k][0], d[k]));
  if (Object.hasOwn(SCALES, d.scale)) S.scale = d.scale;
  if (LIST.some(x => x.id === d.id)) S.id = d.id;
  for (const x of LIST) for (const r in x.roles) if (Object.hasOwn(WOODS, d.woods?.[x.id]?.[r])) (S.woods[x.id] ||= {})[r] = d.woods[x.id][r];
} catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const make = (id = S.id, o = S) => build(id, { ...o, woods: S.woods[id] });

// ---- drawing the board ----
const rnd = n => { let s = n * 7919 + 13; return () => (s = (s * 16807 + 11) % 2147483647) / 2147483647; };
const trace = (c, p) => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };
const box = p => { const x = p.map(q => q[0]), y = p.map(q => q[1]); return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]; };

function timber(c, p, wood, grain, seed, px) { // px = mm per screen pixel
  const [base, dark, light] = TONE[wood], r = rnd(seed + 1), [x0, y0, x1, y1] = box(p), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Math.hypot(x1 - x0, y1 - y0) / 2 + 1;
  c.save(); trace(c, p); c.fillStyle = base; c.fill(); c.strokeStyle = base; c.lineWidth = px * .7; c.stroke(); c.clip();
  c.globalAlpha = r() * .3; c.fillStyle = r() < .5 ? dark : light; c.globalAlpha *= c.fillStyle === dark ? .6 : 1; c.fillRect(x0, y0, x1 - x0, y1 - y0);
  c.strokeStyle = dark;
  if (grain === 'end') { // growth rings seen end on
    const a = r() * 7, d = R * (1.1 + r() * 2), ox = cx + Math.cos(a) * d, oy = cy + Math.sin(a) * d, step = Math.max(2.4, px * 3);
    for (let q = d - R; q < d + R; q += step * (.6 + r() * .8)) { c.globalAlpha = .12 + r() * .25; c.lineWidth = .5 + r() * .7; c.beginPath(); c.arc(ox, oy, Math.max(q, .1), 0, 7); c.stroke(); }
  } else {
    c.translate(cx, cy); c.rotate(grain * Math.PI / 180);
    const amp = 1 + r() * 2.5, len = 90 + r() * 120, ph = r() * 7, h = grain ? R : (y1 - y0) / 2 + 3, step = Math.max(2.6, px * 3);
    for (let y = -h; y < h; y += step * (.5 + r())) {
      c.globalAlpha = .1 + r() * .28; c.lineWidth = .4 + r() * .9; c.beginPath();
      for (let x = -R; x <= R + 12; x += 12) c.lineTo(x, y + Math.sin(x / len + ph) * amp + Math.sin(x / 31 + y) * .4);
      c.stroke();
    }
  }
  c.restore();
}
function face(c, b, px) {
  for (const q of b.pieces) timber(c, q.p, q.wood, q.g, q.n, px);
  c.strokeStyle = '#1d0f0733'; c.lineWidth = px * .8;
  for (const q of b.pieces) { trace(c, q.p); c.stroke(); }
}
const rounded = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };

function sheet(cv) {
  const w = cv.clientWidth, h = cv.clientHeight, d = Math.min(3, devicePixelRatio || 1);
  cv.width = w * d; cv.height = h * d;
  const c = cv.getContext('2d'); c.scale(d, d);
  return [c, w, h];
}
function solid(c, b, x, y, k) { // board from above, with its front edge below
  c.save(); c.translate(x, y); c.scale(k, k);
  c.fillStyle = '#0a1a3566'; rounded(c, 10, 12, b.W, b.L + b.H, 8); c.fill();
  c.save(); rounded(c, 0, 0, b.W, b.L + b.H, 7); c.clip();
  face(c, b, 1 / k);
  for (const q of b.pieces) {
    const xs = q.p.filter(v => v[1] > b.L - .05).map(v => v[0]);
    if (xs.length < 2) continue;
    const l = Math.min(...xs), r = Math.max(...xs), p = [[l, b.L], [r, b.L], [r, b.L + b.H], [l, b.L + b.H]];
    timber(c, p, q.wood, q.g === 'end' ? 90 : 0, q.n + 500, 1 / k);
  }
  const g = c.createLinearGradient(0, b.L, 0, b.L + b.H);
  g.addColorStop(0, '#0000001a'); g.addColorStop(1, '#00000075'); c.fillStyle = g; c.fillRect(0, b.L, b.W, b.H);
  c.fillStyle = '#ffffff80'; c.fillRect(0, b.L - .8, b.W, 1.6);
  c.restore(); c.restore();
}
function hero(b) {
  const cv = $('view'), [c, w, h] = sheet(cv);
  if (!w) return;
  // zoom part of the way to the board, so bigger boards still look bigger
  const k = Math.min((w - 88) / (b.W * .6 + 240), (h - 54) / ((b.L + b.H) * .6 + 184));
  const x = (w - b.W * k - 44) / 2 + 44, y = (h - (b.L + b.H) * k - 34) / 2 + 34, X = x + b.W * k, Y = y + b.L * k, Z = Y + b.H * k;
  solid(c, b, x, y, k);
  c.strokeStyle = c.fillStyle = '#fff'; c.lineWidth = 1.5; c.font = '650 15px Archivo,system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  const rule = (x1, y1, x2, y2, t) => {
    const v = x1 === x2, mx = (x1 + x2) / 2, my = (y1 + y2) / 2, tw = c.measureText(t).width + 12;
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
    for (const [px, py] of [[x1, y1], [x2, y2]]) v ? (c.moveTo(px - 5, py), c.lineTo(px + 5, py)) : (c.moveTo(px, py - 5), c.lineTo(px, py + 5));
    c.stroke(); c.save(); c.translate(mx, my); if (v) c.rotate(-Math.PI / 2);
    c.fillStyle = '#234a86'; c.fillRect(-tw / 2, -10, tw, 20); c.fillStyle = '#fff'; c.fillText(t, 0, 1); c.restore();
  };
  rule(x, y - 18, X, y - 18, `${num(b.W / 10)} cm`);
  rule(x - 18, y, x - 18, Y, `${num(b.L / 10)} cm`);
  c.beginPath(); c.moveTo(X + 8, Y); c.lineTo(X + 14, Y); c.lineTo(X + 14, Z); c.lineTo(X + 8, Z); c.stroke();
  c.textAlign = 'left'; const t = `${num(b.H / 10)} cm`;
  if (X + 20 + c.measureText(t).width < w) c.fillText(t, X + 20, (Y + Z) / 2);
  else { c.save(); c.translate(X + 27, (Y + Z) / 2); c.rotate(-Math.PI / 2); c.textAlign = 'center'; c.fillText(t, 0, 0); c.restore(); }
  cv.setAttribute('aria-label', `${b.name} board, ${num(b.W / 10)} by ${num(b.L / 10)} cm and ${num(b.H / 10)} cm high, seen from above with its front edge below.`);
}
function thumbs() {
  for (const d of LIST) {
    const cv = $('t-' + d.id), [c, w, h] = sheet(cv), b = make(d.id, { W: 390, L: 260, H: 30, scale: 'bold' }), k = Math.min(w * .8 / b.W, h * .76 / (b.L + b.H));
    if (w) solid(c, b, (w - b.W * k) / 2, (h - (b.L + b.H) * k) / 2, k);
  }
}

// ---- step pictures ----
const chip = w => `<span class="chip" style="background:${TONE[w][0]}"></span>`;
const inkOn = w => w === 'maple' ? '#2a1a08' : '#fff';
const fig = (cap, body) => `<figure class="fig"><figcaption>${cap}</figcaption>${body}</figure>`;
function layFig(b) {
  const starts = new Set(groups(b.lay.rows.length).slice(1).map(g => g[0]));
  let part = 1;
  return fig(b.lay.title, `<ol class="lay">${b.lay.rows.map((s, i) => {
    const w = b.woods[s.r], gap = starts.has(i + 1) ? `<li class="gap" role="presentation">join group ${part} to ${++part}</li>` : '';
    return `${gap}<li><span class="bar" style="height:${Math.max(20, Math.min(40, s.w * .7))}px;background:${TONE[w][0]};color:${inkOn(w)}">${i + 1}</span><span>${WOODS[w].name.replace('American w', 'W')}, ${num(s.w)} mm</span></li>`;
  }).join('')}</ol>`);
}
function slabFig(b) {
  const s = b.slab, tall = s.rows.reduce((t, r) => t + r.w, 0), k = 600 / s.len, h = tall * k, col = r => TONE[b.woods[r]][0];
  let y = 0, o = '';
  for (const r of s.rows) {
    if (r.log) { let z = y; for (const l of r.log) { o += `<rect x="0" y="${z * k}" width="600" height="${l.w * k + .3}" fill="${col(l.r)}"/>`; z += l.w; } }
    else o += `<rect x="0" y="${y * k}" width="600" height="${r.w * k + .3}" fill="${col(r.r)}"/>`;
    y += r.w;
    o += `<path d="M0 ${y * k}H600" stroke="#0004"/>`;
  }
  const p = s.pitch * k, x0 = 5 * k, every = Math.ceil(17 / p);
  for (let i = 0; i <= s.cuts; i++) {
    const x = x0 + i * p, lean = s.slant ? h : 0;
    o += `<path d="M${x} ${h + 5}L${x + lean} -5" stroke="#fff" stroke-width="3.5"/><path d="M${x} ${h + 5}L${x + lean} -5" stroke="#d8281c" stroke-width="1.8" stroke-dasharray="6 4"/>`;
    if (i < s.cuts && i % every === 0) o += `<text x="${x + p / 2}" y="${h + 20}" font-size="14" text-anchor="middle">${i + 1}</text>`;
  }
  return fig(`Slab from above, to scale, with the cuts in red (${num(s.len)} mm long)`, `<svg style="max-width:${Math.round(Math.min(620, 620 * 300 / h))}px" viewBox="-2 -8 604 ${h + 34}" role="img" aria-label="Slab with ${s.cuts} slices marked"><g>${o}</g></svg>`);
}
const flat = (b, k) => b.pieces.map(q => `<path d="M${q.p.map(v => `${(v[0] * k).toFixed(1)} ${(v[1] * k).toFixed(1)}`).join('L')}Z" fill="${TONE[q.wood][0]}" stroke="${TONE[q.wood][1]}" stroke-width=".4"/>`).join('');
function flipFig(b) {
  const k = 600 / b.W, h = b.L * k;
  const marks = b.flips.map(f => {
    const l = Math.max(0, f.x) * k, r = Math.min(b.W, f.x + f.w) * k, m = (l + r) / 2, s = Math.min(8, (r - l) / 2.4);
    return `<path d="M${l} -4V${h + 4}" stroke="#fff" stroke-width="2"/>` + (f.flip ? `<path d="M${m - s} -20H${m + s}L${m} -7Z" fill="#d8281c"/>` : '');
  }).join('');
  return fig('From above: red arrows mark the slices to flip', `<svg style="max-width:480px" viewBox="-2 -22 604 ${h + 28}" role="img" aria-label="${b.flips.length} slices, every second one flipped">${flat(b, k)}${marks}</svg>`);
}
function rowFig(b) {
  const k = 560 / b.W, h = b.L * k;
  return fig('Rows, numbered in glue order', `<svg style="max-width:480px" viewBox="-40 -6 604 ${h + 12}" role="img" aria-label="${b.rowsY.length} rows of hexagon blocks">${flat(b, k)}${b.rowsY.map((y, i) => `<text x="-12" y="${Math.min(h, Math.max(8, y * k)) + 5}" font-size="16" font-weight="650" text-anchor="end">${i + 1}</text>`).join('')}</svg>`);
}
function hexFig(b) {
  const { t, a } = b.hex, R = 78, u = R * Math.sqrt(3) / 2, col = r => TONE[b.woods[r]][0], cx = 480, cy = 92, tx = r => inkOn(b.woods[r]);
  const d = (r, pts, x, y) => `<path d="M${pts.map(([p, q]) => `${cx + p} ${cy + q}`).join('L')}Z" fill="${col(r)}" stroke="#0005"/><text x="${cx + x}" y="${cy + y + 5}" font-size="14" text-anchor="middle" style="fill:${tx(r)}">${WOODS[b.woods[r]].name.replace('American w', 'W')}</text>`;
  const T = u * 1.15, A = R * 1.15, s = T / Math.sqrt(3), x = 70, y = 50;
  return fig('Strip and finished log, seen from the end', `<svg viewBox="0 0 600 190" role="img" aria-label="Diamond strip ${t} mm thick with a ${num(a)} mm face, and three glued into a hexagon">
<path d="M${x + s} ${y}H${x + s + A}L${x + A} ${y + T}H${x}Z" fill="${col('A')}" stroke="#0005"/>
<g fill="none" stroke="var(--ink)" stroke-width="1.5"><path d="M${x + s} ${y - 12}h${A}m0 -5v10m${-A} 0v-10"/><path d="M${x + s + A + 14} ${y}v${T}m-5 0h10m-10 ${-T}h10"/></g>
<text x="${x + s + A / 2}" y="${y - 24}" font-size="15" text-anchor="middle">${num(a)} mm</text><text x="${x + s + A + 26}" y="${y + T / 2 + 5}" font-size="15">${t} mm</text>
<text x="${x + A / 2}" y="${y + T + 26}" font-size="15" text-anchor="middle">blade tilted 30°</text>
${d('A', [[0, 0], [-u, -R / 2], [0, -R], [u, -R / 2]], 0, -R / 2)}${d('B', [[0, 0], [-u, -R / 2], [-u, R / 2], [0, R]], -u / 2, R / 4)}${d('C', [[0, 0], [u, -R / 2], [u, R / 2], [0, R]], u / 2, R / 4)}</svg>`);
}
const PIC = { lay: layFig, slab: slabFig, flips: flipFig, rows: rowFig, hex: hexFig };

// ---- page ----
let B;
const size = c => `${num(c.t)} × ${num(c.w)} × ${c.len}`;
const GLUE = ml => [`${ml} ml`, 'Waterproof wood glue', 'food-safe when cured, such as Titebond III'];
const OIL = ['250 ml', 'Food-safe mineral oil', 'plus a beeswax and oil polish'];

function results() {
  B = make();
  $('now').innerHTML = `<b>${B.name}</b>, ${B.grain.toLowerCase()}, ${B.stages === 1 ? 'one glue stage' : `${['', '', 'two', 'three'][B.stages]} glue stages`}, about ${B.kg.toFixed(1)} kg`;
  hero(B);
  $('cuts').innerHTML = B.cuts.map(c => `<tr><td class="id">${c.id}</td><td class="q n">${c.qty}</td><td>${chip(c.wood)}${WOODS[c.wood].name}<small>${c.name}${c.note ? ', ' + c.note : ''}</small></td><td class="n">${size(c)}<small>from ${c.sawn} mm sawn</small></td></tr>`).join('');
  $('buy').innerHTML = B.buy.map(x => `<li><strong>${x.m.toFixed(1)} m</strong><span>${chip(x.wood)}${WOODS[x.wood].name}<small>${x.sawn} mm thick, sawn</small></span></li>`).join('')
    + [GLUE(B.glueMl), OIL].map(([q, n, s]) => `<li><strong>${q}</strong><span>${n}<small>${s}</small></span></li>`).join('');
  $('steps').innerHTML = B.steps.map((s, i) => `<li><span class="no">${i + 1}</span><div><h3>${s.t}${s.glue ? `<span class="glue">Glue stage ${s.glue}</span>` : ''}</h3><p>${s.d}</p></div>${Object.keys(PIC).filter(k => s[k]).map(k => PIC[k](B)).join('')}</li>`).join('');
}
function controls() {
  const d = LIST.find(x => x.id === S.id), w = { ...d.woods, ...S.woods[S.id] };
  for (const [k] of DIMS) { $('r-' + k).value = S[k] / 10; $('n-' + k).value = num(S[k] / 10); }
  $('woods').innerHTML = Object.entries(d.roles).map(([r, name]) => `<div class="wood"><label for="w-${r}">${name}</label><span class="pick"><i style="background:${TONE[w[r]][0]}"></i><select id="w-${r}" data-r="${r}">${Object.entries(WOODS).map(([v, x]) => `<option value="${v}"${v === w[r] ? ' selected' : ''}>${x.name}</option>`).join('')}</select></span></div>`).join('');
  $('s-' + S.scale).checked = true;
  for (const x of LIST) $('d-' + x.id).setAttribute('aria-pressed', x.id === S.id);
}

$('dims').innerHTML = DIMS.map(([k, n]) => { const [a, b] = LIMITS[k].map(v => v / 10); return `<div class="dim"><label for="r-${k}">${n}<small>${a}–${b} cm</small></label><input type="range" id="r-${k}" data-k="${k}" min="${a}" max="${b}" step="0.5"><span class="box"><input type="number" inputmode="decimal" id="n-${k}" data-k="${k}" min="${a}" max="${b}" step="0.1" aria-label="${n} in cm">cm</span></div>`; }).join('');
$('scale').innerHTML = Object.keys(SCALES).map(s => `<label><input type="radio" name="scale" id="s-${s}" value="${s}">${s[0].toUpperCase() + s.slice(1)}</label>`).join('');
for (const set of ['easy', 'classic']) $(set).innerHTML = LIST.filter(d => d.set === set).map(d => `<button class="card" id="d-${d.id}" data-id="${d.id}"><canvas id="t-${d.id}" aria-hidden="true"></canvas><b>${d.name}</b><span>${d.about}</span></button>`).join('');

let wait = 0;
const soon = () => { cancelAnimationFrame(wait); wait = requestAnimationFrame(() => { results(); save(); }); };
$('form').addEventListener('submit', e => e.preventDefault());
$('form').addEventListener('input', e => {
  const t = e.target, k = t.dataset.k;
  if (k) {
    const v = Math.round(parseFloat(t.value) * 10), [a, b] = LIMITS[k];
    if (!(v >= a && v <= b)) return; // still typing: put right on change
    S[k] = v; $((t.type === 'range' ? 'n-' : 'r-') + k).value = num(v / 10);
  } else if (t.name === 'scale') S.scale = t.value;
  else if (t.dataset.r) { (S.woods[S.id] ||= {})[t.dataset.r] = t.value; t.previousElementSibling.style.background = TONE[t.value][0]; thumbs(); }
  soon();
});
$('form').addEventListener('change', e => {
  const k = e.target.dataset.k; if (!k || e.target.type !== 'number') return;
  const v = parseFloat(e.target.value) * 10, [a, b] = LIMITS[k];
  if (Number.isFinite(v)) S[k] = Math.min(b, Math.max(a, Math.round(v)));
  if (v < a || v > b) toast(`${DIMS.find(d => d[0] === k)[1]} must be ${a / 10}–${b / 10} cm`);
  controls(); soon();
});
$('designs').addEventListener('click', e => {
  const c = e.target.closest('.card'); if (!c) return;
  S.id = c.dataset.id; controls(); soon();
  if ($('view').getBoundingClientRect().bottom < 160) $('bench').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
});
$('reset').onclick = () => { delete S.woods[S.id]; Object.assign(S, { ...FRESH, id: S.id, woods: S.woods }); controls(); thumbs(); soon(); };

let hide;
const toast = t => { $('toast').textContent = t; $('toast').classList.add('on'); clearTimeout(hide); hide = setTimeout(() => $('toast').classList.remove('on'), 2600); };
const asText = () => [
  `${B.name} chopping board, ${num(B.W / 10)} × ${num(B.L / 10)} × ${num(B.H / 10)} cm`, '',
  'CUT LIST (mm)', ['Part', 'Qty', 'Wood', 'Name', 'Thick', 'Wide', 'Long'].join('\t'),
  ...B.cuts.map(c => [c.id, c.qty, WOODS[c.wood].name, c.name + (c.note ? ` (${c.note})` : ''), num(c.t), num(c.w), c.len].join('\t')), '',
  'MATERIALS TO BUY', ...B.buy.map(x => `${x.m.toFixed(1)} m\t${WOODS[x.wood].name}, ${x.sawn} mm sawn, 150 mm wide`), ...[GLUE(B.glueMl), OIL].map(([q, n, s]) => `${q}\t${n} (${s})`), '',
  ...(B.lay ? [B.lay.title.toUpperCase(), ...B.lay.rows.map((s, i) => `${i + 1}\t${WOODS[B.woods[s.r]].name}\t${num(s.w)} mm`), ''] : []),
  'ASSEMBLY AND GLUE ORDER', ...B.steps.map((s, i) => `${i + 1}. ${s.t}${s.glue ? ` [glue stage ${s.glue}]` : ''}: ${s.d}`),
].join('\n');
$('copy').onclick = async () => { try { await navigator.clipboard.writeText(asText()); toast('Copied'); } catch (e) { toast('Your browser blocked the copy'); } };
$('print').onclick = () => print();
$('print').hidden = self !== top; // printing is blocked inside an embedded page

controls(); results();
let last = 0;
const ro = new ResizeObserver(() => { const w = innerWidth; hero(B); if (w !== last) { last = w; thumbs(); } });
ro.observe($('view'));
document.fonts?.ready.then(() => hero(B));
if (location.protocol === 'https:' || location.hostname === 'localhost') navigator.serviceWorker?.register('sw.js').catch(() => {});
}
