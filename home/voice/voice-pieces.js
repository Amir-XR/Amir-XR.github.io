/*
 * The voice of an answer in a few pieces, for Safari and every iOS browser.
 *
 * They do not play a sound file of unknown length, so they used to wait for the
 * whole answer. This reads the running voice, cuts it in a pause as soon as a
 * few seconds are there, and hands out each piece as a finished WAV file. The
 * rest arrives faster than it is spoken, so two or three pieces are enough.
 */

const HEADER = 44;      // bytes before the sound in the stream
const RATE = 24000;     // 16 bit, mono
const STEP = 480;       // the loudness is measured in steps of 20 ms
const FIRST = 2.5;      // seconds of voice before the first piece may end
const PAUSE = 0.3;      // a pause this long can take a cut (seconds)
const KEEP = 0.14;      // of that pause stay with the piece before the cut
const CHANGE = 0.07;    // the player needs about this long to change the file

export class VoicePieces {
  // Resolves when the voice has begun to arrive, throws if it cannot be had.
  static async open(url, signal) {
    const res = await fetch(url, { signal });
    if (!res.ok) throw new Error(`voice-tts API ${res.status}: ${await res.text().catch(() => "")}`);
    return new VoicePieces(res.body.getReader());
  }

  constructor(reader) {
    this.data = new Uint8Array(1 << 20);
    this.size = 0;         // bytes read so far, with the header
    this.levels = [];      // loudness: { t, level }, t in seconds of the whole voice
    this.complete = false; // everything has arrived
    this.from = 0;         // where the next piece begins (seconds)
    this.loud = 0;
    this.wake = null;
    this.reading = this.read(reader);
  }

  get seconds() { return Math.max(0, this.size - HEADER) / 2 / RATE; }
  // Nothing but silence is left.
  get empty() {
    return this.complete && !this.levels.slice(Math.floor(this.from * RATE / STEP)).some((l) => l.level >= this.quiet);
  }
  get quiet() { return Math.max(0.002, this.loud * 0.045); }

  async read(reader) {
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        this.add(value);
        this.wake?.();
      }
    } catch (e) {
      this.error = e;      // what has arrived until now is still spoken
    }
    this.complete = true;
    this.wake?.();
  }

  add(bytes) {
    if (this.size + bytes.length > this.data.length) {
      const larger = new Uint8Array(Math.max(this.data.length * 2, this.size + bytes.length));
      larger.set(this.data.subarray(0, this.size));
      this.data = larger;
    }
    this.data.set(bytes, this.size);
    this.size += bytes.length;
    const samples = new Int16Array(this.data.buffer, HEADER, Math.max(0, this.size - HEADER) >> 1);
    for (let i = this.levels.length * STEP; i + STEP <= samples.length; i += STEP) {
      let sum = 0;
      for (let k = i; k < i + STEP; k++) sum += samples[k] * samples[k];
      const level = Math.sqrt(sum / STEP) / 32768;
      this.loud = Math.max(this.loud, level);
      this.levels.push({ t: (i + STEP) / RATE, level });
    }
  }

  // The last pause that can take a cut after `after`, or the first one there.
  // Returns when that pause begins and how long it is so far.
  pause(after, last) {
    let found = null, begin = -1;
    for (let i = Math.ceil(after * RATE / STEP); i <= this.levels.length; i++) {
      const quiet = i < this.levels.length && this.levels[i].level < this.quiet;
      if (quiet) { if (begin < 0) begin = i; continue; }
      const long = begin < 0 ? 0 : (i - begin) * STEP / RATE;
      if (long >= PAUSE) {
        found = { t: begin * STEP / RATE, long };
        if (!last) return found;
      }
      begin = -1;
    }
    return found;
  }

  // The next piece: { url, start }, start in seconds of the whole voice.
  // Waits until there is enough of it. null: the voice is over.
  async next() {
    for (;;) {
      if (this.empty) {
        if (!this.from && this.error) throw this.error;
        return null;
      }
      if (this.complete) return this.piece(this.seconds, this.seconds);
      const p = this.pause(this.from + FIRST, this.from > 0);
      if (p) return this.piece(p.t + KEEP, p.t + Math.min(p.long, KEEP + CHANGE));
      await new Promise((resolve) => { this.wake = resolve; });
    }
  }

  piece(end, next) {
    const byte = (t) => HEADER + Math.round(t * RATE) * 2;
    const start = this.from;
    const sound = this.data.slice(byte(start), Math.min(byte(end), this.size));
    this.from = next;
    const header = new DataView(new ArrayBuffer(HEADER));
    new Uint8Array(header.buffer).set(this.data.subarray(0, HEADER));
    header.setUint32(4, 36 + sound.length, true);
    header.setUint32(40, sound.length, true);
    return { url: URL.createObjectURL(new Blob([header, sound], { type: "audio/wav" })), start };
  }
}
