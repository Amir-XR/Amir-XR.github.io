/*
 * Avatar body: calm states and gestures laid over the resting movement of a
 * <model-viewer> figure. talk.js loads it and tells it what happens.
 *
 *   const body = new AvatarBody(viewer);
 *   body.state("rest" | "listening" | "thinking" | "speaking");
 *   body.gesture("nod" | "explain" | "page" | "unsure");
 *   body.stop(true | false);
 *
 * It draws through model-viewer's registerEffectComposer, so the pages load a
 * fixed version of model-viewer. Test this file before changing that version.
 *
 * The arm angles were computed for this figure. The open hand, the nod and the
 * rules for calm movement started from two open-source projects, both under
 * the MIT License:
 *   motion-engine, https://github.com/lhupyn/motion-engine
 *     Copyright (c) 2026 lhupyn
 *   TalkingHead, https://github.com/met4citizen/TalkingHead
 *     Copyright (c) 2023-2024 Mika Suominen
 *
 * MIT License
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
// ---------- small helpers ----------
const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * x * (x * (6 * x - 15) + 10));
const mirrored = (v) => [v[0], -v[1], -v[2]];
const ARM = ["Shoulder", "Arm", "ForeArm", "Hand"];

// Joints further out follow a little later, as in a real arm (seconds).
const lag = (bone) =>
  /Hand(Thumb|Index|Middle|Ring|Pinky)/.test(bone) ? 0.16 : /Hand$/.test(bone) ? 0.1 : /ForeArm$/.test(bone) ? 0.05 : 0;

// ---------- poses ----------
// Angles are the joint's own rotation (Euler XYZ, radians) for the LEFT side.
// The right side is the same with y and z turned round.
const OPEN_HAND = {
  Thumb:  [[0.62, -0.5, 0.52], [-0.05, -0.01, -0.12], [0.05, 0, 0]],
  Index:  [[0.02, -0.03, -0.05], [0.26, 0.007, -0.06], [0.12, 0, 0]],
  Middle: [[0.08, -0.08, -0.05], [0.28, 0.019, -0.05], [0.14, 0, 0]],
  Ring:   [[0.14, -0.15, -0.08], [0.32, 0.021, -0.05], [0.16, 0, 0]],
  Pinky:  [[0.2, -0.22, -0.13], [0.3, 0.019, 0], [0.18, 0, 0]],
};

const POSES = {
  // both hands at waist height, palms facing each other: "let me show you how it works"
  explain: { arm: [[1.62, 0.05, -1.66], [1.373, 0.143, -0.053], [0.699, 0.198, 1.801], [-0.169, -0.175, 0.025]], hand: OPEN_HAND },
  // one open hand towards the page, which is to the right of the figure on a computer
  page:    { arm: [[1.62, 0.05, -1.66], [1.332, -0.607, -0.14], [0.444, 0.155, 1.884], [-0.658, -0.123, 0.031]], hand: OPEN_HAND },
  // both palms up and a little apart, shoulders slightly raised
  unsure:  { arm: [[1.62, 0.05, -1.5], [1.41, -0.453, -0.154], [1.11, 0.393, 1.758], [-0.462, -0.291, 0.067]], hand: OPEN_HAND },
};

// ---------- gestures ----------
// arrive, hold, leave: seconds. beat: one soft stroke while the pose is held.
// amount: how much of the way to the pose. with: what head and back do meanwhile. turn: a movement of the head alone.
const GESTURES = {
  nod:     { arrive: 0, turn: [{ at: [0, 0.3, 0.6, 0.86, 1.2], Head: [[0, 0, 0], [0.17, 0, 0], [-0.02, 0, 0], [0.1, 0, 0], [0, 0, 0]], Neck: [[0, 0, 0], [0.05, 0, 0], [0, 0, 0], [0.03, 0, 0], [0, 0, 0]] }] },
  explain: { arrive: 0.75, hold: 1.6, leave: 1, both: "explain", beat: { ForeArm: [0, 0, -0.16], Hand: [0.1, 0, 0] } },
  // the same with one hand, so that several explanations in a row do not look alike
  explainRight: { arrive: 0.75, hold: 1.5, leave: 1, right: "explain", beat: { ForeArm: [0, 0, -0.2], Hand: [0.12, 0, 0] } },
  explainLeft:  { arrive: 0.75, hold: 1.5, leave: 1, left: "explain", beat: { ForeArm: [0, 0, -0.2], Hand: [0.12, 0, 0] } },
  // smaller still: one hand goes along with a stressed word
  beatRight: { arrive: 0.65, hold: 0.8, leave: 1, right: "explain", amount: 0.72, beat: { ForeArm: [0, 0, -0.2], Hand: [0.12, 0, 0] } },
  beatLeft:  { arrive: 0.65, hold: 0.8, leave: 1, left: "explain", amount: 0.72, beat: { ForeArm: [0, 0, -0.2], Hand: [0.12, 0, 0] } },
  page:    { arrive: 0.75, hold: 1.6, leave: 1, left: "page", with: { Head: [0.02, 0.28, 0], Neck: [0, 0.1, 0], Spine2: [0, 0.05, 0] } },
  // the same to the other side: here the page lies to the left of him
  pageLeft: { arrive: 0.75, hold: 1.6, leave: 1, right: "page", with: { Head: [0.02, -0.28, 0], Neck: [0, -0.1, 0], Spine2: [0, -0.05, 0] } },
  unsure:  { arrive: 0.8, hold: 1.3, leave: 1, both: "unsure", with: { Head: [0.03, 0, -0.16], Neck: [0, 0, -0.06] } },
};

// ---------- states ----------
// hold: a small change of posture. live: slow, never repeating movement.
const STATES = {
  rest: {},
  listening: { hold: { Spine: [0.04, 0, 0], Spine2: [0.04, 0, 0], Neck: [0.03, 0, 0.04], Head: [-0.04, 0.03, 0.11] }, nods: [1.1, 5.2, 6.6, 5.8] },
  thinking:  { hold: { Spine2: [0, -0.04, 0], Neck: [-0.05, -0.1, 0], Head: [-0.12, -0.2, -0.06] },
               live: (t) => ({ Head: [0.02 * Math.sin(t * 0.8), 0.05 * Math.sin(t * 0.55), 0] }) },
  speaking:  { hold: { Spine: [0.02, 0, 0], Neck: [0.02, 0, 0] },
               live: (t) => ({
                 Head: [0.032 * Math.sin(t * 2.3) + 0.022 * Math.sin(t * 3.7 + 1), 0.06 * Math.sin(t * 0.9) + 0.032 * Math.sin(t * 1.7 + 2), 0.03 * Math.sin(t * 1.3 + 0.5)],
                 Spine2: [0.012 * Math.sin(t * 1.1), 0.035 * Math.sin(t * 0.7 + 1), 0],
               }) },
};

export class AvatarBody {
  constructor(viewer, { reduced = matchMedia("(prefers-reduced-motion: reduce)").matches, vary = true } = {}) {
    this.viewer = viewer;
    this.reduced = reduced;
    this.vary = vary;
    this.t = 0;              // own clock, so a hidden page does not skip ahead
    this.layers = [];        // whole-arm poses, the newest last
    this.turns = [];         // small rotations laid on top
    this.memory = new Map(); // joint name -> resting value and last written value
    this.bones = null;
    this.name = "rest";
    this.drawnAt = -1e9;     // when the last picture was drawn
    // The viewer library may still be on its way.
    customElements.whenDefined("model-viewer").then(() => this.connect());
  }

  connect() {
    const body = this, viewer = this.viewer;
    if (!viewer.registerEffectComposer) return;  // the figure then only rests
    viewer.registerEffectComposer({
      setRenderer(r) { this.r = r; },
      setMainScene(s) { this.s = s; body.bones = null; body.scene = s; },
      setMainCamera(c) { this.c = c; },
      setSize() {},
      beforeRender() {},     // required, although the documentation leaves it out
      render(ms) {
        if (!body.failed) try { body.frame(ms); } catch (e) { body.failed = true; console.warn("[avatar] gestures are off:", e); }
        this.r.autoClear = true;
        this.r.toneMapping = this.s.toneMapping;
        this.r.render(this.s, this.c);
      },
    });
    viewer.addEventListener("load", () => { this.bones = null; this.memory.clear(); this.applyStop(); });
    document.addEventListener("visibilitychange", () => { if (document.hidden) this.clear(); });
    this.applyStop();
  }

  // The viewer draws nothing while it is off screen or hidden, and our clock
  // stands still with it.
  get drawing() { return performance.now() - this.drawnAt < 1000; }

  // ----- what the page calls -----
  state(name) {
    if (!STATES[name] || name === this.name) return;
    this.name = name;
    this.turns.filter((x) => x.state).forEach((x) => this.releaseTurn(x, 0.8));
    this.turns.filter((x) => x.keys).forEach((x) => this.releaseTurn(x, 0.4));
    if (name === "rest" || name === "listening" || name === "thinking") this.layers.forEach((l) => this.release(l, 0.8));
    if (this.stopped) return;
    const s = STATES[name];
    if (s.hold || s.live) this.turns.push({ state: name, hold: s.hold, live: this.reduced ? null : s.live, start: this.t, arrive: 0.9, out: Infinity });
    this.nodAt = s.nods && !this.reduced ? { list: s.nods, i: 0, next: this.t + s.nods[0] } : null;
  }

  gesture(name) {
    const g = GESTURES[name];
    if (!g || this.stopped || this.reduced || !this.drawing) return false;
    const k = this.vary ? 0.93 + Math.random() * 0.14 : 1;
    if (g.turn) {
      this.turns.filter((x) => x.keys).forEach((x) => this.releaseTurn(x, 0.25));
      g.turn.forEach((keys) => this.turns.push({ keys, speed: k, start: this.t, arrive: 0.001, out: Infinity }));
      return true;
    }
    const target = {};
    const put = (side, pose) => {
      const p = POSES[pose], flip = side === "Right" ? mirrored : (v) => v;
      p.arm.forEach((v, i) => { target[side + ARM[i]] = this.quat(flip(v)); });
      for (const f in p.hand) p.hand[f].forEach((v, i) => { target[`${side}Hand${f}${i + 1}`] = this.quat(flip(v)); });
    };
    if (g.both) { put("Left", g.both); put("Right", g.both); }
    if (g.left) put("Left", g.left);
    if (g.right) put("Right", g.right);
    this.turns.filter((x) => x.gesture).forEach((x) => this.releaseTurn(x, g.arrive));
    const layer = { target, start: this.t, arrive: g.arrive, leave: g.leave, end: this.t + g.arrive + 0.16 + g.hold * k, out: {}, beat: g.beat, amount: g.amount ?? 1 };
    // A joint that the new gesture also uses goes straight over to it. The
    // others start their way back to rest now.
    this.layers.forEach((old) => this.release(old, g.leave, (bone) => !(bone in target)));
    this.layers.push(layer);
    if (g.with) this.turns.push({ gesture: true, hold: g.with, start: this.t, arrive: g.arrive + 0.1, out: layer.end, leave: g.leave });
    return true;
  }

  // Stop button: everything goes back to rest and the resting movement stands still.
  stop(on) {
    this.stopped = on;
    if (on) {
      this.layers.forEach((l) => this.release(l, 0.6));
      this.turns.forEach((x) => this.releaseTurn(x, 0.6));
      this.nodAt = null;
    }
    this.applyStop();
    if (!on) { const n = this.name; this.name = ""; this.state(n); }
  }
  applyStop() { this.viewer.timeScale = this.stopped || this.reduced ? 0 : 1; }

  // ----- inside -----
  clear() { this.layers = []; this.turns = this.turns.filter((x) => x.state && x.out === Infinity); }
  release(layer, leave, only = () => true) {
    for (const b in layer.target) if (only(b) && !(b in layer.out)) layer.out[b] = { at: this.t, leave };
  }
  releaseTurn(x, leave) { if (x.out > this.t) { x.out = this.t; x.leave = leave; } }

  quat(v) {
    if (!this.bones) this.findBones();
    const b = this.bones && this.bones.Head;
    if (!b) return null;
    return new b.quaternion.constructor().setFromEuler(new b.rotation.constructor(v[0], v[1], v[2], "XYZ"));
  }
  findBones() {
    const found = {};
    this.scene && this.scene.traverse((o) => { if (o.isBone && !found[o.name]) found[o.name] = o; });
    this.bones = found.Head ? found : null;
    return this.bones;
  }

  frame(ms) {
    if (!this.bones && !this.findBones()) return;
    if (!this.drawing) this.clear();  // back on screen: no gesture from before
    this.drawnAt = performance.now();
    this.t += Math.min(Math.max(ms || 0, 0), 100) / 1000;
    const t = this.t;
    if (this.nodAt && t >= this.nodAt.next) {
      const n = this.nodAt;
      n.i = 1 + (n.i % (n.list.length - 1)); // the first value is only the wait before the first nod
      n.next = t + n.list[n.i];
      this.gesture("nod");
    }

    const value = new Map();
    // The joint's own resting value: what the viewer wrote since our last
    // frame, or the remembered one if the viewer left the joint alone.
    const get = (name) => {
      let v = value.get(name);
      if (v) return v;
      const bone = this.bones[name];
      if (!bone) return null;
      const m = this.memory.get(name);
      const rest = m && bone.quaternion.equals(m.wrote) ? m.rest : bone.quaternion.clone();
      v = { bone, rest, q: rest.clone() };
      value.set(name, v);
      return v;
    };
    for (const name of this.memory.keys()) get(name);

    // 1. arms and hands
    this.layers.forEach((l) => {
      if (t >= l.end) {
        this.release(l, l.leave);
        this.layers.forEach((old) => { if (old !== l && old.start < l.start) this.release(old, l.leave); });
      }
      let done = true;
      for (const name in l.target) {
        const v = get(name);
        if (!v) continue;
        const d = lag(name);
        const into = ease((t - l.start - d) / l.arrive);
        const back = name in l.out ? ease((t - l.out[name].at - d * 0.5) / l.out[name].leave) : 0;
        if (back < 1) done = false;
        let goal = l.target[name];
        const stroke = l.beat && l.beat[name.replace(/^(Left|Right)/, "")];
        if (stroke) {
          const s = (t - l.start - l.arrive - 0.15) / 0.8;
          const b = s > 0 && s < 1 ? Math.sin(Math.PI * s) ** 2 : 0;
          if (b) goal = goal.clone().multiply(this.quat((name[0] === "R" ? mirrored(stroke) : stroke).map((a) => a * b)));
        }
        v.q.slerp(goal, into * (1 - back) * l.amount);
        // Fully arrived: older gestures no longer matter for this joint.
        if (into >= 1 && back === 0 && l.amount === 1) this.layers.forEach((old) => { if (old.start < l.start) delete old.target[name]; });
      }
      l.done = done;
    });
    this.layers = this.layers.filter((l) => !l.done);

    // 2. small turns of head, neck and back
    this.turns.forEach((x) => {
      const w = ease((t - x.start) / x.arrive) * (t > x.out ? 1 - ease((t - x.out) / (x.leave || 0.8)) : 1);
      const add = (part) => { for (const name in part) { const v = get(name); if (v) v.q.multiply(this.quat(part[name].map((a) => a * w))); } };
      if (x.hold) add(x.hold);
      if (x.live) add(x.live(t));
      if (x.keys) {
        const at = x.keys.at, s = (t - x.start) / x.speed, last = at.length - 1;
        let i = 0;
        while (i < last - 1 && s > at[i + 1]) i++;
        const f = s >= at[last] ? 1 : ease((s - at[i]) / (at[i + 1] - at[i]));
        const part = {};
        for (const name in x.keys) if (name !== "at") part[name] = x.keys[name][i].map((a, j) => a + (x.keys[name][i + 1][j] - a) * f);
        add(part);
        if (s >= at[last]) x.out = -1e9;
      }
      x.done = t > x.out + (x.leave || 0.8);
    });
    this.turns = this.turns.filter((x) => !x.done);

    // 3. write
    value.forEach((v, name) => {
      v.bone.quaternion.copy(v.q);
      if (v.q.equals(v.rest)) this.memory.delete(name);
      else this.memory.set(name, { rest: v.rest, wrote: v.q.clone() });
    });
  }

  get busy() { return this.layers.length > 0 || this.turns.some((x) => !x.state); }
}
