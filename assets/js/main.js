/* Editorial / Purple sibling site — page bootstrap + Swup soft-nav.
 *
 * Why Swup: the assistant bay (`<aside class="bay">`) on the left holds a
 * 5+ MB GLB avatar, an open AudioContext, microphone permission, and a
 * persisted chat panel. Hard-navigating between pages tore all that down on
 * every click. Swup intercepts link clicks, fetches the next page's HTML,
 * and swaps only `<main class="shell">` — the bay (which is OUTSIDE that
 * container) keeps running across navigations. The avatar never re-mounts;
 * the audio context never re-resumes; the chat scrollback stays intact.
 */
(function(){

  // ============================================================
  // ONE-TIME SETUP — runs exactly once on first page load.
  // The bay, fab, and document-level listeners live outside the
  // swap container, so binding them here is enough — they survive nav.
  // ============================================================

  // ---------- Skip link ----------
  (function injectSkipLink(){
    if (document.querySelector('.skip-link')) return;
    const main = document.querySelector('main, [role="main"], .shell');
    if (!main) return;
    if (!main.id) main.id = 'main-content';
    const a = document.createElement('a');
    a.className = 'skip-link';
    a.href = '#main-content';
    a.textContent = 'Skip to main content';
    document.body.insertBefore(a, document.body.firstChild);
  })();

  // ---------- Theme (shares localStorage key with production site) ----------
  const themes = ['dark','light'];
  const root = document.documentElement;
  function applyTheme(t){
    if (!themes.includes(t)) t = 'light';
    root.setAttribute('data-theme', t);
    try{ localStorage.setItem('theme', t); }catch(e){}
    // Refresh the toggle's label (the button itself is rebound per-page).
    const themeBtn = document.querySelector('[data-theme-toggle]');
    if (themeBtn){
      const next = themes[(themes.indexOf(t) + 1) % themes.length];
      const lbl = themeBtn.querySelector('[data-theme-label]');
      if (lbl) lbl.textContent = next === 'dark' ? 'Go dark' : 'Go light';
    }
  }
  let saved = null;
  try{ saved = localStorage.getItem('theme'); }catch(e){}
  applyTheme(saved || 'dark');

  // ---------- Mobile FAB → open bay sheet ----------
  // The FAB and the bay live outside `<main class="shell">`, so these
  // listeners survive page swaps without rebinding.
  const fab = document.querySelector('[data-bay-open]');
  const closeBtn = document.querySelector('[data-bay-close]');
  function openBay(){
    document.body.classList.add('bay-open');
    if (fab) fab.setAttribute('aria-expanded', 'true');
    if (closeBtn) closeBtn.focus({ preventScroll: true });
  }
  function closeBay(){
    if (!document.body.classList.contains('bay-open')) return;
    document.body.classList.remove('bay-open');
    if (fab){
      fab.setAttribute('aria-expanded', 'false');
      fab.focus({ preventScroll: true });
    }
  }
  if (fab) fab.addEventListener('click', openBay);
  if (closeBtn) closeBtn.addEventListener('click', closeBay);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && document.body.classList.contains('bay-open')) closeBay();
  });
  document.addEventListener('click', e => {
    if (!document.body.classList.contains('bay-open')) return;
    if (e.target === document.body) closeBay();
  });

  // ============================================================
  // PER-PAGE BOOTSTRAP — runs on first load and after every Swup swap.
  // Anything that binds to elements *inside* `<main class="shell">` must
  // re-run on each swap, because Swup replaces that subtree.
  // ============================================================
  function bootstrap(){
    const main = document.querySelector('main.shell');
    if (main && !main.id) main.id = 'main-content';

    // Year stamp
    document.querySelectorAll('[data-year-now]').forEach(el => {
      el.textContent = new Date().getFullYear();
    });

    // Theme toggle (the button is inside the masthead, which is inside the
    // swap container, so we get a fresh node on every page).
    const themeBtn = document.querySelector('[data-theme-toggle]');
    if (themeBtn && !themeBtn.dataset.bound){
      themeBtn.dataset.bound = '1';
      themeBtn.addEventListener('click', () => {
        const cur = root.getAttribute('data-theme') || 'light';
        const next = themes[(themes.indexOf(cur) + 1) % themes.length];
        applyTheme(next);
      });
    }
    // Sync the new button's label with the active theme.
    applyTheme(root.getAttribute('data-theme') || 'dark');

    // Mark the current menu link. The live site serves /publications and
    // /projects/, the local preview /publications.html and
    // /projects/index.html: compare them without the ending. Pages below
    // /projects/ belong to Projects.
    const plain = p => p.replace(/\.html$/i, '').replace(/\/index$/i, '').replace(/\/+$/, '') || '/';
    const here = plain(location.pathname);
    document.querySelectorAll('.menu a').forEach(a => {
      a.removeAttribute('aria-current');
      const there = plain(new URL(a.href).pathname);
      if (there === here) a.setAttribute('aria-current', 'page');
      else if (there !== '/' && here.startsWith(there + '/')) a.setAttribute('aria-current', 'true');
    });

    // Email: the address is written as [at] / [dot] on the page and only put
    // together when the button is pressed.
    document.querySelectorAll('[data-mail]').forEach(btn => {
      btn.addEventListener('click', () => {
        const [name, host, end] = btn.dataset.mail.split('|');
        location.href = 'mailto:' + name + '@' + host + '.' + end;
      });
    });

    // model-viewer a11y (covers any future inline embeds inside content)
    document.querySelectorAll('main model-viewer').forEach(mv => {
      if (!mv.hasAttribute('alt')) mv.setAttribute('alt', "Animated 3D avatar of Amir Goli");
      if (!mv.hasAttribute('aria-label')) mv.setAttribute('aria-label', "3D avatar of Amir Goli");
    });

    // Publication filtering (only on publications.html)
    const pubList = document.getElementById('pubList');
    if (pubList){
      const items = Array.from(pubList.querySelectorAll('.pub-item'));
      const empty = document.getElementById('pubEmpty');
      const state = { type: 'all', year: 'all' };
      const counts = { all: items.length, journal:0, conference:0, chapter:0, poster:0 };
      items.forEach(it => { const t = it.dataset.type; if (counts[t] !== undefined) counts[t]++; });
      Object.entries(counts).forEach(([k, v]) => {
        const el = document.querySelector(`[data-count-${k}]`);
        if (el) el.textContent = v;
      });
      function apply(){
        let visible = 0;
        items.forEach(it => {
          const ok = (state.type === 'all' || it.dataset.type === state.type)
                  && (state.year === 'all' || it.dataset.year === state.year);
          it.hidden = !ok;
          if (ok) visible++;
        });
        // A year without a visible entry hides its heading too.
        pubList.querySelectorAll('.pub-year').forEach(group => {
          group.hidden = !group.querySelector('.pub-item:not([hidden])');
        });
        if (empty) empty.hidden = visible !== 0;
      }
      document.querySelectorAll('.chip[data-filter]').forEach(chip => {
        chip.addEventListener('click', () => {
          const f = chip.dataset.filter, v = chip.dataset.value;
          state[f] = v;
          document.querySelectorAll(`.chip[data-filter="${f}"]`).forEach(c => {
            const active = c.dataset.value === v;
            c.classList.toggle('is-active', active);
            c.setAttribute('aria-pressed', String(active));
          });
          apply();
        });
      });
    }

    initWalkStrips();
  }

  // Prepared-walkthrough strips (projects/had.html): one frame per snap point,
  // previous/next buttons, a live counter, arrow keys, no autoplay. The strip
  // works as plain scroll-snap without this; it runs again after Swup swaps.
  function initWalkStrips(){
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.querySelectorAll('.had-walk[data-walk]:not(.is-ready)').forEach(strip => {
      const track = strip.querySelector('[data-walk-track]');
      const slides = track ? Array.from(track.children) : [];
      if (!track || !slides.length) return;
      strip.classList.add('is-ready');
      const counter = strip.querySelector('[data-walk-counter]');
      const act = strip.querySelector('[data-walk-act]');
      const clamp = i => Math.max(0, Math.min(slides.length - 1, i));
      const slideWidth = () => slides[0].getBoundingClientRect().width || track.clientWidth || 1;
      const index = () => clamp(Math.round(track.scrollLeft / slideWidth()));
      let cur = index();
      function warm(i){
        [i, i + 1].forEach(j => {
          const img = slides[j] && slides[j].querySelector('img');
          if (img && img.loading === 'lazy') img.loading = 'eager';
        });
      }
      function render(i){
        if (counter) counter.textContent = (i + 1) + ' / ' + slides.length;
        if (act) act.textContent = slides[i].dataset.act || '';
      }
      function sync(){
        cur = index();
        render(cur);
        warm(cur);
      }
      function go(i, instant){
        cur = clamp(i);
        render(cur);
        warm(cur);
        track.scrollTo({ left: Math.round(cur * slideWidth()), behavior: (instant || reduce) ? 'instant' : 'smooth' });
      }
      const prev = strip.querySelector('[data-walk-prev]');
      const next = strip.querySelector('[data-walk-next]');
      if (prev) prev.addEventListener('click', () => go(cur - 1));
      if (next) next.addEventListener('click', () => go(cur + 1));
      track.addEventListener('keydown', e => {
        if (e.key === 'ArrowRight'){ e.preventDefault(); go(cur + 1); }
        if (e.key === 'ArrowLeft'){ e.preventDefault(); go(cur - 1); }
        if (e.key === 'Home'){ e.preventDefault(); go(0); }
        if (e.key === 'End'){ e.preventDefault(); go(slides.length - 1); }
      });
      // A swipe or scrollbar drag settles on a snap point: read it back once it stops.
      let timer = 0;
      track.addEventListener('scroll', () => {
        clearTimeout(timer);
        timer = setTimeout(sync, 140);
      }, { passive: true });
      track.addEventListener('scrollend', sync);
      window.addEventListener('resize', () => { if (strip.isConnected) go(cur, true); });
      render(cur);
      warm(cur);
    });
  }

  // First-load bootstrap
  bootstrap();

  // ============================================================
  // SWUP — soft navigation that keeps the bay alive.
  // Loaded as a UMD <script> tag in each page; if the CDN fails, links
  // fall back to normal full-page navigation automatically.
  // ============================================================
  if (typeof Swup !== 'undefined'){
    let swup;
    try {
      swup = new Swup({
        containers: ['main.shell'],
        animationSelector: 'main.shell',
      });
    } catch (e) {
      console.warn('[swup] init failed — falling back to hard navigation:', e);
      return;
    }

    // If anything goes wrong mid-navigation (e.g. the fetched page returns
    // 404, the destination has no matching `main.shell`, network errors
    // out, etc.), fall back to a normal full-page navigation instead of
    // leaving the user stuck on a half-faded screen. We hook into both
    // `fetch:error` (HTTP-status failures, runs before the abort) and
    // `visit:abort` (any other reason a visit halts).
    function fallback(visit){
      const url = visit?.to?.url;
      if (url && url !== window.location.href){
        window.location.href = url;
      }
    }
    swup.hooks.on('fetch:error', (visit) => {
      console.warn('[swup] fetch error, hard-navigating to', visit?.to?.url);
      fallback(visit);
    });
    swup.hooks.on('visit:abort', (visit) => {
      console.warn('[swup] visit aborted, hard-navigating to', visit?.to?.url);
      fallback(visit);
    });

    swup.hooks.on('content:replace', () => {
      try { bootstrap(); }
      catch (e) { console.error('[swup] bootstrap failed:', e); }
      // Close the mobile sheet if the user navigated from inside it.
      closeBay();
      // Reset scroll (Swup's default preserves the previous scroll
      // position, which feels wrong here).
      window.scrollTo(0, 0);
    });
  }
})();
