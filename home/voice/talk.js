/*
 * The talk with the assistant: what stands on the white part of his panel, the
 * microphone, the voice of the answers, and the moving 3D figure.
 *
 *   assistant.js loads this file and calls  begin({ root, him, where, visit, real, still })
 *     where()    the place of the visitor: { id, name, part }
 *     visit(id)  goes to a section or opens a project
 *     real(yes)  the 3D figure is ready and may take the place of the picture
 *   and gets back { open, close, moved, shown, frame }.
 *
 * Hold the microphone (or tap it once to start and once to send), write, or
 * choose a question. The question goes to /api/voice-chat together with the
 * place of the visitor. The answer comes as text and is read aloud from
 * /api/voice-tts, while /api/voice-gestures names a gesture for each sentence.
 * Safari and every iOS browser get the voice in finished pieces, the others
 * play it as one stream. Plain HTTP on purpose, no WebRTC.
 */

const API_URL = window.AVATAR_API_URL || "/api/voice-chat";
const TTS_URL = window.AVATAR_TTS_URL || "/api/voice-tts";
const GESTURES_URL = window.AVATAR_GESTURES_URL || "/api/voice-gestures";
const VIEWER_URL = "https://unpkg.com/@google/model-viewer@4.4.0/dist/model-viewer.min.js";  // avatar-body.js needs this version
const FIGURE_URL = "assets/avatar/model(2).glb";
const STAMP = new URL(import.meta.url).search;  // same version as this file

const HISTORY_KEY = "amirgoli_talk_v3";
const MUTE_KEY = "amirgoli_talk_quiet";
const MAX_HISTORY = 12;        // 6 questions and answers
const TEXT_LATEST = 4000;      // ms: the text waits for the voice, but not longer
const TAP = 400;               // ms: a shorter press starts a recording that goes on
const LONGEST = 60000;         // ms: such a recording is sent by itself after this time

// What he offers to talk about at every place. about: "Ask me about ..."
const PLACES = {
  about:        { about: "Amir and his work", ask: ["What does Amir work on now?", "Which project should I look at first?", "How did he get into AI?"] },
  work:         { about: "the projects", ask: ["Which projects use AI?", "Which projects were built at full scale?", "Is there something I can try myself?"] },
  publications: { about: "the papers", ask: ["What are his papers about?"], parts: {
    2026: ["What is the chapter on writing prompts about?", "What does the facade paper study?"],
    2025: ["How much can colder mist cool the air?", "What is the ACADIA paper about?"],
    2024: ["What is tacit knowledge?", "Direct or indirect interaction in VR: which was better?"],
    2022: ["How does the design game work?", "Did the students like it?"],
    2021: ["What was optimized in the tall buildings?", "Is this paper related to a project here?"] } },
  activities:   { about: "his activities", ask: ["What does he do at the University of Kansas?", "Which journals does he review for?", "Which awards did he get?"] },
  contact:      { about: "how to reach him", ask: ["What is the best way to reach him?", "Is he open to collaborations?"] },
  solidknowledge: { about: "SolidKnowledge", ask: ["How does it find an old design?", "What is an evidence card?", "What was Amir’s part?"] },
  phd:          { about: "the PhD research", ask: ["What is the main question of the PhD?", "Why are old drawings hard to rely on?", "What is evidence investigation?"] },
  had:          { about: "HAD", ask: ["How do I design together with the AI?", "Who places the furniture?", "Can I walk through the design?"] },
  risia:        { about: "Risia", ask: ["Why does a person check every part?", "What does the AI do in Risia?", "What happens when the AI is wrong?"] },
  gaode:        { about: "GaoDe", ask: ["How do the hand gestures work?", "What are the five games?", "Why does it use no mouse?"] },
  standardscout: { about: "StandardScout", ask: ["How does it use its sources?", "Which standards does it know?", "Can I try it?"] },
  robotism:     { about: "ROBOTISM", ask: ["What did the robot do?", "How was the pavilion built?"] },
  crf:          { about: "the responsive facade", ask: ["What makes the module open and close?", "Where does the idea come from?"] },
  guide:        { about: "the cutting guide", ask: ["Why is an even cut important?", "How is the guide made?"] },
  orosi:        { about: "OROSI", ask: ["What is an Orosi window?", "How does it react to people?"] },
  arth:         { about: "ARTH", ask: ["What can I do in the VR tool?", "What does the name mean?"] },
  integrity:    { about: "INTEGRITY", ask: ["How do the parts hold together?", "How was it cut?"] },
  besology:     { about: "BESOLOGY", ask: ["What does the optimization do?", "How do wind and gravity shape the structure?"] },
};
// Names in an answer that become links: how he says it, and where it leads.
const NAMES = [
  ["SolidKnowledge", "solidknowledge"], ["StandardScout", "standardscout"], ["ROBOTISM", "robotism"], ["BESOLOGY", "besology"], ["INTEGRITY", "integrity"],
  ["OROSI", "orosi"], ["GaoDe", "gaode"], ["Risia", "risia"], ["ARTH", "arth"], ["HAD", "had"],
  ["PhD research", "phd"], ["[Rr]esponsive [Ff]acade", "crf"], ["[Cc]utting guide", "guide"],
  ["Work section", "work"], ["Publications section", "publications"], ["Activities section", "activities"], ["Contact section", "contact"], ["About section", "about"],
];

const el = (tag, props = {}, ...inside) => { const e = Object.assign(document.createElement(tag), props); e.append(...inside.filter((x) => x != null)); return e; };
const stored = (key, value) => { try { if (value === undefined) return localStorage.getItem(key); localStorage.setItem(key, value); } catch {} return null; };
const ICON = {
  mic: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11h-2Z"/></svg>',
  send: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5.500 11.500 12 5l6.500 6.500"/></svg>',
  stop: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="7" width="10" height="10" fill="currentColor" stroke="none"/></svg>',
  loud: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/></svg>',
  quiet: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/></svg>',
};

export function begin({ root, him, where, visit, real, still }) {
  // ============================================================
  // ----------  WHAT STANDS ON THE PANEL  ----------------------
  // ============================================================
  const log = el("div", { className: "log" });
  const more = el("div", { className: "more" });
  const chat = el("div", { className: "chat" }, log, more);
  const status = el("p", { className: "status" });
  const stop = el("button", { type: "button", className: "small stop", hidden: true, innerHTML: ICON.stop + "Stop" });
  const mute = el("button", { type: "button", className: "small mute" });
  const clear = el("button", { type: "button", className: "small", textContent: "Clear", hidden: true });
  const input = el("input", { type: "text", name: "question", placeholder: "Write a question", autocomplete: "off", maxLength: 600, enterKeyHint: "send" });
  const send = el("button", { type: "submit", className: "send", innerHTML: ICON.send, disabled: true });
  const form = el("form", { className: "write" }, input, send);
  const mic = el("button", { type: "button", className: "mic", innerHTML: ICON.mic });
  root.append(chat, el("div", { className: "foot" }, el("div", { className: "line" }, status, stop, mute, clear), el("div", { className: "row" }, form, mic)));
  log.setAttribute("role", "log");
  status.setAttribute("role", "status");
  input.setAttribute("aria-label", "Write a question");
  send.setAttribute("aria-label", "Send");
  clear.setAttribute("aria-label", "Clear the conversation");
  mic.setAttribute("aria-label", "Hold to talk, release to send. Or press once to start and once to send.");

  const READY = "Hold the microphone, or write.";
  const setStatus = (text) => { status.textContent = text; };

  let history = [];
  try {
    const kept = JSON.parse(stored(HISTORY_KEY) || "[]");
    if (Array.isArray(kept)) history = kept.filter((m) => m && typeof m.content === "string").slice(-MAX_HISTORY);
  } catch {}
  const saveHistory = () => { history = history.slice(-MAX_HISTORY); stored(HISTORY_KEY, JSON.stringify(history)); };

  let quiet = stored(MUTE_KEY) === "1";
  function showMute() {
    mute.innerHTML = quiet ? ICON.quiet : ICON.loud;
    mute.setAttribute("aria-label", "Read the answers aloud");
    mute.title = quiet ? "The voice is off" : "The voice is on";
    mute.setAttribute("aria-pressed", String(!quiet));
  }
  mute.addEventListener("click", () => {
    quiet = !quiet;
    stored(MUTE_KEY, quiet ? "1" : "0");
    showMute();
    if (quiet) { stopVoice(); rest(); }
  });

  // ---------- links in an answer ----------
  const escapeHtml = (s) => (s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const URL_RE = /https?:\/\/[^\s<>"]+|(?:www\.)?amirgoli\.com[\/\w\-.?#&=%]*|[\w.+-]+@[\w-]+\.[\w.-]+\w/gi;
  const inside = (id, label) => `<a href="#${id}" data-visit="${id}">${label}</a>`;
  function withNames(text, seen) {
    // The first time a project or a section is named, it is a link. Not the place where the visitor already is.
    let out = "", rest = text;
    for (;;) {
      let hit = null;
      for (const [name, id] of NAMES) {
        if (seen.has(id)) continue;
        const m = new RegExp(`(?<![\\w-])${name}(?![\\w-])`).exec(rest);
        if (m && (!hit || m.index < hit.at)) hit = { at: m.index, word: m[0], id };
      }
      if (!hit) return out + escapeHtml(rest);
      seen.add(hit.id);
      out += escapeHtml(rest.slice(0, hit.at)) + inside(hit.id, escapeHtml(hit.word));
      rest = rest.slice(hit.at + hit.word.length);
    }
  }
  function linkify(text, at) {
    text = text.replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, "$1 ($2)").replace(/\*\*([^*]+)\*\*/g, "$1").replace(/\*([^*]+)\*/g, "$1").replace(/`([^`]+)`/g, "$1");
    const seen = new Set([at]);
    let out = "", from = 0;
    for (const m of text.matchAll(URL_RE)) {
      const word = m[0].replace(/[.,;:!?)]+$/, "");
      if (!word) continue;
      out += withNames(text.slice(from, m.index), seen);
      const own = /amirgoli\.com\/#([a-z]+)$/i.exec(word)?.[1];
      if (own && PLACES[own]) out += inside(own, escapeHtml(word));
      else if (word.includes("@") && !/^https?:/i.test(word)) out += `<a href="mailto:${escapeHtml(word)}">${escapeHtml(word)}</a>`;
      else out += `<a href="${escapeHtml(/^https?:/i.test(word) ? word : "https://" + word)}" target="_blank" rel="noopener">${escapeHtml(word.replace(/^https?:\/\/(www\.)?/i, ""))}</a>`;
      from = m.index + word.length;
    }
    return out + withNames(text.slice(from), seen);
  }
  log.addEventListener("click", (e) => {
    const a = e.target.closest("a[data-visit]");
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    visit(a.dataset.visit);
  });

  // ---------- messages ----------
  function message(role, html, at) {
    const m = el("div", { className: role === "user" ? "you" : "ai" }, el("small", { textContent: role === "user" ? "You" : "Assistant" }), el("p", { innerHTML: html }));
    log.append(m);
    clear.hidden = false;
    return m;
  }
  const DOTS = '<span class="dots"><i></i><i></i><i></i></span><span class="vh">Thinking</span>';
  let waiting = null;    // the message whose text is still on its way
  let asked = null;      // the last question on the panel

  // The newest question stays in sight, with the beginning of its answer below it.
  function follow() {
    const top = asked ? asked.offsetTop - 14 : chat.scrollHeight;
    chat.scrollTo({ top, behavior: still() ? "instant" : "smooth" });
  }

  // The questions for this place. After an answer only two, without those already asked.
  let offered = "";
  function offer() {
    const w = where(), place = PLACES[w.id];
    const busy = waiting || toggleBusy || recording;
    if (!place || busy) { more.hidden = true; offered = ""; return; }
    const done = new Set(history.filter((m) => m.role === "user").map((m) => m.content));
    const all = [...(place.parts?.[w.part] || []), ...place.ask].filter((q) => !done.has(q)).slice(0, log.childElementCount ? 2 : 3);
    const key = [w.id, !log.childElementCount, ...all].join("|");
    more.hidden = !all.length && !!log.childElementCount;
    if (key === offered) return;
    offered = key;
    more.replaceChildren(
      el("p", { className: log.childElementCount ? "head" : "head large", textContent: "Ask me about " + place.about + (log.childElementCount ? "" : ".") }),
      ...all.map((q) => el("button", { type: "button", textContent: q, onclick: () => ask(q) })),
    );
  }

  // The text of the answer appears together with the voice, or a little later if the voice is slow.
  let textTimer = 0, textWaits = "";
  function holdText(text) { textWaits = text; clearTimeout(textTimer); textTimer = setTimeout(showText, TEXT_LATEST); }
  function showText() {
    clearTimeout(textTimer);
    if (!textWaits || !waiting) return;
    waiting.querySelector("p").innerHTML = linkify(textWaits, history.at(-1)?.at);
    waiting = null;
    textWaits = "";
    offer();
    follow();
  }
  function drop() { waiting?.remove(); waiting = null; textWaits = ""; clearTimeout(textTimer); }

  clear.addEventListener("click", () => {
    stopVoice();
    drop();
    history = [];
    saveHistory();
    log.replaceChildren();
    asked = null;
    clear.hidden = true;
    rest();
    offer();
    chat.scrollTop = 0;
    input.focus({ preventScroll: true });
  });

  // ============================================================
  // ----------  THE FIGURE  ------------------------------------
  // ============================================================
  // The picture of him stands on the panel at once. The 3D figure is large
  // (5 MB), so it is loaded only when somebody opens the panel.
  let state = "rest";  // "rest" | "listening" | "thinking" | "speaking"
  let body = null, gestures = null, viewer = null, stage = null;
  const modules = Promise.all([import("./avatar-body.js" + STAMP), import("./avatar-gestures.js" + STAMP)]);
  modules.catch((e) => console.warn("[assistant] states and gestures are off:", e));

  function setState(name) { state = name; body?.state(name); root.dataset.state = name; }
  function rest(text = READY) { setState("rest"); setStatus(text); stop.hidden = true; status.hidden = false; }

  // The camera of the pictures: from the front, a little from his right, with a narrow lens.
  const CAMERA = { theta: Math.atan2(-0.4, 5), phi: Math.acos(0.12 / 5.0174), radius: 5.0174 }, UNIT = 2 * Math.tan(4.6 * Math.PI / 180) * 5.0174 / 1000;
  const deg = (v) => (v * 180 / Math.PI).toFixed(3) + "deg";
  const turnTo = (theta, phi) => viewer.setAttribute("camera-orbit", `${deg(theta)} ${deg(phi)} ${CAMERA.radius}m`);
  function look(centerX, centerY, metres) {
    viewer.setAttribute("camera-target", `${centerX.toFixed(4)}m ${centerY.toFixed(4)}m 0m`);
    viewer.setAttribute("field-of-view", deg(2 * Math.atan(metres / 2 / CAMERA.radius)));
  }
  // like: the figure stands exactly where the picture of him stands. Else a step back, so that his hands have room.
  function frame(like) {
    if (!viewer || !stage) return;
    if (like) { turnTo(CAMERA.theta, CAMERA.phi); return look(0.05 + (stage.x - 500) * UNIT, 1.48 - (stage.y - 500) * UNIT, stage.height / stage.scale * UNIT); }
    const metres = Math.max(1, 0.84 * stage.height / stage.width);  // a narrow stage: further back
    turnTo(-0.37, 1.5);  // from here he looks at the visitor
    look(0.02, 1.905 - metres / 2, metres);
  }
  async function bringFigure() {
    if (viewer || navigator.connection?.saveData) return;
    viewer = el("model-viewer");
    const set = {
      src: FIGURE_URL, alt: "", autoplay: "", exposure: "1.05", "shadow-intensity": "0", "interaction-prompt": "none", "disable-zoom": "", "disable-pan": "", "interpolation-decay": "160",
      "min-camera-orbit": "auto auto 1m", "max-camera-orbit": "auto auto 9m", "min-field-of-view": "3deg", "max-field-of-view": "40deg",
    };
    for (const k in set) viewer.setAttribute(k, set[k]);
    viewer.setAttribute("aria-hidden", "true");
    frame(true);
    try {
      const [lib] = await Promise.all([modules, import(VIEWER_URL)]);
      gestures = lib[1];
      body = new lib[0].AvatarBody(viewer);
      body.state(state);
      viewer.addEventListener("load", () => requestAnimationFrame(() => { viewer.jumpCameraToGoal(); setTimeout(() => real(true), 120); }), { once: true });
      viewer.addEventListener("error", () => { real(false); console.warn("[assistant] the 3D figure did not load, his picture stays"); });
      him.append(viewer);
    } catch (e) {
      console.warn("[assistant] the 3D figure did not load, his picture stays:", e);
      viewer = null;
    }
  }

  // ============================================================
  // ----------  SOUND  -----------------------------------------
  // ============================================================
  const agent = navigator.userAgent || "";
  // Every browser on iOS uses the engine of Safari. An iPad can say it is a Mac.
  const isIOS = /iP(hone|ad|od)/.test(agent) || (agent.includes("Mac") && navigator.maxTouchPoints > 1);
  // These do not play a sound of unknown length, so they get finished pieces.
  const needsFiles = isIOS || /^((?!chrome|chromium|android|edg|firefox).)*safari/i.test(agent);

  const sound = el("audio", { preload: "auto", hidden: true });
  sound.setAttribute("playsinline", "");
  document.body.append(sound);

  let audioCtx = null, analyser = null, levelsNow = null;
  function ensureContext() {
    if (audioCtx) return;
    const Ctor = window.AudioContext || window.webkitAudioContext;
    try { if (Ctor) audioCtx = new Ctor(); } catch (e) { console.warn("[voice] no AudioContext:", e); }
  }
  // Not in Safari: a sound that runs through WebAudio there falls silent when its file changes.
  function ensureAnalyser() {
    if (analyser || needsFiles) return;
    ensureContext();
    if (!audioCtx) return;
    try {
      const source = audioCtx.createMediaElementSource(sound);
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.5;
      source.connect(analyser);
      analyser.connect(audioCtx.destination);
      levelsNow = new Float32Array(analyser.fftSize);
    } catch (e) { console.warn("[voice] no loudness:", e); }
  }

  // Safari allows sound only for a few seconds after a click, and an answer can
  // take longer. A silent sound inside of the click keeps the way open. It must
  // not be empty: Safari reports a file without any sound in it as an error.
  let unlocked = false;
  const SILENT = "data:audio/wav;base64," + btoa("RIFF\x44\x03\0\0WAVEfmt \x10\0\0\0\x01\0\x01\0\x40\x1f\0\0\x40\x1f\0\0\x01\0\x08\0data\x20\x03\0\0" + "\x80".repeat(800));
  function unlock() {
    if (unlocked) return;
    unlocked = true;
    try {
      ensureContext();
      if (audioCtx?.state === "suspended") audioCtx.resume().catch(() => {});
      if (audioCtx) {
        const src = audioCtx.createBufferSource();
        src.buffer = audioCtx.createBuffer(1, 1, 22050);
        src.connect(audioCtx.destination);
        src.start(0);
      }
      if (!needsFiles) return;
      sound.muted = true;
      sound.src = SILENT;
      const after = () => { try { sound.pause(); } catch {} sound.muted = false; sound.removeAttribute("src"); try { sound.load(); } catch {} };
      const p = sound.play();
      if (p?.then) p.then(() => setTimeout(after, 30)).catch(() => { sound.muted = false; });
      else setTimeout(after, 30);
    } catch (e) { console.warn("[voice] unlock failed:", e); }
  }

  // ---------- gestures while the voice plays ----------
  let voiceSpeed = 0;   // learned from the answers so far
  let speech = null;    // the answer that is read aloud now
  const pageIsBeside = () => innerWidth >= 900;

  // Nothing waits for the gestures: if they are late or fail, he speaks without them.
  function prepareGestures(text, question) {
    const mine = speech = { heard: [], sentences: null, plan: null, follower: null, rhythm: null, at: [], fed: 0, whole: false };
    if (!body || body.reduced) return;
    fetch(GESTURES_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text, question }) })
      .then(async (res) => { if (!res.ok) throw new Error(`${res.status}`); mine.sentences = (await res.json()).sentences; })
      .catch((e) => console.warn("[assistant] no gestures for this answer:", e));
  }
  function loudness() {
    if (!analyser) return 0;
    analyser.getFloatTimeDomainData(levelsNow);
    let sum = 0;
    for (const v of levelsNow) sum += v * v;
    return Math.sqrt(sum / levelsNow.length);
  }
  // Runs with every picture while the voice plays.
  function followSpeech(s) {
    if (s !== speech || sound.paused || sound.ended) { s.running = false; return; }
    requestAnimationFrame(() => followSpeech(s));
    const now = voiceFrom + sound.currentTime;
    const levels = voice ? voice.levels : s.heard;  // in pieces the loudness is known ahead
    if (!voice) s.heard.push({ t: now, level: loudness() });
    const { planGestures, sentenceStarts, SpeechFollower, Rhythm, VOICE_SPEED, RULES } = gestures;
    if (s.sentences?.length) {
      s.plan ||= planGestures(s.sentences, { page: pageIsBeside(), speed: voiceSpeed || VOICE_SPEED }).map((g) => g === "page" ? "pageLeft" : g);
      if (voice?.complete && !s.whole) {
        s.whole = true;  // every pause is known now, so the hand can set off just before
        s.at = sentenceStarts(s.sentences, levels).map((t) => t - RULES.early);
      } else if (!s.whole) {
        s.follower ||= new SpeechFollower(s.sentences, voiceSpeed || VOICE_SPEED);
        for (; s.fed < levels.length; s.fed++) {
          const i = s.follower.hear(levels[s.fed].t, levels[s.fed].level);
          if (i >= 0) s.at[i] = levels[s.fed].t;
        }
        voiceSpeed = s.follower.speed;
      }
    }
    s.rhythm ||= new Rhythm();
    let next = Infinity;
    (s.plan || []).forEach((g, i) => {
      const t = s.at[i];
      if (!g || t === undefined) return;
      if (now < t) { if (g !== "nod") next = Math.min(next, t); return; }
      if (now - t <= RULES.late && body.gesture(g) && g !== "nod") s.rhythm.moved(now);
      s.plan[i] = "";
    });
    if (!s.whole && s.follower) {
      const coming = s.plan[s.follower.next];
      if (coming !== "" && coming !== "nod") next = Math.min(next, s.follower.due);  // undefined: the end
    }
    const level = voice ? levels[Math.min(levels.length - 1, Math.round(now * 50))]?.level || 0 : levels.at(-1).level;
    const small = s.rhythm.hear(now, level, next);
    if (small) body.gesture(small);
  }

  // ---------- the voice of an answer ----------
  let turn = 0;             // counts up when a voice is started or stopped
  let fileUrl = "";
  let voice = null;         // VoicePieces of the answer, null for a stream
  let voiceFrom = 0;        // where the piece that plays begins in the answer
  let loading = null;       // ends the reading when the visitor stops it
  const pieces = needsFiles && import("./voice-pieces.js" + STAMP);
  if (pieces) pieces.catch(() => {});

  function stopVoice() {
    turn++;
    loading?.abort();
    voice = null;
    showText();
    try { sound.pause(); sound.currentTime = 0; } catch {}
  }
  const setFile = (url) => { if (fileUrl) URL.revokeObjectURL(fileUrl); return fileUrl = url; };

  // The address to play. Returns "" if the visitor stopped it while it was loading.
  async function speechUrl(text) {
    const stream = TTS_URL + "?t=" + encodeURIComponent(btoa(unescape(encodeURIComponent(text))));
    voice = null;
    voiceFrom = 0;
    const mine = ++turn;
    if (!needsFiles) return stream;
    try {
      loading = new AbortController();
      const lib = await pieces.catch(() => null);
      if (!lib) {  // reserve: the whole answer as one file
        const res = await fetch(TTS_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text }), signal: loading.signal });
        if (!res.ok) throw new Error(`voice-tts ${res.status}`);
        const file = await res.blob();
        return mine === turn ? setFile(URL.createObjectURL(file)) : "";
      }
      const p = await lib.VoicePieces.open(stream, loading.signal), first = await p.next();
      if (mine !== turn) return "";
      if (!first) throw new Error("no sound in the reply");
      voice = p;
      return setFile(first.url);
    } catch (e) {
      if (mine !== turn) return "";
      throw e;
    }
  }
  async function nextPiece(mine) {
    let piece = null;
    try { piece = await voice.next(); } catch (e) { console.warn("[voice] the rest is missing:", e); }
    if (mine !== turn) return;
    if (!piece) return voiceEnded();
    voiceFrom = piece.start;
    sound.src = setFile(piece.url);
    try { await sound.play(); } catch (e) { if (mine === turn) { voice = null; rest(); } }
  }

  sound.addEventListener("playing", () => {
    if (sound.muted) return;  // the silent sound that unlocks Safari
    showText();
    setState("speaking");
    status.hidden = true;
    stop.hidden = false;
    if (speech && gestures && body && !body.reduced && !speech.running) { speech.running = true; followSpeech(speech); }
  });
  function voiceEnded() {
    if (sound.ended && voice && !voice.empty) return;  // the next piece follows
    if (state === "speaking") rest();
  }
  sound.addEventListener("pause", voiceEnded);
  sound.addEventListener("ended", () => { voiceEnded(); if (voice && !sound.muted) nextPiece(turn); });
  sound.addEventListener("error", () => {
    if (sound.muted || !sound.getAttribute("src")) return;
    showText();
    rest("The voice did not work. The text is here.");
    console.error("[voice] error", sound.error);
  });
  stop.addEventListener("click", () => { stopVoice(); rest(); (coarse.matches ? mic : input).focus({ preventScroll: true }); });

  // ============================================================
  // ----------  ASKING  ----------------------------------------
  // ============================================================
  const coarse = matchMedia("(pointer: coarse)");
  let toggleBusy = false;   // a question is on its way
  let current = null;       // ends it when the panel closes

  const past = () => history.slice(-MAX_HISTORY).map(({ role, content, at }) => ({ role, content, at }));
  const placeNow = () => { const w = where(); return { id: w.id, part: w.part || "" }; };

  function ask(text) {
    text = text.trim();
    if (!text || toggleBusy || recording) return;
    stopVoice();
    unlock();  // directly in the click, before any await
    const place = placeNow();
    asked = message("user", escapeHtml(text));
    return askWorker({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text, history: past(), place }) }, place);
  }
  function askSpoken(blob) {
    const place = placeNow(), data = new FormData();
    data.append("audio", blob, "speech.webm");
    data.append("history", JSON.stringify(past()));
    data.append("place", JSON.stringify(place));
    asked = message("user", "…");
    return askWorker({ method: "POST", body: data }, place);
  }

  async function askWorker(request, place) {
    toggleBusy = true;
    const mine = ++turn, question = asked;
    waiting = message("assistant", DOTS);
    setStatus("Thinking");
    setState("thinking");
    offer();
    follow();
    current = new AbortController();
    const failed = (text, ...details) => {
      drop();
      if (question.querySelector("p").textContent === "…") question.remove();
      clear.hidden = !log.childElementCount;
      rest(text);
      console.error("[assistant]", ...details);
    };
    let data = null;
    try {
      const res = await fetch(API_URL, { ...request, signal: current.signal });
      if (!res.ok) throw new Error(`voice-chat ${res.status}: ${await res.text().catch(() => "")}`);
      data = await res.json();
    } catch (e) {
      toggleBusy = false;
      if (e.name === "AbortError") { drop(); rest(); offer(); return; }
      failed(/40[45]|JSON/.test(String(e)) ? "I can’t answer at this address." : "That did not work. Please try again.", e);
      offer();
      return;
    }
    toggleBusy = false;
    const heard = (data.user_text || "").trim(), answer = (data.assistant_text || "").trim();
    if (heard) { question.querySelector("p").textContent = heard; history.push({ role: "user", content: heard, at: place.id }); }
    if (answer) history.push({ role: "assistant", content: answer, at: place.id });
    saveHistory();
    if (!answer) return failed("I have no answer. Please ask again.", "empty answer");
    holdText(answer);
    if (quiet || mine !== turn || !opened) { showText(); rest(); return; }
    prepareGestures(answer, heard);
    try {
      const url = await speechUrl(answer);
      if (!url) return;  // stopped
      sound.src = url;
      ensureAnalyser();
      try { if (analyser && audioCtx.state === "suspended") await audioCtx.resume(); } catch {}
      stop.hidden = false;
      status.hidden = true;
      await sound.play();
    } catch (e) {
      if (e.name === "AbortError") return;
      showText();
      rest(e.name === "NotAllowedError" ? READY : "The voice did not work. The text is here.");
      console.warn("[voice] not played:", e);
    }
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = input.value;
    if (!text.trim() || toggleBusy || recording) return;
    input.value = "";
    send.disabled = true;
    if (coarse.matches) input.blur();  // the keyboard of the phone goes away, the answer needs the room
    ask(text);
  });
  input.addEventListener("input", () => { send.disabled = !input.value.trim(); });

  // ============================================================
  // ----------  MICROPHONE  ------------------------------------
  // ============================================================
  let stream = null, recorder = null, chunks = [], recording = false;
  let down = false, starting = false, tapped = false, since = 0, limit = 0, byKey = false;
  const MIME = !window.MediaRecorder ? null : ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"].find((t) => { try { return MediaRecorder.isTypeSupported(t); } catch { return false; } });

  async function press() {
    if (recording && tapped) return finish();
    if (down || starting || toggleBusy) return;
    down = true;
    starting = true;
    tapped = false;
    stopVoice();
    unlock();  // before any await
    try {
      stream ||= await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    } catch (e) {
      down = false;
      rest(e?.name === "NotAllowedError" ? "The microphone is blocked. You can write." : "I found no microphone. You can write.");
      console.warn("[mic]", e);
      return;
    } finally { starting = false; }
    if (!opened) return release();
    if (!down) tapped = true;  // the browser asked for permission meanwhile: go on without holding
    chunks = [];
    recorder = new MediaRecorder(stream, MIME ? { mimeType: MIME } : undefined);
    recorder.addEventListener("dataavailable", (e) => { if (e.data?.size) chunks.push(e.data); });
    recorder.start(120);
    recording = true;
    since = Date.now();
    limit = setTimeout(finish, LONGEST);
    mic.classList.add("on");
    setState("listening");
    showListening();
    offer();
  }
  const showListening = () => setStatus(tapped ? "Listening. Tap again to send." : "Listening. Release to send.");
  function up() {
    if (!down) return;
    down = false;
    if (!recording) return;
    if (Date.now() - since < TAP) { tapped = true; showListening(); return; }
    finish();
  }
  function end() {
    return new Promise((done) => {
      clearTimeout(limit);
      recording = tapped = false;
      mic.classList.remove("on");
      const r = recorder;
      recorder = null;
      if (!r || r.state === "inactive") return done(null);
      r.addEventListener("stop", () => done(new Blob(chunks, { type: r.mimeType || "audio/webm" })), { once: true });
      try { r.stop(); } catch { done(null); }
    });
  }
  async function finish() {
    if (!recording) return;
    down = false;
    const long = Date.now() - since, blob = await end();
    if (!blob || blob.size < 1500 || long < TAP) { rest("I did not hear anything. Please try again."); offer(); return; }
    askSpoken(blob);
  }
  function release() { down = false; if (recording) end(); stream?.getTracks().forEach((t) => t.stop()); stream = null; }

  mic.addEventListener("pointerdown", (e) => { if (e.button) return; e.preventDefault(); mic.focus({ preventScroll: true }); press(); });
  mic.addEventListener("contextmenu", (e) => e.preventDefault());  // a long press on a phone
  addEventListener("pointerup", up);
  addEventListener("pointercancel", up);
  mic.addEventListener("keydown", (e) => { if (e.key !== " " && e.key !== "Enter") return; e.preventDefault(); if (!e.repeat) { byKey = true; press(); } });
  mic.addEventListener("keyup", (e) => { if (e.key !== " " && e.key !== "Enter") return; e.preventDefault(); byKey = false; up(); });
  mic.addEventListener("click", (e) => { if (!e.detail && !byKey && !down) press().then(up); });  // screen readers press without a pointer
  mic.addEventListener("blur", () => { if (down && byKey) up(); byKey = false; });
  addEventListener("blur", () => { if (down) up(); });

  // ============================================================
  // ----------  FROM OUTSIDE  ----------------------------------
  // ============================================================
  let opened = false;
  for (const m of history) { const e = message(m.role === "user" ? "user" : "assistant", m.role === "user" ? escapeHtml(m.content) : linkify(m.content, m.at)); if (m.role === "user") asked = e; }
  showMute();
  rest();
  offer();

  return {
    open() { opened = true; offer(); requestAnimationFrame(() => { chat.scrollTop = log.childElementCount ? chat.scrollHeight : 0; }); bringFigure(); if (!coarse.matches) input.focus({ preventScroll: true }); },
    close() { opened = false; current?.abort(); release(); stopVoice(); rest(); offer(); if (viewer) frame(true); },
    moved() { offer(); },
    hush() { if (state === "speaking") { stopVoice(); rest(); } },  // a film starts
    shown() { frame(false); },
    /* the place of the picture: which unit of it lies in the middle of the stage, how large one unit is, how high the stage is */
    frame(s) { stage = s; if (viewer) frame(!opened); },
    get state() { return state; },
  };
}
