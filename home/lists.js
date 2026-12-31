/* Publications, Activities, Contact: a group of shapes (group.js) and the text that belongs to the chosen one. The content is in index.html.
   size() decides everything about the text (letters, column, height), because the page asks for it before anything is placed.
   The text of every entry lies in the same place, so a section is always as high as its longest entry and nothing below it moves. */
(() => {
  'use strict';
  const { env, clamp, spring, wake } = PAGE, $ = (q, e = document) => e.querySelector(q), $$ = (q, e = document) => [...e.querySelectorAll(q)], px = v => v.toFixed(1) + 'px';
  /* the fixed buttons of the page, when a section stands at the top: no text and no shape may lie under them */
  const upright = () => env.phone || env.W < env.vh * 1.02; // one column. There the switch is folded to one button (core.js)
  const fixed = () => { const { W, vh, bar, gut, phone } = env, y = vh - bar, f = PAGE.figure(); return { shapes: upright() ? { x0: gut + 24, x1: gut + 24, y: y - (phone ? 38 : 44), r: 24 + 9 } : { x0: gut + 27, x1: gut + 125, y: y - 47, r: 27 + 9 }, figure: { x0: W - Math.max(f.side, gut) - f.r, x1: W - f.side - f.r, y: y - f.foot - f.r, r: f.r + (phone ? 10 : 12) } }; };
  const range = document.createRange(), textBox = e => { range.selectNodeContents(e); return range.getBoundingClientRect(); };
  const set = (el, o) => { for (const k in o) el.style.setProperty('--' + k, typeof o[k] === 'number' ? px(o[k]) : o[k]); };

  /* on a slow connection the typeface may arrive after the start: measure once more then */
  let late = 0; PAGE.on('start', () => { const f = document.fonts, q = '700 40px "Familjen Grotesk"'; if (f && f.check && !f.check(q)) f.load(q).then(l => { if (l.length) { late = 1; PAGE.build('size'); } }, () => {}); });

  function section(id, o) {
    const el = document.getElementById(id), h2 = $('h2', el), texts = $('.texts', el), list = $$('article', el), G = GROUP.make(o.items(el, list), { always: o.always }), rooms = [], live = Object.assign(document.createElement('p'), { className: 'vh' }); live.setAttribute('aria-live', 'polite'); if (list.length) el.append(live); let known = '', plan = null, s = null, met = false;
    G.wake = () => wake(id);
    /* letters and places for this window */
    function size() {
      const key = [env.W, env.vh, env.bar, late].join(); if (key !== known) { known = key; set(el, { head: env.bar }); plan = o.plan({ el, h2, texts, list, set: v => set(el, v), all: env.vh - env.bar }); } return plan.height;
    }
    function layout(rec, how) {
      s = rec; const jump = how.jump, B = plan.box, base = el.getBoundingClientRect(), local = (r, p = 6) => [r.left - base.left - p, r.top - base.top - p, r.right - base.left + p, r.bottom - base.top + p];
      if (how.why === 'size') { rooms.length = 0; rooms.push(...plan.white(local)); }
      G.fit({ ...B, busy: B.busy || [] }, s.height, jump); go(jump);
    }
    /* the white space follows the chosen text, block by block; the pattern takes the rest */
    const go = jump => { if (!plan || !plan.rows) return; plan.rows[G.chosen].forEach((a, i) => { const r = rooms[i + 1] = rooms[i + 1] || a.map(v => v); r.to = a; if (jump || env.still) a.forEach((v, k) => { r[k] = v; r['v' + k] = 0; }); }); };
    function choose(i, quiet) { if (i === G.chosen) return; list.forEach((a, k) => a.classList.toggle('on', k === i)); G.nodes.forEach((n, k) => n.el.setAttribute('aria-pressed', k === i)); if (quiet) { G.chosen = i; return; } G.choose(i); go(); wake(id); }
    if (list.length) { choose(0, true); G.nodes.forEach((n, i) => n.el.addEventListener('click', () => { choose(i); live.textContent = n.name + (n.line ? ', ' + n.line : ''); })); }
    PAGE.add(id, { size, layout,
      tick(dt) { let busy = G.tick(dt); for (const r of rooms) if (r.to) for (let k = 0; k < 4; k++) if (spring(r, k, r.to[k], dt, 90, 18)) busy = true; return busy; },
      paint(g, s) { const y = s.top; PATTERN.draw(g, { y0: s.y0, y1: s.y1, calm: s.calm, pulls: [{ x: G.pull.x, y: G.pull.y + y, r: G.pull.r * .5 }], holes: G.holes(y), rooms: rooms.map(r => [r[0], r[1] + y, r[2], r[3] + y]), ripple: G.ripple(y), heat: G.heat(y), pointer: s.pointer }); G.paint(g, y); } });
    if (o.invites) PAGE.on('section', now => { if (now === id && !met) { met = true; setTimeout(() => PAGE.now === id ? G.invite() : met = false, 650); } });
    return { G, choose, get plan() { return plan; }, get rooms() { return rooms; } };
  }

  /* two columns on wide windows, one below the other on phones and upright tablets. steps: how much larger a short entry may be. most: the largest letters of running text. mirror: the text stands on the left, but not on a phone on its side, where the switch lies there */
  function pair(mirror, steps, most = () => 1e3) { return ({ h2, texts, list, set, all }) => {
    const { W, vh, gut, phone } = env, flip = mirror && all > 470, F = fixed(), tall = upright(), bar = flip ? F.shapes : F.figure; let height, box, z, t, m; const letters = (a, k) => ['t', 'm'].forEach(n => k && k !== 1 ? a.style.setProperty('--' + n, px(n === 't' ? t * k : m * (1 + (k - 1) * .5))) : a.style.removeProperty('--' + n)); list.forEach(a => letters(a, 0)); const top = most(env);
    /* a short entry gets larger letters, as long as it does not become longer than the longest one */
    const grow = () => { const most = texts.offsetHeight; for (const a of list) for (const v of steps) { const k = Math.max(1, Math.min(v, top / t)); letters(a, k); if (a.offsetHeight <= most) break; } };
    if (!tall) {
      let x = flip ? gut : Math.round(W * .535); const room = flip ? Math.round(W * .48) : W - gut - x, large = clamp(.6, Math.min(W / 1440, all / 840) * 1.05, 1.5);
      /* the largest letters with which the longest text ends above the fixed button, or beside it in a narrower column */
      const fit = (z, narrow, least = 0) => { const beside = narrow ? flip ? 172 : 76 + gut * .6 : 0, w = Math.min(room - (flip ? beside * .4 : beside), 700 * Math.max(z, least / 23)); if (flip) x = gut + beside; t = Math.min(top, Math.max(17, least, 23 * z)); m = Math.max(15, 16.5 * z); set({ h: 100 * z, t, m, x, w, hy: 34 * z }); const wide = textBox(h2).width, free = flip ? room : W - gut - x; if (wide > free) set({ h: 100 * z * free / wide }); // a long heading in a narrow column
        const ty = 34 * z + h2.offsetHeight + 30 * z; set({ ty }); height = ty + texts.offsetHeight; return height <= (narrow ? all - 24 : bar.y - bar.r - 8); };
      let done = !flip && 23 * large < 19 && fit(z = large, false, 19); // in a low window the titles stay at 19 px where there is room for them
      for (z = done ? z : large; z >= .6 && !done; z *= .97) done = fit(z) || !flip && fit(z, true); if (!done) { fit(.72, true); height += 40; }
      const e = 16; box = flip ? { x0: x + room + 34, y0: e, x1: W - gut * .7, y1: all - e } : { x0: gut * .7, y0: e, x1: x - 58, y1: all - e }; height = Math.max(all, height); if (flip) box.cap = .232 * Math.min(all, W * .62); // Activities is the quiet one between Publications and Contact
    } else {
      const w = W - 2 * gut, big = Math.min(110, Math.max(44, W * .137)), ty = phone ? 18 : 30; t = phone ? clamp(18, W * .05, 21) : 24; m = phone ? 15.5 : 17; set({ h: big, t, m, x: gut, w, hy: ty }); const y = ty + h2.offsetHeight + (phone ? 16 : 26), text = texts.offsetHeight, bh = phone ? clamp(220, w * .72, Math.max(230, all * .42)) : clamp(300, all - y - text - 130, w * .85); set({ ty: y + bh + (phone ? 26 : 40) });
      height = Math.max(all, y + bh + (phone ? 26 : 40) + text + (phone ? 30 : 40)); box = { x0: phone ? 10 : gut, y0: y, x1: W - (phone ? 10 : gut), y1: y + bh };
    }
    grow(); box.busy = [F.shapes, F.figure]; const plan = { height, box, tall };
    /* the blocks of every text: papers, or heading, paragraphs and lists. At most three */
    plan.white = local => { plan.rows = list.map(a => { const low = a.getBoundingClientRect().top - texts.getBoundingClientRect().top, parts = $$('ol>li', a).length ? $$('ol>li', a).map(e => [e]) : [...a.children].reduce((out, e) => { const last = out[out.length - 1]; last && /^H/.test(last[last.length - 1].tagName) ? last.push(e) : out.push([e]); return out; }, []);
        const rows = parts.map(p => { const r = p.flatMap(e => $$('h3,h4,li,p,a,b', e).concat(e)).filter(e => !e.matches('ul,ol') && !e.classList.contains('vh')).map(textBox).filter(r => r.width > 1); return local({ left: Math.min(...r.map(r => r.left)), top: Math.min(...r.map(r => r.top)) - low, right: Math.max(...r.map(r => r.right)), bottom: Math.max(...r.map(r => r.bottom)) - low }); }); // low: a hidden entry lies a little lower
        while (rows.length < 3) { const l = rows[rows.length - 1]; rows.push([l[0], l[3] - 1, l[2], l[3]]); } return rows; });
      const top = local(textBox(h2)); if (!tall && !flip) top[2] = W; return [top]; };
    return plan; }; }

  const picks = (el, list, label, make) => { const row = document.createElement('div'); row.className = 'picks'; row.setAttribute('role', 'group'); row.setAttribute('aria-label', label); $('.texts', el).before(row); return list.map((a, i) => { const b = document.createElement('button'); b.type = 'button'; row.append(b); return { el: b, ...make(a, i) }; }); };
  /* a word with a hyphen, a date and page numbers stay on one line */
  for (const el of $$('.texts :is(a,b,p,li)')) for (const t of [...el.childNodes]) if (t.nodeType === 3 && /\w[-–]\w/.test(t.data)) t.replaceWith(...t.data.split(/(\S+ \w+–\w+(?: \d+)?\S*|\S*\w-\w\S*)/).map((w, i) => i & 1 ? Object.assign(document.createElement('span'), { className: 'whole', textContent: w }) : w));
  const LISTS = window.LISTS = {};
  LISTS.publications = section('publications', { invites: true, plan: pair(false, [1.25, 1.12, 1]), items: (el, list) => picks(el, list, 'Years', (a, i) => { const n = +a.dataset.n; a.querySelector('h3').classList.add('vh'); return { id: a.dataset.key, name: a.dataset.key, line: $('h3 span', a).textContent, w: [.6, .54, .49, .36, .31][i], big: n > 1 ? 1 : .9, most: .62, home: [[[.4, .24], [.2, .45]], [[.78, .4], [.55, .25]], [[.3, .7], [.5, .8]], [[.7, .78], [.82, .35]], [[.5, .93], [.82, .8]]][i] }; }) });
  LISTS.activities = section('activities', { invites: true, plan: pair(true, [1.1, 1], ({ W }) => (W < 1440 ? 26 : 26 + (W - 1440) / 120) / 1.05), items: (el, list) => picks(el, list, 'Activities', (a, i) => { $('h3', a).classList.add('vh'); return { id: a.dataset.key, name: a.dataset.key, w: [.8, .72, .64, .55][i], big: 1, most: .5, home: [[[.6, .3], [.42, .4]], [[.3, .68], [.76, .35]], [[.74, .78], [.72, .85]], [[.2, .25], [.1, .75]]][i] }; }) });
  { const p = $('#contact .lead'); p.innerHTML = p.textContent.match(/[^.]+\.\s*/g).map(t => `<span>${t.trim()} </span>`).join(''); }
  LISTS.contact = section('contact', { always: 'Email', items: el => $$('.ways li', el).map((li, i) => { let a = $('a,button', li), line = ''; const m = a.dataset.mail; if (m) { const [who, at, end] = m.split('|'), mail = who + '@' + at + '.' + end, b = document.createElement('a'); b.href = 'mailto:' + mail; b.dataset.mail = m; a.replaceWith(b); a = b; $('span', li).remove(); line = mail; }
      return { id: li.dataset.key, name: li.dataset.key, line, mark: !!i, el: a, w: [1, .64, .55, .4, .48][i], big: 1, most: i ? .4 : .46, home: [[[.4, .3], [.24, .5]], [[.74, .66], [.5, .36]], [[.3, .8], [.66, .68]], [[.93, .36], [.8, .3]], [[.62, .95], [.9, .66]]][i] }; }),
    plan({ h2, texts, set, all }) { const { W, vh, gut, phone } = env, F = fixed(), tall = upright(), flat = !tall && all < 470, z = clamp(.55, Math.min(W / 1440, all / 840) * 1.03, 1.6), hy = phone ? 18 : flat ? 16 : 34 * z, lead = $('.lead', texts), said = $$('span', lead), white = local => [h2, ...said].map(e => local(textBox(e)));
      let l = tall ? clamp(23, W * .068, 54) : flat ? 32 : 40; set({ h: tall ? Math.min(110, Math.max(44, W * .137)) : flat ? 64 : 100 * z, l, x: gut, w: flat ? W * .4 - gut : W - 2 * gut, hy }); const ty = hy + h2.offsetHeight + (phone || flat ? 14 : 24 * z); set({ ty });
      /* a phone on its side: the sentence on the left, the shapes beside it */
      if (flat) { while (l > 19 && ty + lead.offsetHeight > F.shapes.y - F.shapes.r - 6) set({ l: l -= 1 }); const height = Math.max(all, ty + lead.offsetHeight + 20); return { height, box: { x0: W * .43, y0: 8, x1: W - gut * .6, y1: all - 8, busy: [F.shapes, F.figure] }, tall, white }; }
      if (!tall) set({ l: Math.min(all * .075, 40 * (W - 2 * gut - 10) / textBox(said[0]).width) }); /* the first sentence on one line */
      const y0 = ty + lead.offsetHeight + (phone ? 16 : 26), height = Math.max(all, y0 + 12 + (phone ? Math.max(330, W * .93) : 300)), low = height - all, busy = [F.shapes, F.figure]; if (low) busy.push(...busy.map(b => ({ ...b, y: b.y + low }))); // a little higher than the window: free at its top and at its end
      return { height, box: { x0: phone ? 10 : gut, y0, x1: W - (phone ? 10 : gut), y1: height - 12, row: !tall, busy }, tall, white }; } });
})();
