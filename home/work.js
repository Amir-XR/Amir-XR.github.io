/* Work: the projects in a grid of cells of different size. Three subjects attract the projects that belong to them.
   A grid shape ("engine") only decides where a cell sits, how large it is and what outline it has: see engines/README.md.
   The engines count from the top of this section (the first lattice row), the page and its pattern from the top of the page: org lies between them. */
(() => {
  'use strict';
  const page = PAGE.env, { trace, smooth } = PAGE, C = page.colors, ENG = window.ENGINES = window.ENGINES || {}, el = document.getElementById('work');
  for (const e of el.querySelectorAll('.plain')) e.remove(); // the plain list is for a visit without JavaScript
  const make = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; }, attr = (e, a) => { for (const k in a) e.setAttribute(k, a[k]); return e; };
  const LARGE = 138, picR = () => page.phone ? 36 : 66; // radius from which a cell also shows one line of text, and from which it shows its picture: on a phone every project does
  const EM = { SolidKnowledge: [7.25], 'PhD research': [1.82, 3.92], HAD: [1.96], Risia: [2.18], GaoDe: [2.95], StandardScout: [6.7], ROBOTISM: [4.82], 'Responsive facade': [5.07, 3.1], 'Cutting guide': [3.25, 2.49], OROSI: [2.79], ARTH: [2.47], INTEGRITY: [4.75], BESOLOGY: [4.7] }; // width of the words of a name for a type size of 1
  /* a phone cell: the picture takes as much of it as the name leaves. cap: where the flat part with the name starts, 0 the middle, 1 the lower edge. two: the name stands in two lines. fits: the name lies inside a circle of this size */
  const type = r => Math.min(24, Math.max(12, r * .175)), PAD = 5;
  function label(name, r) {
    const e = EM[name] || [name.length * .6], f = type(r), wide = y => y < r ? 2 * Math.sqrt(r * r - y * y) - 7 : 0, all = e.reduce((a, b) => a + b + .24, -.24), at = c => c * r + PAD; let two = false;
    for (const c of [.44, .38, .32, .26, .2, .14]) { if (all * f <= wide(at(c) + f * .92)) return { cap: c, two, fits: true }; if (e.length > 1 && c < .34 && e[0] * f <= wide(at(c) + f * .92) && e[1] * f <= wide(at(c) + f * 2.02)) return { cap: c, two: true, fits: true }; }
    return { cap: .14, two: e.length > 1, fits: false };
  }
  const least = name => { let r = 36; while (!label(name, r).fits) r++; return r; };
  let active = 'ai', env, eng, nodes = {}, loaded = false, resting = false, opener = null, pulls = null, org = 0;

  /* ---------- pictures: one version of each in the colours of the page, baked once for light and again for dark ---------- */
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const dyes = () => { const dark = page.dark, a = rgb(dark ? C.paper : C.strong), b = rgb(C.accent), c = rgb(dark ? C.ink : C.paper), m = dark ? .62 : .42, t = [];
    for (let i = 0; i < 256; i++) { let v = i / 255; v = v * v * (3 - 2 * v) * .55 + v * .45;
      t.push(v < m ? a.map((x, k) => x + (b[k] - x) * v / m) : b.map((x, k) => x + (c[k] - x) * (v - m) / (1 - m))); } return t; }; let LUT = dyes();
  const canvas = (w, h = w) => make('canvas', { width: w, height: h });
  function halves(src, size) { const out = [src]; while (size > 160) { size = Math.round(size / 2); const c = canvas(size), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(out[out.length - 1], 0, 0, size, size); out.push(c); } return out; }
  function bake(img) {
    const n = img.naturalWidth, c = canvas(n), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0);
    try {
      const d = x.getImageData(0, 0, n, n), a = d.data, hist = new Uint32Array(256);
      for (let i = 0; i < a.length; i += 4) { const l = (a[i] * 54 + a[i + 1] * 183 + a[i + 2] * 19) >> 8; a[i + 3] = l; hist[l]++; }
      let lo = 0, hi = 255, s = 0; const cut = n * n * .015; while ((s += hist[lo]) < cut) lo++; s = 0; while ((s += hist[hi]) < cut) hi--;
      for (let i = 0; i < a.length; i += 4) { const v = LUT[Math.min(255, Math.max(0, Math.round((a[i + 3] - lo) * 255 / Math.max(40, hi - lo))))]; a[i] = v[0]; a[i + 1] = v[1]; a[i + 2] = v[2]; a[i + 3] = 255; }
      x.putImageData(d, 0, 0);
    } catch (e) { /* opened as a plain file: the browser does not let us read pixels, so blend instead */
      x.globalCompositeOperation = 'saturation'; x.fillStyle = '#888'; x.fillRect(0, 0, n, n); x.globalCompositeOperation = 'screen'; x.fillStyle = C.accent; x.fillRect(0, 0, n, n);
    }
    return halves(c, n);
  }
  const pick = (list, px) => { let k = 0; while (k < list.length - 1 && list[k + 1].width >= px) k++; return list[k]; };
  /* one picture is baked at a time, with a pause between two: the page stays smooth while they arrive */
  const oven = []; let warm = 0; function next() { warm = 0; const q = oven.shift(); if (!q) return; q.p.img = q.i; q.p.pic = bake(q.i); q.p.show = s.seen && !page.still ? 0 : 1; if (eng) wake(); if (oven.length) warm = setTimeout(next, 60); }
  function fetchPic(p) { if (p.asked) return; p.asked = true; const i = new Image(); const done = () => { oven.push({ p, i }); if (!warm) warm = setTimeout(next, 0); }; i.onload = () => i.decode ? i.decode().then(done, done) : done(); i.src = 'home/img/' + p.id + '.webp'; } // unpacked beside the page, not in the middle of a frame

  PAGE.on('theme', () => { LUT = dyes(); for (const p of PROJECTS) { if (!p.img || oven.some(q => q.p === p)) continue; const n = nodes[p.id], y = n && n.y + org - scrollY; if (s.seen && n && y > -n.r && y < page.vh + n.r) p.pic = bake(p.img); else { p.pic = null; oven.push({ p, i: p.img }); } } if (oven.length && !warm) warm = setTimeout(next, 60); }); // what is in view at once, the others after it

  /* ---------- elements ---------- */
  const cats = attr(make('div', { id: 'cats' }), { role: 'group', 'aria-label': 'Sort the work by subject' }), items = make('ol', { id: 'items' }), live = attr(make('p', { id: 'work-live', className: 'vh' }), { 'aria-live': 'polite' }), field = make('div', { id: 'field' }, cats, items);
  const dock = attr(make('div', { id: 'dock' }), { role: 'group', 'aria-label': 'Sort the work by subject' }); el.append(field, live); document.getElementById('page').after(dock);
  for (const c of CATS) {
    const word = () => make('span', { textContent: c.label }); c.over = attr(make('em', {}, word()), { 'aria-hidden': 'true' });
    c.el = make('button', { type: 'button', className: c.label.length < 5 ? 'cat short' : 'cat', onclick: () => choose(c.id, true) }, word(), c.over); cats.append(c.el); watch(c.el, c.id);
    c.dock = make('button', { type: 'button', textContent: c.label, onclick: () => { choose(c.id, true); PAGE.go('work', { focus: false }); c.el.focus({ preventScroll: true }); } }); dock.append(c.dock);
  }
  const sentence = t => t + (/[.?]$/.test(t) ? '' : '.');
  for (const p of PROJECTS) {
    p.wide = Math.max(...p.name.split(' ').map(x => x.length)); p.el = attr(make('button', { type: 'button', className: p.wide > 13 ? 'p long' : 'p', onclick: () => openProject(p) }, make('span', { className: 't' }, make('b', { textContent: p.name }), make('i', { textContent: p.line }))), { 'aria-label': p.name + '. ' + sentence(p.line) + (p.state ? ' ' + p.state + '.' : '') });
    p.li = make('li', {}, p.el); items.append(p.li); watch(p.el, p.id);
  }
  function watch(e, id) { const set = v => () => { if (nodes[id]) { nodes[id].hot = v; wake(); } };
    e.addEventListener('pointerenter', v => v.pointerType === 'mouse' && set(1)()); e.addEventListener('pointerleave', set(0));
    e.addEventListener('focus', () => e.matches(':focus-visible') && set(1)()); e.addEventListener('blur', set(0)); }

  /* ---------- what an engine gets to know ---------- */
  function measure(active) {
    const { W, vh, phone, gut } = page, every = active === 'all';
    const list = PROJECTS.map(p => ({ id: p.id, w: p.w[active], ai: p.w.ai, cd: p.w.cd })).sort((a, b) => b.w - a.w || 0); list.forEach((p, i) => p.rank = i);
    const catR = phone ? Math.round(Math.min(60, Math.max(43, W * .118))) : 62 + Math.min(20, Math.max(0, W - 1600) * .021), xs = phone ? [.17, .5, .83] : [.2, .5, .8];
    const cats = CATS.map((c, i) => ({ id: c.id, label: c.label, r: catR, x: Math.round(W * xs[i]), y: Math.round(catR + 14), on: c.id === active }));
    const minH = vh - page.bar, on = cats.find(c => c.on); // minH: the window below the head bar, when the section stands at the top
    const rMin = phone ? Math.min(74, Math.max(45, W * .125)) : every ? 74 : 52 + Math.min(9, Math.max(0, W - 1600) * .01); // in All, and always on a phone, every project shows its picture. On a phone all sizes follow the width, so that two or three projects stand side by side
    /* largest radius: more when few projects belong to the subject, less when many do, so that they cover a good part of the first screen */
    let rMax = phone ? Math.max(76, W * .235) : Math.min(200, Math.max(150, W * .138));
    if (!phone) { const top = Math.min(400, Math.max(W * .167, Math.min(200, W * .24)), minH * .33), share = R => list.reduce((s, p) => s + Math.PI * (rMin + (R - rMin) * p.w) ** 2, 0) / (W * minH), aim = minH > W ? .56 : .45;
      while (rMax < top && share(rMax) < aim) rMax += 2; while (rMax > 150 && share(rMax) > .6) rMax -= 2; }
    for (const p of list) { const r = rMin + (rMax - rMin) * p.w, q = PROJECTS.find(q => q.id === p.id), SMALL = 66; p.least = phone ? least(q.name) : 0; p.r = phone ? Math.max(r, p.least) : r < SMALL + 5 ? Math.min(r, SMALL - 5) : r; // no cell rests halfway between plain and picture
      if (!phone && (q.wide > 9 || q.name.length > 13)) if (p.r >= SMALL && p.r < 84) p.r = every ? 84 : SMALL - 5; // a long name does not fit under a small picture
      if (q.line.length > 48 && p.r >= LARGE - 1 && p.r < 148) p.r = LARGE - 1; // a long line needs a wider cell
      p.at = every ? { x: W * (.2 + .6 * p.cd / Math.max(.01, p.ai + p.cd)), y: on.y } : { x: on.x, y: on.y }; } // where this project is pulled to: in All, AI work to the left and computational work to the right
    const low = minH - (phone ? 40 : 46), f = PAGE.figure(), figure = { x: W - f.side - f.r, y: minH - f.foot - f.r, r: f.r + (phone ? 9 : 13) };
    return { W, vh, phone, gut, projects: list, cats, active, every, attractor: every ? { x: W / 2, y: on.y } : { x: on.x, y: on.y }, pulls: cats.map(c => every ? { x: c.x, y: c.y } : { x: on.x, y: on.y }),
      rMin, rMax, minH, colors: C, dpr: page.dpr, pic: picR(), keep: figure, keeps: [figure, ...(phone ? [26] : [26, 72, 118]).map(x => ({ x: gut + x, y: low, r: 34 }))], loosen }; // keeps: places of the figure and of the shape buttons on the first screen. On a phone the buttons are folded into one here. pic: from this radius on a cell shows its picture
  }

  /* ---------- one height for all three subjects ----------
     The section is as high as the subject that needs most, so nothing below it ever jumps. A subject that needs much less gets looser rows:
     its projects go further apart, most of all those that do not belong to it. They drift down to the end of the section. */
  const heights = new Map(), LOOSE = .15; // from this part of the window on, the free room is given to the rows
  const entry = id => { const key = [id, page.W, page.vh, page.bar].join(); let h = heights.get(key); if (!h) { if (heights.size > 30) heights.clear(); heights.set(key, h = { need: {} }); } return h; };
  const needs = (id, c) => { const h = entry(id), E = ENG[id]; if (h.need[c] === undefined) { const e = measure(c); h.need[c] = Math.ceil(E.need ? E.need(e) : E.layout(e).height); if (e.lat) h.parity = e.lat.parity; } return h; };
  function sizes(id = page.shape) { const h = entry(id); if (!h.all) { if (!ENG[id]) return { all: page.vh - page.bar, need: {} }; for (const c of CATS) needs(id, c.id); h.all = Math.max(...Object.values(h.need)); } if (id === page.shape && h.parity !== undefined) PATTERN.parity = h.parity; return h; } // parity: the triangles of the whole page point the same way as here
  /* While the page rests, the other subjects and the other shapes are calculated in small steps, so that the first click on them does not wait. An engine keeps its answers */
  function prepare() {
    const step = f => () => { f(); if (eng && eng.before && env) eng.before(nodes, env); }, warm = (id, c) => step(() => arrange(c, id, true)), mine = page.shape, jobs = CATS.filter(c => c.id !== active).map(c => warm(mine, c.id));
    for (const id in ENG) if (id !== mine) jobs.push(...CATS.map(c => step(() => needs(id, c.id))), warm(id, active)); PAGE.later('work', jobs);
  }
  /* list: cells {x, y, r, w}; extra: the room to give away; step: a cell may only move by a multiple of this. Returns the way down of every cell. Cells only move apart, so none can touch another one */
  function loosen(list, extra, { phone, keeps }, step = 1) {
    const by = list.map((_, i) => i).sort((a, b) => list[a].y - list[b].y || list[b].w - list[a].w), pull = c => phone ? 1 - .72 * smooth(.16, .3, c.w) : 1 - smooth(.3, .62, c.w), out = []; let sum = 0, at = 0, had = 0; by.forEach((i, k) => sum += k ? pull(list[i]) : 0); if (!sum) return list.map(() => 0);
    const under = (c, y) => keeps.some(q => Math.hypot(c.x - q.x, y - q.y) < c.r * .55 + q.r + 2);
    by.forEach((i, k) => { const c = list[i]; at += k ? pull(c) / sum * extra : 0; let d = Math.max(had, Math.floor(at / step) * step); if (d > 0) while (under(c, c.y + d) && d + step <= extra) d += step; out[i] = had = d; }); return out; // no name under the figure or the shape buttons
  }

  /* ---------- layout ---------- */
  function arrange(active, id = page.shape, warm) { // the exact places of one subject, in a section with the common height. warm: only so that the engine knows the answer
    const h = sizes(id), e = measure(active), E = ENG[id], free = h.all - h.need[active], fill = free > e.minH * LOOSE; e.tall = id === page.shape ? Math.max(h.all, s.height) : h.all; e.fill = fill ? h.all : 0; if (warm && E.warm) return E.warm(e); const L = E.layout(e);
    if (fill && !E.fills) { const list = e.projects.map(p => ({ ...L.items[p.id], w: p.w })), end = Math.max(...list.map(c => c.y + c.r)), d = loosen(list, h.all - 14 - end, e, e.lat ? e.lat.h : 1); e.projects.forEach((p, i) => L.items[p.id].y += d[i]); L.height = h.all; }
    e.H = L.height > e.minH + 1 ? L.height + (e.phone ? 76 : 96) : e.minH; e.canvasH = e.tall; return [e, L];
  }
  function layout(jump) {
    if (!ENG[page.shape]) return; let L; [env, L] = arrange(active); eng = ENG[page.shape]; org = page.shape === 'hexagons' ? Math.round(s.top / (2 * page.lat.h)) * 2 * page.lat.h : s.top; // triangles need their exact place on the lattice of the page
    const all = { ...L.items, ...L.cats }, go = jump || page.still; field.style.setProperty('--big', Math.max(1, Math.min(...Object.values(L.cats).map(c => c.r)) / 62).toFixed(3)); // names of the subjects grow with their cells on wide screens
    if (!pulls || go) pulls = env.pulls.map(p => ({ x: p.x, y: p.y, vx: 0, vy: 0 }));
    env.far = (x, y) => { let m = Infinity; for (const p of pulls) { const a = x - p.x, b = y - p.y, d = a * a + b * b; if (d < m) m = d; } return Math.sqrt(m); }; // distance to the nearest attractor point, also while the points travel
    for (const id in all) { const t = all[id], n = nodes[id] || (nodes[id] = { x: t.x, y: t.y, r: 0, vx: 0, vy: 0, vr: 0, hot: 0, heat: 0, cap: .44 });
      n.tx = t.x; n.ty = t.y; n.tr = t.r; n.extra = t; n.wait = go ? 0 : Math.min(.42, Math.hypot(t.x - env.attractor.x, t.y - env.attractor.y) / 3200);
      if (go) { n.x = t.x; n.y = t.y; n.r = t.r; n.vx = n.vy = n.vr = 0; n.cap = capOf(n, PROJECTS.find(q => q.id === id)); } }
    const lis = env.projects.map(p => PROJECTS.find(z => z.id === p.id).li), had = document.activeElement; // the reading order follows the sorting
    if (lis.some((li, i) => items.children[i] !== li)) { items.append(...lis); if (had !== document.activeElement && had.isConnected) had.focus({ preventScroll: true }); }
    pictures(); wake();
  }
  /* The large pictures come first. As long as nobody goes on to this section, only those of its first screen are loaded, after everything else */
  let coming = false; function pictures() {
    if (!env) return; const list = PROJECTS.filter(p => !p.asked).sort((a, b) => nodes[b.id].tr - nodes[a.id].tr), big = list.filter(p => nodes[p.id].tr >= picR());
    if (coming) { big.forEach(fetchPic); PAGE.later('pictures', list.filter(p => !p.asked).map(p => () => fetchPic(p))); } else if (loaded && !(navigator.connection || {}).saveData) PAGE.later('pictures', big.filter(p => nodes[p.id].ty < env.minH).map(p => () => fetchPic(p)));
  }
  const come = () => { if (!coming) { coming = true; pictures(); } };

  /* ---------- moving ---------- */
  const wake = () => PAGE.wake(s);
  function tick(dt) {
    let busy = false; if (!env) return false;
    for (const id in nodes) { const n = nodes[id];
      if (n.wait > 0) { n.wait -= dt; busy = true; } else {
        const K = 62, D = 14.2; // a soft spring, almost without overshoot
        for (let k = 0; k < 2; k++) { const h = dt / 2; n.vx += ((n.tx - n.x) * K - n.vx * D) * h; n.vy += ((n.ty - n.y) * K - n.vy * D) * h; n.vr += ((n.tr - n.r) * K - n.vr * D) * h; n.x += n.vx * h; n.y += n.vy * h; n.r += n.vr * h; }
        if (Math.abs(n.tx - n.x) + Math.abs(n.ty - n.y) + Math.abs(n.tr - n.r) > .15 || Math.abs(n.vx) + Math.abs(n.vy) + Math.abs(n.vr) > 1) busy = true; else { n.x = n.tx; n.y = n.ty; n.r = n.tr; }
      }
      const dh = n.hot - n.heat; if (Math.abs(dh) > .004 && !page.still) { n.heat += dh * Math.min(1, dt * 9); busy = true; } else n.heat = n.hot;
      const to = capOf(n, PROJECTS.find(q => q.id === id)), dc = to - n.cap; if (Math.abs(dc) > .002 && !page.still) { n.cap += dc * Math.min(1, dt * 9); busy = true; } else n.cap = to; }
    for (const p of PROJECTS) if (p.pic && p.show < 1) { p.show = Math.min(1, p.show + dt / .35); busy = true; }
    pulls.forEach((p, i) => { const q = env.pulls[i]; if (p.x === q.x && p.y === q.y) return; busy = true; for (let k = 0; k < 2; k++) { const h = dt / 2; p.vx += ((q.x - p.x) * 44 - p.vx * 12.6) * h; p.vy += ((q.y - p.y) * 44 - p.vy * 12.6) * h; p.x += p.vx * h; p.y += p.vy * h; } if (Math.abs(q.x - p.x) + Math.abs(q.y - p.y) < .3 && Math.abs(p.vx) + Math.abs(p.vy) < 3) { p.x = q.x; p.y = q.y; p.vx = p.vy = 0; } }); // the attractor travels to the new subject; for All it splits into three
    busy = invite(dt) || busy; if (eng.live) busy = eng.live(nodes, env, dt, page.still) || busy;
    resting = !busy; field.classList.toggle('moving', busy); if (!busy) { if (eng.before) eng.before(nodes, env); hits(); } return busy;
  }

  /* ---------- drawing ---------- */
  function paint(g, s) {
    const down = o => { if (!o) return null; if (!Array.isArray(o)) return { cx: o.cx, cy: o.cy + org, r: o.r }; const q = o.map(p => [p[0], p[1] + org]); q.round = o.round; return q; }, o = { y0: s.y0, y1: s.y1, calm: s.calm, pointer: s.pointer }; if (!env) return PATTERN.draw(g, { ...o, reach: 1 });
    if (eng.before) eng.before(nodes, env); g.imageSmoothingQuality = 'high'; const shape = {}, lit = {}; for (const id in nodes) shape[id] = down(eng.outline(id, nodes, env));
    for (const c of env.cats) { const n = nodes[c.id]; lit[c.id] = Math.max(c.on ? 0 : n.heat, n.glow || 0); shape[c.id] = swell(shape[c.id], n, 1 + .075 * lit[c.id]); }
    const holes = [], heat = []; for (const id in nodes) { const n = nodes[id]; if (n.r >= 1) holes.push({ o: shape[id], gap: eng.gap && eng.gap(n) }); if (n.heat > .01) heat.push({ x: n.x, y: n.y + org, r: n.r, k: n.heat }); }
    eng.field(g, nodes, env, { ...o, holes, heat, org, far: (x, y) => env.far(x, y - org), ripple: env.ripple && ((x, y) => env.ripple(x, y - org)) });
    const order = PROJECTS.map(p => p.id).sort((a, b) => nodes[a].heat - nodes[b].heat || nodes[a].r - nodes[b].r);
    for (const id of order) { const p = PROJECTS.find(q => q.id === id), n = nodes[id], o = shape[id]; if (!o || n.r < 1) continue;
      const a = smooth(picR() - 3, picR() + 3, n.r), b = PATTERN.box(o), w = b[2] - b[0], h = b[3] - b[1], s = Math.max(w, h) * 1.01, cx = b[0] + w / 2, cy = b[1] + h / 2;
      g.save(); g.beginPath(); trace(g, o); g.fillStyle = C.pale; g.fill();
      if (a > 0) { g.save(); g.clip(); const k = n.cap, z = s * (1 + .07 * n.heat), y = cy - s / 2 - s * (1 - k) * .13 - (z - s) * .35; if (p.pic) { g.globalAlpha = a * p.show; g.drawImage(pick(p.pic, z * page.dpr), cx - z / 2, y, z, z); }
        g.globalAlpha = a; g.fillStyle = C.accent; /* the ground of the name does not wait for the picture */ g.fillRect(b[0] - 2, n.y + org + n.r * k, w + 4, h); g.restore(); }
      g.beginPath(); trace(g, o); g.lineWidth = 1.5 + 2 * n.heat; g.strokeStyle = n.heat > .4 ? C.strong : C.accent; g.globalAlpha = Math.max(a, n.heat); g.stroke(); g.restore(); if (n.heat > .02 && p.el.matches(':focus-visible')) ring(g, o, n.heat); }
    for (const c of env.cats) { const n = nodes[c.id], l = lit[c.id], o = shape[c.id], y = n.y + org; if (!o) continue; const b = PATTERN.box(o), z = n.z = l * Math.max(n.x - b[0], b[2] - n.x, y - b[1], b[3] - y) * 1.16;
      if (l > .02) { g.beginPath(); trace(g, o); g.lineWidth = 13 * Math.min(1, l * 3); g.strokeStyle = C.paper; g.stroke(); } // a white edge keeps the lit cell apart from the pattern
      g.beginPath(); trace(g, o); g.fillStyle = c.on ? C.strong : C.paper; g.fill();
      if (z > .5) { g.save(); g.clip(); g.beginPath(); g.arc(n.x, y, z, 0, 7); g.fillStyle = C.accent; g.fill(); g.restore(); g.beginPath(); trace(g, o); } // the highlight grows from the middle
      g.lineWidth = 2 + l * 2; g.strokeStyle = c.on || n.heat > .5 ? C.strong : C.accent; g.stroke();
      if (n.heat > .02 && (c.on || document.activeElement === CATS.find(q => q.id === c.id).el)) ring(g, o, n.heat); }
    place();
  }
  const ring = (g, o, k) => { g.save(); g.beginPath(); trace(g, o); g.clip(); g.globalAlpha = k; g.lineWidth = 12; g.strokeStyle = C.paper; g.stroke(); g.lineWidth = 6; g.strokeStyle = C.strong; g.stroke(); g.restore(); }; // the keyboard is here: a dark line and a white one inside the edge
  function swell(o, n, k) { if (!o || k < 1.001) return o; if (!Array.isArray(o)) return { cx: o.cx, cy: o.cy, r: o.r * k }; const y = n.y + org, q = o.map(p => [n.x + (p[0] - n.x) * k, y + (p[1] - y) * k]); q.round = o.round; return q; }
  /* where the flat blue part with the name starts: 0 is the middle of the cell, 1 its lower edge. It is higher only where a line of text stands under the name */
  const capOf = (n, p) => page.phone ? p ? label(p.name, Math.max(n.tr, p.least || 36)).cap : .44 : n.tr >= LARGE ? .22 : .44;
  function place() {
    for (const p of PROJECTS) put(p.el, nodes[p.id], p); for (const c of CATS) { const n = nodes[c.id], z = (n.z || 0).toFixed(1); put(c.el, n); if (c._z !== z) { c.over.style.setProperty('--z', z + 'px'); c.el.style.setProperty('--k', (1 + .07 * Math.max(n.glow || 0, c.id === active ? 0 : n.heat)).toFixed(3)); c._z = z; } }
  }
  /* the pointer reacts to the drawn cell. While cells move, a circle is close enough */
  function hits() { for (const q of [...PROJECTS, ...CATS]) { const n = nodes[q.id], o = eng.outline(q.id, nodes, env), s = q.el.style; if (!Array.isArray(o)) { s.removeProperty('--hit'); s.removeProperty('--hw'); continue; }
    const m = Math.max(...o.map(a => Math.max(Math.abs(a[0] - n.x), Math.abs(a[1] - n.y)))); s.setProperty('--hw', (2 * m).toFixed(1) + 'px'); s.setProperty('--hit', 'polygon(' + o.map(a => (a[0] - n.x + m).toFixed(1) + 'px ' + (a[1] - n.y + m).toFixed(1) + 'px').join() + ')'); } }
  function put(el, n, p) { const w = Math.max(24, n.r * 2), k = Math.round(w), d = resting ? 0 : 1, y = n.y + org - s.top; el.style.transform = `translate(${(n.x - w / 2).toFixed(d)}px,${(y - w / 2).toFixed(d)}px)`; if (el._k !== k) { el.style.width = el.style.height = k + 'px'; el._k = k; }
    if (p) { const ph = env.phone, z = n.r < env.pic ? 's' : ph || n.r < LARGE || n.cap > .34 ? 'm' : 'l', f = (ph ? type(n.r) : Math.min(38, Math.max(14, n.r * .17))).toFixed(1), i = Math.min(18, Math.max(15, n.r * .078)).toFixed(1), half = ph ? 40 : Math.max(30, p.wide * 3.7), o = smooth(half * .7, half * .92, n.r).toFixed(2), t = Math.min(env.phone ? 13.5 : env.W < 1800 ? 14 : 16, Math.max(12, n.r * 3.3 / p.wide)).toFixed(1), c = (50 + n.cap * 50).toFixed(1); if (el.dataset.z !== z) el.dataset.z = z; const two = ph && label(p.name, n.tr).two; if (el._two !== two) el.classList.toggle('two', el._two = two); if (el._f !== f + i) { el.style.setProperty('--f', f + 'px'); el.style.setProperty('--g', i + 'px'); el._f = f + i; } if (z === 's' && el._s !== t) { el.style.setProperty('--s', t + 'px'); el._s = t; } if (el._o !== o) { el.style.opacity = o; el._o = o; } if (el._c !== c) { el.style.setProperty('--cap', c + '%'); el._c = c; } } }

  /* ---------- choosing ---------- */
  const press = () => { for (const c of CATS) for (const b of [c.el, c.dock]) b.setAttribute('aria-pressed', c.id === active); };
  function choose(id, used) { active = id; press(); layout(); if (used) { known = true; round = ROUNDS - 3; ask(9000); } live.textContent = (id === 'all' ? 'All projects' : 'Sorted by ' + CATS.find(c => c.id === id).label) + '. First: ' + env.projects.slice(0, 3).map(p => PROJECTS.find(q => q.id === p.id).name).join(', ') + '.'; }

  /* ---------- the three subjects invite: a highlight runs through them and a ripple through the pattern ----------
     Only while their row is on the screen. When a visitor arrives here for the first time it starts soon */
  const UP = .4, HOLD = .18, DOWN = .6, STEP = .55, WAVE = 1.3, ROUNDS = 8; // seconds; after ROUNDS without a visitor it rests until something happens. After a first click it comes back only three times, with longer breaks
  let T = -1, timer = 0, round = 0, known = false, quiet = false, shown = false, moved = 0;
  const ease = x => { x = Math.min(1, Math.max(0, x)); return x < .5 ? 4 * x * x * x : 1 - (2 - 2 * x) ** 3 / 2; }, hot = () => CATS.some(c => nodes[c.id].hot);
  const visible = () => { if (!env || !s.near) return false; const c = env.cats[0], y = org + c.y - scrollY; return y - c.r > page.bar - 6 && y + c.r < page.vh; };
  function ask(ms) { clearTimeout(timer); if (page.still || quiet || round >= ROUNDS) return; timer = setTimeout(() => { if (!visible()) return; if (document.hidden || READ.now || !resting || hot() || performance.now() - moved < 160) return ask(known ? 1500 : 250); round++; T = 0; wake(); }, ms); }
  function invite(dt) {
    if (T < 0) return false; T += dt; const rings = []; if (hot() || !visible()) T = Math.max(T, 9);
    CATS.forEach((c, i) => { const n = nodes[c.id], t = T - i * STEP; n.glow = T >= 9 ? Math.max(0, (n.glow || 0) - dt * 4) : t < UP + HOLD ? ease(t / UP) : 1 - ease((t - UP - HOLD) / DOWN); const u = (t - .1) / WAVE; if (T < 9 && u > 0 && u < 1) rings.push([n.x, n.y, n.r + 8 + 210 * (1 - (1 - u) ** 2), .85 * (1 - u) ** 1.3]); });
    env.ripple = rings.length ? (x, y) => { let v = 0; for (const [a, b, R, k] of rings) { const p = x - a, q = y - b; if (p > R + 72 || p < -R - 72 || q > R + 72 || q < -R - 72) continue; const d = (Math.sqrt(p * p + q * q) - R) / 30; if (d > -2.4 && d < 2.4) v = Math.max(v, k * Math.exp(-d * d)); } return v; } : null; // 0 to 1: how much the ripple swells the pattern at this point
    if (T >= 9 ? CATS.every(c => !nodes[c.id].glow) : T > 2 * STEP + UP + HOLD + DOWN && !rings.length) { T = -1; CATS.forEach(c => nodes[c.id].glow = 0); env.ripple = null; ask(known ? 9000 : 3000); } return true;
  }
  const back = () => { if (known) return; if (round >= ROUNDS) { round = 0; ask(1200); } else round = Math.min(round, 1); }; for (const e of ['pointermove', 'scroll', 'pointerdown', 'keydown']) addEventListener(e, back, { passive: true });

  /* once the row of subjects is out of sight, the same three subjects stay below the head bar, as long as this section fills most of the screen */
  function watchScroll() {
    moved = performance.now(); if (!env) return; const c = env.cats[0], on = org + c.y + c.r < scrollY + page.bar && s.top + s.height > scrollY + page.bar + (page.vh - page.bar) * .55; if (dock.classList.contains('on') !== on) dock.classList.toggle('on', on);
    const v = visible(); if (v !== shown) { shown = v; if (v) ask(known ? 4000 : round ? 1200 : 450); else clearTimeout(timer); } if (s.seen || scrollY > 8) come();
  }

  /* ---------- opening a project ---------- */
  /* the page itself is in page.js. Here: where a shape stands, and how the window in its outline grows */
  function hole(p) { const n = nodes[p.id], x = n.x, y = n.y + org - scrollY, o = eng.outline(p.id, nodes, env), far = Math.max(...[[0, 0], [1, 0], [0, 1], [1, 1]].map(c => Math.hypot(c[0] * innerWidth - x, c[1] * innerHeight - y)));
    if (!Array.isArray(o)) return [`circle(${Math.max(20, n.r)}px at ${x.toFixed(0)}px ${y.toFixed(0)}px)`, `circle(${Math.ceil(far)}px at ${x.toFixed(0)}px ${y.toFixed(0)}px)`];
    const k = far / Math.max(20, n.r) * 1.02, path = z => 'polygon(' + o.map(q => (x + (q[0] - n.x) * z).toFixed(0) + 'px ' + (y + (q[1] - n.y) * z).toFixed(0) + 'px').join() + ')'; return [path(1), path(k)]; }
  function from(p) { const n = nodes[p.id], up = org - scrollY, o = eng.outline(p.id, nodes, env), b = PATTERN.box(o), w = b[2] - b[0], h = b[3] - b[1], s = Math.max(w, h) * 1.01, z = s * (1 + .07 * n.heat); // the same numbers as in paint()
    return { pts: Array.isArray(o) ? o.map(q => [q[0], q[1] + up]) : Array.from({ length: 72 }, (_, i) => [o.cx + o.r * Math.cos(i / 36 * Math.PI), o.cy + up + o.r * Math.sin(i / 36 * Math.PI)]), box: [b[0] + w / 2 - z / 2, b[1] + h / 2 + up - s / 2 - s * (1 - n.cap) * .13 - (z - s) * .35, z], cap: n.y + up + n.r * n.cap, tone: p.pic && p.show ? pick(p.pic, z * page.dpr) : null }; }
  const way = { hole, from, next: p => { const l = env.projects.map(q => q.id), i = l.indexOf(p.id); return PROJECTS.find(q => q.id === l[(i + 1) % l.length]); },
    show: p => { const y = nodes[p.id].y + org - scrollY; if (y < page.bar + 40 || y > page.vh - 40) scrollTo({ top: nodes[p.id].y + org - page.vh * .5, behavior: 'instant' }); }, end: p => p.el.focus({ preventScroll: true }) };
  const openProject = p => READ.open(p, way);
  /* a project from anywhere: by its address, or by a link in an answer of the assistant. visit(id) */
  function visit(id) { const p = PROJECTS.find(q => q.id === id); if (!p) return false; if (READ.show(p)) return true; if (READ.busy) { setTimeout(() => visit(id), 120); return true; } const n = 40, wait = k => { if (!env || !nodes[id] || !eng) return k && setTimeout(() => wait(k - 1), 100); way.show(p); openProject(p); }; if (PAGE.now !== 'work') PAGE.go('work', { jump: true, focus: false, keep: true }); wait(n); return true; }
  PAGE.on('start', id => { if (id) { way.first = true; visit(id); PAGE.on('read', () => setTimeout(() => way.first = false)); } }); for (const p of PROJECTS) for (const e of ['pointerenter', 'pointerdown', 'focus']) p.el.addEventListener(e, () => READ.warm(p), { passive: true });
  addEventListener('keydown', e => { if (e.key === 'Enter' && e.repeat && el.contains(e.target)) e.preventDefault(); });

  /* ---------- the section ---------- */
  const s = PAGE.add('work', { size: () => sizes().all, layout: (_, how) => layout(how.jump), tick, paint });
  press(); PAGE.on('scroll', watchScroll); for (const n of ['size', 'shape', 'start']) PAGE.on(n, () => { shown = false; dock.style.top = page.bar + 10 + 'px'; watchScroll(); prepare(); });
  PAGE.on('engine', prepare); for (const n of ['hot', 'go']) PAGE.on(n, id => id === 'work' && come());
  const all = () => setTimeout(() => { loaded = true; pictures(); }, 200); if (document.readyState === 'complete') all(); else addEventListener('load', all);
  window.GRID = { visit, nodes, sizes, get env() { return env; }, get org() { return org; }, get active() { return active; }, get busy() { return !resting; }, choose, layout, quiet: () => { quiet = true; clearTimeout(timer); }, loud: () => { quiet = known = false; round = 0; ask(0); } }; // for tests
})();
