/*
 * Which gestures of an answer are shown, and when.
 *
 * The worker names one gesture, or "none", for each sentence. planGestures()
 * decides which of them are shown. SpeechFollower listens to the voice and tells
 * when the next sentence begins: the speech comes without any times, so it knows
 * roughly when a sentence should end and waits there for a pause. Rhythm fills
 * long still times with a small movement of one hand.
 */

export const RULES = {
  // "unsure" was right in every real answer that had it, even with a low number.
  confidence: { nod: 0.7, explain: 0.35, page: 0.65, unsure: 0.35 },
  gap: 5,      // seconds between two gestures of the hands, about
  once: ["page", "unsure"],  // at most once in an answer
  first: 2.5,  // from here on the first small one may come, if nothing else has
  still: 6.5,  // after this long without a gesture the next word after a pause gets a small one
  late: 0.4,   // a gesture that would start later than this is left out (seconds)
  early: 0.25, // in a finished file the hand sets off this long before the sentence
};

// Letters per second, with the lengths the worker counts. Ten real answers with
// the voice "ash" had 15.4 to 16.7. Each answer then corrects it for itself.
export const VOICE_SPEED = 15.5;

// Returns one entry per sentence: the name of a gesture in avatar-body.js, or "".
export function planGestures(sentences, { page = true, speed = VOICE_SPEED } = {}) {
  let at = 0;
  const all = sentences.map((s, i) => {
    const entry = { i, at: at / speed, gesture: s.gesture, confidence: s.confidence };
    at += s.length;
    return entry;
  });
  const plan = sentences.map(() => "");
  const hands = [];
  all
    .filter((s) => s.confidence >= RULES.confidence[s.gesture] && (page || s.gesture !== "page"))
    // "explain" fits many sentences, so the others go first.
    .sort((a, b) => (a.gesture === "explain") - (b.gesture === "explain") || b.confidence - a.confidence)
    .forEach((s) => {
      if (s.gesture === "nod") { plan[s.i] = "nod"; return; }
      const clash = (h) => Math.abs(h.at - s.at) < RULES.gap || (h.gesture === s.gesture && RULES.once.includes(s.gesture));
      if (hands.some(clash)) return;
      hands.push(s);
      plan[s.i] = s.gesture;
    });
  // Several explanations in one answer take turns: both hands, right, left.
  let n = 0;
  return plan.map((g) => (g === "explain" ? ["explain", "explainRight", "explainLeft"][n++ % 3] : g));
}

const QUIET = 0.07;       // share of the usual loudness that counts as a pause
// The voice pauses 0.44 to 0.98 s between sentences, and often 0.2 to 0.5 s inside one.
const PAUSE = 0.4;        // a pause this long can end a sentence (seconds)
const SLACK = 0.14;       // how far off the estimate may be, as a share of the sentence

export class SpeechFollower {
  constructor(sentences, speed = VOICE_SPEED) {
    this.lengths = sentences.map((s) => s.length);
    this.speed = speed;
    this.next = 0;          // the sentence we wait for
    this.from = 0;          // when the sentence before it began
    this.loud = 0;          // usual loudness of this voice
    this.quietSince = null;
  }

  // About when the sentence we wait for begins, or when the speech ends.
  get due() {
    if (this.next < 1 || this.lost) return Infinity;
    return this.from + this.lengths[this.next - 1] / this.speed;
  }

  // Call it with the time in the sound and the loudness there, in order.
  // Returns the number of the sentence that begins now, or -1.
  hear(t, level) {
    this.loud = Math.max(level, this.loud * 0.9995);
    const quiet = level < this.loud * QUIET || level < 0.002;
    if (this.next === 0) {
      if (quiet) return -1;
      this.from = t;
      return this.next++;
    }
    if (this.next >= this.lengths.length) return -1;

    const length = this.lengths[this.next - 1];
    const due = this.from + length / this.speed;
    const slack = 0.7 + SLACK * (due - this.from);
    if (!quiet) this.quietSince = null;
    else if (this.quietSince === null) this.quietSince = t;
    else if (t - this.quietSince >= PAUSE && Math.abs(t - due) <= slack) {
      // Learn the real speed of the voice, longer sentences count more.
      const share = Math.min(0.6, length / 200);
      const heard = Math.min(22, Math.max(8, length / Math.max(0.3, t - this.from)));
      this.speed += (heard - this.speed) * share;
      this.from = t;
      this.quietSince = Infinity;  // one pause ends one sentence
      return this.next++;
    }
    // No pause where one should be: we no longer know which sentence this is,
    // and a missing gesture is better than one at the wrong moment.
    if (t > due + slack) { this.next = this.lengths.length; this.lost = true; }
    return -1;
  }
}

// Speakers move a hand a little on a word they stress, mostly after a pause.
// Call it with the time in the voice and the loudness there, in order. Returns
// the name of a small gesture, or "". `next` is about when the next planned
// gesture comes or the speech ends, if that is known.
export class Rhythm {
  constructor() { this.last = RULES.first - RULES.still; this.loud = 0; this.quietSince = null; this.turn = 0; }

  // Any other gesture of the hands counts as movement too.
  moved(t) { this.last = t; }

  hear(t, level, next = Infinity) {
    this.loud = Math.max(level, this.loud * 0.9995);
    if (level < this.loud * QUIET || level < 0.002) { this.quietSince ??= t; return ""; }
    const pause = this.quietSince === null ? 0 : t - this.quietSince;
    this.quietSince = null;
    if (pause < 0.16 || t - this.last < RULES.still || next - t < 3) return "";
    this.last = t;
    return this.turn++ % 2 ? "beatLeft" : "beatRight";
  }
}

// SpeechFollower's job for a voice that has arrived completely, where every pause is known before it plays: the
// set of pauses that fits all sentences best. Returns the start of each one.
export function sentenceStarts(sentences, levels) {
  const loud = levels.reduce((max, l) => Math.max(max, l.level), 0);
  const quiet = (l) => l.level < Math.max(0.002, loud * QUIET * 0.6);
  const first = levels.findIndex((l) => !quiet(l));
  if (first < 0) return [];
  let last = levels.length - 1;
  while (quiet(levels[last])) last--;
  const pauses = [];
  for (let i = first, from = -1; i <= last; i++) {
    if (quiet(levels[i])) { if (from < 0) from = i; continue; }
    const long = from < 0 ? 0 : levels[i].t - levels[from].t;
    if (long >= 0.12) pauses.push({ end: levels[i].t, long });
    from = -1;
  }
  const begin = levels[first].t;
  const total = sentences.reduce((sum, s) => sum + s.length, 0);
  const seconds = (s) => (s.length / total) * (levels[last].t - begin);

  // best[k]: the cheapest way to end sentence k at pause j.
  let best = [];
  sentences.slice(0, -1).forEach((sentence, k) => {
    const want = seconds(sentence);
    best = pauses.map((p, j) => {
      const earlier = k === 0 ? [{ cost: 0, starts: [begin] }] : best.slice(0, j);
      let choice = { cost: Infinity, starts: null };
      for (const e of earlier) {
        if (!e.starts) continue;
        const off = (p.end - e.starts.at(-1) - want) / (0.4 + 0.15 * want);
        const cost = e.cost + off * off - 6 * Math.min(p.long, 0.7);
        if (cost < choice.cost) choice = { cost, starts: [...e.starts, p.end] };
      }
      return choice;
    });
  });
  if (sentences.length === 1) return [begin];
  const want = seconds(sentences.at(-1));
  let result = { cost: Infinity, starts: [begin] };
  for (const e of best) {
    if (!e.starts) continue;
    const off = (levels[last].t - e.starts.at(-1) - want) / (0.4 + 0.15 * want);
    if (e.cost + off * off < result.cost) result = { cost: e.cost + off * off, starts: e.starts };
  }
  return result.starts;
}
