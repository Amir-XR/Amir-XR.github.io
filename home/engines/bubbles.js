/* The live file: changes are made here by hand since 30 December 2026. Do not build it again with source/work/live.sh, that would bring an older version back */
/* Bubbles: large and small circles held by the chosen category, in a field of dots that follows the same attractor point. */
(() => {
  const GAP = 10;    // the same space between every two bubbles that touch
  const TOP = 14;    // free space above the first bubble
  const END = 10;    // free space below the last one
  const FREE = .2;   // projects under this weight are not held by the attractor: they drift. In All every project is held
  const PALE = 61;   // largest radius of a bubble that drifts: it stays plain, without a picture
  const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const clamp = (a, x, b) => Math.min(b, Math.max(a, x));
  const pull = (c, x, y) => Math.hypot((x - c.A.x) / 1.5, y - c.A.y); // distance to the attractor. An ellipse, because the screen is wider than high

  /* ---------- sizes ---------- */
  const raw = (c, w, R) => w < FREE && !c.every ? c.rMin + (PALE - c.rMin) * w / FREE : c.rMin + (R - c.rMin) * w;
  const drifts = (c, w) => { const least = 104 - c.rMin; return least + (PALE - least) * w / FREE; }; // their exact radius. On a wide screen they start smaller, so that they differ there too
  const snap = r => r < 71 ? Math.min(r, PALE) : r < 84 ? 84 : r < 137 || r >= 148 ? r : r < 143 ? 137 : 148; // at these sizes the shell changes its text: no bubble rests in between
  /* The largest radius: the bubbles cover about half of the first screen, a little more when many projects are related. */
  function largest(c) {
    const many = smooth(5, 10, c.list.reduce((s, p) => s + smooth(.1, .3, p.w), 0)), aim = c.H > c.W ? .57 : .455 + (c.every ? .155 : .125 * many);
    let a = 150, b = Math.max(152, Math.min(400, Math.max(c.W * .167, Math.min(200, c.W * .24)), c.H * .33));
    for (let i = 0; i < 20; i++) { const R = (a + b) / 2; if (c.list.reduce((s, p) => s + Math.PI * raw(c, p.w, R) ** 2, 0) > aim * c.W * c.H) b = R; else a = R; }
    return a;
  }

  /* ---------- the coarse question ----------
     The search works with rounded numbers: weights in steps of .05, width and height in steps of 16 px, always downwards.
     So a slightly wider window or a slightly changed weight finds the same arrangement. settle() then takes the exact numbers. */
  const WSTEP = 16, HSTEP = 16;
  function coarse(env) {
    const W = Math.floor((env.W - 2) / WSTEP) * WSTEP + 2, H = Math.floor(env.minH / HSTEP) * HSTEP, near = (x, s) => Math.round(x / s) * s;
    const cats = env.cats.map(c => ({ x: near(c.x / env.W, .005) * W, y: c.y, r: c.r })), on = cats[env.cats.findIndex(c => c.on)];
    const list = env.projects.map(p => ({ id: p.id, w: p.w < FREE ? .1 : Math.round(p.w * 20) / 20, at: near(p.at.x / env.W + .003, .05) * W })).sort((a, b) => b.w - a.w || (a.id < b.id ? -1 : 1));
    const c = { W, H, every: !!env.every, gut: Math.ceil(env.gut / 2) * 2, cats, A: env.every ? { x: W / 2, y: on.y } : on, rMin: Math.round(env.rMin), rMax: Math.round(env.rMax * W / env.W), list,
      keeps: env.keeps.map(q => ({ x: q.x > env.W / 2 ? W - near(env.W - q.x, 4) : near(q.x, 4), y: q.y + H - env.minH + HSTEP / 2, r: q.r + HSTEP / 2 })) };
    if (env.fill && H > W && !env.every) c.fill = Math.floor(env.fill / HSTEP) * HSTEP; c.key = JSON.stringify(c); return c; // the arrangement depends on nothing else
  }
  const plans = new Map(); // arrangements that were found already
  const own = (c, p) => .6 + 2 * Math.abs(p.at / c.W - .5); // All: how clearly a project belongs to one side

  /* ---------- packing ----------
     A bubble may only sit where it exactly touches two things: other bubbles, a side, the upper edge, the height of a stronger bubble,
     or the place that the assistant figure and the shape buttons need. All these places can be calculated, so the search only has to
     choose between them. It keeps the best part solutions and goes on from there. No random numbers. */
  /* A name must not lie under the figure or the buttons: circles that the centre of a bubble with radius r cannot enter.
     The second one is higher, because the shell writes the name in the lower half of the bubble. */
  const free = (c, r) => c.keeps.flatMap((q, i) => i === 2 || r < 66 ? [{ x: q.x, y: q.y, a: r * .55 + q.r + 3 }] : [{ x: q.x, y: q.y, a: r * .55 + q.r + 3 }, { x: q.x, y: q.y - r * .3, a: r * .42 + q.r }]);
  /* The same question for the box of the name itself, and of the line under it. */
  const long = id => { const p = (window.PROJECTS || []).find(p => p.id === id); return !!p && p.name.length > 14; }; // this name is wider than others in its bubble
  function hidden(c, x, y, r, id) {
    const big = r >= 143, up = y + r * (big ? .22 : .44) + 6, low = up + r * .19 + (big ? 42 : -2), half = r * (long(id) ? .76 : big ? .7 : .62);
    for (const q of c.keeps) { const a = Math.max(0, Math.abs(q.x - x) - half), b = Math.max(0, up - q.y, q.y - low); if (a * a + b * b < ((q.r - HSTEP / 2) * .73) ** 2) return true; }
    return false;
  }
  const X = new Float64Array(64), Y = new Float64Array(64), D = new Float64Array(64);
  /* The price of a wrong order. It starts at a weight difference of .1 and grows with the difference and with the height. */
  const wrong = (d, up) => d < .08 || up < 4 ? 0 : Math.min(1, (up - 4) / 10) * (Math.min(1, (d - .05) * 4) * 190 + d * up * 2.2);
  /* On a wide screen a small difference must not lie far apart either, and a clear one never the wrong way round. */
  const apart = (d, up) => (d > .04 && up > 120 ? (up - 120) * 3 : 0) + (d > .13 && up > 5 ? 300 : 0);
  function order(c, list, put, p, x, y) {
    const k = c.cats.length, f = put[k], dq = c.every ? 0 : pull(c, x, y); let v = 0; if (!f) return 0;
    for (let j = k; j < put.length; j++) { const o = put[j], d = list[j - k].w - p.w; if (d <= 0) continue; v += wrong(d, o.y - y) + apart(d, o.y - y); if (dq) v += d * 3 * Math.max(0, o.e - dq); }
    return p.w < list[0].w && y < f.y - 2 && y - p.r < f.y - f.r - 2 ? v + 400 : v; // the strongest one is the highest one
  }
  const covers = (i, x, y) => { const a = X[i] - x, b = Y[i] - y, d = D[i] - .001; return a * a + b * b < d * d; };
  function around(c, list, s, p, B, keep, base, limit) {
    const put = s.put, n = put.length, k = c.cats.length, r = p.r, L = c.gut + r, R = c.W - c.gut - r, T = TOP + r, best = []; let m = 0, worst = limit, hit = 0;
    for (const q of put) { X[m] = q.x; Y[m] = q.y; D[m++] = q.r + r + GAP; } for (const q of keep) { X[m] = q.x; Y[m] = q.y; D[m++] = q.a; }
    const take = (x, y) => {
      if (x < L - .01 || x > R + .01 || y < T - .01 || covers(hit, x, y)) return; let v = s.cost + base(p, x, y, s); if (v >= worst) return;
      for (let i = 0; i < m; i++) if (covers(i, x, y)) { hit = i; return; } // most often the next place fails at the same one
      if (r > 66 && hidden(c, x, y, r, p.id)) return;
      v += order(c, list, put, p, x, y); if (v >= worst) return;
      let i = best.length; while (i > 0 && best[i - 1].v > v) i--; if ((i && v - best[i - 1].v < .05) || (i < best.length && best[i].v - v < .05)) return; // the same place, reached in another way
      best.splice(i, 0, { x, y, v, s }); if (best.length > B) best.pop(); if (best.length === B) worst = Math.min(worst, best[B - 1].v); };
    const rows = [T]; if (n > k) { let low = 0; for (let j = k; j < n; j++) if (list[j - k].w - p.w > .12) low = Math.max(low, put[j].y - 3); for (const y of [put[k].y + 1, low]) if (y > T + 1) rows.push(y); }
    for (const y of rows) { take(L, y); take(R, y); }
    for (let i = 0; i < m; i++) { const px = X[i], py = Y[i], a = D[i]; let h;
      if ((h = a * a - (L - px) ** 2) > 0) { h = Math.sqrt(h); take(L, py + h); take(L, py - h); }
      if ((h = a * a - (R - px) ** 2) > 0) { h = Math.sqrt(h); take(R, py + h); take(R, py - h); }
      for (const y of rows) if ((h = a * a - (y - py) ** 2) > 0) { h = Math.sqrt(h); take(px + h, y); take(px - h, y); }
      for (let j = 0; j < i; j++) { const b = D[j], dx = X[j] - px, dy = Y[j] - py, d2 = dx * dx + dy * dy; if (d2 > (a + b) * (a + b) || d2 < (a - b) * (a - b) || d2 < 1) continue;
        const d = Math.sqrt(d2), t = (a * a - b * b + d2) / (2 * d), z = Math.sqrt(Math.max(0, a * a - t * t)) / d, mx = px + dx * t / d, my = py + dy * t / d;
        take(mx - dy * z, my + dx * z); take(mx + dy * z, my - dx * z); } }
    return best;
  }
  /* A small price for an edge that the shape buttons or the figure would cover on the first screen. */
  function under(c, x, y, r) {
    if (y + r < c.keeps[0].y - 60) return 0; let v = 0;
    c.keeps.forEach((q, i) => { const o = r + q.r - HSTEP / 2 - 4 - Math.hypot(q.x - x, q.y - y); if (o > 0) v = Math.max(v, Math.min(o, 40) * (i ? 4 : 1)); }); return v;
  }
  /* The strongest project first. base() says how good a place is: low is good.
     same: with so many part solutions the search may go on that agree in the five strongest places. It keeps the search open for other arrangements. */
  function search(c, list, WIDTH, BRANCH, base, same = 1e9) {
    let beam = [{ put: c.cats, cost: 0, far: 0, low: 0 }]; const k = c.cats.length;
    for (const p of list) {
      let next = [], limit = 1e9, n = 0; const keep = free(c, p.r), count = new Map(), sort = () => next.sort((a, b) => a.v - b.v);
      for (const s of beam) { if (s.cost >= limit) break; next.push(...around(c, list, s, p, BRANCH, keep, base, limit));
        if (c.every && ++n % 8 === 0 && next.length > 2 * WIDTH) { sort(); next.length = 2 * WIDTH; limit = next[next.length - 1].v; } } // the others would not stay in any case
      sort(); beam = []; let last = -1e9;
      for (const q of next) { if (q.v - last < .05) continue; last = q.v; // the same picture, reached in another order
        if (same < WIDTH && q.s.put.length >= k + 5) { const key = q.s.put.slice(k, k + 5).map(z => Math.round(z.x / 40) + '.' + Math.round(z.y / 40)).join(), m = (count.get(key) || 0) + 1; if (m > same) continue; count.set(key, m); }
        beam.push({ put: q.s.put.concat({ x: q.x, y: q.y, r: p.r, e: pull(c, q.x, q.y) }), cost: q.v, far: Math.max(q.s.far, q.d || 0), low: Math.max(q.s.low, q.y + p.r) }); if (beam.length === WIDTH) break; }
    }
    return beam;
  }
  /* How closely the group sits together: counts neighbours that touch or nearly touch. Sides and categories count half. */
  function close(c, put) {
    const k = c.cats.length, x0 = c.gut, x1 = c.W - c.gut; let n = 0; const t = (g, w) => { if (g < GAP + 16) n += w * (1 - Math.max(0, g - GAP) / 16); };
    for (let i = k; i < put.length; i++) { const p = put[i]; t(p.x - p.r - x0 + GAP, .5); t(x1 - p.x - p.r + GAP, .5); for (let j = 0; j < i; j++) { const q = put[j]; t(Math.hypot(p.x - q.x, p.y - q.y) - p.r - q.r, j < k ? .5 : 1); } }
    return n;
  }
  /* In how many separate groups the related bubbles lie. One is right. */
  function groups(put, k) {
    const left = put.slice(k); let n = 0;
    while (left.length) { n++; const go = [left.pop()]; while (go.length) { const p = go.pop(); for (let i = left.length - 1; i >= 0; i--) { const q = left[i]; if (Math.hypot(p.x - q.x, p.y - q.y) - p.r - q.r < GAP + 6) go.push(left.splice(i, 1)[0]); } } }
    return n;
  }

  /* ---------- the ones that drift ----------
     Unrelated projects fill the room that is left below the related ones. They start on free points with much space around them.
     Then each moves to the middle of the free area that is nearest to it, until the distances are even, with dots between them. most = how low the group may reach. */
  function drift(c, held, loose, put, most) {
    const k = c.cats.length, n = loose.length, x0 = c.gut, x1 = c.W - c.gut, mid = loose.reduce((s, p) => s + p.r, 0) / n;
    const roof = loose.map(p => Math.max(TOP + p.r, ...held.map((q, i) => q.w - p.w > .09 ? put[k + i].y : 0))), top = Math.min(...roof); // never above the centre of a stronger project
    const wall = put.concat(c.keeps.map(q => ({ x: q.x, y: q.y, r: q.r - 12 }))), solid = Math.max(...put.map(p => p.y + p.r)), step = clamp(20, Math.sqrt(c.W * c.H) / 44, 30), tight = c.H < 660;
    for (let low = Math.max((c.fill || c.H) - END, solid); low <= most; low += 24) {
      const end = low - (tight ? 4 : 14), all = []; let row = 0; // free points on a triangular grid, with their distance to everything that is fixed
      for (let y = end - mid; y >= top; y -= step * .866, row++) for (let x = x0 + mid + (row & 1) * step / 2; x <= x1 - mid + 1; x += step) {
        let d = Math.min(x - x0, x1 - x, end - y) + 40; for (const q of wall) { d = Math.min(d, Math.hypot(q.x - x, q.y - y) - q.r); if (d < mid + GAP - 4) break; }
        if (d >= mid + GAP - 4) all.push({ x, y, c: d, d: pull(c, x, y) }); }
      if (all.length < n) continue;
      const pick = []; while (pick.length < n) { let b = null, s = 0; for (const p of all) if (p.c >= mid * .7) { const z = Math.min(p.c, mid + 80) + p.d * .1; if (z > s) { s = z; b = p; } }
        if (!b) break; pick.push({ x: b.x, y: b.y, d: b.d }); for (const p of all) p.c = Math.min(p.c, Math.hypot(p.x - b.x, p.y - b.y) - mid); }
      if (pick.length < n) continue;
      pick.sort((a, b) => a.d - b.d); const S = pick.map((p, i) => ({ x: p.x, y: Math.max(p.y, roof[i]), r: loose[i].r })), sx = new Float64Array(n), sy = new Float64Array(n), sn = new Float64Array(n);
      for (let t = 0; t < 34; t++) {
        if (t < 16) { sx.fill(0); sy.fill(0); sn.fill(0); for (const p of all) { let b = 0, m = 1e9; for (let i = 0; i < n; i++) { const a = p.x - S[i].x, e = p.y - S[i].y, d = a * a + e * e; if (d < m) { m = d; b = i; } } sx[b] += p.x; sy[b] += p.y; sn[b]++; }
          for (let i = 0; i < n; i++) if (sn[i]) { S[i].x += (sx[i] / sn[i] - S[i].x) * .6; S[i].y += (sy[i] / sn[i] - S[i].y) * .6; } }
        const G = t < 16 ? 26 : GAP + 5;
        for (let i = 0; i < n; i++) { const p = S[i]; let mx = 0, my = 0;
          const from = (q, f) => { const dx = p.x - q.x, dy = p.y - q.y, d = Math.hypot(dx, dy) || 1, o = p.r + q.r + G - d; if (o > 0) { mx += dx / d * o * f; my += dy / d * o * f; } };
          for (const q of wall) from(q, .7); for (const q of S) if (q !== p) from(q, .45);
          p.x = clamp(x0 + p.r, p.x + mx, x1 - p.r); p.y = clamp(roof[i], p.y + my, Math.max(roof[i], end - p.r)); }
      }
      let min = 1e9, deep = 0; const gap = (p, q) => { min = Math.min(min, Math.hypot(p.x - q.x, p.y - q.y) - p.r - q.r); };
      S.forEach((p, i) => { deep = Math.max(deep, p.y + p.r); for (const q of wall) gap(p, q); for (let j = 0; j < i; j++) gap(p, S[j]); });
      if (min >= GAP && deep <= end + 1) return { S, low: Math.max(solid, deep) };
    }
    return null;
  }

  /* All: how well the places from left to right follow the wish: AI work to the left, computational work to the right. 1 is perfect. */
  function sides(list, put) {
    const n = list.length; let a = 0, b = 0, ab = 0, aa = 0, bb = 0; for (let i = 0; i < n; i++) { a += list[i].at / n; b += put[i].x / n; }
    for (let i = 0; i < n; i++) { const p = list[i].at - a, q = put[i].x - b; ab += p * q; aa += p * p; bb += q * q; } return aa * bb < 1 ? 1 : ab / Math.sqrt(aa * bb);
  }
  /* The same arrangement seen in a mirror. null if a name would then lie under the figure or the buttons. */
  function mirror(c, s) {
    const k = c.cats.length, put = s.put.map((q, i) => i < k ? q : { ...q, x: c.W - q.x });
    return put.some((q, i) => i >= k && ((q.r > 66 && hidden(c, q.x, q.y, q.r, c.list[i - k].id)) || free(c, q.r).some(z => Math.hypot(z.x - q.x, z.y - q.y) < z.a) || c.cats.some(z => Math.hypot(z.x - q.x, z.y - q.y) < z.r + q.r + GAP - .01))) ? null : { ...s, put };
  }

  /* All: no project lies clearly below one that is weaker by .15 or more, and the strongest is the highest. */
  const right = (list, put) => list.every((p, i) => list.every((q, j) => p.w - q.w < .145 || put[i].y < put[j].y + 6)) && put.every(q => q.y > put[0].y - 3 || q.y - q.r > put[0].y - put[0].r - 3);

  /* ---------- choosing ----------
     Many arrangements are completed and compared: right order, strongest at the top and closest to the attractor, one tight group,
     no large hole on the first screen, and all on the first screen if possible.
     short: the search for a shorter page in plan(). It holds the radius of the strongest one; only arrangements with a right order and good sides stay. */
  function arrange(c, R, short) {
    const P = c.list.map((p, i) => ({ ...p, r: snap(raw(c, p.w, !i && short ? short : R)) })), k = c.cats.length, room = c.H - END, A = c.A;
    const held = c.every ? P : P.filter(p => p.w >= FREE), loose = c.every ? [] : P.filter(p => p.w < FREE), all = [], few = [], seen = {}, over = s => s.low > room; let best = null, fits = 0, last = -1e9;
    const full = P.reduce((s, p) => s + p.r * p.r * 3.14, 0) / c.W / c.H, JUMP = full > .67 ? 0 : 80, SLOPE = full > .67 ? .6 : 3; // too much for one screen: then the lower edge of the screen does not count
    const price = c.every
      ? (short ? [.3, .6] : [2, 1, c.W < 1300 ? .3 : .45]).map(lean => (p, x, y) => { const low = y + p.r - room; return under(c, x, y, p.r) + (y + p.r * .4) * (.3 + p.w) + Math.abs(x - p.at) * lean * own(c, p) + (low > 0 ? JUMP + low * (short ? 3 : SLOPE) : 0); })
      : [1.4, 2.6].map(wide => (p, x, y) => { const low = y + p.r - room; return under(c, x, y, p.r) + Math.hypot((x - A.x) / wide, y + p.r * .5 - A.y) * (.3 + p.w) + (low > 0 ? JUMP + low * SLOPE : 0); });
    const found = price.flatMap((base, i) => search(c, held, c.every ? 70 : 170, 7, base, c.every && i !== 1 ? 12 : 1e9));
    if (c.every) found.push(...found.map(s => mirror(c, s)).filter(Boolean));
    for (const s of found) {
      s.v = (over(s) ? 400 + (s.low - room) * (!c.every ? 4 : short ? 16 : c.W < 1300 ? 10 : 6) : 0) + (c.every ? Math.max(0, .68 - sides(held, s.put.slice(k))) * 6000 : 0) + (held.length ? (c.every ? 0 : 2 * pull(c, s.put[k].x, s.put[k].y)) + (groups(s.put, k) - 1) * 500 : 0) - 40 * close(c, s.put);
      held.forEach((p, i) => { const q = s.put[k + i]; s.v += (c.every ? (.15 + p.w) * .8 * q.y + Math.abs(q.x - p.at) * .3 * own(c, p) : (.15 + p.w) * pull(c, q.x, q.y)) + under(c, q.x, q.y, q.r) + order(c, held, s.put.slice(0, k + i), p, q.x, q.y); });
      const fair = !c.every || right(held, s.put.slice(k)); if (!fair) s.v += 2500; // neither length nor sides are worth a wrong order
      if (!short || (fair && sides(held, s.put.slice(k)) >= .6)) all.push(s);
    }
    if (!all.length) return null;
    all.sort((a, b) => a.v - b.v);
    for (const s of all) { if (s.v - last < .05) continue; last = s.v; if (few.length === 60) break; // at most two with the same four strongest places
      const key = s.put.slice(k, k + 4).map(q => Math.round(q.x / 8) + '.' + Math.round(q.y / 8)).join(); if ((seen[key] = (seen[key] || 0) + 1) < 3) few.push(s); }
    const dot = (.24 * Math.hypot(c.W, c.H + 66)) ** 2;
    const finish = (s, most) => { const f = loose.length ? drift(c, held, loose, s.put, c.fill ? 1e5 : most) : { S: [], low: s.low }; if (!f) return; fits++;
      const put = s.put.concat(f.S); let v = s.v + (f.low > room && !c.fill ? (f.low - Math.max(room, s.low)) * 4 + (over(s) ? 0 : 400) : 0);
      for (let i = .5; i < 16; i++) for (let j = .5; j < 9 || (short && j * c.H / 9 < s.low - 40); j++) { const x = i * c.W / 16, y = j * c.H / 9; let d = 1e9; for (const q of put) d = Math.min(d, Math.hypot(q.x - x, q.y - y) - q.r);
        if (d > 40) v += (d - 40) ** 2 * (c.every ? .035 : .014 * (1 - 1 / (1 + ((x - A.x) ** 2 + (y - A.y) ** 2) / dot))); } // a hole counts less where the dots are large
      if (!best || v < best.v) best = { v, put, low: f.low, list: held.concat(loose), held: held.length }; };
    for (const s of few) if (!over(s) && (!best || s.v < best.v)) finish(s, room);
    if (!best) { for (const s of few.slice(0, 12)) if (!best || s.v < best.v) finish(s, best ? Math.max(room, s.low) + (best.v - s.v) / 4 : 1e5); fits = 0; }
    best.fits = fits; best.full = full; best.side = c.every ? sides(held, best.put.slice(k)) : 1; return best;
  }
  /* When it is tight, the large bubbles may give way by a few percent, so that everything stays on the first screen in a good order. */
  function plan(c) {
    if (plans.has(c.key)) return plans.get(c.key);
    const R = largest(c), k = c.cats.length; let best = null;
    for (const f of [1, .95, .9]) { if (c.every && f < 1 && best.low > c.H * (f > .9 ? 1.1 : 1.35)) continue; // far too long: only the last step can help, or not even that one
      const L = arrange(c, R * f); L.f = f; L.v += (1 - f) * 3000; const ok = L.low <= c.H - END;
      if (!best || (ok && (best.low > c.H - END || L.v < best.v))) best = L; if ((L.fits > (c.every ? 2 : 5) && L.side > .6) || L.full > .67) break; } // enough good arrangements to choose from
    /* All in a low window: the best arrangement is longer than the screen and often leaves a corner empty. Then a second search, where the sides count less and the length counts more.
       The strongest one keeps its size and with it its line of text, the others give way: by a tenth, or by more when the page becomes clearly shorter or fits the screen. */
    if (c.every && best.low > c.H - END) { let less = null; const fits = L => L.low <= c.H - END, take = (f, lead) => { const L = arrange(c, R * f, R * lead); if (L) { L.f = f; L.lead = lead; L.s = fits(L) ? -f : L.low - f * 400 + Math.max(0, .68 - L.side) * 600; if (!less || L.s < less.s) less = L; } return L && fits(L); };
      if (!take(.9, 1) && take(.82, 1)) take(.86, 1); if (!less) take(.9, .9);
      if (less && (less.low < best.low - 8 || !right(best.list, best.put.slice(k)))) best = less; }
    if (plans.size > 60) plans.clear(); plans.set(c.key, best); return best;
  }

  /* ---------- the phone ----------
     Two to three projects side by side. Everything on a phone follows the width of the window, so the search works in a picture that is always U wide,
     and layout() gives it back the real width: a phone of 390 px and one of 393 px get the same arrangement.
     First a rough arrangement is found with places that touch, as on the computer, then the bubbles press against each other until it is dense.
     All three subjects end at the same height. */
  const U = 400, SIDE = 9, SPACE = 6, DENSE = .69, LEAST = .88; // width of the picture, room at its sides, the gap between two bubbles, how much of the ground they cover, and the most that a bubble gives way
  const EM = { SolidKnowledge: [7.25], 'PhD research': [1.82, 3.92], HAD: [1.96], Risia: [2.18], GaoDe: [2.95], StandardScout: [6.7], ROBOTISM: [4.82], 'Responsive facade': [5.07, 3.1], 'Cutting guide': [3.25, 2.49], OROSI: [2.79], ARTH: [2.47], INTEGRITY: [4.75], BESOLOGY: [4.7] }; // the same numbers as in work.js: width of the words of a name for a type size of 1
  /* The box of a name in a bubble of radius r, as label() of the shell places it: half its width and height, and how far its middle lies below the middle of the bubble */
  function word(id, r) {
    const p = (window.PROJECTS || []).find(p => p.id === id), e = p && EM[p.name] || [(p ? p.name.length : 12) * .6], f = clamp(12, r * .175, 24), wide = y => y < r ? 2 * Math.sqrt(r * r - y * y) - 7 : 0, all = e.reduce((a, b) => a + b + .24, -.24);
    const box = (c, two) => ({ half: (two ? Math.max(...e) : all) * f / 2, high: f * (two ? 1.05 : .5), off: c * r + 5 + f * (two ? 1.1 : .55) });
    for (const c of [.44, .38, .32, .26, .2, .14]) { if (all * f <= wide(c * r + 5 + f * .92)) return box(c, false); if (e.length > 1 && c < .34 && e[0] * f <= wide(c * r + 5 + f * .92) && e[1] * f <= wide(c * r + 5 + f * 2.02)) return box(c, true); }
    return box(.14, e.length > 1);
  }
  /* How far the name of a bubble at x, y reaches under the figure or the shape button q. After it NX, NY say in which direction it comes free */
  let NX = 0, NY = 0; function beneath(b, x, y, q) {
    const ax = q.x - x, ay = q.y - y - b.off; if (Math.abs(ax) > q.r + b.half || Math.abs(ay) > q.r + b.high) return 0;
    const dx = clamp(-b.half, ax, b.half) - ax, dy = clamp(-b.high, ay, b.high) - ay, d = Math.sqrt(dx * dx + dy * dy); if (d >= q.r) return 0;
    if (d < .02) { NX = 0; NY = -1; } else { NX = dx / d; NY = dy / d; } return q.r - d;
  }
  /* How much of a picture (0 to 1) lies under the figure or the shape button. The picture is the upper part of the bubble: about a circle of .86 r whose middle lies .16 r above the middle of the bubble */
  const part = (a, b, d) => { if (d >= a + b) return 0; if (d <= Math.abs(a - b)) return Math.min(1, b * b / (a * a)); const p = (d * d + a * a - b * b) / (2 * d), q = d - p; return (a * a * Math.acos(p / a) - p * Math.sqrt(a * a - p * p) + b * b * Math.acos(q / b) - q * Math.sqrt(b * b - q * q)) / (Math.PI * a * a); };
  const veil = (c, r, x, y) => { let v = 0; for (const q of c.keeps) { const dx = q.x - x, dy = q.y - y + r * .16, w = r * .86 + q.seen; if (dx * dx + dy * dy < w * w) v = Math.max(v, part(r * .86, q.seen, Math.sqrt(dx * dx + dy * dy)) - q.free); } return v; };
  const apartFrom = (r, b, free) => { let lo = 0, hi = r * .86 + b; for (let i = 0; i < 12; i++) { const d = (lo + hi) / 2; if (part(r * .86, b, d) > free) lo = d; else hi = d; } return hi; }; // from this distance on enough of the picture is free
  /* The rough arrangement. The strongest project first, and each one as high as it can sit without standing above a stronger one: that fills the rows from the top. */
  function pack(c, WIDTH, BRANCH) {
    const { list, cats, keeps } = c, k = cats.length, n = list.length; let beam = [{ put: cats, v: 0 }];
    for (let i = 0; i < n; i++) { const p = list[i], r = p.r, L = SIDE + r, R = U - SIDE - r, next = []; let limit = 1e9;
      for (const s of beam) { if (s.v >= limit) break; const put = s.put, m = put.length, best = []; let roof = put[0].y, worst = limit, hit = 0, all = m;
        for (let j = 0; j < m; j++) { X[j] = put[j].x; Y[j] = put[j].y; D[j] = put[j].r + r + SPACE; } for (const j of p.under) roof = Math.max(roof, put[k + j].y - (j ? c.tol : 0));
        for (const q of keeps) { X[all] = q.x; Y[all] = q.y - p.box.off; D[all++] = q.r + Math.max(p.box.half * .8, p.box.high) + 1; } // places beside the figure and the button are worth a try too
        const take = (x, y) => { if (x < L - .01 || x > R + .01 || y < roof - .01) return; let v = s.v + y + Math.max(0, y + r - c.end) * 2 + Math.abs(x - (i ? p.at : c.A)) * (i ? .15 : .3); if (v >= worst) return;
          for (let j = hit, t = 0; t < m; t++, j = j + 1 < m ? j + 1 : 0) { const a = X[j] - x, b = Y[j] - y, d = D[j] - .001; if (a * a + b * b < d * d) { hit = j; return; } }
          for (const q of keeps) if (beneath(p.box, x, y, q)) return;
          for (let j = 0; j < i; j++) { const d = list[j].w - p.w, up = put[k + j].y - y - 10; if (d > .03 && d < .145 && up > 0) v += up * d * 6; } // a small difference may be turned round, but not by much
          v += veil(c, r, x, y) * 120; if (v >= worst) return; let j = best.length; while (j > 0 && best[j - 1].v > v) j--; if ((j && v - best[j - 1].v < .05) || (j < best.length && best[j].v - v < .05)) return; // the same place, reached in another way
          best.splice(j, 0, { x, y, v, s }); if (best.length > BRANCH) best.pop(); if (best.length === BRANCH) worst = Math.min(worst, best[BRANCH - 1].v); };
        take(L, roof); take(R, roof);
        for (let a = 0; a < all; a++) { const px = X[a], py = Y[a], A = D[a]; let h;
          if ((h = A * A - (L - px) ** 2) > 0) { h = Math.sqrt(h); take(L, py + h); take(L, py - h); }
          if ((h = A * A - (R - px) ** 2) > 0) { h = Math.sqrt(h); take(R, py + h); take(R, py - h); }
          if ((h = A * A - (roof - py) ** 2) > 0) { h = Math.sqrt(h); take(px + h, roof); take(px - h, roof); }
          if (py + A < roof) continue;
          for (let b = 0; b < a; b++) { const B = D[b], dx = X[b] - px, dy = Y[b] - py, d2 = dx * dx + dy * dy; if (d2 > (A + B) * (A + B) || d2 < (A - B) * (A - B) || d2 < 1) continue;
            const d = Math.sqrt(d2), t = (A * A - B * B + d2) / (2 * d), z = Math.sqrt(Math.max(0, A * A - t * t)) / d, mx = px + dx * t / d, my = py + dy * t / d; take(mx - dy * z, my + dx * z); take(mx + dy * z, my - dx * z); } }
        next.push(...best); if (next.length > 3 * WIDTH) { next.sort((a, b) => a.v - b.v); next.length = WIDTH * 2; limit = next[next.length - 1].v; } }
      next.sort((a, b) => a.v - b.v); beam = []; let last = -1e9;
      for (const q of next) { if (q.v - last < .05) continue; last = q.v; beam.push({ put: q.s.put.concat({ x: q.x, y: q.y, r }), v: q.v }); if (beam.length === WIDTH) break; }
    }
    return beam;
  }
  /* The bubbles press against each other, the sides, the subject cells and the foot until none is too close to another one. The order from top to bottom stays right,
     and no name comes under the figure or the shape button. bad: what is still missing somewhere */
  const PX = new Float64Array(32), PY = new Float64Array(32), PR = new Float64Array(32); // the bubbles first, then the subject cells
  function press(c, from, gap, rounds) {
    const { list, cats, keeps, tol } = c, n = list.length, all = n + cats.length, S = from.slice(from.length - n); let bad = 0;
    for (let i = 0; i < n; i++) { PX[i] = S[i].x; PY[i] = S[i].y; PR[i] = list[i].r; } cats.forEach((q, i) => { PX[n + i] = q.x; PY[n + i] = q.y; PR[n + i] = q.r; });
    const soft = rounds * .7; for (let t = 0; t < rounds; t++) { bad = 0; let push = 0;
      for (let i = 0; i < n; i++) { const p = list[i], r = PR[i], a = SIDE + r, b = U - a, e = c.end - r; let x = PX[i], y = PY[i];
        for (let j = i + 1; j < all; j++) { const w = r + PR[j] + gap, dy = y - PY[j]; if (dy >= w || dy <= -w) continue; const dx = x - PX[j], d2 = dx * dx + dy * dy; if (d2 >= w * w) continue;
          const d = Math.sqrt(d2) || 1, o = w - d; if (o > bad) bad = o; if (j < n) { const f = o / d / 2; x += dx * f; y += dy * f; PX[j] -= dx * f; PY[j] -= dy * f; } else { x += dx / d * o; y += dy / d * o; } }
        for (const j of p.under) { const o = PY[j] - (j ? tol : 0) - y; if (o > 0) { if (o > bad) bad = o; y += o / 2; PY[j] -= o / 2; } }
        for (const q of keeps) { const o = beneath(p.box, x, y, q); if (o) { if (o > bad) bad = o; x += NX * o; y += NY * o; } }
        if (t < soft) for (let q = 0; q < keeps.length; q++) { const dx = x - keeps[q].x, dy = y - r * .16 - keeps[q].y, a = p.clear[q], d2 = dx * dx + dy * dy; if (d2 < a * a) { const d = Math.sqrt(d2) || 1, o = (a - d) * .7; if (o > push) push = o; x += dx / d * o; y += dy / d * o; } } // not only the name, also most of the picture
        const o = Math.max(a - x, x - b, y - e); if (o > 0) { if (o > bad) bad = o; x = clamp(a, x, b); y = Math.min(y, e); } PX[i] = x; PY[i] = y; }
      if (bad < .2 && push < .5) break; }
    return { put: cats.concat(list.map((p, i) => ({ x: PX[i], y: PY[i], r: p.r }))), bad, gap };
  }
  /* How good an arrangement is, low is good: two and three projects side by side in most of its height, the two strongest next to each other, pictures that are not covered, a second neighbour close to
     every bubble, no three in a straight row, no large hole, a foot without an empty corner, in All the subjects on their sides */
  function worth(c, q) {
    const k = c.cats.length, put = q.put, m = put.length; let top = 1e9, low = 0, n = 0, two = 0, three = 0, hole = 0, big = 0; for (let i = 0; i < m; i++) { const p = put[i]; PX[i] = p.x; PY[i] = p.y; PR[i] = p.r; if (i >= k) { top = Math.min(top, p.y - p.r); low = Math.max(low, p.y + p.r); } }
    for (let y = top + 12; y < low - 12; y += 7) { let a = 0; for (let i = k; i < m; i++) if (Math.abs(PY[i] - y) < PR[i] * .92) a++; n++; if (a > 1) two++; if (a > 2) three++; } two /= n; three /= n; let more = Math.max(0, put[k + 1].y - put[k].y - 30) * 1.5; for (let i = k; i < m; i++) { const v = veil(c, PR[i], PX[i], PY[i]); if (v > 0) more += 500 * v;
      let g1 = Math.max(0, Math.min(PX[i], U - PX[i]) - PR[i] - SIDE) + 6, g2 = 99, level = 0; for (let j = k; j < m; j++) if (j !== i) { const dx = PX[i] - PX[j], dy = PY[i] - PY[j], g = Math.sqrt(dx * dx + dy * dy) - PR[i] - PR[j]; if (g < g1) { g2 = g1; g1 = g; } else if (g < g2) g2 = g; if (dy < 17 && dy > -17) level++; }
      more += Math.max(0, Math.min(40, g2) - 12) * 2 + (level > 1 ? 90 : 0); }
    for (let y = top + 26; y < c.end; y += 22) for (let x = 24; x < U; x += 22) { let d = 1e9; for (let i = 0; i < m; i++) { const a = PX[i] - x, b = PY[i] - y, r = PR[i] + 20, e = a * a + b * b; if (e < r * r) { d = 0; break; } d = Math.min(d, Math.sqrt(e) - r); } if (d > 0) { hole += d * d; if (d > big) { big = d; q.hx = x; q.hy = y; } } } // hx, hy: the largest hole
    q.two = two; q.three = three; q.ok = two > .87 && three > .28 && q.bad < 1; q.v = Math.max(0, q.bad - .3) * 60 + Math.max(0, .95 - two) * 1200 + Math.max(0, .5 - three) * 600 + (Math.max(0, .89 - two) + Math.max(0, .29 - three)) * 8000 + hole * .03 + (c.end - low) * .5 + more + (c.every ? (1 - sides(c.list, put.slice(k))) * 40 : 0) + Math.abs(put[k].x - c.A) * .1; return q;
  }
  /* The best rough arrangements are pressed. Then two bubbles of about the same weight change places, or one moves into the largest hole, as long as that makes the whole better.
     In the end a loose one looks for a second neighbour. It ends as soon as an arrangement is good, and with every further start it asks for less */
  function dense(c, left, far, wide) {
    const k = c.cats.length, n = c.list.length, ROUNDS = 30, seen = {}, at = put => put.slice(k, k + 6).map(p => Math.round(p.x / 50) + '.' + Math.round(p.y / 50)).join(), some = []; let best = null, starts = 0;
    for (const s of pack(c, wide, 6)) for (const put of [s.put, s.put.map((q, i) => i < k ? q : { ...q, x: U - q.x })]) if (some.length < 20 && !seen[at(put)]) { seen[at(put)] = true; some.push(worth(c, press(c, put, SPACE, ROUNDS))); } // the six strongest ones never twice at the same places. Each one also as in a mirror
    some.sort((a, b) => a.v - b.v);
    for (let q of some.slice(0, 6)) { if (best && (best.ok ? left <= 0 || starts > 4 || best.v < 300 + 50 * starts : left <= -60)) break; starts++; let turns = 60, again = true;
      const move = f => { if (turns-- <= 0) return; left--; const put = q.put.slice(); f(put); const z = worth(c, press(c, put, SPACE, ROUNDS)); if (z.v < q.v - 1) { q = z; again = true; } };
      const swap = (i, j) => move(put => { const a = put[k + i], b = put[k + j]; put[k + i] = { ...a, x: b.x, y: b.y }; put[k + j] = { ...b, x: a.x, y: a.y }; });
      while (again && turns > 0 && q.v > 300) { again = false; for (let i = n - 1; i > 0; i--) { if (q.hx) move(put => { put[k + i] = { ...put[k + i], x: q.hx, y: q.hy }; }); swap(i, i - 1); if (i > 1) swap(i, i - 2); if (i > 2 && far) swap(i, i - 3); } }
      turns = 12; for (let t = 0; t < 2; t++) for (let i = n - 1; i > 3; i--) { const p = q.put[k + i]; let g1 = 1e9, g2 = 1e9, a, b; for (let j = k; j < k + n; j++) if (j !== k + i) { const o = q.put[j], g = Math.hypot(o.x - p.x, o.y - p.y) - o.r - p.r; if (g < g1) { g2 = g1; b = a; g1 = g; a = o; } else if (g < g2) { g2 = g; b = o; } }
        if (g2 > 13) move(put => { const d = g2 + b.r + p.r, f = (g2 - SPACE) / d; put[k + i] = { ...p, x: p.x + (b.x - p.x) * f, y: p.y + (b.y - p.y) * f }; }); }
      if (!best || q.v < best.v) best = q; }
    const settle = (gap, rounds) => worth(c, press(c, best.put, gap, rounds)); if (best.bad >= .2) best = settle(SPACE, 200);
    for (let g = SPACE + 1; g < 11 && best.bad < .3; g++) { const z = settle(g, 80); if (z.bad > .3) break; best = z; } // room is left: all move a little further apart
    best.end = c.end; return best;
  }
  /* The size of the bubbles and the foot of the section. One project after another keeps its rank in size: the strongest its full size, the others give way together */
  const scale = (w, f) => f < 1 ? f + (1 - f) * smooth(.8, 1, w) : f - (f - 1) * smooth(.5, .9, w), area = (list, f) => list.reduce((s, p) => s + Math.max(p.least, p.r * scale(p.w, f)) ** 2, 0) * Math.PI;
  function narrow(env) {
    const z = env.W / U, k = env.cats.length, on = env.cats.find(q => q.on), near = (x, s) => Math.round(x / s) * s, roof = (env.cats[0].y + env.cats[0].r * .8) / z, foot = S => roof + S / DENSE / (U - 2 * SIDE);
    const all = window.PROJECTS || [], real = env.projects.map(p => ({ id: p.id, w: p.w, r: p.r / z, least: p.least / z, at: env.every ? near(p.at.x / z, 10) : U / 2 }));
    let end = 0, f = 1; // the foot: low enough for the subject with the most large bubbles, and on a tall phone down to the end of the first screen
    for (const s in (all[0] || {}).w) end = Math.max(end, foot(area(real.map(p => { const q = all.find(q => q.id === p.id), w = q ? q.w[s] : p.w; return { w, least: p.least, r: (env.rMin + (env.rMax - env.rMin) * w) / z }; }), LEAST)));
    end = near(Math.max(end, Math.min(env.minH / z - 14, end + 45)), 5); const spare = 6 + 24 * smooth(0, 90, end - env.minH / z); // in a low window the figure and the shape button stand in the middle of the group, and the names need a way round them
    while (f > LEAST && foot(area(real, f)) > end - spare) f -= .005;
    const make = (s, high, less = 0, longer = 0, veil = .25) => ({ every: env.every, end: end + longer, tol: near(4 / z, s / 2), A: env.every ? U / 2 : near(on.x / z, 5), cats: env.cats.map(q => ({ x: near(q.x / z, s * 2), y: near(q.y / z, s * 2), r: near(q.r / z, s) })), keeps: env.keeps.map((q, i) => ({ x: near(q.x / z, s * 4), y: near(q.y / z, high), r: near((q.r + (i ? 4 : env.W < 340 ? 0 : 1)) / z, s), seen: near((q.r - (i ? 8 : 4)) / z, s), free: i ? veil * .8 : veil })),
      list: real.map((p, i) => { const r = Math.max(p.least, p.r * scale(p.w, f - less)), box = word(p.id, r * z); for (const q in box) box[q] = near(box[q] / z, s / 2); return { id: p.id, w: p.w, at: p.at, r: Math.max(p.least, near(r, s)), box, clear: env.keeps.map((q, i) => apartFrom(r, (q.r - (i ? 8 : 4)) / z, i ? veil * .8 : veil)), under: real.flatMap((q, j) => j < i && (!j || q.w - p.w >= .145) ? j : []) }; }) });
    /* Rounded numbers find the arrangement, the exact ones settle it. If too few stand side by side then, or two are too close, it goes on with slightly smaller bubbles, a little more room
       or a little more under the figure. tight: the bubbles have given way as far as they may, then only more room helps */
    const key = 'phone' + JSON.stringify(make(.01, .01)); let S = plans.get(key), cost = 1e9;
    if (!S) { const tight = f < LEAST + .01; (tight ? [[0, 10], [0, 20], [0, 30], [0, 45], [0, 60]] : [[0, 0], [.03, 0], [.02, 10], [0, 15], [.03, 20], [0, 40], [0, 60]]).some(([less, longer], i) => { const last = !tight && i > 3, veil = tight || i > 1 ? .3 : .25, far = i % 2 === 0; less = Math.min(less, f - LEAST);
        const L = dense(make(1, 4, less, longer, veil), last ? 250 : 80, far, last ? 80 : 40), e = make(.01, .01, less, longer, veil); let q = worth(e, press(e, L.put, L.gap, 200));
        for (let t = 0; t < 4 && q.bad > 1; t++) { e.end += 3; q = worth(e, press(e, q.put, SPACE, 100)); }
        q.end = e.end; const fine = q.two > (i > 1 ? .86 : .87) && q.three > (i > 1 ? .265 : .27) && q.bad < 1, v = q.v + (q.end - end) * 5 + (fine ? 0 : 5000) + (q.bad > 1 ? 3000 : 0); if (v < cost) { cost = v; S = q; } return fine || last && S.bad <= 1; });
      if (S.bad > 1) { const e = make(.01, .01); e.keeps = []; e.end = S.end; for (let t = 0; t < 20 && S.bad > 1; t++) { e.end += 3; S = { ...press(e, S.put, SPACE, 100), end: e.end }; } } // never two in one place, even if a name then comes under the figure
      if (plans.size > 60) plans.clear(); plans.set(key, S); }
    const items = {}, cats = {}; env.cats.forEach(q => cats[q.id] = { x: q.x, y: q.y, r: q.r });
    env.projects.forEach((p, i) => { const q = S.put[k + i]; items[p.id] = { x: q.x * z, y: q.y * z, r: q.r * z }; });
    return { height: Math.max(env.minH, S.end * z + END), items, cats };
  }

  /* ---------- the exact numbers ----------
     The arrangement comes from rounded numbers. Here every bubble takes its exact size, and all move a few pixels
     until those that touched each other touch again, with the same space between them. */
  function layout(env) {
    if (env.phone) return narrow(env);
    const c = coarse(env), L = plan(c); return c.fill && env.W < 768 ? between(env, c, L) : exact(env, c, L);
  }
  function exact(env, c, L) {
    const k = c.cats.length, w = {}; let fit = L.low <= c.H - END; env.projects.forEach(p => w[p.id] = p.w);
    const e = { ...env, H: env.minH, list: env.projects }, R = largest(e) * L.f, x0 = env.gut, x1 = env.W - env.gut, z = env.W / c.W;
    const kind = r => r < 71 ? 0 : r < 143 ? 1 : 2, edge = [[0, PALE], [84, 137], [148, 999]];
    const now = L.put.map((q, i) => i < k ? { x: env.cats[i].x, y: q.y, r: q.r, fix: true } : i >= k + L.held ? { x: q.x * z, y: q.y, r: Math.min(q.r + 9, drifts(e, w[L.list[i - k].id])), held: false } : { x: q.x * z, y: q.y, r: clamp(edge[kind(q.r)][0], clamp(q.r - 9, raw(e, w[L.list[i - k].id], i === k && L.lead ? R * L.lead / L.f : R), q.r + 9), edge[kind(q.r)][1]), held: true });
    const pairs = []; for (let i = k; i < now.length; i++) for (let j = 0; j < i; j++) { const p = L.put[i], q = L.put[j]; pairs.push([i, j, now[i].held && (j < k || now[j].held) && Math.hypot(p.x - q.x, p.y - q.y) - p.r - q.r < GAP + .8]); }
    const rank = []; for (let i = k; i < now.length; i++) for (let j = k; j < i; j++) if (w[L.list[j - k].id] - w[L.list[i - k].id] >= .14 && L.put[i].y > L.put[j].y - 9) rank.push([i, j]); // the right order stays right
    const sides = L.put.map((q, i) => i < k ? 0 : q.x - q.r - c.gut < .8 ? 1 : c.W - c.gut - q.x - q.r < .8 ? 2 : 0), ends = L.put.map((q, i) => i >= k && q.y - q.r - TOP < .8), lead = L.put[k], level = L.put.map((q, i) => i > k && q.r < lead.r && q.y > lead.y - 16 && q.y < lead.y + 1.5 && q.y - q.r < lead.y - lead.r + 2);
    const keep = S => S.map((p, i) => i < k ? [] : free({ keeps: env.keeps }, p.r)), move = (S, rounds, flat) => { let bad = 0; const away = keep(S);
      for (let t = 0; t < rounds; t++) { bad = 0;
        for (const [i, j, hold] of pairs) { const p = S[i], q = S[j], dx = p.x - q.x, dy = p.y - q.y, d = Math.hypot(dx, dy) || 1, o = p.r + q.r + GAP - d; if (o > 0) bad = Math.max(bad, o); else if (!hold || t > rounds / 2) continue; // first back into touch, then only apart
          const f = o / d * (hold ? .5 : .55) * (q.fix ? 1.6 : 1); p.x += dx * f; p.y += dy * f; if (!q.fix) { q.x -= dx * f; q.y -= dy * f; } }
        for (const [i, j] of rank) { const o = S[j].y - 5 - S[i].y; if (o > 0) { S[i].y += o * .4; S[j].y -= o * .4; } }
        for (let i = k; i < S.length; i++) { const p = S[i], a = x0 + p.r, b = x1 - p.r; for (const q of away[i]) { const dx = p.x - q.x, dy = p.y - q.y, d = Math.hypot(dx, dy) || 1, o = q.a - d; if (o > 0) { p.x += dx / d * o * .6; p.y += dy / d * o * .6; } }
          p.x = sides[i] === 1 ? a : sides[i] === 2 ? b : clamp(a, p.x, b); p.y = ends[i] ? TOP + p.r : Math.max(TOP + p.r, fit ? Math.min(p.y, env.minH - END - p.r) : p.y); if (flat && level[i]) p.y = S[k].y + 1; }
        if (bad < .02 && t > 24) break; }
      return Math.max(...pairs.map(([i, j]) => S[i].r + S[j].r + GAP - Math.hypot(S[i].x - S[j].x, S[i].y - S[j].y))); };
    const small = p => p.map((p, i) => ({ ...p, r: Math.min(p.r, L.put[i].r) })), copy = () => now.map(p => ({ ...p })); let S = copy();
    /* A few pixels too long: then the bubbles press together a little, because a page without scrolling is worth more. */
    const near = c.every && !fit && L.low < env.minH + 26; let done = false;
    if (near) { fit = true; for (const f of [.97, .94]) { S = now.map((p, i) => i <= k ? { ...p } : { ...p, r: Math.max(edge[kind(p.r)][0], p.r * f) }); if (done = move(S, 240) < .5) break; } if (!done) { fit = false; S = copy(); } }
    if (!done && move(S, 160, true) > .5) { S = copy(); if (move(S, 160) > .5) { S = small(now); if (move(S, 160) > .5) S = small(now); } } // the last one always fits: the exact field is never smaller than the rounded one
    const items = {}, cats = {}; env.cats.forEach(q => cats[q.id] = { x: q.x, y: q.y, r: q.r }); let low = 0;
    L.list.forEach((p, i) => { const q = S[k + i]; items[p.id] = { x: q.x, y: q.y, r: q.r }; low = Math.max(low, q.y + q.r); });
    return { height: Math.max(env.minH, low + END), items, cats };
  }

  /* An upright window between phone and tablet, whose section is much longer than this subject needs: there the ones that drift would lie one by one.
     They look for places with two or three bubbles side by side in most of the height: many small moves, first bold ones, then only better ones. If that is not enough, the related ones grow a little.
     The numbers of the dice are the same every time, so the places are too. */
  function between(env, c, L) {
    const key = 'between' + JSON.stringify([c.key, env.W, env.minH, env.fill, env.projects.map(p => p.w)]); if (plans.has(key)) return plans.get(key);
    const list = env.projects.slice().sort((a, b) => b.w - a.w), held = list.filter(p => p.w >= FREE).length, foot = env.fill - 14, R = largest(c); let best = null, least = 9; if (held === list.length) return exact(env, c, L);
    for (const f of [1, 1.05, 1.1]) { const P = f > 1 ? arrange(c, R * f) : L; if (!P) break; if (f > 1) P.f = f; const s = exact(env, c, P); if (f > 1 && s.height > env.fill + 1) break;
      for (const seed of [7, 11]) { const v = rows(env, list, held, s, foot, seed); if (v < least) { least = v; best = { height: s.height, cats: s.cats, items: { ...s.items } }; list.forEach((p, i) => best.items[p.id] = s.now[i]); } if (least < .001) break; } if (least < .001) break; }
    if (!best) best = exact(env, c, L); if (plans.size > 60) plans.clear(); plans.set(key, best); return best;
  }
  /* One such search. count: how many bubbles lie on each line of the section. near: how much one bubble is too close to others, too high, or level with a neighbour. Gives what is still missing in the end, 0 is good and 9 is no use.
     The places are then in s.now */
  function rows(env, list, held, s, foot, seed) {
    const all = list.map(p => ({ ...s.items[p.id] })), m = all.length, walls = env.cats, y0 = Math.min(...all.map(q => q.y - q.r)) + 12, STEP = 6, n = Math.floor((foot - y0 - 12) / STEP), count = new Int8Array(n + 1), wall = all.map(q => free(env, q.r)), x0 = env.gut, x1 = env.W - env.gut; let two = 0, three = 0;
    const dice = () => (seed = seed * 16807 % 2147483647) / 2147483647, line = (q, d) => { const h = q.r * .92, a = Math.max(0, Math.ceil((q.y - h - y0) / STEP)), b = Math.min(n - 1, Math.floor((q.y + h - y0) / STEP)); for (let i = a; i <= b; i++) { const o = count[i]; count[i] += d; if (d > 0) { if (o === 1) two++; if (o === 2) three++; } else { if (o === 2) two--; if (o === 3) three--; } } };
    const roof = all.map((q, i) => Math.max(TOP + q.r, ...all.slice(0, held).map((p, j) => list[j].w - list[i].w > .09 ? p.y : 0)));
    const near = i => { const p = all[i]; let v = Math.max(0, roof[i] - p.y); for (let j = 0; j < m; j++) if (j !== i) { const q = all[j], dx = q.x - p.x, dy = q.y - p.y, g = Math.sqrt(dx * dx + dy * dy) - q.r - p.r; if (g < GAP + 7) v += GAP + 7 - g; if (j >= held && dy < 14 && dy > -14 && g < 60) v += 5; } for (const q of walls) v += Math.max(0, q.r + p.r + GAP + 7 - Math.hypot(q.x - p.x, q.y - p.y)); for (const q of wall[i]) v += Math.max(0, q.a - Math.hypot(q.x - p.x, q.y - p.y)); return v; };
    const lack = () => Math.max(0, .812 - two / n) + Math.max(0, .262 - three / n); s.now = all; for (const q of all) line(q, 1); if (!lack()) return 0; const last = all[m - 1], STEPS = 12000; line(last, -1); last.y = foot - last.r; line(last, 1); let now = lack(); // the last one keeps the foot, so that the section is filled
    for (let t = 0; t < STEPS; t++) { const cold = (1 - t / STEPS) ** 2, i = held + Math.floor(dice() * (m - held)), p = all[i], x = p.x, y = p.y, a = near(i), w = 16 + 260 * cold; line(p, -1); p.x = clamp(x0 + p.r, x + (dice() - .5) * w, x1 - p.r); p.y = i === m - 1 ? y : clamp(TOP + p.r, y + (dice() - .5) * w, foot - p.r); line(p, 1);
      const v = lack(), d = (v - now) * 100 + (near(i) - a) * .12; if (d <= 0 || dice() < Math.exp(-d / (.02 + 3 * cold))) now = v; else { line(p, -1); p.x = x; p.y = y; line(p, 1); } }
    for (let i = held; i < m; i++) { let g = 99; for (let j = 0; j < m; j++) if (j !== i) g = Math.min(g, Math.hypot(all[j].x - all[i].x, all[j].y - all[i].y) - all[j].r - all[i].r); if (g < GAP - 2 || roof[i] - all[i].y > 4 || wall[i].some(q => Math.hypot(q.x - all[i].x, q.y - all[i].y) < q.a - 2)) return 9; }
    return now;
  }

  /* The dots between the bubbles belong to the pattern of the whole page: pattern.js draws them. They grow towards the attractor point,
     and near a bubble they shrink to nothing, so that every bubble keeps a white ring. */
  const size = (n) => n.r + 3 * n.heat; // a bubble under the pointer grows a little
  let seen = null, age = 9;
  const field = (g, nodes, env, o) => PATTERN.draw(g, o);

  /* ---------- in flight ----------
     The attractor points travel in the shell (env.far). Bubbles that meet push each other aside.
     This push ends after about a second and a half, so that every bubble reaches its exact place. The subject cells always push.
     The way to the other side of a subject cell leads below it: nothing gets caught between and above the subject cells. */
  function live(nodes, env, dt, still) {
    let busy = false; const fresh = env !== seen; if (fresh) { seen = env; age = 0; }
    if (still) return false;
    const cats = env.cats.map(c => nodes[c.id]), list = Object.values(nodes).filter(n => !cats.includes(n)), way = n => Math.hypot(n.tx - n.x, n.ty - n.y);
    if (fresh && (env.phone || env.minH < 420)) { // the strongest one starts first, and the one that was at the top leaves a little later: a low first screen is never empty
      const [first, second] = env.projects.map(p => nodes[p.id]), old = list.reduce((a, n) => n.y < a.y ? n : a);
      if (way(first) > 60) { first.wait = 0; if (old !== first && old.ty > env.minH * .7) old.wait = Math.max(old.wait, env.phone ? .35 : .5); }
      if (env.phone && second && second !== old) second.wait = 0; // on a narrow screen the second one has the longest way
    }
    const cross = n => cats.find(c => (c.x - n.x) * (c.x - n.tx) < 0); // the subject cell between a bubble and its place
    for (const n of list) { if (n.wait > 0) continue;
      const slim = env.phone ? Math.max(40, n.tr * .62) : Math.max(Math.min(n.tr, 72), n.tr * .5), c = cross(n); // never so small that its picture or its name goes away
      n.vr -= (n.tr - slim) * smooth(50, 260, way(n)) * 62 * dt; // a bubble with a long way to go makes itself small to slip through, and grows again when it arrives
      if (c) n.vy += Math.max(0, c.y + c.r + Math.min(n.r, slim) + 6 - n.ty) * 62 * dt; }
    age += dt; const hold = 1 - Math.exp(-dt * 45), push = (1 - smooth(.9, 1.5, age)) * hold;
    const inside = n => { n.x = Math.min(env.W - n.r - 6, Math.max(n.r + 6, n.x)); n.y = Math.min(env.canvasH - n.r - 6, Math.max(n.r + 6, n.y)); };
    for (let turn = 0; turn < 3; turn++) { // three times: otherwise a push moves one bubble into the next
      for (let i = 0; i < list.length; i++) for (let j = 0; j < i; j++) {
        const a = list[i], b = list[j], dx = b.x - a.x, dy = b.y - a.y, want = a.r + b.r + 4, d2 = dx * dx + dy * dy; if (d2 >= want * want) continue;
        const d = Math.sqrt(d2) || 1, deep = a.r + b.r - 1 - d; // two that cover each other both give way, the larger one more, until there is room again. On a wide screen a related one keeps its picture
        if (deep > 0 && !turn) { busy = true; for (const n of [a, b]) if (n.r > (env.phone ? 24 : n.tr > PALE ? 74 : 42)) n.vr = Math.max(n.vr - deep * 4 * n.r / (a.r + b.r) * 62 * dt, Math.min(n.vr, (20 - n.r) * 12)); }
        if (push <= 0) continue;
        const vx = b.tx - b.x - a.tx + a.x, vy = b.ty - b.y - a.ty + a.y, turnTo = dx * vx + dy * vy > 0 ? 0 : dx * vy - dy * vx > -.1 * d * Math.hypot(vx, vy) ? .4 : -.4;
        const o = (want - d) * push / d, ka = b.r * b.r / (a.r * a.r + b.r * b.r || 1), kb = 1 - ka, mx = (dx - dy * turnTo) * o, my = (dy + dx * turnTo) * o; // apart, and while they still have to pass, sideways: they roll around each other on the shorter side
        a.x -= mx * ka; a.y -= my * ka; b.x += mx * kb; b.y += my * kb; busy = true; inside(a); inside(b);
      }
      for (const n of list) for (const c of cats) { const dx = n.x - c.x, dy = n.y - c.y, want = c.r + n.r + 4, d2 = dx * dx + dy * dy; if (d2 >= want * want) continue;
        if (cross(n) === c) n.y += (Math.sqrt(want * want - dx * dx) - dy) * hold; // on its way to the other side it goes round below
        else { const d = Math.sqrt(d2) || 1, o = (want - d) * hold / d; n.x += dx * o; n.y += dy * o; }
        busy = true; inside(n); }
    }
    return busy;
  }

  (window.ENGINES = window.ENGINES || {}).bubbles = { name: 'Bubbles', layout, field, live,
    outline(id, nodes) { const n = nodes[id]; return { cx: n.x, cy: n.y, r: size(n) }; } };
})();
