/* GROUP: a few shapes of clearly different size, packed so tightly that they touch, in the look of the Work section and in all three shapes.
   One of them can be chosen: it becomes the largest, the others give way. All places are px from the left edge and from the top of the section,
   because the top of a section moves a little when the shape of the page changes. lists.js says which shapes, which box and what they do. */
(() => {
  'use strict';
  const { env, clamp, smooth, spring, trace } = PAGE, S3 = Math.sqrt(3) / 2, INSET = 2.5, HALF = 3, RAYS = 72, hyp = Math.hypot, mix = (a, b, t) => a + (b - a) * t;
  /* gap: white space between two shapes. wider: half of the width for a radius of 1. apart(dx, dy): how far apart two centres are in this shape
     and in which direction they push each other. A radius is always that of the largest circle inside a shape. */
  const round = (x, y) => { const d = hyp(x, y) || 1; return [d, x / d, y / d]; }, AXES = [[0, 1], [S3, .5], [S3, -.5]];
  const far = (x, y) => Math.sqrt(x * x + y * y), flat = (x, y) => { x = Math.abs(x) * S3; y = Math.abs(y); return Math.max(y, x + y / 2); }; // only the distance, for the many trials of the packing
  const KIND = { bubbles: { gap: 10, wider: 1, far, apart: round }, cells: { gap: 2 * HALF, wider: 1.09, high: 1.07, far, apart: round },
    hexagons: { gap: 2 * INSET, wider: 1 / S3, far: flat, apart(x, y) { let d = -1, a = 0, b = 0; for (const [p, q] of AXES) { const v = x * p + y * q; if (Math.abs(v) > d) { d = Math.abs(v); a = p * Math.sign(v || 1); b = q * Math.sign(v || 1); } } return [d, a, b]; } } };

  /* ================= packing =================
     The chosen shape comes first, then the others from large to small, each at a place where it touches what is already there. Several
     arrangements are followed at the same time and the best one wins: near the wished places ("home"), many contacts, large.
     Bubbles touch exactly. Hexagons stand on whole steps of the lattice of the page (a side of a visible triangle has four of them).
     B: { x0, y0, x1, y1, busy: [{ x0, x1, y, r }], cap }, busy = the fixed buttons of the page, cap = the largest radius,
     row: the shapes may stand in a long row instead of close together. */
  function pack(kind, B, list, big, from = 1e9) {
    const E = KIND[kind], hex = kind === 'hexagons', W = B.x1 - B.x0, H = B.y1 - B.y0, D = hyp(W, H), lat = PAGE.lattice(kind), hu = lat.u / 4, hh = lat.h / 4;
    const order = list.map((_, i) => i).sort((a, b) => (b === big) - (a === big) || list[b].w - list[a].w), home = list.map(t => { const [x, y] = t.home[W > H * 1.15 ? 1 : 0]; return [B.x0 + x * W, B.y0 + y * H]; });
    const need = order.map(i => list[i].least); for (let k = need.length - 2; k >= 0; k--) need[k] = Math.max(need[k], need[k + 1] * 1.05); // a long name on a small phone makes its shape larger: the more important ones stay larger still
    const free = (q, P) => { const x = q.r * E.wider, y = q.r * (E.high || 1); if (q.x - x < B.x0 - .01 || q.x + x > B.x1 + .01 || q.y - y < B.y0 - .01 || q.y + y > B.y1 + .01) return false;
      for (const b of B.busy) if (E.far(q.x - clamp(b.x0, q.x, b.x1), q.y - b.y) < q.r + b.r) return false;
      for (const p of P) if (E.far(q.x - p.x, q.y - p.y) < q.r + p.r + E.gap - .02) return false; return true; };
    const at = (X, j, n) => ({ X, j, n, x: X * hu, y: j * hh, r: n * hh - INSET }), snap = (x, y, n) => { const j = Math.round(y / hh); let X = Math.round(x / hu); if ((X + j) & 1) X += x / hu > X ? 1 : -1; return at(X, j, n); };
    /* where a shape of this size can touch the shapes that are already placed */
    function* places(P, r, n, h) {
      if (!P.length) { const x0 = B.x0 + r * E.wider, x1 = B.x1 - r * E.wider, y0 = B.y0 + r * (E.high || 1), y1 = B.y1 - r * (E.high || 1), hx = clamp(x0, h[0], x1), hy = clamp(y0, h[1], y1); for (const x of [hx, x0, x1, (x0 + x1) / 2, ...[-.16, -.08, .08, .16].map(k => clamp(x0, hx + k * W, x1))]) for (const y of [hy, y0, y1, (y0 + y1) / 2]) if (!hex) yield { x, y, r }; else for (const a of [0, -1]) for (const b of [0, -1]) yield snap(x + a * hu, y + b * hh, n); return; }
      if (hex) { for (const p of P) { const m = p.n + n; for (let j = -m; j <= m; j++) if (Math.abs(j) === m) for (let X = -m; X <= m; X += 2) yield at(p.X + X, p.j + j, n); else { yield at(p.X + 2 * m - Math.abs(j), p.j + j, n); yield at(p.X - 2 * m + Math.abs(j), p.j + j, n); } } return; }
      for (let i = 0; i < P.length; i++) { const a = P[i], p = a.r + r + E.gap;
        { const [, x, y] = round(h[0] - a.x, h[1] - a.y); yield { x: a.x + x * p, y: a.y + y * p, r }; }
        for (const v of [B.x0 + r * E.wider, B.x1 - r * E.wider]) { const z = p * p - (v - a.x) ** 2; if (z > 0) for (const s of [-1, 1]) yield { x: v, y: a.y + s * Math.sqrt(z), r }; }
        for (const v of [B.y0 + r * (E.high || 1), B.y1 - r * (E.high || 1)]) { const z = p * p - (v - a.y) ** 2; if (z > 0) for (const s of [-1, 1]) yield { x: a.x + s * Math.sqrt(z), y: v, r }; }
        for (let k = 0; k < i; k++) { const b = P[k], q = b.r + r + E.gap, dx = b.x - a.x, dy = b.y - a.y, d = hyp(dx, dy), t = (p * p - q * q + d * d) / (2 * d), z = p * p - t * t; if (z >= 0) for (const s of [-1, 1]) { const m = Math.sqrt(z) * s / d; yield { x: a.x + dx * t / d - dy * m, y: a.y + dy * t / d + dx * m, r }; } } } }
    let best = null, left = 5, same = '';
    for (let R = Math.min(W / E.wider / 2, H / 2, from, B.cap || 1e9); R > 24 && left > 0; R *= .965) {
      let beam = [{ P: [], v: 0 }], last = 1e9; const sizes = order.map((i, k) => { const r = Math.max(need[k], R * (i === big ? list[i].big : list[i].w)); if (!hex) return [0, r]; last = Math.max(Math.ceil((need[k] + INSET) / hh - .15), Math.min(last - 1, Math.round((r + INSET) / hh))); return [last, last * hh - INSET]; });
      if (hex) { const s = sizes.join(); if (s === same) { if (best) left--; continue; } same = s; } // hexagons grow in steps: the same sizes would only give the same answer again
      for (const [k, i] of order.entries()) { const [n, r] = sizes[k], next = [];
        for (const { P, v } of beam) for (const q of places(P, r, n, home[i])) { if (!free(q, P)) continue; let c = 0, away = 0, bent = 0; for (const p of P) { const dx = q.x - p.x, dy = q.y - p.y, l = hyp(dx, dy), hx = home[i][0] - home[p.i][0], hy = home[i][1] - home[p.i][1]; if (E.far(dx, dy) - p.r - r - E.gap < 1) c++; away += Math.max(0, l - p.r - r); bent += 1 - (dx * hx + dy * hy) / l / (hyp(hx, hy) || 1); } // bent: a neighbour stands in another direction than wished
          q.i = i; next.push({ P: [...P, q], v: v - 1.5 * hyp(q.x - home[i][0], q.y - home[i][1]) / D + (B.row ? .05 : .12) * Math.min(2, c) - (B.row ? 0 : .3) * away / D / Math.max(1, P.length) - .1 * bent }); }
        next.sort((a, b) => b.v - a.v); beam = []; for (const s of next) { const q = s.P[s.P.length - 1]; if (beam.length < 14 && !beam.some(o => { const p = o.P[o.P.length - 1]; return Math.abs(p.x - q.x) + Math.abs(p.y - q.y) < 6 && Math.abs(o.v - s.v) < .02; })) beam.push(s); if (beam.length >= 14) break; }
        if (!beam.length) break; }
      if (!beam.length) { if (best) left--; continue; } left--; const v = beam[0].v + 1.3 * Math.log(R / D); if (!best || v > best.v) best = { v, R, P: beam[0].P };
    }
    if (!best) return null; const out = []; out.R = best.R; for (const q of best.P) out[q.i] = q;
    /* the group stands in the middle of its box */
    let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const q of out) { a = Math.min(a, q.x - q.r * E.wider); b = Math.max(b, q.x + q.r * E.wider); c = Math.min(c, q.y - q.r); d = Math.max(d, q.y + q.r); } const mx = (B.x0 + B.x1 - a - b) / 2, my = (B.y0 + B.y1 - c - d) / 2;
    for (const [kx, ky] of [[1, 1], [.6, .6], [1, 0], [0, 1], [.3, .3]]) { let x = mx * kx, y = my * ky; if (hex) { const s = snap(x, y, 0); x = s.x; y = s.y; } const to = out.map(q => ({ ...q, x: q.x + x, y: q.y + y })); if (to.every(q => free(q, []))) { to.R = best.R; return to; } }
    return out;
  }

  /* ================= the outline of a cell =================
     The border between two cells is the straight line on which both are equally near (a weighted Voronoi diagram). On the outside of the
     group a cell has a few sides of its own. Everything follows smoothly from places and sizes, so cells stay whole while they move. */
  const line = (n, q) => { const dx = q.x - n.x, dy = q.y - n.y, d = hyp(dx, dy) || 1, R = n.r + HALF, r = q.r ? q.r + HALF : 0; return [dx / d, dy / d, (d * d + R * R - r * r) / 2 / d]; };
  const cut = (p, nx, ny, h) => { if (!p.some(a => a[0] * nx + a[1] * ny > h + 1e-9)) return p; const q = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], s = a[0] * nx + a[1] * ny - h, t = b[0] * nx + b[1] * ny - h; if (s <= 0) q.push(a); if (s < 0 && t > 0 || s > 0 && t < 0) { const k = s / (s - t); q.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); } } return q; }; // keeps the part where x*nx + y*ny <= h
  const inset = (p, e) => { let q = p; for (let i = 0; i < p.length && q.length; i++) { const a = p[i], b = p[(i + 1) % p.length], x = b[1] - a[1], y = a[0] - b[0], l = hyp(x, y); if (l > 1e-6) q = cut(q, x / l, y / l, (a[0] * x + a[1] * y) / l - e); } return q; };
  const chance = (i, j) => { const v = Math.sin(i * 91.7 + j * 47.3 + 11.1) * 43758.5453; return v - Math.floor(v); }, SIDES = 7;
  function tissue(S, B, H) {
    const l = Math.max(8, B.x0 - 14) - HALF, t = Math.max(5, B.y0 - 6) - HALF, r = Math.min(env.W - 8, B.x1 + 14) + HALF, b = Math.min(H - 5, B.y1 + 6) + HALF; // no cell leaves the box by more than its corners
    /* where two cells touch, a small unseen cell closes the corner between them on the outside, so their borders meet in one point */
    const near = [], N = S.length; for (let i = 1; i < N; i++) for (let k = 0; k < i; k++) { const a = S[i], b = S[k], m = Math.min(a.r, b.r), dx = b.x - a.x, dy = b.y - a.y, d = hyp(dx, dy) || 1, w = 1 - smooth(.08 * m, .4 * m, d - a.r - b.r - 2 * HALF); if (w <= 0) continue;
      const f = .5 * m + 8, p = a.r * 1.05 + f + 4, q = b.r * 1.05 + f + 4, t = (p * p - q * q + d * d) / (2 * d), z = Math.sqrt(Math.max(0, p * p - t * t)); for (const s of [-1, 1]) { const x = a.x + dx * t / d - dy * z * s / d, y = a.y + dy * t / d + dx * z * s / d; let open = w; S.forEach((c, j) => { if (j !== i && j !== k) open *= smooth(-.25 * f, .75 * f, hyp(x - c.x, y - c.y) - c.r); }); if (open > .01) near.push({ x, y, r: f, i, k, open }); } }
    return S.map((n, i) => {
      let p = [[l, t], [r, t], [r, b], [l, b]]; const side = (x, y, t) => { p = cut(p, x, y, x * n.x + y * n.y + t); }, taken = [];
      S.forEach((q, k) => { if (k === i || q.r < 1) return; const [x, y, t] = line(n, q); side(x, y, t); taken.push([Math.atan2(y, x), 1 - smooth(.1 * n.r, .8 * n.r, hyp(q.x - n.x, q.y - n.y) - n.r - q.r)]); });
      for (const q of near) if (q.i === i || q.k === i) { const [x, y, t] = line(n, q); side(x, y, t + (1 - q.open) * n.r * 1.5); taken.push([Math.atan2(y, x), q.open]); }
      for (const b of B.busy) side(...line(n, { x: clamp(b.x0, n.x, b.x1), y: b.y, r: b.r - 4 }));
      for (let j = 0; j < SIDES; j++) { const a = i * 1.9 + (j + (chance(i, j) - .5) * .42) * 2 * Math.PI / SIDES; let off = 0; for (const [b, w] of taken) { let d = Math.abs(a - b) % (2 * Math.PI); if (d > Math.PI) d = 2 * Math.PI - d; off = Math.max(off, w * (1 - smooth(.36, .7, d))); } side(Math.cos(a), Math.sin(a), n.r * (1.03 + .12 * chance(j, i + 20) + .3 * off) + HALF); }
      const c = clamp(3, n.r * .22, 24), q = inset(p, HALF + c), m = q.length, o = []; if (m < 3) return { cx: n.x, cy: n.y, r: n.r };
      for (let i = 0; i < m; i++) { const z = q[(i + m - 1) % m], a = q[i], b = q[(i + 1) % m], s = Math.atan2(z[0] - a[0], a[1] - z[1]); let t = Math.atan2(a[0] - b[0], b[1] - a[1]) - s; if (t < 0) t += 2 * Math.PI; const k = Math.max(1, Math.ceil(t / .2)); for (let u = 0; u <= k; u++) o.push([a[0] + c * Math.cos(s + t * u / k), a[1] + c * Math.sin(s + t * u / k)]); } // in by gap + c, out again by c: exact round corners
      return o; });
  }
  /* how far an outline reaches from (x, y) in RAYS directions: with it every shape can turn into every other one */
  function reach(o, x, y) { const out = new Float32Array(RAYS); if (!Array.isArray(o)) return out.fill(o.r); for (let k = 0; k < RAYS; k++) { const c = Math.cos(k * 2 * Math.PI / RAYS), s = Math.sin(k * 2 * Math.PI / RAYS); let r = 0; for (let i = 0, j = o.length - 1; i < o.length; j = i++) { const ax = o[j][0] - x, ay = o[j][1] - y, ex = o[i][0] - o[j][0], ey = o[i][1] - o[j][1], d = c * ey - s * ex; if (Math.abs(d) < 1e-9) continue; const t = (ax * ey - ay * ex) / d, u = (ax * s - ay * c) / d; if (u >= -1e-6 && u <= 1 + 1e-6 && t > r) r = t; } out[k] = r; } return out; }

  /* ================= the text in a shape =================
     The size of a name follows from its shape: c = letter height for a radius of 1. A name of two words may stand on two lines. */
  const pen = document.createElement('canvas').getContext('2d'), wide = t => { pen.font = '700 100px "Familjen Grotesk",Standin,Arial,sans-serif'; return pen.measureText(t).width / 100 - .03 * t.length; };
  function letters(name, most, mark) {
    if (mark) { const lines = [[name], name.split(' ')].map(l => Math.min(most, .88 / hyp(Math.max(...l.map(wide)) / 2, .47 * l.length + .37))); return lines[1] > lines[0] * 1.12 ? { c: lines[1], two: true } : { c: lines[0], two: false }; } // room for the arrow below the name
    const one = Math.min(most, 1.66 / wide(name)), w = name.split(' '); if (w.length < 2) return { c: one, two: false }; const v = Math.max(...w.map(wide)) / 2 / .87, c = Math.min(most, 1 / hyp(v, .98)); return c > one * 1.12 ? { c, two: true } : { c: one, two: false }; }

  /* ================= one group =================
     items: { id, name, line, el, w, big, home, most }: w and big = size when it rests and when it is chosen, line = small second line,
     mark = a small arrow below the name: a link that opens a new tab,
     home = the wished place in an upright and in a wide box, 0 to 1,
     el = the button or link, most = largest letter height for a radius of 1. */
  const UP = .4, HOLD = .16, DOWN = .6, STEP = .3, WAVE = 1.3, ease = x => { x = clamp(0, x, 1); return x < .5 ? 4 * x * x * x : 1 - (2 - 2 * x) ** 3 / 2; };
  function make(items, o = {}) {
    const N = items.map(t => ({ ...t, x: 0, y: 0, r: 0, vx: 0, vy: 0, vr: 0, hot: 0, heat: 0, glow: 0, on: 0, to: null })), A = { x: 0, y: 0, r: 0 }, G = { nodes: N, chosen: -1, pull: A, wake() {} };
    let kind = '', box = null, known = {}, boxes = '', H = 0, turn = 1, clock = -1, fresh = true, drawn = [];
    for (const n of N) { const lay = document.createElement('span'); lay.className = 'lay'; lay.append(Object.assign(document.createElement('b'), { textContent: n.name })); if (n.line) lay.append(' ', Object.assign(document.createElement('i'), { textContent: n.line })); if (n.mark) lay.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M3 15L15 3M5 3h10v10"/></svg>'); const over = lay.cloneNode(true); over.setAttribute('aria-hidden', 'true'); n.el.replaceChildren(lay, over); if (n.mark) { n.el.classList.add('mark'); n.el.append(Object.assign(document.createElement('span'), { className: 'vh', textContent: ' (opens in a new tab)' })); } n.el.classList.add('shape'); if (n.line) n.el.classList.add('more');
      const set = v => () => { if (v) for (const m of N) if (m !== n) m.hot = 0; n.hot = v; G.wake(); }; n.el.addEventListener('pointerenter', e => e.pointerType === 'mouse' && set(1)()); n.el.addEventListener('pointerleave', () => { if (!n.el.matches(':focus-visible')) set(0)(); }); n.el.addEventListener('focus', () => n.el.matches(':focus-visible') && set(1)()); n.el.addEventListener('blur', set(0)); }
    /* the arrangements of one shape. The first one sets the scale for the others, whatever is chosen now. A shape that was here before comes back at once */
    let later = 0; const seen = k => known[k] || (known[k] = { plans: [], size: 1e9 }), find = (k, i) => { const q = seen(k), P = q.plans; return P[i + 1] || (P[i + 1] = pack(k, box, items, i, q.size * 1.13) || pack(k, box, items.map(t => ({ ...t, least: t.least * .9 })), i) || pack('bubbles', box, items, i) || N.map(n => ({ x: n.x, y: n.y, r: n.r }))); };
    const plan = i => find(kind, i), first = k => { const q = seen(k); if (G.chosen >= 0 && q.size > 1e8) q.size = find(k, 0).R || q.size; return find(k, G.chosen); };
    /* a new box or a new shape of the page */
    G.fit = (B, height, jump) => {
      const old = kind; if (!jump && old && old !== env.shape) { N.forEach((n, i) => { const k = reach(drawn[i], n.X, n.Y); n.was = k.map(v => v / Math.max(1, n.R)); }); turn = 0; } else turn = 1;
      for (const [i, n] of N.entries()) { const t = items[i], q = letters(n.name, t.most || .62, t.mark); n.c = q.c; t.least = (env.phone ? 14 : 15) / q.c; n.el.classList.toggle('two', q.two); }
      kind = env.shape; box = B; H = height; clearTimeout(later); const key = JSON.stringify([B, env.W, items.map(t => t.least)]); if (key !== boxes) { boxes = key; known = {}; }
      const top = first(kind); for (const [i, n] of N.entries()) { n.r0 = Math.max(top[i].r, G.chosen < 0 ? 0 : top[G.chosen].r / items[G.chosen].big * items[i].big); const s = n.el.style; s.width = s.height = 2 * n.r0 + 'px'; s.setProperty('--f', (n.c * n.r0).toFixed(2) + 'px'); } // the text is set for the largest size and only ever scaled down, so it stays sharp
      G.choose(G.chosen, jump); put(true);
      /* the other arrangements are prepared one by one while nothing moves, so that a click never waits for them */
      PAGE.later(G, Object.keys(KIND).filter(k => k !== kind).map(k => () => first(k))); if (G.chosen < 0) return; const next = () => { const i = items.findIndex((_, i) => !seen(kind).plans[i + 1]); if (i < 0) return; if (!PAGE.busy) plan(i); later = setTimeout(next, 90); }; later = setTimeout(next, 500);
    };
    G.choose = (i, jump) => { G.chosen = i; if (!box) return; const p = plan(i); // without a box the section is still far away: fit() does the rest
      N.forEach((n, k) => { n.to = p[k]; if (jump || env.still) Object.assign(n, { x: p[k].x, y: p[k].y, r: p[k].r, vx: 0, vy: 0, vr: 0, heat: n.hot, on: k === i || o.always === n.id ? 1 : 0 }); }); N.forEach((n, k) => { if (n.line && n.r0) n.el.style.setProperty('--g', (clamp(env.phone ? 13 : 15, p[k].r * .112, 30) * n.r0 / p[k].r).toFixed(1) + 'px'); }); const c = p[Math.max(0, i)]; if (jump || env.still) Object.assign(A, { x: c.x, y: c.y, r: c.r, vx: 0, vy: 0, vr: 0 }); show(); G.wake(); };
    /* what is drawn: a shape that swells pushes the others away */
    const middle = p => { let s = 0, x = 0, y = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const c = p[j][0] * p[i][1] - p[i][0] * p[j][1]; s += c; x += (p[j][0] + p[i][0]) * c; y += (p[j][1] + p[i][1]) * c; } return [x / 3 / s, y / 3 / s]; };
    function show() { const E = KIND[kind]; for (const n of N) { n.X = n.x; n.Y = n.y; n.R = n.r * (1 + .045 * n.glow); }
      for (let t = 0; t < 10; t++) { let hit = false; for (let i = 1; i < N.length; i++) for (let k = 0; k < i; k++) { const p = N[i], q = N[k], [d, x, y] = E.apart(p.X - q.X, p.Y - q.Y), v = p.R + q.R + E.gap - d; if (v < .03) continue; hit = true; const a = (p.hot ? 60 : 1) * p.R * p.R, b = (q.hot ? 60 : 1) * q.R * q.R, z = b / (a + b); p.X += x * v * z; p.Y += y * v * z; q.X -= x * v * (1 - z); q.Y -= y * v * (1 - z); } if (!hit) break; }
      const S = N.map(n => ({ x: n.X, y: n.Y, r: n.R })), R = 1 / S3; drawn = S.map(n => kind === 'bubbles' ? { cx: n.x, cy: n.y, r: n.r } : kind === 'hexagons' ? [0, 1, 2, 3, 4, 5].map(i => [n.x + n.r * R * Math.cos(i * Math.PI / 3), n.y + n.r * R * Math.sin(i * Math.PI / 3)]) : null); if (kind === 'cells') drawn = tissue(S, box, H);
      if (turn < 1) { const k = ease(turn); drawn = drawn.map((q, i) => { const n = N[i]; if (!n.was) return q; const to = reach(q, n.X, n.Y); return Array.from(to, (v, a) => { const r = mix(n.was[a] * n.R, v, k); return [n.X + r * Math.cos(a * 2 * Math.PI / RAYS), n.Y + r * Math.sin(a * 2 * Math.PI / RAYS)]; }); }); }
      N.forEach((n, i) => { const o = drawn[i], c = kind === 'cells' && Array.isArray(o) ? middle(o) : [n.X, n.Y]; n.cx = c[0]; n.cy = c[1]; }); } // the name stands in the middle of its cell
    G.tick = dt => {
      let busy = false; if (turn < 1) { turn = Math.min(1, turn + dt / .5); busy = true; if (turn === 1) N.forEach(n => n.was = null); } busy = wave(dt) || busy;
      for (const [i, n] of N.entries()) { const t = n.to, lead = i === G.chosen || o.always === n.id, r = t.r + (n.hot ? lead ? Math.min(8, t.r * .035) : Math.min(14, t.r * .1 + 3) : 0); for (const [k, v] of [['x', t.x], ['y', t.y], ['r', r]]) if (spring(n, k, v, dt)) busy = true;
        for (const [k, v] of [['heat', n.hot], ['on', i === G.chosen || o.always === n.id ? 1 : 0]]) { const d = v - n[k]; if (Math.abs(d) > .004 && !env.still) { n[k] += d * Math.min(1, dt * 9); busy = true; } else n[k] = v; } }
      const c = N[Math.max(0, G.chosen)].to; for (const k of ['x', 'y', 'r']) if (spring(A, k, c[k], dt, 44, 12.6)) busy = true; show(); put(!busy); return busy;
    };
    /* the names lie on the drawn shapes. The second, white name is visible only where the blue has arrived */
    function put(rest) { const d = rest ? 1 : 2; for (const [i, n] of N.entries()) { const s = n.el.style, k = n.R / n.r0, o = drawn[i], lit = Math.max(n.on, n.heat, n.glow); n.z = lit > .995 ? 1e3 : lit * (Array.isArray(o) ? Math.max(...o.map(p => hyp(p[0] - n.cx, p[1] - n.cy))) : o.r) * 1.02;
        s.transform = `translate(${(n.cx - n.r0).toFixed(d)}px,${(n.cy - n.r0).toFixed(d)}px) scale(${k.toFixed(4)})`; s.setProperty('--z', (n.z / k).toFixed(1) + 'px'); s.setProperty('--on', smooth(.45, 1, n.line ? n.on : 0).toFixed(3));
        if (rest) s.clipPath = Array.isArray(o) ? 'polygon(' + o.map(p => ((p[0] - n.cx) / k + n.r0).toFixed(1) + 'px ' + ((p[1] - n.cy) / k + n.r0).toFixed(1) + 'px').join() + ')' : ''; }
      if (rest !== fresh) { fresh = rest; for (const n of N) n.el.classList.toggle('moves', !rest); } }
    /* the highlight that invites: it runs once through the shapes, and a ring runs through the pattern */
    G.invite = () => { if (!env.still && clock < 0 && !N.some(n => n.hot)) { clock = 0; G.wake(); } };
    function wave(dt) { if (clock < 0) return false; clock += dt; if (N.some(n => n.hot)) clock = Math.max(clock, 9); const rings = [];
      N.forEach((n, i) => { const t = clock - i * STEP, u = (t - .1) / WAVE; n.glow = clock >= 9 ? Math.max(0, n.glow - dt * 4) : t < UP + HOLD ? ease(t / UP) : 1 - ease((t - UP - HOLD) / DOWN); if (clock < 9 && u > 0 && u < 1) rings.push([n.X, n.Y, n.R + 8 + 190 * (1 - (1 - u) ** 2), .8 * (1 - u) ** 1.3]); });
      G.rings = rings; if (clock >= 9 ? N.every(n => !n.glow) : clock > (N.length - 1) * STEP + UP + HOLD + DOWN && !rings.length) { clock = -1; G.rings = null; for (const n of N) n.glow = 0; } return true; }
    /* for the pattern, in page coordinates */
    const lift = (q, y) => Array.isArray(q) ? q.map(p => [p[0], p[1] + y]) : { cx: q.cx, cy: q.cy + y, r: q.r };
    G.holes = top => drawn.map(q => ({ o: lift(q, top) })); G.heat = top => N.filter(n => n.heat > .01).map(n => ({ x: n.X, y: n.Y + top, r: n.R, k: n.heat }));
    G.ripple = top => G.rings && G.rings.length ? (x, y) => { let v = 0; for (const [a, b, R, k] of G.rings) { const d = (hyp(x - a, y - top - b) - R) / 30; if (d > -2.4 && d < 2.4) v = Math.max(v, k * Math.exp(-d * d)); } return v; } : null;
    G.paint = (g, top) => { const C = env.colors; g.save(); g.translate(0, top);
      for (const i of N.map((_, i) => i).sort((a, b) => N[a].heat - N[b].heat || N[a].on - N[b].on)) { const n = N[i], q = drawn[i], full = n.z > 900; g.beginPath(); trace(g, q); g.fillStyle = full ? C.accent : C.pale; g.fill();
        if (!full && n.z > .5) { g.save(); g.clip(); g.beginPath(); g.arc(n.cx, n.cy, n.z, 0, 7); g.fillStyle = C.accent; g.fill(); g.restore(); } // the blue grows from the middle
        if (n.heat > .02 && n.el.matches(':focus-visible')) { g.save(); g.beginPath(); trace(g, q); g.clip(); g.globalAlpha = n.heat; g.lineWidth = 14; g.strokeStyle = C.paper; g.stroke(); g.lineWidth = 7; g.strokeStyle = C.strong; g.stroke(); g.restore(); } } // the ring lies inside, so nothing cuts it off
      g.restore(); };
    G.outlines = () => drawn; G.plan = plan; return G;
  }
  window.GROUP = { make, pack };
})();
