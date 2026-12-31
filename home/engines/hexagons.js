/* The live file: changes are made here by hand since 30 December 2026. Do not build it again with source/work/live.sh, that would bring an older version back */
/* Hexagons and triangles on one exact triangular lattice.
   The lattice: rows of height h, points (X, j) with X in half units and X + j even. The visible triangles have twice that size.
   The cells sit on the same lattice with every unit halved, so four of their units are one side of a visible triangle.
   A flat-top hexagon with side n has all its corners on lattice points: it is the ball of radius n of the lattice distance.
   So two cells never overlap when distance >= n1 + n2, and they share a border when it is equal. All in whole numbers. */
{
  const S3 = Math.sqrt(3) / 2;
  const INSET = 2.5;          // px between a cell and its lattice line: neighbours keep a thin white line
  const CAT = 4;              // side of a category cell
  const FALL = 1.7;           // how fast the triangles get smaller with the distance to the chosen category
  const names = id => { const p = (window.PROJECTS || []).find(q => q.id === id); return { name: p ? p.name : '', line: p ? p.line : '' }; };
  const random = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  /* The lattice for one width, and the fixed places of the categories. K = fine units across.
     The search uses rounded sizes (the widest screen with this K, heights in steps of 16 px), so that one pixel more or less changes nothing. */
  function lattice(env) {
    const W = env.W, phone = env.phone, k = phone ? Math.max(10, Math.floor(W / 29.6)) : Math.round(W / 35.15), K = 2 * k, u = W / K, h = u * S3;
    const edge = phone ? (k > 10 ? 1 : 0) : 2;                            // free units left and right of the cells
    let dx = phone ? Math.min(Math.floor(k * .66), k - CAT - edge) : Math.max(2 * Math.round(k * .3), Math.min(k - CAT - 3, Math.round(Math.min(200, Math.max(150, W * .138)) / h) + 12)); // between two categories: wide screens leave room for the largest cell
    if (dx > 2 * CAT) dx -= dx & 1;
    const step = 2 * Math.max(Math.ceil(2 * CAT - dx), dx & 1), row = 2 + CAT; // on a narrow phone the middle category sits lower
    const cats = env.cats.map((c, i) => ({ id: c.id, n: CAT, X: K + (i - 1) * 2 * dx, j: row + (i === 1 ? step : 0) }));
    const w0 = k * 35.15, off = 18, d = 16, u0 = w0 / K, h0 = u0 * S3, more = env.minH < 450 ? Math.max(0, Math.round((W * .95 - env.minH) / d) * d) : 0, m0 = Math.floor(env.minH / d) * d + more; // the size that stands for all sizes near it, and how far they can be from it. Not for phones: see layout()
    return { W, H: env.minH, inset: !phone ? INSET : k > 10 ? 2 : 1.3, more, F: 1, wider: 1 + off / w0, k, K, u, h, edge, cats, parity: (k + dx + row / 2) & 1, phone, every: env.every, on: cats.findIndex(c => c.id === env.active), w0, u0, h0, m0, slack: [m0 * off / w0, d + m0 * off / w0], first: Math.floor((m0 - 12) / (h0 * (1 + off / w0))) }; // first = last row that fits the first screen
  }

  /* The same lattice with every unit halved. The cells sit on this one, so that their sizes can differ in steps of about 7.5 px.
     The coarse one is for the visible triangles and for the first, rough search. F = units of a lattice for one coarse unit. */
  function halved(L) {
    const o = { ...L, F: 2, k: 2 * L.k, K: 2 * L.K, u: L.u / 2, h: L.h / 2, edge: 2 * L.edge, u0: L.u0 / 2, h0: L.h0 / 2, cats: L.cats.map(c => ({ id: c.id, n: 2 * c.n, X: 2 * c.X, j: 2 * c.j })) };
    o.first = Math.floor((L.m0 - 12) / (o.h0 * L.wider)); o.ground = Math.min(...o.cats.map(c => c.j + c.n)); return o;
  }

  /* From the weights to the sides of the hexagons, in units of the fine lattice. Every project gets the side nearest to its wished radius,
     but two different weights should also look different: equal sides cost more, the farther the weights are apart. All chains of sides are
     compared, the strongest project first. */
  /* Rough weights for everything that decides the picture as a whole: only every third project counts, in steps of .1, and the others lie evenly
     between. So a small change of one weight mostly changes only the sizes. (When that is too far from the real weights: steps of .1 for all.) */
  function roughly(P) {
    const last = P.length - 1, step = w => Math.min(1, Math.max(0, Math.floor((w + .035) * 10) / 10 + .015)), out = P.map((p, i) => { const a = i - i % 3, b = Math.min(last, a + 3); return a === b ? step(p.w) : step(P[a].w) + (step(P[b].w) - step(P[a].w)) * (i - a) / (b - a); });
    return P.map((p, i) => ({ ...p, w: P.every((q, k) => Math.abs(q.w - out[k]) < .14) ? out[i] : step(p.w) }));
  }
  function sides(L, P) {
    const { every, first, K, w0 } = L, h = L.h0, low = Math.ceil((L.more ? (every ? 128 : 146) : Math.min(150, Math.sqrt(w0 * L.m0) * (every ? .135 : .15))) / h); let max = Math.max(low, Math.min(Math.round(w0 * (L.m0 > w0 ? .225 : every ? .125 : .14) / h), Math.floor(first * .29))), like = roughly(P);
    while (max > low && chain(L, like, max).reduce((s, n) => s + 3 * n * n, 0) > (every ? .53 + .06 * Math.min(1, Math.max(0, Math.sqrt(w0 * L.m0) - 950) / 350) : .58) * K * first) max--;
    const S = climb(L, P, chain(L, P, max)); S.max = max; S.like = like; return S;
  }
  const FAR = .149; // from this difference of the weights on, the stronger project must be larger and must not lie lower
  /* no project smaller than a weaker one, a clear step between clearly different weights, and no side that does not fit its text */
  function climb(L, P, S) {
    for (let i = P.length - 1; i >= 0; i--) { for (let k = i + 1; k < P.length; k++) S[i] = Math.max(S[i], S[k] + (P[i].w - P[k].w >= FAR ? 1 : 0)); for (let k = 0; k < 4 && misfit(P[i].id, S[i] * L.h0 - INSET, L.every) && S[i] * L.h0 > 60; k++) S[i]++; } return S;
  }
  /* sizes in which a picture or a name does not fit its cell */
  function misfit(id, v, every) { const { name, line } = names(id), wide = Math.max(...name.split(' ').map(x => x.length)) > 10, long = name.length > 13; return v < (every ? 71 : wide ? 49 : 42) || v > 63 && v < 71 || long && v >= 63 && v < 86 || line.length > 48 && v > 137.4 && v < 147.6; }
  const twin = (dw, n) => dw <= 0 ? 0 : .5 * Math.min(2, dw / .04) + Math.max(0, dw - .08) * 25; // price of the same side for two projects whose weights are dw apart
  /* the wished radius for a weight, when the largest side is max */
  function wished(L, w, max) { const { every } = L, lo = every ? 62 : 40 + Math.min(24, Math.max(0, L.w0 - 1440) * .05); return lo + (max * L.h0 - INSET - lo) * Math.pow(w, every ? 1.4 : .8 + .5 * w); }
  function chain(L, P, max) {
    const { h0: h, every, F } = L, all = []; for (let n = 3 * F; n <= max; n++) all.push(n);
    let cost = all.map(() => 0), from = []; const tight = P.map(p => names(p.id).name.split(' ').some(x => x.length > 10));
    P.forEach((p, i) => {
      const r = wished(L, p.w, max), dw = i ? P[i - 1].w - p.w : 0, next = [], back = [];
      all.forEach((n, a) => { const v = n * h - INSET, d = (v - r) / h / F; // sizes in which picture or text would not fit cost much
        const bad = misfit(p.id, v, L.every) ? 50 : 0; let b = 1e9, k = 0;
        for (let z = i ? a : 0; z < (i ? all.length : 1); z++) { const c = cost[z] + (i && z === a ? twin(dw) : 0); if (c < b) { b = c; k = z; } }
        next.push((tight[i] && !every ? Math.min(d * d, 1) : d * d) + bad + b); back.push(k); });
      cost = next; from.push(back); });
    const out = []; let a = cost.indexOf(Math.min(...cost)); for (let i = P.length - 1; i >= 0; i--) { out[i] = all[a]; a = from[i][a]; } return out;
  }
  /* Projects with the same side: the weaker one is drawn a few px smaller inside it, so its white line is a little wider. */
  function trims(L, P, put) {
    const most = L.h * .45, out = []; let next = most;
    for (let i = P.length - 1; i >= 0; i--) { const n = put[i].n, r = n * L.h - INSET, top = P[put.findIndex(c => c.n === n)].w; if (i < P.length - 1 && put[i + 1].n !== n) next = most;
      let d = Math.min(next, (top - P[i].w) * 50); for (let k = 0; k < 6 && misfit(P[i].id, r - d, L.every); k++) d = k < 5 ? d - most / 5 : 0; next = out[i] = Math.max(0, d); } return out;
  }

  /* The same on a phone. A name needs its room (least), and a weak project with a long name is drawn smaller when a stronger one is smaller than its cell */
  function trimmed(L, P, put) {
    const r = put.map(c => c.n * L.h - L.inset), out = r.map((v, i) => Math.max(P[i].least, v - Math.min(L.h * .25, (P[put.findIndex(c => c.n === put[i].n)].w - P[i].w) * 15)));
    for (let i = P.length - 1; i >= 0; i--) for (let k = i + 1; k < P.length; k++) if (P[i].w - P[k].w >= FAR && out[k] - out[i] > 2.9) { out[i] = Math.min(r[i], out[k] - 2.9); out[k] = Math.max(P[k].least, r[k] - L.h * .6, Math.min(out[k], out[i] + 2.9)); } return r.map((v, i) => v - out[i]);
  }

  /* the box of a name inside its cell, in px from the middle of the cell: half width, upper edge, lower edge */
  function label(id, r) {
    const { name, line } = names(id), cap = r * (r < 138 ? .44 : .22), long = Math.max(...name.split(' ').map(x => x.length));
    if (r < 66) { const f = Math.min(14, Math.max(12, r * 3.3 / long)), b = f * (name.includes(' ') ? 1.15 : .6); return [long * f * .29, -b, b]; }
    const f = Math.min(38, Math.max(14, r * .17)), w = name.length * f * .28; if (r < 138) return [w, cap + 7, cap + 9 + f * 1.1];
    const g = Math.min(18, Math.max(15, r * .078)), l = line.length * g * .47, two = l > r * 1.4; return [Math.max(w, l * (two ? .29 : .5)), cap + 12, cap + 18 + f * 1.1 + g * (two ? 2.44 : 1.22)];
  }

  /* names under the figure or under the shape buttons: how deep, in px. The search leaves room for all page sizes near the rounded one, the exact end does not */
  function veiled(L, P, spots) {
    let px = L.u0 / 2, py = L.h0, [over, under] = L.slack; const size = n => n * L.h0 - INSET, boxes = P.map(() => []);
    const price = (i, n, x, j) => { const a = x * px, b = j * py; if (b + n * py < spots.top - over) return 0; let c = 0; const t = boxes[i][n] || (boxes[i][n] = label(P[i].id, size(n))), r = size(n) * .55 + 3;
      const out = (v0, v1, s) => v0 > s.y + under ? v0 - s.y - under : v1 < s.y - over ? s.y - over - v1 : 0;
      for (const s of spots) { const e = Math.max(0, Math.abs(a - s.x) - t[0]), d = out(b + t[1] - 2, b + t[2] + 2, s), v = out(b, b, s); c = Math.max(c, s.r - 5 - Math.sqrt(e * e + d * d), r + s.r - Math.sqrt((a - s.x) * (a - s.x) + v * v)); } return c; };
    return { size, price, exact(e) { px = e.px; py = e.py; spots = e.spots; over = under = 0; } };
  }

  /* ---------- upright windows: a cluster built from the top ----------
     On a phone and on an upright tablet two or three cells stand side by side, all on the fine lattice. First a quick search: the projects come in
     their order, the strongest first, and each one goes up as far as the cells above it allow. What counts is the empty ground it leaves above
     itself, so the cells close up like a honeycomb. Many half finished pictures are carried along, only the best ones go on. Then the best picture
     is improved in many small steps against the real goal: rows with two and three cells, one height for all subjects, the wished sizes, the order.
     Everything is counted in units of the lattice and searched for one size that stands for all windows with this lattice: a few px more or less
     change little. Only when a name would lie under the figure or a button at the exact size, some cells near it take other places. */
  const EM = { SolidKnowledge: [7.25], 'PhD research': [1.82, 3.92], HAD: [1.96], Risia: [2.18], GaoDe: [2.95], StandardScout: [6.7], ROBOTISM: [4.82], 'Responsive facade': [5.07, 3.1], 'Cutting guide': [3.25, 2.49], OROSI: [2.79], ARTH: [2.47], INTEGRITY: [4.75], BESOLOGY: [4.7] }; // width of the words of a name for a type size of 1, as in work.js
  /* the box of a name in its cell on a phone, in px from the middle of the cell: half width, upper edge, lower edge. The same rule as in work.js */
  function caption(name, r) {
    const f = Math.min(24, Math.max(12, r * .175)), w = EM[name] || [name.length * .6], all = w.reduce((a, b) => a + b + .24, -.24), box = (c, two) => [(two ? Math.max(...w) : all) * f / 2, c * r + 5, c * r + 5 + f * (two ? 2.2 : 1.1)], room = y => y < r ? 2 * Math.sqrt(r * r - y * y) - 7 : 0;
    for (const c of [.44, .38, .32, .26, .2, .14]) { const y = c * r + 5; if (all * f <= room(y + f * .92)) return box(c, false); if (w[1] && c < .34 && w[0] * f <= room(y + f * .92) && w[1] * f <= room(y + f * 2.02)) return box(c, true); }
    return box(.14, !!w[1]);
  }
  /* A cell can be drawn a little smaller than its place, and then its name may stand in other lines: the box that holds both */
  function captions(name, r, less) { const a = caption(name, r), b = caption(name, r - less); return [Math.max(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2])]; }
  const ROUND = 1.05; // a hexagon with the inner radius r covers as much ground as a circle with the radius 1.05 r. The wished radii are those of circles
  /* area: part of the page above the common end that the cells cover. off: how far a size may be from the wished one.
     The quick search: width = pictures carried along, runs = [even ground, rows with one cell, rows with three, order] for one search each; the next
     one only starts when the last one was not good enough. resize, lean, name = other sizes, away from the subject, a covered name.
     The small steps: J2 and J3 = too few rows with two and with three, JB = below the least that is allowed, JH and JL = ends too low or too high,
     JW = empty ground, JS = other sizes, JO = a weaker project higher up, JC = shared borders, JM = moved away for a name. */
  const DENSE = {
    area: .59, off: .12,
    width: 20, resize: .34, lean: .00044, name: 40, runs: [[.26, 4, 1.1, .2], [.94, .5, .65, .23], [.33, .44, 1.6, .06], [.44, .59, 2.7, .25], [1, .5, 1.7, .1], [2.7, 2.4, 1.5, .39]],
    steps: 2000, J2: 4.9, J3: 4.7, JB: 16, JH: .3, JL: .21, JW: .72, JS: 32, JO: 7.4, JC: .18, JM: .6,
    JA: .5, JF: .3, two: .87, three: .28, tight: 24, veil: .6, tries: 5, settle: 2000 // JA: a cell that touches no other; JF: a picture behind the assistant; two, three: the parts of the height that need two and three cells side by side; tight: free rows allowed at the foot; veil, tries, settle: see unveil
  };
  /* a subject that is brought to the common height of the three. It starts from its first picture: the cells farthest below their wished size grow until they cover
     a part of the missing area, then all find their places again (`heat`). grown = [part, how much longer to search], one attempt each until one is good. The foot must be reached (JL, tight), and the rows must stay closed (JB) */
  const FULL = { ...DENSE, steps: 3000, JS: 12, J2: 5, JB: 200, JL: 4, two: .865, three: .27, tight: 6, grown: [[1, 1], [1, 1], [.7, 1], [.4, 1], [0, 1], [1, 3], [.7, 3], [.4, 3]], heat: .05, runs: [] }, FULLN = { ...FULL, JB: 40, JL: 6, two: .855, three: .265, grown: [[1, 1], [.7, 1], [.4, 1], [0, 1], [1, 3], [.7, 3], [.4, 3]] }; // FULLN: narrowest phones
  const TABLET = { ...DENSE, steps: 4000, JL: 1.2, JH: 3 }; // the page has a fixed height there: the cells must reach its foot and not go beyond it
  const NARROW = { ...DENSE, steps: 1400, runs: [[.44, .59, 2.7, .25], [.09, .36, 3.4, 3.8]] }; // on the narrowest phones a name needs almost its whole cell: two searches that fit this case
  /* the wished sides on a phone, not rounded, and the smallest and largest side allowed. The three subjects cover about the same area, so they end at about the same height */
  function dense(L, projects, rows) {
    const { h, inset } = L, side = r => (r + inset) / h, sum = projects.reduce((s, p) => s + side(p.r) ** 2, 0), f = Math.min(1.08, Math.max(.84, Math.sqrt(rows * L.K / 3.95 / sum)));
    const out = projects.map(p => { const least = Math.ceil((p.least + 1.2) / h), lo = Math.max(least, Math.floor(side(p.r * (1 - DENSE.off) / ROUND) + .3)); return { s: side(p.r * f), lo, hi: Math.max(lo, Math.floor(side(p.r * (1 + DENSE.off) / ROUND) + .3)), w: p.w, room: Math.max(p.least, least * h - inset - .6 * h), least }; });
    out.forEach((a, i) => { for (const b of out.slice(i + 1)) if (a.w - b.w >= FAR && a.lo * h - inset < b.room - 2.9) a.lo = Math.max(a.lo, b.least); a.hi = Math.max(a.hi, a.lo); }); return out; // a long name can force a weak project to be large: then no stronger one may be clearly smaller
  }
  /* want: {s, lo, hi} for every project. goal: the row where the picture should end, most: the last row allowed. text: box of a name. view: {px, py, spots}, the size that stands for all */
  function cluster(L, P, want, { C, goal, most, text, view, from }) {
    const { K, cats, every, F, ground } = L, N = P.length, on = cats[L.on], last = 2 * K, high = 8 * K, half = (n, d) => d <= n ? n : 2 * n - d, reach = n => Math.round(n * .9), clear = (R, d) => d < R ? R : 2 * R - d; // clear: rows between two middles, when they are d half units apart
    const cells = cats.map(c => ({ x: c.X, j: c.j, n: c.n })); let boxes = P.map(() => []); const box = (i, n) => boxes[i][n] || (boxes[i][n] = text(i, n * view.py - L.inset));
    const under = (x, y, [tw, t0, t1]) => { let c = 0; if (y + t1 > view.spots.top) for (const k of view.spots) { const a = Math.max(0, Math.abs(x - k.x) - tw), b = Math.max(0, y + t0 - k.y, k.y - y - t1); c = Math.max(c, k.r - 5 - Math.sqrt(a * a + b * b)); } return c; }; // how deep a name lies under the figure or a button, in px

    /* the quick search. A picture so far: floor and who = how far down each column of the page is taken and by which cell, beside = how many projects every row has */
    const floor0 = new Int16Array(K).fill(ground), who0 = new Int8Array(K).fill(-1), start = { v: 0, floor: floor0, who: who0, beside: new Uint8Array(high), all: cells, low: ground };
    cells.forEach((c, i) => { for (let t = 0; t < K; t++) { const d = Math.abs(2 * t + 1 - c.x); if (d < 2 * c.n && c.j + half(c.n, d) >= floor0[t]) { floor0[t] = c.j + half(c.n, d); who0[t] = i; } } }); start.sum = floor0.reduce((a, b) => a + b, 0);
    const line = new Int32Array(last + 1), cost = new Float64Array(last + 1), above = new Int32Array(K + 1), none = new Int32Array(high + 1), one = new Int32Array(high + 1), two = new Int32Array(high + 1);
    function grow([even, single, triple, order]) {
      let list = [start];
      for (let i = 0; i < N; i++) {
        let next = [], cap = Infinity; const wi = P[i].w, pull = every ? P[i].at * last : on.X, { s: wish, lo, hi } = want[i], first = P.findIndex(p => p.w - wi < FAR); // the projects before first are clearly stronger
        for (const s of list) {
          for (let t = 0; t < K; t++) above[t + 1] = above[t] + s.floor[t]; for (let j = 0, z = Math.min(high, s.low + 4 * hi + 2); j < z; j++) { const b = s.beside[j]; none[j + 1] = none[j] + (b === 0); one[j + 1] = one[j] + (b === 1); two[j + 1] = two[j] + (b === 2); }
          let from = i ? s.all[3].j : ground, top = 99; for (let q = 0; q < i; q++) { const c = s.all[q + 3]; if (q < first) from = Math.max(from, c.j); top = Math.min(top, c.n - (q < first ? 1 : 0)); }
          let seen = 0; for (let t = 0; t < K; t++) if (s.who[t] >= 0) seen |= 1 << s.who[t]; const open = s.all.filter((_, q) => seen >> q & 1); // only these can touch the new cell
          for (let n = lo, end = want[i].not ? hi : Math.min(hi, Math.max(lo, top)); n <= end; n++) {
            const x0 = 2 * n + 1, x1 = last - x0, own = 3 * n * n, base = s.v + C.resize * (.6 + wi) * (n - wish) * (n - wish) + (n > top ? 25 : 0), e = reach(n), name = box(i, n); line.fill(Math.max(from, ground + n - 8 * F), x0, x1 + 1);
            for (const c of open) { const R = n + c.n, a = Math.max(x0, c.x - 2 * R + 1), b = Math.min(x1, c.x + 2 * R - 1); for (let x = a; x <= b; x++) { const j = c.j + clear(R, x < c.x ? c.x - x : x - c.x); if (j > line[x]) line[x] = j; } }
            for (let x = x0; x <= x1; x++) {
              const j = line[x] += (x + line[x]) & 1, t = (x - 2 * n + 1) >> 1, lost = 2 * n * j - above[t + 2 * n] + above[t] - own / 2, deep = Math.max(s.low, j + n), a = j - e, b = j + e, h = under(x * view.px, j * view.py, name);
              cost[x] = base + lost / K + C.lean * Math.abs(x - pull) + order * wi * (j - ground) + single * (none[b] - none[a] - one[b] + one[a]) - triple * (two[b] - two[a]) + (i < N - 1 ? even * (deep - (s.sum + lost + own) / K) : 0) + (h > 0 ? C.name + h : 0);
            }
            for (let x = x0; x <= x1; x++) if (cost[x] < cap && (x === x0 || cost[x] <= cost[x - 1]) && (x === x1 || cost[x] < cost[x + 1])) next.push({ v: cost[x], x, j: line[x], n, up: s });
            if (next.length > 8 * C.width) { cap = Float64Array.from(next, c => c.v).sort()[4 * C.width]; next = next.filter(c => c.v < cap); } // the others are too far behind
          }
        }
        next.sort((a, b) => a.v - b.v); list = []; const known = new Set();
        for (const { v, x, j, n, up: s } of next) { // the ground below the new cell, and only one of all pictures with the same ground
          if (s.all.some(c => Math.abs(x - c.x) < 2 * (n + c.n) && Math.abs(j - c.j) < clear(n + c.n, Math.abs(x - c.x)))) continue;
          const floor = s.floor.slice(), who = s.who.slice(); let sum = 0, key = 0; for (let t = (x - 2 * n + 1) >> 1, d = 2 * t + 1 - x; d < 2 * n; t++, d += 2) { floor[t] = j + half(n, Math.abs(d)); who[t] = i + 3; }
          for (let t = 0; t < K; t++) { sum += floor[t]; key = (key * 31 + floor[t]) | 0; } if (known.has(key)) continue; known.add(key);
          const beside = s.beside.slice(), low = Math.max(s.low, j + n); for (let q = j - reach(n); q < j + reach(n); q++) beside[q]++;
          list.push({ v: v - (i < N - 1 ? even * (low - sum / K) : 0), floor, who, beside, all: [...s.all, { x, j, n }], low, sum }); if (list.length === C.width) break;
        }
      }
      return list;
    }

    /* the small steps. X and S = place across and side, O = the order in which the cells go up again as far as they can, J = their rows */
    const X = new Int32Array(N), S = new Int32Array(N), O = new Int32Array(N), J = new Int32Array(N), edge = new Int8Array(high + 1), full = 3 / K; let good = false, hidden = 0, behind = 0, home = null, min = Infinity, kept = null;
    const save = v => { min = v; kept = { good, X: X.slice(), S: S.slice(), O: O.slice(), J: J.slice() }; }, load = s => { X.set(s.X); S.set(s.S); O.set(s.O); };
    const drop = () => { for (let k = 0; k < N; k++) { const i = O[k], n = S[i], x = X[i], wi = P[i].w; let j = k ? Math.max(J[O[0]], ground + n - 8 * F) : ground;
      for (const c of cells) { const R = n + c.n, d = Math.abs(x - c.x); if (d < 2 * R) j = Math.max(j, c.j + clear(R, d)); }
      for (let m = 0; m < k; m++) { const q = O[m], R = n + S[q], d = Math.abs(x - X[q]); if (d < 2 * R) j = Math.max(j, J[q] + clear(R, d)); if (J[q] > j && P[q].w - wi >= FAR) j = J[q]; } J[i] = j + ((x + j) & 1); } };
    function price() {
      drop(); hidden = 0; let low = 0, top = 1e4, v = 0, sum = 0, bad = 0, single = 0, triple = 0, m = 0; edge.fill(0);
      for (let k = 0; k < N; k++) { /* len: the rows in which this cell counts as standing beside others, 92 % of the drawn cell, which is about .4 of a row smaller than its place */
        const i = O[k], n = S[i], x = X[i], j = J[i], len = Math.round(2 * (n * .92 - .4)), e = len >> 1, h = under(x * view.px, j * view.py, box(i, n)); let near = 0, apart = 99;
        low = Math.max(low, j + n); top = Math.min(top, j - n); edge[j - e]++; edge[j - e + len]--; sum += n * n; if (h > 0) bad += 2 + h * .1; v += C.JS * (n / want[i].s - 1) ** 2 / N; if (home && (home.X[i] !== x || home.J[i] !== j)) v += C.JM / N;
        for (let m = 0; m < k; m++) { const q = O[m], b = (P[q].w - P[i].w) * (J[q] - j), R = n + S[q], d = Math.abs(x - X[q]), g = Math.abs(j - J[q]), z = Math.max(g, (d + g) / 2) - R; if (z < apart) apart = z; if (b > 0) v += C.JO * b / K; if (d <= 2 * R && g <= R && (g === R || d + g === 2 * R)) near += shared(d, g, n, S[q]) / n; } v -= C.JC * Math.min(2, near) / N; if (k > 1 && apart > 1) v += C.JA * (apart - 1); if (view.man) { const a = x * view.px - view.man.x, b = j * view.py - view.man.y, z = (view.man.r + n * view.py * .8 - Math.sqrt(a * a + b * b)) / n / view.py; if (z > .4) v += C.JF * (z - .4); if (z > hidden) { hidden = z; behind = i; } } }
      for (let j = top; j < low - 2; j++) { m += edge[j]; if (j < top + 2) continue; if (m < 2) single++; else if (m > 2) triple++; } const c = low - top - 4, two = 1 - single / c, three = triple / c;
      if (low > most) bad += 1 + (low - most) * .1; good = !bad && two > C.two && three > C.three - .005 && (most > 9e3 || low > goal - C.tight);
      return v + bad + C.J2 * Math.max(0, .9 - two) + C.J3 * Math.max(0, .36 - three) + C.JB * (Math.max(0, C.two - two) + 1.5 * Math.max(0, C.three - three)) + C.JH * Math.max(0, low - goal) / K + C.JL * Math.max(0, goal - low) / K + C.JW * (low - ground - sum * full) / K;
    }
    const inside = i => X[i] > 2 * S[i] && X[i] < last - 2 * S[i], fits = (i, b) => { if (b < want[i].lo || b > want[i].hi || want[i].not && want[i].not(b)) return false; for (let q = 0; q < N; q++) if (q < i ? S[q] < b + (P[q].w - P[i].w >= FAR ? 1 : 0) : q > i && S[q] > b - (P[i].w - P[q].w >= FAR ? 1 : 0)) return false; return true; };
    function improve(rnd, heat, steps = C.steps) { // a cell moves sideways or takes the next size, or two neighbours in the order change their turn
      let now = price(); if (now < min) save(now);
      for (let t = 0; t < steps; t++) {
        const m = rnd(), i = (rnd() * N) | 0, temp = heat * (1 - t / steps) + 1e-4, x = X[i], n = S[i]; let k = -1, a = 0, b = 0, swap = false, v = 1e9;
        if (m < .62) X[i] += (rnd() < .5 ? -1 : 1) * (1 + ((rnd() * rnd() * 14) | 0));
        else if (m < .85) { const b = n + (rnd() < .5 ? 1 : -1); if (!fits(i, b)) continue; S[i] = b; X[i] += ((rnd() * 5) | 0) - 2; }
        else { k = 1 + ((rnd() * (N - 2)) | 0); a = O[k]; b = O[k + 1]; if (P[a].w - P[b].w >= FAR) continue; O[k] = b; O[k + 1] = a; swap = rnd() < .5; if (swap) [X[a], X[b]] = [X[b], X[a]]; }
        if (k < 0 ? inside(i) : inside(a) && inside(b)) v = price();
        if (v <= now || rnd() < Math.exp((now - v) / temp)) { now = v; if (v < min - 1e-9) save(v); } else if (k < 0) { X[i] = x; S[i] = n; } else { O[k] = a; O[k + 1] = b; if (swap) [X[a], X[b]] = [X[b], X[a]]; }
      }
    }
    /* The assistant covers most of a picture (more than `veil` of its cell): every other place that the order allows is tried for this cell. From the best
       `tries` places the others close up again (`settle` steps), and only a better picture stays. A place that opens a row or two may still be tried */
    function unveil() {
      load(kept); price(); if (hidden < C.veil) return; const i = behind, was = kept, v0 = min, rest = [...O].filter(q => q !== i), list = []; let lo = 0, hi = N - 1, best = was, v = v0; home = null;
      rest.forEach((q, k) => { if (P[q].w - P[i].w >= FAR) lo = k + 1; else if (P[i].w - P[q].w >= FAR) hi = Math.min(hi, k); });
      for (let k = lo; k <= hi; k++) { O.set([...rest.slice(0, k), i, ...rest.slice(k)]); for (X[i] = 2 * S[i] + 1; X[i] < last - 2 * S[i]; X[i]++) { const c = price(); if (c < v0 + 6 && (hidden < C.veil || behind !== i)) list.push([(c > v0 + 1.7 ? c - 2 : c), k, X[i], J[i]]); // a broken rule costs about 2: the others can still repair it
        } X[i] = was.X[i]; }
      list.sort((a, b) => a[0] - b[0]); const taken = [];
      for (const [, k, x, j] of list) { if (taken.length === C.tries) break; if (taken.some(t => Math.abs(t[0] - x) < 8 && Math.abs(t[1] - j) < 4)) continue; taken.push([x, j]);
        load(was); O.set([...rest.slice(0, k), i, ...rest.slice(k)]); X[i] = x; min = Infinity; improve(random(3), .03, C.settle); if ((kept.good || !best.good) && min < v) { v = min; best = kept; } }
      kept = best; min = v;
    }
    const rnd = random(7);
    if (from) for (const [grown, more] of C.grown) { if (kept && kept.good) break; load(from); let room = grown * (goal - Math.max(...from.J.map((j, i) => j + from.S[i]))) * K / 3.95; while (room > 0) { let b = -1, v = 0; for (let i = 0; i < N; i++) { const d = want[i].s / S[i] - 1; if (d > v && fits(i, S[i] + 1)) { v = d; b = i; } } if (b < 0) break; room -= 2 * S[b] + 1; S[b]++; X[b] = Math.min(last - 2 * S[b] - 1, Math.max(2 * S[b] + 1, X[b])); } improve(rnd, C.heat, C.steps * more); }
    if (!kept || !kept.good) for (const o of C.runs) { let best = null, v0 = Infinity; for (const s of grow(o)) { s.all.slice(3).forEach((c, i) => { X[i] = c.x; S[i] = c.n; O[i] = i; }); const v = price(); if (v < v0) { v0 = v; best = s; } }
      best.all.slice(3).forEach((c, i) => { X[i] = c.x; S[i] = c.n; O[i] = i; }); improve(rnd, .03); if (kept.good) break; }
    const found = kept, asked = new Map();
    const answer = exact => { const key = [exact.px, ...exact.spots.map(s => [s.x, s.y, s.r])].join(), old = asked.get(key); if (old) return old; // at the exact size of the page
      view = exact; boxes = P.map(() => []); home = found; load(found); save(price()); if (!good) improve(random(11), .01); if (!kept.good) { home = null; for (const heat of [.03, .06, .1]) if (!kept.good) { load(kept); improve(random(5), heat); } } unveil();
      const put = P.map((p, i) => ({ id: p.id, X: kept.X[i], j: kept.J[i], n: kept.S[i] })); if (asked.size > 20) asked.clear(); asked.set(key, put); return put; }; answer.found = found; return answer;
  }

  /* ---------- where every cell sits ----------
     One price for the whole picture, counted in coarse units. Its parts, for a cell of weight w:
       near + near2 * w * w   distance to the place that pulls it (lead: extra for the strongest project), up: rows from the top
       aside                  All: extra for the sideways distance, most for a project that clearly belongs to one subject
       step, grow, row        a weaker project above a stronger one: from a difference of about .12 on, and more with every step of difference
       dist                   a weaker project nearer to the category than a stronger one
       touch                  gain for every unit of border that two cells share
       fill                   every part of the width carries its share of the cells
       over0, over, over2     below the first screen (many: how much of it stays when the cells cannot all fit there)
       hole, part             an empty place on the first screen, and a group of cells apart from the others
       alone, resize          a cell that touches no other one, and a cell that is larger or smaller than wished
       name                   a name under the assistant figure or under the shape buttons
       hard, hot, cold        an overlap (its price grows), and how easily a worse picture is accepted at the start and at the end
     First the rough search on the coarse lattice: good first pictures are built from the strongest project down, then fixed random numbers
     try many small changes; a worse picture is accepted less and less often. It knows only the ranks and rough sizes, not the exact weights:
     so a small change of one weight mostly leaves every cell at its place. Then the best pictures go to the fine lattice, where the cells
     get their exact sizes and close up. At last the order is checked with the exact weights. The same input always gives the same picture. */
  const WIDE = { near: .05, near2: .3, lead: .4, up: .5, flat: 1.1, side: 1, aside: 0, row: .8, step: 4, grow: 60, dist: .25, touch: .5, fill: 9, fall: .3, over0: 90, over: 1, over2: 4, many: .12, hole: 4, part: 16, alone: 6, name: 40, deep: 2, hard: 24, hot: 1.6, cold: .12, steps: 6000, resize: 2.2, runs: 5, starts: 20 };
  const ALL = { ...WIDE, near: .05, near2: .06, lead: 0, up: 1.1, flat: 0, aside: 1.3, dist: 0, fill: 12, fall: 0 };
  function solver(L, P, S0, keeps, must) {
    const { K, edge, cats, first, F } = L, U = 1 / F; const C = L.every ? ALL : WIDE, up = C.up * U, touch = C.touch * U, fits = 3 * S0.reduce((s, n) => s + n * n, 0) < .62 * K * first, many = fits ? 1 : C.many, over0 = C.over0 * many, over = C.over * many * U * (F > 1 ? 10 : 1), over2 = C.over2 * many * U, flat = C.flat * S3, wide = C.side / 2;
    const N = P.length, M = N + cats.length, rnd = random(7), on = cats[L.on];
    const X = new Int32Array(M), J = new Int32Array(M), S = new Int32Array(M), w = new Float64Array(N), E = new Float64Array(M), near = new Float64Array(N), pullX = new Float64Array(N); // place, side, weight, distance to its pull
    const top = Math.max(...S0), low0 = Math.min(...S0); P.forEach((p, i) => { S[i] = S0[i]; w[i] = top > low0 ? .55 * (S0[i] - low0) / (top - low0) + .45 * (1 - i / (N - 1)) : .5; near[i] = (C.near + C.near2 * w[i] * w[i] + (i ? 0 : C.lead) + C.aside * (2 * Math.abs(p.at - .5)) ** 2) * U; pullX[i] = L.every ? p.at * 2 * K : on.X; }); cats.forEach((c, i) => { X[N + i] = c.X; J[N + i] = c.j; S[N + i] = c.n; });
    /* order: what it costs that i lies below q although i is the stronger one: once, and for every row */
    const once = new Float64Array(N * N), more = new Float64Array(N * N); for (let i = 0; i < N; i++) for (let q = 0; q < N; q++) { const b = w[i] - w[q], real = must && P[i].w - P[q].w >= FAR; if (b > 0) { more[i * N + q] = b * C.row * U; once[i * N + q] = b > .11 ? C.step + C.grow * (b - .1) : 0; } if (real) { more[i * N + q] += 2 * U; once[i * N + q] += must; } }
    const last = 2 * K, deep = Math.max(Math.round(first * C.deep), Math.ceil(6 / K * S.reduce((s, n) => s + n * n, 0)) + 16 * F);
    let used = N, loose = 0, hard = 1; // how many projects are placed, chance in the first pictures, price of an overlap
    /* fill: rows of cells in every strip of 4 coarse units, compared with its share */
    const B = 8 * F, strips = Math.ceil(last / B), cover = new Float64Array(strips + 8), share = new Float64Array(strips + 8), shapes = {}, area = S.reduce((s, n) => s + 3 * n * n, 0) / K; let sum0 = 0;
    for (let c = 0; c < strips; c++) { const x = (B * c + B / 2) / last, side = Math.min(1, (Math.min(x, 1 - x) * K - edge + 2 * F) / B), e = L.every ? 0 : Math.abs(x * last - on.X) / last; share[c] = side * (1 - C.fall * e * 1.6); sum0 += share[c]; }
    for (let c = 0; c < strips; c++) share[c] *= area * strips / sum0; const heavy = C.fill / (area * area);
    const shape = (n, x) => { x &= B - 1; const id = n * B + x; if (shapes[id]) return shapes[id]; const o = []; for (let c = 0; B * c < x + 4 * n; c++) { let v = 0; for (let t = 1; t < B; t += 2) v += Math.max(0, Math.min(2 * n, 4 * n - 2 * Math.abs(B * c + t - x - 2 * n))) * 2 / B; o.push(v); } return shapes[id] = o; };
    const lay = (i, x, k) => { const f = shape(S[i], x - 2 * S[i]), c0 = Math.floor((x - 2 * S[i]) / B); for (let c = 0; c < f.length; c++) cover[c0 + c] += k * f[c]; };
    const fill = (i, x) => { const f = shape(S[i], x - 2 * S[i]), c0 = Math.floor((x - 2 * S[i]) / B); let v = 0; for (let c = 0; c < f.length; c++) v += f[c] * (f[c] + 2 * (cover[c0 + c] - share[c0 + c])); return v * heavy; }; // for a cell that is not in cover now
    let dear = C.name; const veil = veiled(L, P, keeps(L.w0, L.m0)), hides = (i, x, j) => { const v = veil.price(i, S[i], x, j); return v && dear + v; };
    const far = (i, x, j) => { const a = (x - pullX[i]) * wide, b = (j - on.j) * flat; return Math.sqrt(a * a + b * b) - S[i]; };
    const left = i => 2 * (S[i] + edge), right = i => last - left(i), free = (i, x, j) => x >= left(i) && x <= right(i) && j >= S[i] + 2 * F && j <= deep;
    const set = (i, x, j) => { X[i] = x; J[i] = j; E[i] = far(i, x, j); };
    const meet = (dx, dy, a, b, gain) => { if (dx < 0) dx = -dx; if (dy < 0) dy = -dy; const s = (dx + dy) / 2, d = (dy > s ? dy : s) - a - b; return d > 0 ? 0 : d < 0 ? hard * (1 - d * U) : -gain * shared(dx, dy, a, b); };
    /* what two projects cost together: dy = how many rows i lies lower than q, e = how much farther from the category */
    const order = (i, q, dy, e) => { let c = 0; if (dy > 0) c = once[i * N + q] + more[i * N + q] * dy; else if (dy < 0) c = once[q * N + i] - more[q * N + i] * dy; if (C.dist) { const b = w[i] - w[q]; if (b * e > 0) c += b * e * C.dist * U; } return c; };
    /* nothing should lie higher than the strongest project */
    const crown = (i, q, j, k) => { if (q === 0) return j < k && j - S[i] < k - S[0] ? 6 + (k - j) * .5 * U : 0; if (i === 0) return k < j && k - S[q] < j - S[0] ? 6 + (j - k) * .5 * U : 0; return 0; };
    const pair = (i, q) => meet(X[i] - X[q], J[i] - J[q], S[i], S[q], touch) + order(i, q, J[i] - J[q], E[i] - E[q]) + crown(i, q, J[i], J[q]);
    /* price of cell i at (x, j) beside all others, without the fill */
    function price(i, x, j) {
      const n = S[i], wi = w[i], D = far(i, x, j), low = j + n - first; let c = near[i] * D + up * (.15 + wi * wi) * (j - .8 * n); if (low > 0) c += over0 + low * (over + over2 * wi);
      c += hides(i, x, j);
      let free = true; for (let q = 0; q < used; q++) if (q !== i) { const m = meet(x - X[q], j - J[q], n, S[q], touch); if (m < 0) free = false; c += m + order(i, q, j - J[q], D - E[q]); } if (free && used > 1) c += C.alone; // it touches no other project
      if (i) { if (used) c += crown(i, 0, j, J[0]); } else for (let q = 1; q < used; q++) c += crown(0, q, j, J[q]);
      for (let q = N; q < M; q++) c += meet(x - X[q], j - J[q], n, S[q], touch / 2);
      return c;
    }
    /* a cell may be a little larger or smaller than wished when the picture fits better so, but never larger than a stronger one, and it should not become as large as its neighbour in the sorting */
    const same = i => S0[i - 1] - S0[i] > 0 && S[i - 1] === S[i] ? 5 * (S0[i - 1] - S0[i]) * U : 0;
    const wish = i => { const d = (S[i] - S0[i]) * U; return C.resize * d * d + (i ? same(i) : 0) + (i < N - 1 ? same(i + 1) : 0); };
    const total = () => { let v = 0; cover.fill(0); for (let i = 0; i < N; i++) { v += price(i, X[i], J[i]) + fill(i, X[i]); lay(i, X[i], 1); for (let q = 0; q < i; q++) v -= pair(i, q); v += C.resize * ((S[i] - S0[i]) * U) ** 2 + (i ? same(i) : 0); } return v; };
    /* the largest empty round place on the first screen: a picture without a hole is better */
    const hole = () => { let m = 0; for (let j = 8 * F; j < first; j += 3 * F) for (let x = 6 * F; x < last - 5 * F; x += 6 * F) { let d = 99; for (let q = 0; q < M && d > m; q++) { const a = Math.abs(x - X[q]), b = Math.abs(j - J[q]), s = (a + b) / 2, r = (b > s ? b : s) - S[q]; if (r < d) d = r; } if (d > m) m = d; } return m * U; };
    /* how many separate groups the projects form: one is best */
    const groups = () => { const of = Array.from({ length: N }, (_, i) => i); let c = N; for (let i = 0; i < N; i++) for (let q = 0; q < i; q++) { const a = Math.abs(X[i] - X[q]), b = Math.abs(J[i] - J[q]); if (Math.max(b, (a + b) / 2) > S[i] + S[q] || of[i] === of[q]) continue; const z = of[q]; for (let k = 0; k < N; k++) if (of[k] === z) of[k] = of[i]; c--; } return c; };
    const save = end => { const s = { v: total(), bad: false, low: false, X: X.slice(), J: J.slice(), S: S.slice() }; if (end) s.v += C.hole * hole() + C.part * (groups() - 1); return s; };
    const laps = () => { for (let i = 0; i < N; i++) for (let q = i + 1; q < M; q++) { const a = Math.abs(X[i] - X[q]), b = Math.abs(J[i] - J[q]), R = S[i] + S[q]; if (b < R && a + b < 2 * R) return true; } return false; };
    const load = s => { cover.fill(0); for (let i = 0; i < N; i++) { S[i] = s.S[i]; set(i, s.X[i], s.J[i]); lay(i, X[i], 1); } };
    /* the best of all places where cell i touches another cell or a side of the page, not farther away than reach. Cell i is not in cover while this runs */
    function settle(i, stay, reach = 1e4) {
      let v = stay ? price(i, X[i], J[i]) + fill(i, X[i]) : Infinity, bx = X[i], bj = J[i], low = 0; const n = S[i], l = left(i), r = right(i), x0 = bx, j0 = bj;
      const see = (x, j) => { if (Math.abs(x - x0) > 2 * reach || Math.abs(j - j0) > reach || !(j > deep ? free(i, x, deep) : free(i, x, j))) return;
        for (let q = 0; q < M; q++) { if (q === i || q >= used && q < N) continue; const a = Math.abs(x - X[q]), b = Math.abs(j - J[q]), R = n + S[q]; if (b < R && a + b < 2 * R) return; } // it would overlap
        const c = price(i, x, j) + fill(i, x) + (loose ? rnd() * loose : 0); if (c < v - 1e-9) { v = c; bx = x; bj = j; } };
      for (let q = 0; q < M; q++) { if (q === i || q >= used && q < N) continue; const R = n + S[q], x = X[q], j = J[q]; low = Math.max(low, j + R + 1);
        if (Math.abs(x - x0) > 2 * (R + reach) || Math.abs(j - j0) > R + reach) continue;
        for (let d = -R; d <= R; d++) { const a = 2 * R - Math.abs(d); see(x + a, j + d); see(x - a, j + d); } for (let d = -R; d <= R; d += 2) { see(x + d, j + R); see(x + d, j - R); } }
      for (let j = n + 2 * F; j <= low; j++) { see(l + ((l + j) & 1), j); see(r - ((r + j) & 1), j); }
      const moved = bx !== X[i] || bj !== J[i]; set(i, bx, bj); return moved;
    }
    /* the exact end: every cell takes its best free place, until nothing changes */
    const finish = reach => { hard = 3e4; for (let r = 0, moved = true; r < 6 && moved; r++) { moved = false; for (let i = 0; i < N; i++) { lay(i, X[i], -1); moved = settle(i, true, reach) || moved; lay(i, X[i], 1); } } return save(true); };
    const DX = [2, 1, -1, -2, -1, 1], DJ = [0, 1, 1, 0, -1, -1], old = new Float64Array(N), seen = new Int32Array(N); let turn = 1, temp = 1; // old prices stay right until something changes
    /* take a cell with another side to a place: worth it? */
    const resize = (i, b, y, k) => { const n = S[i], x = X[i], j = J[i]; S[i] = b; if (!free(i, y, k)) { S[i] = n; return; } S[i] = n;
      const a = price(i, x, j) + wish(i); lay(i, x, -1); const f = fill(i, x); S[i] = b; const d = price(i, y, k) + wish(i) + fill(i, y) - a - f;
      if (d <= 0 || rnd() < Math.exp(-d / temp)) { set(i, y, k); turn++; } else S[i] = n; lay(i, X[i], 1); };
    const clear = (i, b) => { if (F > 1) for (let q = 0; q < N; q++) if (q < i ? S[q] <= b && P[q].w - P[i].w >= FAR : q > i && S[q] >= b && P[i].w - P[q].w >= FAR) return false; return true; };
    const grows = (i, b) => clear(i, b) && !(Math.abs(b - S0[i]) > F || i && b > S[i - 1] || i < N - 1 && b < S[i + 1] || misfit(P[i].id, veil.size(b), L.every));
    const go = (i, x, j) => { if (!free(i, x, j) || x === X[i] && j === J[i]) return; if (seen[i] !== turn) { old[i] = price(i, X[i], J[i]); seen[i] = turn; }
      lay(i, X[i], -1); const d = price(i, x, j) + fill(i, x) - old[i] - fill(i, X[i]); if (d <= 0 || rnd() < Math.exp(-d / temp)) { set(i, x, j); turn++; } lay(i, X[i], 1); };
    return {
      /* the rough search: all ends, the best first. It can also go on from given pictures */
      search(starts = []) {
        const ends = [], more = starts.length, steps = more ? C.steps / 2 : C.steps, hot = more ? C.hot / 2 : C.hot; hard = 400;
        if (!more) for (let k = 0; k < C.starts; k++) { loose = k ? 2 * (k % 4 + 1) : 0; cover.fill(0); for (used = 0; used < N; ) { used++; settle(used - 1, false); lay(used - 1, X[used - 1], 1); } loose = 0; starts.push(save()); }
        if (!more) starts.sort((a, b) => a.v - b.v);
        for (const start of starts.slice(0, more || (must === 400 ? 3 : C.runs))) {
          load(start);
          for (let t = 0; t < steps; t++) {
            const z = t / steps, i = (rnd() * N) | 0, m = rnd(); if (t % 64 === 0) { temp = hot * Math.pow(C.cold / hot, z); hard = .6 + C.hard * z * z; turn++; }
            if (m < .2) { // two cells change places
              const q = (rnd() * N) | 0, x = X[i], j = J[i], y = X[q], k = J[q]; if (S[q] === S[i] && w[q] === w[i] || !free(i, y, k) || !free(q, x, j)) continue;
              lay(i, x, -1); lay(q, y, -1); const a = price(i, x, j) + price(q, y, k) - pair(i, q); let f = fill(i, x); lay(i, x, 1); f += fill(q, y); lay(i, x, -1);
              set(i, y, k); set(q, x, j); let d = price(i, y, k) + price(q, x, j) - pair(i, q) - a - f; d += fill(i, y); lay(i, y, 1); d += fill(q, x);
              if (d <= 0 || rnd() < Math.exp(-d / temp)) { turn++; lay(q, x, 1); } else { lay(i, y, -1); set(i, x, j); set(q, y, k); lay(i, x, 1); lay(q, y, 1); } continue;
            }
            if (m > .9) { // one cell becomes larger or smaller
              const b = S[i] + (rnd() < .5 ? 1 : -1); if (!grows(i, b)) continue; let y = X[i], k = J[i]; if (rnd() < .6) { const e = (rnd() * 6) | 0; y += DX[e]; k += DJ[e]; } resize(i, b, y, k); continue;
            }
            let x, j;
            if (m < .5) { // one cell goes to a place where it touches another one or a side
              const q = (rnd() * (M + 1)) | 0; if (q === i || q === M) { j = J[i] + ((rnd() * 13) | 0) - 6; x = rnd() < .5 ? left(i) : right(i); x += (x + j) & 1; }
              else { const R = S[i] + S[q], d = ((rnd() * (2 * R + 1)) | 0) - R, a = Math.abs(d); j = J[q] + d; x = X[q] + (a === R && rnd() < .7 ? 2 * ((rnd() * (R + 1)) | 0) - R : (rnd() < .5 ? -1 : 1) * (2 * R - a)); }
            } else { const k = (rnd() * 6) | 0, l = 1 + ((rnd() * rnd() * 6 * (1 - z) + rnd()) | 0); x = X[i] + DX[k] * l; j = J[i] + DJ[k] * l; } // or a few steps along the lattice
            go(i, x, j);
          }
          ends.push(finish());
        }
        return ends.sort((a, b) => a.v - b.v);
      },
      /* a rough picture on the fine lattice: the cells take their exact sizes and close up again. Only small steps, so the picture stays */
      close(from, C0) {
        for (let i = 0; i < N; i++) S[i] = Math.max(6, Math.min(S0[i], 2 * from.S[i])); climb(L, P, S);
        load({ X: from.X.map(x => 2 * x), J: from.J.map(j => 2 * j), S: S.slice() });
        const steps = 1500; for (let t = 0; t < steps; t++) {
          const z = t / steps, i = (rnd() * N) | 0, m = rnd(); if (t % 64 === 0) { temp = .7 * Math.pow(.05, z); hard = 4 + C.hard * z * z; turn++; }
          const e = (rnd() * 6) | 0; if (m < .15) { const b = S[i] + (S[i] < S0[i] ? 1 : S[i] > S0[i] ? -1 : rnd() < .5 ? 1 : -1), l = rnd() < .6 ? 1 : 0; if (grows(i, b)) resize(i, b, X[i] + DX[e] * l, J[i] + DJ[e] * l); continue; }
          let l = 1 + ((rnd() * 2.4) | 0); if (m > .6) { const q = (rnd() * M) | 0; if (q !== i) { const a = Math.abs(X[i] - X[q]), b = Math.abs(J[i] - J[q]), d = Math.max(b, (a + b) / 2) - S[i] - S[q]; if (d > 0 && d < 7) l = d; } } // up to the next cell
          go(i, X[i] + DX[e] * l, J[i] + DJ[e] * l);
        }
        let s = finish(5); for (const reach of [12, 30, 1e4]) if (laps()) s = finish(reach); s.bad = laps(); s.low = fits && s.J.some((j, i) => i < N && j + s.S[i] > first); return s; // no overlap may stay
      },
      /* pairs in the wrong order, with the exact weights: how many rows too high, all together */
      wrong(s) { let c = 0; for (let i = 0; i < N; i++) for (let q = i + 1; q < N; q++) if (P[i].w - P[q].w >= FAR && s.J[q] < s.J[i]) c += s.J[i] - s.J[q]; return c; },
      /* the last step with the exact size of the page: a name that is still under the figure or a button moves out */
      exact(best, page) {
        veil.exact(page); hard = 3e4; dear = 300; load(best); for (let i = 0; i < N; i++) for (let q = 0; q < N; q++) if (P[i].w - P[q].w >= FAR) once[i * N + q] += 3e3;
        for (let r = 0, hit = true; r < 3 && hit; r++) { hit = false; for (let i = 0; i < N; i++) if (hides(i, X[i], J[i])) { hit = true; lay(i, X[i], -1); settle(i, true); lay(i, X[i], 1); } }
        return P.map((p, i) => ({ id: p.id, X: X[i], j: J[i], n: S[i] }));
      }
    };
  }
  function solve(L, fine, P, S, keeps) {
    let best = null, end = null, ends = [], S1 = S.like.map(p => Math.max(L.every ? 5 : 3, Math.round((wished(fine, p.w, S.max) + INSET) / L.h0)));
    for (const must of L.w0 < 1050 ? [60, 200, 400, 3e3] : [0, 60, 400, 3e3]) { // still a project in the wrong order: go on from the best pictures with a higher price, at last begin again with the exact sizes
      if (must > 200) S1 = S.map((n, i) => (n + (i & 1)) >> 1); ends = solver(L, P, S1, keeps, must).search(must !== 400 ? ends.slice(0, 3) : []); end = solver(fine, P, S, keeps, must);
      for (let i = 0; i < ends.length && (i < 3 || best.v > 1e5 || best.low && !must); i++) { const e = end.close(ends[i], S1); e.v += 1e5 * (end.wrong(e) + e.bad * 99); if (!best || e.v < best.v - (best.v < 1e5 ? 20 : 0)) best = e; } if (best.v < 1e5) break; }
    return page => end.exact(best, page);
  }
  /* length of the border that two touching cells share, in fine units */
  function shared(dx, dj, a, b) { const N = a + b, off = dj === N ? dx : Math.abs(dj - (dx - dj) / 2); return Math.max(0, Math.min(a, b, (N - off) / 2)); }

  /* ---------- the triangles ----------
     They belong to the pattern of the whole page: pattern.js draws them on the same lattice and divides those that a cell cuts. Here is only how large they are. */
  let was = '';   // the category of the last picture
  const gap = n => n.fly && n.fly.gap || n.extra && n.extra.gap || INSET;
  function field(g, nodes, env, o) {
    const L = env.lat, h = 2 * L.h, all = Math.max(0, 1 - Math.max(...env.cats.map(c => env.far(nodes[c.id].x, nodes[c.id].y))) / (L.W * .3)), reach = (1 - .42 * all) * (env.phone ? Math.max(900, env.H * .72) : Math.max(620, Math.hypot(L.W * .8, L.first * L.h) * .82)), r0 = CAT * L.h; // all: 1 when each subject pulls for itself. Then every one has its own smaller dark place
    PATTERN.draw(g, { ...o, tone: (x, y) => Math.pow(1 - Math.min(1, Math.max(0, (o.far(x, y) - r0) / reach)), FALL) });
  }

  /* ---------- the move ----------
     The related projects come up and grow, the others make room. A picture on the first screen never closes on the way: it shrinks to a middle
     size, travels, and changes to its new size only when the first new projects are already open. Plain cells roll over the lattice by exactly
     60 degrees and open at their new place, one after the other.
     On a phone the cells stand close together. So all of them shrink at once to a small size that follows the width (SMALL, a part of the smallest
     wished radius, never so small that the picture closes), travel through the free ground, and grow at their new place. */
  const ease = (a, b, t) => { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * t * (t * (6 * t - 15) + 10); };
  const SEED = 38, OPEN = 84, SHOWN = 66, GROW = .46, SMALL = .76, turn = n => n.fly && n.fly.a || 0;
  /* a flight that is interrupted by the next click keeps its speed for a moment: v = speed at the click, in px per second */
  const SWING = .1, swing = (v, t) => v ? v * t * Math.exp(-t / SWING) : 0, tame = (v, m) => Math.max(-m, Math.min(m, v || 0));
  const sizeAt = (f, tr, t) => swing(f.vr, t) + f.r0 + (f.mid - f.r0) * ease(f.from, f.to, t) + (tr - f.mid) * ease(f.open, f.open + GROW, t);
  function fly(n, env, p, dt, sort) {
    let f = n.fly; const old = f, goal = n.tx + '/' + n.ty + '/' + n.tr, away = n.x !== n.tx || n.y !== n.ty || n.r !== n.tr;
    if (!f && !away) return false;
    if (!f || f.env !== env && (f.goal !== goal || Math.hypot(n.x - f.x, n.y - f.y) > 2)) {
      if (!away) { n.fly = null; return false; }
      const long = Math.hypot(n.tx - n.x, n.ty - n.y), k = ease(sort ? 0 : 20, sort ? 90 : 150, long), step = Math.PI / 3, a0 = f ? f.a : 0, side = n.tx >= n.x ? 1 : -1; // an interrupted turn goes on from its angle
      const phone = env.phone, shown = phone ? env.pic : SHOWN, small = phone ? Math.max(env.pic + 1, env.rMin * SMALL) : Math.max(OPEN, Math.sqrt(env.W * env.minH) * .084), seen = n.r >= shown && (phone || n.y - n.r * .4 < env.minH), lead = !phone && p.rank < 5 && n.tr > 70, big = seen || lead; // big: travels with an open picture
      const seed = lead ? Math.min(n.tr, Math.max(small, Math.min(n.r, n.tr) * .64)) : seen ? phone ? small + (Math.min(n.r, n.tr) - small) * .1 : Math.min(small, Math.max(n.r, OPEN)) : Math.min(SEED, n.tr, n.r);
      const leave = env.phone && seen && n.ty > env.minH, first = env.phone && p.rank < 2 && n.y > env.minH * .7;
      f = n.fly = { goal, t: old ? dt : 0, lead: big, bend: 0, late: 0, vx: old ? tame(old.vX, 1500) : 0, vy: old ? tame(old.vY, 1500) : 0, vr: old ? tame(old.vR, 400) : 0, t0: leave ? .2 : first || old ? 0 : .08, t1: leave ? .9 : first ? .58 : .78, x0: n.x, y0: n.y, r0: n.r, mid: (phone ? Math.min(n.r, n.tr) : (n.r + n.tr) / 2) * (1 - k) + seed * k, gap0: n.gap || INSET, a: a0, a0, a1: long > 60 && !big ? side * step : Math.round(a0 / step) * step,
        from: lead && n.r < shown ? .06 : seen ? phone ? 0 : .13 : 0, to: lead && n.r < shown ? .44 : seen ? phone ? .3 : .5 : .34, open: lead ? (p.rank < 3 ? .4 + .05 * p.rank : .56 + .02 * p.rank) : seen && n.tr < shown ? .5 : .6 + .02 * p.rank };
    }
    const t = f.t, go = pace(f, t), q = where(n, t), size = sizeAt(f, n.tr, t); f.env = env; f.t += dt; if (t) { f.vX = (q[0] - n.x) / dt; f.vY = (q[1] - n.y) / dt; f.vR = (size - n.r) / dt; }
    f.x = n.x = q[0]; f.y = n.y = q[1]; f.a = f.a0 + (f.a1 - f.a0) * go; n.r = size; f.gap = f.gap0 + ((n.extra && n.extra.gap || INSET) - f.gap0) * ease(f.open, f.open + GROW, t); n.vx = n.vy = n.vr = 0;
    if (t < (f.end || 9)) return true;
    n.x = n.tx; n.y = n.ty; n.r = n.tr; n.fly = null; return false; // exactly on the lattice again
  }
  /* Before a flight starts, every cell gets a slightly curved way and an early or late start, so that the cells do not cover each other
     or a category on the way. The large ones with a picture count most. */
  const BENDS = [0, 40, -40, 80, -80, 120, -120, 170, -170, 230, -230, 300, -300], LATE = [0, .05, .1, .15, .2], TIMES = [.14, .2, .26, .31, .35, .39, .43, .47, .51, .55, .59, .63, .67, .71, .76, .82, .92];
  const pace = (f, t, late = f.late) => ease(f.t0 + late, f.t1 + late * .8, t);
  const way = (n, f, go, bend) => { const dx = n.tx - f.x0, dy = n.ty - f.y0, l = Math.hypot(dx, dy) || 1, b = bend * 4 * go * (1 - go) / l; return [f.x0 + dx * go - dy * b, f.y0 + dy * go + dx * b]; };
  function curve(list, fixed, W, low) {
    const T = TIMES.length, path = (n, bend, late) => { const o = new Float32Array(2 * T); TIMES.forEach((t, k) => { const q = way(n, n.fly, pace(n.fly, t, late), bend); o[2 * k] = q[0]; o[2 * k + 1] = q[1]; }); return o; };
    const at = list.map(n => path(n, 0, 0)), big = list.map(n => TIMES.map(t => sizeAt(n.fly, n.tr, t)));
    const near = (dx, dy, r) => { r = r * 1.08 + 5; const d = dx * dx + dy * dy; if (d >= r * r) return 0; const m = r - Math.sqrt(d); return m * m; };
    for (let sweep = 0, moved = true; sweep < 2 || moved && sweep < 8; sweep++) {
      moved = false;
      list.forEach((n, i) => {
        const f = n.fly, room = Math.hypot(n.tx - f.x0, n.ty - f.y0) * .75, floor = Math.max(low, f.y0 + 40, n.ty + 40), was = f.bend + '/' + f.late;
        if (!sweep && !f.lead) return; // the large ones choose first
        let min = Infinity, best = at[i];
        for (const late of LATE) for (const bend of BENDS) { if (late && f.t0 !== .08) continue;
          if (Math.abs(bend) > room) continue; const p = path(n, bend, late); let c = Math.abs(bend) * 3 + late * 1500;
          for (let k = 0; k < T && c < min; k++) { const r = big[i][k], x = p[2 * k], y = p[2 * k + 1];
            for (let j = 0; j < list.length; j++) if (j !== i) c += near(x - at[j][2 * k], y - at[j][2 * k + 1], r + big[j][k]) * (f.lead && list[j].fly.lead ? 14 : 1);
            for (const q of fixed) c += near(x - q.x, y - q.y, r + q.r) * 200; // never under a subject
            const o = Math.max(0, r - x, x - W + r, y + r * .5 - floor), e = Math.max(0, r - y); c += o * o * 4 + e * e * 30; }
          if (c < min) { min = c; f.bend = bend; f.late = late; best = p; }
        }
        at[i] = best; if (f.bend + '/' + f.late !== was) moved = true;
      });
    }
  }
  /* What would still touch on the way moves aside: the small one more than the large one, always to the same side of the other, never under a
     subject and never over the edge of the page. All side steps are planned before the flight and smoothed over time, so the ways stay round. */
  const STEP = .045, ROUNDS = 40;
  function where(n, t) {
    const f = n.fly; if (!f) return [n.x, n.y]; const q = way(n, f, pace(f, t), f.bend), o = f.aside; q[0] += swing(f.vx, t); q[1] += swing(f.vy, t); if (!o) return q;
    const last = o.length / 2 - 1, z = Math.min(last, t / STEP), k = Math.floor(z), u = z - k, v = 1 - u, c = [v * v * v / 6, (3 * u * u * u - 6 * u * u + 4) / 6, (3 * v * v * v - 6 * v * v + 4) / 6, u * u * u / 6];
    for (let i = 0; i < 4; i++) { const m = 2 * Math.min(last, Math.max(0, k + i - 1)); q[0] += c[i] * o[m]; q[1] += c[i] * o[m + 1]; } return q;
  }
  function plan(all, fixed, W, fresh) {
    const end = Math.max(...fresh.map(n => Math.max(n.fly.open + GROW, n.fly.t1 + n.fly.late))), K = Math.ceil(end / STEP) + 1, now = n => n.fly && !fresh.includes(n) ? n.fly.t : 0;
    const list = all.map(n => { const free = fresh.includes(n), x = new Float64Array(K), y = new Float64Array(K), r = new Float64Array(K); for (let k = 0; k < K; k++) { const t = now(n) + k * STEP, q = where(n, t); x[k] = q[0]; y[k] = q[1]; r[k] = n.fly ? sizeAt(n.fly, n.tr, t) : n.r; } return { n, free, x, y, r, X: x.slice(), Y: y.slice() }; });
    const wide = Array.from({ length: K }, (_, k) => 1 + .07 * Math.sin(Math.PI * k / (K - 1)));
    for (let round = 0; round < ROUNDS; round++) {
      for (let i = 0; i < list.length; i++) for (let q = 0; q < i; q++) { const a = list[i], b = list[q]; if (!a.free && !b.free) continue;
        let low = 1, at = 0; for (let k = 2; k < K - 2; k++) { const dx = a.x[k] - b.x[k], dy = a.y[k] - b.y[k], need = (a.r[k] + b.r[k]) * wide[k], z = (dx * dx + dy * dy) / (need * need); if (z < low) { low = z; at = k; } } if (!at) continue;
        const vx = a.x[at + 1] - b.x[at + 1] - a.x[at - 1] + b.x[at - 1], vy = a.y[at + 1] - b.y[at + 1] - a.y[at - 1] + b.y[at - 1], v = Math.hypot(vx, vy) || 1, side = (a.x[at] - b.x[at]) * -vy + (a.y[at] - b.y[at]) * vx < 0 ? -1 : 1, px = -vy / v * side, py = vx / v * side; // the side on which they pass
        for (let k = 2; k < K - 2; k++) { const dx = a.x[k] - b.x[k], dy = a.y[k] - b.y[k], need = (a.r[k] + b.r[k]) * wide[k], d = Math.hypot(dx, dy) || 1; if (d >= need) continue;
          const s = 1.6 * (1 - d / need) * Math.min(1, v / 20), ux = dx / d + px * s, uy = dy / d + py * s, u = Math.hypot(ux, uy) || 1, ma = a.free ? b.r[k] * b.r[k] : 0, mb = b.free ? a.r[k] * a.r[k] : 0, g = (need - d) * .7 / u / (ma + mb);
          a.x[k] += ux * g * ma; a.y[k] += uy * g * ma; b.x[k] -= ux * g * mb; b.y[k] -= uy * g * mb; } }
      for (const a of list) if (a.free) { for (let k = 2; k < K - 2; k++) { const r = a.r[k];
          for (const c of fixed) { const dx = a.x[k] - c.x, dy = a.y[k] - c.y, need = (r + c.r) * wide[k], d = Math.hypot(dx, dy) || 1; if (d < need) { a.x[k] += dx * (need / d - 1); a.y[k] += dy * (need / d - 1); } }
          a.x[k] = Math.min(W - r * 1.02, Math.max(r * 1.02, a.x[k])); a.y[k] = Math.max(r + 5, a.y[k]); }
        for (const [z, Z] of [[a.x, a.X], [a.y, a.Y]]) { let was = 0; for (let k = 2; k < K - 2; k++) { const o = z[k] - Z[k], next = k < K - 3 ? z[k + 1] - Z[k + 1] : 0; z[k] = Z[k] + (was + 4 * o + next) / 6; was = o; } } }
    }
    for (const a of list) if (a.free) { const o = a.n.fly.aside = new Float64Array(2 * K); for (let k = 2; k < K - 2; k++) { o[2 * k] = a.x[k] - a.X[k]; o[2 * k + 1] = a.y[k] - a.Y[k]; } a.n.fly.end = (K - 1) * STEP; }
  }
  function live(nodes, env, dt, still) {
    let busy = false; const sort = !!was && was !== env.active, list = env.projects.map(p => nodes[p.id]), fixed = env.cats.map(c => nodes[c.id]);
    const begin = env.projects.some(p => { const n = nodes[p.id]; return n.fly ? n.fly.env !== env : n.x !== n.tx || n.y !== n.ty || n.r !== n.tr; });
    for (const p of env.projects) if (still) nodes[p.id].fly = null; else if (fly(nodes[p.id], env, p, dt, sort)) busy = true;
    was = env.active;
    if (busy && begin) { const fresh = list.filter(n => n.fly && !n.fly.end); if (fresh.length) { curve(fresh, fixed, env.W, env.minH - 60); plan(list, fixed, env.W, fresh); } }
    return busy;
  }

  const known = new Map(), near = (v, d) => Math.round(v / d) * d;
  /* The three subjects share one height. The page asks for the need of every subject first (env.tall is not set then) and gives the free room to the
     rows only when a lot is missing. On a phone an empty foot is soon seen: there a subject is searched again as soon as SHORT of the window is missing. */
  const SHORT = .06, needs = new Map();
  const needed = env => { const id = [env.W, env.vh, env.minH].join(); let h = needs.get(id); if (!h) { if (needs.size > 90) needs.clear(); needs.set(id, h = {}); } return h; };
  const common = env => { if (env.fill || !env.phone || !env.tall) return env.fill || 0; const h = needed(env), all = Math.max(env.minH, ...env.cats.map(c => h[c.id] || 0)); return h[env.active] && all - h[env.active] > env.minH * SHORT ? Math.ceil(all) : 0; };
  (window.ENGINES = window.ENGINES || {}).hexagons = {
    name: 'Hexagons',
    layout(env) {
      const L = lattice(env), fine = halved(L), P = env.projects.map(p => ({ id: p.id, w: p.w, at: near(p.at.x / env.W, .05), least: p.least })), S = L.phone ? null : sides(fine, P), upright = L.phone || L.W < 1000 && env.vh > L.W;
      const spots = (W, H) => { const o = env.keeps.map(k => ({ x: k.x > env.W / 2 ? W + k.x - env.W : k.x, y: H + k.y - env.minH, r: k.r })); o.top = Math.min(...o.map(k => k.y - k.r)); return o; }, exact = { px: fine.u / 2, py: fine.h, spots: spots(L.W, L.H) }; exact.man = exact.spots[0];
      const all = common(env); let key = [env.active, L.K, ...P.map(p => p.id + p.w + p.at)], find;
      if (upright) { // W, h: the size that stands for all windows with this lattice
        const W = L.phone ? L.k > 10 ? 29.6 * L.k : Math.min(320, L.W) : L.w0, h = W / fine.K * S3, H = near(L.H / fine.h, 3) * h, share = r => W * near(r / L.W, .005), C = L.phone && all ? L.k < 12 ? FULLN : FULL : !L.phone ? TABLET : L.k < 12 ? NARROW : DENSE;
        const rows = Math.round(all ? (all - 20) / fine.h - fine.ground : L.phone ? 3.95 * C.area * fine.K : (L.H - 14) / fine.h - fine.ground), most = all ? Math.floor((all - 13) / fine.h) : 1e4;
        const want = L.phone ? dense({ ...fine, h }, P.map(p => ({ ...p, r: Math.max(p.least, share(env.rMin) + (share(env.rMax) - share(env.rMin)) * p.w) })), rows) : S.map((n, i) => ({ s: n, lo: n - 1, hi: n + 1, not: b => b !== n && misfit(P[i].id, b * h - INSET, L.every) }));
        key = [...key, W, H, rows, most, ...want.map(w => [w.s.toFixed(1), w.lo, w.hi])].join();
        find = known.get(key) || cluster(fine, P, want, { from: L.phone && all && needed(env)[env.active + 'at'], C, goal: fine.ground + rows, most, text: L.phone ? (i, r) => captions(names(P[i].id).name, r, h * .25) : (i, r) => label(P[i].id, r), view: { px: W / fine.K / 2, py: h, spots: spots(W, H), man: spots(W, H)[0] } });
      } else { key = [...key, L.w0, L.m0, S].join(); find = known.get(key) || solve(L, fine, P, S, (W, H) => spots(W, H - (H > env.minH + 40 ? L.more : 0))); }
      if (known.size > 60) known.clear(); known.set(key, find); // the same question gets its answer at once
      const put = find(exact), trim = (L.phone ? trimmed : trims)(fine, P, put), place = (c, gap) => ({ x: c.X * fine.u / 2, y: c.j * fine.h, r: c.n * fine.h - gap, gap }), items = {}, cats = {}; let low = 0;
      put.forEach((c, i) => { items[c.id] = place(c, fine.inset + trim[i]); low = Math.max(low, c.j + c.n); }); for (const c of fine.cats) cats[c.id] = place(c, INSET); env.lat = L;
      if (env.fill && !upright) { const list = P.map(p => ({ ...items[p.id], w: p.w })), d = env.loosen(list, env.fill - 14 - Math.max(...list.map(c => c.y + c.r)), env, L.h); P.forEach((p, i) => items[p.id].y += d[i]); } // the rows go apart. In an upright window the cells find new places instead
      const height = Math.max(env.minH, low * fine.h + 12); if (!env.tall) { const h = needed(env); h[env.active] = low * fine.h + 12; h[env.active + 'at'] = find.found; } // what this subject needs, and its first picture
      return { height: Math.max(height, all), items, cats };
    },
    outline(id, nodes) { const n = nodes[id], R = n.r / S3, t = turn(n), o = []; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + t; o.push([n.x + R * Math.cos(a), n.y + R * Math.sin(a)]); } return o; },
    live, field, gap, fills: true // fills: brings a short subject to the common height itself
  };
}
