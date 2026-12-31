/* An opened project. The shape that somebody chooses grows into the page, and its picture travels to its place in the large picture of the page. Closing goes the same way back.
   READ.open(project, way): way.from(p) = where the shape stands now: {pts: outline, box: [x, y, side] of its picture, cap: y of its blue ground}, way.hole(p) = [start, end] of the opening, way.next(p) = the project that follows, way.show(p) = brings the shape into the window, way.end(p) = after closing */
(() => {
  const make = (t, a = {}, ...c) => { const e = Object.assign(document.createElement(t), a); e.append(...c); return e; }, still = matchMedia('(prefers-reduced-motion:reduce)');
  const close = make('button', { type: 'button', id: 'closeBtn', innerHTML: '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M15 9H3M8 4L3 9l5 5"/></svg>Work', onclick: shutPage }); close.setAttribute('aria-label', 'Back to all work');
  const name = make('h2', { id: 'openName' }), line = make('p', { id: 'openLine' }), facts = make('dl', { className: 'facts' }), hero = make('div', { className: 'hero' }), toc = make('nav', { className: 'toc' }), body = make('div', { className: 'body' }), next = make('div', { className: 'next' });
  toc.setAttribute('aria-label', 'On this page');
  const O = make('section', { id: 'open', hidden: true, tabIndex: -1 }, close, PAGE.lamp(make('button', { type: 'button', className: 'lamp' })), make('div', { className: 'top' }, name, line, facts), hero, make('div', { className: 'cols' }, toc, body), next); for (const [k, v] of [['role', 'dialog'], ['aria-labelledby', 'openName']]) O.setAttribute(k, v); document.body.append(O);
  let now = null, way = null, leaving = false, fly = null, watch = null, run = 0;

  /* the text of a project is a file of its own (home/pages/), loaded when somebody points at its shape or opens it */
  const files = {}, load = id => files[id] || (files[id] = new Promise((ok, no) => { const e = make('script', { src: 'home/pages/' + id + '.js?v=a0796590', onload: () => ok(PAGES[id]), onerror: () => { delete files[id]; e.remove(); no(); } }); document.head.append(e); }));
  const large = id => 'home/pages/' + id + (HEADS[id].two && PAGE.env.dark ? '/00-dark.webp' : '/00.webp'), warm = p => { load(p.id).catch(() => {}); if (HEADS[p.id] && !p.big) { p.big = new Image(); p.big.src = large(p.id); } };

  function fill(p) {
    const h = HEADS[p.id], mine = ++run; now = p; name.textContent = p.name; line.textContent = /[.?!]$/.test(p.line) ? p.line : p.line + '.'; facts.replaceChildren(...h.facts.map(f => make('div', {}, make('dt', { textContent: f[0] }), make('dd', { textContent: f[1] })))); facts.hidden = !h.facts.length;
    hero.style.aspectRatio = Math.max(1.5, Math.min(2.1, h.w / h.h)); warm(p); const i = p.big; i.alt = h.alt; hero.replaceChildren(i);
    toc.replaceChildren(); body.replaceChildren(); if (watch) watch.disconnect(); next.hidden = true;
    const put = d => { if (mine !== run) return; body.innerHTML = d.html; parts(d.toc); body.querySelectorAll('[data-strip]').forEach(strip); body.querySelectorAll('[data-film]').forEach(film); const t = body.querySelector('[data-play]'); if (t) play(p.id, t); follow(p); };
    load(p.id).then(put, () => { if (mine === run) { body.innerHTML = '<p>The text did not load. ' + (p.url ? '<a href="' + p.url + '" target="_blank" rel="noopener">Open the page that is online today</a>' : '') + '</p>'; follow(p); } });
  }
  function follow(p) { const n = way.next(p); next.hidden = false; const b = make('button', { type: 'button', className: 'to', onclick: () => turn(n) }, make('small', { textContent: 'Next project' }), n.name); next.replaceChildren(b, make('button', { type: 'button', textContent: 'Back to all work', onclick: shutPage })); }
  function parts(list) {
    if (list.length < 3) return; const links = list.map(([id, t]) => make('a', { href: '#' + id, textContent: t, onclick: e => { e.preventDefault(); const h = document.getElementById(id); h.scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth' }); h.focus({ preventScroll: true }); } })); toc.append(make('ol', {}, ...links.map(a => make('li', {}, a))));
    const heads = list.map(l => document.getElementById(l[0])), mark = () => { let k = -1; heads.forEach((h, i) => { if (h.getBoundingClientRect().top < innerHeight * .4) k = i; }); links.forEach((a, i) => i === k ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); };
    watch = new IntersectionObserver(mark, { root: O, rootMargin: '0px 0px -60% 0px' }); heads.forEach(h => watch.observe(h)); mark();
  }
  function strip(f) { const ol = f.querySelector('ol'), li = [...ol.children], at = f.querySelector('[data-at]'), act = f.querySelector('.row [data-act]'), [a, b] = f.querySelectorAll('button'); let k = 0;
    const show = () => { k = Math.max(0, Math.min(li.length - 1, Math.round(ol.scrollLeft / (li[1].offsetLeft - li[0].offsetLeft || 1)))); at.textContent = k + 1 + ' / ' + li.length; act.textContent = li[k].dataset.act; a.disabled = !k; b.disabled = k === li.length - 1; }, to = d => ol.scrollTo({ left: li[Math.max(0, Math.min(li.length - 1, k + d))].offsetLeft - li[0].offsetLeft, behavior: still.matches ? 'auto' : 'smooth' });
    a.onclick = () => to(-1); b.onclick = () => to(1); ol.addEventListener('scroll', show, { passive: true }); ol.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); to(e.key === 'ArrowRight' ? 1 : -1); } }); show(); }

  /* a film: first only a picture of it with a button. The player of Google Drive is large, so it comes when somebody presses the button, and starts by itself.
     Safari never lets a film in a frame start by itself: there the player comes when the film is nearly in view, and shows its own button. One film at a time. */
  const safari = /AppleWebKit/.test(navigator.userAgent) && !/Chrome\//.test(navigator.userAgent), films = () => [...body.querySelectorAll('.film iframe')];
  const only = i => { films().forEach(o => { if (o !== i) { o.parentNode.querySelector('button').hidden = false; o.remove(); } }); PAGE.tell('film'); };
  function film(f) { const b = f.querySelector('button');
    const player = () => { const old = f.querySelector('iframe'); if (old) return old; const i = make('iframe', { src: 'https://drive.google.com/file/d/' + f.dataset.film + '/preview' + (safari ? '' : '?autoplay=1'), title: f.dataset.name, allow: 'autoplay; fullscreen; encrypted-media', allowFullscreen: true });
      if (safari) { i.className = 'soon'; i.onload = () => setTimeout(() => { i.className = ''; b.hidden = true; }, 700); } else b.hidden = true; f.prepend(i); return i; };
    b.onclick = () => { const i = player(); only(i); i.focus({ preventScroll: true }); };
    if (safari) { const near = new IntersectionObserver(l => { if (l.some(e => e.isIntersecting)) { near.disconnect(); if (f.isConnected) player(); } }, { root: O, rootMargin: '300px 0px' }); near.observe(f); } }
  /* a press inside a player: the page only learns that it lost the focus, and nothing at all when it goes from one player to the next */
  let on = null, ask = 0; const pressed = () => { const i = document.activeElement; if (i !== on && films().includes(i)) only(on = i); };
  addEventListener('blur', () => { setTimeout(pressed); clearInterval(ask); if (films().length) ask = setInterval(() => films().length ? pressed() : clearInterval(ask), 400); }); addEventListener('focus', () => { on = null; clearInterval(ask); });

  /* a part of a page that the visitor can use: pages/<id>/play.js */
  const play = (id, e) => { const go = () => e.isConnected && PLAY[id](e); if ((window.PLAY || {})[id]) return go(); document.head.append(make('script', { src: 'home/pages/' + id + '/play.js?v=a0796590', onload: go, onerror: () => { const s = document.getElementById('s1'); if (s && e.isConnected) e.remove(); } })); };

  /* ---------- the way in and out ---------- */
  function place(p) { // where the square of the grid lies in the large picture: [x, y, side], and the part of it that the frame of the picture shows
    const h = HEADS[p.id], r = hero.getBoundingClientRect(), s = Math.max(r.width / h.w, r.height / h.h), x = r.left + (r.width - h.w * s) / 2, y = r.top + (r.height - h.h * s) / 2;
    if (h.crop) { const d = h.crop[2] * h.h * s; return { box: [x + h.crop[0] * h.w * s - d / 2, y + h.crop[1] * h.h * s - d / 2, d], r }; } const d = r.width; return { box: [r.left, r.top + (r.height - d) / 2, d], r }; }
  function ghost(p, g, box, r) { // the picture of the shape, made at its last size; two states: in the shape, and as a rectangle at its place
    const [x, y, d] = box, k = g.box[2] / d;
    const L = Math.max(0, r.left - x), T = Math.max(0, r.top - y), R = Math.min(d, r.right - x), B = Math.min(d, r.bottom - y), cx = (L + R) / 2, cy = (T + B) / 2;
    const poly = (l, dx = 0, dy = 0) => 'polygon(' + l.map(q => (q[0] - dx).toFixed(1) + 'px ' + (q[1] - dy).toFixed(1) + 'px').join() + ')', a = g.pts.map(q => [(q[0] - g.box[0]) / k, (q[1] - g.box[1]) / k]), X = a.map(q => q[0]), Y = a.map(q => q[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), m = Math.min((R - L) / (x1 - x0), (B - T) / (y1 - y0));
    const b = a.map(q => [cx + (q[0] - (x0 + x1) / 2) * m, cy + (q[1] - (y0 + y1) / 2) * m]), far = Math.hypot(r.right - r.left, r.bottom - r.top) / Math.min(x1 - x0, y1 - y0) / m * 2.4; // b: the same shape, as large as its place allows. far: so much larger it covers the whole picture
    const cap = make('i'), veil = make('span'); cap.style.top = (g.cap - g.box[1]) / k + 'px'; if (g.tone) { const c = make('canvas', { width: g.tone.width, height: g.tone.height }); c.getContext('2d').drawImage(g.tone, 0, 0); veil.append(c); } veil.append(cap);
    fly = make('div', { id: 'fly' }, make('img', { src: 'home/img/' + p.id + '.webp', alt: '' }), veil); fly.style.width = fly.style.height = d + 'px'; O.append(fly);
    return { veil, at: { transform: `translate(${g.box[0]}px,${g.box[1]}px) scale(${k})`, clipPath: poly(a) }, to: { transform: `translate(${x}px,${y}px) scale(1)`, clipPath: poly(b) }, small: poly(b, r.left - x, r.top - y), full: poly(b.map(q => [cx + (q[0] - cx) * far, cy + (q[1] - cy) * far]), r.left - x, r.top - y) }; }
  const drop = () => { if (fly) fly.remove(); fly = null; };

  function open(p, w) {
    way = w; drop(); fill(p); O.hidden = false; O.scrollTop = 0; leaving = false; PAGE.lock(O, shutPage, { hash: '#' + p.id, free: ['figure', 'veil', 'talk'].map(i => document.getElementById(i)).filter(Boolean) }); PAGE.tell('read', p); if (!w.first) close.focus({ preventScroll: true }); if (still.matches) return;
    const h = w.hole(p), { box, r } = place(p), g = ghost(p, w.from(p), box, r), T = 680, E = 'cubic-bezier(.62,0,.16,1)', mine = run; O.classList.add('in'); const i = hero.firstChild; i.style.opacity = 0;
    O.animate([{ clipPath: h[0] }, { clipPath: h[1] }], { duration: T, easing: E }); g.veil.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, easing: 'ease-out', fill: 'forwards' });
    const f = fly, on = () => mine === run && f === fly && !leaving; fly.animate([g.at, g.to], { duration: T, easing: E, fill: 'both' });
    /* just before the shape stands still, the large picture grows out of it */
    Promise.all([new Promise(z => setTimeout(z, T - 150)), Promise.race([i.decode().catch(() => {}), new Promise(z => setTimeout(z, 5000))])]).then(() => { i.style.opacity = ''; if (!on()) return; i.animate([{ clipPath: g.small }, { clipPath: g.full }], { duration: 620, easing: 'cubic-bezier(.5,0,.3,1)' }); f.animate([{ opacity: 1 }, { opacity: 0 }], { delay: 170, duration: 330, easing: 'ease-in-out', fill: 'forwards' }).finished.then(() => { O.classList.remove('in'); if (on()) drop(); }, () => {}); });
  }
  function shutPage() {
    if (O.hidden || leaving) return; leaving = true; const p = now, end = () => { leaving = false; O.hidden = true; O.classList.remove('in', 'out'); drop(); run++; if (watch) watch.disconnect(); body.replaceChildren(); PAGE.unlock(O); PAGE.tell('read', null); way.end(p); }; way.show(p); if (still.matches) return end();
    drop(); let { box, r } = place(p); const seen = r.bottom > innerHeight * .25 && r.top < innerHeight * .8; if (!seen) { const d = Math.min(innerWidth, innerHeight) * .62; box = [(innerWidth - d) / 2, (innerHeight - d) / 2, d]; r = { left: box[0], top: box[1], right: box[0] + d, bottom: box[1] + d }; }
    const h = way.hole(p), g = ghost(p, way.from(p), box, r), T = 520, E = 'cubic-bezier(.5,0,.14,1)';
    fly.animate(seen ? [g.to, g.at] : [{ ...g.to, opacity: 0 }, { opacity: 1, offset: .3 }, { ...g.at, opacity: 1 }], { duration: T, easing: E, fill: 'both' }); g.veil.animate([{ opacity: 0 }, { opacity: 0, offset: .5 }, { opacity: 1 }], { duration: T, fill: 'both' }); if (seen) hero.firstChild.animate([{ clipPath: g.full }, { clipPath: g.small }], { duration: 210, easing: 'ease-out', fill: 'forwards' });
    for (const e of O.children) if (e !== fly) e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 230, easing: 'ease-out', fill: 'forwards' }).finished.then(a => a.effect && setTimeout(() => a.cancel(), T), () => {});
    const a = O.animate([{ clipPath: h[1] }, { clipPath: h[0] }], { duration: T, easing: E, fill: 'forwards' }); a.onfinish = a.oncancel = () => { a.onfinish = a.oncancel = null; end(); a.cancel(); };
  }
  function turn(p) { // from one project to the next, without the grid
    const go = () => { drop(); fill(p); O.scrollTop = 0; PAGE.readdress(O, '#' + p.id); PAGE.tell('read', p); close.focus({ preventScroll: true }); }; if (still.matches) return go(); const a = O.animate([{ opacity: 1 }, { opacity: 1 }], 1), parts = [...O.children].filter(e => e !== close); a.cancel();
    Promise.all(parts.map(e => e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' }).finished)).then(l => { if (leaving || O.hidden) return; go(); l.forEach(x => x.cancel()); parts.forEach(e => e.animate([{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.7,.2,1)' })); }, () => {}); }
  addEventListener('keydown', e => { if (e.key === 'Escape' && !O.hidden && !e.defaultPrevented) shutPage(); });
  O.addEventListener('scroll', () => PAGE.tell('scroll', scrollY), { passive: true });
  /* show(p): from anywhere, as from an answer of the assistant */
  const show = p => { if (!O.hidden && !leaving) { if (now !== p) turn(p); return true; } return false; };
  PAGE.on('theme', () => { for (const p of PROJECTS) if (p.big && HEADS[p.id].two) p.big.src = large(p.id); }); // two drawings have a version for light and one for dark
  window.READ = { open, warm, show, close: shutPage, box: O, get now() { return O.hidden || leaving ? null : now; }, get busy() { return leaving; }, get part() { let t = ''; for (const l of now && !O.hidden && ((window.PAGES || {})[now.id] || {}).toc || []) { const h = document.getElementById(l[0]); if (h && h.getBoundingClientRect().top < innerHeight * .5) t = h.textContent.trim(); } return t; } /* the heading in view */ };
})();
