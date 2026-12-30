// Voice + avatar widget for amirgoli.com.
//
// Architecture: simple HTTP pipeline (no WebRTC, no Realtime API).
//   Hold mic       → MediaRecorder starts capturing
//   Release mic    → stop, POST audio to /api/voice-chat,
//                    receive { user_text, assistant_text, audio_base64 },
//                    play audio + render chat
//   While it plays → /api/voice-gestures names a gesture per sentence, the
//                    avatar shows a few of them (avatar-gestures.js, -body.js)
//   Safari and iOS → get the voice in finished pieces (voice-pieces.js), the
//                    other browsers play it as one stream
//   Tap stop while AI plays → cancel playback + new turn allowed
//
// Why this design: after extensive iteration, the OpenAI Realtime + WebRTC
// path was unreliable across browsers (Firefox in particular). This boring
// HTTP pipeline trades ~3s of extra latency for full reliability.

const VOICE_AVATAR_VERSION = "2026-12-30-voice";
console.info(
  "%c[voice-avatar] %cv" + VOICE_AVATAR_VERSION + " — HTTP pipeline, native <audio> on iOS",
  "color:#c5a3d6;font-weight:700",
  "color:inherit;font-weight:normal"
);

const API_URL = window.AVATAR_API_URL || "/api/voice-chat";
const TTS_URL = window.AVATAR_TTS_URL || "/api/voice-tts";
const GESTURES_URL = window.AVATAR_GESTURES_URL || "/api/voice-gestures";

// localStorage key for chat history that persists across pages.
const HISTORY_KEY = "amirgoli_voice_chat_v2";
const MAX_HISTORY_MESSAGES = 12;  // 6 turns of user+assistant

const elHold = document.getElementById("holdToTalk");
const elStatus = document.getElementById("voiceStatus");
const elChat = document.getElementById("voiceChat");
const mvIdle = document.getElementById("avatarIdle");

if (!elHold || !elStatus || !elChat || !mvIdle) {
  console.warn("voice-avatar.js: widget elements not found");
} else {
  // ============================================================
  // ----------  CHAT HISTORY (persisted in localStorage) --------
  // ============================================================
  let history = [];
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) history = parsed.slice(-MAX_HISTORY_MESSAGES);
    }
  } catch {}

  function saveHistory() {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(-MAX_HISTORY_MESSAGES)));
    } catch {}
  }

  // ============================================================
  // ----------  ARIA / chat-render helpers  --------------------
  // ============================================================
  elChat.setAttribute("aria-live", "polite");
  elChat.setAttribute("aria-atomic", "false");
  elStatus.setAttribute("role", "status");

  const setStatus = (t) => { elStatus.textContent = t; };

  const escapeHtml = (s) => (s || "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));

  // Convert URLs and markdown link syntax in assistant transcripts to
  // clickable anchors. Handles three patterns:
  //   1. Markdown:    [label](url)
  //   2. Bare URL:    https://...   amirgoli.com/...   /path.html
  // Also strips other markdown markers (bold/italic stars, backticks) so
  // the chat panel doesn't show raw markdown formatting.
  const URL_RE = /https?:\/\/[^\s<>"]+|(?:www\.)?amirgoli\.com[\/\w\-\.\?#&=%]*|\/[a-z][\w\-\/\.\?#&=]*\.html/gi;
  function linkify(text) {
    if (!text) return "";
    // Pass 1: extract markdown links into placeholders so the URL inside
    // them isn't double-rendered by the URL_RE pass.
    const mdLinks = [];
    text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, url) => {
      const i = mdLinks.length;
      mdLinks.push({ label, url });
      return `\x00MD${i}\x00`;
    });
    // Pass 2: strip residual non-link markdown so it doesn't clutter the chat.
    text = text.replace(/\*\*([^*]+)\*\*/g, "$1")
               .replace(/\*([^*]+)\*/g, "$1")
               .replace(/`([^`]+)`/g, "$1");
    // Pass 3: escape + linkify bare URLs as before.
    let out = "";
    let lastIdx = 0;
    for (const m of text.matchAll(URL_RE)) {
      let url = m[0];
      const matchStart = m.index;
      let trailing = "";
      while (url.length > 1 && /[.,;:!?\)]$/.test(url)) {
        trailing = url.slice(-1) + trailing;
        url = url.slice(0, -1);
      }
      if (!url) continue;
      out += escapeHtml(text.slice(lastIdx, matchStart));
      let href = url;
      if (!/^https?:\/\//i.test(href) && !/^\//.test(href)) href = "https://" + href;
      out += `<a href="${escapeHtml(href)}" target="_blank" rel="noopener">${escapeHtml(url)}</a>`;
      out += escapeHtml(trailing);
      lastIdx = matchStart + url.length + trailing.length;
    }
    out += escapeHtml(text.slice(lastIdx));
    // Pass 4: replace markdown placeholders with proper anchors.
    out = out.replace(/\x00MD(\d+)\x00/g, (_, i) => {
      const link = mdLinks[+i];
      if (!link) return "";
      return `<a href="${escapeHtml(link.url)}" target="_blank" rel="noopener">${escapeHtml(link.label)}</a>`;
    });
    return out;
  }

  // Questions a visitor can send with one click.
  const SUGGESTED = [
    "What kinds of AI systems does Amir build?",
    "How does StandardScout use its sources?",
    "What is evidence investigation?",
  ];

  // `pending` is a typed question whose answer is still on its way. `textWaits`:
  // the answer is here, but its text appears together with the voice.
  let textWaits = false;
  function renderDialog(pending) {
    if (!history.length && !pending) {
      elChat.innerHTML = `
        <div class="voice-hint">
          <div class="voice-hint-title">Talk with Amir's AI assistant</div>
          <div class="voice-hint-sub">Hold the mic, or choose a question.</div>
          <ul class="voice-hint-list">
            ${SUGGESTED.map((q) => `<li><button type="button" class="voice-ask">${escapeHtml(q)}
              <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 8h11M9 3.5 13.5 8 9 12.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></button></li>`).join("")}
          </ul>
        </div>`;
      elChat.querySelectorAll(".voice-ask").forEach((btn, i) => {
        btn.addEventListener("click", () => askQuestion(SUGGESTED[i]));
      });
      return;
    }
    const shown = pending
      ? [...history, { role: "user", content: pending }, { role: "assistant", content: "", pending: true }]
      : textWaits ? [...history.slice(0, -1), { role: "assistant", content: "", pending: true }]
      : history;
    elChat.innerHTML = shown.map((m) => {
      const isUser = m.role === "user";
      const text = m.content && m.content.trim() ? m.content : (isUser ? "(empty)" : "...");
      const body = isUser ? escapeHtml(text) : linkify(text);
      return `
        <div class="voice-msg ${isUser ? "user" : "assistant"}${m.pending ? " is-pending" : ""}">
          <div class="voice-role">${isUser ? "You" : "Assistant"}</div>
          <div>${body}</div>
        </div>
      `;
    }).join("");
    elChat.scrollTop = elChat.scrollHeight;
  }

  // Shows the text of the answer: when the voice begins, when it fails or is
  // stopped, or after TEXT_LATEST_MS if the voice is slow.
  const TEXT_LATEST_MS = 4000;
  let textTimer = 0;
  function holdText() {
    textWaits = true;
    clearTimeout(textTimer);
    textTimer = setTimeout(showText, TEXT_LATEST_MS);
  }
  function showText() {
    clearTimeout(textTimer);
    if (!textWaits) return;
    textWaits = false;
    renderDialog();
  }

  // ============================================================
  // ----------  AVATAR (what the figure does)  ------------------
  // ============================================================
  // One figure with one resting movement. avatar-body.js lays the states and
  // gestures over it. Until that is loaded, or if it fails, the figure rests.
  let avatarState = "rest";  // "rest" | "listening" | "thinking" | "speaking"
  let avatarBody = null;
  let avatarGestures = null;
  const stamp = new URL(import.meta.url).search;  // same version as this file
  Promise.all([import("./avatar-body.js" + stamp), import("./avatar-gestures.js" + stamp)])
    .then(([body, gestures]) => {
      avatarBody = new body.AvatarBody(mvIdle);
      avatarGestures = gestures;
      avatarBody.state(avatarState);
    })
    .catch((e) => console.warn("[avatar] states and gestures are off:", e));

  function setAvatar(state) {
    avatarState = state;
    if (avatarBody) avatarBody.state(state);
  }

  // ============================================================
  // ----------  AUDIO PLAYBACK + amplitude analysis  ------------
  // ============================================================
  // iOS detection (covers iPhone, iPod, classic iPad UA, AND modern iPad
  // running iPadOS that pretends to be Macintosh). Every browser on iOS —
  // Safari, Chrome, Firefox, Edge — uses WebKit underneath, so all of them
  // share the same audio quirks.
  const isIOS = (() => {
    const ua = navigator.userAgent || "";
    return /iP(hone|ad|od)/.test(ua) ||
      (ua.includes("Mac") && navigator.maxTouchPoints > 1);
  })();

  // Safari on the Mac shares one of those quirks: like iOS, it does not play a
  // WAV stream of unknown length, so both get the reply in finished pieces.
  const needsFiles = isIOS ||
    /^((?!chrome|chromium|android|edg|firefox).)*safari/i.test(navigator.userAgent || "");

  const remoteAudio = (() => {
    const a = document.createElement("audio");
    a.autoplay = false;  // we explicitly play after src is set
    a.setAttribute("playsinline", "");
    a.playsInline = true;
    a.controls = false;
    a.preload = "auto";
    a.style.display = "none";
    document.body.appendChild(a);
    return a;
  })();

  let audioCtx = null;
  let analyserNode = null;
  let analyserBuf = null;

  // Create the AudioContext (for unlock + non-iOS analyser). On iOS we
  // deliberately stop here — we do NOT route remoteAudio through WebAudio,
  // because Safari/WKWebView has long-standing bugs in
  // `createMediaElementSource()`: changing the audio's `src` after the
  // source node is created (which our streaming TTS pipeline does on every
  // turn) results in silence, even though the context is running. Native
  // <audio> playback works fine on iOS, so we let it play directly.
  function ensureAudioContext() {
    if (audioCtx) return;
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return;
      audioCtx = new Ctor();
    } catch (e) {
      console.warn("AudioContext create failed:", e);
    }
  }

  function ensureAudioAnalyser() {
    if (analyserNode || needsFiles) return;  // there the loudness comes with the pieces
    ensureAudioContext();
    if (!audioCtx) return;
    try {
      const source = audioCtx.createMediaElementSource(remoteAudio);
      analyserNode = audioCtx.createAnalyser();
      analyserNode.fftSize = 512;
      analyserNode.smoothingTimeConstant = 0.5;
      source.connect(analyserNode);
      analyserNode.connect(audioCtx.destination);  // also route to speakers
      analyserBuf = new Float32Array(analyserNode.fftSize);
    } catch (e) {
      console.warn("audio analyser setup failed:", e);
    }
  }

  // Unlock for iOS and Safari on the Mac: must run synchronously inside a user gesture, before any
  // await. The recorder workflow has many `await`s before the first audio
  // plays, so without this `audio.play()` is later blocked as a non-
  // user-initiated playback request, and any AudioContext we'd create is
  // born suspended and never resumes. Two unlocks are needed:
  //   1. AudioContext.resume() inside gesture
  //   2. <audio>.play() inside gesture (with a tiny silent WAV) — this
  //      registers user activation on the element so future src-changes
  //      + play() calls work without a gesture for the rest of the session.
  let audioUnlocked = false;
  // A tenth of a second of silence (8 kHz, 8 bit). It must not be empty: Safari
  // reports a file without any sound in it as an error.
  const SILENT_WAV = "data:audio/wav;base64," + btoa(
    "RIFF\x44\x03\0\0WAVEfmt \x10\0\0\0\x01\0\x01\0\x40\x1f\0\0\x40\x1f\0\0\x01\0\x08\0data\x20\x03\0\0" + "\x80".repeat(800));
  function unlockAudioOnGesture() {
    if (audioUnlocked) return;
    audioUnlocked = true;
    try {
      ensureAudioContext();
      if (audioCtx && audioCtx.state === "suspended") {
        audioCtx.resume().catch(() => {});  // synchronous call = gesture-bound
      }
      // Play a 1-sample silent buffer through the AudioContext so iOS
      // marks it as user-activated.
      if (audioCtx) {
        const buf = audioCtx.createBuffer(1, 1, 22050);
        const src = audioCtx.createBufferSource();
        src.buffer = buf;
        src.connect(audioCtx.destination);
        src.start(0);
      }
      // Unlock the <audio> element itself by playing a silent WAV, then
      // immediately pause + clear src. Safari on the Mac needs it as well: it
      // allows sound only for a few seconds after the click, and an answer can
      // take longer. Other browsers don't need this AND Firefox refuses to
      // decode our 0-byte WAV header, surfacing as a MediaError code 4
      // that the audio.error listener treats as a user-facing failure.
      if (needsFiles) {
        const prev = remoteAudio.getAttribute("src") || "";
        remoteAudio.muted = true;
        remoteAudio.src = SILENT_WAV;
        const p = remoteAudio.play();
        const restore = () => {
          try { remoteAudio.pause(); } catch {}
          remoteAudio.muted = false;
          if (prev) remoteAudio.src = prev;
          else { remoteAudio.removeAttribute("src"); try { remoteAudio.load(); } catch {} }
        };
        if (p && typeof p.then === "function") {
          p.then(() => setTimeout(restore, 30)).catch(() => { remoteAudio.muted = false; });
        } else {
          setTimeout(restore, 30);
        }
      }
    } catch (e) {
      console.warn("[audio-unlock] failed:", e);
    }
  }

  // ---------- gestures while the voice plays ----------
  // The page lies beside the figure only on wide screens. On small ones the
  // assistant covers it, so nothing there can be shown with the hand.
  const pageIsBeside = matchMedia("(min-width: 981px)");
  let voiceSpeed = 0;   // learned from the answers so far
  let speech = null;    // the answer that is read aloud now

  // Asks for the gestures of an answer. Nothing waits for it: if it is late or
  // fails, the figure speaks without them.
  function prepareGestures(text, question) {
    const mine = speech = { heard: [], sentences: null, plan: null, follower: null, rhythm: null, at: [], fed: 0, whole: false };
    if (!avatarBody || avatarBody.reduced) return;
    fetch(GESTURES_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, question }),
    }).then(async (res) => {
      if (!res.ok) throw new Error(`voice-gestures API ${res.status}: ${await res.text().catch(() => "")}`);
      mine.sentences = (await res.json()).sentences;
    }).catch((e) => console.warn("[avatar] no gestures for this answer:", e));
  }

  function loudnessNow() {
    if (!analyserNode) return 0;
    analyserNode.getFloatTimeDomainData(analyserBuf);
    let sum = 0;
    for (let i = 0; i < analyserBuf.length; i++) sum += analyserBuf[i] * analyserBuf[i];
    return Math.sqrt(sum / analyserBuf.length);
  }

  // Runs with every picture while the voice plays.
  function followSpeech(s) {
    if (s !== speech || remoteAudio.paused || remoteAudio.ended) { s.running = false; return; }
    requestAnimationFrame(() => followSpeech(s));
    const now = voiceFrom + remoteAudio.currentTime;
    // In pieces the loudness is known ahead, in a stream only for this moment.
    const levels = voice ? voice.levels : s.heard;
    if (!voice) s.heard.push({ t: now, level: loudnessNow() });
    const { planGestures, sentenceStarts, SpeechFollower, Rhythm, VOICE_SPEED, RULES } = avatarGestures;

    if (s.sentences?.length) {
      s.plan ||= planGestures(s.sentences, { page: pageIsBeside.matches, speed: voiceSpeed || VOICE_SPEED });
      if (voice?.complete && !s.whole) {
        // Every pause is known now, so the hand can set off just before.
        s.whole = true;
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
    (s.plan || []).forEach((gesture, i) => {
      const t = s.at[i];
      if (!gesture || t === undefined) return;
      if (now < t) { if (gesture !== "nod") next = Math.min(next, t); return; }
      if (now - t <= RULES.late && avatarBody.gesture(gesture) && gesture !== "nod") s.rhythm.moved(now);
      s.plan[i] = "";
    });
    if (!s.whole && s.follower) {
      const coming = s.plan[s.follower.next];
      if (coming !== "" && coming !== "nod") next = Math.min(next, s.follower.due);  // undefined: the end
    }
    const level = voice ? levels[Math.min(levels.length - 1, Math.round(now * 50))]?.level || 0 : levels.at(-1).level;
    const small = s.rhythm.hear(now, level, next);
    if (small) avatarBody.gesture(small);
  }

  // Avatar + status are driven by the audio element's events.
  remoteAudio.addEventListener("play", () => {
    if (interruptBtn) interruptBtn.disabled = false;
  });
  remoteAudio.addEventListener("playing", () => {
    if (remoteAudio.muted) return;  // the silent sound that unlocks Safari
    showText();
    setAvatar("speaking");
    setStatus("Speaking...");
    if (speech && avatarGestures && avatarBody && !avatarBody.reduced && !speech.running) { speech.running = true; followSpeech(speech); }
  });
  const voiceStopped = () => {
    if (remoteAudio.ended && voice && !voice.empty) return;  // the next piece follows
    if (interruptBtn) interruptBtn.disabled = true;
    // Not the end of an answer: the silent sound that unlocks Safari, or the
    // visitor is already asking the next question.
    if (avatarState !== "speaking") return;
    setAvatar("rest");
    if (remoteAudio.ended || remoteAudio.currentTime === 0) setStatus("Hold to talk");
  };
  remoteAudio.addEventListener("pause", voiceStopped);
  remoteAudio.addEventListener("ended", () => {
    voiceStopped();
    if (voice && !remoteAudio.muted) playNextPiece(speechTurn);
  });
  remoteAudio.addEventListener("error", () => {
    if (remoteAudio.muted) return;  // the silent sound that unlocks Safari
    showText();
    setAvatar("rest");
    setStatus("Audio error. Hold to talk.");
    if (interruptBtn) interruptBtn.disabled = true;
    console.error("[avatar] audio error", remoteAudio.error);
  });

  // ============================================================
  // ----------  PAGE CONTEXT (sent on every request)  ----------
  // ============================================================
  function getPageContext() {
    try {
      const title = document.title || "";
      const desc = (document.querySelector('meta[name="description"]') || {}).content || "";
      const url = (window.location && window.location.href) || "";
      const main = document.querySelector("main");
      let bodyText = "";
      if (main) {
        const clone = main.cloneNode(true);
        const w = clone.querySelector("#talk") || clone.querySelector(".voice-widget");
        if (w) w.remove();
        bodyText = (clone.innerText || "").replace(/\s+/g, " ").trim();
      }
      let ctx = `Page title: ${title}\nPage URL: ${url}`;
      if (desc) ctx += `\nDescription: ${desc}`;
      if (bodyText) ctx += `\n\nPage content: ${bodyText}`;
      const MAX = 4500;
      if (ctx.length > MAX) ctx = ctx.slice(0, MAX) + "…";
      return ctx;
    } catch {
      return "";
    }
  }

  // ============================================================
  // ----------  CLEAR-CHAT BUTTON + STOP BUTTON  ---------------
  // ============================================================
  let interruptBtn = null;
  (function injectControls() {
    const controls = document.querySelector(".voice-controls") || elHold.parentElement?.parentElement;
    if (!controls) return;

    // Stop button
    const stop = document.createElement("button");
    stop.type = "button";
    stop.className = "voice-interrupt";
    stop.disabled = true;
    stop.setAttribute("aria-label", "Stop the AI's current response");
    stop.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" fill="currentColor"/></svg><span>Stop</span>`;
    controls.appendChild(stop);
    interruptBtn = stop;

    stop.addEventListener("click", () => {
      stopVoice();
      stop.disabled = true;
      setStatus("Hold to talk");
      setAvatar("rest");
    });

    // Footer with clear-chat
    const panel = elChat.parentElement;
    if (panel && !panel.querySelector(".voice-footer")) {
      const footer = document.createElement("div");
      footer.className = "voice-footer";
      footer.innerHTML = `<button type="button" class="voice-clear" id="voiceClearBtn" disabled>Clear chat</button>`;
      panel.appendChild(footer);
    }

    const clearBtn = document.getElementById("voiceClearBtn");
    if (clearBtn) {
      const sync = () => { clearBtn.disabled = !elChat.querySelector(".voice-msg"); };
      new MutationObserver(sync).observe(elChat, { childList: true, subtree: true });
      sync();
      clearBtn.addEventListener("click", () => {
        history = [];
        textWaits = false;
        saveHistory();
        renderDialog();
        setStatus("Chat cleared");
      });
    }
  })();

  // Set up the mic button label. Reuses any existing .voice-hold-label /
  // .voice-hold-wrap from the HTML rather than appending duplicates (the
  // pages already include these elements; older code created a second copy).
  (function upgradeMicLabel() {
    try {
      if (elHold.dataset.upgraded === "1") return;
      elHold.dataset.upgraded = "1";

      // Find existing wrapper/label, or build them.
      let wrap = elHold.closest(".voice-hold-wrap");
      let label = wrap ? wrap.querySelector(".voice-hold-label") : null;
      if (!label) label = document.getElementById("holdToTalkLabel");

      if (!wrap) {
        const parent = elHold.parentElement;
        if (!parent) return;
        wrap = document.createElement("div");
        wrap.className = "voice-hold-wrap";
        parent.insertBefore(wrap, elHold);
        wrap.appendChild(elHold);
      }
      if (!label) {
        label = document.createElement("div");
        label.className = "voice-hold-label";
        label.id = "holdToTalkLabel";
        label.setAttribute("aria-hidden", "true");
      }
      label.textContent = "Hold to talk";
      // Make sure the label is the FIRST child of wrap (above the button).
      if (label.parentElement !== wrap) wrap.insertBefore(label, elHold);
      else if (wrap.firstChild !== label) wrap.insertBefore(label, wrap.firstChild);

      elHold.innerHTML = `<svg class="voice-hold-icon" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21H9v2h6v-2h-2v-3.08A7 7 0 0 0 19 11h-2Z"/></svg>`;
      elHold.setAttribute("aria-label", "Hold to record, release to send");
      elHold.setAttribute("aria-labelledby", label.id);
      elHold.style.userSelect = "none";
      elHold.style.webkitUserSelect = "none";
      elHold.style.webkitTouchCallout = "none";

      const updateLabel = () => {
        label.textContent = elHold.classList.contains("is-recording") ? "Recording, release to send" : "Hold to talk";
      };
      new MutationObserver(updateLabel).observe(elHold, { attributes: true, attributeFilter: ["class"] });
    } catch {}
  })();

  // ============================================================
  // ----------  RECORDING (MediaRecorder + tap-to-record/send)
  // ============================================================
  let mediaStream = null;
  let recorder = null;
  let recordedChunks = [];
  let isRecording = false;
  let toggleBusy = false;

  // Pick a MIME type the browser actually supports for MediaRecorder.
  const MIME_TYPE = (() => {
    const cands = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
    if (!window.MediaRecorder) return null;
    for (const t of cands) { try { if (MediaRecorder.isTypeSupported(t)) return t; } catch {} }
    return null;
  })();

  async function ensureMicStream() {
    if (mediaStream) return mediaStream;
    mediaStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });
    return mediaStream;
  }

  function startRecording() {
    recordedChunks = [];
    recorder = new MediaRecorder(mediaStream, MIME_TYPE ? { mimeType: MIME_TYPE } : undefined);
    recorder.addEventListener("dataavailable", (e) => {
      if (e.data && e.data.size) recordedChunks.push(e.data);
    });
    recorder.start(120);  // collect chunks every 120ms
    isRecording = true;
    elHold.classList.add("is-recording");
    setStatus("Recording. Release to send.");
    setAvatar("listening");
  }

  function stopRecording() {
    return new Promise((resolve) => {
      if (!recorder || recorder.state === "inactive") { resolve(null); return; }
      recorder.addEventListener("stop", () => {
        const blob = new Blob(recordedChunks, { type: recorder.mimeType || "audio/webm" });
        recordedChunks = [];
        recorder = null;
        isRecording = false;
        elHold.classList.remove("is-recording");
        resolve(blob);
      }, { once: true });
      try { recorder.stop(); } catch { resolve(null); }
    });
  }

  let speechTurn = 0;       // counts up when a voice is started or stopped
  let speechFileUrl = "";
  let voice = null;         // VoicePieces of the answer, null for a stream
  let voiceFrom = 0;        // where the piece that plays begins in the answer
  let voiceLoading = null;  // ends the reading when the visitor stops it
  const piecesReady = needsFiles && import("./voice-pieces.js" + stamp);
  if (piecesReady) piecesReady.catch(() => {});  // handled in getSpeechUrl

  function stopVoice() {
    speechTurn++;  // drop a reply that is still loading
    voiceLoading?.abort();
    voice = null;
    showText();
    try { remoteAudio.pause(); remoteAudio.currentTime = 0; } catch {}
  }

  function setSpeechFile(url) {
    if (speechFileUrl) URL.revokeObjectURL(speechFileUrl);
    return speechFileUrl = url;
  }

  // The address to play for a reply: a stream that starts at once or, where
  // that does not play, the first finished piece. Returns "" if the visitor
  // pressed Stop while it was loading.
  async function getSpeechUrl(text) {
    // Text is passed as base64 in the URL so audio.src can do a plain GET.
    const stream = TTS_URL + "?t=" + encodeURIComponent(btoa(unescape(encodeURIComponent(text))));
    voice = null;
    voiceFrom = 0;
    const turn = ++speechTurn;
    if (!needsFiles) return stream;
    try {
      voiceLoading = new AbortController();
      const lib = await piecesReady.catch(() => null);
      if (!lib) {
        // Reserve: the whole answer as one file.
        const res = await fetch(TTS_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text }),
          signal: voiceLoading.signal,
        });
        if (!res.ok) throw new Error(`voice-tts API ${res.status}: ${await res.text().catch(() => "")}`);
        const file = await res.blob();
        return turn === speechTurn ? setSpeechFile(URL.createObjectURL(file)) : "";
      }
      const { VoicePieces } = lib;
      const pieces = await VoicePieces.open(stream, voiceLoading.signal);
      const first = await pieces.next();
      if (turn !== speechTurn) return "";
      if (!first) throw new Error("no sound in the reply");
      voice = pieces;
      return setSpeechFile(first.url);
    } catch (e) {
      if (turn !== speechTurn) return "";
      throw e;
    }
  }

  async function playNextPiece(turn) {
    let piece = null;
    try { piece = await voice.next(); } catch (e) { console.warn("[voice] the rest is missing:", e); }
    if (turn !== speechTurn) return;
    if (!piece) { voiceStopped(); return; }
    voiceFrom = piece.start;
    remoteAudio.src = setSpeechFile(piece.url);
    try {
      await remoteAudio.play();
    } catch (e) {
      if (turn !== speechTurn) return;
      console.warn("audio.play failed:", e);
      voice = null;
      setStatus("Hold to talk");
      setAvatar("rest");
      if (interruptBtn) interruptBtn.disabled = true;
    }
  }

  // A spoken question goes out as a form with the recording, a suggested one
  // as JSON with its text. The reply is handled the same way.
  async function sendToWorker(audioBlob) {
    const form = new FormData();
    form.append("audio", audioBlob, "speech.webm");
    form.append("history", JSON.stringify(history.slice(-MAX_HISTORY_MESSAGES)));
    form.append("page_context", getPageContext());
    await askWorker({ method: "POST", body: form });
  }

  async function askQuestion(text) {
    if (isDown || toggleBusy) return;
    if (!remoteAudio.paused || avatarState === "speaking") stopVoice();
    unlockAudioOnGesture();  // must run directly in the click, before any await
    toggleBusy = true;
    renderDialog(text);
    elHold.focus({ preventScroll: true });  // the clicked button is gone now
    try {
      await askWorker({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, history: history.slice(-MAX_HISTORY_MESSAGES), page_context: getPageContext() }),
      });
    } finally {
      toggleBusy = false;
    }
  }

  async function askWorker(request) {
    setStatus("Thinking...");
    setAvatar("thinking");

    const failed = (status, ...details) => {
      renderDialog();
      setStatus(status);
      setAvatar("rest");
      if (interruptBtn) interruptBtn.disabled = true;
      console.error(...details);
    };

    let res;
    try {
      res = await fetch(API_URL, request);
    } catch (err) {
      failed("Network error. Please try again.", "voice-chat fetch failed:", err);
      return;
    }
    if (!res.ok) {
      const t = await res.text().catch(() => "");
      failed("Server error. Please try again.", `voice-chat API ${res.status}:`, t);
      return;
    }

    let data;
    try { data = await res.json(); } catch (e) {
      failed("Bad response. Please try again.", "voice-chat JSON parse failed:", e);
      return;
    }

    const userText = (data.user_text || "").trim();
    const assistantText = (data.assistant_text || "").trim();
    if (userText) history.push({ role: "user", content: userText });
    if (assistantText) history.push({ role: "assistant", content: assistantText });
    history = history.slice(-MAX_HISTORY_MESSAGES);
    saveHistory();
    if (assistantText) holdText();
    renderDialog();

    if (assistantText) {
      if (interruptBtn) interruptBtn.disabled = false;
      prepareGestures(assistantText, userText);
      let speechUrl = "";
      try {
        speechUrl = await getSpeechUrl(assistantText);
      } catch (e) {
        showText();
        console.error("voice-tts failed:", e);
        setStatus("Audio error. Hold to talk.");
      }
      if (!speechUrl) {
        setAvatar("rest");
        if (interruptBtn) interruptBtn.disabled = true;
        return;
      }
      remoteAudio.src = speechUrl;
      ensureAudioAnalyser();  // (one-time setup; safe to call repeatedly)
      // Only where the voice runs through it. Safari may never answer this
      // without a fresh click, and the voice would never start.
      try { if (analyserNode && audioCtx.state === "suspended") await audioCtx.resume(); } catch {}
      try {
        await remoteAudio.play();  // "Speaking..." once there is sound
      } catch (e) {
        showText();
        console.warn("audio.play failed:", e);
        setStatus("Hold to talk");
        setAvatar("rest");
      }
    } else {
      setStatus("Hold to talk");
      setAvatar("rest");
    }
    if (interruptBtn) interruptBtn.disabled = remoteAudio.paused;
  }

  // ---------- press-and-hold semantics ----------
  let isDown = false;
  let recordStartedAt = 0;
  const MIN_HOLD_MS = 350;

  async function onPointerDown() {
    if (isDown || toggleBusy) return;

    isDown = true;
    toggleBusy = true;
    try {
      // If AI is currently playing, interrupt it.
      if (!remoteAudio.paused || avatarState === "speaking") {
        stopVoice();
        if (interruptBtn) interruptBtn.disabled = true;
        setAvatar("rest");
      }
      // *** iOS Safari unlock — must run synchronously here, before any
      // *** await, or the AudioContext is created off-gesture and never
      // *** resumes. Firefox doesn't need this; Safari (mobile + desktop) does.
      unlockAudioOnGesture();

      try {
        await ensureMicStream();
      } catch (e) {
        isDown = false;
        setStatus("Microphone blocked");
        console.error(e);
        return;
      }
      // Possible the user already released during the mic permission prompt.
      if (!isDown) return;
      startRecording();
      recordStartedAt = Date.now();
    } finally {
      toggleBusy = false;
    }
  }

  async function onPointerUp() {
    if (!isDown) return;
    isDown = false;
    if (toggleBusy) return;
    toggleBusy = true;
    try {
      if (!isRecording) return;  // never actually started (released during permission)
      const heldFor = Date.now() - recordStartedAt;
      const blob = await stopRecording();
      if (!blob || blob.size < 1500 || heldFor < MIN_HOLD_MS) {
        setStatus("Hold longer to talk");
        setAvatar("rest");
        return;
      }
      await sendToWorker(blob);
    } finally {
      toggleBusy = false;
    }
  }

  // Pointer / touch — press-and-hold.
  elHold.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("pointercancel", onPointerUp);

  // Keyboard: Space / Enter act as press-and-hold (filter repeat).
  let heldByKey = false;
  elHold.addEventListener("keydown", (e) => {
    if ((e.key === " " || e.key === "Enter") && !e.repeat) {
      e.preventDefault();
      heldByKey = true;
      onPointerDown();
    }
  });
  elHold.addEventListener("keyup", (e) => {
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      heldByKey = false;
      onPointerUp();
    }
  });
  // If the button loses the focus while a key still holds, or the whole window
  // does, treat it as a release. A mouse alone may keep holding: Safari takes the
  // focus from a button when it is pressed.
  elHold.addEventListener("blur", () => {
    if (isDown && heldByKey) onPointerUp();
    heldByKey = false;
  });
  window.addEventListener("blur", () => { if (isDown) onPointerUp(); });

  elHold.setAttribute("aria-label", "Hold to record, release to send");

  // Initial UI
  setStatus("Hold to talk");
  renderDialog();
}
