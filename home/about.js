/* About, the first screen: the name written in dots, the large assistant beside it, the tag and one sentence.
   The letters are filled with bubbles, triangles or cells. A menu entry gives the same dots another outline: a sign for that section.
   Nothing here is a picture: the outlines are polygons, all sizes are calculated. The small pattern around the letters is PATTERN of the whole page. */
(() => {
  'use strict';
  /* the letters of Familjen Grotesk Bold as polygons, 1000 units = 1 em */
const GLYPH = {A:{w:625,p:[[202,-650,421,-650,618,-6,618,0,475,0,427,-163,186,-163,138,-1,6,-1,7,-9],[298,-542,217,-268,396,-268,318,-541,317,-542]]},m:{w:850,p:[[330,-512,353,-513,377,-510,398,-504,418,-495,443,-478,457,-462,469,-445,480,-425,500,-426,508,-444,519,-459,531,-474,547,-488,573,-503,597,-510,618,-512,644,-513,668,-510,688,-506,705,-499,719,-492,734,-481,748,-469,764,-447,779,-416,787,-389,793,-351,795,-317,794,0,660,-1,660,-297,659,-317,656,-339,647,-367,639,-381,633,-388,622,-395,614,-399,589,-403,573,-401,558,-398,544,-391,533,-382,523,-370,514,-354,501,-321,497,-295,495,-271,495,-1,360,-1,360,-295,360,-319,357,-337,354,-351,348,-367,340,-380,334,-387,327,-393,314,-399,290,-403,274,-401,261,-398,250,-393,238,-385,226,-372,216,-357,209,-342,202,-322,198,-297,196,-271,196,-1,61,-1,61,-500,186,-500,186,-426,206,-425,224,-458,237,-474,256,-491,273,-500,289,-506,310,-511]]},i:{w:258,p:[[120,-692,150,-691,162,-688,173,-682,183,-674,191,-664,199,-646,201,-634,201,-616,199,-605,194,-592,188,-582,178,-572,168,-565,153,-560,137,-558,121,-558,104,-560,91,-565,79,-572,71,-581,64,-592,59,-606,57,-618,57,-639,60,-651,67,-665,79,-678,90,-685,104,-690],[61,-500,196,-500,196,0,61,-1]]},r:{w:392,p:[[326,-505,366,-505,366,-384,302,-382,281,-378,262,-372,245,-363,231,-352,219,-338,210,-322,199,-289,195,-251,195,-1,60,0,60,-500,183,-500,183,-409,203,-409,210,-432,219,-451,229,-465,243,-479,259,-489,279,-498,306,-503]]},G:{w:650,p:[[314,-662,374,-660,421,-651,445,-643,468,-633,487,-623,509,-608,523,-595,541,-576,553,-561,567,-539,580,-511,590,-482,598,-451,600,-434,468,-434,462,-457,455,-477,448,-492,436,-509,426,-521,408,-536,391,-545,374,-551,341,-556,303,-556,277,-551,261,-545,246,-538,234,-529,221,-517,209,-504,200,-489,183,-454,177,-432,170,-403,167,-374,165,-341,166,-286,169,-261,174,-230,180,-207,188,-186,202,-159,222,-132,242,-116,265,-104,289,-96,318,-92,354,-94,371,-97,389,-102,407,-111,422,-122,436,-136,449,-154,458,-172,465,-191,470,-213,473,-238,290,-239,290,-339,601,-339,601,0,501,0,500,-75,481,-75,465,-52,440,-27,413,-9,386,1,350,9,306,11,261,8,224,1,196,-9,170,-21,148,-35,125,-54,104,-76,88,-96,72,-121,57,-151,41,-197,31,-242,26,-287,25,-340,28,-388,35,-434,47,-476,64,-514,84,-548,106,-576,137,-605,169,-626,198,-640,234,-652,279,-660]]},o:{w:550,p:[[260,-512,308,-511,333,-508,359,-503,384,-495,405,-485,435,-466,452,-450,467,-433,480,-414,493,-392,502,-370,510,-346,519,-296,521,-270,521,-235,519,-205,515,-179,510,-154,502,-131,493,-109,480,-86,467,-67,452,-50,435,-35,415,-21,393,-10,372,-2,346,5,320,10,289,12,260,12,229,10,203,5,178,-2,156,-10,134,-21,117,-33,98,-50,82,-67,69,-86,57,-107,47,-131,40,-154,30,-204,28,-236,29,-272,32,-307,37,-334,43,-359,54,-385,67,-411,80,-431,97,-450,114,-466,134,-480,155,-490,178,-499,203,-506,229,-510],[266,-423,242,-418,221,-409,204,-394,190,-373,178,-341,172,-310,169,-274,169,-226,172,-191,178,-160,187,-133,200,-112,214,-97,232,-86,255,-79,281,-78,308,-82,327,-91,346,-107,359,-127,370,-156,378,-191,381,-227,381,-274,378,-310,371,-341,362,-369,348,-391,332,-406,313,-416,289,-422]]},l:{w:262,p:[[60,-667,195,-667,195,-164,196,-127,200,-94,209,-66,226,-32,246,-5,246,0,103,0,92,-14,82,-29,69,-61,63,-92,60,-136]]},'@':{w:850,p:[[431,-662,476,-661,513,-658,546,-653,583,-645,616,-633,648,-619,679,-600,706,-581,731,-557,752,-533,771,-505,787,-476,799,-446,809,-414,816,-379,819,-347,819,-304,816,-265,806,-222,795,-189,780,-161,764,-137,738,-110,715,-94,690,-81,658,-72,627,-70,598,-74,573,-82,558,-93,537,-116,524,-137,504,-137,486,-116,473,-102,454,-88,438,-80,415,-73,394,-70,369,-71,348,-74,326,-81,306,-91,289,-104,274,-121,262,-139,251,-160,242,-186,234,-219,230,-252,230,-289,232,-323,237,-352,245,-378,255,-403,269,-426,284,-444,309,-463,334,-474,364,-481,401,-481,423,-478,444,-470,460,-459,471,-449,481,-437,490,-424,509,-424,510,-475,604,-475,605,-186,609,-171,614,-158,623,-151,638,-147,651,-147,669,-152,681,-159,691,-168,702,-181,710,-195,719,-214,726,-236,733,-281,735,-305,734,-338,732,-360,727,-390,715,-432,698,-466,678,-495,658,-516,627,-540,593,-559,564,-570,524,-580,481,-586,437,-587,391,-584,352,-577,312,-565,275,-548,243,-528,213,-503,189,-474,172,-449,160,-426,148,-396,140,-371,135,-343,131,-311,130,-276,131,-241,139,-187,147,-157,158,-130,172,-103,187,-80,205,-57,221,-41,241,-25,262,-10,282,1,307,12,331,20,358,27,413,34,456,35,477,33,536,25,596,9,635,-5,667,-20,672,-20,672,60,628,78,574,94,529,103,475,109,426,110,385,107,342,101,304,92,270,81,234,65,201,47,169,25,145,3,120,-24,98,-54,79,-87,64,-123,52,-161,45,-199,40,-242,40,-287,43,-332,49,-371,60,-412,74,-448,91,-482,112,-513,135,-541,163,-568,193,-591,230,-613,268,-631,307,-644,344,-653,386,-659],[414,-407,394,-403,383,-396,370,-383,360,-367,352,-346,348,-325,345,-301,345,-269,346,-244,350,-219,356,-197,364,-181,375,-166,387,-155,401,-149,416,-147,431,-149,449,-155,463,-166,476,-182,486,-201,493,-224,498,-251,499,-277,498,-303,493,-330,486,-353,476,-372,463,-388,448,-399,433,-405]]}};  const { env, clamp, smooth } = PAGE, root = document.documentElement, $ = q => document.querySelector('#about ' + q), h1 = $('h1'), words = $('.words');
  const mix = (a, b, t) => a + (b - a) * t, hyp = (a, b) => Math.sqrt(a * a + b * b), TAU = 2 * Math.PI, finish = job => { let r; do r = job.next(); while (!r.done); return r.value; };

  /* ---------- outlines ----------
     An outline is a list of parts. Every part is a list of closed polygons, a hole is a polygon inside another one. */
  const glyph = (ch, F, x, y) => { const p = GLYPH[ch].p.map(P => { const o = []; for (let i = 0; i < P.length; i += 2) o.push([x + P[i] * F / 1000, y + P[i + 1] * F / 1000]); return o; }); if (ch !== 'A' && ch !== '@') p.stem = Math.min(...p[0].map(q => q[0])) + .0675 * F; return p; }; // stem: the middle of its first upright stroke
  const word = (w, F, x, y) => [...w].map(ch => { const p = glyph(ch, F, x, y); x += GLYPH[ch].w * F / 1000; return p; });
  const disc = (x, y, r, a = 0, b = TAU, n = 60) => { const o = [], full = b - a > 6.28; for (let i = 0; i < n + !full; i++) o.push([x + r * Math.cos(a + (b - a) * i / n), y + r * Math.sin(a + (b - a) * i / n)]); return o; };

  /* Long calculations are generators: they stop after every few milliseconds of work, so that the signs can be made ready while the browser has nothing else to do. */

  /* distance to the outline: positive inside, negative outside. Calculated once on a fine grid, then read from there */
  function* distance(parts, step, pad) {
    const S = parts.map(P => { const s = []; let b = [1e9, 1e9, -1e9, -1e9]; for (const o of P) for (let i = 0, j = o.length - 1; i < o.length; j = i++) { const [ax, ay] = o[j], [bx, by] = o[i], dx = bx - ax, dy = by - ay; if (!dx && !dy) continue; s.push(ax, ay, dx, dy, 1 / (dx * dx + dy * dy)); b = [Math.min(b[0], bx), Math.min(b[1], by), Math.max(b[2], bx), Math.max(b[3], by)]; } return { s: Float64Array.from(s), b }; });
    const at = (x, y, lim) => { let best = lim * lim, inside = false; for (const { s, b } of S) { if (x < b[0] - lim || x > b[2] + lim || y < b[1] - lim || y > b[3] + lim) continue; let odd = false;
      for (let i = 0; i < s.length; i += 5) { const px = x - s[i], py = y - s[i + 1], dx = s[i + 2], dy = s[i + 3]; if ((py < 0) !== (py < dy) && px < dx * py / dy) odd = !odd; const t = clamp(0, (px * dx + py * dy) * s[i + 4], 1), u = px - t * dx, v = py - t * dy, d = u * u + v * v; if (d < best) best = d; } if (odd) inside = true; } return inside ? Math.sqrt(best) : -Math.sqrt(best); };
    const x0 = Math.min(...S.map(p => p.b[0])) - pad, y0 = Math.min(...S.map(p => p.b[1])) - pad, w = Math.ceil((Math.max(...S.map(p => p.b[2])) + pad - x0) / step) + 1, h = Math.ceil((Math.max(...S.map(p => p.b[3])) + pad - y0) / step) + 1, v = new Float32Array(w * h).fill(-1e3), B = 8, half = B * step * .75;
    for (let j = 0; j < h; j += B) { for (let i = 0; i < w; i += B) { const m = at(x0 + (i + B / 2) * step, y0 + (j + B / 2) * step, pad + half); if (m < -pad - half + .01) continue; // far outside: skip the whole block
      for (let b = j; b < Math.min(h, j + B); b++) for (let a = i; a < Math.min(w, i + B); a++) v[b * w + a] = at(x0 + a * step, y0 + b * step, Math.abs(m) + half); } yield; }
    const read = (x, y) => { const a = (x - x0) / step, b = (y - y0) / step, i = Math.floor(a), j = Math.floor(b); if (i < 0 || j < 0 || i >= w - 1 || j >= h - 1) return -1e3; const k = j * w + i, u = a - i, t = b - j; return (v[k] * (1 - u) + v[k + 1] * u) * (1 - t) + (v[k + w] * (1 - u) + v[k + w + 1] * u) * t; };
    return { read, x0, y0, w, h, step, v };
  }

  /* ---------- packing ----------
     First the large bubbles, then smaller ones between them. Then all move a little until every one has the same share of the room,
     and the smallest ones fill what is left. No random numbers. */
  function* pack(D, pulls, F, sites) {
    const far = (x, y) => { let m = 1e9; for (const p of pulls) m = Math.min(m, hyp(x - p.x, y - p.y)); return m; }, R = .43 * F + 6, gap = Math.max(1.6, F * .0062), top = F * .0735, least = Math.max(1.2, F * .0045), fine = sites ? (F < 220 ? 2 : 2.6) : F < 220 ? 3 : 4;
    const want = (x, y) => { let n = 1 + (fine - 1) * (1 - smooth(.08, .66, 1 / (1 + (far(x, y) / R) ** 2))); const w = Math.floor(n); n = w + smooth(.32, .68, n - w); return (top - (n - 1) * gap / 2) / n; };
    const space = r => gap * Math.min(1, .4 + r / (F * .045)), out = [], cell = top * 1.2, grid = new Map(), key = (a, b) => a * 8192 + b;
    const put = z => { const k = key(z.k = Math.floor(z.x / cell), z.l = Math.floor(z.y / cell)), l = grid.get(k); l ? l.push(z) : grid.set(k, [z]); };
    const near = (x, y, lim, self) => { const a = Math.floor(x / cell), b = Math.floor(y / cell); for (let i = a - 2; i <= a + 2; i++) for (let j = b - 2; j <= b + 2; j++) { const l = grid.get(key(i, j)); if (l) for (const z of l) if (z !== self) { const u = z.x - x, v = z.y - y, m = z.r + lim + gap; if (u * u + v * v > m * m) continue; const e = Math.sqrt(u * u + v * v) - z.r - space(z.r); if (e < lim) lim = e; } } return lim; };
    const spots = []; for (let j = 0; j < D.h; j++) { for (let i = 0; i < D.w; i++) { const d = D.v[j * D.w + i]; if (d > least) { const x = D.x0 + i * D.step, y = D.y0 + j * D.step; spots.push({ x, y, d, m: want(x, y), a: 1e9 }); } } if (!(j & 31)) yield; }
    for (const p of spots) p.o = Math.round(p.m * 2) * 1e3 + Math.min(p.d, p.m * 1.1); spots.sort((a, b) => b.o - a.o || a.y - b.y || a.x - b.x); yield; // large ones first, and those in the middle of a stroke before those at its edge
    function* fill(levels) { let n = 0; for (const f of levels) for (const p of spots) { if (p.a < p.m * f || p.a < least) continue; p.a = near(p.x, p.y, Math.min(p.d, p.m * 1.1)); if (p.a >= p.m * f && p.a >= least) { const z = { x: p.x, y: p.y, r: p.a, m: p.m }; out.push(z); put(z); p.a = 0; } if (!(++n & 1023)) yield; } }
    yield* fill([.94, .82, .68, .54]);
    for (let t = 0; t < 22; t++) { // each pushes its neighbours and the outline pushes back
      for (const z of out) { let mx = 0, my = 0; for (let i = z.k - 2; i <= z.k + 2; i++) for (let j = z.l - 2; j <= z.l + 2; j++) { const l = grid.get(key(i, j)); if (l) for (const q of l) if (q !== z) { const dx = z.x - q.x, dy = z.y - q.y, d = hyp(dx, dy) || 1, o = z.m + q.m + gap - d; if (o > 0) { const f = o / d * .42 * q.m / (z.m + q.m); mx += dx * f; my += dy * f; } } }
        const m = top * .12, l = hyp(mx, my); if (l > m) { mx *= m / l; my *= m / l; } z.x += mx; z.y += my;
        for (let k = 0; k < 2; k++) { const d = D.read(z.x, z.y), o = Math.min(z.m, top * .97) - d; if (o > .05) { const e = D.step, a = D.read(z.x + e, z.y) - D.read(z.x - e, z.y), b = D.read(z.x, z.y + e) - D.read(z.x, z.y - e), n = hyp(a, b); if (n < .2 * e) break; z.x += a / n * o * .7; z.y += b / n * o * .7; } } }
      grid.clear(); out.forEach(put); yield; }
    for (const z of out) { let r = Math.min(z.m * 1.12, D.read(z.x, z.y)); for (let i = z.k - 2; i <= z.k + 2; i++) for (let j = z.l - 2; j <= z.l + 2; j++) { const l = grid.get(key(i, j)); if (l) for (const q of l) if (q !== z) r = Math.min(r, (hyp(z.x - q.x, z.y - q.y) - space(Math.min(z.m, q.m))) * z.m / (z.m + q.m)); } z.n = Math.max(0, r); }
    for (const z of out) z.r = z.n;
    function* climb(list, more, turns) { let n = 0; for (let t = 0; t < turns; t++) for (const z of list) { let e = Math.max(.35, z.r * .16); const room = (x, y) => near(x, y, Math.min(z.m * more, D.read(x, y)), z); let v = Math.max(z.r * .98, room(z.x, z.y)); // to the place in reach where it has most room
        for (let i = 0; i < 9; i++) { let bx = 0, by = 0; for (let a = 0; a < 6; a++) { const x = e * Math.cos(a * 1.0472 + i), y = e * Math.sin(a * 1.0472 + i), w = room(z.x + x, z.y + y); if (w > v + .01) { v = w; bx = x; by = y; } } if (bx || by) { z.x += bx; z.y += by; } else e *= .6; } z.r = Math.max(z.r * .98, v); if (!(++n & 63)) yield; } grid.clear(); out.forEach(put); }
    out.sort((a, b) => b.r - a.r); yield* climb(out, 1.2, 2);
    for (const p of spots) p.a = 1e9; const big = out.length; yield* fill([.5, .4, .3, .2]); yield* climb(out.slice(big), .9, 1);
    return out.filter(z => z.r >= Math.max(least, z.m * (sites ? .42 : .2)));
  }

  /* ---------- the other two shapes ----------
     A tile is a polygon around its own middle. Tiles at the edge of a letter are cut along the outline, so the letters stay sharp. */
  const cut = (P, nx, ny, h) => { const o = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], u = a[0] * nx + a[1] * ny - h, v = b[0] * nx + b[1] * ny - h; if (u <= 0) o.push(a); if ((u < 0) !== (v < 0) && u !== v) { const t = u / (u - v); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } return o; };
  const area = P => { let a = 0, x = 0, y = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const c = P[j][0] * P[i][1] - P[i][0] * P[j][1]; a += c; x += (P[j][0] + P[i][0]) * c; y += (P[j][1] + P[i][1]) * c; } return a ? { a: Math.abs(a / 2), x: x / (3 * a), y: y / (3 * a) } : { a: 0, x: 0, y: 0 }; };
  const soften = (P, k, K = k) => { const o = [], side = Math.sign(wind(P)); P.forEach((p, i) => { const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length], la = hyp(a[0] - p[0], a[1] - p[1]) || 1, lb = hyp(b[0] - p[0], b[1] - p[1]) || 1, q = ((p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0])) * side < -.2 * la * lb ? K : k, u = Math.min(q, la * .46) / la, v = Math.min(q, lb * .46) / lb, A = [p[0] + (a[0] - p[0]) * u, p[1] + (a[1] - p[1]) * u], B = [p[0] + (b[0] - p[0]) * v, p[1] + (b[1] - p[1]) * v]; for (let j = 0, n = u * la > 5 ? 6 : 3; j <= n; j++) { const t = j / n; o.push([(1 - t) * (1 - t) * A[0] + 2 * t * (1 - t) * p[0] + t * t * B[0], (1 - t) * (1 - t) * A[1] + 2 * t * (1 - t) * p[1] + t * t * B[1]]); } }); return o; }; // round corners. K: for the inner ones, where a round corner grows outwards, into the next cell
  const inset = (P, g) => { let o = P; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], dx = b[0] - a[0], dy = b[1] - a[1], l = hyp(dx, dy); if (l < .01) continue; let nx = dy / l, ny = -dx / l, h = a[0] * nx + a[1] * ny; if (h < 0) { nx = -nx; ny = -ny; h = -h; } o = cut(o, nx, ny, h - g); } return o; };
  const tile = (x, y, r, poly) => { poly.size = r; return { x, y, r, poly }; };
  /* triangles: every letter has its own lattice. It stands on the foot of the letter, fits its height and has a column of whole triangles in the first stroke.
     A triangle that the outline cuts stays large when enough of it is inside, otherwise it is divided into four. The cut is exact, so the letters are as sharp as the typeface */
  const wind = P => { let a = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) a += P[j][0] * P[i][1] - P[i][0] * P[j][1]; return a; }; // which way round
  const slit = P => P.slice(1).reduce((o, h) => { if (wind(h) * wind(P[0]) > 0) h = [...h].reverse(); let m = 1e18, a = 0, b = 0; o.forEach((p, i) => h.forEach((q, j) => { const d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2; if (d < m) { m = d; a = i; b = j; } })); return [...o.slice(0, a + 1), ...h.slice(b), ...h.slice(0, b + 1), ...o.slice(a)]; }, P[0]); // an outline and its holes as one line, joined by a cut without width
  const within = (P, x, y) => { let odd = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) odd = !odd; return odd; };
  function* triangles(parts, pulls, F) {
    const far = (x, y) => Math.min(...pulls.map(p => hyp(x - p.x, y - p.y))), R = (.43 * F + 6) * 1.05, out = [], gap = Math.max(.8, F * .0028), least = F < 220 ? 2 : 3, S = Math.sqrt(3) / 2;
    const clip = (P, x, y, a, up, g) => { const h = a / 3.4641 - g; for (const [nx, ny] of [[0, up], [S, -up / 2], [-S, -up / 2]]) if (P.length) P = cut(P, nx, ny, nx * x + ny * y + h); return P; }; // what a triangle around x, y, smaller by g, keeps of P
    for (const p of parts) for (const o of lines([p])) {
      const [bx, by, cx, cy] = PATTERN.box(o), tiny = cy - by < F * .2, rows = tiny ? 2 : Math.round((cy - by) / (F * .1)), H = tiny ? Math.max(cy - by, cx - bx) * .51 : (cy - by) / rows, foot = tiny ? (by + cy) / 2 + H : cy, a1 = H / S, mid = p.stem || (bx + cx) / 2; // tiny: the dot of an i, six triangles around its middle
      const visit = (Q, x, y, a, up, level) => { const P = clip(Q, x, y, a, up, 0), c = P.length > 2 ? area(P) : { a: 0 }, all = a * a * S / 2; if (c.a < all * .02) return; const k = far(c.x, c.y) / R, want = tiny || k < .95 ? 1 : k < 1.95 ? 2 : least, last = level === least;
        if (last ? c.a > all * .06 : level >= want && c.a > all * .3 && within(P, c.x, c.y)) { const T = clip(P, x, y, a, up, gap * Math.sqrt(a / a1)), e = T.length > 2 ? area(T) : { a: 0 }; if (e.a > 2) out.push(tile(e.x, e.y, Math.sqrt(e.a) * .8, T.map(p => [p[0] - e.x, p[1] - e.y]))); return; } if (last) return;
        const q = a / 2, h = q / 1.732 * up; visit(P, x, y, q, -up, level + 1); visit(P, x, y - h, q, up, level + 1); visit(P, x - q / 2, y + h / 2, q, up, level + 1); visit(P, x + q / 2, y + h / 2, q, up, level + 1); };
      const whole = slit(p.length > 1 && p[0].length === 30 ? [o] : p);
      for (let j = 0; j * 2 < rows; j++) { const n0 = Math.ceil((mid - bx) / a1) + 2, n1 = Math.ceil((cx - mid) / a1) + 1; for (let i = -n0; i <= n1; i++) { const up = (i + j) & 1 ? -1 : 1; visit(whole, mid + a1 / 2 + i * a1, foot - j * 2 * H - 2 * H * (up > 0 ? 1 / 3 : 2 / 3), 2 * a1, up, 0); } yield; }
    }
    return out;
  }
  /* cells: the bubbles again, but every one takes all the room up to its neighbours and to the edge of its letter */
  const calmer = (P, e) => { let o = P; for (let again = true; again && o.length > 4;) { again = false; const q = []; for (let i = 0; i < o.length; i++) { const p = o[i], a = q.length ? q[q.length - 1] : o[o.length - 1], b = o[(i + 1) % o.length], x = b[0] - a[0], y = b[1] - a[1], l = hyp(x, y); if (!again && (l < .01 ? hyp(p[0] - a[0], p[1] - a[1]) < 99 : Math.abs((p[0] - a[0]) * y - (p[1] - a[1]) * x) / l < e)) { again = true; continue; } q.push(p); } o = q; } return o; }; // fewer points on a curve, so that the corners get round
  /* where a cell bends around an inner corner of a letter and ends just behind it, only a tiny hook would be left there: the corner goes */
  const plain = (P, e) => { let o = P, side = Math.sign(wind(P)); for (let k = 0; k < o.length && o.length > 3;) { const p = o[k], a = o[(k + o.length - 1) % o.length], b = o[(k + 1) % o.length], x = p[0] - a[0], y = p[1] - a[1], u = b[0] - p[0], v = b[1] - p[1], l = hyp(x, y), m = hyp(u, v); if (Math.min(l, m) < e && (x * v - y * u) * side < -.4 * l * m) { o = o.filter(q => q !== p); k = 0; } else k++; } return o; };
  /* after the cuts parts of the line can run there and back along the same way. Without these ways the real outline is left, in one piece or in several */
  function pieces(P) {
    const V = [], E = [], id = v => { let k = V.findIndex(q => Math.abs(q[0] - v[0]) + Math.abs(q[1] - v[1]) < .04); if (k < 0) { k = V.push(v) - 1; E.push([]); } return k; }, way = []; P.forEach(id);
    P.forEach((a, i) => { const b = P[(i + 1) % P.length], x = b[0] - a[0], y = b[1] - a[1], l = x * x + y * y, on = []; way.push(id(a)); if (l > 1e-3) V.forEach((v, k) => { const u = v[0] - a[0], w = v[1] - a[1], t = (u * x + w * y) / l; if (t > 0 && t < 1 && Math.abs(u * y - w * x) < .03 * Math.sqrt(l) && k !== id(a) && k !== id(b)) on.push([t, k]); }); on.sort((a, b) => a[0] - b[0]).forEach(e => way.push(e[1])); });
    way.forEach((a, i) => { const b = way[(i + 1) % way.length], back = E[b].indexOf(a); if (a === b) return; back < 0 ? E[a].push(b) : E[b].splice(back, 1); });
    const out = [], side = Math.sign(wind(P)); for (let k = 0; k < V.length; k++) while (E[k].length) { const o = []; let a = k; while (E[a].length) { o.push(V[a]); a = E[a].pop(); } if (o.length > 2 && wind(o) * side > 0) out.push(o); } return out;
  }
  function* tissue(D, pulls, F, parts) {
    const Z = yield* pack(D, pulls, F, true), gap = Math.max(1, F * .0042), cell = F * .16, G = new Map(), out = [], whole = parts.flatMap(p => p.length > 1 && p[0].length === 30 ? p.map(o => [o]) : [p]).map(slit); Z.forEach(z => { const k = Math.floor(z.x / cell) * 8192 + Math.floor(z.y / cell); G.has(k) ? G.get(k).push(z) : G.set(k, [z]); }); let n = 0;
    for (const z of Z) { let P = whole.find(o => within(o, z.x, z.y)); if (!P) continue; P = P.map(p => [p[0] - z.x, p[1] - z.y]); const w = Math.max(z.r * 3.2, F * .09); for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) P = cut(P, x, y, w);
      const a = Math.floor(z.x / cell), b = Math.floor(z.y / cell) /* two squares around it: a large cell reaches so far, else it would lie over its neighbour */; for (let i = a - 2; i <= a + 2; i++) for (let j = b - 2; j <= b + 2; j++) for (const q of G.get(i * 8192 + j) || []) { if (q === z) continue; const dx = q.x - z.x, dy = q.y - z.y, d = hyp(dx, dy); if (d < w * 2 && P.length) P = cut(P, dx / d, dy / d, (d * d + z.r * z.r - q.r * q.r) / (2 * d) - gap); }
for (let o of pieces(P)) { o = plain(calmer(o, .4), F * .034); const c = o.length > 2 ? area(o) : { a: 0 }, r = Math.sqrt(c.a); if (r > F * .018) out.push(tile(z.x + c.x, z.y + c.y, r * .56, soften(o.map(p => [p[0] - c.x, p[1] - c.y]), r * .28, Math.min(r * .28, F * .016)))); } if (!(++n & 15)) yield; }
    return out;
  }

  /* ---------- the arrangement ----------
     Name, text and shape switch take their places, the assistant is the largest circle that still fits between them. The name is as large as
     possible while the assistant keeps about two thirds of the free height. All of it is calculated from the size of the window alone. */
  /* the ways to set the tag: lines and width in em of Familjen Grotesk. PARA: the width that the paragraph needs in 2, 3, 4 ... even lines (measured, in em), so that its place is known before the typeface has come */
  const SET = { '': [2, 9.35], slim: [3, 7.2], one: [1, 17.8] }, tagged = (kind, T) => ({ kind, T, w: SET[kind][1] * T, h: SET[kind][0] * 1.04 * T });
  const PARA = [0, 0, 47.45, 32.5, 23.85, 19.3, 16.55, 14.9, 13.05, 11.15, 10.45, 9.4], ROW = 1.36, para = (n, I, X, Y) => ({ n, I, X, Y, w: PARA[n] * I, h: n * ROW * I });
  const spell = (F, x, y1, x2, y2) => [...word('Amir', F, x, y1), ...word('Goli', F, x2, y2)];
  const lines = parts => parts.flatMap(P => P.length > 1 && P[0].length === 30 ? P : [P[0]]); // the outer line of every letter: its inside stays white. The dot of an i has its own line
  const hull = P => { const p = [...P].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = l => { const o = []; for (const q of l) { for (let a, b; o.length > 1 && (a = o[o.length - 2], b = o[o.length - 1], (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]) <= 0);) o.pop(); o.push(q); } o.pop(); return o; }; return [...half(p), ...half(p.reverse())]; };
  /* the largest circle in the area a that keeps away from outlines and from rects [x0, y0, x1, y1, gap]. Of equal ones the nearest to want */
  function largest(shapes, rects, a, most, want, gap) {
    const B = shapes.map(o => ({ o, b: PATTERN.box(o) })), pull = (x, y) => hyp(x - want[0], y - want[1]) * .004, value = (x, y) => { let r = Math.min(most, x - a[0], a[2] - x, y - a[1], a[3] - y); for (const q of rects) r = Math.min(r, hyp(Math.max(q[0] - x, 0, x - q[2]), Math.max(q[1] - y, 0, y - q[3])) - q[4]); if (r > 0) for (const { o, b } of B) if (hyp(Math.max(b[0] - x, 0, x - b[2]), Math.max(b[1] - y, 0, y - b[3])) - gap < r) r = Math.min(r, PATTERN.off(o, x, y) - gap); return r - pull(x, y); };
    let best = { x: a[2], y: a[3], v: -1e9 }; const look = (x0, y0, x1, y1, d) => { for (let y = y0; y <= y1; y += d) for (let x = x0; x <= x1; x += d) { const v = value(x, y); if (v > best.v) best = { x, y, v }; } }; look(...a, 16); for (const d of [4, 1]) look(best.x - 4 * d, best.y - 4 * d, best.x + 4 * d, best.y + 4 * d, d);
    return { x: best.x, y: best.y, r: Math.floor(best.v + pull(best.x, best.y)) };
  }
  let L = null, work = null; const shots = new Map(); // the arrangement for this window, and the pictures calculated for it (see below)
  function compose(e = env) {
    const { W, head, gut, phone } = e, vh = Math.max(e.vh, head + (W < 560 ? 430 : 200)), id = [W, e.vh, head].join(); /* in a very low window (400 % zoom) the first screen is higher than the window */ if (L && L.id === id) return L;
    const free = vh - head, m = clamp(12, free * .034, 40), top = head + m, R = W - gut, sw = [gut - 2, vh - (phone ? 14 : 20) - 56, gut + 154, vh + 99, 10]; // sw: the switch
    const name = F => { const x = gut - .008 * F, y1 = top + .692 * F, y2 = y1 + .84 * F; const x2 = gut - .026 * F; return { F, x, x2, y1, y2, rims: lines(spell(F, x, y1, x2, y2)) }; };
    const near = F => clamp(10, F * .04, 34), fit = (n, rects, area, most, want) => largest(n.rims, rects, area, most, want, near(n.F)); // the white between the letters and the assistant
    /* Owner, 30 December: the first screen holds only name, tag and assistant. The paragraph stands below it in medium size, before Work, so that no white place cuts the pattern of the first
       screen. It begins at the left edge, in line with the name (his decision: not in the middle of the page) */
    const below = b => { const X = gut, most = R - X, I0 = phone ? 19 : clamp(20, Math.min(W * .0205, free * .047), 40), k = [2, 3, 4, 5, 6, 7, 8, 9].find(k => PARA[k] * I0 <= Math.min(most, Math.max((W - 2 * gut) * .68, 560))) || 9, q = para(k, Math.min(I0, most / PARA[k]), X, vh + (phone ? 34 : clamp(46, vh * .1, 120)));
      return { ...b, words: { ...b.words, q }, height: Math.round(q.Y + q.h + (phone ? 4 : clamp(6, vh * .015, 30))) }; };
    /* wide windows: the tag at the upper right, the assistant below it */
    const wide = () => { const n = name(Math.min(free * .455, W * .265)), T = Math.min((R - n.x - 2.1 * n.F - clamp(18, W * .022, 60)) / 9.35, free * .052, Math.max(W * .0296, 26), 76), t = tagged('', T), x = R - t.w, y = n.y1 - .67 * n.F, rects = [[x, y, R, y + t.h, 22]]; return below({ ...n, slot: fit(n, rects, [gut, top, R, vh - m], free * .305, [R, vh]), rects, words: { x, y, ...t } }); };
    /* high windows: name, a strip of the pattern, tag, assistant. The tag takes three lines when that gives the assistant more room */
    const high = () => { const all = [['', clamp(23, W * .066, 54)], ['slim', clamp(21, W * .058, 48)]].map(([kind, T]) => { const t = tagged(kind, T), n = name(Math.min((R - gut) / 2.1 * .9, free * .42, (sw[1] - 8 - t.h - top) / 1.692)), y = n.y2 + clamp(24, n.F * .16, 54), rects = [sw, [gut, y, gut + t.w, y + t.h, 18]]; return { ...n, slot: fit(n, rects, [gut, top, R + 4, vh - 12], free * .37, [W * .5, vh]), rects, words: { x: gut, y, ...t } }; }), most = Math.max(...all.map(o => o.slot.r)); return below(all.find(o => o.slot.r > most * .94)); };
    /* phones held sideways: the tag right of "Goli" or, where that is too narrow, beside the switch */
    const low = () => { const y0 = head + 8, F = (sw[1] - 8 - y0) / 1.545, y1 = y0 + .692 * F, y2 = y1 + .84 * F, n = { F, x: gut, x2: gut - .026 * F, y1, y2, rims: lines(spell(F, gut, y1, gut - .026 * F, y2)) }, area = [gut, y0, R, vh - 8], x = gut + 1.664 * F + 16;
      for (let k = .42; k > .3; k -= .01) { const slot = fit(n, [], area, free * k, [R, vh / 2]), t = tagged('', clamp(19, (slot.x - slot.r - 14 - x) / 9.35, 32)), y = y2 - t.h; if (x + t.w < slot.x - slot.r - 12) return below({ ...n, slot, rects: [[x, y, x + t.w, y + t.h, 10]], words: { x, y, ...t } }); }
      const t = tagged('one', 19), X = sw[2] + 12, Y = sw[1] + 16, rects = [[X, Y, X + t.w, vh, 8]]; return below({ ...n, slot: fit(n, rects, area, free * .42, [R, vh / 2]), rects, words: { x: X, y: Y, ...t } }); };
    const best = free < 360 && W > vh * 1.3 ? low() : W > free * 1.15 ? wide() : high();
    const { x, y1, F } = best; shots.clear(); work = null; return L = { id, W, vh, sw, height: vh, box: { x: x + .01 * F, y: y1 - .69 * F, w: 2.11 * F, h: 1.54 * F }, ...best };
  }
  /* The place of the assistant for the shape of now. free: how far its shape may reach from the middle. A hexagon lies on the lattice of the page
     with every unit halved: the triangles that it cuts are divided once and then fit exactly */
  function seat() {
    const { x, y, r } = L.slot; if (env.shape === 'cells') return { x, y, r: Math.round(r * .9), free: r }; if (env.shape === 'bubbles') return { x, y, r, free: r };
    const u = env.lat.u / 2, h = env.lat.h / 2, gap = clamp(7, L.F * .03, 22), near = L.rims.filter(o => PATTERN.off(hull(o), x, y) < r * 1.5), hex = (X, Y, n) => [0, 1, 2, 3, 4, 5].map(i => [X + 2 * n * u * Math.cos(i * Math.PI / 3), Y + 2 * n * u * Math.sin(i * Math.PI / 3)]);
    const clear = P => { const b = PATTERN.box(P), p = P.flatMap((a, i) => { const c = P[(i + 1) % 6]; return [0, .25, .5, .75].map(t => [mix(a[0], c[0], t), mix(a[1], c[1], t)]); }); return b[0] > 8 && b[2] < L.W - (env.phone ? 8 : env.gut * .36) && b[1] > env.head + 6 && b[3] < L.vh - 8 && L.rects.every(q => b[2] < q[0] - 6 || b[0] > q[2] + 6 || b[3] < q[1] - 6 || b[1] > q[3] + 6 || p.every(c => hyp(Math.max(q[0] - c[0], 0, c[0] - q[2]), Math.max(q[1] - c[1], 0, c[1] - q[3])) > (env.phone ? 10 : 13))) && near.every(o => p.every(c => PATTERN.off(o, c[0], c[1]) > gap) && o.every(c => PATTERN.off(P, c[0], c[1]) > gap)); };
    const spots = []; for (let j = Math.round((y - r * .4) / h); j * h < y + r * .4; j++) for (let X = Math.round((x - r * .4) / u); X * u < x + r * .4; X++) if (!((X + j) & 1)) spots.push({ x: X * u, y: j * h, d: hyp(X * u - x, j * h - y) }); spots.sort((a, b) => a.d - b.d);
    for (let n = Math.floor(r / h); n > 3; n--) { const q = spots.find(q => clear(hex(q.x, q.y, n))); if (q) return { x: q.x, y: q.y, r: n * h, free: 2 * n * u }; }
    return { x, y, r: r * .86, free: r };
  }
  function dress() { root.classList.add('placed'); // the real text goes to its place. The letters of the h1 lie exactly behind the dots
    const { F, x, x2, y1, words: w } = L, S = h1.style, D = words.style; S.fontSize = F + 'px'; S.left = x + 'px'; h1.lastElementChild.style.marginLeft = x2 - x + 'px'; D.left = w.x + 'px'; D.top = w.y + 'px'; D.setProperty('--T', w.T + 'px'); for (const [k, v] of [['I', w.q.I], ['X', w.q.X - w.x], ['Y', w.q.Y - w.y], ['P', w.q.w]]) D.setProperty('--' + k, v + 'px'); words.className = 'words ' + w.kind;
    const line = document.createRange(); line.selectNodeContents(h1.firstElementChild); S.top = y1 - (line.getBoundingClientRect().height > 1.15 * F ? .82 : .7425) * F + 'px'; // the foot of the letters lies deeper in Familjen Grotesk than in its stand-in
    if (!env.W) return; // before the page has started only the text is placed
    L.rooms = [...words.querySelectorAll('p')].flatMap(e => { const r = document.createRange(); r.selectNodeContents(e); const q = r.getBoundingClientRect(), p = e.matches('.intro') ? env.phone ? 6 : 14 : 2; return q.width ? [[q.left - p, q.top + scrollY + (p > 2 ? 4 : 2), q.right + p, q.bottom + scrollY - 2]] : []; });
    PAGE.slot = seat();
  }
  /* the text is at its place before the typeface has come: the outlines are known already. The name is a pale shadow until the dots fill it */
  if (!env.W) { const W = root.clientWidth; compose({ W, vh: innerHeight, head: document.querySelector('header').offsetHeight, gut: Math.min(36, Math.max(16, W * .024)), phone: W < 700 }); dress(); }

  /* ---------- the pictures ---------- */
  const at = (b, ...p) => p.map(([x, y]) => ({ x: b.x + b.w * x, y: b.y + b.h * y }));
  const SIGN = { // every picture stands in the box b
    about: b => ({ parts: spell(L.F, L.x, L.y1, L.x2, L.y2), pulls: at(b, [.08, .1], [.71, .98], [.86, .02]) }),
    contact(b) { const F = Math.min(b.h / .78, b.w / .86), x = b.x + b.w / 2 - .4295 * F, y = b.y + b.h / 2 + .276 * F; return { parts: [glyph('@', F, x, y)], pulls: at(b, [.12, .1], [.62, .55], [.8, .98]) }; },
    publications(b) { // an open book: both pages follow one curve, the lines of text are cut out of them
      const w =Math.min(b.w * .94, b.h * 1.42), x = b.x + b.w / 2, H = w * .56, y = b.y + b.h / 2 - H / 2 - w * .02, g = w * .013, c = t => w * .085 * (1 - Math.sin(Math.PI * Math.min(1, t * 1.25 + .06) * .5)) - w * .02 * Math.sin(Math.PI * t), X = (t, m) => x + m * (g + (w / 2 - g) * t);
      const band = (m, a, b, u, v) => { const o = []; for (let i = 0; i <= 16; i++) { const t = mix(a, b, i / 16); o.push([X(t, m), y + c(t) + u]); } for (let i = 16; i >= 0; i--) { const t = mix(a, b, i / 16); o.push([X(t, m), y + c(t) + v]); } return o; };
      const page = (m, last) => [band(m, 0, 1, 0, H), ...[.17, .335, .5, .665].map((k, i) => band(m, .15, i === 3 ? last : .85, H * k, H * (k + .06)))];
      return { parts: [page(-1, .85), page(1, .56)], pulls: at(b, [.1, .1], [.52, .98], [.92, .12]) }; },
    activities(b) { // two speech bubbles: talks, reviews, conferences
      const k =Math.min(b.w / 1000, b.h / 740), x = b.x + b.w / 2 - 500 * k, y = b.y + b.h / 2 - 370 * k, tail = (cx, cy, r, a, tx, ty, w) => [...disc(cx, cy, r, a + w, a + TAU - w), [tx, ty]].map(p => [x + p[0] * k, y + p[1] * k]);
      return { parts: [[tail(338, 325, 318, 2.32, 55, 692, .23)], [tail(836, 462, 166, .92, 984, 692, .3)]], pulls: at(b, [.1, .12], [.55, .75], [.95, .4]) }; },
    work(b, shape) { // the Work section in short: shapes of different sizes that touch each other
      const U =Math.sqrt(b.w * b.h), gap = Math.max(5, U * .0105), R = [.212, .186, .15, .132, .108, .098, .078, .062, .056, .048, .042, .036, .03].map(r => r * U), c = { x: b.x + b.w * .47, y: b.y + b.h * .47 }, q = b.w / b.h, out = [];
      if (shape === 'hexagons') { // on the points of the lattice, so that the sides fit together and the triangles fit around them
        const { u, h } = env.lat, par = PATTERN.parity || 0, X0 = Math.ceil(b.x / u), X1 = Math.floor((b.x + b.w) / u), J0 = Math.ceil(b.y / h), J1 = Math.floor((b.y + b.h) / h); let first = null;
        for (const r of R) { const n = Math.max(1, Math.round(r * .97 / h)); let best = null; for (let j = J0 + n; j <= J1 - n; j++) for (let X = X0 + 2 * n; X <= X1 - 2 * n; X++) { if ((X + j + par) & 1) continue; if (out.some(z => { const p = Math.abs(z.X - X), q = Math.abs(z.j - j); return Math.max(q, (p + q) / 2) < z.n + n; })) continue; const x = X * u, y = j * h, w = first ? hyp((x - c.x) / q, y - c.y) : hyp(x - b.x - b.w * .32, y - b.y - n * h); if (!best || w < best.w) best = { X, j, n, w, x, y }; } if (best) { out.push(best); first = first || best; } }
        return { items: out.map(z => { const m = z.n * u * 2 - 3; return tile(z.x, z.y, z.n * h, [0, 1, 2, 3, 4, 5].map(i => [m * Math.cos(i * Math.PI / 3), m * Math.sin(i * Math.PI / 3)])); }) }; }
      for (const r of R) { let best = null; const ok = (x, y) => { if (x - r < b.x - 1 || x + r > b.x + b.w + 1 || y - r < b.y - 1 || y + r > b.y + b.h + 1) return; for (const z of out) if (hyp(z.x - x, z.y - y) < z.r + r + gap - .01) return; const v = hyp((x - c.x) / q, y - c.y); if (!best || v < best.v) best = { x, y, r, v }; };
        if (!out.length) ok(b.x + b.w * .32, b.y + r); if (out.length === 1) { const z = out[0]; for (let a = 0; a < 6.28; a += .05) ok(z.x + (z.r + r + gap) * Math.cos(a), z.y + (z.r + r + gap) * Math.sin(a)); }
        for (let i = 0; i < out.length; i++) for (let j = 0; j < i; j++) { const A = out[i], B = out[j], a = A.r + r + gap, e = B.r + r + gap, dx = B.x - A.x, dy = B.y - A.y, d = hyp(dx, dy); if (d > a + e) continue; const t = (a * a - e * e + d * d) / (2 * d), z = Math.sqrt(Math.max(0, a * a - t * t)), mx = A.x + dx * t / d, my = A.y + dy * t / d; ok(mx - dy * z / d, my + dx * z / d); ok(mx + dy * z / d, my - dx * z / d); }
        if (best) out.push(best); }
      return { items: shape === 'bubbles' ? out : out.map(z => { let P = disc(0, 0, z.r * 1.32, .3, .3 + TAU, 7); for (const q of out) if (q !== z) { const dx = q.x - z.x, dy = q.y - z.y, d = hyp(dx, dy); if (d < (z.r + q.r) * 1.4) P = cut(P, dx / d, dy / d, (d * d + z.r * z.r - q.r * q.r) / (2 * d)); } for (const [x, y, d] of [[-1, 0, z.x - b.x], [1, 0, b.x + b.w - z.x], [0, -1, z.y - b.y], [0, 1, b.y + b.h - z.y]]) P = cut(P, x, y, d + gap / 2); return tile(z.x, z.y, z.r, soften(inset(P, gap / 2), z.r * .3)); }) }; }
  };
  /* Everything about one picture, calculated once for a window size: the dots, and the outlines that the small pattern leaves free. rims: { o: outline, deep: how far its middle is from the edge } */
  const IDS = ['about', 'work', 'publications', 'activities', 'contact'];
  function* make(id, shape) { // triangles and cells fit themselves to convex shapes only, so their rims are hulls
    const F = L.F, q = PAGE.slot, outer = d => d.items ? d.items.map(z => z.poly ? z.poly.map(p => [z.x + p[0], z.y + p[1]]) : { cx: z.x, cy: z.y, r: z.r }) : shape === 'bubbles' ? lines(d.parts) : lines(d.parts).map(hull), all = [...L.rects, L.sw], clear = o => { // stands free of the assistant, the words and the switch
      if (PATTERN.off(o, q.x, q.y) < q.free + 14) return false; const b = PATTERN.box(o);
      return all.every(([x0, y0, x1, y1]) => { if (b[2] < x0 - 8 || b[0] > x1 + 8 || b[3] < y0 - 8 || b[1] > y1 + 8) return true; for (let i = 0; i <= 12; i++) for (let j = 0; j <= 4; j++) if (PATTERN.off(o, mix(x0, x1, i / 12), mix(y0, y1, j / 4)) < 8) return false; return !Array.isArray(o) || !o.some(p => p[0] > x0 - 8 && p[0] < x1 + 8 && p[1] > y0 - 8 && p[1] < y1 + 8); }); };
    let d, rims; search: for (let k = 1; k > .4; k -= .04) for (const a of [0, .5, 1]) { const w = L.box.w * k; d = SIGN[id]({ ...L.box, x: L.box.x + (L.box.w - w) * a, w }, shape); rims = outer(d); if (id === 'about' || rims.every(clear)) break search; yield; } // a sign gets smaller, or moves to the right, until it stands free
    let items = d.items; if (!items) { yield; if (shape === 'hexagons') items = yield* triangles(d.parts, d.pulls, F); else { const D = yield* distance(d.parts, Math.max(1.6, F / 135), 26); items = shape === 'cells' ? yield* tissue(D, d.pulls, F, d.parts) : yield* pack(D, d.pulls, F); } }
    return { id, items, rims: rims.map(o => { const b = PATTERN.box(o); return { o, deep: Math.min(b[2] - b[0], b[3] - b[1]) / 2 }; }) };
  }
  const keep = w => { const v = finish(w.job); shots.set(w.key, v); if (w === work) work = null; return v; };
  const shot = id => { const key = id + env.shape; return shots.get(key) || keep(work && work.key === key ? work : { key, job: make(id, env.shape) }); };
  /* the signs, and the name in the other two shapes, are made ready one after the other while nothing moves */
  const soon = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 900 }) : f => setTimeout(() => { const t = performance.now(); f({ timeRemaining: () => 9 + t - performance.now() }); }, 60); let asked = false;
  function prepare() { if (asked) return; asked = true; soon(d => { asked = false; if (!L || moving) return setTimeout(prepare, 200);
    if (!work) { const next = [...IDS.map(i => [i, env.shape]), ...['bubbles', 'hexagons', 'cells'].map(q => ['about', q])].find(q => !shots.has(q[0] + q[1])); if (!next) return; work = { key: next.join(''), job: make(...next) }; }
    const w = work; let r; do r = w.job.next(); while (!r.done && d.timeRemaining() > 3); if (r.done && w === work) { shots.set(w.key, r.value); work = null; } prepare(); }); }

  /* ---------- the dots ---------- */
  const MAX = 4000, B = Object.fromEntries(['x', 'y', 'r', 'vx', 'vy', 'vr', 'tx', 'ty', 'tr', 'wait'].map(k => [k, new Float32Array(MAX)])), poly = new Array(MAX).fill(null), then = new Array(MAX).fill(null), form = new Array(MAX).fill(null);
  let used = 0, now = 'about', rims = [], poles = [], waves = [], route = null, T = 0, stiff = 88, old = null, last = null, opened = false, moving = false;
  const N = 24, ROUND = Array.from({ length: N }, (_, k) => [Math.cos(k * TAU / N), Math.sin(k * TAU / N)]);
  const rays = P => !P ? ROUND : ROUND.map(([dx, dy]) => { let m = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const ex = P[i][0] - P[j][0], ey = P[i][1] - P[j][1], d = dx * ey - dy * ex; if (Math.abs(d) < 1e-6) continue; const t = (P[j][0] * ey - P[j][1] * ex) / d, u = (P[j][0] * dy - P[j][1] * dx) / d; if (t > m && u >= -.001 && u <= 1.001) m = t; } return [dx * m / P.size, dy * m / P.size]; }); // the same tile as 24 points, to turn one form into another
  /* give every dot of the new picture the nearest free dot of the old one. If none is near, a new one grows in place */
  function cast(items, delay) {
    const free = [], cell = 90, G = new Map(), key = (x, y) => Math.floor(x / cell) * 4096 + Math.floor(y / cell), reach = Math.max(170, L.F * .5), steps = Math.ceil(reach / cell); for (let i = 0; i < used; i++) { B.tr[i] = B.wait[i] = 0; if (B.r[i] > .6) { const k = key(B.x[i], B.y[i]); G.has(k) ? G.get(k).push(i) : G.set(k, [i]); } else free.push(i); }
    for (const z of [...items].sort((a, b) => b.r - a.r)) { let best = -1, m = reach * reach; const a = Math.floor(z.x / cell), b = Math.floor(z.y / cell);
      for (let i = a - steps; i <= a + steps; i++) for (let j = b - steps; j <= b + steps; j++) { const l = G.get(i * 4096 + j); if (l) for (const q of l) { const dx = B.x[q] - z.x, dy = B.y[q] - z.y, d = dx * dx + dy * dy + (B.r[q] - z.r) ** 2 * 3; if (B.tr[q] === 0 && d < m) { m = d; best = q; } } }
      if (best < 0) { best = free.length ? free.pop() : used < MAX ? used++ : -1; if (best < 0) continue; B.x[best] = z.x; B.y[best] = z.y; B.r[best] = B.vx[best] = B.vy[best] = B.vr[best] = 0; }
      B.tx[best] = z.x; B.ty[best] = z.y; B.tr[best] = z.r; B.wait[best] = delay(z.x, z.y); const p = poly[best], q = z.poly || null, f = form[best]; then[best] = q; if (p === q && !f) continue;
      if (B.r[best] < 1) { poly[best] = q; form[best] = null; } else if (!f && p && q && p.length === 3 && q.length === 3 && p[0][1] * q[0][1] > 0) poly[best] = q; else if (!p || !q || B.r[best] > 7) { const a = (f ? f.o : rays(p)).map(v => [...v]); form[best] = { a, b: rays(q), t: 0, o: a.map(v => [...v]) }; poly[best] = q; } }
  }
  /* the white rings around the letters close behind the old picture and open around the new one */
  const SHUT = q => -q.deep - env.lat.s * 2, RING = () => env.shape === 'bubbles' ? 4 : 6;
  function ring(list, delay) { for (const q of rims) if (!list.includes(q.src)) { q.to = SHUT(q); q.wait = 0; } for (const q of list) { const e = rims.find(p => p.src === q); if (e) { e.to = RING(); continue; } const b = PATTERN.box(q.o); rims.push({ src: q, o: q.o, deep: q.deep, gap: SHUT(q), to: RING(), wait: delay((b[0] + b[2]) / 2, (b[1] + b[3]) / 2) }); } }
  function settle() { route = null; for (const p of poles) { p.x = p.tx; p.y = p.ty; } for (let i = 0; i < used; i++) { B.x[i] = B.tx[i]; B.y[i] = B.ty[i]; B.r[i] = B.tr[i]; B.vx[i] = B.vy[i] = B.vr[i] = B.wait[i] = 0; poly[i] = then[i]; form[i] = null; } rims = rims.filter(q => q.to > 0); for (const q of rims) { q.gap = q.to; q.wait = 0; } old = null; waves = []; }
  function show(id, from, jump, when) {
    now = id; const S = shot(id), o = from || at(L.box, [.5, .5])[0], delay = jump ? () => 0 : when || ((x, y) => Math.min(.26, hyp(x - o.x, y - o.y) / 5200)); stiff = 88; cast(S.items, delay); ring(S.rims, delay); if (jump || env.still) settle(); else moving = true; PAGE.wake(part);
  }
  /* where the small pattern swells: around the assistant and around the switch, in high windows at the right edge. r: the pole is a disc, less than 0: it stays weaker than the letters beside it */
  function mark() { const { x, y, free: r } = PAGE.slot, b = L.box, tall = L.words.y > L.y1; poles = [{ x: x + r * .22, y: y + r * .3, r: r * .86, k: 1 }, tall ? { x: L.W + 10, y: b.y + b.h * .8, r: env.phone ? env.shape === 'cells' ? -56 : -22 : 0, k: 1.05 } : { x: (L.sw[0] + L.sw[2]) / 2, y: L.sw[1] + 28, r: 6, k: 1.1, go: 1 }].map(p => ({ ...p, tx: p.x, ty: p.y })); }

  /* the opening: an even lattice, then the poles travel through it and the name comes up behind them */
  function open() {
    opened = true; const S = shot('about'), b = L.box, from = [{ x: b.x - 60, y: b.y - 40 }, { x: b.x + b.w * 1.02, y: b.y + b.h * .9 }], mid = [{ x: b.x + b.w * .5, y: b.y + b.h * .3 }, { x: b.x + b.w * .5, y: b.y + b.h * .7 }];
    route = poles.map((p, i) => t => { t = 1 - (1 - clamp(0, t / .82, 1)) ** 2.2; const u = 1 - t; return { x: u * u * from[i].x + 2 * u * t * mid[i].x + t * t * p.tx, y: u * u * from[i].y + 2 * u * t * mid[i].y + t * t * p.ty }; }); poles.forEach((p, i) => Object.assign(p, route[i](0)));
    const near = L.F * .36, path = []; for (let i = 0; i <= 22; i++) path.push([i / 22 * .62, ...route.map(f => f(i / 22 * .62))]); const when = (x, y) => { for (const [t, ...q] of path) for (const p of q) if (hyp(p.x - x, p.y - y) < near) return .05 + t; return .6; };
    used = 0; rims = []; stiff = 96; ring(S.rims, when); const { s, h } = env.lat, taken = new Set(), dot = env.shape === 'bubbles';
    for (const z of [...S.items].sort((a, b) => b.r - a.r)) { if (used >= MAX) break; const i = used++, j = Math.round((z.y - s / 2) / h), o = (j & 1) * s / 2 + env.W / 2, x = o + Math.round((z.x - o) / s) * s, y = s / 2 + j * h, k = x + '/' + y; // a bubble starts at a dot of the lattice
      B.x[i] = dot ? x : z.x; B.y[i] = dot ? y : z.y; B.r[i] = dot && !taken.has(k) ? s * .12 : 0; taken.add(k); B.tx[i] = z.x; B.ty[i] = z.y; B.tr[i] = z.r; B.vx[i] = B.vy[i] = B.vr[i] = 0; B.wait[i] = when(z.x, z.y); poly[i] = then[i] = z.poly || null; form[i] = null; }
    T = 0; moving = true; PAGE.wake(part);
  }

  /* ---------- moving and drawing ---------- */
  const WAVE = 1.4, SPREAD = 2700;
  function tick(dt) {
    let busy = false; if (env.still) { settle(); return moving = false; }
    if (route) { T += dt; poles.forEach((p, i) => Object.assign(p, route[i](T))); busy = true; if (T > .84) { route = null; prepare(); } }
    for (const q of rims) { if (q.wait > 0) { q.wait -= dt; busy = true; continue; } const d = q.to - q.gap; if (Math.abs(d) > .2) { q.gap += d * (1 - Math.exp(-dt * 11)); busy = true; } else q.gap = q.to; } rims = rims.filter(q => q.to > 0 || q.gap > q.to + 1);
    const h = dt / 2, K = stiff, D = 2 * Math.sqrt(K) * .9, turn = 1 - Math.exp(-dt * 11);
    for (let i = 0; i < used; i++) { if (B.wait[i] > 0) { B.wait[i] -= dt; busy = true; continue; } let tr = B.tr[i]; if (poly[i] !== then[i]) { if (B.r[i] > Math.min(6, tr * .5)) tr = 0; else poly[i] = then[i]; } // a small tile closes, takes its new form and opens again
      for (let k = 0; k < 2; k++) { B.vx[i] += ((B.tx[i] - B.x[i]) * K - B.vx[i] * D) * h; B.vy[i] += ((B.ty[i] - B.y[i]) * K - B.vy[i] * D) * h; B.vr[i] += ((tr - B.r[i]) * K * (tr ? 1 : 2.4) - B.vr[i] * D) * h; B.x[i] += B.vx[i] * h; B.y[i] += B.vy[i] * h; B.r[i] += B.vr[i] * h; }
      if (Math.abs(B.tx[i] - B.x[i]) + Math.abs(B.ty[i] - B.y[i]) + Math.abs(B.tr[i] - B.r[i]) > .15) busy = true; const f = form[i]; if (f) { busy = true; f.t += (1 - f.t) * turn; if (f.t > .985) form[i] = null; else for (let j = 0; j < N; j++) { f.o[j][0] = mix(f.a[j][0], f.b[j][0], f.t); f.o[j][1] = mix(f.a[j][1], f.b[j][1], f.t); } } }
    if (old) { old.t += dt; busy = true; if (old.t * SPREAD > hyp(env.W, part.y1)) old = null; }
    for (const w of waves) w.t += dt; waves = waves.filter(w => w.t < WAVE); return moving = busy || waves.length > 0;
  }
  function field(g, holes) { // the small pattern of the page around the name
    const F = window.FIGURE, rings = waves.map(w => { const u = w.t / WAVE; return { x: w.x, y: w.y, R: 20 + w.far * (1 - (1 - u) ** 1.8), k: (1 - u) ** 1.1 * Math.min(1, w.t * 12) }; }), f = F && F.ripple, calm = part.calm, reach = env.phone ? 46 : clamp(60, env.W * .058, 110), here = F && F.k != null ? F.k : 1, at = here < 1 && F.at || [0, 0, 1], away = (1 - here) * reach * 1.6; // when the assistant leaves, the swelling behind him goes along and closes, nothing stays where he stood
    const wave = !rings.length ? f ? (x, y) => f(x, y) * calm(y) : null : (x, y) => { let v = f ? f(x, y) : 0; for (const w of rings) { const z = (hyp(x - w.x, y - w.y) - w.R) / 46; if (z > -2.4 && z < 2.4) v = Math.max(v, .8 * w.k * Math.exp(-z * z)); } return v * calm(y); };
    PATTERN.draw(g, { y0: part.y0, y1: part.y1, calm, reach, big: .92, far: (x, y) => { let m = 1e9; for (let i = 0; i < poles.length; i++) { const p = poles[i]; m = Math.min(m, i ? Math.max(0, hyp(x - p.x, y - p.y) - p.r) * p.k + (p.go ? away * 1.4 : 0) : Math.max(0, hyp(x - p.x - at[0], y - p.y - at[1]) - p.r * at[2]) + away); } return m; }, holes, rooms: L.rooms, ripple: wave, pointer: part.pointer });
    return rings;
  }
  function paint(g) {
    const F = window.FIGURE, mine = F ? F.holes() : [], holes = [...mine.filter(Boolean).map(q => q.o ? q : { o: q }), ...rims.filter(q => q.gap > -q.deep - 8)]; let rings;
    if (old) { const R = Math.max(0, old.t * SPREAD), H = part.y1 - part.y0; g.save(); g.beginPath(); g.arc(old.x, old.y, R, 0, TAU); g.clip(); rings = field(g, holes); g.restore(); g.save(); g.beginPath(); g.rect(0, part.y0, env.W, H); g.arc(old.x, old.y, R, 0, TAU, true); g.clip(); g.drawImage(old.c, 0, part.y0, env.W, H); g.restore(); g.fillStyle = env.colors.blue; } else rings = field(g, holes);
    const P = part.pointer && part.pointer.a > .01 ? part.pointer : null, moved = P || rings.length; let ox = 0, oy = 0, up = 0; // where the pointer and the waves move a dot, and how much they swell it
    const feel = (x, y) => { ox = oy = up = 0; if (P) { const a = P.x - x, b = P.y - y, e = a * a + b * b; if (e < 48000) { const q = P.a * Math.exp(-e / 9000); up = q; ox = a * q * .13; oy = b * q * .13; } }
      for (const w of rings) { const a = x - w.x, b = y - w.y, d = Math.sqrt(a * a + b * b) || 1, z = (d - w.R) / 46; if (z > -2.4 && z < 2.4) { const q = w.k * Math.exp(-z * z); up = Math.max(up, q * 1.6); ox += a / d * q * 9; oy += b / d * q * 9; } } };
    for (let i = 0; i < used; i++) { let r = B.r[i]; if (r < .5) continue; const x = B.x[i], y = B.y[i]; if (moved) { feel(x, y); r += Math.min(3, r * .16) * up; } g.beginPath(); const m = form[i], q = m ? m.o : poly[i], X = x + ox * .6, Y = y + oy * .6;
      if (q) { const f = m ? r : r / q.size; for (let j = 0; j < q.length; j++) j ? g.lineTo(X + q[j][0] * f, Y + q[j][1] * f) : g.moveTo(X + q[0][0] * f, Y + q[0][1] * f); } else g.arc(X, Y, r, 0, TAU); g.fill(); }
  }

  /* ---------- the section ---------- */
  function turned(s, before) { // another shape was chosen: the new pattern opens in a circle around the button, the old one stays outside of it. A letter changes when the circle reaches it
    const b = document.querySelector('#shapes [aria-pressed=true]').getBoundingClientRect(), o = { x: b.left + b.width / 2, y: b.top + scrollY + b.height / 2 }, c = document.createElement('canvas'), g = c.getContext('2d'), k = env.dpr, { shape, lat } = env, fresh = poles;
    c.width = s.ink.width; c.height = s.ink.height; g.setTransform(k, 0, 0, k, 0, -s.y0 * k); old = route = null; env.shape = before.shape; env.lat = before.lat; poles = before.poles; try { field(g, rims.filter(q => q.to > 0)); } finally { env.shape = shape; env.lat = lat; poles = fresh; }
    old = { c, x: o.x, y: o.y, t: 0 }; rims = []; show(now, null, false, (x, y) => Math.max(0, hyp(x - o.x, y - o.y) - 40) / SPREAD); for (const q of rims) { q.gap = q.to; q.wait = 0; }
  }
  const part = PAGE.add('about', {
    size() { compose(); dress(); return L.height; },
    layout(s, { jump, why }) {
      const before = last; compose(); dress(); mark(); last = { shape: env.shape, lat: env.lat, poles, L }; root.classList.add('drawn');
      if (!opened && !env.still && scrollY < env.vh * .5) return open(); opened = true;
      if (why === 'shape' && !jump && before && before.L === L) turned(s, before); else { used = 0; rims = []; show(now, null, true); } prepare();
    }, tick, paint
  });
  /* the typeface came late: the white space for the text follows it, and the page itself if the head bar has another height now */
  if (document.fonts) document.fonts.addEventListener('loadingdone', () => { if (!L) return; if (document.querySelector('header').offsetHeight !== env.head) PAGE.build('size'); else { dress(); PAGE.wake(part); } });

  /* ---------- the menu talks to the dots ---------- */
  let back = 0, tour = 0, turn = 0; const nav = [...document.querySelectorAll('header nav a')];
  const hint = id => nav.forEach(a => a.classList.toggle('hint', a.dataset.id === id));
  const change = id => { clearTimeout(back); if (id === now || !L || !opened) return; const a = nav.find(a => a.dataset.id === id), b = a && a.getBoundingClientRect(); show(id, b && { x: b.left + b.width / 2, y: b.top + scrollY + b.height / 2 }); };
  const quiet = () => { if (tour) { clearTimeout(tour); tour = 0; hint(); if (now !== 'about') back = setTimeout(change, 60, 'about'); } };
  PAGE.on('hot', id => { quiet(); hint(); clearTimeout(back); if (id && part.seen) change(id); else if (now !== 'about') back = setTimeout(change, 110, 'about'); });
  PAGE.on('go', id => { quiet(); if (id === 'about') change('about'); });
  PAGE.on('scroll', y => { if (L) document.querySelector('header').classList.toggle('named', y > L.y2 - env.head); if (y > 8) quiet(); if (now !== 'about' && !part.seen) { clearTimeout(back); hint(); show('about', null, true); } }); // a visitor who comes back finds the name again
  /* Without a mouse nobody points at the menu. So the four signs pass by once, slowly, some time after the opening, each with its menu entry. Any touch ends this */
  const pass = i => { const id = IDS[i]; hint(id); change(id || 'about'); tour = id ? setTimeout(pass, 1700, i + 1) : 0; };
  PAGE.on('start', () => { let seen = ''; try { seen = sessionStorage.getItem('signs'); sessionStorage.setItem('signs', 1); } catch (e) {} if (env.touch && !env.still && !seen && scrollY < 8) tour = setTimeout(pass, 4600, 1); });
  addEventListener('pointerdown', quiet, { passive: true });
  /* a click sends a wave through all dots. On the name it also shows the next sign for a moment */
  part.el.addEventListener('click', e => { if (!L || String(getSelection())) return; const x = e.clientX, y = e.clientY + scrollY, b = L.box; if (!env.still) { waves.push({ x, y, t: 0, far: Math.min(1300, hyp(Math.max(x, env.W - x), Math.max(y, env.vh - y)) * 1.05) }); if (waves.length > 3) waves.shift(); PAGE.wake(part); }
    if (x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h) { turn = turn % 4 + 1; hint(IDS[turn]); change(IDS[turn]); back = setTimeout(() => { hint(); change('about'); }, 1900); } });
})();
