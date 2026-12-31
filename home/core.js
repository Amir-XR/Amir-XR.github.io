/* One page. Every section draws its own part of the page on its own canvas, but all in the coordinates of the whole page,
   so the small pattern runs through without a seam. See CONTRACT.md. */
(() => {
  'use strict';
  const root = document.documentElement, $ = q => document.querySelector(q), css = getComputedStyle(root), col = n => css.getPropertyValue(n).trim();
  const C = {}, NAMES = { accent: '--accent', strong: '--strong', dot: '--dot', grain: '--grain', press: '--press', pale: '--paper-3', paper: '--paper', ink: '--ink' }, dye = () => { for (const k in NAMES) C[k] = col(NAMES[k]); }; dye(); // the colours for the canvases, from style.css
  const reduce = matchMedia('(prefers-reduced-motion: reduce)'), touch = matchMedia('(pointer: coarse)'), SHAPES = ['bubbles', 'hexagons', 'cells'];
  let kept = ''; try { kept = localStorage.getItem('work-shape') || ''; } catch (e) {}
  const env = { colors: C, get dark() { return root.dataset.theme === 'dark'; }, shape: SHAPES.includes(kept) ? kept : 'bubbles', W: 0, vh: 0, phone: false, gut: 0, head: 0, bar: 0, quiet: 0, H: 0, dpr: 1, get still() { return reduce.matches; }, get touch() { return touch.matches; } };
  const list = [], ears = {}, page = $('#page'), inks = $('#inks'), head = $('header'), me = $('header .me'), menu = $('header nav');
  const on = (name, f) => (ears[name] = ears[name] || []).push(f), tell = (name, ...a) => (ears[name] || []).forEach(f => f(...a));
  let raf = 0, last = 0, now = 'about', begun = false, pointer = null, moved = 0;

  function add(id, part) { const ink = Object.assign(document.createElement('canvas'), { className: 'ink' }); ink.setAttribute('aria-hidden', 'true'); inks.append(ink);
    const s = { id, part, el: document.getElementById(id), ink, g: ink.getContext('2d'), top: 0, height: 0, y0: 0, y1: 0, near: false, seen: false, stale: true, busy: false, pointer: null }; list.push(s); return s; }
  const find = id => list.find(s => s.id === id);

  /* ---------- places ----------
     About starts at the top of the page, below the head bar that lies over it. Every other section starts on a full period of the lattice.
     Between two sections lies the quiet zone. Its middle is the seam between their two canvases.
     On a phone the head bar has two rows. After About the row with the name slides away: head is the whole height, bar what stays. All sections after About count with bar. */
  function lattice(shape = env.shape) { const { W, phone } = env; if (shape !== 'hexagons') { const s = phone ? 17 : 20; return { s, h: s * Math.sqrt(3) / 2 }; } const k = phone ? Math.max(10, Math.floor(W / 29.6)) : Math.round(W / 35.15), u = W / k / 2; return { k, K: 2 * k, u, s: 2 * u, h: u * Math.sqrt(3) }; }
  /* the small assistant at the lower right: half his size, and his distance from the right and from the lower edge of the window. The assistant and the sections use the same numbers */
  const figure = () => env.phone ? { r: Math.min(46, Math.max(37, env.W * .1)), side: 10, foot: 10 } : { r: Math.min(62, Math.max(50, env.W * .037)), side: Math.max(20, env.gut), foot: 20 };
  function measure() { env.W = root.clientWidth; env.vh = innerHeight; env.phone = env.W < 700; env.gut = Math.min(36, Math.max(16, env.W * .024)); env.head = head.offsetHeight; const row = menu.offsetTop - me.offsetTop; env.bar = env.head - (row > 20 ? row : 0); root.style.setProperty('--away', env.bar - env.head + 'px'); root.style.setProperty('--bar', env.bar + 'px'); env.dpr = Math.min(2, devicePixelRatio || 1); env.quiet = Math.round(Math.min(230, Math.max(110, env.vh * .2))); env.lat = lattice(); }
  function place() {
    let y = 0; const p = 2 * env.lat.h;
    list.forEach((s, i) => { s.top = i ? Math.round(Math.ceil((y + env.quiet) / p) * p) : 0; s.height = Math.ceil(s.part.size ? s.part.size(env, s) : Math.max(env.vh, s.el.scrollHeight)); y = s.top + s.height; });
    list.forEach((s, i) => { const a = list[i - 1], b = list[i + 1]; s.y0 = a ? Math.round((a.top + a.height + s.top) / 2) : 0; s.y1 = b ? Math.round((s.top + s.height + b.top) / 2) : s.top + s.height; s.el.style.top = s.top + 'px'; s.el.style.height = s.height + 'px'; });
    env.H = y; page.style.height = y + 'px';
  }
  /* 0 in the middle of a quiet zone, 1 inside the section: how strongly the attractor points may pull here */
  function calm(s) { const i = list.indexOf(s), a = i ? s.top - s.y0 : 0, b = i < list.length - 1 ? s.y1 - s.top - s.height : 0, f = (d, m) => { const x = Math.min(1, Math.max(0, d / (m * 1.5))); return x * x * (3 - 2 * x); }; return y => (a ? f(y - s.y0, a) : 1) * (b ? f(s.y1 - y, b) : 1); }

  /* ---------- which sections are near the screen ---------- */
  function look(jump) {
    const y = scrollY, v = env.vh;
    for (const s of list) {
      s.seen = s.y1 > y && s.y0 < y + v; const near = s.y1 > y - v * .6 && s.y0 < y + v * 1.6;
      if (near) { const w = Math.round(env.W * env.dpr), h = Math.round((s.y1 - s.y0) * env.dpr), fresh = s.ink.width !== w || s.ink.height !== h;
        if (fresh) { s.ink.width = w; s.ink.height = h; Object.assign(s.ink.style, { top: s.y0 + 'px', width: env.W + 'px', height: s.y1 - s.y0 + 'px' }); }
        if (s.at !== s.y0) s.ink.style.top = (s.at = s.y0) + 'px'; // a section above became higher or lower: the canvas goes along
        if (s.stale) { s.stale = false; s.calm = calm(s); s.part.layout && s.part.layout(s, { jump: true, why: 'size' }); }
        if (fresh || !s.near || jump) { s.near = true; wake(s); if (fresh || jump) paint(s); } }
      else if (s.near) { s.near = s.busy = false; }
      if (!near && s.ink.width && (s.y1 < y - v || s.y0 > y + v * 2)) s.ink.width = s.ink.height = 0; // its memory is free again
    }
    const end = y + v > env.H - 4, c = end ? list[list.length - 1] : [...list].reverse().find(s => s.top - env.bar - v * .35 <= y) || list[0];
    if (c.id !== now || jump) { now = c.id; head.classList.toggle('past', c !== list[0]); head.querySelectorAll('nav a').forEach(a => a.dataset.id === now ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); tell('section', now); }
  }
  /* the place of the visitor: the section, and how far down in it. It stays right when sizes change */
  const edge = c => c === list[0] ? 0 : env.bar, spot = () => { const c = [...list].reverse().find(s => s.top <= scrollY + env.bar) || list[0]; return { id: c.id, f: (scrollY + edge(c) - c.top) / Math.max(1, c.height) }; }, topOf = p => { const c = find(p.id); return c ? Math.max(0, c.top - edge(c) + p.f * c.height) : 0; };
  function build(why) { // new window size or new shape: keep the visitor at the same place of the same section
    if (!begun) return; // start() measures everything itself. Earlier, the shapes may still be missing: Work would stay empty
    const at = spot(); if (why === 'size') measure(); else env.lat = lattice(); place(); if (begun) scrollTo({ top: topOf(at), behavior: 'instant' });
    for (const s of list) { s.calm = calm(s); if (why === 'size' || !s.near) s.stale = true; else s.part.layout && s.part.layout(s, { jump: env.still, why }); }
    tell(why); look(true);
  }

  /* ---------- moving and drawing: only sections near the screen, only while something moves ---------- */
  function wake(s) { s = typeof s === 'string' ? find(s) : s; if (s) s.busy = true; else list.forEach(q => { if (q.near) q.busy = true; }); if (!raf && begun) { last = 0; raf = requestAnimationFrame(tick); } }
  function paint(s, t) { const { g, ink } = s; if (!ink.width) return; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, ink.width, ink.height); g.setTransform(env.dpr, 0, 0, env.dpr, 0, -s.y0 * env.dpr); s.part.paint && s.part.paint(g, s, t || performance.now()); }
  function tick(t) {
    raf = 0; const dt = Math.min(.034, last ? (t - last) / 1000 : .016); last = t; let more = false;
    if (pointer) { const d = pointer.to - pointer.a; if (Math.abs(d) > .01) { pointer.a += d * Math.min(1, dt * 7); more = true; } else { pointer.a = pointer.to; if (!pointer.a) pointer = null; } }
    for (const s of list) { const p = pointer && pointer.y > s.y0 - 170 && pointer.y < s.y1 + 170 ? pointer : null, had = s.pointer; s.pointer = p; if (!s.near || !s.busy && !(p && more) && !(had && !p)) continue;
      s.busy = false; const b = s.part.tick ? s.part.tick(dt, s, t) : false; if (b) s.busy = true; if (s.y1 > scrollY - 80 && s.y0 < scrollY + env.vh + 80 || !s.busy) paint(s, t); if (s.busy) more = true; }
    if (more) { if (!raf) raf = requestAnimationFrame(tick); } else if (!raf) last = 0;
  }

  /* ---------- the menu and the back button ----------
     Every section that somebody chooses in the menu is one step in the history, and so is a page over the page (an opened project, the assistant on a phone):
     the back button closes it. When it is closed in another way, its step is taken back. */
  function go(id, how = {}) { const s = find(id); if (!s) return; if (how.keep && id !== (location.hash.slice(1) || list[0].id)) try { history.replaceState({ at: spot() }, ''); history.pushState(null, '', '#' + id); } catch (e) {}
    scrollTo({ top: how.at ? topOf(how.at) : Math.max(0, s.top - (s === list[0] ? s.top : env.bar)), behavior: how.jump || reduce.matches ? 'instant' : 'smooth' }); if (how.focus !== false) s.el.focus({ preventScroll: true }); tell('go', id); }
  document.addEventListener('click', e => { const a = e.target.closest('a[data-id]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); go(a.dataset.id, { keep: true }); });
  /* what lies over the page, the newest last: an opened project, and on a phone the assistant, alone or over the project. Each has its own step in the history. steps: how many of them the history holds, back: they are just being taken back */
  const over = [], alive = () => over.filter(l => !l.gone); let locked = [], steps = 0, back = false, queue = [];
  function match() { if (back) return; const l = alive(); try { if (steps < l.length) { if (!steps) history.replaceState({ at: spot() }, ''); while (steps < l.length) { steps++; history.pushState({ over: steps }, '', l[steps - 1].hash || undefined); } } else if (steps > l.length) { back = true; const n = l.length - steps; steps = l.length; history.go(n); } } catch (e) { steps = 0; back = false; } }
  addEventListener('popstate', e => {
    if (back) { back = false; match(); if (!back) queue.splice(0).forEach(f => f()); return; }
    const { at, over: n = 0 } = e.state || {}, l = alive(), had = steps; steps = Math.min(n, l.length); if (steps < l.length) { l.slice(steps).reverse().forEach(q => { q.gone = true; q.close(); }); return; }
    if (!n) return go(at ? at.id : location.hash.slice(1) || list[0].id, { at }); if (n > had) { back = true; history.go(had - n); } }); // forward again to something that is closed: stay
  const after = f => back ? queue.push(f) : f(); // when no step of the history is being taken back any more
  /* everything else is out of reach while something lies over the page. close: what the back button does then. free: elements that stay usable, hash: its address */
  function lock(el, close, { hash = '', free = [] } = {}) { over.push({ el, close, hash, free }); shield(); match(); }
  function unlock(el) { const i = over.findIndex(l => l.el === el); if (i < 0) return; over.splice(i, 1); shield(); match(); }
  function readdress(el, hash) { const l = over.find(q => q.el === el); if (!l) return; l.hash = hash; if (steps === over.indexOf(l) + 1 && !back) try { history.replaceState(history.state, '', hash); } catch (e) {} } // another project in the same page
  function shield() {
    const l = over[over.length - 1]; locked.forEach(e => e.inert = false); locked = l ? [...document.body.children].filter(e => e !== l.el && !e.contains(l.el) && !l.free.includes(e) && !/^(SCRIPT|STYLE)$/.test(e.tagName)) : []; locked.forEach(e => e.inert = true);
    if (!l) root.style.scrollbarGutter = ''; else if (over.length === 1 && innerWidth > root.clientWidth) root.style.scrollbarGutter = 'stable'; /* the room of a visible scrollbar stays, so nothing shifts */ root.style.overflow = l ? 'hidden' : ''; }
  head.querySelectorAll('nav a').forEach(a => { const f = v => () => tell('hot', v ? a.dataset.id : null); a.addEventListener('pointerenter', e => e.pointerType === 'mouse' && f(1)()); a.addEventListener('pointerleave', f(0)); a.addEventListener('focus', () => a.matches(':focus-visible') && f(1)()); a.addEventListener('blur', f(0)); });

  /* ---------- light and dark ----------
     The page starts light. The choice of the visitor is kept. The new colours open as a circle from the button. on('theme'): everything that keeps colours of its own */
  const lamps = [], tint = $('meta[name=theme-color]'), SUN = '<circle cx="13" cy="13" r="4.6"/>' + Array.from({ length: 8 }, (_, i) => `<circle class="o" cx="${(13 + 9.3 * Math.cos(i * Math.PI / 4)).toFixed(2)}" cy="${(13 + 9.3 * Math.sin(i * Math.PI / 4)).toFixed(2)}" r="1.45"/>`).join(''), MOON = '<path d="M21.500 15.200A9 9 0 1 1 10.800 4.500 7.200 7.200 0 0 0 21.500 15.200z"/>';
  const label = () => { const t = 'Switch to ' + (env.dark ? 'light' : 'dark') + ' mode'; for (const b of lamps) { b.innerHTML = `<svg viewBox="0 0 26 26" aria-hidden="true">${env.dark ? SUN : MOON}</svg>`; b.title = t; b.setAttribute('aria-label', t); } tint.content = C.paper; };
  function dress(t) { root.dataset.theme = t; try { localStorage.setItem('mode', t); } catch (e) {} dye(); label(); tell('theme', t); list.forEach(s => s.near && paint(s)); }
  function lamp(b) { lamps.push(b); label(); b.onclick = () => { const t = env.dark ? 'light' : 'dark'; if (!document.startViewTransition || reduce.matches) return dress(t); const q = b.getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2, R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    document.startViewTransition(() => dress(t)).ready.then(() => root.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${R}px at ${x}px ${y}px)`] }, { duration: 620, easing: 'cubic-bezier(.45,0,.2,1)', pseudoElement: '::view-transition-new(root)' }), () => {}); }; return b; }
  lamp($('#theme')); // an opened project has a second one: page.js

  /* ---------- the three shapes: one switch for the whole page ---------- */
  const ICON = { bubbles: '<circle cx="9" cy="10.5" r="6.5"/><circle cx="19.5" cy="7" r="3.2"/><circle cx="18" cy="17.5" r="5"/>', hexagons: '<path d="M9 2.5l6 3.4v6.9l-6 3.4-6-3.4V5.900z"/><path d="M18.600 12.200l4.600 2.600v5.300l-4.600 2.600-4.600-2.600v-5.300z"/>', cells: '<path d="M4 3h18v20H4z"/><path d="M4 12l6-1.500 4-7.500M10 10.500l4 6 8-3.500M14 16.500L12 23"/>' }, NAME = { bubbles: 'Bubbles', hexagons: 'Hexagons', cells: 'Cells' };
  const box = $('#shapes'), press = id => document.querySelectorAll('#shapes button').forEach(b => b.setAttribute('aria-pressed', b.dataset.shape === id)); let want = env.shape;
  /* the way a shape places the projects is a file of its own (home/engines/). At the start only the one that is needed is loaded, the others follow when the page rests */
  const engines = {}, engine = id => engines[id] || (engines[id] = new Promise((ok, no) => { if ((window.ENGINES || {})[id]) return ok(); const e = document.createElement('script'); e.src = 'home/engines/' + id + '.js?v=226d19f8'; e.onload = ok; e.onerror = () => { delete engines[id]; e.remove(); no(); }; document.head.append(e); }));
  const turn = id => { env.shape = id; try { localStorage.setItem('work-shape', id); } catch (e) {} build('shape'); };
  for (const id of SHAPES) { const b = Object.assign(document.createElement('button'), { type: 'button', title: 'Show the page in ' + NAME[id].toLowerCase(), innerHTML: `<svg viewBox="0 0 26 26" aria-hidden="true">${ICON[id]}</svg>` }); b.dataset.shape = id; b.setAttribute('aria-label', NAME[id]);
    b.onclick = () => { if (id === want && box.classList.contains('fold')) return unfold(3000); if (folds()) unfold(700); if (id === want) return; press(want = id); if ((window.ENGINES || {})[id]) turn(id); else engine(id).then(() => want === id && turn(id), () => { if (want === id) press(want = env.shape); }); }; box.append(b); }
  /* On phones and upright windows the text runs under this switch. After About it folds to the shape of now, and when the page stands still and words lie under it, it steps aside
     to the edge of the window, where only the margin of the text is. A tap opens it, and after a choice or three seconds it folds again */
  let open = 0, words = false, was = ''; const folds = () => env.phone || env.W < env.vh * 1.02;
  const passing = () => { const a = env.gut, b = innerHeight - (env.phone ? 14 : 20); for (const e of document.querySelectorAll('.intro, .lead, .texts article.on, h2:not(.vh)')) { const r = e.getBoundingClientRect(); if (r.top < b + 26 && r.bottom > b - 76 && r.left < a + 150 && r.right > a) return true; } return false; }; // a text of the page lies under the switch
  function fold() { const over = passing(), f = (over || folds() && scrollY > env.vh * .5) && !open && !box.querySelector(':focus-visible'); if (!f) words = false; const key = [f, words, over, folds(), want].join(); if (key === was) return; was = key; box.classList.toggle('fold', f); box.classList.toggle('aside', f && (words || over));
    box.querySelectorAll('button').forEach(b => { if ((folds() || f) && b.dataset.shape === want) b.setAttribute('aria-expanded', !f); else b.removeAttribute('aria-expanded'); }); }
  function unfold(ms) { clearTimeout(open); open = setTimeout(() => { open = 0; fold(); rest(420); }, ms); fold(); }
  box.addEventListener('focusin', fold); box.addEventListener('focusout', () => setTimeout(() => { fold(); rest(420); }));
  let still = 0; const rest = ms => { clearTimeout(still); still = setTimeout(() => { if (!box.classList.contains('fold')) return; words = under({ left: env.gut, top: innerHeight - (env.phone ? 62 : 68), right: env.gut + 48, bottom: innerHeight - (env.phone ? 14 : 20) }); fold(); }, ms); };
  function under(r) { // is there a word of the page under this place of the window?
    const seen = new Set(); for (const x of [0, .5, 1]) for (const y of [0, .33, .67, 1]) for (const e of document.elementsFromPoint(r.left + (r.right - r.left) * x, r.top + (r.bottom - r.top) * y)) if (page.contains(e)) seen.add(e.closest('a, button') || e);
    const q = document.createRange(), read = (e, all) => [...e.childNodes].some(n => { if (n.nodeType !== 3) return all && n.nodeType === 1 && read(n, all); if (!n.data.trim()) return false; q.selectNodeContents(n); return [...q.getClientRects()].some(b => b.right > r.left - 4 && b.left < r.right + 4 && b.bottom > r.top - 2 && b.top < r.bottom + 2); }); return [...seen].some(e => read(e, e.matches('a, button'))); }
  on('scroll', () => { fold(); rest(420); }); on('size', () => { fold(); rest(700); }); on('shape', () => { fold(); rest(1300); }); addEventListener('click', () => rest(900));

  /* ---------- pointer, scrolling, window ---------- */
  addEventListener('pointermove', e => { moved = performance.now(); if (e.pointerType !== 'mouse' || reduce.matches) return; pointer = { x: e.clientX, y: e.clientY + scrollY, cy: e.clientY, a: pointer ? pointer.a : 0, to: 1 }; for (const s of list) if (s.near && pointer.y > s.y0 - 170 && pointer.y < s.y1 + 170) wake(s); }, { passive: true });
  root.addEventListener('pointerleave', () => { if (pointer) { pointer.to = 0; wake(); } });
  addEventListener('scroll', () => { moved = performance.now(); if (!begun) return; look(); if (pointer) pointer.y = pointer.cy + scrollY; tell('scroll', scrollY); }, { passive: true });
  let rz = 0; addEventListener('resize', () => { if (!begun || root.clientWidth === env.W && touch.matches && Math.abs(innerHeight - env.vh) < 130) return; clearTimeout(rz); rz = setTimeout(() => build('size'), 120); }); // the moving address bar of a phone changes nothing
  document.addEventListener('visibilitychange', () => { if (!document.hidden && begun) wake(); });

  /* ---------- work that can wait ----------
     later(who, jobs): small jobs, one after the other, only while nothing moves and nobody scrolls or points. New jobs of the same section replace its old ones */
  let waiting = [], due = 0; const soon = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 2000 }) : f => setTimeout(f, 60);
  function next() { due = 0; if (!waiting.length) return; if (raf || document.hidden || performance.now() - moved < 350) { due = setTimeout(() => soon(next), 200); return; } const t = performance.now(); do waiting.shift().job(); while (waiting.length && performance.now() - t < 5); if (waiting.length) { due = 1; soon(next); } }
  function later(who, jobs) { waiting = waiting.filter(w => w.who !== who).concat(jobs.map(job => ({ who, job }))); if (!due && waiting.length) { due = 1; soon(next); } }

  /* ---------- small tools for all sections ---------- */
  const clamp = (a, x, b) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { x = clamp(0, (x - a) / (b - a), 1); return x * x * (3 - 2 * x); };
  /* an outline is {cx, cy, r} for a circle or an array of [x, y] with an optional .round radius for the corners */
  function trace(g, o) { if (!Array.isArray(o)) { g.moveTo(o.cx + Math.max(0, o.r), o.cy); g.arc(o.cx, o.cy, Math.max(0, o.r), 0, 6.2832); return; }
    const n = o.length, R = o.round || 0; if (!R) { o.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); return; }
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], m = mid(o[n - 1], o[0]); g.moveTo(m[0], m[1]);
    for (let i = 0; i < n; i++) { const p = o[i], q = mid(p, o[(i + 1) % n]), z = mid(o[(i + n - 1) % n], p), r = Math.min(R, Math.hypot(q[0] - p[0], q[1] - p[1]) * .98, Math.hypot(z[0] - p[0], z[1] - p[1]) * .98); g.arcTo(p[0], p[1], q[0], q[1], r); g.lineTo(q[0], q[1]); } g.closePath(); }
  /* the soft spring of the whole site: spring(node, 'x', target, dt) moves node.x with the speed node.vx. True while it moves */
  function spring(n, k, to, dt, K = 62, D = 14.2) { const v = 'v' + k; if (reduce.matches) { n[k] = to; n[v] = 0; return false; } for (let i = 0; i < 2; i++) { const h = dt / 2; n[v] = (n[v] || 0) + ((to - n[k]) * K - (n[v] || 0) * D) * h; n[k] += n[v] * h; } if (Math.abs(to - n[k]) < .05 && Math.abs(n[v]) < .4) { n[k] = to; n[v] = 0; return false; } return true; }

  function start() {
    document.querySelectorAll('#page>section').forEach((e, i) => { if (find(e.id)) return; add(e.id, {}); list.splice(i, 0, list.pop()); }); // a file that did not arrive: its section keeps its place and stays readable
    measure(); place(); root.classList.add('ready'); begun = true; press(want); let y = 0; const id = location.hash.slice(1), nav = (performance.getEntriesByType('navigation')[0] || {}).type; try { history.scrollRestoration = 'manual'; if (nav === 'reload' || nav === 'back_forward') y = +sessionStorage.getItem('one-y') || 0; } catch (e) {}
    const direct = (window.PROJECTS || []).find(p => p.id === id); if (direct) try { if (((history.state || {}).over || 0) > 0) steps = 1; else history.replaceState(null, '', '#work'); } catch (e) {} // the address of a project: work.js opens it
    list.forEach(s => s.calm = calm(s)); tell('size'); if (y) scrollTo(0, y); else if (find(id) || direct) go(direct ? 'work' : id, { jump: true, focus: false }); look(true); tell('start', direct && direct.id); later('engines', SHAPES.filter(n => n !== env.shape).map(n => () => engine(n).then(() => tell('engine', n), () => {})));
  }
  addEventListener('pagehide', () => { try { sessionStorage.setItem('one-y', scrollY); } catch (e) {} });
  window.PAGE = { env, figure, list, add, find, on, tell, wake, go, lock, unlock, readdress, lamp, after, later, lattice, trace, spring, smooth, clamp, slot: null, get now() { return now; }, get busy() { return !!raf; }, get pointer() { return pointer; }, build };
  engine(env.shape).catch(() => {});
  addEventListener('DOMContentLoaded', () => {
    let done = false; const once = () => { if (!done) { done = true; start(); } }, f = document.fonts, type = f && f.load ? Promise.race([Promise.all([f.load('700 40px "Familjen Grotesk"'), f.load('400 17px "Familjen Grotesk"')]).catch(() => {}), new Promise(ok => setTimeout(ok, 1400))]) : null;
    const other = () => { const n = SHAPES.find(n => (window.ENGINES || {})[n]); if (n) env.shape = want = n; }; // the wanted shape did not arrive: show another one
    const has = engine(env.shape).catch(() => Promise.all(SHAPES.map(n => engine(n).catch(() => {}))).then(other)); Promise.all([type, has]).then(once, once); });
})();
