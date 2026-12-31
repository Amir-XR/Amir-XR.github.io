/* The small pattern of the whole page, in page coordinates. One lattice for one shape and one window width. What a dot looks like depends only on
   its place, so two sections that draw the same dot draw it the same way. The Work section uses it too: there is only one way to draw a dot.

   PATTERN.draw(g, o)   o: y0, y1        the part of the page to draw
                           pulls         [{x, y, r}] attractor points (r: pulls from the edge of a shape of this radius), or far(x, y): the distance to the nearest one
                           reach         how far they pull (px), default: a quarter of the diagonal of the window
                           tone(x, y)    instead of pulls and reach: 0 (plain) to 1 (strongest)
                           big           the largest size of a dot, 0 to 1
                           calm(y)       0 in the quiet zone, 1 inside the section: always pass s.calm
                           holes         [{o: outline, gap}] large shapes, convex. The pattern keeps a white ring and fits itself around them
                           rooms         [[x0, y0, x1, y1]] white space for text, with a soft edge
                           ripple(x, y)  0 to 1, a wave that swells the dots          pointer, heat: [{x, y, r, k}]   shapes under the pointer
                           own(x, y), parts    cells only, for a tissue of other cells in the middle of a section: see engines/cells.js */
(() => {
  'use strict';
  const S3 = Math.sqrt(3), PI2 = Math.PI * 2, hyp = (a, b) => Math.sqrt(a * a + b * b), mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const mod = (a, n) => ((a % n) + n) % n, rnd = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7 + 74.7) * 43758.5453; return v - Math.floor(v); };
  /* distance from a point to an outline: negative inside */
  function off(o, x, y) { if (!Array.isArray(o)) return hyp(x - o.cx, y - o.cy) - o.r; let d = 1e18, odd = false; for (let i = 0, j = o.length - 1; i < o.length; j = i++) { const ax = o[j][0], ay = o[j][1], bx = o[i][0], by = o[i][1], dx = bx - ax, dy = by - ay, px = x - ax, py = y - ay; if ((ay > y) !== (by > y) && x < dx * py / dy + ax) odd = !odd; const t = Math.min(1, Math.max(0, (px * dx + py * dy) / (dx * dx + dy * dy || 1))), u = px - t * dx, v = py - t * dy, e = u * u + v * v; if (e < d) d = e; } return odd ? -Math.sqrt(d) : Math.sqrt(d); }
  const box = o => { if (!Array.isArray(o)) return [o.cx - o.r, o.cy - o.r, o.cx + o.r, o.cy + o.r]; const b = [1e9, 1e9, -1e9, -1e9]; for (const p of o) { b[0] = Math.min(b[0], p[0]); b[1] = Math.min(b[1], p[1]); b[2] = Math.max(b[2], p[0]); b[3] = Math.max(b[3], p[1]); } return b; };

  /* ---------- how strong the pattern is at a place, before calm ---------- */
  const LAW = {
    bubbles: (d, D) => 1 / (1 + (d / D) ** 2),
    hexagons: (d, D) => Math.pow(1 - Math.min(1, d / (D * 2.2)), 1.7),
    cells: (d, D) => 1 - smooth(D * .3, D * 2.6, d)
  };
  function strength(o, env) {
    if (o.tone) return o.tone; const D = o.reach || .24 * hyp(env.W, env.vh), law = LAW[env.shape], P = o.pulls || [], far = o.far || ((x, y) => { let m = 1e9; for (let i = 0; i < P.length; i++) { const p = P[i], e = hyp(x - p.x, y - p.y) - (p.r || 0); if (e < m) m = e; } return m > 0 ? m : 0; });
    return (x, y) => law(far(x, y), D);
  }
  /* 0 to 1: how much a dot swells under the pointer, beside a shape under the pointer, or in the wave of the highlight. The wave ends softly in the quiet zone, so no seam cuts it. null: nothing of this now */
  function swelling(o) {
    const P = o.pointer && o.pointer.a > .01 ? o.pointer : null, wave = o.ripple, heat = (o.heat || []).filter(n => n.k > .01); if (!P && !wave && !heat.length) return null;
    return (x, y) => { let v = 0; if (P) { const a = x - P.x, b = y - P.y, e = a * a + b * b; if (e < 4e4) v = .42 * P.a * Math.exp(-e / 8000); } if (wave) { let w = wave(x, y); if (w > v && (w *= o.calm ? Math.min(1, 1.8 * o.calm(y)) : 1) > v) v = w; }
      for (let i = 0; i < heat.length; i++) { const n = heat[i], e = Math.max(0, hyp(x - n.x, y - n.y) - n.r); if (e < 110) v = Math.max(v, .5 * n.k * Math.exp(-e * e / 2400)); } return v; };
  }
  /* white space for text: 0 inside, 1 outside, soft between */
  const clearing = (rooms, s) => !rooms || !rooms.length ? null : (x, y) => { let f = 1; for (let i = 0; i < rooms.length; i++) { const r = rooms[i], a = Math.max(r[0] - x, 0, x - r[2]), b = Math.max(r[1] - y, 0, y - r[3]); if (a < s * 2.4 && b < s * 2.4) f *= smooth(s * .5, s * 2.4, hyp(a, b)); } return f; };

  /* ---------- bubbles: round dots. Near a shape they shrink to nothing, so that it keeps a white ring ---------- */
  let near = new Float32Array(0);
  function dots(g, o, env, holes) {
    const { W, lat: { s, h } } = env, half = Math.ceil(W / 2 / s) + 1, cols = 2 * half + 1, x0 = W / 2 - half * s, j0 = Math.floor((o.y0 - s) / h), rows = Math.ceil(o.y1 / h) - j0 + 1, soft = s * 1.25;
    if (near.length < rows * cols) near = new Float32Array(rows * cols); near.fill(1, 0, rows * cols); // 0 = under a shape or in its ring, 1 = free
    for (const q of holes) { const c = Array.isArray(q.o) ? null : q.o, ring = q.gap == null ? 4 : q.gap, m = ring + soft, b = q.b;
      for (let j = Math.max(0, Math.ceil((b[1] - m - s / 2) / h) - j0), end = Math.min(rows - 1, Math.floor((b[3] + m - s / 2) / h) - j0); j <= end; j++) {
        const y = s / 2 + (j + j0) * h, a = x0 + ((j + j0) & 1) * s / 2, w = c ? Math.sqrt(Math.max(0, (c.r + m) ** 2 - (y - c.cy) ** 2)) : 0, l = c ? c.cx - w : b[0] - m, r = c ? c.cx + w : b[2] + m;
        for (let i = Math.max(0, Math.ceil((l - a) / s)), e = Math.min(cols - 1, Math.floor((r - a) / s)); i <= e; i++) { const x = a + i * s, k = j * cols + i; if (!near[k]) continue; const f = smooth(ring, m, c ? hyp(x - c.cx, y - c.cy) - c.r : off(q.o, x, y)); if (f < near[k]) near[k] = f; } } }
    const tone = strength(o, env), swell = swelling(o), room = clearing(o.rooms, s), calm = o.calm, most = s * .4 * (o.big || 1), small = s * .07, full = s * .47;
    for (let j = 0, k = 0; j < rows; j++) { const y = s / 2 + (j + j0) * h, a = x0 + ((j + j0) & 1) * s / 2, up = (most - small) * (calm ? calm(y) : 1);
      for (let i = 0; i < cols; i++, k++) { let f = near[k]; if (!f) continue; const x = a + i * s; if (room && !(f *= room(x, y))) continue;
        let r = up ? small + up * tone(x, y) : small; if (swell) r += (full - r) * swell(x, y); r *= f; if (r < .8) continue; g.beginPath(); g.arc(x, y, r, 0, PI2); g.fill(); } } // one by one: rounder than one long path, and just as fast
  }

  /* ---------- hexagons: triangles. One that a shape cuts is divided into its four quarters, and a quarter that is still cut once more: so they fit the shape exactly, and the tone stays the same ---------- */
  const FULL = .93, TINY = .2, TIPS = [[0, -1], [S3 / 2, .5], [-S3 / 2, .5]]; // directions of the three tips of a triangle that points up
  /* a shape as half planes, moved out by its gap: e = how far a full triangle (0 up, 1 down) reaches towards each side, t = where the shape begins seen from the three sides of the triangle */
  function planes(q, R) {
    const p = Array.isArray(q.o) ? q.o : Array.from({ length: 24 }, (_, i) => [q.o.cx + q.o.r * Math.cos(i * PI2 / 24), q.o.cy + q.o.r * Math.sin(i * PI2 / 24)]), n = p.length, gap = q.gap == null ? 2.5 : q.gap, c = { x0: q.b[0] - gap - R, y0: q.b[1] - gap - R, x1: q.b[2] + gap + R, y1: q.b[3] + gap + R, n: 0, nx: [], ny: [], d: [], e: [[], []], t: [[], []] };
    let area = 0; for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
    for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n], l = hyp(b[0] - a[0], b[1] - a[1]) * Math.sign(area); if (Math.abs(l) < .01) continue; const x = (b[1] - a[1]) / l, y = (a[0] - b[0]) / l; c.n++; c.nx.push(x); c.ny.push(y); c.d.push(x * a[0] + y * a[1] + gap);
      for (const z of [0, 1]) { let m = 0; for (const v of TIPS) m = Math.max(m, (z ? 1 : -1) * (v[0] * x + v[1] * y) * R); c.e[z].push(m); } }
    for (const z of [0, 1]) for (const v of TIPS) { const x = z ? v[0] : -v[0], y = z ? v[1] : -v[1]; let m = 1e9; for (const a of p) m = Math.min(m, x * a[0] + y * a[1]); c.t[z].push([x, y, m - gap]); } // a side lies opposite to a tip
    return c;
  }
  function triangles(g, o, env, holes) {
    const { k, u, h } = env.lat, par = PATTERN.parity || 0, R = h * 2 / 3, tone = strength(o, env), swell = swelling(o), clear = clearing(o.rooms, 2 * u * .6), calm = o.calm, most = FULL * (o.big || 1), all = holes.map(q => planes(q, R)); let list = all;
    /* the largest triangle around (x, y) that does not cross a shape, up to size s. m = 1 for a full triangle, .5 for a quarter of it */
    const room = (x, y, z, m, s) => { for (let q = 0; q < list.length && s > 0; q++) { const c = list[q]; if (x < c.x0 || x > c.x1 || y < c.y0 || y > c.y1) continue; const e = c.e[z], t = c.t[z]; let v = -9;
      for (let i = 0; i < c.n; i++) { const a = (x * c.nx[i] + y * c.ny[i] - c.d[i]) / (e[i] * m); if (a > v) v = a; } for (let i = 0; i < 3; i++) { const a = (t[i][2] - t[i][0] * x - t[i][1] * y) / (R / 2 * m); if (a > v) v = a; } if (v < s) s = v; } return s; };
    const put = (x, y, z, m, s) => { const b = R * m * s * (z ? -.5 : .5), w = u * m * s; g.moveTo(x, y - 2 * b); g.lineTo(x + w, y + b); g.lineTo(x - w, y + b); g.closePath(); };
    const split = (x, y, z, m, s) => { const up = z ? -1 : 1; for (let q = 0; q < 4; q++) { const qx = q === 1 ? x - u * m : q === 2 ? x + u * m : x, qy = y + (q === 3 ? 0 : (q ? h / 6 : -h / 3) * 2 * m) * up, zq = q === 3 ? 1 - z : z, v = room(qx, qy, zq, m, s);
      if (v >= s - .02 || m < .5 || s < .4) { if (v > .1) put(qx, qy, zq, m, v); } else if (v > -2) split(qx, qy, zq, m / 2, s); } };
    for (let j = Math.floor(o.y0 / h); j * h < o.y1; j++) { list = all.filter(c => c.y1 > j * h && c.y0 < (j + 1) * h); g.beginPath();
      for (let X = 0; X <= 2 * k; X++) { const z = (X + j + par) & 1, x = X * u, y = (j + (z ? 1 : 2) / 3) * h, a = (most - TINY) * (calm ? calm(y) : 1); let s = a ? TINY + a * tone(x, y) : TINY; if (swell) s += (FULL - s) * swell(x, y); if (clear) s *= clear(x, y); if (s < .1) continue;
        if (!list.length || room(x, y, z, 1, s) >= s - 1e-3) put(x, y, z, 1, s); else split(x, y, z, .5, s); }
      g.fill(); } // one fill for each row: much faster than one very large path
  }

  /* ---------- cells: one tissue. Small organic cells near an attractor point, round dots far away ----------
     The cells are a Voronoi diagram of uneven points that were moved to the middle of their cells. A piece of it is made once and repeats */
  const HALF = 3, COLS = 18, ROWS = 20, LOW = .2, tiles = new Map(); // half of the white gap between two cells; size of the piece; how full a cell is in the quiet zone
  let ax = new Float64Array(64), ay = new Float64Array(64), bx = new Float64Array(64), by = new Float64Array(64), n = 0, cx = 0, cy = 0;
  /* keep the part of the polygon a where x * nx + y * ny <= d */
  function cut(nx, ny, d) {
    let m = 0, last = n - 1, s0 = n ? ax[last] * nx + ay[last] * ny - d : 0, hit = false;
    for (let i = 0; i < n; i++) { const s1 = ax[i] * nx + ay[i] * ny - d; if ((s0 <= 0) !== (s1 <= 0)) { const t = s0 / (s0 - s1); bx[m] = ax[last] + (ax[i] - ax[last]) * t; by[m++] = ay[last] + (ay[i] - ay[last]) * t; hit = true; } if (s1 <= 0) { bx[m] = ax[i]; by[m++] = ay[i]; } else hit = true; s0 = s1; last = i; }
    if (hit) { let t = ax; ax = bx; bx = t; t = ay; ay = by; by = t; n = m < 3 ? 0 : m; } return hit;
  }
  function inset(d) { const m = n, px = ax.slice(0, m), py = ay.slice(0, m); for (let i = 0; i < m && n; i++) { const j = (i + 1) % m, x = py[j] - py[i], y = px[i] - px[j], l = hyp(x, y); if (l > 1e-6) cut(x / l, y / l, (px[i] * x + py[i] * y) / l - d); } return n > 2; }
  function middle() { let s = 0; cx = cy = 0; for (let i = 0, j = n - 1; i < n; j = i++) { const c = ax[j] * ay[i] - ax[i] * ay[j]; s += c; cx += (ax[i] + ax[j]) * c; cy += (ay[i] + ay[j]) * c; } if (s < 1e-6) return 0; cx /= 3 * s; cy /= 3 * s; return s / 2; }
  const inner = () => { let r = 1e9; for (let i = 0; i < n; i++) { const j = (i + 1) % n, x = ay[j] - ay[i], y = ax[i] - ax[j], l = hyp(x, y); if (l > 1e-6) r = Math.min(r, ((ax[i] - cx) * x + (ay[i] - cy) * y) / l); } return n ? r : 0; }; // room around the middle
  function tile(d) {
    let T = tiles.get(d); if (T) return T; const h = d * S3 / 2, N = COLS * ROWS, w = COLS * d, X = new Float64Array(N), Y = new Float64Array(N); T = { d, h, w, t: ROWS * h, X, Y, cells: [], grain: d * .45 };
    for (let k = 0; k < N; k++) { const i = k % COLS, j = (k - i) / COLS, a = rnd(i, j) * PI2, q = d * .95 * Math.sqrt(rnd(j + 40, i + 90)); X[k] = (i + (j & 1) / 2) * d + q * Math.cos(a); Y[k] = (j + .5) * h + q * Math.sin(a); }
    const voronoi = k => { const i = k % COLS, j = (k - i) / COLS, r = d * 1.8; ax[0] = ax[3] = -r; ax[1] = ax[2] = r; ay[0] = ay[1] = -r; ay[2] = ay[3] = r; n = 4; let far = 1e9;
      for (let v = 0; v < 7; v++) for (let q = 0; q < 7; q++) { const a = i + (q & 1 ? (q + 1) / 2 : -q / 2), b = j + (v & 1 ? (v + 1) / 2 : -v / 2); if (a === i && b === j) continue; const z = mod(b, ROWS) * COLS + mod(a, COLS), x = X[z] + Math.floor(a / COLS) * w - X[k], y = Y[z] + Math.floor(b / ROWS) * T.t - Y[k], e = x * x + y * y; if (e >= far) continue; if (cut(x, y, e / 2)) { far = 0; for (let i = 0; i < n; i++) far = Math.max(far, ax[i] * ax[i] + ay[i] * ay[i]); far *= 4; } } };
    for (let t = 0; t < 3; t++) { const A = X.slice(), B = Y.slice(); for (let k = 0; k < N; k++) { voronoi(k); middle(); A[k] += cx; B[k] += cy; } X.set(A); Y.set(B); } // twice to the middle: even, but not regular
    for (let k = 0; k < N; k++) { voronoi(k); inset(HALF); middle(); for (let i = 0; i < n; i++) { ax[i] -= cx; ay[i] -= cy; } X[k] += cx; Y[k] += cy; cx = cy = 0; let far = 0; for (let i = 0; i < n; i++) far = Math.max(far, hyp(ax[i], ay[i])); T.cells.push({ x: ax.slice(0, n), y: ay.slice(0, n), e: inner(), far, looks: [] }); }
    tiles.set(d, T); return T;
  }
  /* polygon a, drawn with fullness f around its middle: a cell with round corners, a pebble, a round dot. Returns the arcs: x, y, from, to, and the radius at the end */
  function look(f, e, grain) {
    const dot = 1 - smooth(.42, .8, f), w = e * mix(.3, .985, dot), z = f * mix(1, Math.min(1.25, grain / (e + HALF)), dot), u = cx, v = cy; if (!inset(w)) return null; const out = new Float64Array(n * 4 + 1);
    for (let i = 0, p = 0; i < n; i++) { const a = i ? i - 1 : n - 1, b = i + 1 === n ? 0 : i + 1, s = z * (1 - dot * .8); out[p++] = u + (ax[i] - u) * s; out[p++] = v + (ay[i] - v) * s; out[p++] = Math.atan2(ax[a] - ax[i], ay[i] - ay[a]); out[p++] = Math.atan2(ax[i] - ax[b], ay[b] - ay[i]); }
    out[n * 4] = w * z; return out;
  }
  function ink(g, x, y, a) { const m = a.length - 1, r = a[m]; for (let p = 0; p < m; p += 4) { if (!p) g.moveTo(x + a[0] + r * Math.cos(a[2]), y + a[1] + r * Math.sin(a[2])); g.arc(x + a[p], y + a[p + 1], r, a[p + 2], a[p + 3]); } g.closePath(); }
  /* Every shape is a set of half planes here. A cell whose middle comes close to a shape loses its weight and gives its room to the neighbours: no splinters along the edge */
  let NEAR = new Float32Array(0), LOSS = NEAR, MARK = new Uint8Array(0);
  function halves(q) {
    const c = { b: q.b, gap: q.gap == null ? 2 * HALF : q.gap, o: q.o, n: 0 }; if (!Array.isArray(q.o)) return c; const p = q.o, m = p.length; c.nx = new Float64Array(m); c.ny = new Float64Array(m); c.d = new Float64Array(m); let area = 0; for (let i = 0; i < m; i++) { const j = (i + 1) % m; area += p[i][0] * p[j][1] - p[j][0] * p[i][1]; }
    for (let i = 0; i < m; i++) { const j = (i + 1) % m, l = hyp(p[j][0] - p[i][0], p[j][1] - p[i][1]) * Math.sign(area); if (Math.abs(l) < .01) continue; const x = c.nx[c.n] = (p[j][1] - p[i][1]) / l, y = c.ny[c.n] = (p[i][0] - p[j][0]) / l; c.d[c.n++] = x * p[i][0] + y * p[i][1]; } return c;
  }
  let ux = 0, uy = 0; const beside = (q, x, y) => { if (!q.n) { const l = hyp(x - q.o.cx, y - q.o.cy) || 1; ux = (x - q.o.cx) / l; uy = (y - q.o.cy) / l; return l - q.o.r; } let s = -1e9; for (let z = 0; z < q.n; z++) { const v = q.nx[z] * x + q.ny[z] * y - q.d[z]; if (v > s) { s = v; ux = q.nx[z]; uy = q.ny[z]; } } return s; }; // distance to the side that faces the point
  function tissue(g, o, env, holes) {
    const T = tile(env.phone ? 28 : 40), { d, h, w, t, grain } = T, tone = strength(o, env), swell = swelling(o), clear = clearing(o.rooms, env.lat.s), calm = o.calm, most = o.big || 1, x0 = env.W / 2, all = holes.map(halves);
    const i0 = Math.floor(-x0 / d) - 3, cols = Math.ceil(x0 / d) + 4 - i0, j0 = Math.floor((o.y0 - d) / h) - 3, rows = Math.ceil((o.y1 + d) / h) + 3 - j0, size = rows * cols, LIM = d * .42, px = (i, k) => x0 + T.X[k] + Math.floor(i / COLS) * w, py = (j, k) => Math.floor(j / ROWS) * t + T.Y[k], at = (i, j) => mod(j, ROWS) * COLS + mod(i, COLS);
    if (NEAR.length < size) { NEAR = new Float32Array(size); LOSS = new Float32Array(size); MARK = new Uint8Array(size); } NEAR.fill(1e4, 0, size); LOSS.fill(0, 0, size); MARK.fill(0, 0, size); const mark = (i, j, m, v) => { for (let b = Math.max(j0, j - m); b <= Math.min(j0 + rows - 1, j + m); b++) for (let a = Math.max(i0, i - m); a <= Math.min(i0 + cols - 1, i + m); a++) MARK[(b - j0) * cols + a - i0] = v; };
    for (const q of all) { const m = LIM + q.gap; for (let j = Math.max(j0, Math.floor((q.b[1] - m) / h) - 1), je = Math.min(j0 + rows - 1, Math.ceil((q.b[3] + m) / h)); j <= je; j++) for (let i = Math.max(i0, Math.floor((q.b[0] - m - x0) / d) - 1), ie = Math.min(i0 + cols - 1, Math.ceil((q.b[2] + m - x0) / d)); i <= ie; i++) {
      const k = at(i, j), v = beside(q, px(i, k), py(j, k)) - q.gap; if (v >= LIM) continue; const c = (j - j0) * cols + i - i0; if (v < NEAR[c]) { const z = 1 - v / LIM; NEAR[c] = v; LOSS[c] = z * z * d * d * 1.5; } mark(i, j, 2, 1); } }
    /* another tissue owns the middle of the section. At its border the cells of the page lose their weight, and those that are left share one diagram with its parts */
    const edge = [], parts = o.parts || []; if (o.own) for (let j = j0; j < j0 + rows; j++) for (let i = i0; i < i0 + cols; i++) { const k = at(i, j), c = (j - j0) * cols + i - i0, v = o.own(px(i, k), py(j, k)) / d; if (v > .25) continue; LOSS[c] += d * d * (1 - smooth(-.6, .25, v)); if (v < -.6) { NEAR[c] = -1e4; LOSS[c] = 1e6; MARK[c] = MARK[c] || 1; } else mark(i, j, 3, 2); }
    let k = 0, x = 0, y = 0, own = false; const load = () => { const c = T.cells[k]; own = true; n = c.x.length; ax.set(c.x); ay.set(c.y); }, bite = (a, b, z) => { if (!own) load(); cut(a, b, z); return n; };
    for (let j = j0 + 2; j < j0 + rows - 2; j++) { const list = all.filter(c => c.b[1] < (j + 3) * h + d && c.b[3] > (j - 2) * h - d); g.beginPath();
      for (let i = i0 + 1; i < i0 + cols - 1; i++) { k = at(i, j); const c = T.cells[k], id = (j - j0) * cols + i - i0; x = px(i, k); y = py(j, k); if (x < -d || x > env.W + d || y < o.y0 - d || y > o.y1 + d) continue; own = false;
        if (MARK[id]) { if (NEAR[id] < -d * .3) continue; const mine = LOSS[id]; own = true; n = 4; ax[0] = ax[3] = ay[0] = ay[1] = -2 * d; ax[1] = ax[2] = ay[2] = ay[3] = 2 * d;
          for (let b = -3; b < 4 && n; b++) for (let a = -3; a < 4 && n; a++) { if (!a && !b || i + a < i0 || i + a >= i0 + cols || j + b < j0 || j + b >= j0 + rows) continue; const z = at(i + a, j + b), u = px(i + a, z) - x, v = py(j + b, z) - y, e = u * u + v * v; if (e < 7.5 * d * d) cut(u, v, (e - mine + LOSS[id + b * cols + a]) / 2); }
          if (MARK[id] === 2) { const own = d * d * .2 - mine; if (n) edge.push({ x, y, q: own }); for (const q of parts) { const u = q.x - x, v = q.y - y, l = u * u + v * v; if (l < 9 * d * d && l > 1 && cut(u, v, (l + own - q.q) / 2) && !n) break; } }
          if (!n || !inset(HALF)) continue; for (const q of list) { const s = beside(q, x, y); if (s < q.gap + 2 * d && !bite(-ux, -uy, s - q.gap)) break; } if (!n) continue; } // a shape cuts the cells beside it along its own edge: the white line between them stays even
        const area = own && n > 2 ? middle() : 0; if (own && area < 9) continue; const e = own ? inner() : c.e; if (e < .8) continue;
        let f = LOW + (most - LOW) * tone(x, y) * (calm ? calm(y) : 1); if (swell) f += (1 - f) * swell(x, y); if (clear) f *= clear(x, y); if (own) { f *= smooth(d * .05, d * .27, e); f = Math.min(f, .42 + smooth(.42, .58, e * e * 3.14 / area) + smooth(.8, .97, f)); } if (e * f < 1.2) continue; // what is left of a cell beside a shape becomes a small round dot where the tissue is loose, not a splinter or a half cell
        if (f <= .42) { const r = e * .985 * f * Math.min(1.25, grain / (e + HALF)), a = own ? x + cx : x, b = own ? y + cy : y; g.moveTo(a + r, b); g.arc(a, b, r, 0, PI2); continue; }
        if (own) { const a = look(f, e, grain); if (a) ink(g, x, y, a); continue; }
        const z = Math.round(f * 64); let a = c.looks[z]; if (!a) { load(); cx = cy = 0; a = c.looks[z] = look(z / 64, e, grain); } if (a) ink(g, x, y, a); }
      g.fill(); }
    return edge;
  }

  const DRAW = { bubbles: dots, hexagons: triangles, cells: tissue };
  function draw(g, o) { const env = PAGE.env, holes = []; for (const q of o.holes || []) if (q && q.o) { const b = box(q.o); if (b[3] > o.y0 - 60 && b[1] < o.y1 + 60) holes.push({ o: q.o, gap: q.gap, b }); } g.fillStyle = env.colors.accent; return DRAW[env.shape](g, o, env, holes); }
  window.PATTERN = { draw, off, box, parity: 0 };
})();
