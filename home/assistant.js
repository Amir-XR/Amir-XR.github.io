/* The assistant. One figure in one shape: large in About, small at the lower right while somebody reads, and the panel is the same shape once more, opened.
   His place follows the scrolling directly. Everything else (waving, looking, opening) moves on soft springs. At rest nothing is drawn.
   He is one picture with a depth map, so the head can really turn, and one sheet of pictures for the arm. How they were made: source/assistant/render. */
(() => {
  'use strict';
  const { env, clamp, smooth } = PAGE, C = env.colors, root = document.documentElement, TURN = Math.PI * 2, mix = (a, b, t) => a + (b - a) * t, make = (tag, o) => Object.assign(document.createElement(tag), o);
  const btn = document.getElementById('assistant'), box = make('div', { id: 'figure' }), ink = make('canvas'), g = ink.getContext('2d'), hello = make('p', { id: 'hello', innerHTML: '<svg aria-hidden="true"><path/></svg><span>Hello,<br>I’m Amir’s<br>assistant.</span>' });
  ink.setAttribute('aria-hidden', 'true'); document.getElementById('page').before(box); box.append(ink, btn, hello); // before the page: soon reached with the keyboard
  btn.setAttribute('aria-haspopup', 'dialog'); btn.setAttribute('aria-expanded', 'false');

  /* ---------- places in the picture of the figure ----------
     All in units of the picture: the hair begins at 29, the chin is at 385. A cut is a place and the inner radius of the shape around it */
  const CHEST = { x: 482, y: 404, r: 446 }, FACE = { x: 452, y: 214, r: 206 }, FOOT = 872; // FOOT: here the panel cuts him
  const META = {"R":[146,24,826,900],"W":1024,"H":2016,"frames":[[584,724,324,409,628,446,988,900],[0,1194,324,409,628,446,988,900],[328,1194,320,409,628,446,984,900],[652,1194,317,409,628,446,980,900],[0,1607,311,409,628,446,973,900],[315,1607,302,409,628,446,964,900],[286,724,294,427,628,426,955,900],[0,724,282,466,628,382,941,900],[504,0,269,496,628,349,927,900],[242,0,258,517,628,326,915,900],[621,1607,182,409,628,446,830,900],[0,0,238,720,721,324,911,900]],"NX":32,"NY":26,"RB":[146,24,826,530],"relief":"bv91/3X/df91/3f/fv+G/5D/xv+A/4L/g/+F/4X/h/+M/43/h/+D/3f/d/98/3n/d/92/27/bP9o/2v/d/93/3f/Z/9u/3X/df91/3X/d/9//4b/kP/G/4v/j/+p/7f/tv+o/5n/hf94/3f/fP97/3f/dv9w/2z/aP9p/3f/d/93/3f/Z/9n/27/df91/3X/df94/3//hv+d/87/1v/U/8//yf+7/6z/nP95/3z/e/93/3b/cP9s/2j/af92/3f/d/93/3f/Z/9n/2f/bv91/3X/df91/3j/gP+x/8v/1P/Z/9f/1f/K/7z/q/+P/3v/d/92/3D/bP9p/2n/dv93/3f/d/93/3f/Z/9n/2f/Z/90/3X/df91/3X/ev+w/8D/yf/V/9X/0f/J/7//rv+W/3n/d/90/2z/av9n/3X/d/93/3f/d/93/3f/Z/9n/2f/Z/9n/3T/dv92/3f/eP+j/73/yv/Q/9L/0f/M/8H/r/+Y/3j/df9s/2r/Z/9y/3f/d/93/3f/d/93/3f/Z/9n/2f/Z/9n/2f/cv9z/3L/dP+q/8X/z//V/9b/1v/S/8n/t/+b/3j/bf9r/2f/cv93/3f/d/93/3f/d/93/3f/Z/9n/2f/Z/9n/2f/Z/9x/3D/b/+0/8r/0//Y/9n/2f/W/87/vf+e/3P/bf9n/3L/d/93/3f/d/93/3f/d/93/3f+Z/9n/2f/Z/9n/2f/Z/9o/2z/bP+5/8//1//b/9z/3P/Y/9L/wv+g/3D/Z/9u/3f/d/93/3f/d/93/3f/d/93/3FkZv9m/2b/Zv9m/2b/Z/9n/2f/bv+9/8v/zv/V/9n/1P/S/9D/xP+i/3D/c/93/3f/d/92/3b/dv92/3b/dv9yk3UdY/9j/2P/Y/9k/2T/ZP9k/2X/aP+3/8X/yv/V/97/z//O/8r/wf+m/3v/df91/3T/dP90/3T/dP90/3T/cZN0HoYPYP9g/2D/YP9f/1//X/9e/17/X/+8/8f/zP/l/+r/2f/Q/83/xf+t/3b/cP9w/3D/cf9x/3H/cf9x/3CTdB6BE4UKXPVe/17/Xv9d/13/Xf9d/13/Yv/B/8v/0v/s/+//4//U/9H/yf+w/3b/b/9v/2//b/9v/2//b/9v5HIhfBaKCocILyNb9V3/Xf9d/13/Xf9d/2D/bf/A/83/1P/f/+P/3v/W/9L/yP+t/33/cv9v/2//b/9v/2//b+RxK3wWigqECaQCJgIvI1v1Xf9d/13/Xf9g/2v/dv+7/8z/1v/i/+T/3//X/9D/xP+o/4L/ef9z/2//b/9v/27kcSt4GYoKhAmgA68BIQEmAi8jW/Vd/13/X/9r/3X/k/+w/8n/0v/f/+H/3f/U/87/vf+h/43/gf95/3H/b/9u93EreBmLC4QJoAOtAbYAHgAhASYCLyNd/V//Z/91/5L/mf+n/8X/0f/b/93/2//T/8n/s/2U55f/jf+B/3j/ce9wQHgZiwuCCqADrQG0AL0AHAAeACEBJgIvJF3Zdf+S/5j/nv+v/7j90P/d/9//3P/R/8D+l7qHlIOQgI51bXV1cCl2G4sLggqbBK0BtAC8AMQAFwAcAB4AIQEnAikGRlaT9J7/rv+g7IScsu7V/9n/0/668aCrkGp7UnVMcUZxOXAldhuJDIIKmwSrAbQAvADDAMgAIgAXABwAHwAiAScCKQQ4I2hwi618hXtnk6Cr2LLartOjopxpkFF6TnJIcT1vKXUdhg+FCpQFqQGyALoAwQDGAMoALAAiABcAHAAgACIBJwIqBS0IQA9OI3RMiFucf6OAoneeWptPkkuBRXI8cCh0HoYPhQqNB6kBsgC5AMEAxgDKAMQAKQAsACIAFwAcACAAIgEoAyoFLQhJEl8vh0uVTZxNnUqeR5tBlTeMK4gbgxSBEoYKjQenArIAuQDAAMYAygDFAL4AKAApACwAIgAYABwAIQAlASkDMQVQCnAihTWROZg5nDaeMJ0lnRadC5sImQeZBpYFpwKwALkAwADFAMoAxQC/ALsAJAAoACkALAAeAB0AKQA8AUgBVAJqBIAMixaVG5wboRmmD6gHqQSrArABuQHBAMcAxQC+AMEAxQDLAMUAvwC7ALcAIQAkACgAKQAvADsASgBXAGIAbAF7AYgEkgadCKMGqQWuA7QBuQC+AMYAzQDTANoA3gDfANQAzADGAL8AuwC6ALYAIAAhACQAKwA/AE4AXABqAHUAgACNAJYBnwGoAa8BtgG9AMMAyQDPANYA2wDgAOkA6wDqAOUA2gDGALsAugCxAMQAGgAgACQAOwBQAGAAbgB9AIgAkgCdAKUArAC1AL0AxADMANEA1wDcAOIA5gDsAPIA9QDzAOwA5ADXALsAsgDEAL0A","lo":-0.1313854224503129,"hi":0.14746758874024093};
  /* the raised hand in the ten pictures of the arm, seen from the last one: x, y of its middle, turn, size (measured by source/assistant/render/reg.cjs) */
  const PALM = [[884, 781, .917, .739], [884, 732, .711, .806], [885, 693, .554, .867], [884, 652, .418, .918], [881, 610, .312, .952], [875, 571, .227, .975], [868, 538, .154, .989], [856, 499, .087, 1.002], [845, 471, .036, 1.005], [835, 450, 0, 1]], ELBOW = [775, 890];

  /* ---------- the figure ----------
     deep(): with WebGL. The picture lies on a relief, so the head turns. Between two pictures of the arm each of them is bent until both hands lie
     on each other, so there is only one hand while they change */
  const VS = `#version 300 es
    in vec2 p, d; uniform vec4 view, src; uniform vec3 turn, bend; uniform vec2 palm; uniform vec4 move; out vec2 at, uv;
    vec2 rot(vec2 v, float a) { float c = cos(a), s = sin(a); return vec2(c * v.x - s * v.y, s * v.x + c * v.y); }
    void main() {
      at = p; uv = p * src.xy + src.zw; vec3 q = vec3(p - vec2(457., 323.), d.x), a = turn * d.y; q.xz = rot(q.xz, -a.x); q.yz = rot(q.yz, -a.y); q.xy = rot(q.xy, a.z); vec2 o = q.xy + vec2(457., 323.);
      o = mix(o, rot(o - palm, move.z) * move.w + move.xy, d.y);
      float h = smoothstep(610., 500., p.y); o = rot(o - vec2(820., 565.), bend.y * h) + vec2(820., 565.); o = rot(o - vec2(779., 882.), bend.x) + vec2(779., 882.);
      o = rot(o - vec2(464., 960.), bend.z) + vec2(464., 960.); o = (o - view.xy) / view.z; gl_Position = vec4(o.x, -o.y, -q.z * .001, 1.); }`;
  /* the pictures of the arm replace the right part of the figure, with a soft seam in the shirt */
  const FS = `#version 300 es
    precision highp float; in vec2 at, uv; uniform sampler2D pic; uniform vec4 m0, m1; uniform vec3 k; out vec4 col;
    float seam(vec4 m) { vec2 s = smoothstep(m.xy, m.xy + 9., at); return s.x * s.y; }
    void main() { float a = k.x * seam(m0), b = k.y * seam(m1); col = texture(pic, uv, -.45) * (k.z < .5 ? 1. - a - b : k.z < 1.5 ? a : 1.); if (k.z < .5 && texture(pic, uv).a < .1) discard; }`; // what turns away lies behind
  /* how strongly a place in a picture of the arm goes along with the hand: 1 in the hand, less and less towards the elbow, 0 in the shirt */
  const follow = ([hx, hy], x, y) => { const a = hx - ELBOW[0], b = hy - ELBOW[1], u = x - ELBOW[0], v = y - ELBOW[1], l = Math.hypot(a, b), s = (u * a + v * b) / l / l; return Math.max(1 - smooth(118, 150, Math.hypot(x - hx, y - hy)), s < 1 ? smooth(.05, .75, s) * (1 - smooth(45, 80, Math.abs(u * b - v * a) / l)) : 0); };
  function deep(rest) {
    const c = make('canvas', { width: 2, height: 2 }), gl = c.getContext('webgl2'); if (!gl) return null;
    const P = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(P, o); }
    gl.bindAttribLocation(P, 0, 'p'); gl.bindAttribLocation(P, 1, 'd'); gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) return null; gl.useProgram(P);
    const U = {}; for (const n of ['view', 'src', 'turn', 'bend', 'palm', 'move', 'm0', 'm1', 'k']) U[n] = gl.getUniformLocation(P, n); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1);
    const texture = i => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE); return t; };
    const mesh = (nx, ny, at) => { const v = [], ix = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) v.push(...at(i, j)); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
      const V = gl.createBuffer(), I = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, V); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, I); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW); return { V, I, n: ix.length }; };
    const draw = m => { gl.bindBuffer(gl.ARRAY_BUFFER, m.V); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 16, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 16, 8); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.I); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0); };
    const [x0, y0, x1, y1] = META.R, [a0, b0, a1, b1] = META.RB, { NX, NY } = META, raw = atob(META.relief), PER = 1239.5; // units of the picture in one metre
    const body = mesh(NX, NY + 1, (i, j) => { const k = (j * (NX + 1) + i) * 2; return j > NY ? [mix(a0, a1, i / NX), y1, 0, 0] : [mix(a0, a1, i / NX), mix(b0, b1, j / NY), (raw.charCodeAt(k) / 255 * .32 - .16) * PER, raw.charCodeAt(k + 1) / 255]; });
    const pic = texture(rest), arm = []; let sheet = null; const uv = (f, w, h) => [f[2] / (f[6] - f[4]) / w, f[3] / (f[7] - f[5]) / h, (f[0] - f[4] * f[2] / (f[6] - f[4])) / w, (f[1] - f[5] * f[3] / (f[7] - f[5])) / h];
    const F = META.frames, last = F.length - 2;
    return { canvas: c, get ready() { return !!sheet; },
      arms(i) { sheet = texture(i); F.forEach((f, k) => arm.push({ ...mesh(12, 24, (a, b) => { const x = mix(f[4], f[6], a / 12), y = mix(f[5], f[7], b / 24); return [x, y, 0, PALM[k] ? follow(PALM[k], x, y) : 0]; }), box: f.slice(4), src: uv(f, i.naturalWidth, i.naturalHeight), palm: PALM[k] })); },
      /* v: {x, y, e} what the picture shows: the middle and half the side; n: pixels of its side; s: {yaw, pitch, roll, lean, arm 0..11, swing, wag} */
      draw(n, v, s) {
        if (c.width < n) c.width = c.height = n; gl.viewport(0, c.height - n, n, n); gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST);
        let f = sheet ? clamp(0, s.arm, last + 1) : 0; if (f > last) f = f > last + .5 ? last + 1 : last; const i = Math.min(last, Math.floor(f)), u = f > last ? 1 : f - i, t = i && i < last ? smooth(.3, .7, u) : u, A = i ? arm[i - 1] : null, B = u ? arm[Math.min(last, i)] : null, NO = [1e4, 1e4, 0, 0];
        const at = A && B && A.palm && B.palm ? A.palm.map((v, j) => mix(v, B.palm[j], u)) : null, bent = q => { if (at && q) { gl.uniform2f(U.palm, q.palm[0], q.palm[1]); gl.uniform4f(U.move, at[0], at[1], at[2] - q.palm[2], at[3] / q.palm[3]); } else { gl.uniform2f(U.palm, 0, 0); gl.uniform4f(U.move, 0, 0, 0, 1); } }; bent();
        gl.uniform4f(U.view, v.x, v.y, v.e, 0); gl.uniform3f(U.turn, s.yaw, s.pitch, s.roll); gl.uniform3f(U.bend, 0, 0, s.lean); gl.uniform4fv(U.m0, A ? A.box : NO); gl.uniform4fv(U.m1, B ? B.box : NO); gl.uniform3f(U.k, f > last ? 0 : 1 - t, t, 0);
        gl.uniform4f(U.src, 1 / (x1 - x0), 1 / (y1 - y0), -x0 / (x1 - x0), -y0 / (y1 - y0)); gl.bindTexture(gl.TEXTURE_2D, pic); draw(body); if (!f) return c;
        gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.bindTexture(gl.TEXTURE_2D, sheet); gl.uniform3f(U.turn, 0, 0, 0);
        for (const [q, w] of [[A, f > last ? 0 : 1 - t], [B, t]]) if (q && w) { gl.uniform4fv(U.m0, q.box); gl.uniform3f(U.k, w, 0, 1); gl.uniform4fv(U.src, q.src); bent(q); draw(q); }
        if (f > last) { bent(); const q = arm[last + 1]; gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.uniform3f(U.k, 1, 0, 2); gl.uniform4fv(U.src, q.src); gl.uniform3f(U.bend, s.swing, s.wag, s.lean); draw(q); }
        return c; } };
  }
  const solid = rest => { try { return deep(rest); } catch (e) { return null; } }; // some frames do not let WebGL read a picture
  /* flat(): the same without WebGL. The head stays, the arm moves in steps */
  function flat(rest) {
    const c = make('canvas', { width: 2, height: 2 }), g = c.getContext('2d'), F = META.frames, last = F.length - 2, [x0, y0, x1, y1] = META.R; let sheet = null;
    return { canvas: c, get ready() { return !!sheet; }, arms(i) { sheet = i; },
      draw(n, v, s) {
        if (c.width < n) c.width = c.height = n; const k = n / 2 / v.e, f = sheet ? Math.round(clamp(0, s.arm, last + 1)) : 0; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.setTransform(k, 0, 0, k, n / 2 - v.x * k, n / 2 - v.y * k); g.imageSmoothingQuality = 'high'; g.save(); g.beginPath(); g.rect(v.x - v.e, v.y - v.e, 2 * v.e, 2 * v.e); g.clip();
        const put = q => g.drawImage(sheet, q[0], q[1], q[2], q[3], q[4], q[5], q[6] - q[4], q[7] - q[5]); g.drawImage(rest, x0, y0, x1 - x0, y1 - y0);
        if (f) { const q = F[f > last ? last : f - 1]; g.clearRect(q[4] + 3, q[5] + 3, 600, 600); put(q); if (f > last) { g.translate(779, 882); g.rotate(s.swing - .06 + .16 * s.wag); g.translate(-779, -882); put(F[last + 1]); } } // the last step: the arm without its forearm, then the forearm alone, which swings
        g.restore(); return c; } };
  }


  /* ---------- outlines ----------
     Every shape as the same number of points around its middle, so that one can become the other. Inner radius 1; the panel in px */
  const N = 180, dirs = Array.from({ length: N }, (_, i) => [Math.cos(i / N * TURN), Math.sin(i / N * TURN)]);
  /* corners of a polygon made round: small arcs instead of the corners */
  function soften(p, R) { const o = [], n = p.length; for (let i = 0; i < n; i++) { const a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n], la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]), u = [(a[0] - b[0]) / la, (a[1] - b[1]) / la], w = [(c[0] - b[0]) / lc, (c[1] - b[1]) / lc], h = Math.acos(clamp(-1, u[0] * w[0] + u[1] * w[1], 1)) / 2, d = Math.min(R / Math.tan(h), la * .49, lc * .49), r = d * Math.tan(h), m = [u[0] + w[0], u[1] + w[1]], l = Math.hypot(...m), z = Math.hypot(r, d), x = b[0] + m[0] / l * z, y = b[1] + m[1] / l * z, s = Math.atan2(b[1] + u[1] * d - y, b[0] + u[0] * d - x); let e = Math.atan2(b[1] + w[1] * d - y, b[0] + w[0] * d - x) - s; if (e < 0) e += TURN; if (e > Math.PI) e -= TURN; for (let k = 0; k <= 12; k++) o.push([x + r * Math.cos(s + e * k / 12), y + r * Math.sin(s + e * k / 12)]); } return o; }
  /* the points of a polygon in N even directions; the corners of a sharp one stay exact */
  function around(p, sharp) { const n = p.length, o = dirs.map(([x, y]) => { for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n], c = x * a[1] - y * a[0], d = x * b[1] - y * b[0]; if ((c <= 0) === (d <= 0)) continue; const t = c / (c - d), r = (a[0] + (b[0] - a[0]) * t) * x + (a[1] + (b[1] - a[1]) * t) * y; if (r > 0) return [x * r, y * r]; } return [0, 0]; });
    if (sharp) for (const c of p) o[(Math.round(Math.atan2(c[1], c[0]) / TURN * N) + N) % N] = c; return o; }
  /* an uneven cell from its sides: [direction in degrees, distance]. The nearest side has the distance 1 */
  const cell = sides => sides.map(([a, d], i) => { const [b, e] = sides[(i + 1) % sides.length], x = a / 360 * TURN, y = b / 360 * TURN, s = Math.sin(y - x); return [(d * Math.sin(y) - e * Math.sin(x)) / s, (e * Math.cos(x) - d * Math.cos(y)) / s]; });
  const HEX = [0, 60, 120, 180, 240, 300].map(a => [Math.cos(a / 360 * TURN) * 2 / Math.sqrt(3), Math.sin(a / 360 * TURN) * 2 / Math.sqrt(3)]);
  const FORM = { bubbles: { o: dirs }, hexagons: { o: around(HEX, true), p: HEX }, cells: { p: soften(cell([[-86, 1], [-34, 1.05], [16, 1.02], [66, 1.03], [113, 1], [160, 1.04], [213, 1]]), .3) } }; FORM.cells.o = around(FORM.cells.p);
  const HELLO = { bubbles: FORM.bubbles, hexagons: FORM.hexagons, cells: { p: soften(cell([[-60, 1.04], [-4, 1], [48, 1.03], [101, 1], [152, 1.05], [207, 1], [254, 1.02]]), .3) } }; HELLO.cells.o = around(HELLO.cells.p);
  const reach = o => o.reduce((m, p) => [Math.max(m[0], p[0]), Math.max(m[1], p[1])], [0, 0]);
  for (const f of [FORM, HELLO]) for (const id in f) f[id].far = reach(f[id].o);

  /* ---------- state ---------- */
  const S = { rise: 0, hot: 0, hello: 0, open: 0, real: 0, aside: 0, morph: 1, yaw: 0, pitch: 0, roll: 0, lean: 0, arm: 0, swing: 0, wag: 0, x: 0, y: 0, r: 0, H: 0 }, aim = { yaw: 0, pitch: 0 };
  let form = env.shape, from = FORM[form].o, unit = from, dpr = 1, W = 0, rest = null, sheet = null, film = null, raf = 0, last = 0, hw = 0, hh = 0, slot = null, rail = null, hot = false, focus = false, opened = false, T = -1, waved = -1e9, G = -1, glow = 0, tip = null, greet = 0, left = '', turnAt = 0, began = 0;

  /* how far he has travelled: 0 in his large place, 1 small at the lower right */
  /* on phones he stays large while the text leaves: small any earlier, the screen would show nothing but small dots before Work arrives */
  const START = () => env.phone ? env.vh * .18 : 0, WAY = () => START() + env.vh * .5, way = y => env.still ? +(y > START() + env.vh * .2) : clamp(0, (y - START()) / (env.vh * .5), 1);
  /* small, he leaves the same room to the edge as the switch on the other side */
  function corner(a = S.aside, thin = .1) { const far = FORM[form].far, f = PAGE.figure(), r = f.r * (form === 'hexagons' ? .94 : form === 'cells' ? .97 : 1), x = W - f.side - r * far[0]; return { x: Math.round(mix(x, W - r * .26, a)), y: Math.round(S.H - f.foot - r * far[1]), r: r * (1 - thin * a) }; } // aside: he looks around the edge of the window, with both eyes
  const EDGE = () => env.phone ? 5 : 7, edgeOf = p => Math.max(mix(4, EDGE(), smooth(.3, 1, p.t)) * smooth(.02, .16, p.t), EDGE() * smooth(0, .2, p.z)); // the white line around him: small he needs more of it, or he is lost in the pattern
  /* on phones the paragraph lies below him: he gets small above it, moving with the page, then slides down at the edge of the window, half outside, and comes in again when the text is past */
  const HALF = .46, slip = t => env.phone && !env.still ? smooth(HALF - .2, HALF, t) * (1 - smooth(.86, 1, t)) : 0, out = t => Math.max(S.aside, slip(t)), lean = t => .1 + .16 * slip(t), small = t => env.phone && !env.still ? smooth(0, HALF, t) : smooth(0, .92, t);
  const spot = (y, t = way(y), q = smooth(0, 1, t), c = corner(out(t), lean(t))) => env.phone && !env.still ? [mix(Math.round(S.x), c.x, smooth(0, HALF, t)), mix(Math.round(S.y) - y, c.y, smooth(HALF * .8, 1, t))] : [mix(Math.round(S.x), c.x, q), mix(Math.round(S.y) - y, c.y, q)]; // the way starts with the page and ends in the corner: a soft curve

  /* where everything is now. s: px for one unit of the picture; fx, fy: his face, seen from the middle of the shape */
  function now(y = scrollY) {
    const t = way(y), q = smooth(0, 1, t), k = small(t), z = S.open, lit = Math.max(glow, S.hot), away = out(t), c = corner(away, lean(t)); let [x, Y] = spot(y, t, q, c), r = Math.exp(mix(Math.log(S.r), Math.log(c.r), k)) * S.rise; r += lit * Math.min(r * .06, 7) * (1 - clamp(0, z, 1));
    const cx = mix(CHEST.x, FACE.x, k), cy = mix(CHEST.y, FACE.y, k); let s = r / Math.exp(mix(Math.log(CHEST.r), Math.log(FACE.r), k)), fx = (FACE.x - cx) * s - away * r * .3, fy = (FACE.y - cy) * s, o = unit, n = r;
    if (z > 0) { const b = sheetBox(), p = panel, m = p.scale; x = mix(x, b.x, z); Y = mix(Y, b.y, z); s = mix(s, m, z); fx = mix(fx, p.face, z); fy = mix(fy, p.floor - (FOOT - FACE.y) * m, z); o = unit.map((u, i) => [mix(u[0] * r, p.form[i][0], z), mix(u[1] * r, p.form[i][1], z)]); n = 1; }
    const ox = z ? 0 : (S.x - Math.round(S.x)) * (1 - q), oy = z ? 0 : (S.y - Math.round(S.y)) * (1 - q); // a lattice lies between two pixels, the canvas must not
    return { t, q, x, y: Y, r, o, n, s, fx, fy, lit, z, ox, oy };
  }

  /* ---------- the panel ----------
     A shape of the chosen kind, large enough for a talk. He stands in its blue part, the words are on white below him (voice/talk.js).
     Phones: a sheet from below. Low windows: he stands beside the words */
  const talk = make('div', { id: 'talk', hidden: true, innerHTML: '<div class="in"><div class="him"></div><div class="paper"></div><button type="button" class="shut" aria-label="Close"><svg viewBox="0 0 44 44" aria-hidden="true"><path class="s"/><path class="x" d="M15 15l14 14M29 15L15 29"/></svg></button></div>' }), shut = talk.querySelector('.shut'), him = talk.querySelector('.him'), paper = talk.querySelector('.paper'), veil = make('div', { id: 'veil' });
  for (const [k, v] of [['role', 'dialog'], ['aria-label', 'Amir’s assistant']]) talk.setAttribute(k, v); box.after(veil, talk);
  let panel = null, chat = null; const view = window.visualViewport, side = () => innerHeight < 430 && W > 560;
  const floor = () => opened && env.touch && view && view.scale < 1.05 && view.height < innerHeight - 90 ? view.offsetTop + view.height : innerHeight; // above the keyboard of a phone
  function sheetBox() { const row = side(), low = env.phone && !row, H = floor(), keys = H < innerHeight - 90, w = low ? W : Math.min(row ? 660 : 420, W - 32), h = low ? Math.round(keys ? H - 8 : clamp(Math.min(430, H - 40), H * .86, 780)) : row ? H - 24 : Math.min(env.vh > 1000 ? 860 : 820, H - env.head - 34);
    return { w, h, row, low, keys, x: low ? W / 2 : W - Math.max(16, env.gut) - w / 2, y: low ? H - h / 2 : H - (row ? 12 : 20) - h / 2 }; }
  function sheetForm(b) {
    const x = b.w / 2, y = b.h / 2, d = b.low ? y + 60 : y, s = b.low ? x + 7 + innerWidth - W : x, c = b.low ? 44 : 36; // on phones the lower corners would lie outside of the screen and are cut off
    const cut = p => b.low ? p.map(q => [q[0], Math.min(q[1], y + 2)]) : p;
    if (form === 'bubbles') return cut(soften([[-s, -y], [s, -y], [s, d], [-s, d]], 40));
    if (form === 'hexagons') return cut([[c * .577 - s, -y], [s - c * .577, -y], [s, c - y], [s, d - c], [s - c * .577, d], [c * .577 - s, d], [-s, d - c], [-s, c - y]]);
    return cut(soften([[12 - s, 4 - y], [s * .2, -y], [s - 24, 6 - y], [s, 50 - y], [s - 5, y * .3], [s, d - 44], [s - 32, d], [-s * .25, d - 4], [28 - s, d], [-s, d - 50], [5 - s, -y * .15], [-s, 52 - y]], 24));
  }
  function measure() { // he has the upper part, the talk the rest
    const b = sheetBox(), q = talk.firstChild, x = b.w / 2, y = b.h / 2, exact = sheetForm(b), top = b.row ? b.h : b.keys || b.h < 440 ? Math.round(clamp(84, b.h * .3, 130)) : Math.round(clamp(130, b.h * (b.h < 680 ? .3 : .34), 250)), wide = b.row ? 236 : b.w, scale = (top - 12) / (FOOT - 26), rim = 6;
    talk.className = (b.low ? 'low' : '') + (b.row ? ' row' : ''); veil.hidden = !b.low; Object.assign(q.style, { left: b.x - x + 'px', top: b.y - y + 'px', width: b.w + 'px', height: b.h + 'px' });
    panel = { form: around(exact, form === 'hexagons'), exact, scale, face: wide / 2 - x + (FACE.x - 470) * scale, floor: top - y };
    Object.assign(him.style, { width: wide + 'px', height: top + 'px' }); const px = b.row ? wide : 0, py = b.row ? 0 : top; Object.assign(paper.style, { left: px + 'px', top: py + 'px' });
    paper.style.clipPath = 'polygon(' + exact.map(p => (p[0] * (1 - rim / x) + x - px).toFixed(1) + 'px ' + (p[1] * (1 - (b.low ? 0 : rim) / y) + y - py).toFixed(1) + 'px').join() + ')'; // the edge of his shape stays visible around the white
    if (chat) chat.frame({ x: 470, y: FOOT - top / 2 / scale, scale, width: wide, height: top });
    shut.style.margin = form === 'bubbles' ? '' : '3px 4px 0 0'; talk.querySelector('.s').setAttribute('d', path(FORM[form], 22, 22, form === 'hexagons' ? 18.6 : 20.5)); }
  const path = (f, x, y, r) => f.p ? 'M' + f.p.map(q => (x + q[0] * r).toFixed(2) + ' ' + (y + q[1] * r).toFixed(2)).join('L') + 'Z' : `M${x + r} ${y}A${r} ${r} 0 1 1 ${x - r} ${y}A${r} ${r} 0 1 1 ${x + r} ${y}Z`;

  /* ---------- the greeting ----------
     A small shape of the same kind on his edge. It finds the place where it covers neither name nor text, neither his face nor the hand that waves */
  function greeting() {
    const a = slot, s = a.r / CHEST.r, X = a.x, Y = a.y, near = (r, x, y) => Math.hypot(Math.max(r[0] - x, 0, x - r[2]), Math.max(r[1] - y, 0, y - r[3])), px = getComputedStyle(document.querySelector('h1')).fontSize.slice(0, -2) * 1;
    const texts = [...document.querySelectorAll('#name span, .words p')].map(e => { const r = document.createRange(); r.selectNodeContents(e); const q = r.getBoundingClientRect(), t = q.top + scrollY; return e.closest('h1') ? [q.left, t + px * .25, q.right, t + px * .96] : [q.left, t, q.right, t + q.height]; }).filter(r => r[2] - r[0] > 2); // of the name only the letters, not the empty line above and below
    texts.push([env.gut, env.vh - (env.phone ? 66 : 72), env.gut + 152, env.vh]); const face = [[452, 190, 176], [452, 280, 160], [846, 452, 130]].map(([x, y, r]) => [X + (x - CHEST.x) * s, Y + (y - CHEST.y) * s, r * s]), far = HELLO[form].far;
    let best = null; const want = clamp(14, a.r * .078, 27);
    for (let f = want; f > 13.4 && !(best && best.bad < 1); f -= Math.max(1, want * .06)) {
      g.save(); g.font = `700 ${f}px "Familjen Grotesk",Standin,Arial,sans-serif`; const wide = ['Hello,', 'I’m Amir’s', 'assistant.'].map((t, i) => [g.measureText(t).width / 2 + f * .42, Math.abs(i - 1) * f * 1.14 + f * .42]); g.restore();
      const R = Math.max(...wide.map(([w, h]) => form === 'hexagons' ? Math.max((w + h * .577) * .866, h + f * .3) : Math.hypot(w, h))) * (form === 'cells' ? .98 : 1);
      for (let i = 0; i <= 48; i++) for (let j = 0; j < 13; j++) { const w = (-1.12 + 1.24 * i / 48) * Math.PI, d = a.r + R * (-.35 + j * .107), x = X + d * Math.cos(w), y = Y + d * Math.sin(w), rx = R * far[0], ry = R * far[1]; let bad = 0;
        for (const r of texts) bad += Math.max(0, R * 1.04 + 9 - near(r, x, y)); for (const [u, v, r] of face) bad += Math.max(0, r + R + 5 - Math.hypot(u - x, v - y)); bad += 3 * (Math.max(0, 7 - x + rx) + Math.max(0, x + rx + 7 - W) + Math.max(0, env.head + 5 - y + ry) + Math.max(0, y + ry + 7 - env.vh));
        const score = bad * 50 + Math.abs(Math.sin(w) + .62) * a.r * .5 + Math.abs(d - a.r - R * .15) * .8; if (!best || score < best.score) best = { score, bad, x: Math.round(x - Math.round(X)), y: Math.round(y - Math.round(Y)), R, f }; } }
    tip = best; const n = Math.ceil(best.R * 1.2) + 6, v = hello.firstChild; Object.assign(hello.style, { left: best.x - n + 'px', top: best.y - n + 'px', width: 2 * n + 'px', height: 2 * n + 'px', fontSize: best.f.toFixed(1) + 'px' }); v.setAttribute('viewBox', `${-n} ${-n} ${2 * n} ${2 * n}`); v.firstChild.setAttribute('d', path(HELLO[form], 0, 0, best.R));
  }

  /* ---------- drawing ---------- */
  function trace(p, m = 1) { // the shape of now. At rest with exact corners
    g.beginPath(); if (p.z === 1) panel.exact.forEach(q => g.lineTo(q[0], q[1])); else if (p.z || S.morph < 1) p.o.forEach(q => g.lineTo(q[0] * p.n * m, q[1] * p.n * m)); else if (form === 'bubbles') g.arc(0, 0, p.r * m, 0, TURN); else FORM[form].p.forEach(q => g.lineTo(q[0] * p.r * m, q[1] * p.r * m)); g.closePath(); }
  const FAR = 1000, HAND = 596; // units: right of everything in the picture; down to here the arm may come over the edge
  function draw(p) {
    const { r, s, z } = p, far = FORM[form].far, bx = z ? hw : r * Math.max(far[0], 1.02) + 2, by = z ? hh : r * Math.max(far[1], 1.02) + 2; g.setTransform(dpr, 0, 0, dpr, (hw + p.ox) * dpr, (hh + p.oy) * dpr); g.clearRect(-hw - 1, -hh - 1, 2 * hw + 2, 2 * hh + 2); if (r < 1) return;
    const edge = edgeOf(p), over = z ? 0 : smooth(7.2, 9.6, S.arm) * (1 - smooth(0, .14, p.t)), rim = z ? mix(clamp(2, r * .02, 6), 0, clamp(0, z * 2, 1)) : clamp(2, r * .02, 6), lit = p.lit * (1 - clamp(0, z * 3, 1));
    g.lineJoin = 'round'; if (edge > .1) { trace(p); g.lineWidth = 2 * edge; g.strokeStyle = C.paper; g.stroke(); } trace(p); g.fillStyle = C.accent; g.fill();
    if (G >= 0 && G < .6 && !z) { const u = G / .5; g.save(); trace(p); g.clip(); trace(p, mix(.35, 1.06, u)); g.lineWidth = r * .16; g.strokeStyle = C.paper; g.globalAlpha = .3 * (1 - smooth(0, .3, p.t)) * Math.min(1, u * 4) * (1 - smooth(.7, 1.15, u)); g.stroke(); g.restore(); } // the highlight begins behind him and leaves through the edge
    if (film && S.real < 1) {
      const hand = over > 0, x0 = Math.max(-bx, p.fx + (META.R[0] - FACE.x) * s - 2), x1 = Math.min(hand ? hw : bx, p.fx + (FAR - FACE.x) * s), y0 = Math.max(-by, p.fy + (META.R[1] - FACE.y) * s - r * .05), y1 = Math.min(by, p.fy + (900 - FACE.y) * s), e = Math.max(x1 - x0, y1 - y0) / 2, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
      if (e > 1) { const n = Math.min(3000, Math.ceil(2 * e * dpr)), c = film.draw(n, { x: FACE.x + (cx - p.fx) / s, y: FACE.y + (cy - p.fy) / s, e: e / s }, S), put = () => { g.globalAlpha = 1 - S.real; g.drawImage(c, 0, 0, n, n, cx - e, cy - e, 2 * e, 2 * e); g.globalAlpha = 1; };
        g.save(); trace(p); g.clip(); put(); g.restore(); frame(p, rim, lit); if (hand) { g.save(); trace(p, 1 + .3 * over); g.clip(); g.beginPath(); g.rect(p.fx + (690 - FACE.x) * s, -hh, hw * 2, hh + p.fy + (HAND - FACE.y) * s); g.clip(); put(); g.restore(); } } // the hand comes up inside of his shape, then it waves in front of the edge
    } else frame(p, rim, lit);
  }
  function frame(p, rim, lit) { // the edge stays visible in front of his shirt. Lit it is dark and thicker; with focus a white line lies inside
    const on = S.open < .5 && focus; if (rim < .1 && !on) return; g.save(); trace(p); g.clip(); trace(p); const k = clamp(.55, p.r / 80, 1.5); if (on) { g.lineWidth = 2 * (rim + 7 * k); g.strokeStyle = C.paper; g.stroke(); }
    g.lineWidth = 2 * (rim + 2.5 * k * lit + (on ? 1.5 * k : 0)); g.strokeStyle = C.accent; g.stroke(); if (lit > .01) { g.globalAlpha = Math.min(1, lit * 1.6); g.strokeStyle = C.strong; g.stroke(); } g.restore(); }

  /* ---------- what the pattern of About leaves free ----------
     On his way the hole closes behind him: it shrinks under him and is gone before he leaves the section */
  function holes() {
    if (!slot) return []; const p = now(), list = [], k = (1 - smooth(.1, .5, p.t)) * (1 - smooth(0, .7, p.z)), Y = p.y + scrollY + p.oy, X = p.x + p.ox, end = slot.y + slot.r * 1.2, add = o => list.push(Object.assign(o, { o }));
    const outline = (set, x, y, r) => form === 'bubbles' && S.morph === 1 ? { cx: x, cy: y, r } : (S.morph === 1 || set !== FORM ? set[form].p || dirs.filter((_, i) => i % 6 === 0) : unit.filter((_, i) => i % 6 === 0)).map(q => [x + q[0] * r, y + q[1] * r]);
    if (k > .01 && p.r > 1) { const r = Math.min(p.r * k, (end - Y) / FORM[form].far[1] || 0); if (r > 1) add(outline(FORM, X, Y, r)); const v = smooth(7.2, 9.6, S.arm) * (1 - smooth(0, .1, p.t)); if (v > .05) { const h = hand(p); add({ cx: h.x + X, cy: h.y + Y, r: h.r * v }); } }
    if (tip && S.hello > .02) add(outline(HELLO, X + tip.x, Y + tip.y, tip.R * tipSize(p)));
    return list;
  }
  const hand = p => { const a = S.swing, b = a + S.wag, x = 779 + 41 * Math.cos(a) + 317 * Math.sin(a) + 14 * Math.cos(b) + 113 * Math.sin(b), y = 882 + 41 * Math.sin(a) - 317 * Math.cos(a) + 14 * Math.sin(b) - 113 * Math.cos(b); return { x: p.fx + (x - FACE.x) * p.s, y: p.fy + (y - FACE.y) * p.s, r: 122 * p.s }; }, tipSize = p => S.hello * (1 - smooth(.01, .1, p.t)) * (1 - smooth(0, .25, p.z)); // the greeting closes first

  /* ---------- places and sizes ---------- */
  let stale = true, wide = -1;
  function sync(jump) { // a new window size: go there at once. A new shape: he changes when the new pattern, that opens in a circle around the button, reaches him
    const q = PAGE.slot; if (!q) return; const first = !slot; stale = false; W = env.W; dpr = env.dpr; if (jump || first) { S.H = innerHeight; form = env.shape; from = unit = FORM[form].o; S.morph = 1; turnAt = 0; }
    slot = { x: q.x, y: q.y, r: q.r }; if (jump || first) { S.x = q.x; S.y = q.y; S.r = q.r; S.vx = S.vy = S.vr = 0; dress(); } wide = -1; }
  function dress() { // everything that belongs to the shape and does not change while he moves
    const f = FORM[form]; btn.style.clipPath = f.p ? 'polygon(' + f.p.map(q => (50 + q[0] * 40).toFixed(1) + '% ' + (50 + q[1] * 40).toFixed(1) + '%').join() + ')' : 'circle(40%)'; greeting(); if (opened) measure(); }
  function fit(p) { // the canvas is as large as he needs it: three sizes, so it does not change while he moves
    const f = FORM[form].far, k = p.z || opened ? 2 : p.t < 1 || S.morph < 1 ? 1 : 0, b = k > 1 && panel ? sheetBox() : null, c = corner().r, key = [k, W, S.r, env.vh, form, dpr].join(); if (key === wide && ink.width) return; wide = key;
    const r = p.t < 1 || S.morph < 1 ? Math.max(S.r, slot.r) : c; hw = Math.ceil(Math.max(r * Math.max(f[0], 1.18), b ? b.w / 2 + (b.low ? innerWidth - W : 0) : 0)) + 12; hh = Math.ceil(Math.max(r * Math.max(f[1], 1.05), b ? b.h / 2 + (b.low ? 4 : 0) : 0)) + 12; ink.width = Math.round(2 * hw * dpr); ink.height = Math.round(2 * hh * dpr); Object.assign(ink.style, { left: -hw + 'px', top: -hh + 'px', width: 2 * hw + 'px', height: 2 * hh + 'px' }); }
  /* Where the browser can, his way is an animation of the scrolling itself, so he never comes a picture too late. Else the script moves him */
  function ride(p) {
    const free = window.ScrollTimeline && !env.still && !p.z && !opened && S.morph === 1 && S.H === innerHeight && S.aside === step && S.x === slot.x && S.y === slot.y && scrollY >= 0;
    if (!free) { if (rail) { rail.cancel(); rail = null; } box.style.transform = `translate(${p.x}px,${p.y}px)`; return; }
    const at = [S.x, S.y, W, S.H, env.vh, form, step].join(); if (rail && rail.at === at) return; if (rail) rail.cancel();
    const n = 60, d = WAY(), way = Array.from({ length: n + 1 }, (_, i) => { const [x, y] = spot(i / n * d); return { transform: `translate(${x.toFixed(2)}px,${y.toFixed(2)}px)` }; }); try { rail = box.animate(way, { timeline: new ScrollTimeline({ source: root, axis: 'block' }), rangeStart: '0px', rangeEnd: d + 'px', fill: 'both' }); rail.at = at; } catch (e) { rail = null; box.style.transform = `translate(${p.x}px,${p.y}px)`; }
  }

  /* ---------- moving ---------- */
  const spring = (k, to, dt, K = 62, D = 14.2, e = .0008) => { const v = 'v' + k; if (env.still) { S[k] = to; S[v] = 0; return false; } for (let i = 0; i < 2; i++) { const h = dt / 2; S[v] = (S[v] || 0) + ((to - S[k]) * K - (S[v] || 0) * D) * h; S[k] += S[v] * h; } if (Math.abs(to - S[k]) < e && Math.abs(S[v]) < e * 8) { S[k] = to; S[v] = 0; return false; } return true; };
  const ease = x => { x = clamp(0, x, 1); return x < .5 ? 4 * x * x * x : 1 - (2 - 2 * x) ** 3 / 2; }, wake = () => { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } };
  const LIFT = .1, UPTO = .66, SWAY = 2.36, DOWN = 2.9, UP = .4, HOLD = .2, OFF = .65, WAVE = 1.7; // seconds: he lifts the arm, waves, puts it down; the highlight comes, stays, goes, and its wave runs through the pattern
  let risen = 0, hail = 0, ring = null, step = 0;
  function tick(t) {
    raf = 0; const dt = Math.min(.034, last ? (t - last) / 1000 : .016), y = scrollY; last = t; if (stale) sync(true); if (!slot) return; let m = false, about = false; const w = way(y), left0 = left;
    if (turnAt) { if (t < turnAt && !env.still) m = true; else { turnAt = 0; from = unit; form = env.shape; S.morph = 0; S.vmorph = 0; dress(); } }
    if (S.morph < 1 || S.x !== slot.x || S.y !== slot.y || S.r !== slot.r) { const a = !turnAt; if (a) { m = spring('morph', 1, dt, 90, 17) || m; for (const k of ['x', 'y', 'r']) m = spring(k, slot[k], dt, 62, 14.2, .05) || m; const z = clamp(0, S.morph, 1), to = FORM[form].o; unit = S.morph === 1 ? to : to.map((q, i) => [mix(from[i][0], q[0], z), mix(from[i][1], q[1], z)]); } }
    m = spring('H', innerHeight, dt, 120, 21, .3) || m; m = spring('rise', risen, dt, 74, 13) || m; if (w < .9 || opened) step = 0; m = spring('aside', hot || focus ? 0 : step, dt, 70, 14.5) || m; m = spring('open', opened ? 1 : 0, dt, 88, 17) || m; if (!opened) S.real = 0; else if (S.real < 1 && real && S.open === 1 && T < 0) { S.real = Math.min(1, S.real + dt / .32); m = true; if (S.real === 1) setTimeout(() => opened && chat.shown(), 30); } m = spring('hot', (hot || focus) && !opened ? 1 : 0, dt, 150, 22) || m; m = spring('hello', hail && w < .02 && !opened ? 1 : 0, dt, hail ? 80 : 190, hail ? 13 : 27) || m;
    /* the wave */
    let nod = 0, bow = 0, look = 1; if (T >= 0) { T += dt; if (w > .02 && T < SWAY && !opened) T = T < UPTO ? DOWN : SWAY; m = true; // who scrolls on has seen it
      const a = T; S.arm = a < LIFT ? 0 : a < UPTO ? 1 + 9 * (1 - (1 - (a - LIFT) / (UPTO - LIFT)) ** 2.4) : a < SWAY ? 11 : a < DOWN ? 1 + 9 * (1 - ((a - SWAY) / (DOWN - SWAY)) ** 2) : 0; const u = clamp(0, (a - UPTO) / (SWAY - UPTO), 1); const f = u * TURN * 3, z = Math.min(1, u * 6, (1 - u) * 6); S.swing = .04 * z - .13 * (1 - Math.cos(f)); S.wag = .3 * Math.cos(f - .6) * z; // the forearm swings inwards, only the hand comes over the edge
      const v = smooth(0, .5, a) * (1 - smooth(SWAY, DOWN, a)); nod = v; bow = v; look = 1 - .6 * v; if (a > DOWN) { T = -1; S.arm = S.swing = S.wag = 0; } }
    const L = env.still ? 0 : 1; m = spring('yaw', (aim.yaw * look + .1 * nod) * L, dt, 46, 12) || m; m = spring('pitch', aim.pitch * look * L, dt, 46, 12) || m; m = spring('roll', (.055 * nod - aim.yaw * .1 - .2 * S.aside) * L, dt, 46, 12) || m; m = spring('lean', -.022 * bow * L, dt, 46, 12) || m;
    /* the highlight: it begins behind him, lights the edge and runs on through the pattern */
    if (G >= 0) { G += dt; m = about = true; const a = G - .3; glow = a < UP + HOLD ? ease(a / UP) : 1 - ease((a - UP - HOLD) / OFF); const u = (G - .42) / WAVE; ring = u > 0 && u < 1 ? { far: 6 + (180 + slot.r * .75) * (1 - (1 - u) ** 2), k: .9 * (1 - u) ** 1.2 } : null; const v = 1 - smooth(0, .3, w); glow *= v; if (ring) ring.k *= v; if (G > .42 + WAVE || !v) { G = -1; glow = 0; ring = null; } }
    const p = now(y); fit(p); draw(p); ride(p); btn.style.transform = `scale(${((p.r + edgeOf(p)) / 40).toFixed(3)})`; /* only what is drawn of him can be touched, so no word beside him is lost */ const h = tipSize(p); hello.style.transform = `scale(${h.toFixed(3)})`; hello.style.visibility = h > .02 ? 'visible' : 'hidden';
    if (talk.hidden === false) { him.style.opacity = S.real.toFixed(3); talk.style.opacity = smooth(.72, .98, p.z).toFixed(3); veil.style.opacity = (.5 * clamp(0, p.z, 1)).toFixed(3); if (!opened && !p.z) { talk.hidden = true; box.classList.remove('open'); wide = -1; fit(p); draw(p); } }
    FIGURE.k = 1 - p.q; FIGURE.lit = p.lit; FIGURE.at = [p.x + p.ox - slot.x, p.y + p.oy + y - slot.y, p.r / slot.r];
    left = (w < 1 ? FIGURE.k.toFixed(2) + '|' : '') + holes().map(o => o.r === undefined ? o.slice(0, 2).flat().map(v => v.toFixed(1)).join() : [o.cx, o.cy, o.r].map(v => v.toFixed(1)).join()).join('|'); if (about || left !== left0) PAGE.wake('about'); // About is drawn again only when what it leaves free has changed
    if (m) { if (!raf) raf = requestAnimationFrame(tick); } else last = 0;
  }
  const flat6 = (x, y) => Math.max(Math.abs(y), Math.abs(x) * .866 + Math.abs(y) * .5);
  window.FIGURE = { k: 1, lit: 0, at: [0, 0, 1], holes, get ripple() { if (!ring || !slot) return null; const { far, k } = ring, x0 = S.x, y0 = S.y, r = S.r, hex = form === 'hexagons'; return (x, y) => { const a = x - x0, b = y - y0, d = ((hex ? flat6(a, b) : Math.hypot(a, b)) - r - far) / 34; return d > -2.4 && d < 2.4 ? k * Math.exp(-d * d) : 0; }; } };

  /* ---------- life ---------- */
  let asked = 0, turns = 0, known = false, late = 0, due = false; const BREAKS = [9e3, 17e3, 30e3, 45e3]; // after the opening the highlight comes back a few times, with longer and longer breaks
  const large = () => way(scrollY) < .03 && !document.hidden;
  function wave() { if (T >= 0 || env.still || !film || !film.ready) return false; T = 0; waved = performance.now(); wake(); return true; }
  function invite(ms) { clearTimeout(asked); if (env.still || known || turns > BREAKS.length) return; asked = setTimeout(() => { due = !large(); if (due) return; if (opened || hot || focus || T >= 0 || raf || PAGE.busy) return invite(600); G = 0; wake(); invite(BREAKS[turns++]); }, ms); }
  const again = () => { if (!slot || !large()) return; if (!greet) meet(); else if (due) { due = false; invite(4500); } }; // who comes back to the first screen
  function meet() { // the opening, once: he comes, waves and says hello. Whoever starts further down meets him when coming up
    if (greet || !slot || !rest) return; if (!large()) { risen = 1; if (!began) S.rise = 1; began = 1; return wake(); } greet = 1; const d = began ? 250 : 420; began = 1;
    if (env.still) { risen = hail = 1; wake(); late = setTimeout(() => { hail = 0; wake(); }, 9000); return; }
    setTimeout(() => { risen = 1; wake(); }, d); setTimeout(() => { hail = 1; wake(); late = setTimeout(() => { hail = 0; wake(); }, 6200); }, d + 620); let n = 0; const go = () => { if (!large() || opened) return invite(4000); if (!wave() && ++n < 20) return setTimeout(go, 200); invite(DOWN * 1000 + 350); }; setTimeout(go, d + 480);
  }
  const pics = i => Object.assign(new Image(), { decoding: 'async', src: i }), idle = f => window.requestIdleCallback ? requestIdleCallback(f, { timeout: 700 }) : setTimeout(f, 60);
  function load() { // first the light picture of him, then, when the browser has time, the arm
    rest = pics('home/img/assistant.webp'); const i = rest; i.decode().then(() => { film = flat(i); wake(); idle(() => { const f = solid(i); if (f) { film = f; f.canvas.addEventListener('webglcontextlost', () => { film = flat(i); if (sheet) film.arms(sheet); wake(); }); } wake(); const a = pics('home/img/assistant-wave.webp'); a.decode().then(() => idle(() => { sheet = a; film.arms(a); }), () => {}); }); meet(); }, () => { rest = {}; meet(); }); }
  ink.addEventListener('contextrestored', wake);

  /* Small, he must not lie over words for long: when the page stands still and there are words under him, he steps aside until there are none */
  let still = 0; const page = document.getElementById('page'), read = () => READ.now ? READ.box : page, check = ms => { clearTimeout(still); still = setTimeout(() => { if (!slot || opened || way(scrollY) < 1) return; const v = aside(); if (v !== step) { step = v; wake(); } }, ms); };
  function aside() { // the first place, further and further out, where he covers no word (3 px of a line's box are empty above and below the letters)
    const c = corner(0), seen = new Set(), words = []; for (const x of [-.95, -.5, 0, .5, .95]) for (const y of [-.95, -.5, 0, .5, .95]) for (const e of document.elementsFromPoint(c.x + x * c.r, c.y + y * c.r)) if (read().contains(e)) seen.add(e);
    const lines = (e, all) => { for (const n of e.childNodes) if (n.nodeType === 3 ? n.data.trim() : 0) { const q = document.createRange(); q.selectNodeContents(n); words.push(...q.getClientRects()); } else if (all && n.nodeType === 1) lines(n, all); }; for (const e of seen) lines(e, e.matches('a, button')); // of a link or button all words, they may lie deeper
    const free = a => { const o = corner(a); return !words.some(b => Math.hypot(Math.max(b.left - o.x, 0, o.x - b.right), Math.max(b.top + 3.5 - o.y, 0, o.y - b.bottom + 3)) < o.r + EDGE() + 1); }; return [0, 1, 1.15].find(free) ?? 1.3; }

  /* ---------- pointer, keyboard, window ---------- */
  function gaze(x, y) { const p = now(), a = (x - p.x - p.fx) / Math.max(260, W * .42), b = (y - p.y - p.fy) / Math.max(240, env.vh * .5); aim.yaw = clamp(-1, a, 1) * (a < 0 ? .27 : .38); aim.pitch = .26 * clamp(-1, b, 1); wake(); } // he already looks a little to the left
  addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || env.still || !slot) return; if (way(scrollY) < .6 || hot || opened) gaze(e.clientX, e.clientY); else if (aim.yaw || aim.pitch) { aim.yaw = aim.pitch = 0; wake(); } }, { passive: true });
  root.addEventListener('pointerleave', () => { aim.yaw = aim.pitch = 0; wake(); });
  const warm = v => { hot = v; if (v && large() && performance.now() - waved > 6000) wave(); if (!v && way(scrollY) > .6) aim.yaw = aim.pitch = 0; wake(); };
  btn.addEventListener('pointerenter', e => e.pointerType === 'mouse' && warm(true)); btn.addEventListener('pointerleave', () => warm(false)); btn.addEventListener('focus', () => { focus = btn.matches(':focus-visible'); if (focus && large() && performance.now() - waved > 6000) wave(); wake(); }); btn.addEventListener('blur', () => { focus = false; wake(); });
  /* the talk is a file of its own, loaded when the page rests. The 3D figure comes only when somebody opens the panel */
  let real = false, coming = null; const where = () => { const p = READ.now; if (p) return { id: p.id, name: p.name, part: READ.part }; const id = PAGE.now, l = (window.LISTS || {})[id]; return { id, name: '', part: id === 'work' ? (window.GRID || {}).active || '' : l && l.G.nodes[l.G.chosen] && id !== 'contact' ? l.G.nodes[l.G.chosen].name : '' }; };
  function bring() { return coming || (coming = import('./voice/talk.js' + stamp).then(m => { chat = m.begin({ root: paper, him, where, visit, still: () => env.still, real: v => { real = v; wake(); } }); if (opened) { measure(); chat.open(); } }, e => { coming = null; if (opened) paper.innerHTML = '<div class="chat"><p class="head large">The talk did not load. Please try again.</p></div>'; console.error(e); })); }
  const stamp = new URL(document.currentScript.src).search;
  function visit(id) { // from a link in an answer. On a phone the panel makes room first
    if (sheetBox().low) close(false); PAGE.after(() => { if (PROJECTS.some(p => p.id === id)) return GRID.visit(id); const go = () => PAGE.after(() => PAGE.go(id, { keep: true, focus: !opened })); if (!READ.now) return go(); let once = true; PAGE.on('read', p => { if (once && !p) { once = false; setTimeout(go); } }); READ.close(); }); }
  function open() {
    if (opened || !slot) return; opened = known = true; hail = 0; hot = false; clearTimeout(asked); clearTimeout(late); talk.hidden = false; box.classList.add('open'); root.classList.add('talking'); measure(); cover(); btn.setAttribute('aria-expanded', 'true'); btn.style.visibility = 'hidden'; if (sheetBox().low) PAGE.lock(talk, () => close(), { free: [box, veil] }); if (env.touch || !chat) shut.focus({ preventScroll: true }); if (chat) chat.open(); else bring(); if (!real) setTimeout(() => { if (opened) wave(); }, 420); wake(); }
  function close(back = true) { if (!opened) return; opened = false; if (chat) chat.close(); root.classList.remove('talking', 'covered'); PAGE.unlock(talk); btn.setAttribute('aria-expanded', 'false'); btn.style.visibility = ''; if (back && (talk.contains(document.activeElement) || document.activeElement === document.body)) btn.focus({ preventScroll: true }); aim.yaw = aim.pitch = 0; check(1500); wake(); }
  btn.addEventListener('click', open); hello.addEventListener('click', open); shut.addEventListener('click', () => close()); for (const n of ['pointerenter', 'focus']) btn.addEventListener(n, bring, { once: true });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && opened) { e.stopPropagation(); close(); } }); addEventListener('pointerdown', e => { if (opened && sheetBox().low && !e.target.closest('#talk .in')) close(false); }); // beside the page the panel stays open while somebody reads on
  if (view) for (const n of ['resize', 'scroll']) view.addEventListener(n, () => { if (opened && env.touch) { measure(); wide = -1; wake(); } });
  function cover() { const w = document.querySelector('#about .words'), b = sheetBox(), q = w && w.getBoundingClientRect(); root.classList.toggle('covered', !!q && opened && !b.low && q.bottom > 0 && q.right > b.x - b.w / 2 && q.left < b.x + b.w / 2 && q.bottom > b.y - b.h / 2); } PAGE.on('scroll', () => { if (opened && PAGE.now === 'about') cover(); });
  const moved = () => { if (chat) chat.moved(); }; PAGE.on('section', moved); PAGE.on('film', () => chat && chat.hush()); document.addEventListener('click', () => setTimeout(moved)); PAGE.on('read', p => { root.classList.toggle('reading', !!p || READ.busy); moved(); check(900); wake(); }); PAGE.on('start', () => setTimeout(() => PAGE.later('talk', [bring]), 2500));
  PAGE.on('theme', wake); PAGE.on('size', () => { stale = true; if (opened) wide = -1; wake(); }); PAGE.on('shape', () => { if (!slot) return; const b = document.querySelector('#shapes [aria-pressed=true]'), q = b && b.getBoundingClientRect(), p = now(); turnAt = performance.now() + (q && !env.still ? Math.hypot(p.x - q.left - q.width / 2, p.y - q.top - q.height / 2) / 2.7 * (p.t < .5 ? 1 : .3) : 0); setTimeout(() => { sync(false); wake(); }); });
  PAGE.on('scroll', y => { if (hail && y > 12) { hail = 0; clearTimeout(late); } if (y < 4) again(); else if (!hot && !opened && (aim.yaw || aim.pitch) && way(y) > .6) aim.yaw = aim.pitch = 0; check(450); wake(); }); document.addEventListener('visibilitychange', again); PAGE.on('start', () => { sync(true); if (!large()) { began = 1; S.rise = risen = 1; } load(); check(1500); wake(); });
  addEventListener('resize', () => { check(700); wake(); }); addEventListener('click', () => check(1500)); PAGE.on('shape', () => check(1500)); if (document.fonts) document.fonts.addEventListener('loadingdone', () => { if (slot) greeting(); });
})();
