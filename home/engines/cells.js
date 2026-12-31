/* The live file: changes are made here by hand since 30 December 2026. Do not build it again with source/work/live.sh, that would bring an older version back */
/* Cells: one tissue in two levels, like the veins of a wing. A power diagram (weighted Voronoi) of large cells fills the field:
   projects, categories and groups of filler. Large neighbours give long straight sides. Every group is then divided again into small filler cells.
   layout() has three steps. search: many arrangements of plain circles, in the next common window size (rough), so that one pixel or .01 of a weight changes the arrangement only at a few window sizes, far from the common ones.
   relax and polish: the best two become a tissue (up to four while a rule is broken), the best one stays. Then the same tissue is fitted to the exact window and weights.
   settle: the rules of size. First the categories get their room, then the first project (it stays the largest), then the second one; weak projects give area back.
   On a phone packs() does the search: it lays the circles close together, two or three side by side, in a frame that all phones of about the same width share.
   While things move, before() builds the same diagram again from the moving sites, so it ends exactly on the relaxed state. */
{
  const GAP = 6, HALF = GAP / 2, MV = 48, MAX = 200, KIN = 24;          // white gap, most corners of a cell, most large cells, most filler cells of one group
  const mix = (a, b, t) => a + (b - a) * t, clamp = (a, b, x) => Math.min(b, Math.max(a, x)), len = (a, b) => Math.sqrt(a * a + b * b);
  const soft = (a, b, x) => { x = clamp(0, 1, (x - a) / (b - a)); return x * x * (3 - 2 * x); };

  /* ---------- the diagram ---------- */
  const PX = new Float64Array(MAX * MV), PY = new Float64Array(MAX * MV), PE = new Int16Array(MAX * MV).fill(-1), PN = new Int16Array(MAX);
  let ax = new Float64Array(MV), ay = new Float64Array(MV), ae = new Int16Array(MV), bx = new Float64Array(MV), by = new Float64Array(MV), be = new Int16Array(MV), an = 0;
  const sd = new Float64Array(MV), ox = new Float64Array(MV), oy = new Float64Array(MV), hint = new Int16Array(MV);
  /* keep the part of polygon a where x*nx + y*ny <= h; the new edge gets the name e */
  function cut(nx, ny, h, e) {
    let out = 0; const n = an; for (let k = 0; k < n; k++) if ((sd[k] = ax[k] * nx + ay[k] * ny - h) > 1e-9) out++;
    if (!out) return false; if (out === n) { an = 0; return true; }
    let m = 0;
    for (let k = 0; k < n; k++) { const q = k + 1 === n ? 0 : k + 1, a = sd[k], b = sd[q], ia = a <= 1e-9, ib = b <= 1e-9;
      if (ia) { bx[m] = ax[k]; by[m] = ay[k]; be[m++] = ae[k]; }
      if (ia !== ib) { const t = a / (a - b); bx[m] = ax[k] + (ax[q] - ax[k]) * t; by[m] = ay[k] + (ay[q] - ay[k]) * t; be[m++] = ia ? e : ae[k]; } }
    let s = ax; ax = bx; bx = s; s = ay; ay = by; by = s; s = ae; ae = be; be = s; an = m; return true;
  }
  const reach = () => { let r = 0; for (let k = 0; k < an; k++) { const d = ax[k] * ax[k] + ay[k] * ay[k]; if (d > r) r = d; } return 4 * r; };
  /* cells of n sites (X, Y, weight = radius squared) in the box B; the first n0 cells (categories, projects) stay in the smaller box I. Corners are kept relative to the site */
  function diagram(n, X, Y, Q, B, n0, I) {
    for (let i = 0; i < n; i++) { const x = X[i], y = Y[i], q = Q[i], o = i * MV, b = i < n0 ? I : B; let hn = 0; for (let k = 0; k < PN[i]; k++) { const j = PE[o + k]; if (j >= 0 && j < n && j !== i) hint[hn++] = j; }   // the neighbours of last time first: then nearly all others can be skipped
      ax[0] = ax[3] = b[0] - x; ax[1] = ax[2] = b[2] - x; ay[0] = ay[1] = b[1] - y; ay[2] = ay[3] = b[3] - y; ae[0] = -1; ae[1] = -2; ae[2] = -3; ae[3] = -4; an = 4;
      for (let k = 0; k < hn && an; k++) { const j = hint[k], dx = X[j] - x, dy = Y[j] - y; cut(dx, dy, (dx * dx + dy * dy + q - Q[j]) / 2, j); }
      let far = reach(); for (let j = 0; j < n && an; j++) { if (j === i) continue; const dx = X[j] - x, dy = Y[j] - y, d = dx * dx + dy * dy, h = d + q - Q[j]; if (d < 1e-6) { if (Q[j] > q || Q[j] === q && j < i) an = 0; continue; } if (h > 0 && h * h >= d * far) continue; if (cut(dx, dy, h / 2, j)) far = reach(); }
      PN[i] = an; for (let k = 0; k < an; k++) { PX[o + k] = ax[k]; PY[o + k] = ay[k]; PE[o + k] = ae[k]; } }
  }
  const load = i => { const o = i * MV, n = an = PN[i]; for (let k = 0; k < n; k++) { ax[k] = PX[o + k]; ay[k] = PY[o + k]; ae[k] = PE[o + k]; } };
  /* move all sides of polygon a in by e */
  function shrink(e) {
    const n = an; for (let k = 0; k < n; k++) { ox[k] = ax[k]; oy[k] = ay[k]; } const es = ae.slice(0, n);
    for (let k = 0; k < n && an; k++) { const q = k + 1 === n ? 0 : k + 1, x = ox[k], y = oy[k]; let nx = oy[q] - y, ny = x - ox[q]; const l = len(nx, ny); if (l < 1e-7) continue; nx /= l; ny /= l; cut(nx, ny, x * nx + y * ny - e, es[k]); }
    return an > 2;
  }
  const inset = (i, e) => { load(i); return shrink(e); };
  /* area and centre of polygon a */
  let cx = 0, cy = 0;
  function middle() { let s = 0; cx = cy = 0; for (let k = 0; k < an; k++) { const q = k + 1 === an ? 0 : k + 1, c = ax[k] * ay[q] - ax[q] * ay[k]; s += c; cx += (ax[k] + ax[q]) * c; cy += (ay[k] + ay[q]) * c; } if (s < 1e-6) return 0; cx /= 3 * s; cy /= 3 * s; return s / 2; }
  /* distance from a point to the nearest side of polygon a */
  function near1(px, py) { let r = an ? 1e9 : 0; for (let k = 0; k < an; k++) { const q = k + 1 === an ? 0 : k + 1, nx = ay[q] - ay[k], ny = ax[k] - ax[q], l = len(nx, ny); if (l > 1e-7) r = Math.min(r, ((ax[k] - px) * nx + (ay[k] - py) * ny) / l); } return r; }
  let side1 = 0;
  const room = (i, own) => { const o = i * MV, n = PN[i]; let r = n ? 1e9 : 0; side1 = 0; for (let k = 0; k < n; k++) { if (own && PE[o + k] < 0) continue; const q = k + 1 === n ? 0 : k + 1, x = PX[o + k], y = PY[o + k], nx = PY[o + q] - y, ny = x - PX[o + q], l = len(nx, ny); if (l > 1e-7) { const d = (x * nx + y * ny) / l; if (d < r) { r = d; side1 = k; } } } return r; };
  /* largest circle inside cell i: move all sides in until nothing is left */
  function circle(i) { let a = 0, b = 1200, x = 0, y = 0; for (let t = 0; t < 22; t++) { const m = (a + b) / 2; if (inset(i, m)) { a = m; x = y = 0; for (let k = 0; k < an; k++) { x += ax[k] / an; y += ay[k] / an; } } else b = m; } return { x, y, r: a }; }

  /* When the whole section fits the window, the shape switch and the small figure stand in its lower corners. A cell beside them ends in front of them, as in front of another cell.
     The cut comes only when the cells have nearly arrived. It never goes through the name (m: the place of the name): where the shortest cut would, it turns until the name lies whole on its own side. Works on polygon a of cell i */
  function beside(i, r, env, id, m) {
    if (env.phone || env.tall > env.minH + 1) return; const t = S.go ? soft(.7, 1.3, S.t) : 1, x = X[i], y = Y[i], [f, a, , b] = env.keeps; if (!t) return; let text;
    for (const [x0, x1, v, R] of [[f.x, f.x, f.y - y, f.r - 11], [a.x + 1, b.x + 7, a.y - 1 - y, 28]]) { let p = clamp(x0, x1, x) - x, q = v, d = len(p, q); p /= d; q /= d; let h = d - R - 8 + HALF; if (h > r * 2.2 || h < r * .3) continue;
      if (!text) text = env.cats.some(c => c.id === id) ? [] : words(id, m.r).map(([w, c, e]) => [m.x - x, m.y - y + c, w + 4 + HALF, e + 4 + HALF]);
      const need = (p, q) => text.reduce((n, [u, c, w, e]) => Math.max(n, u * p + c * q + Math.abs(p) * w + Math.abs(q) * e), -1e9);
      if (need(p, q) > h) { let near = 1e9, p1 = p, q1 = q; for (const [u, c, w, e] of text) { const k = clamp(u - w, u + w, clamp(x0, x1, x + u) - x), g = clamp(x0, x1, x + k) - x - k, l = v - clamp(c - e, c + e, v), z = len(g, l); if (z < near && z > 1) { near = z; p1 = g / z; q1 = l / z; } }
        const p0 = p, q0 = q; for (let k = 1; k < 9 && need(p, q) > h; k++) { p = mix(p0, p1, k / 8); q = mix(q0, q1, k / 8); d = len(p, q) || 1; p /= d; q /= d; h = Math.min((x0 - x) * p, (x1 - x) * p) + v * q - R - 8 + HALF; } h = Math.max(h, need(p, q)); }
      cut(p, q, h + (1 - t) * 40, -6); }
  }

  /* where the name of cell i stands: in the largest circle, moved towards the middle of the cell as long as a circle of the wanted size still fits */
  const KEPT = 98, LEAST = 43, FEW = 10, TIMES = 6, FIRM = .5, SLIDE = .05, AHEAD = 60, BRAKE = .15, PRESS = 20;                                                    // see push() and before()
  const spot = { x: 0, y: 0, r: 0 }, PIC = 70.5;   // PIC: a picture needs this radius, below it is half faded
  function name(i, want, exact) { const c = circle(i), full = Math.min(want, c.r - HALF), r = exact ? full : Math.max(full * mix(.88, 1, soft(60, 100, want)), want > 66 ? Math.min(full, PIC) : 0); load(i); middle(); let t = 0; const u = cx - c.x, v = cy - c.y; for (let a = 0, b = 1, k = 0; k < 12; k++) { const m = k ? (a + b) / 2 : 1; if (near1(c.x + u * m, c.y + v * m) - HALF >= r - .01) { t = a = m; if (!k) break; } else b = m; } spot.x = c.x + u * t; spot.y = c.y + v * t; spot.r = Math.min(full, near1(spot.x, spot.y) - HALF); return spot; }

  /* ---------- how large groups and filler are, and how full the filler is drawn, by distance to the chosen category ---------- */
  const reachOf = env => env.phone ? env.H0 * .8 : len(env.W * .7, env.H0 * .6);
  const groupAt = (d, D, env) => mix(env.phone ? 74 : clamp(96, 150, env.rMax * .56), env.phone ? 44 : 60, soft(0, D * .85, d));
  const grainAt = (d, D, env) => mix(env.phone ? 27 : 45, env.phone ? 15 : 21, soft(0, D * .8, d));
  const fullAt = (d, D) => mix(1, .3, soft(D * .12, D * .95, d));
  const PLAIN = .2, RISE = 70;                                                   // how full a cell is in the quiet zone, as in pattern.js; the groups may rise so far above the first row, until the cells of the page stop them
  const PUSH = 8, OUT = 48, ROOF = 78;                                          // projects stay this far inside the screen; the tissue runs on this far outside
  const edgeOf = env => env.phone ? 6.5 : 12, topOf = env => env.cats[0].y - env.cats[0].r - HALF;
  const boxes = (env, h) => { const t = topOf(env), foot = env.phone || h <= env.minH + 1 ? h - 4 : Math.min(h, env.tall || h) - 8; return [[-OUT, t, env.W + OUT, h + OUT], [edgeOf(env) - HALF, t, env.W - edgeOf(env) + HALF, foot]]; };   // foot: on a page that scrolls the cells end inside the section, also when another subject decides its height
  const info = id => (window.PROJECTS || []).find(p => p.id === id) || { name: '', line: '' };
  const wordy = id => info(id).line.length > 48, fit = (r, p) => wordy(p.id) && r >= 137 && r < 146 ? 137 : r;   // from r = 138 the shell adds one line of text; long lines need a little more room than that
  const tight = id => { const n = info(id).name; return n.length > 13 || n.split(' ').some(x => x.length > 9) ? 84 : 72; };   // least radius of a picture cell: its name has to fit
  const size = (p, s) => p.r < 66 ? p.r : Math.max(Math.min(p.r, Math.max(tight(p.id), p.keep || 0)), p.r * s);
  /* the first two projects keep the radius that their line of text needs, if the shell asks for so much. The others give way */
  const keeps = (list, m) => list.forEach((p, i) => { p.keep = i < m && p.ask >= 137.9 ? wordy(p.id) ? p.ask >= 147 ? 147 : 0 : 139 : 0; if (i === 1 && p.keep && p.w < list[0].w) { const a = list[0], v = p.keep * 1.035; if (a.r < v) p.keep = 0; else a.keep = Math.max(a.keep, v); } });
  const letters = new Map(), long = id => { let n = letters.get(id); if (n === undefined) letters.set(id, n = info(id).name.length); return n; };
  const half = (id, r) => Math.min(r * .78, Math.max(26, long(id) * Math.min(38, Math.max(14, r * .17)) * .3));   // half of the width of a name on a picture

  /* The real text of a cell with a picture: two boxes (name, line), each as [half of its width, middle, half of its height] from the middle of the cell. Below the radius lineFrom there is only a name */
  const lineFrom = id => wordy(id) ? 146 : 138, texts = new Map(), broad = id => { let n = texts.get(id); if (n) return n; const a = info(id).line.split(' '); n = 1e9; for (let i = 1; i <= a.length; i++) n = Math.min(n, Math.max(a.slice(0, i).join(' ').length, a.slice(i).join(' ').length)); texts.set(id, n); return n; };   // letters of the longer one of two even lines
  const block = (id, r) => { const f = clamp(14, 38, r * .17), g = clamp(15, 18, r * .078), top = r < 138 ? r * .44 + 7 : r * .22 + 12; return [[long(id) * f * (info(id).name === info(id).name.toUpperCase() ? .295 : .26), top + f * .55, f * .42], [broad(id) * g * .22, top + f * 1.1 + 5 + g * 1.22, g]]; };
  /* the same for every cell on a wide screen: a pale one has its name in the middle */
  const words = (id, r) => { if (r >= 66) return block(id, r).slice(0, r < 138 ? 1 : 2); const n = info(id).name.split(' '), f = clamp(12, 14, r * 3.3 / Math.max(...n.map(a => a.length))), all = long(id) * f * .29, two = n[1] && all > r * .8; return [[Math.min(r * .82, two ? Math.max(...n.map(a => a.length)) * f * .29 : all), 0, f * (two ? 1.05 : .45)]]; };
  /* does it touch the figure or the shape buttons? Then out gets the shorter way away from them. more = free space above and below them */
  const HAND = [34, 27];   // half width and half height of one third of the shape buttons. The figure is as wide as high
  function covered(env, x, y, r, id, more, n = 2) { let hit = false; for (const [w, m, h] of block(id, r).slice(0, n)) env.keeps.forEach((K, i) => { const u = x - K.x, t = y + m - K.y, f = i % 4 ? 0 : env.phone ? HAND[0] : env.keeps[0].r - 8, a = w + (f || HAND[0]) + 1 - Math.abs(u), b = h + (f || HAND[1]) + more - Math.abs(t); if (a <= 0 || b <= 0) return; hit = true; if (a < b) out.x += u > 0 ? a : -a; else out.y += t > 0 ? b : -b; }); return hit; }

  /* ---------- the rough input of the search: a slightly other window or weight leads to the same arrangement ---------- */
  const near = (v, s) => Math.round(v / s - 1e-4) * s;
  /* The search always works in a window of one of these sizes, and its arrangement is then fitted to the real window. So the arrangement changes only halfway between two of them, and these places are far from common sizes */
  const WIDE = [320, 342, 354, 361, 375, 391, 403, 413, 429, 441, 480, 540, 600, 667, 720, 756, 822, 910, 966, 1024, 1096, 1166, 1280, 1366, 1440, 1470, 1524, 1600, 1672, 1728, 1796, 1920, 2050, 2270, 2560, 3000, 3440, 3840],
    HIGH = [360, 390, 430, 480, 530, 582, 618, 648, 703, 724, 772, 798, 856, 900, 948, 1010, 1080, 1170, 1280, 1366, 1440, 1600, 1760, 1920, 2160];
  const common = (list, v) => { const n = list.length, a = list[0], z = list[n - 1]; if (v < a * .97 || v > z * 1.04) return Math.max(near(v, 60), 60); let k = 0; while (k < n - 1 && v >= (list[k] + list[k + 1]) / 2) k++; return list[k]; };
  const EDGES = [.2, .29, .34, .38, .42, .48, .52, .585, .64, .68, .72, .76, .85, .9, .96], RSTEP = 12;   // limits of the classes of weights: none of them is close to a weight of today, so a small change of one weight keeps the arrangement
  const klass = w => { const k = EDGES.filter(e => e <= w).length; return k === 0 ? .1 : k === EDGES.length ? 1 : (EDGES[k - 1] + EDGES[k]) / 2; };
  /* the largest radius that the shell asks for in a window, without its steps of 2: only the relation to env.rMax counts, so another rule in the shell does no harm */
  const usual = (env, W, minH, rMin) => { const low = Math.min(200, Math.max(150, W * .138)), top = Math.min(400, Math.max(W * .167, Math.min(200, W * .24)), minH * .33), share = R => env.projects.reduce((s, p) => s + Math.PI * (rMin + (R - rMin) * p.w) ** 2, 0) / (W * minH), at = aim => { let a = 60, b = 420; for (let t = 0; t < 14; t++) { const m = (a + b) / 2; if (share(m) < aim) a = m; else b = m; } return a; };
    return Math.max(Math.min(low, Math.max(150, at(.6))), Math.min(top, at(minH > W ? .56 : .45))); };
  function rough(env) {
    if (env.phone) return frame(env);
    const W = common(WIDE, env.W), minH = env.minH - env.vh + common(HIGH, env.vh), k = W / env.W, rMin = near(near(env.rMin - 52, 5.15) + 52, .01), rMax = near(usual(env, W, minH, rMin) * near(env.rMax / usual(env, env.W, env.minH, env.rMin), .1), .01);
    const projects = env.projects.map((p, i) => { const w = klass(p.w), r = rMin + (rMax - rMin) * w, own = Math.max(i ? 0 : Math.min(p.r, 147), rMin + (rMax - rMin) * p.w), least = tight(p.id); return { id: p.id, w, i, ask: i < 2 ? Math.max(own, r) : r, r: env.every || own > (least > 80 ? 82.5 : 69.5) ? Math.max(r, least) : Math.min(r, 61), at: p.at }; }).sort((a, b) => b.w - a.w || (a.w > .2 ? a.i - b.i : a.id < b.id ? -1 : 1));
    const fine = v => near(v, .01), part = x => fine(near(x / env.W, .01) * W), dx = near(env.gut * k, 4) - env.gut, cats = env.cats.map(c => { const r = fine(near(c.r - 62, 10.815) + 62); return { id: c.id, x: part(c.x), y: near(c.y - c.r, 2) + r, r }; }), up = y => fine(cats[0].y + near(y - env.cats[0].y, 4));
    for (const p of projects) p.at = { x: part(p.at.x), y: up(p.at.y) };
    return { ...env, W, minH, vh: 0, projects, rMax, rMin, cats, attractor: { x: part(env.attractor.x), y: up(env.attractor.y) }, keeps: env.keeps.map(K => ({ x: fine(K.x > env.W / 2 ? K.x + W - env.W - dx : K.x + dx), y: fine(K.y + minH - env.minH), r: K.r + (env.vh > env.W * 1.4 ? 0 : env.vh > env.W ? 2 : 3) })) };
  }

  /* ---------- rules for the places of the projects ---------- */
  /* a weaker project stays below a stronger one: from a difference d of about .1 on, and the more the larger it is. Returns how much lower it should be, or -1e9 */
  const below = (d, first, phone) => phone ? d >= .12 ? 0 : d >= .1 || first ? -4 : -1e9 : d >= .1 ? Math.min(60, (d - .1) * 130) : first && d >= .04 ? -4 : -1e9;
  /* the way (vector out) that brings a cell with its name out from under the figure and the shape buttons */
  const out = { x: 0, y: 0 };
  function hidden(env, x, y, r, id) { if (env.phone) return veiled(env, x, y, tag(id, r)); out.x = out.y = 0; let hit = false; const big = r >= 66, near = r * .6 + 8, wide = big ? half(id, r) : 0, ny = y + r * (r < 132 ? .56 : .47), pad = r < 132 ? 9 : 22, list = env.keeps;
    for (let i = 0; i < list.length; i++) { const K = list[i], v = y - K.y; if (v + r < -K.r - 40) continue; const u = x - K.x, dd = u * u + v * v, q = near + K.r; if (dd < q * q) { const d = Math.sqrt(dd) || 1, w = q - d; hit = true; out.x += u / d * w; out.y += v / d * w; }
      if (!big) continue; const a = Math.max(0, Math.abs(u) - wide), b = K.r + 9; if (a >= b) continue; const h = Math.sqrt(b * b - a * a) + pad, t = ny - K.y, w = h - Math.abs(t); if (w > 0) { hit = true; out.y += t > 0 ? w : -w; } } return hit; }

  /* ---------- circles first: they are fast, so many arrangements can be tried ---------- */
  const PADS = 8, SMALLEST = .86;
  /* the circles start small and grow until they fill the space down to F (or, if "free", push F down until they have their full size). They are pulled up and to their subject on the way */
  function grow(E, x, y, r, F, free, least = 0) {
    const P = E.projects, n = P.length, C = E.cats, e = 34, roof = topOf(E) + ROOF, big = P.map(p => size(p, 1)), low = P.map(p => size(p, SMALLEST)), need = big.reduce((s, r) => s + Math.PI * (r + 4) ** 2, 0) / (E.W - 2 * e) / .82 + roof + 14, fix = new Float64Array(n * n), T = 130, deep = Math.min(...E.keeps.map(K => K.y - K.r)) - 24; if (free) F = Math.max(F, need); let s = START, left = 0;
    for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) fix[i * n + j] = below(P[j].w - P[i].w, j === 0, false);
    const set = () => { for (let i = 0; i < n; i++) r[i] = s < SMALLEST ? Math.max(P[i].keep, low[i] * s / SMALLEST) : mix(low[i], big[i], (s - SMALLEST) / (1 - SMALLEST)); };
    for (let t = 0; t < T + 50; t++) { if (t === 60 && s < least - CUT2 || t === 90 && s < least - .05) return { s, F, left: 1e3 }; const a = Math.max(0, t < 25 ? 1 : 1 - (t - 25) / 75); if (t < T) { if (s >= 1 && left < .8 && t > 100) break; if (s < 1 && left < 4.5) s = Math.min(1, s + (left < 2.5 ? .005 : .0025)); else if (left > 3 && t > 40) { if (free) F *= 1.0025; else if (left > 5) s -= .0025; } } else if (left < STOP) break; else if (left > 1.5 && t % 6 === 0) { if (free) F *= 1.006; else s -= .006; } set(); left = 0;
      for (let i = 0; i < n; i++) { const p = P[i]; y[i] -= a * 1.4; x[i] += clamp(-1.4, 1.4, (p.to - x[i]) * .02) * a * (E.every ? 1 : .3 + .7 * p.w); }
      for (let i = 0; i < n; i++) { for (let j = 0; j < i; j++) { const u = x[i] - x[j], v = y[i] - y[j], q = r[i] + r[j] + PADS, dd = u * u + v * v;
            if (dd < q * q) { const d = Math.sqrt(dd) || 1, w = q - d, m = .5 * w / d; if (w > left) left = w; x[i] += u * m; y[i] += v * m; x[j] -= u * m; y[j] -= v * m; }
            const w = y[j] + fix[i * n + j] - y[i]; if (w > 0) { y[i] += w * .3; y[j] -= w * .2; if (w * .4 > left) left = w * .4; } }
        for (const c of C) { const u = x[i] - c.x, v = y[i] - c.y, q = r[i] + c.r + PADS, dd = u * u + v * v; if (dd < q * q) { const d = Math.sqrt(dd) || 1, w = q - d; if (w > left) left = w; x[i] += u / d * w; y[i] += v / d * w; } }
        if (y[i] + r[i] > deep && hidden(E, x[i], y[i], r[i], P[i].id)) { left = Math.max(left, len(out.x, out.y) * .5); x[i] += out.x * .7; y[i] += out.y * .7; }
        x[i] = clamp(e + r[i], E.W - e - r[i], x[i]); y[i] = clamp(roof + r[i], Math.max(roof + r[i], F - 14 - r[i]), y[i]); } }
    return { s, F, left };
  }
  /* first rows for a wide screen: the strongest above, every row filled up to "fill". turn: which way the row runs */
  function rows(E, r, fill, turn) {
    const W = E.W, n = r.length, e = 34, list = []; let row = [], sum = 0; for (let i = 0; i < n; i++) { const d = 2 * r[i] + PADS; if (row.length && sum + d > (W - 2 * e) * (list.length ? Math.max(.96, Math.min(1.06, fill)) : fill)) { list.push([row, sum]); row = []; sum = 0; } row.push(i); sum += d; } if (row.length) list.push([row, sum]);
    const x = new Float64Array(n), y = new Float64Array(n); let top = topOf(E) + ROOF, k = 0;
    for (const [row, sum] of list) { const m = row.length, by = new Array(m), P = E.projects;
      if (E.every) { const s = row.slice().sort((a, b) => P[a].at.x - P[b].at.x || a - b); if (turn & 1 && m > 2) { const a = row[0], q = s.indexOf(a); s.splice(q, 1); s.splice((m - (turn & 2 ? 0 : 1)) >> 1, 0, a); } if (turn & 4 && k) s.reverse(); s.forEach((v, i) => by[i] = v); }
      else { let c = clamp(0, m - 1, Math.floor(E.attractor.x / W * m) + (turn & 2 ? 1 : 0)), a = c, b = c; by[c] = row[0]; let left = !!(turn & 1) !== !!(k & 1 && turn & 4); for (let i = 1; i < m; i++) { if (a === 0 || !left && b < m - 1) by[++b] = row[i]; else by[--a] = row[i]; left = !left; } }
      const gap = Math.max(0, (W - 2 * e - sum) / m); let at = e, h = 0; for (const i of by) { x[i] = at + gap / 2 + r[i]; at += gap + 2 * r[i] + PADS; h = Math.max(h, r[i]); y[i] = top + r[i]; } top += h * 1.72; k++; }
    return { x, y, first: list[0][0].length };
  }
  /* ---------- the phone: two or three projects side by side ----------
     The same dense cluster as on a wide screen, only smaller: everything follows the width. All common phones are one drawing in a frame of 390 px, and solve() fits it to the real width.
     packs() lays the circles down one after the other, the strongest first, each into a corner between two others (or a side of the window). It follows many ways at the same time and keeps the closest ones. */
  const FRAMES = [[312, 320], [330, 342], [355, 390], [510, 556], [600, 650]], lowOf = W => clamp(45, 74, W * .125), highOf = W => Math.max(76, W * .235), catOf = W => Math.round(clamp(43, 60, W * .118));   // from this width on: the width of the frame. The rest as in the shell
  const STEP = 8, SMALL = .88, LARGE = 1.12;   // windows whose height differs by less than STEP get the same drawing. SMALL, LARGE: so far the size of a project may differ from what the shell asks for
  /* the rough window of a phone. The places of the figure and of the shape button are a little larger here, so that they are free in every window with this frame */
  function frame(env) {
    const [from, W] = FRAMES.filter(f => f[0] <= env.W).pop() || FRAMES[0], k = env.W / W, tight = Math.min(k, from / W), about = (v, s, a) => near(v / k - a, s) + a, part = x => near(near(x / env.W, .01) * W, .01);
    const rMin = lowOf(W) * near(env.rMin / lowOf(env.W), .1), rMax = highOf(W) * near(env.rMax / highOf(env.W), .1), r = (catOf(W) + 1) * near(env.cats[0].r / catOf(env.W), .1), minH = Math.floor((env.minH / k - 3) / STEP) * STEP + 3;
    const projects = env.projects.map((p, i) => { const w = klass(p.w), least = lowest(p) / tight; return { id: p.id, w, i, least, r: Math.max(least, rMin + (rMax - rMin) * w), at: { x: part(p.at.x), y: r + 14 } }; }).sort((a, b) => b.w - a.w || (a.w > .2 ? a.i - b.i : a.id < b.id ? -1 : 1));
    const keeps = env.keeps.flatMap((K, i) => [0, STEP - 1].map(v => i ? { x: about(K.x, 10, 42), y: minH - about(env.minH - K.y, 10, 40) + v, r: about(K.r, 8, 34) + 2 } : { x: W - about(env.W - K.x, 6, 49), y: minH - about(env.minH - K.y, 6, 49) + v, r: about(K.r, 4, 48.5) }));
    return { ...env, W, minH, vh: 0, projects, rMin, rMax, cats: env.cats.map(c => ({ id: c.id, x: part(c.x), y: r + 14, r })), attractor: { x: part(env.attractor.x), y: r + 14 }, keeps, space: 6.4 / tight, edge: edgeOf(env) / tight, deep: Math.min(...keeps.map(K => K.y - K.r)) };
  }
  /* the name of a phone cell of radius r, as the shell writes it: [half of its width, its upper and its lower end from the middle of the cell] */
  const tags = {}, SIGN = { standardscout: 1.06 }, lowest = p => (p.least || 36) * (SIGN[p.id] || 1);   // SIGN: the number low in this picture is only whole in a cell that is a little larger than its name needs
  function tag(id, r) {
    const own = tags[id] || (tags[id] = []), key = r * 2 | 0; let t = own[key]; if (t) return t; const n = info(id).name, em = n === n.toUpperCase() ? .61 : .55, e = n.split(' ').map(a => a.length * em), all = e.reduce((a, b) => a + b + .24), f = clamp(12, 24, r * .175), wide = y => y < r ? 2 * Math.sqrt(r * r - y * y) - 7 : 0;
    for (const c of [.44, .38, .32, .26, .2, .14]) { const y = c * r + 5, one = all * f <= wide(y + f * .92) || c === .14 && !e[1]; if (one || e[1] && (c < .34 && Math.max(e[0] * f, e[1] * f - 6) <= wide(y + f * 1.5) || c === .14)) { t = [(one ? all : Math.max(...e)) * f / 2, y, y + f * (one ? 1.15 : 2.2)]; break; } }
    return own[key] = t;
  }
  const BESIDE = 4;
  /* does this name lie under the figure or the shape button? out: the way out */
  function veiled(env, x, y, [w, a, b]) { let hit = false; out.x = out.y = 0;
    for (const K of env.keeps) { const u = Math.sign(x - K.x) * Math.max(0, Math.abs(x - K.x) - w), v = y + a > K.y ? y + a - K.y : y + b < K.y ? y + b - K.y : 0, d = len(u, v), q = K.r - (K.r > 40 ? BESIDE : 7); if (d >= q) continue; hit = true; if (d < 1) { const m = y + (a + b) / 2 > K.y ? 1 : -1; out.y += m * (q + (b - a) / 2 - Math.abs(y + (a + b) / 2 - K.y)); } else { out.x += u / d * (q - d); out.y += v / d * (q - d); } } return hit; }
  /* how much of the picture of a phone cell lies under the figure, 0 to 1. The picture is the part of the circle above the name; K is his place, with more room around him than he needs himself */
  function shade(K, x, y, r, id) { const u = K.x - 2 - x, v = K.y - 2 - y, R = K.r - 5; if (u * u + v * v > (r + R) * (r + R)) return 0; const low = tag(id, r)[1] - 5, step = r / 5; let all = 0, dark = 0;
    for (let b = -r + step / 2; b < low; b += step) { const w = Math.sqrt(r * r - b * b), h = R * R - (b - v) * (b - v), c = h > 0 ? Math.sqrt(h) : 0; all += w * 2; if (c) dark += Math.max(0, Math.min(w, u + c) - Math.max(-w, u - c)); } return dark / all; }
  const SEEN = .38, DARK = 24;   // so much of a picture may lie under him without a price; the price for more
  /* the parts of the height with two or more, and with three or more projects side by side */
  const steps = new Int8Array(2000);
  function across(y, r) { const n = y.length; let a = 1e9, b = 0, two = 0, three = 0; for (let i = 0; i < n; i++) { a = Math.min(a, y[i] - r[i]); b = Math.max(b, y[i] + r[i]); } a += 12; const m = clamp(1, 1990, Math.ceil((b - 12 - a) / 6)); steps.fill(0, 0, m + 1);
    for (let i = 0; i < n; i++) { steps[clamp(0, m, Math.ceil((y[i] - r[i] * .92 - a) / 6))]++; steps[clamp(0, m, Math.ceil((y[i] + r[i] * .92 - a) / 6))]--; } for (let k = 0, v = 0; k < m; k++) { v += steps[k]; if (v > 1) two++; if (v > 2) three++; } return [two / m, three / m]; }
  const WAYS = 20, CORNERS = 5, FULL = .89, DENSE = .72, EMPTY = 22;   // ways that are followed at the same time; places that are tried for every project on each way; size of the projects in the subject that needs most room; how close circles usually get; how far from every circle a hole begins
  const kx = new Float64Array(64), ky = kx.slice(), kr = kx.slice(), sx = kx.slice(), sy = kx.slice(), FX = new Float64Array(200), FY = FX.slice();
  /* r: radii, ord: the order in which the projects are laid down, take: gets every arrangement */
  function pack(E, r, ord, have, take) {
    const P = E.projects, n = P.length, W = E.W, C = E.cats, e = E.edge, first = C[0].y, low = E.deep; let ways = [{ from: null, x: 0, y: 0, c: 0 }]; const old = have.x.length; have.x.forEach((v, k) => { sx[k] = v; sy[k] = have.y[k]; });
    const trace = (q, k) => { for (; q.from; q = q.from) { sx[--k] = q.x; sy[k] = q.y; } };   // the places of all circles on this way
    for (let i = old; i < n; i++) { const me = ord[i], ri = r[me], own = P[me].w, words = tag(P[me].id, ri), a0 = e + ri, a1 = W - a0, next = [], seen = new Set();
      for (const S of ways) { trace(S, i); let least = first + ri * .5, most = 1e9, m = 0, f = 0, hit = 0; for (let j = 0; j < i; j++) { const q = ord[j], d = P[q].w - own; if (d >= .1 || !q) least = Math.max(least, sy[j] - (d >= .12 || !q ? 0 : 4)); if (d <= -.1 || !me) most = Math.min(most, sy[j] + (d <= -.12 || !me ? 0 : 4)); }
        for (let j = 0, z = C.length; j < z + i; j++) { const c = j < z ? C[j] : null, k = j - z, y = c ? c.y : sy[k], q = ri + (c ? c.r : r[ord[k]]) + E.space; if (y + q > least) { kx[m] = c ? c.x : sx[k]; ky[m] = y; kr[m++] = q; } }   // only what is low enough to be in the way
        const free = (x, y) => { if (x < a0 - .01 || x > a1 + .01 || y < least - .01 || y > most) return false; for (let j = 0, k = hit; j <= m; k = j++) { if (k >= m) continue; const u = x - kx[k], v = y - ky[k], q = kr[k] - .05; if (u * u + v * v < q * q) { hit = k; return false; } } return true; };   // most often the next place fails at the same circle
        const add = (x, y) => { if (!free(x, y)) return; let t = 0; if (y + ri > low) while (veiled(E, x, y, words) && t++ < 40) y += 4; if (f < FX.length && (!t || free(x, y))) { FX[f] = x; FY[f++] = y; } };
        add(a0, least); add(a1, least);
        for (let j = 0; j < m; j++) { const q = kr[j], qq = q * q, h = least - ky[j], x0 = kx[j], y0 = ky[j]; for (let s = 0; s < 2; s++) { const x = s ? a1 : a0, u = x - x0; if (u * u < qq) add(x, y0 + Math.sqrt(qq - u * u)); } if (h * h < qq) { const u = Math.sqrt(qq - h * h); add(x0 - u, least); add(x0 + u, least); }
          for (let k = 0; k < j; k++) { const u = kx[k] - x0, v = ky[k] - y0, dd = u * u + v * v, p = kr[k]; if (dd > (p + q) * (p + q) || dd < 1) continue; const t = (qq - p * p + dd) / (2 * dd), z = qq - t * t * dd; if (z < 0) continue; const w = Math.sqrt(z / dd), x = x0 + u * t, y = y0 + v * t; add(x - v * w, y + u * w); add(x + v * w, y - u * w); } }
        for (let had = 0; had < CORNERS;) { let b = -1, y = 1e9; for (let k = 0; k < f; k++) if (FY[k] < y) { y = FY[k]; b = k; } if (b < 0) break; const x = FX[b]; FY[b] = 1e9; const c = S.c + y * ri * ri, key = (Math.round(c / 400) * 1009 + Math.round(x / 4)) * 521 + Math.round(y / 4) & 1073741823; if (seen.has(key)) continue; seen.add(key); had++; next.push({ from: S, x, y, c }); } }
      ways = next.sort((a, b) => a.c - b.c).slice(0, WAYS); }
    for (const q of ways) { trace(q, n); const x = new Float64Array(n), y = new Float64Array(n); ord.forEach((i, k) => { x[i] = sx[k]; y[i] = sy[k]; }); take(x, y, sx, sy); }
  }
  function packs(E, seed = 7) {
    const P = E.projects, W = E.W, C = E.cats[0], roof = C.y + C.r, list = [], mass = (w, f) => P.reduce((s, p) => s + (Math.max(p.least, f * (E.rMin + (E.rMax - E.rMin) * w(p))) + E.space / 2) ** 2, 0), own = f => mass(p => p.w, f), most = f => Math.max(own(f), ...(window.CATS || []).map(c => mass(p => (info(p.id).w || {})[c.id] || 0, f)));
    /* all three subjects end at the same height: the one that needs most room gets smaller cells. In a tall window they are larger and stand a little further apart */
    const need = f => roof + most(f) * Math.PI / W / DENSE, low = E.minH - 14; let full = FULL, end = need(full); if (low > end) { full = Math.min(ROOMY, full * Math.sqrt((low - roof) / (end - roof))); end = Math.min(low, need(full) * LOOSE); }
    /* First five sizes. Then the best three are changed a little, again and again: the first cells stay (up to KEEP of them), the others get another size and another order, and what is better stays */
    const s0 = clamp(.9, 1, full * Math.sqrt(most(full) / own(full))), FIRST = [0, -.02, .02, -.04, .04], TURNS = 70, KEEP = 9, GOOD = 5, FAIR = 8, POOR = 12; let last = 0, best = [], least = 1e9; const chance = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let t = 0; t < (least < FAIR ? TURNS : least < POOR ? 2 * TURNS : 5 * TURNS) && (t < 20 || least > GOOD && t - last < (least < POOR ? 30 + 2 * least : 170)); t++) {
      const fresh = t < FIRST.length, at = t % best.length, from = fresh ? { s: s0 + FIRST[t], key: P.map(p => p.w), part: P.map(() => 1), ord: P.map((_, i) => i), x: [], y: [] } : best[at], old = fresh ? 0 : Math.floor(chance() * KEEP), key = from.key.slice(), part = from.part.slice(), rest = from.ord.slice(old), r = new Float64Array(P.length);
      if (!fresh) { for (const i of rest) { if (i) key[i] += (chance() - .5) * .05; part[i] = clamp(.9, 1.1, part[i] + (chance() - .5) * .2); } rest.sort((a, b) => key[b] - key[a]); }
      const ord = from.ord.slice(0, old).concat(rest), more = 20 * Math.abs(from.s - s0); P.forEach((p, i) => r[i] = Math.max(p.least, clamp(p.r * SMALL, p.r * LARGE, p.r * from.s * part[i]))); for (let i = P.length - 1; i > 0; i--) for (let j = 0; j < i; j++) if (P[j].w - P[i].w >= .1) { r[j] = Math.max(r[j], P[i].least - 1); r[i] = Math.max(P[i].least, Math.min(r[i], r[j])); } let mine = { ...from, cost: 1e8 };
      pack(E, r, ord, { x: from.x.slice(0, old), y: from.y.slice(0, old), c: 0 }, (x, y, px, py) => { extend(y, r, end); const cost = more + verdict(E, x, y, r, end, Math.min(mine.cost, least) + 3 - more); if (cost > 1e6) return; list.push({ x, y, r, s: from.s, left: 0, cost }); if (cost < mine.cost) mine = { s: from.s, key, part, ord, x: Array.from(px.subarray(0, P.length)), y: Array.from(py.subarray(0, P.length)), cost }; });
      if (fresh) best.push(mine); else if (mine.cost < from.cost) best[at] = mine; if (mine.cost < least - .2) last = t; least = Math.min(least, mine.cost); if (t === FIRST.length - 1) best = best.sort((a, b) => a.cost - b.cost).slice(0, 3); if (t === TURNS / 2 && least < FAIR) best = best.sort((a, b) => a.cost - b.cost).slice(0, 1); }
    for (const q of list) { q.H = Math.max(E.minH, bottom(q.y, q.r)); q.end = end; }
    const some = []; for (const q of list.sort((a, b) => a.cost - b.cost)) { if (some.length >= MANY || q.cost > least + 25) break; if (!some.some(h => like(E, h, q))) some.push(q); } return some;   // only really different ones
  }
  /* how good an arrangement of circles is on a phone: rows of two and three, one end for all subjects, no holes, a full last row, nobody alone, the first one near its subject */
  function verdict(E, x, y, r, end, most) {
    const P = E.projects, n = P.length, W = E.W, [two, three] = across(y, r); let b = 0, c = 160 * Math.max(0, .91 - two) + 20 * Math.max(0, .97 - two) + 160 * Math.max(0, .33 - three) + 15 * Math.max(0, .42 - three); for (let i = 0; i < n; i++) b = Math.max(b, y[i] + r[i]);
    c += Math.max(end - b, (b - end) * LONGER) / W * 40;
    for (let i = 0; i < n; i++) { let near = 0; for (let j = 0; j < n; j++) if (j !== i && len(x[i] - x[j], y[i] - y[j]) - r[i] - r[j] < 16) near++; if (near < 2) c += 1.5; if (y[i] + r[i] > E.deep && hidden(E, x[i], y[i], r[i], P[i].id)) c += 1 + len(out.x, out.y) * .1; const d = shade(E.keeps[0], x[i], y[i], r[i], P[i].id) - SEEN; if (d > 0) c += DARK * d; }
    if (c > most) return 1e9; let hole = 0; const step = 24, C = E.cats, m = n + C.length; for (let i = 0; i < m; i++) { kx[i] = i < n ? x[i] : C[i - n].x; ky[i] = i < n ? y[i] : C[i - n].y; kr[i] = (i < n ? r[i] : C[i - n].r) + EMPTY; }
    for (let v = C[0].y + C[0].r; v < b; v += step) { let full = 0; for (let i = 0; i < m; i++) { const h = v - ky[i], z = kr[i] * kr[i] - h * h; if (z <= 0) continue; const w = Math.sqrt(z), e = Math.floor((kx[i] + w) / step - .5); for (let k = Math.max(0, Math.ceil((kx[i] - w) / step - .5)); k <= e; k++) full |= 1 << k; }   // one bit for every point of this row that lies in a circle or close to it
      for (let k = 0, u = step / 2; u < W; k++, u += step) if (!(full >> k & 1)) { let d = Math.min(40, Math.min(u, W - u) + 14 - EMPTY); for (let i = 0; i < m && d > 0; i++) d = Math.min(d, len(kx[i] - u, ky[i] - v) - kr[i]); if (d > 0) hole += d * (v < b - 60 ? 1 : .6); } }
    return c + hole * step * step / (W * W) * 1.2 + 2 * Math.abs(x[0] - P[0].at.x) / W;
  }
  /* every subject ends at the foot of the section: its rows go a little further apart, down to this height, and the cells grow into the room between them */
  function extend(y, r, end) { const n = y.length; let a = 1e9, b = 0, i = 0; for (let k = 0; k < n; k++) { a = Math.min(a, y[k]); if (y[k] + r[k] > b) { b = y[k] + r[k]; i = k; } } const f = clamp(1, 1.15, (end - r[i] - a) / Math.max(1, y[i] - a)); if (f > 1) for (let k = 0; k < n; k++) y[k] = a + (y[k] - a) * f; }
  /* what is still wrong with an arrangement in the real window: [how many rules are broken, the price] */
  const WHOLE = .665, SEEDS = [0, 91, 11, 67], DROP = 16, ROOMY = .9, LOOSE = 1, LONGER = 4, TRIES = 4, LATER = 3, MANY = 14;
  function rate(env, { items }) {
    const P = env.projects, N = P.map(p => items[p.id]), [two, three] = across(N.map(n => n.y), N.map(n => n.r)); let bad = (two < .854) + (three < .254), cost = 200 * (Math.max(0, .865 - two) + Math.max(0, .265 - three));
    P.forEach((p, i) => { P.forEach((q, j) => { if (p.w - q.w < .15) return; const a = N[i].y - N[j].y - 5, b = N[j].r - N[i].r - 2.8; if (a > 0) { bad++; cost += 2 + a * .3; } if (b > 0) { bad++; cost += 2 + b * .3; } }); const low = p.least - .5 - N[i].r, d = shade(env.keeps[0], N[i].x, N[i].y, N[i].r, p.id) - .5; if (low > 0) { bad++; cost += 2 + low; } if (d > 0) { bad++; cost += 2 + DARK * d; } if (N[i].seen < WHOLE) { bad++; cost += 2 + 60 * (WHOLE - N[i].seen); } if (hidden(env, N[i].x, N[i].y, N[i].r, p.id)) { const h = len(out.x, out.y); if (h > 3.5) bad++; cost += h * .3; } });
    return [bad, cost];
  }
  /* another subject needs a little more: which arrangement looks best with these rows? */
  function stretch(E, list) {
    const H = E.tall || 0, best = list.filter(t => !H || t.H <= H + 1).map(t => { const y = t.y.slice(), end = E.more ? H - 14 : t.end; if (H <= t.H + 1 && end <= t.end) return t; extend(y, t.r, end); return { ...t, y, H: Math.max(H, t.H), cost: verdict(E, t.x, y, t.r, end, 1e9) }; });
    return best.sort((a, b) => a.cost - b.cost);
  }
  const bottom = (y, r) => { let h = 0; for (let i = 0; i < y.length; i++) h = Math.max(h, y[i] + r[i]); return h + 14; };
  const tall = (H, env) => H > env.minH + 1 ? 3 + 30 * (H / env.minH - 1) : 0;
  /* prices in judge: filler holes between projects, the strongest project far from its subject, all projects far from it, in All: AI work not left and computational work not right, an empty lower part */
  const HOLE = 8, NEAR = 14, AWAY = 60, OFF = 10, LEAN = 11.2, LOW = 14;
  /* how long the search tries (more is slower). */
  const BEST = 3, FAR = 3, AGAIN = 2, CUT2 = .05, EARLY = .05, SKIP = 13, STOP = .6, START = .91;
  const thin = (s, low) => 30 * (1 - s) + 120 * Math.max(0, .88 - low - s);   // a little smaller is better than scrolling, much smaller is not
  /* how good an arrangement is: low, sorted, wide, near to the subject, nobody alone, categories without long tips */
  function judge(E, x, y, r, H, s, left) {
    const P = E.projects, n = P.length, W = E.W; let c = tall(H, E) + thin(s, E.low) + Math.max(0, left - 1) * .8, a = W, b = 0, off = 0, sum = 0, mx = 0, area = 0;
    for (let i = 0; i < n; i++) { const p = P[i], w = E.every ? 1 : p.w + .1; a = Math.min(a, x[i] - r[i]); b = Math.max(b, x[i] + r[i]); off += w * (E.every ? Math.abs(x[i] - p.at.x) : len(x[i] - p.at.x, y[i] - p.at.y)); sum += w; mx += x[i] * r[i] * r[i]; area += r[i] * r[i]; let near = 0;
      for (let j = 0; j < n; j++) { if (j === i) continue; const d = len(x[i] - x[j], y[i] - y[j]) - r[i] - r[j]; if (d < 22) near++; const g = P[j].w - p.w; if (g >= .1 && y[i] < y[j] - 6) c += Math.min(2, .35 + 3 * (g - .1)) * Math.min(1, (y[j] - y[i]) / 30); }
      if (near < 2) c += 1.2; if (hidden(E, x[i], y[i], r[i], p.id)) c += 2 + len(out.x, out.y) * .1; if (i && y[i] < y[0] - 5 && y[i] - r[i] < y[0] - r[0] - 5) c += 1.5; }
    /* holes: places above a project that are far from every circle */
    let hole = 0; const step = 40, roof = topOf(E) + ROOF; for (let v = roof + 30; v < H - 40; v += step) for (let u = a + 20; u < b; u += step) { let c = v - roof + 20, inside = false; for (const q of E.cats) c = Math.min(c, len(q.x - u, q.y - v) - q.r); for (let i = 0; i < n && c > 34; i++) { const h = u - x[i], g = v - y[i], d = Math.sqrt(h * h + g * g) - r[i]; if (d < c) c = d; if (g < 0 && Math.abs(h) < r[i] * .9) inside = true; } if (inside && c > 34) hole += c - 34; }
    return c + HOLE * hole * step * step / (W * E.minH) + (off / sum) / W * (E.every ? LEAN : OFF) + (E.every ? 4 * Math.abs(x[0] - P[0].at.x) / W : NEAR * len(x[0] - P[0].at.x, y[0] - P[0].at.y) / W + AWAY * Math.max(0, Math.abs(x[0] - P[0].at.x) / W - .2)) + LOW * Math.max(0, .94 - bottom(y, r) / H) + 5 * (1 - (b - a) / W) + (E.every ? Math.abs(mx / area - W / 2) / W * 8 + Math.abs((a + b - W) / W) * 4 : 0);
  }
  /* how many of the first two can keep the room for their line of text: the others must still get at least SQUEEZE of what the shell asks for */
  const SQUEEZE = .72, PACK = .67;
  const one = E => { const [a, b] = E.projects; keeps(E.projects, 1); if (E.every && a.keep && b.w < a.w) b.keep = Math.min(b.r, 118); };   // only the first one shows its line. In All the second one still stands out from the others
  function lines(E) {
    const P = E.projects; E.low = 0; E.none = false; const all = (E.W - 68) * (E.minH - topOf(E) - ROOF - 14) * PACK; for (let m = 2; m; m--) { if (m > 1) keeps(P, m); else one(E); if (P.reduce((s, p) => s + Math.PI * (size(p, SQUEEZE) + 4) ** 2, 0) < all) { E.low = .08; return m; } } keeps(P, 0); E.none = true; return 0;
  }
  /* When the page would have to scroll, first only the first project keeps its line and the others get smaller. solve() then tries it without any line.
     The same when the first guess (lines) saw no room for any line: often the first project gets it after all, and a page that scrolls anyway can always show it */
  function search(E) {
    const P = E.projects, list = look(E), fits = l => l[0].H <= E.minH + 1, none = E.none; E.none = false; if ((none ? list[0].r[0] >= lineFrom(P[0].id) : E.flat || !E.low || fits(list))) return list;
    const was = P.map(p => p.keep), low = E.low; one(E); E.low = none ? .18 : .14; const less = P[0].keep ? look(E) : null, good = less && (fits(less) || none && less[0].H < list[0].H + 40 && !fits(list));
    if (none || !good) E.low = low; if (good) return less; P.forEach((p, i) => p.keep = was[i]); return list;
  }
  function look(E) {
    const P = E.projects, got = [], add = (x, y, r, H, s, left) => got.push({ x, y, r, H, s, left, cost: judge(E, x, y, r, H, s, left) }), seen = new Set();
    { const base = P.map(p => size(p, 1)); const flat = E.flat = base.reduce((s, r) => s + Math.PI * (r + 4) ** 2, 0) / E.W > E.minH * 1.05;   // a window so low that nothing fits: only the taller version
      const full = (x, y, free, least) => { const r = new Float64Array(P.length), a = grow(E, x, y, r, E.minH, free, least); if (a.left < 999) add(x, y, r, free ? Math.max(E.minH, bottom(y, r)) : E.minH, a.s, a.left); };
      for (const p of P) p.to = E.every ? mix(E.W / 2, p.at.x, .7) : p.at.x;
      const starts = []; for (const fill of E.W / E.minH > 1.1 ? [.6, .7, .78, .86, .93, 1, 1.07, 1.14] : [.6, .74, .86, .95, 1.04, 1.14]) for (let turn = 0; turn < 8; turn++) { const q = rows(E, base, fill, turn), key = Array.from(q.x, Math.round).join(); if (!seen.has(key)) { seen.add(key); starts.push(q); } }
      const all = (list, free) => { let top = 0; for (const q of list) { const k = got.length; full(q.x.slice(), q.y.slice(), free, free ? 0 : top - EARLY); if (got.length > k) { if (got[k].left < 2) top = Math.max(top, got[k].s);  got[k].first = q.first; if (!free) q.cost = got[k].cost; } else q.cost = 1e6; } };
      if (!flat) all(starts, false); if (flat || got.every(q => q.s < .88 - E.low || q.left > 2)) all(flat ? starts : starts.sort((a, b) => a.cost - b.cost).slice(0, 24), true);
      /* better the best ones: change the places of two projects of about the same weight and let them grow again */
      const n = P.length; got.sort((a, b) => a.cost - b.cost); const tops = []; for (const q of got) if (tops.length < 2 || tops.length < BEST && !tops.some(t => t.first === q.first)) tops.push(q); let low = 1e9; for (const start of tops) { if (start.cost > low + SKIP) continue; let now = start; for (let turn = 0; turn < AGAIN; turn++) { const was = now; for (let d = 1; d <= FAR; d++) for (let i = 0; i + d < n; i++) { if (P[i].w - P[i + d].w > .3) continue; const x = now.x.slice(), y = now.y.slice(), j = i + d; x[i] = now.x[j]; y[i] = now.y[j]; x[j] = now.x[i]; y[j] = now.y[i]; const k = got.length; full(x, y, now.H > E.minH + 1, now.s); for (const q of got.slice(k)) if (q.cost < now.cost - .15) now = q; } if (now === was) break; } low = Math.min(low, now.cost); } }
    return got.sort((a, b) => a.cost - b.cost);
  }

  /* ---------- groups: always the emptiest place next, until every hole that is large enough has one ---------- */
  function fillers(env, put, B, D) {
    const A = env.attractor, step = env.phone ? 9 : Math.max(14, env.W / 90), nx = Math.floor((env.W + 2 * step) / step), ny = Math.floor((B[3] - B[1]) / step), f = new Float64Array(nx * ny), w = new Float64Array(nx * ny), list = [], C = env.cats;
    const add = (x, y, r) => { list.push({ x, y, r }); for (let i = 0; i < f.length; i++) { const d = len(px(i) - x, py(i) - y) - r; if (d < f[i]) f[i] = d; } };
    const px = i => (i % nx) * step - step / 2, py = i => B[1] + step / 2 + Math.floor(i / nx) * step;
    for (let i = 0; i < f.length; i++) { const x = px(i), y = py(i); w[i] = groupAt(len(x - A.x, y - A.y), D, env); let c = Math.min(y - B[1], x - B[0] + 24, B[2] - x + 24, B[3] - y + 24); for (const q of put) { const d = len(q.x - x, q.y - y) - q.r; c = Math.min(c, d); w[i] = Math.max(w[i], q.r * .62 * (1 - soft(q.r * .6, q.r * 1.3, d))); } for (const q of C) w[i] = mix(env.phone ? 56 : 74, w[i], soft(q.r * .7, q.r * 1.9, len(q.x - x, q.y - y) - q.r)); f[i] = c; }   // small groups around the small category cells
    if (!env.phone) for (let c = 1; c < C.length; c++) { const a = C[c - 1].x + C[c - 1].r, b = C[c].x - C[c].r, m = Math.max(1, Math.round((b - a) / 150)); for (let k = 0; k < m; k++) add(a + (b - a) * (k + .5) / m, B[1] + ROOF / 2, Math.min(64, (b - a) / m / 2)); }   // a row of filler between the categories
    for (;;) { let b = -1, v = .52; for (let i = 0; i < f.length; i++) { const k = f[i] / w[i]; if (k > v) { v = k; b = i; } } if (b < 0 || list.length > 110) return list;
      add(px(b), py(b), Math.min(w[b], f[b] * 1.1)); }
  }

  /* ---------- the tissue around the circles ---------- */
  /* when the rows end high on a tall screen, the whole picture moves down a little and the rows get a little more distance: then it stands in the middle of the first screen and stays closed */
  const LOWEST = .93, WIDER = 1.06, DOWN = .4;
  function spread(E, t) { if (E.phone || t.H > E.minH + 1) return; const n = t.y.length; let a = 1e9, end = 0; for (let i = 0; i < n; i++) { a = Math.min(a, t.y[i]); end = Math.max(end, t.y[i] + t.r[i]); }
    const free = t.H * LOWEST - end; if (free < 24) return; const down = Math.min(E.W * .036, free * DOWN), f = Math.min(WIDER, 1 + free * .4 / (end - a)); for (let i = 0; i < n; i++) t.y[i] = a + down + (t.y[i] - a) * f; }
  const known = new Map(), STEPS = 100, LAST = 18, POLISH = 18;
  /* the search for one rough window and subject: the arrangements, the best one first, and the height that one of the best two needs */
  const tries = new Map(), like = (E, a, b) => a.x.every((x, i) => E.projects[i].w < .2 || Math.abs(x - b.x[i]) + Math.abs(a.y[i] - b.y[i]) < 12);
  function seek(E) {
    const key = JSON.stringify([E.W, E.minH, E.active, E.rMax, E.rMin, E.projects, E.cats, E.attractor, E.keeps]); let t = tries.get(key);
    if (!t && E.phone) { const list = packs(E); t = { key, list, H: list[0].H, low: 0, flat: false, keep: E.projects.map(() => 0) }; if (tries.size > 40) tries.clear(); tries.set(key, t); }
    if (!t) { lines(E); let list = search(E); const scrolls = l => l[0].H > E.minH + 1;
      if (E.low && scrolls(list) && !E.flat) { const was = E.projects.map(p => p.keep), low = E.low; keeps(E.projects, E.low = 0); const less = search(E); if (scrolls(less)) { E.projects.forEach((p, i) => p.keep = was[i]); E.low = low; } else list = less; }   // better no line of text than a page that has to scroll for it
      const next = list.find(q => !like(E, list[0], q)); t = { key, list, H: Math.max(list[0].H, next ? next.H : 0), low: E.low, flat: E.flat, keep: E.projects.map(p => p.keep) }; if (tries.size > 40) tries.clear(); tries.set(key, t); }
    E.low = t.low; E.flat = t.flat; E.projects.forEach((p, i) => p.keep = t.keep[i]); return t;
  }
  const need = env => { const E = rough(env), H = seek(E).H, top = topOf(E); return H > E.minH + 1 ? Math.max(top + (H - top) * env.W / E.W, env.minH) : env.minH; };
  function solve(env) {
    env = { ...env, projects: env.projects.map(p => ({ ...p })) }; const [p0, ...rest] = env.projects; if (!env.phone && p0 && wordy(p0.id) && p0.r < 146 && rest.some(p => p.r > p0.r && p.w < p0.w)) p0.r = Math.min(147, env.W / 2 - 18);   // the shell gives a long line of text no room here, but the first project must stay the largest
    const E = rough(env), base = seek(E); if (env.phone) for (const p of env.projects) p.least = lowest(p);
    const fits = v => v && topOf(E) + (v - topOf(env)) * (env.phone ? E.W / env.W : (E.minH - topOf(E)) / (env.minH - topOf(env))), fill = E.fill = fits(env.fill); E.tall = fits(env.tall); E.more = env.tall > env.minH + 1; const key = JSON.stringify([fill, E.tall, base.key, env.phone && [env.W, env.minH]]); let best = known.get(key);
    if (!best) { let tried = 0; const had = [];
      for (const seed of E.phone ? SEEDS : [0]) { if (seed && best && !best.bad) break; tried = 0; for (const q of E.phone ? stretch(E, seed ? packs(E, seed) : base.list) : base.list) { if (!E.phone && q.H > base.H + 1 || had.some(h => like(E, h, q))) continue; had.push(q); const t = { ...q, x: q.x.slice(), y: q.y.slice() }; if (!E.phone) spread(E, t);
        if (!E.phone && fill > t.H) { const end = t.y.reduce((m, y, i) => Math.max(m, y + t.r[i]), 0); env.loosen(E.projects.map((p, i) => ({ x: t.x[i], y: t.y[i], r: t.r[i], w: p.w })), fill - 14 - end, E).forEach((d, i) => t.y[i] += d); t.H = fill; }
        const put = E.cats.map(c => ({ x: c.x, y: c.y, r: c.r })).concat(E.projects.map((p, i) => ({ x: t.x[i], y: t.y[i], r: t.r[i], w: p.w, id: p.id, keep: E.phone && !i ? t.r[0] : p.keep, least: p.least || 0 }))), a = relax(E, { put, H: t.H, s: t.s }, STEPS); a.score += t.cost; if (E.phone) { const [bad, cost] = rate(env, finish(env, exact(a), true)); a.bad = bad; a.score += cost + 15 * bad; } if (!best || a.score < best.score) best = a; if (++tried > (E.phone ? 0 : 1) && (!best.bad || tried > (E.phone ? seed ? LATER : TRIES : 3))) break; } }
      best.keep = Object.fromEntries(E.projects.map(p => [p.id, p.keep])); if (known.size > 40) known.clear(); known.set(key, best); }
    return finish(env, exact(best));
    /* the same arrangement with the exact window and weights */
    function exact(best) { const nc = env.cats.length, n0 = best.n0, at = i => i < nc || i >= n0 ? i : nc + E.projects.findIndex(p => p.id === env.projects[i - nc].id), pick = a => a.map((v, i) => a[at(i)]);
    const more = best.H > E.minH + 1, top = topOf(E), k = env.W / E.W, kh = more ? k : (env.minH - top) / (E.minH - top), H = more ? Math.max(top + (best.H - top) * k, env.minH) : env.minH, kq = k * kh;
    const real = env.phone && env.projects.map((p, i) => clamp(Math.max(p.least, p.r * SMALL), Math.max(p.least, p.r * LARGE), best.put[at(i + nc)].r * k));
    env.projects.forEach((p, i) => p.keep = env.phone ? i ? 0 : real[0] : Math.min(best.keep[p.id], p.r)); let sum = 0, all = 0; env.projects.forEach((p, i) => { sum += best.put[at(i + nc)].r ** 2; all += size(p, best.s) ** 2; }); const fair = best.s * Math.min(k, kh) * Math.sqrt(sum / all);   // together as large as in the search
    const put = best.put.map((q, i) => i < nc ? { x: env.cats[i].x, y: env.cats[i].y, r: env.cats[i].r } : i < n0 ? { ...(real && { x: best.X[at(i)] * k, y: topOf(env) + (best.Y[at(i)] - top) * kh, least: env.projects[i - nc].least }), r: real ? real[i - nc] : size(env.projects[i - nc], fair), w: real ? klass(env.projects[i - nc].w) : env.projects[i - nc].w, id: env.projects[i - nc].id, keep: env.projects[i - nc].keep } : q);
    return relax(env, { put, H, s: best.s, warm: { X: pick(best.X).map(x => x * k), Y: pick(best.Y).map(y => topOf(env) + (y - top) * kh), Q: pick(best.Q).map((q, i) => i < nc || i >= n0 ? q * kq : q * kq + (put[i].r + HALF) ** 2 - (best.put[at(i)].r + HALF) ** 2 * kq), F: pick(best.F), E: best.E } }, LAST); }
  }
  /* last part: the filler stays where it is, only the weights change. Every circle gets its room, and a very short side of a project grows or disappears: the way of the line between two cells that this needs is known exactly */
  function polish(env, X, Y, Q, put, nc, n0, n, I, side, lim) {
    for (let i = nc; i < n0; i++) { const ri = put[i].r, o = i * MV; let ext = 0; for (let k = 0; k < PN[i]; k++) ext = Math.max(ext, PX[o + k]);
      for (let j = 0; j < n0; j++) { if (j === i) continue; const u = X[i] - X[j], v = Y[i] - Y[j], d = len(u, v), w = (ri + put[j].r + GAP + (env.phone ? .2 : 1) - d) * (j < nc ? 1 : .5); if (w > 0) { X[i] += u / d * w; Y[i] += v / d * w; if (j >= nc) { X[j] -= u / d * w; Y[j] -= v / d * w; } }
        if (j >= nc && put[j].w - put[i].w >= (j === nc && !env.phone ? .04 : .1)) { const w = Y[j] + (env.phone ? -1 : 2) - Y[i]; if (w > 0) { Y[i] += w * .3; Y[j] -= w * .3; } } }
      if (hidden(env, X[i], Y[i], ri, put[i].id)) { X[i] += out.x; Y[i] += out.y; }
      X[i] = clamp(I[0] + ri + HALF + side, Math.min(W1(env, ri, ext), I[2] - ri - HALF - side), X[i]); Y[i] = clamp(I[1] + ri + HALF + (env.phone ? 0 : ROOF - 6), I[3] - ri - HALF, Y[i]); if (env.phone) calm(X, Y, put, i); }
    for (let i = 0; i < n0; i++) { const o = i * MV, m = PN[i], need = put[i].r * (i < nc ? .92 : 1) + HALF, L = lim(put[i].r); let least = -1, short = 1e9;
      const slack = j => { const d = len(X[j] - X[i], Y[j] - Y[i]); return (d * d + Q[i] - Q[j]) / 2 / d - need; }, move = (j, by) => { Q[j] -= 2 * len(X[j] - X[i], Y[j] - Y[i]) * by * .8; };   // by > 0: the line goes away from cell i
      for (let k = 0; k < m; k++) { const j = PE[o + k]; if (j < 0) continue; const w = -slack(j); if (i < nc && j >= n0 && w < -3) move(j, w + 3);   // filler leans close on a category, so that its cell stays small
        if (w > .2) { if (j >= n0) move(j, w); else { const u = len(X[j] - X[i], Y[j] - Y[i]) * w; Q[i] += u; Q[j] -= u; } } }
      if (i < nc || m < 4) continue; if (m > 9) for (let k = 0; k < m; k++) { const q = k + 1 === m ? 0 : k + 1, l = len(PX[o + q] - PX[o + k], PY[o + q] - PY[o + k]); if (PE[o + k] >= n0 && l < short) { short = l; least = k; } }
      for (let k = 0; k < m; k++) { const q = k + 1 === m ? 0 : k + 1, z = k ? k - 1 : m - 1, y = q + 1 === m ? 0 : q + 1, ex = PX[o + q] - PX[o + k], ey = PY[o + q] - PY[o + k], l = len(ex, ey); if (l >= L && k !== least) continue;
        const ax = PX[o + k] - PX[o + z], ay = PY[o + k] - PY[o + z], bx = PX[o + y] - PX[o + q], by = PY[o + y] - PY[o + q], s1 = Math.max(.1, (ax * ey - ay * ex) / l / (len(ax, ay) || 1)), s2 = Math.max(.1, (ex * by - ey * bx) / l / (len(bx, by) || 1)), c = Math.sqrt(Math.max(0, 1 - s1 * s1)) / s1 + Math.sqrt(Math.max(0, 1 - s2 * s2)) / s2, j = PE[o + k], a = PE[o + z], b = PE[o + q], grow = (L + 1 - l) / Math.max(.3, c);
        if (j >= n0) { if (k !== least && l > L * .3 && grow < slack(j) - .5) move(j, -grow); else move(j, l / Math.max(.3, c) + 2); }
        else { const f = (a >= n0) + (b >= n0); if (!f) continue; const up = l > L * .4 ? (L + 1 - l) / f : -(l + 3) / f; if (a >= n0) move(a, up * s1); if (b >= n0) move(b, up * s2); } } }
  }
  /* Last correction with fixed sites. Every category gets its full circle, then the first project (and the second one with a line of text), and no weaker project is drawn larger than a stronger one: it gives room back as long as its own circle stays large enough */
  const A = new Float64Array(64);
  function settle(env, X, Y, Q, put, nc, n0, n, B, I) {
    let rest = 12;
    const own = i => put[i].r * (i < nc ? .92 : 1) + HALF, held = i => i === nc || i < nc || i < n0 && put[i].keep;
    const need = (i, least = own(i) - HALF) => { let v = 0; for (let k = 0; k < PN[i]; k++) { const j = PE[i * MV + k]; if (j < 0) continue; const d = len(X[j] - X[i], Y[j] - Y[i]); let r = least + HALF + (i < nc ? 0 : .3); if (i >= nc && held(j) && j < i) r = Math.min(r, d - own(j)); v = Math.max(v, 2 * d * r - d * d - Q[i] + Q[j]); } return v; };   // first the categories, then the first project, then the second one.
    const gain = i => { let g = 0; for (let k = 0; k < PN[i]; k++) { const j = PE[i * MV + k], q = k + 1 === PN[i] ? 0 : k + 1; if (j >= 0) g += len(PX[i * MV + q] - PX[i * MV + k], PY[i * MV + q] - PY[i * MV + k]) / len(X[j] - X[i], Y[j] - Y[i]); } return Math.max(.6, g) / 2; };   // how much larger the cell gets with more weight
    while (rest--) { let go = false;
      for (let i = nc; i < nc + 2 && i < n0; i++) if (held(i)) { const v = need(i); if (v > 1) { Q[i] += v; go = true; } }
      for (let i = nc; i < n0; i++) A[i] = inset(i, HALF) ? middle() : 0;
      for (let i = nc + 1; i < n0; i++) { let most = put[i].w < put[nc].w ? A[nc] * .95 : 1e9; for (let j = nc; j < i; j++) if (put[j].w - put[i].w >= (env.phone ? .12 : .05)) most = Math.min(most, A[j] * 1.04); const over = A[i] - most; if (over < 30) continue;
        const pic = !env.phone && put[i].r > 66, slack = circle(i).r - HALF - (pic ? Math.max(PIC, put[i].r * .96) : put[i].r * .96), spare = Math.min(over, Math.PI * 2 * put[i].r * Math.max(0, slack) + (env.phone || pic && slack < 2 ? 0 : over * .12)), g = gain(i); if (spare < 20) continue; Q[i] -= spare / g * .8; if (put[i].w < put[nc].w && A[i] > A[nc] * .95 && A[nc] < Math.PI * put[nc].r ** 2 * 1.3) Q[nc] += (A[i] - A[nc] * .95) / gain(nc) * .4; go = true; }
      for (let i = nc + 1; i < n0; i++) if (env.phone ? circle(i).r - HALF < put[i].r * .97 : put[i].r > 66 && put[i].r < 90 && circle(i).r - HALF < PIC) { const v = need(i, env.phone ? put[i].r * .98 : PIC + 1); if (v > 1) { Q[i] += v; go = true; } }
      for (let i = 0; i < nc; i++) { const v = need(i); if (v > 1) { Q[i] += v; go = true; } }
      if (!go) return; diagram(n, X, Y, Q, B, n0, I); }
  }
  const W1 = (env, r, ext) => env.phone ? 1e9 : Math.max(env.W - ext - 4, env.W - r * 1.4 - 24);   // the square around the cell stays on the page
  /* on the phone the circles stand close one under the other: they stay near the places that the search found */
  const calm = (X, Y, put, i) => { const q = put[i]; if (q.x === undefined) return; X[i] = clamp(q.x - LEEWAY, q.x + LEEWAY, X[i]); Y[i] = clamp(q.y - LEEWAY, q.y + LEEWAY, Y[i]); }, LEEWAY = 4;
  function relax(env, start, steps) {
    const { W, projects, cats } = env, nc = cats.length, n0 = nc + projects.length, H = start.H, warm = start.warm, deep = env.tall || (H > env.minH + 1 ? H + (env.phone ? 76 : 96) : env.minH); env.H0 = H; const D = reachOf(env);
    const [B] = boxes(env, deep), I = boxes(env, H)[1], put = warm ? start.put : start.put.concat(fillers(env, start.put, B, D)); let n = put.length;
    const more = warm ? 0 : 2 * nc, a = (v, f) => { const z = new Float64Array(n + more); if (v) z.set(v); else for (let i = 0; i < n; i++) z[i] = f(put[i]); return z; };
    let X = a(warm && warm.X, q => q.x), Y = a(warm && warm.Y, q => q.y), Q = a(warm && warm.Q, q => (q.r + HALF) ** 2), F = warm ? warm.F.slice() : new Float64Array(n0).fill(1), E = a(warm && warm.E, () => 1); const T = new Float64Array(n + more);
    const side = env.phone ? 0 : 30, area = r => 1.09 * Math.PI * (r + HALF) ** 2, all = (B[2] - B[0]) * (B[3] - B[1]), lim = env.phone ? r => clamp(14, 34, r * .34) : r => r > 100 ? 48 : r > 66 ? 34 : 22;
    PN.fill(0); for (let t = 0; t <= steps; t++) {
      diagram(n, X, Y, Q, B, n0, I); if (t === steps) break; if (warm || t >= steps - POLISH) { polish(env, X, Y, Q, put, nc, n0, n, I, side, lim); continue; } const late = warm ? 1 : soft(.3, .6, t / steps);
      let fixed = 0; for (let i = 0; i < n0; i++) fixed += T[i] = area(put[i].r) * F[i]; let share = 0; for (let i = n0; i < n; i++) share += put[i].r ** 2 * E[i]; for (let i = n0; i < n; i++) T[i] = (all - fixed) * put[i].r ** 2 * E[i] / share;
      for (let i = 0; i < n; i++) { const o = i * MV, m = PN[i]; load(i); const a = middle(), x0 = cx, y0 = cy; if (a < 1) { Q[i] += T[i] * .2; continue; }
        let g = 0; for (let k = 0; k < m; k++) { const j = PE[o + k], q = k + 1 === m ? 0 : k + 1; if (j >= 0) g += len(PX[o + q] - PX[o + k], PY[o + q] - PY[o + k]) / len(X[j] - X[i], Y[j] - Y[i]); }
        let more = clamp(-T[i] * .15, T[i] * .15, 1.2 * (T[i] - a) / Math.max(.6, g));                 // more weight when the cell is too small
        if (i < nc) { const w = put[i].r * .92 + HALF - room(i, true), j = PE[o + side1]; if (j >= 0 && w > 0) { const u = Math.min(9000, 1.8 * len(X[j] - X[i], Y[j] - Y[i]) * w); more += u; } }   // a category always keeps its circle
        Q[i] += more;
        if (i >= nc) { const f = i < n0 ? .5 : 1 - .6 * late; X[i] += x0 * f; Y[i] += y0 * f; }
        if (i >= n0) { X[i] = clamp(0, W, X[i]); Y[i] = clamp(B[1] + 10, B[3] - OUT * .6, Y[i]); continue; } if (i < nc) { const w = env.phone ? 5 : 20; X[i] = clamp(put[i].x - w, put[i].x + w, X[i] + x0 * .4); Y[i] = clamp(put[i].y - 1, put[i].y + (env.phone ? 4 : 8), Y[i] + y0 * .4); continue; } const ri = put[i].r; let ext = 0; for (let k = 0; k < m; k++) ext = Math.max(ext, Math.abs(PX[o + k]), Math.abs(PY[o + k]));   // a category may move a little inside the tissue
        for (let j = 0; j < n0; j++) { if (j === i) continue; const u = X[i] - X[j], v = Y[i] - Y[j], d = len(u, v), w = (ri + put[j].r + GAP + (env.phone ? .2 : 1) - d) * (j < nc ? 1 : .5); if (w > 0) { X[i] += u / d * w; Y[i] += v / d * w; if (j >= nc) { X[j] -= u / d * w; Y[j] -= v / d * w; } }   // the wanted circles never overlap
          if (j >= nc && put[j].w > put[i].w) { const h = below(put[j].w - put[i].w, j === nc, env.phone), w = Y[j] + h - Y[i]; if (h > -1e8 && w > 0) { Y[i] += w * .3; Y[j] -= w * .2; } } }                                                                    // the weaker one stays below
        X[i] = clamp(I[0] + ri + HALF + side, I[2] - ri - HALF - side, X[i]); Y[i] = clamp(I[1] + ri + HALF + (env.phone ? 0 : ROOF - 6), I[3] - ri - HALF, Y[i]); if (t > 20) X[i] = Math.min(X[i], W1(env, ri, ext));
        if (hidden(env, X[i], Y[i], ri, put[i].id)) { X[i] += out.x; Y[i] += out.y; } if (env.phone) calm(X, Y, put, i); }   // no name under the figure and the shape buttons
      /* no very short sides on a project: such a side either grows or disappears */
      if (!warm && late > 0 && t < steps - 6) for (let i = nc; i < n0; i++) { const o = i * MV, m = PN[i], L = lim(put[i].r); let least = 1e9; if (m > 9) for (let k = 0; k < m; k++) { const q = k + 1 === m ? 0 : k + 1; least = Math.min(least, len(PX[o + q] - PX[o + k], PY[o + q] - PY[o + k])); } for (let k = 0; k < m; k++) { const q = k + 1 === m ? 0 : k + 1, ex = PX[o + q] - PX[o + k], ey = PY[o + q] - PY[o + k], l = len(ex, ey), j = PE[o + k]; if (l >= L && m < 10 || m > 9 && l > least) continue; const s = (l > L * .5 && m < 10 ? 1 : -1) * late;
        const push = (j, x, y, z) => { if (j < n0) return; const d = len(x, y) || 1; X[j] += x / d * PUSH; Y[j] += y / d * PUSH; E[j] = clamp(.6, 1.6, E[j] * z); };
        if (j >= n0) push(j, (X[i] - X[j]) * s, (Y[i] - Y[j]) * s, 1 + .02 * s); push(PE[o + (k ? k - 1 : m - 1)], -ex * s, -ey * s, 1 - .01 * s); push(PE[o + q], ex * s, ey * s, 1 - .01 * s); } }
      if ((warm || t > 16) && t % 5 === 0) for (let i = 0; i < n0; i++) { const w = put[i].r + HALF, r = i < nc ? room(i, true) : circle(i).r; F[i] = clamp(.9, 1.3, F[i] * clamp(.96, 1.05, (w / r) ** 2)); }
      /* a category whose cell runs out into a long tip between two projects gets a small filler cell there */
      if (!warm && t === (steps * .3 | 0)) for (let i = 0; i < nc; i++) { const o = i * MV; let b = put[i].r * 1.42, v = -1; for (let k = 0; k < PN[i]; k++) { const d = len(PX[o + k], PY[o + k]); if (PY[o + k] > 10 && d > b) { b = d; v = k; } } if (v < 0) continue; const f = (b + 6) / b; put.push({ r: env.phone ? 17 : 24 }); X[n] = X[i] + PX[o + v] * f; Y[n] = Y[i] + PY[o + v] * f; Q[n] = put[n].r ** 2; E[n] = 1; n++; }
    }
    settle(env, X, Y, Q, put, nc, n0, n, B, I);

    const res = { n, n0, nc, X: X.slice(0, n), Y: Y.slice(0, n), Q: Q.slice(0, n), F, E: E.slice(0, n), B, I, H, D, put, s: start.s, score: 0 }; if (warm) return res;
    let score = 0, bad = 0; const at = put.slice(0, n0).map((q, i) => { if (i < nc) return null; const o = name(i, q.r, env.phone); return { x: X[i] + o.x, y: Y[i] + o.y, r: o.r }; });
    for (let i = nc; i < n0; i++) { const r = put[i].r, o = i * MV, m = PN[i], c = circle(i).r - HALF, L = lim(r) * .84; let wide = 0; for (let k = 0; k < m; k++) wide = Math.max(wide, Math.abs(PX[o + k])); if (X[i] + wide > W - 4) score += 2; score += Math.max(0, m - 8) * 1.2 + 12 * Math.max(0, 1 - c / r - .01);
      for (let k = 0; k < m; k++) { const q = k + 1 === m ? 0 : k + 1, l = len(PX[o + q] - PX[o + k], PY[o + q] - PY[o + k]); if (l < L) score += .6 + 1.4 * (1 - l / L); }
      for (let j = nc; j < n0; j++) { const g = put[i].w - put[j].w; if (g >= .1 && at[j].y < at[i].y - 8) { score += 1 + 8 * (g - .1); if (g >= .14) bad += 2; } if (g >= .05) { const v = A[j] / A[i] - 1.12; if (v > 0) { score += 1 + 6 * v; if (v > .1) bad++; } } }
      if (i > nc && put[i].w < put[nc].w && (at[i].r > at[nc].r || A[i] > A[nc])) { score += 3; bad++; } if (put[i].keep && at[i].r < put[i].keep - 1) score += 2; if (hidden(env, at[i].x, at[i].y, at[i].r, put[i].id)) { score += 3 + len(out.x, out.y) * .1; bad++; } }
    for (let i = 0; i < nc; i++) { load(i); score += 3 * Math.max(0, middle() / area(put[i].r) - 1.2); }             // categories stay small
    if (env.phone) { const [two, three] = across(at.slice(nc).map(q => q.y), at.slice(nc).map(q => q.r)); if (two < .87 || three < .28) bad += 2; score += 60 * Math.max(0, .9 - two) + 40 * Math.max(0, .33 - three); }
    res.score = score; res.bad = bad; return res;
  }
  function finish(env, { n, n0, nc, X, Y, Q, B, I, H, D, put }, quick) {
    const { projects, cats, attractor: A } = env; env.H0 = H; diagram(n, X, Y, Q, B, n0, I);
    /* second level: every group is divided into cells of the wanted grain, each on its own centre */
    const ng = n - n0, U = new Float64Array(ng * KIN), V = new Float64Array(ng * KIN), G = new Float64Array(ng * KIN).fill(-1);
    if (!quick) for (let g = 0; g < ng; g++) { const i = n0 + g, o = g * KIN; load(i); const a = middle(); if (!(a > 1)) continue; const gx = cx, gy = cy, r = Math.sqrt(a / Math.PI), grain = grainAt(len(X[i] + cx - A.x, Y[i] + cy - A.y), D, env), m = clamp(r < grain * .75 ? 1 : 2, KIN, Math.round((r / grain) ** 2));
      for (let k = 0; k < m; k++) { const s = r * .8 * Math.sqrt((k + .5) / m), h = g * 1.7 + k * 2.39996; U[o + k] = cx + s * Math.cos(h); V[o + k] = cy + s * Math.sin(h); G[o + k] = 0; }
      for (let t = 0; t < 22; t++) for (let k = 0; k < m; k++) { load(i); part(U, V, G, o, k, m, r, 0); if (middle() > 1) { U[o + k] += (cx - U[o + k]) * 1.3; V[o + k] += (cy - V[o + k]) * 1.3; } }
      for (let k = m; k < KIN; k++) { U[o + k] = U[o + k % m]; V[o + k] = V[o + k % m]; }                                                                                        // not used here: sleeps inside another one
      for (let k = 0; k < KIN; k++) { U[o + k] = (U[o + k] - gx) / r; V[o + k] = (V[o + k] - gy) / r; } }

    /* Every cell gets a true radius (its room at rest, so no two circles overlap) and a small correction q that makes the weights exact.
       One constant for all weights changes nothing in the diagram; it is chosen so that the corrections are small. */
    const R = new Float64Array(n); let c = 0; for (let i = 0; i < n; i++) R[i] = Math.max(i >= n0 && PN[i] ? 1 : 0, room(i)); for (let i = nc; i < n0; i++) c += (R[i] ** 2 - Q[i]) / (n0 - nc); for (let i = 0; i < n; i++) Q[i] += c - R[i] ** 2;
    const res = { items: {}, cats: {}, floor: I[3], deep: B[3], fill: { n: ng, x: X.slice(n0), y: Y.slice(n0), r: R.slice(n0), q: Q.slice(n0), u: U, v: V, g: G } }; let low = 0;
    cats.forEach((c, k) => { const o = name(k, c.r); res.cats[c.id] = { x: X[k] + o.x, y: Y[k] + o.y, r: o.r, sx: -o.x, sy: -o.y, want: c.r, sr: R[k], sq: Q[k] }; });
    let spot0 = 0;
    /* the name may sit a little beside the site. This must not turn the order around: then the weaker one goes down in its cell and the stronger one up, as far as their circles stay large */
    /* the text would lie under the shape buttons or the figure. Then it moves a little inside its cell */
    const free = (i, o, id) => { const move = (n, least) => { const at = (x, y) => covered(env, X[i] + x, Y[i] + y, o.r, id, 1, n); if (!at(o.x, o.y)) return true; load(i); let best = 1e9, bx = 0, by = 0, br = 0;
        for (let u = -32; u <= 32; u += 4) for (let v = -16; v <= 16; v += 4) { const d = u * u + v * v * 2, r = Math.min(o.r, near1(o.x + u, o.y + v) - HALF); if (d < best && r > least && !at(o.x + u, o.y + v)) { best = d; bx = u; by = v; br = r; } }
        if (best < 1e9) { o.x += bx; o.y += by; o.r = br; } return best < 1e9; }; const line = lineFrom(id); if (o.r < line) move(1, Math.max(66, o.r * .85)); else move(2, line + .5); };
    const ask = projects.map((p, k) => env.phone ? put[k + nc].r : p.r), spots = projects.map((p, k) => { if (k && p.w < projects[0].w) ask[k] = Math.min(ask[k], (env.phone ? spot0 : fit(spot0, projects[0])) - .5); const o = { ...name(k + nc, ask[k], env.phone) }; o.least = Math.min(o.r, Math.max(o.r * .95, env.phone ? p.least : ask[k] > 66 ? PIC : 52)); if (!k) spot0 = o.r; return o; }), move = (k, by, f) => { const o = spots[k]; load(k + nc); const r = near1(o.x, o.y + by) - HALF; if (r >= o.least * f) { o.y += by; o.r = Math.min(o.r, r); } };
    for (let t = 0; t < 20; t++) for (let i = 0; i < projects.length; i++) for (let j = 0; j < i; j++) if (projects[j].w - projects[i].w >= (env.phone ? j ? .15 : .01 : t < 12 ? .1 : .15) && Y[i + nc] + spots[i].y < Y[j + nc] + spots[j].y - 5) { const f = t < 12 ? 1 : .9; move(i, 3, f); move(j, -2, j ? f : 1); }
    /* the last pixels: a name that still touches the figure or the shape buttons moves away from them inside its cell, if the order stays */
    for (let t = 0; t < 10; t++) spots.forEach((o, i) => { const x = X[i + nc] + o.x, y = Y[i + nc] + o.y; const id = projects[i].id; for (const K of env.phone ? hidden(env, x, y, o.r, id) ? [0] : [] : env.keeps) { const u = K ? x - K.x : out.x, v = K ? y - K.y : out.y, d = len(u, v) || 1; if (K && d > o.r * .55 + K.r + 1) continue; const dx = u / d * 2, dy = v / d * 2; load(i + nc); const r = near1(o.x + dx, o.y + dy) - HALF;
      if (r < Math.max(o.least * .92, env.phone ? projects[i].least - .2 : 0) || spots.some((q, j) => j < i && projects[j].w - projects[i].w >= .1 && y + dy < Y[j + nc] + q.y - 5 || j > i && projects[i].w - projects[j].w >= .1 && y + dy > Y[j + nc] + q.y + 5)) continue; o.x += dx; o.y += dy; o.r = Math.min(o.r, r); } });
    /* on a phone the name then goes down as far as its cell is wide enough: so the picture gets the free height */
    if (env.phone) projects.forEach((p, k) => { const o = spots[k], x = X[k + nc], y = Y[k + nc], foot = r => tag(p.id, r)[1], now = foot(o.r), clear = o => !hidden(env, x + o.x, y + o.y, o.r, p.id), was = clear(o); load(k + nc); let best = 3, to = null;
      for (let v = 0; v <= DROP; v += 2) for (let u = -12; u <= 12; u += 4) { const r = Math.min(o.r, near1(o.x + u, o.y + v) - HALF), gain = v + foot(r) - now - Math.abs(u) * .1; if (gain <= best || r < Math.max(p.least - .2, o.r - 2) || spots.some((q, j) => p.w - projects[j].w >= .1 && y + o.y + v > Y[j + nc] + q.y + 4)) continue; const q = { ...o, x: o.x + u, y: o.y + v, r }; if (was && !clear(q)) continue; best = gain; to = q; }
      if (to) spots[k] = to; });
    if (!env.phone) projects.forEach((p, k) => { if (spots[k].r >= 66) free(k + nc, spots[k], p.id); });
    projects.forEach((p, k) => { const o = spots[k]; k += nc; for (let a = 0; a < PN[k]; a++) low = Math.max(low, Y[k] + PY[k * MV + a]); let seen = 1; if (env.phone && SIGN[p.id]) { let a = 0, b = 0, u = 0, v = 0; for (let i = 0; i < PN[k]; i++) { const x = PX[k * MV + i], y = PY[k * MV + i]; a = Math.min(a, x); b = Math.max(b, x); u = Math.min(u, y); v = Math.max(v, y); } const size = Math.max(b - a, v - u) - 2 * HALF, low = tag(p.id, o.r)[1] - 5; seen = (o.y + low - (u + v) / 2) / size + .5 + (1 - low / o.r) * .13; }   // how far down the name lets the picture be seen
      res.items[p.id] = { seen, x: X[k] + o.x, y: Y[k] + o.y, r: env.phone ? o.r : fit(o.r, p), sx: -o.x, sy: -o.y, want: ask[k - nc], sr: R[k], sq: Q[k] }; });
    res.height = Math.max(env.minH, Math.min(H, Math.ceil(low - HALF + 14))); return res;
  }
  /* cut polygon a down to part k of its group; h = half of the white gap between parts */
  function part(U, V, G, o, k, m, r, h) { const x = U[o + k], y = V[o + k], q = G[o + k]; for (let j = 0; j < m && an; j++) { if (j === k || G[o + j] <= -1) continue; const dx = U[o + j] - x, dy = V[o + j] - y, d = len(dx, dy); if (d < 1e-3) { if (G[o + j] > q || G[o + j] === q && j < k) an = 0; continue; } cut(dx / d, dy / d, (x * dx + y * dy) / d + d / 2 + (q - G[o + j]) * r * r * .3 / d - h, 0); } }

  /* ---------- the moving state ---------- */
  let S = null; const X = new Float64Array(MAX), Y = new Float64Array(MAX), R = new Float64Array(MAX), Q = new Float64Array(MAX), V = new Float64Array(MAX), keep = new Float64Array(MAX), slot = {};
  const NOW = ['x', 'y', 'r', 'q'], FINE = ['u', 'v', 'g'], ARR = [...NOW, 'vx', 'vy', 'vr', 'wait', 'idle', ...NOW.map(a => 't' + a)];
  const PU = new Float64Array(KIN), PV = new Float64Array(KIN), PG = new Float64Array(KIN); let PM = 0; // PM: the room of one part, as the square of a radius
  const make = n => { const s = { n }; for (const a of ARR) s[a] = new Float64Array(n); for (const a of FINE) { s[a] = new Float64Array(n * KIN); s['t' + a] = new Float64Array(n * KIN); } return s; };
  /* swap partners while that makes the ways shorter */
  const swap = (n, to, c) => { for (let t = 0, go = true; go && t < 8; t++) { go = false; for (let i = 1; i < n; i++) for (let j = 0; j < i; j++) if (to[i] >= 0 && to[j] >= 0 && c(i, to[j]) + c(j, to[i]) + 1e-6 < c(i, to[i]) + c(j, to[j])) { const k = to[i]; to[i] = to[j]; to[j] = k; go = true; } } return to; };
  /* the new state: every group goes to the nearest free place; groups that are too many shrink into another one, missing ones grow out of another one */
  function join(old, L, env) {
    const f = L.fill, c = (i, j) => (old.x[i] - f.x[j]) ** 2 + (old.y[i] - f.y[j]) ** 2, to = new Int16Array(old.n).fill(-1), used = new Uint8Array(f.n), all = [], more = [];
    for (let i = 0; i < old.n; i++) for (let j = 0; j < f.n; j++) all.push([c(i, j), i, j]); all.sort((a, b) => a[0] - b[0]); for (const [, i, j] of all) if (to[i] < 0 && !used[j]) { to[i] = j; used[j] = 1; } swap(old.n, to, c); for (let j = 0; j < f.n; j++) if (!used[j]) more.push(j);
    const s = make(old.n + more.length), z = new Int16Array(KIN), near = (a, n, x, y) => { let b = 0, v = 1e18; for (let i = 0; i < n; i++) { const d = (a.x[i] - x) ** 2 + (a.y[i] - y) ** 2; if (d < v) { v = d; b = i; } } return b; };
    for (let i = 0; i < s.n; i++) { const o = i * KIN, was = i < old.n, j = was ? to[i] : more[i - old.n], p = j * KIN;
      if (was) { for (const a of [...NOW, 'vx', 'vy', 'vr']) s[a][i] = old[a][i]; for (const a of FINE) s[a].set(old[a].subarray(o, o + KIN), o); }
      if (j < 0) { const k = near(f, f.n, s.x[i], s.y[i]); s.tx[i] = f.x[k]; s.ty[i] = f.y[k]; s.tq[i] = f.q[k]; for (const a of FINE) s['t' + a].set(s[a].subarray(o, o + KIN), o); }
      else { for (const a of NOW) s['t' + a][i] = f[a][j];
        if (!was) { const k = near(old, old.n, f.x[j], f.y[j]); s.x[i] = old.x[k]; s.y[i] = old.y[k]; s.q[i] = f.q[j]; for (const a of FINE) { s[a].set(f[a].subarray(p, p + KIN), o); s['t' + a].set(f[a].subarray(p, p + KIN), o); } }
        else { const w = (a, b) => (s.u[o + a] - f.u[p + b]) ** 2 + (s.v[o + a] - f.v[p + b]) ** 2 + (s.g[o + a] - f.g[p + b]) ** 2 * .3, had = new Uint8Array(KIN);
          for (let a = 0; a < KIN; a++) { let b = 0, v = 1e9; for (let k = 0; k < KIN; k++) if (!had[k]) { const d = w(a, k); if (d < v) { v = d; b = k; } } had[b] = 1; z[a] = b; } swap(KIN, z, w); for (let k = 0; k < KIN; k++) for (const a of FINE) s['t' + a][o + k] = f[a][p + z[k]]; } }
      s.wait[i] = Math.min(.36, len(s.tx[i] - env.attractor.x, s.ty[i] - env.attractor.y) / 3600); }
    return s;
  }
  /* everything at its end: groups that shrank to nothing are gone */
  function rest(s, env) {
    const at = []; for (let i = 0; i < s.n; i++) if (s.tr[i] > 0) at.push(i); const z = make(at.length); at.forEach((i, k) => { for (const a of NOW) z[a][k] = z['t' + a][k] = s['t' + a][i]; for (const a of FINE) { const p = s['t' + a].subarray(i * KIN, i * KIN + KIN); z[a].set(p, k * KIN); z['t' + a].set(p, k * KIN); } });
    z.P = {}; for (const id in s.all) { const t = s.all[id]; z.P[id] = { x: t.x + t.sx, y: t.y + t.sy, r: t.sr, q: t.sq, vx: 0, vy: 0, vr: 0, lx: -t.sx, ly: -t.sy, px: t.x, py: t.y, pr: t.r, w: t.want }; }
    const end = { D: s.D1, floor: s.L.floor, deep: s.L.deep, end: s.end1, fade: s.fade1 }; return Object.assign(z, end, { W: s.W, all: s.all, L: s.L, c: 1, D1: s.D1, end1: s.end1, fade1: s.fade1, go: false });
  }

  (window.ENGINES = window.ENGINES || {}).cells = { name: 'Cells',
    layout(env) {
      const L = solve(env), f = L.fill, old = S && S.W === env.W ? S : null; let s;
      if (old) { s = join(old, L, env); for (const k of ['P', 'c', 'D', 'floor', 'deep', 'end', 'fade']) s[k] = old[k]; } else { s = make(f.n); for (const a of [...NOW, ...FINE]) s['t' + a].set(f[a]); }
      s.W = env.W; s.all = { ...L.cats, ...L.items }; s.L = L; env.H0 = L.height; s.D1 = reachOf(env); const more = L.height > env.minH + 1; s.end1 = L.height + (more ? env.phone ? 76 : 96 : 0); s.fade1 = more ? 1 : 0;
      if (old) { s.t = 0; s.fresh = s.go = true; if (s.quick = old.go) s.wait.fill(0); } else { s = rest(s, env); s.t = 0; s.fresh = s.go = true; } S = s; return { height: L.height, items: { ...L.items }, cats: { ...L.cats } };
    },

    /* The engine moves the sites itself and puts every name into the largest circle of its cell, also on the way */
    live(nodes, env, dt, still) {
      const s = S; if (!s || !s.go) return false; const ids = Object.keys(s.all), K = 62, C = 14.2, h = dt / 2, e = 1 - Math.exp(-dt * 6);
      if (s.fresh) { s.fresh = false; if (still || ids.every(id => { const n = nodes[id]; return n.x === n.tx && n.y === n.ty && n.r === n.tr; })) { S = rest(s, env); return false; }
        if (ids.some(id => { const n = nodes[id], p = s.P[id]; return Math.abs(n.x - p.px) + Math.abs(n.y - p.py) + Math.abs(n.r - p.pr) > 60; })) { s.c = 0; for (const id of ids) { const n = nodes[id]; s.P[id] = { x: n.x, y: n.y, r: n.r + HALF, q: 0, vx: 0, vy: 0, vr: 0, lx: 0, ly: 0, pr: n.r, w: n.r }; } }   // the grid had another shape before
        let far = 0; for (const id of ids) { const p = s.P[id], t = s.all[id]; far = Math.max(far, len(t.x + t.sx - p.x, t.y + t.sy - p.y)); p.r0 = p.r; p.w0 = p.w; p.n0 = p.pr; const cat = env.cats.some(c => c.id === id); p.cat = cat; p.pic = !cat && (env.phone || p.pr >= 66 && t.r >= 66); p.kept = env.phone ? Math.max(env.pic + 3, Math.min(p.pr, t.r)) : KEPT; p.long = !cat && !env.phone && wordy(id); p.rank = cat ? 2 : env.phone && id === env.projects[0].id ? 1 : 0; p.line = p.pr >= 146; p.wait = s.quick ? 0 : Math.min(.42, len(t.x - env.attractor.x, t.y - env.attractor.y) / 3200); } s.low = mix(1, .1, soft(20, 160, far)); s.side = {}; }
      s.t += dt; const n = s.n; let go = false;
      const near = (a, b, d = .05) => Math.abs(b - a) < d ? b : (go = true, a + (b - a) * e), run = (v, x, t) => v + ((t - x) * K - v * C) * h;
      for (const id of ids) { const p = s.P[id], t = s.all[id], x = t.x + t.sx, y = t.y + t.sy; if (p.wait > 0) { p.wait -= dt; go = true; } else {
          for (let k = 0; k < 2; k++) { p.x += (p.vx = run(p.vx, p.x, x)) * h; p.y += (p.vy = run(p.vy, p.y, y)) * h; p.r += (p.vr = run(p.vr, p.r, t.sr)) * h; }
          if (Math.abs(x - p.x) + Math.abs(y - p.y) + Math.abs(t.sr - p.r) > .15 || Math.abs(p.vx) + Math.abs(p.vy) + Math.abs(p.vr) > 1) go = true; else { p.x = x; p.y = y; p.r = t.sr; } }
        p.q = near(p.q, t.sq); }
      for (let i = 0; i < n; i++) { if (s.wait[i] > 0) { s.wait[i] -= dt; go = true; continue; }
        for (let k = 0; k < 2; k++) { s.x[i] += (s.vx[i] = run(s.vx[i], s.x[i], s.tx[i])) * h; s.y[i] += (s.vy[i] = run(s.vy[i], s.y[i], s.ty[i])) * h; s.r[i] = Math.max(0, s.r[i] + (s.vr[i] = run(s.vr[i], s.r[i], s.tr[i])) * h); }
        if (Math.abs(s.tx[i] - s.x[i]) + Math.abs(s.ty[i] - s.y[i]) + Math.abs(s.tr[i] - s.r[i]) > .12 || Math.abs(s.vx[i]) + Math.abs(s.vy[i]) > 1) go = true; else { s.x[i] = s.tx[i]; s.y[i] = s.ty[i]; s.r[i] = s.tr[i]; } }
      s.floor = near(s.floor, s.L.floor); s.deep = near(s.deep, s.L.deep); s.end = near(s.end, s.end1); s.fade = near(s.fade, s.fade1, .002); s.D = near(s.D, s.D1);
      for (let i = 0; i < n; i++) s.q[i] = near(s.q[i], s.tq[i]); for (let k = 0; k < n * KIN; k++) { s.u[k] = near(s.u[k], s.tu[k], .001); s.v[k] = near(s.v[k], s.tv[k], .001); s.g[k] = near(s.g[k], s.tg[k], .002); }
      for (let i = 0; i < n; i++) { let some = false; for (let k = i * KIN; k < i * KIN + KIN && !some; k++) some = s.g[k] > -1; s.idle[i] = some && !(s.tr[i] <= 0 && s.r[i] < 1) ? 0 : s.idle[i] + dt; }
      /* the exact corrections belong to the places at rest: on a long way they fade out (then every cell keeps its own circle) and come back at the end */
      const goal = s.t < .7 ? s.low : 1; if (Math.abs(goal - s.c) > 5e-4) { s.c += (goal - s.c) * (1 - Math.exp(-dt * (goal < s.c ? 14 : 6))); go = true; } else { if (s.c !== 1) go = true; s.c = goal; }
      this.push(env, s, ids, dt); this.before(nodes, env); s.built = true; const a = 1 - Math.exp(-dt * 16), last = !go;
      for (const id of ids) { const p = s.P[id], t = s.all[id], m = nodes[id], i = slot[id], cat = env.cats.some(c => c.id === id), u = Math.abs(t.sr - p.r0) < 2 ? soft(0, .6, s.t) : clamp(0, 1, (p.r - p.r0) / (t.sr - p.r0)), o = last ? { x: -t.sx, y: -t.sy, r: t.r } : name(i, p.w = mix(p.w0, t.want, u), env.phone), top = Math.min(o.r, last ? t.r : mix(p.n0, t.r, u)), dx = o.x - p.lx, dy = o.y - p.ly; if (Math.abs(dx) + Math.abs(dy) > .2) go = true; p.lx += dx * a; p.ly += dy * a;
        load(i); let r = Math.max(0, Math.min(top, near1(p.lx, p.ly) - HALF)); const low = Math.min(env.phone ? 28 : 52, t.r); if (r < low && !cat) r = Math.max(1, r * 2 - low); if (p.long) { p.line = r > 147.5 || p.line && r > 144.5; if (!p.line && !last) r = Math.min(r, 137); }                                   // a small cell loses its name in time
        m.x = p.px = p.x + p.lx; m.y = p.py = p.y + p.ly; m.r = p.pr = r; m.vx = m.vy = m.vr = 0; }
      if (go) return true; S = rest(s, env); for (const id of ids) { const m = nodes[id]; m.x = m.tx; m.y = m.ty; m.r = m.tr; } return false;
    },
    /* cells on their way press each other aside; at rest nothing overlaps, so nothing is pressed. A cell that has a picture before and after the move keeps the room for it (KEPT, on a phone the smaller one of its two sizes):
       two of them stay apart and slide past each other, pale cells and filler give way first. On a phone there is little room: there they slide faster and the first project has the right of way (rank) */
    push(env, s, ids, dt) {
      const f = (1 - soft(.7, 1.5, s.t)) * Math.min(1, dt * 60); if (!f) return; const top = env.cats[0].y - env.cats[0].r, B = ids.map(id => Object.assign(s.P[id], { tx: s.all[id].x + s.all[id].sx, ty: s.all[id].y + s.all[id].sy, pin: env.cats.some(c => c.id === id), x0: s.P[id].x, y0: s.P[id].y })), least = m => m.pic ? m.kept : LEAST, low = env.phone ? 1e9 : Math.max(s.floor, s.L.floor),
        stay = () => { for (const m of B) if (!m.pin) { const r = m.r * .97; m.x = clamp(edgeOf(env) + r, env.W - edgeOf(env) - r, m.x); m.y = Math.max(top + r, Math.min(low - r, m.y)); } };
      for (let i = 0; i < B.length; i++) { const m = B[i]; for (let j = 0; j < i; j++) { const q = B[j], dx = m.x - q.x, dy = m.y - q.y, d = len(dx, dy) || 1, w = .9 * (m.r + q.r) - d; if (w <= 0 || m.pin && q.pin) continue;
          const u = dx / d, v = dy / d, side = (-v * (m.tx - m.x - q.tx + q.x) + u * (m.ty - m.y - q.ty + q.y)) > 0 ? 1 : -1, p = w * f * .22, z = w * f * .1 * side, ka = m.pin ? 0 : q.pin ? 2 : 1, kb = q.pin ? 0 : m.pin ? 2 : 1, g = w * .4 * f, sum = m.r + q.r;
          if (!m.pin) m.r = Math.max(Math.min(m.r, least(m)), m.r - g * (q.pin ? 1 : m.r / sum)); if (!q.pin) q.r = Math.max(Math.min(q.r, least(q)), q.r - g * (m.pin ? 1 : q.r / sum));
          m.x += (u * p - v * z) * ka; m.y += (v * p + u * z) * ka; q.x -= (u * p - v * z) * kb; q.y -= (v * p + u * z) * kb; } }
      stay(); for (let t = 0; t < (env.phone ? 3 : TIMES); t++) { for (let i = 0; i < B.length; i++) { const m = B[i]; for (let j = 0; j < i; j++) { const q = B[j]; if (!(m.pic && (q.pic || q.pin) || q.pic && m.pin)) continue;
          const dx = m.x - q.x, dy = m.y - q.y, d = len(dx, dy) || 1, need = .94 * (Math.min(m.r, m.pin ? 1e3 : m.kept) + Math.min(q.r, q.pin ? 1e3 : q.kept)), key = i * 64 + j, near = need + AHEAD - d; if (near <= 0) { s.side[key] = 0; continue; }
          const u = dx / d, v = dy / d, side = s.side[key] || (s.side[key] = -v * (m.tx - m.x - q.tx + q.x) + u * (m.ty - m.y - q.ty + q.y) > 0 ? 1 : -1), vx = m.vx - q.vx, vy = m.vy - q.vy, meet = -(vx * u + vy * v), p = Math.max(0, need - d) * f * FIRM, z = meet > 0 ? Math.min(near, need * .5) * f * SLIDE * (env.phone ? 2 : 1) * side * Math.min(1, meet / 600) : 0, ka = m.rank > q.rank ? 0 : m.rank < q.rank ? 2 : 1, kb = 2 - ka;
          m.x += (u * p - v * z) * ka; m.y += (v * p + u * z) * ka; q.x -= (u * p - v * z) * kb; q.y -= (v * p + u * z) * kb;
          if (p > 0 && meet > 0) { const b = meet * BRAKE * f / 2; m.vx += u * b * ka; m.vy += v * b * ka; q.vx -= u * b * kb; q.vy -= v * b * kb; } } } stay(); }
      if (env.phone) for (const m of B) { const x = m.x - m.x0, y = m.y - m.y0, d = len(x, y), most = PRESS * Math.min(2, dt * 60); if (d > most) { m.x = m.x0 + x / d * most; m.y = m.y0 + y / d * most; } }   // nobody is pressed far away in one moment
      for (let i = 0; i < s.n; i++) { for (const a of B) { const x = s.x[i] - a.x, y = s.y[i] - a.y, need = a.r + s.r[i] * .8, d2 = x * x + y * y; if (d2 < need * need) { const d = Math.sqrt(d2) || 1, w = (need - d) * .7 * f / d; s.x[i] += x * w - y * w * .15; s.y[i] += y * w + x * w * .15; } }
        for (let j = 0; j < i; j++) { const x = s.x[i] - s.x[j], y = s.y[i] - s.y[j], need = .85 * (s.r[i] + s.r[j]), d2 = x * x + y * y; if (d2 < need * need) { const d = Math.sqrt(d2) || 1, w = (need - d) * .2 * f / d; s.x[i] += x * w; s.y[i] += y * w; s.x[j] -= x * w; s.y[j] -= y * w; } } }
    },

    warm: solve, need, fills: true, // only the height, for all subjects at the start. fills: loosens its rows itself
    before(nodes, env) {
      const s = S; if (!s) return; if (s.built) { s.built = false; return; } let n = 0, floor = s.floor; const top = env.cats[0].y - env.cats[0].r - HALF, put = (x, y, r, q, full) => { X[n] = x; Y[n] = y; R[n] = r = Math.max(0, r); V[n++] = s.c * q * Math.min(1, r * r / Math.max(1, full * full)); };
      for (const id in s.all) { const p = s.P[id]; slot[id] = n; keep[n] = p.pic ? p.kept : p.cat ? p.r * .94 : FEW; put(p.x, p.y, p.r + 4 * nodes[id].heat, p.q, s.all[id].sr); if (s.go) floor = Math.max(floor, p.y + p.r); } const big = s.n0 = n;
      for (let i = 0; i < s.n; i++) put(s.x[i], s.y[i], s.r[i], s.q[i], s.tr[i]);
      /* two cells of one kind that come too close both get smaller, so no cell ever disappears */
      for (let i = 0; i < n; i++) Q[i] = 1;
      if (s.go) { for (let i = 1; i < n; i++) if (R[i] > .5) for (let j = i < big ? 0 : big; j < i; j++) { if (R[j] < .5) continue; const x = X[i] - X[j], y = Y[i] - Y[j], w = .92 * (R[i] + R[j]), d = x * x + y * y; if (d < w * w) { const t = Math.sqrt(d) / w, k = t * mix(.92, 1, t ** 6), all = k * (R[i] + R[j]); let a = k * R[i], b = k * R[j]; const la = Math.min(R[i], keep[i]), lb = Math.min(R[j], keep[j]); if (i < big && la + lb) { if (all <= la + lb) { if (a < la || b < lb) { a = all * la / (la + lb); b = all - a; } } else if (a < la) { a = la; b = all - a; } else if (b < lb) { b = lb; a = all - b; } } a /= R[i]; b /= R[j]; if (a < Q[i]) Q[i] = a; if (b < Q[j]) Q[j] = b; } }
        for (let i = big; i < n; i++) if (R[i] > .5) for (let j = 0; j < big; j++) { const d = len(X[i] - X[j], Y[i] - Y[j]) - R[j] * Q[j], k = .8 * R[i] * Q[i]; if (d < k) Q[i] = Math.max(1, d) / R[i]; } }   // filler gives way to projects
      for (let i = 0; i < n; i++) Q[i] = Q[i] * Q[i] * (R[i] * R[i] + V[i]) - (s.go && i >= big ? (900 * s.idle[i - big]) ** 2 : 0);   // a group without parts gives its room to the others, so no white hole opens
      diagram(n, X, Y, Q, [-OUT, top - RISE, env.W + OUT, s.deep], big, [edgeOf(env) - HALF, top, env.W - edgeOf(env) + HALF, floor]);
    },
    outline(id, nodes, env) {
      const i = slot[id]; if (i === undefined) return null; let r = room(i); if (r < 16) r = circle(i).r; const k = clamp(.5, 20, (r - HALF) * (r < 80 ? .24 : .3)), p = [], whole = () => { load(i); if (S && i < S.n0) beside(i, r, env, id, nodes[id]); return shrink(HALF + k); }; if (r <= HALF + .6 || !whole() && !inset(i, HALF + k)) return { cx: X[i], cy: Y[i], r: Math.max(0, r - HALF) };
      /* the cell moved in by gap + k and then out again by k: exact round corners */
      for (let a = 0; a < an; a++) { const z = a ? a - 1 : an - 1, q = a + 1 === an ? 0 : a + 1, s0 = Math.atan2(ax[z] - ax[a], ay[a] - ay[z]); let t = Math.atan2(ax[a] - ax[q], ay[q] - ay[a]) - s0; if (t < 0) t += 2 * Math.PI; const m = Math.max(1, Math.ceil(t / .16)); for (let u = 0; u <= m; u++) p.push([X[i] + ax[a] + k * Math.cos(s0 + t * u / m), Y[i] + ay[a] + k * Math.sin(s0 + t * u / m)]); }
      return p;
    },
    /* The pattern of the page and this tissue are one: at the upper and the lower end of the section the parts of the groups and the small cells of the page are cells of one diagram.
       Each kind loses its weight where the other one begins, so there is no line between them, also while the groups move. */
    field(g, nodes, env, o) {
      const s = S; if (!s) return PATTERN.draw(g, o); const { org, calm } = o, d = env.phone ? 28 : 40, top = topOf(env) - 6, end = env.tall - 44, tone = (x, y) => (fullAt(o.far(x, y), s.D) - PLAIN) / (1 - PLAIN), parts = [], P = o.pointer;
      const own = (x, y) => { const v = 9 * Math.sin(x / 71) + 6 * Math.sin(x / 29 + 1); return Math.max(top + v - y, y - end - v); }, grain = (x, y) => grainAt(env.far(x, y), s.D, env) * .86; // own: how deep a point lies in the pattern of the page
      const place = i => { const c = s.n0 + i; load(c); const all = middle(), r = Math.sqrt(all / Math.PI), gx = cx, gy = cy; let m = 0; for (let k = 0, o = i * KIN; k < KIN; k++, o++) { PU[k] = gx + s.u[o] * r; PV[k] = gy + s.v[o] * r; PG[k] = s.g[o]; if (PG[k] > -1) m++; } PM = all / Math.PI / Math.max(1, m); return all < 9 ? 0 : r; };
      const weight = (x, y) => PM - (PM + .75 * d * d) * soft(-.1 * d, Math.sqrt(PM) + .2 * d, own(x, y)), near = i => { const y = Y[s.n0 + i], m = 150; return y < top + m || y > end - m; };
      for (let i = 0; i < s.n; i++) if (near(i) && place(i)) for (let k = 0; k < KIN; k++) { const x = X[s.n0 + i] + PU[k], y = Y[s.n0 + i] + PV[k]; if (PG[k] > -1 && own(x, y) > -3 * d) parts.push({ x, y: y + org, q: weight(x, y) }); }
      const edge = PATTERN.draw(g, { ...o, tone, own: (x, y) => own(x, y - org), parts }); g.fillStyle = env.colors.accent; g.beginPath();
      for (let i = 0; i < s.n; i++) { const c = s.n0 + i, x = X[c], y = Y[c], r = place(i), side = near(i); if (!r) continue;
        for (let k = 0; k < KIN; k++) { if (PG[k] <= -1) continue; if (!inset(c, HALF)) break; part(PU, PV, PG, 0, k, KIN, r, HALF); if (an < 3) continue; let joins = false;
          if (side && own(x + PU[k], y + PV[k]) > -3 * d) { const a = x + PU[k], b = y + PV[k], w = weight(a, b); joins = true; for (const p of edge) { const u = p.x - a, v = p.y - org - b, l = u * u + v * v; if (l > 9 * d * d || l < 1) continue; const h = Math.sqrt(l); cut(u / h, v / h, (l + w - p.q) / (2 * h) - HALF + (u * PU[k] + v * PV[k]) / h, -5); if (an < 3) break; } }
          if (an < 3 || middle() < 4) continue; const u = cx, v = cy, e = near1(u, v), px = x + u, py = y + v + org;
          let f = mix(PLAIN, fullAt(env.far(px, y + v), s.D), calm(py)); if (o.ripple) f = mix(f, 1, .9 * o.ripple(px, py) * Math.min(1, 1.8 * calm(py))); if (P) f = mix(f, 1, .6 * P.a * (1 - soft(20, 180, len(px - P.x, py - P.y)))); if (joins) f *= soft(d * .05, d * .27, e); if (e < .8 || e * f < 1.2) continue;
          const dot = 1 - soft(.42, .8, f), w = e * mix(.3, .985, dot); if (!shrink(w)) continue; f *= mix(1, Math.min(1.25, grain(px, y + v) / (e + HALF)), dot);
          for (let a = 0; a < an; a++) { const z = a ? a - 1 : an - 1, q = a + 1 === an ? 0 : a + 1, s0 = Math.atan2(ax[z] - ax[a], ay[a] - ay[z]), s1 = Math.atan2(ax[a] - ax[q], ay[q] - ay[a]), m = f * (1 - dot * .8), xx = px + (ax[a] - u) * m, yy = py + (ay[a] - v) * m; if (!a) g.moveTo(xx + w * f * Math.cos(s0), yy + w * f * Math.sin(s0)); g.arc(xx, yy, w * f, s0, s1); } g.closePath(); } }
      g.fill();
    }
  };
}
