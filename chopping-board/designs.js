// Board maths. All sizes in mm. W = width (left to right), L = length (front to back), H = height (thickness).
// build(id, {W, L, H, scale, woods}) returns the finished pattern, the cut list, the timber to buy and the steps.
const BOARDS = (() => {
  const KERF = 3, TRIM = 3, END = 20;          // saw cut; extra on outer strips; extra on strip length
  const FLAT = 3;                              // extra height, lost to flattening
  const MAXSLAB = 1000;                        // longer slabs are split so they stay easy to handle
  const SAWN = [27, 34, 41, 54, 65, 80], PLANE = 5, BOARD = 140, SPARE = 1.15; // sawn sizes; planing loss; usable part of a 150 board
  const LIMITS = { W: [300, 600], L: [200, 400], H: [30, 60] };
  const WOODS = {
    maple: { name: 'Maple', kg: 705 },
    cherry: { name: 'Cherry', kg: 580 },
    walnut: { name: 'American walnut', kg: 610 },
  };
  const SCALES = { fine: .7, medium: 1, bold: 1.4 };
  const LIST = [
    { id: 'plain', set: 'easy', name: 'Plain staves', roles: { A: 'Staves' }, woods: { A: 'cherry' }, about: 'One wood, strips on edge.' },
    { id: 'stripes', set: 'easy', name: 'Even stripes', roles: { A: 'Outer stripe', B: 'Second stripe' }, woods: { A: 'walnut', B: 'maple' }, about: 'Two woods, taking turns.' },
    { id: 'band', set: 'easy', name: 'Centre band', roles: { A: 'Main wood', B: 'Band', C: 'Fine lines' }, woods: { A: 'maple', B: 'walnut', C: 'cherry' }, about: 'A bold band with a fine line each side.' },
    { id: 'pin', set: 'easy', name: 'Pinstripe', roles: { A: 'Main wood', B: 'Pinstripes' }, woods: { A: 'walnut', B: 'maple' }, about: 'Wide staves split by 5 mm lines.' },
    { id: 'fade', set: 'easy', name: 'Fade', roles: { A: 'From', B: 'To' }, woods: { A: 'walnut', B: 'cherry' }, about: 'One wood thins out as the other grows.' },
    { id: 'checker', set: 'classic', name: 'Checkerboard', roles: { A: 'First square', B: 'Second square' }, woods: { A: 'maple', B: 'walnut' }, about: 'End-grain squares.' },
    { id: 'brick', set: 'classic', name: 'Brick bond', roles: { A: 'Main brick', B: 'Second brick', C: 'Third brick' }, woods: { A: 'cherry', B: 'walnut', C: 'maple' }, about: 'End-grain bricks with staggered joints.' },
    { id: 'basket', set: 'classic', name: 'Basket weave', roles: { A: 'Weave', B: 'Shadow lines', C: 'Centre strand' }, woods: { A: 'maple', B: 'walnut', C: 'cherry' }, about: 'End-grain blocks, turned over and under.' },
    { id: 'chevron', set: 'classic', name: 'Chevron', roles: { A: 'Main wood', B: 'Second wood', C: 'Third wood' }, woods: { A: 'walnut', B: 'maple', C: 'cherry' }, about: 'Striped slices cut at 45° and flipped.' },
    { id: 'cubes', set: 'classic', name: 'Tumbling blocks', roles: { A: 'Top face', B: 'Left face', C: 'Right face' }, woods: { A: 'maple', B: 'cherry', C: 'walnut' }, about: 'End-grain diamonds that read as cubes.' },
  ];

  const sum = a => a.reduce((x, y) => x + y, 0);
  const half = v => Math.round(v * 2) / 2;
  const up = (v, s) => Math.ceil(v / s - 1e-9) * s;
  const num = v => String(+(+v).toFixed(1));
  const times = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

  // whole-mm inner strips; the two outer ones take up the difference so the total is exact
  function fit(seq, total) {
    const w = seq.map(s => Math.max(4, Math.round(s.w)));
    const d = total - sum(w);
    w[0] += d / 2; w[w.length - 1] += d / 2;
    return seq.map((s, i) => ({ r: s.r, w: w[i] }));
  }
  // cut widths: outer strips are left wide, to be trimmed at the end
  const oversize = seq => seq.map((s, i) => ({ r: s.r, w: s.w + (i === 0 || i === seq.length - 1 ? TRIM : 0) }));

  // glue is only workable for about 10 minutes, so big glue-ups are split into sub-panels of 6 or fewer
  function groups(n, max = 6) {
    const k = Math.ceil(n / max), out = [];
    for (let i = 0, a = 0; i < k; i++) { const c = Math.floor(n / k) + (i < n % k ? 1 : 0); out.push([a + 1, a + c]); a += c; }
    return out;
  }
  const span = ([a, b]) => a === b ? `${a}` : `${a}–${b}`;
  const byGroups = (n, what) => {
    const g = groups(n);
    return g.length === 1 ? `Glue all ${n} ${what} in one go.`
      : `Glue in ${g.length} groups (${what} ${g.map(span).join(', ')}), let them set, then join the groups in the same order. Smaller groups give you time before the glue grabs.`;
  };

  function clip(poly, W, L) {
    const cut = (p, inside, at) => p.flatMap((b, i) => {
      const a = p[(i + p.length - 1) % p.length], ia = inside(a), ib = inside(b);
      return ia === ib ? (ib ? [b] : []) : ib ? [at(a, b), b] : [at(a, b)];
    });
    const x = X => (a, b) => [X, a[1] + (b[1] - a[1]) * (X - a[0]) / (b[0] - a[0])];
    const y = Y => (a, b) => [a[0] + (b[0] - a[0]) * (Y - a[1]) / (b[1] - a[1]), Y];
    let p = cut(poly, q => q[0] >= 0, x(0));
    p = cut(p, q => q[0] <= W, x(W)); p = cut(p, q => q[1] >= 0, y(0));
    return cut(p, q => q[1] <= L, y(L));
  }
  const area = p => Math.abs(sum(p.map((a, i) => { const b = p[(i + 1) % p.length]; return a[0] * b[1] - b[0] * a[1]; }))) / 2;
  const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

  // how many slabs, and how long, to yield `count` slices that each use `pitch` of length
  function slabs(count, pitch, waste = END, max = MAXSLAB) {
    const n = Math.max(1, Math.ceil(count * pitch / Math.max(1, max - waste)));
    const per = Math.ceil(count / n);
    return { n, per, len: up(per * pitch + waste, 5) };
  }

  const flatten = 'Leave 24 hours, scrape off the glue, then flatten both faces.';
  const wide = L => L > 300 ? ' If your planer is narrower than the panel, plane the groups first, then join them.' : '';
  const endWarn = 'Do not put end grain through a thickness planer: it can shatter. Use a drum sander, or a router on rails.';

  // ---- easy boards: strips running left to right, one after another from back to front ----
  function strips(seq, { W, L, H }) {
    seq = fit(seq, L);
    const cut = oversize(seq), pieces = [];
    let y = 0;
    seq.forEach((s, i) => { pieces.push({ r: s.r, p: rect(0, y, W, s.w), g: 0, n: i }); y += s.w; });
    const n = seq.length, len = W + END;
    return {
      pieces, glue: (n - 1) * H * len, grain: 'Edge grain', stages: 1,
      parts: cut.map((s, i) => ({ name: i === 0 || i === n - 1 ? 'Outer strip' : 'Strip', r: s.r, a: s.w, b: H + FLAT, len, qty: 1 })),
      lay: { title: 'Strips, back edge to front edge', rows: cut },
      steps: [
        { t: 'Cut and lay out', d: `Cut all ${n} strips. Stand each on edge so its ${num(H + FLAT)} mm side is the height of the board. Lay them out in the order shown and number them.`, lay: true },
        { t: 'Glue the strips', glue: 1, d: byGroups(n, 'strips') + ' Spread glue on both faces of each joint, and clamp from above and below in turn to keep the panel flat.' },
        { t: 'Flatten to height', d: `${flatten} Finish at ${num(H)} mm.${wide(L)}` },
        { t: 'Trim to size', d: `Trim the long edges evenly to ${num(L)} mm, then cut the ends square to ${num(W)} mm.` },
      ],
    };
  }

  const make = {
    plain: b => strips(times(Math.max(3, Math.round(b.L / (40 * b.k))), () => ({ r: 'A', w: b.L / Math.max(3, Math.round(b.L / (40 * b.k))) })), b),
    stripes: b => { const n = Math.max(3, 2 * Math.round((b.L / (30 * b.k) - 1) / 2) + 1); return strips(times(n, i => ({ r: i % 2 ? 'B' : 'A', w: b.L / n })), b); },
    band: b => {
      const band = Math.round(50 * b.k), side = (b.L - band - 12) / 2, k = Math.ceil(side / 45), m = Math.ceil(band / 45);
      const s = times(k, () => ({ r: 'A', w: side / k })), c = { r: 'C', w: 6 };
      return strips([...s, c, ...times(m, () => ({ r: 'B', w: band / m })), c, ...s], b);
    },
    pin: b => {
      const k = Math.max(3, Math.round((b.L + 5) / (40 * b.k + 5))), w = (b.L - 5 * (k - 1)) / k;
      return strips(times(2 * k - 1, i => i % 2 ? { r: 'B', w: 5 } : { r: 'A', w }), b);
    },
    fade: b => {
      const m = Math.min(8, Math.max(3, Math.round(b.L / (50 * b.k)))), p = b.L / m;
      return strips(times(2 * m, i => { const f = (m - (i >> 1) - .5) / m; return i % 2 ? { r: 'B', w: p * (1 - f) } : { r: 'A', w: p * f }; }), b);
    },

    // ---- end-grain boards: glue a slab, cut it into slices, flip every other slice, glue again ----
    checker: b => {
      const ny = Math.max(4, 2 * Math.round(b.L / (72 * b.k))), nx = Math.max(3, Math.round(b.W / (b.L / ny)));
      return slices(b, times(ny, i => ({ r: i % 2 ? 'B' : 'A', w: b.L / ny })), nx, 'squares');
    },
    brick: b => {
      const n = Math.max(3, Math.round(b.L / (56 * b.k) - .5)), w = 2 * Math.round(b.L / (n + .5) / 2);
      const nx = Math.round(b.W / (b.L / (n + .5) / 2));
      return slices(b, times(n + 1, i => ({ r: 'ABAC'[i % 4], w: i ? w : w / 2 })), nx, 'half-brick joints');
    },
    basket: b => {
      const { W, L, H } = b, want = 70 * b.k;
      let best;
      for (let ny = 2; ny <= 12; ny += 2) for (let nx = 3; nx <= 20; nx++) {
        const s = Math.ceil(Math.max((L + 4) / ny, (W + 4) / nx)), cost = ny * s - L + nx * s - W + Math.abs(s - want) * .6;
        if (s >= 40 && (!best || cost < best.cost)) best = { ny, nx, s, cost };
      }
      const { ny, nx, s } = best, thin = s >= 60 ? 6 : 4, mid = Math.round((s - 2 * thin) / 3), out = (s - 2 * thin - mid) / 2;
      const log = [{ r: 'A', w: out }, { r: 'B', w: thin }, { r: 'C', w: mid }, { r: 'B', w: thin }, { r: 'A', w: out }];
      const ox = (W - nx * s) / 2, oy = (L - ny * s) / 2, S = slabs(nx, H + FLAT + KERF), pieces = [];
      times(nx, i => times(ny, j => { let o = 0; for (const l of log) { const x = ox + i * s, y = oy + j * s; pieces.push({ r: l.r, g: 'end', n: pieces.length, p: (i + j) % 2 ? rect(x + o, y, l.w, s) : rect(x, y + o, s, l.w) }); o += l.w; } }));
      const logs = ny * S.n, slabRows = times(ny, j => j % 2 ? { r: 'A', w: s, label: 'Log, turned' } : { log, w: s, label: 'Log, layers up' });
      return {
        pieces, grain: 'End grain', stages: 3, flips: times(nx, i => ({ x: ox + i * s, w: s, flip: i % 2 === 1 })),
        glue: 4 * logs * s * S.len + (ny - 1) * S.n * s * S.len + (nx - 1) * ny * s * H,
        parts: log.map((l, i) => ({ name: ['Outer layer', 'Shadow line', 'Centre strand', 'Shadow line', 'Outer layer'][i], r: l.r, a: l.w, b: s + 2, len: S.len, qty: logs })),
        lay: { title: 'Layers in each log', rows: log },
        slab: { rows: slabRows, len: S.len, cuts: S.per, pitch: H + FLAT + KERF },
        steps: [
          { t: 'Glue the logs', glue: 1, lay: true, d: `Make ${logs} identical logs. Stack five layers in the order shown, glue, and clamp between two flat boards. Do two or three logs at a time.` },
          { t: 'Square the logs', d: `Leave 24 hours. Plane every log to exactly ${s} × ${s} mm. The pattern only lines up if they are truly square.` },
          { t: S.n > 1 ? `Glue ${S.n} slabs` : 'Glue the slab', glue: 2, slab: true, d: `Lay ${ny} logs side by side${S.n > 1 ? ' for each slab' : ''}. Turn every second log a quarter turn, so its layers run the other way. ${byGroups(ny, 'logs')}` },
          { t: 'Cut the slices', d: `Leave 24 hours and lightly flatten the slab. Square one end, then cut ${nx} slices, each ${num(H + FLAT)} mm thick, using a crosscut sled and stop block.` },
          { t: 'Turn and flip', flips: true, d: 'Lay each slice down so the end grain faces up. Turn every second slice end for end. The layers now go over and under.' },
          { t: 'Glue the slices', glue: 3, d: byGroups(nx, 'slices') + ' Line up the joints before you tighten the clamps.' },
          { t: 'Flatten and trim', d: `Leave 24 hours. Flatten to ${num(H)} mm. ${endWarn} Trim ${num(-ox)} mm off each end and ${num(-oy)} mm off each long edge, to ${num(W)} × ${num(L)} mm.` },
        ],
      };
    },
    chevron: b => {
      const { W, L, H } = b, R = Math.SQRT2, nc = Math.max(4, 2 * Math.round(W / (150 * b.k))), p = up((W + 4) / nc, .5);
      const w = Math.round(25 * b.k), n = Math.ceil((L + 4 + p) / R / w), sw = n * w, S = slabs(nc, (p + KERF) * R, sw + END, 1300);
      const seq = times(n, i => ({ r: 'ABAC'[i % 4], w })), ox = (W - nc * p) / 2, v = w * R, oy = -p - (n * v - p - L) / 2, pieces = [];
      times(nc, i => times(n, j => {
        const x = ox + i * p, y = oy + j * v, l = i % 2 ? p : 0, r = p - l;
        const q = clip([[x, y + l], [x + p, y + r], [x + p, y + r + v], [x, y + l + v]], W, L);
        if (q.length > 2) pieces.push({ r: seq[j].r, p: q, g: i % 2 ? -45 : 45, n: pieces.length });
      }));
      return {
        pieces, grain: 'Edge grain', stages: 2, flips: times(nc, i => ({ x: ox + i * p, w: p, flip: i % 2 === 1 })),
        glue: (n - 1) * S.n * H * S.len + (nc - 1) * L * H,
        parts: seq.map(s => ({ name: 'Strip', r: s.r, a: w, b: H + 5, len: S.len, qty: S.n })),
        lay: { title: S.n > 1 ? `Strips in each of ${S.n} panels` : 'Strips, back edge to front edge', rows: seq },
        slab: { rows: seq, len: S.len, cuts: S.per, pitch: (p + KERF) * R, slant: true },
        steps: [
          { t: S.n > 1 ? `Glue ${S.n} striped panels` : 'Glue the striped panel', glue: 1, lay: true, d: `Stand the strips on edge in the order shown. ${byGroups(n, 'strips')}` },
          { t: 'Flatten the panel', d: `${flatten} Take it to about ${num(H + 2)} mm.` },
          { t: 'Cut slices at 45°', slab: true, d: `Cut one end at 45°. Then cut ${nc} parallel slices, each ${num(p)} mm wide, measured square to the cut.` },
          { t: 'Flip every second slice', flips: true, d: 'Stand the slices side by side. Turn every second one face down, and slide it until the stripes meet in a point.' },
          { t: 'Glue the slices', glue: 2, d: byGroups(nc, 'slices') + ' Angled joints slide, so pin the ends through the waste corners or tap in a few brads there first.' },
          { t: 'Flatten and trim', d: `Leave 24 hours. Flatten to ${num(H)} mm. Cut the pointed ends off square to ${num(L)} mm, then trim the sides evenly to ${num(W)} mm.` },
        ],
      };
    },
    cubes: b => {
      const { W, L, H } = b, t0 = Math.round(25 * b.k), hexes = t => {
        const f = 2 * t, a = f / Math.sqrt(3), out = [], J = Math.ceil(L / a), I = Math.ceil(W / f) + 1;
        for (let j = -J; j <= J; j++) for (let i = -I; i <= I; i++) {
          const x = W / 2 + 2 + (i + (j & 1) / 2) * f, y = L / 2 + 2 + j * 1.5 * a;
          const h = [[x, y - a], [x + t, y - a / 2], [x + t, y + a / 2], [x, y + a], [x - t, y + a / 2], [x - t, y - a / 2]];
          if (area(clip(h, W + 4, L + 4)) > .01) out.push({ x: x - 2, y: y - 2, j });
        }
        return out;
      };
      // try strips a few mm either side of the target and keep the one that wastes least at the edges
      const t = times(7, i => t0 - 3 + i).map(t => ({ t, c: hexes(t).length * t * t + Math.abs(t - t0) })).sort((x, y) => x.c - y.c)[0].t;
      const f = 2 * t, a = f / Math.sqrt(3), H6 = hexes(t), N = H6.length, S = slabs(N, H + FLAT + KERF, END, 600), pieces = [];
      const rows = [...new Set(H6.map(h => h.j))].map(j => H6.filter(h => h.j === j));
      for (const { x, y } of H6) {
        const C = [x, y], T = [x, y - a], B = [x, y + a], UL = [x - t, y - a / 2], UR = [x + t, y - a / 2], LL = [x - t, y + a / 2], LR = [x + t, y + a / 2];
        for (const [r, q] of [['A', [C, UL, T, UR]], ['B', [C, UL, LL, B]], ['C', [C, UR, LR, B]]]) pieces.push({ r, p: q, g: 'end', n: pieces.length });
      }
      const counts = [...new Set(rows.map(r => r.length))].join(' or ');
      return {
        pieces, grain: 'End grain', stages: 3, hex: { t, a }, rowsY: rows.map(r => r[0].y),
        glue: 3 * S.n * a * S.len + 3 * N * a * H,
        parts: ['A', 'B', 'C'].map(r => ({ name: 'Diamond strip', r, a: t, b: a, len: S.len, qty: S.n, note: 'both edges bevelled 30°, parallel' })),
        steps: [
          { t: 'Cut the diamond strips', hex: true, d: `Plane stock to exactly ${t} mm. Tilt the blade 30° and rip strips so both edges lean the same way and the face measures ${num(a)} mm. Test-fit three offcuts: they must close up into a perfect hexagon.` },
          { t: 'Glue the hexagon logs', glue: 1, d: `Make ${plural(S.n, 'log')}, one strip of each wood in each. Rub the three joints together, then wrap tightly with stretchy tape or rubber bands.` },
          { t: 'Cut the blocks', d: `Leave 24 hours. Cut each log into ${plural(S.per, 'block')}, ${num(H + FLAT)} mm thick, with a stop block. You need ${N} in total.` },
          { t: 'Glue blocks into rows', glue: 2, rows: true, d: `Make ${rows.length} rows of ${counts} blocks, flat side to flat side, always with the same wood at the top. Dry-fit the whole board first.` },
          { t: 'Join the rows', glue: 3, d: `Offset each row by half a block so the points nest. ${byGroups(rows.length, 'rows')} Clamp against zigzag offcuts so the points are not crushed.` },
          { t: 'Flatten and trim', d: `Leave 24 hours. Flatten to ${num(H)} mm. ${endWarn} Trim all four sides through the outer blocks to ${num(W)} × ${num(L)} mm.` },
        ],
      };
    },
  };

  function slices(b, seq, nx, what) {
    const { W, L, H } = b;
    seq = fit(seq, L);
    const cut = oversize(seq), ny = seq.length, T = up((W + 4) / nx, .2), ox = (W - nx * T) / 2, S = slabs(nx, H + FLAT + KERF), pieces = [];
    times(nx, i => { let y = 0; for (const s of i % 2 ? [...seq].reverse() : seq) { pieces.push({ r: s.r, g: 'end', n: pieces.length, p: rect(ox + i * T, y, T, s.w) }); y += s.w; } });
    return {
      pieces, grain: 'End grain', stages: 2, flips: times(nx, i => ({ x: ox + i * T, w: T, flip: i % 2 === 1 })),
      glue: (ny - 1) * S.n * T * S.len + (nx - 1) * L * H,
      parts: cut.map((s, i) => ({ name: i === 0 || i === ny - 1 ? 'Outer strip' : 'Strip', r: s.r, a: s.w, b: T + 2, len: S.len, qty: S.n })),
      lay: { title: S.n > 1 ? `Strips in each of ${S.n} slabs` : 'Strips in the slab', rows: cut },
      slab: { rows: cut, len: S.len, cuts: S.per, pitch: H + FLAT + KERF },
      steps: [
        { t: S.n > 1 ? `Glue ${S.n} slabs` : 'Glue the slab', glue: 1, lay: true, d: `Lay the strips side by side in the order shown, with the ${num(T + 2)} mm side as the slab's thickness. ${byGroups(ny, 'strips')}` },
        { t: 'Flatten the slab', d: `${flatten} Finish at exactly ${num(T)} mm.${wide(L)}` },
        { t: 'Cut the slices', slab: true, d: `Square one end. Cut ${nx} slices, each ${num(H + FLAT)} mm thick, using a crosscut sled and stop block. That thickness becomes the height of the board.` },
        { t: 'Turn and flip', flips: true, d: `Lay each slice down so the end grain faces up. Turn every second slice end for end to make the ${what}.` },
        { t: 'Glue the slices', glue: 2, d: byGroups(nx, 'slices') + ' Line up the joints before you tighten the clamps.' },
        { t: 'Flatten and trim', d: `Leave 24 hours. Flatten to ${num(H)} mm. ${endWarn} Trim evenly to ${num(W)} × ${num(L)} mm.` },
      ],
    };
  }

  const finish = [
    { t: 'Shape and sand', d: 'Round over the edges. Sand 80, 120, 180, then 220 grit. Wipe with a damp cloth, let it dry, and sand again at 220 to remove raised grain.' },
    { t: 'Oil', d: 'Flood with food-safe mineral oil, wait an hour and wipe off. Repeat until it stops soaking in, then buff with a beeswax and oil polish.' },
  ];

  const clamp = (v, [a, b]) => Math.min(b, Math.max(a, Math.round(v)));

  function build(id, o) {
    const D = LIST.find(d => d.id === id), b = { W: clamp(o.W, LIMITS.W), L: clamp(o.L, LIMITS.L), H: clamp(o.H, LIMITS.H), k: SCALES[o.scale] || 1 };
    const woods = { ...D.woods, ...o.woods }, R = make[id](b);
    const pieces = R.pieces.map(q => ({ ...q, wood: woods[q.r], p: clip(q.p, b.W, b.L) })).filter(q => q.p.length > 2 && area(q.p) > .01);
    const kg = sum(pieces.map(q => area(q.p) * b.H * WOODS[q.wood].kg)) / 1e9;

    // same wood and same size = one line
    const cuts = [];
    for (const p of R.parts) {
      const row = { wood: woods[p.r], name: p.name, t: Math.min(p.a, p.b), w: Math.max(p.a, p.b), len: p.len, qty: p.qty, note: p.note || '' };
      const same = cuts.find(c => c.wood === row.wood && c.name === row.name && c.t === row.t && c.w === row.w);
      same ? same.qty += row.qty : cuts.push(row);
    }
    const order = Object.keys(WOODS);
    cuts.sort((x, y) => order.indexOf(x.wood) - order.indexOf(y.wood) || y.t * y.w - x.t * x.w);
    cuts.forEach((c, i) => c.id = String.fromCharCode(65 + i));

    // timber to buy: smallest sawn board that planes to the part; thin parts are sliced several to a blank
    const buy = [];
    for (const c of cuts) {
      const sawn = SAWN.find(s => s - PLANE >= c.t), per = Math.floor((sawn - PLANE + KERF + 1) / (c.t + KERF + 1)) || 1;
      const lanes = Math.max(1, Math.floor((BOARD + 4) / (c.w + 4))), m = Math.ceil(c.qty / per) / lanes * (c.len + END) / 1000;
      c.sawn = sawn;
      const same = buy.find(x => x.wood === c.wood && x.sawn === sawn);
      same ? same.m += m : buy.push({ wood: c.wood, sawn, m });
      const row = same || buy[buy.length - 1];
      row.long = Math.max(row.long || 0, c.len + END);
    }
    for (const x of buy) x.m = Math.max(up(x.long / 1000, .1), up(x.m * SPARE, .1));

    const steps = [...R.steps, ...finish];
    const glueMl = up(R.glue / 1e6 * 200, 50); // about 200 ml per square metre of joint
    return { ...R, ...b, id, name: D.name, woods, pieces, kg, cuts, buy, steps, glueMl };
  }
  return { LIST, WOODS, SCALES, LIMITS, build, area, num, groups };
})();
if (typeof module !== 'undefined') module.exports = BOARDS;
