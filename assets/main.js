/* =====================================================================
   GTA Franchise Analytics - site script
   EDIT THE CONFIG BELOW if your report link or pages change.
   ===================================================================== */
const CONFIG = {
  // Your Publish-to-web link (the src of the iframe code Power BI gave you)
  reportUrl: "https://app.powerbi.com/view?r=eyJrIjoiYmQzYzA4NjktZDNiYy00ZTdlLTk5MTUtMDJjZDJiZmJmOTBhIiwidCI6ImVhZjYyNGM4LWEwYzQtNDE5NS04N2QyLTQ0M2U1ZDc1MTZjZCIsImMiOjh9",

  // Page IDs read from your .pbix (in report order)
  pages: [
    { key: "overview", label: "Overview",            id: "8fb2eef743f3ece900ce" },
    { key: "titles",   label: "Titles",              id: "56331b8f4aebc943a5fb" },
    { key: "regions",  label: "Regions & Platforms", id: "a494188fc51984e44fba" },
    { key: "gtav",     label: "GTA V",               id: "574087f55adc835b9f45" },
    { key: "gta6",     label: "GTA VI Launch",       id: "9c498704da594c29f3d2" },
    { key: "about",    label: "About & Methodology", id: "d3c7459ae203f5ce9410" }
  ],

  introMs: 5200,        // how long the boot intro plays before auto-continuing
  minCoverMs: 3500,     // minimum time the loading bar covers the report
  settleAfterLoadMs: 2200, // extra wait AFTER Power BI reports "loaded", so its logo splash is hidden
  failAfterMs: 25000,   // stop waiting for the report after this long

  // When a page finishes loading, the report "fills up" from bottom to top with a glowing sweep line.
  revealEffect: true,


  // Power BI leaves a small fixed margin around the page when it fits it into the embed, which shows as
  // light borders. autoFit scales the report up slightly so the page fills the frame exactly.
  // If light borders remain, raise pageMarginPx (12, 13). If the report's edges look clipped, lower it (9, 10).
  autoFit: false,
  pageMarginPx: 11,

  // Dark strips (in px) laid over the left and right edges of the report to hide thin light
  // lines. Raise it (6, 8) if lines remain, set 0 to turn off. Power BI wallpaper colour is the proper fix.
  edgeCoverPx: 0,

  // Power BI's "Publish to web" has TWO strips at the bottom:
  //   1) a zoom row (zoom slider, % and fit-to-page), cropped when hideZoomBar is true
  //   2) a footer bar (page arrows, share, social icons), cropped off, height footerPx
  // cropFooter: true = hide the footer bar (recommended, the site's tabs replace its page arrows)
  cropFooter: true,
  footerPx: 37,       // height of the footer bar. A thin light line at the very bottom? raise it by 1-2
  hideZoomBar: true,  // hide the white zoom controls for a continuous dark canvas
  zoomBarPx: 24,      // zoom row height, including its thin border
  fitExtraPx: 0,
};

const $ = s => document.querySelector(s);
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* =====================================================================
   1. LIVE BACKGROUND  (soft drifting glow + fireflies, reacts to mouse)
   ===================================================================== */
(function background() {
  const c = $("#bg");
  const ctx = c.getContext && c.getContext("2d");
  if (!ctx) return;

  let w = 0, h = 0, dpr = 1, particles = [];
  const mouse = { x: -9999, y: -9999, nx: 0, ny: 0 };
  const orbs = [
    { x: .18, y: .28, r: .55, c: "255,79,163",  sx: .00011, sy: .00008, ph: 0 },
    { x: .82, y: .22, r: .50, c: "45,226,230",  sx: .00008, sy: .00012, ph: 2 },
    { x: .55, y: .85, r: .60, c: "155,123,255", sx: .00010, sy: .00009, ph: 4 },
    { x: .90, y: .80, r: .40, c: "255,179,71",  sx: .00012, sy: .00010, ph: 1 }
  ];

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    w = innerWidth; h = innerHeight;
    c.width = w * dpr; c.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round(Math.min(90, Math.max(30, (w * h) / 22000)));
    particles = Array.from({ length: n }, () => ({
      x: Math.random() * w, y: Math.random() * h,
      r: Math.random() * 1.8 + .4,
      vx: (Math.random() - .5) * .12, vy: -(Math.random() * .25 + .05),
      a: Math.random() * .6 + .2, tw: Math.random() * Math.PI * 2,
      col: ["255,255,255", "255,170,210", "150,240,245"][Math.floor(Math.random() * 3)]
    }));
  }

  function frame(t) {
    // base
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#07040e"); g.addColorStop(.6, "#0a0613"); g.addColorStop(1, "#0f0717");
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);

    // glow orbs (parallax with the mouse)
    ctx.globalCompositeOperation = "lighter";
    for (const o of orbs) {
      const px = (o.x + Math.sin(t * o.sx + o.ph) * .08 + mouse.nx * .02) * w;
      const py = (o.y + Math.cos(t * o.sy + o.ph) * .08 + mouse.ny * .02) * h;
      const r = o.r * Math.max(w, h) * .6;
      const rg = ctx.createRadialGradient(px, py, 0, px, py, r);
      rg.addColorStop(0, `rgba(${o.c},.10)`);
      rg.addColorStop(.5, `rgba(${o.c},.035)`);
      rg.addColorStop(1, `rgba(${o.c},0)`);
      ctx.fillStyle = rg; ctx.fillRect(0, 0, w, h);
    }

    // particles
    for (const p of particles) {
      if (!reduceMotion) {
        const dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy;
        if (d2 < 14000) { const f = (14000 - d2) / 14000 * .9; p.x += dx / Math.sqrt(d2 + 1) * f; p.y += dy / Math.sqrt(d2 + 1) * f; }
        p.x += p.vx; p.y += p.vy; p.tw += .02;
        if (p.y < -10) { p.y = h + 10; p.x = Math.random() * w; }
        if (p.x < -10) p.x = w + 10; if (p.x > w + 10) p.x = -10;
      }
      const a = p.a * .75 * (.6 + .4 * Math.sin(p.tw));
      ctx.fillStyle = `rgba(${p.col},${a})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    }
    if (!reduceMotion) requestAnimationFrame(frame);
  }

  addEventListener("resize", () => { resize(); if (reduceMotion) frame(0); });
  addEventListener("pointermove", e => {
    mouse.x = e.clientX; mouse.y = e.clientY;
    mouse.nx = e.clientX / innerWidth - .5; mouse.ny = e.clientY / innerHeight - .5;
  });
  document.documentElement.addEventListener("pointerleave", () => { mouse.x = mouse.y = -9999; });
  resize();
  requestAnimationFrame(frame);
})();

/* =====================================================================
   2. BOOT INTRO
   ===================================================================== */
const params = new URLSearchParams(location.search);
let introDone = false, introElapsed = false, gateTimer = null;
let artworkTimer = null, artworkGeneration = 0;
const artworkSlides = [...document.querySelectorAll(".intro-slide")];
function stopArtwork() {
  clearInterval(artworkTimer);
  artworkTimer = null;
  artworkGeneration++;
}
function startArtwork() {
  stopArtwork();
  let active = 0;
  const generation = artworkGeneration;
  artworkSlides.forEach((slide, i) => slide.classList.toggle("is-active", i === 0));
  if (reduceMotion) return;
  artworkTimer = setInterval(async () => {
    if (document.hidden) return;
    const next = (active + 1) % artworkSlides.length;
    try { await artworkSlides[next].decode(); } catch { return; }
    if (generation !== artworkGeneration || introDone) return;
    artworkSlides[active].classList.remove("is-active");
    artworkSlides[next].classList.add("is-active");
    active = next;
  }, 4500);
}
const introStatus = $(".i-load > span");
introStatus.setAttribute("role", "status");
function updateBoot() {
  const ready = sections.filter(s => s.frame.classList.contains("ready")).length;
  $("#introBar").style.width = `${ready / sections.length * 100}%`;
  introStatus.textContent = `PREPARING REPORTS — ${ready} / ${sections.length}`;
  if (ready === sections.length && introElapsed) endIntro();
}
function endIntro(force = false) {
  if (introDone) return;
  if (!force && !sections.every(s => s.frame.classList.contains("ready"))) return;
  introDone = true;
  stopArtwork();
  clearTimeout(gateTimer);
  $("#intro").classList.add("hide");
  $("#app").classList.add("show");
  document.body.classList.remove("booting");
  startReport();
}
function runIntro() {
  introDone = false;
  introElapsed = false;
  startArtwork();
  document.body.classList.add("booting");
  $("#intro").classList.remove("hide");
  $("#app").classList.remove("show");
  $("#skip").hidden = true;
  $("#bootRetry").hidden = true;
  sections.forEach(s => s.load());
  updateBoot();
  setTimeout(() => { introElapsed = true; updateBoot(); }, params.has("nointro") || reduceMotion ? 0 : CONFIG.introMs);
  clearTimeout(gateTimer);
  gateTimer = setTimeout(() => {
    if (introDone) return;
    introStatus.textContent = "Some reports are taking longer than expected";
    $("#skip").hidden = false;
    $("#bootRetry").hidden = false;
  }, CONFIG.failAfterMs + CONFIG.settleAfterLoadMs);
}
$("#skip").textContent = "Continue with available reports";
$("#skip").addEventListener("click", () => endIntro(true));
$("#bootRetry").addEventListener("click", () => {
  sections.filter(s => !s.frame.classList.contains("ready")).forEach(s => s.load(true));
  runIntro();
});

/* =====================================================================
   3. SCROLLING REPORTS
   Keep each report mounted so returning to a section preserves its filters.
   ===================================================================== */
// Set this to a local audio file to use the original menu sample instead.
const TAB_SOUND_URL = null;
let menuAudioContext = null;
const menuSample = TAB_SOUND_URL ? new Audio(TAB_SOUND_URL) : null;
if (menuSample) menuSample.volume = .3;
async function playTabSound() {
  try {
    if (menuSample) {
      menuSample.currentTime = 0;
      await menuSample.play();
      return;
    }
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    menuAudioContext ||= new AudioContextClass();
    if (menuAudioContext.state === "suspended") await menuAudioContext.resume();
    const now = menuAudioContext.currentTime;
    const oscillator = menuAudioContext.createOscillator();
    const gain = menuAudioContext.createGain();
    const filter = menuAudioContext.createBiquadFilter();
    // A short, descending electronic menu click inspired by the game's UI.
    oscillator.type = "triangle";
    oscillator.frequency.setValueAtTime(880, now);
    oscillator.frequency.exponentialRampToValueAtTime(440, now + .085);
    filter.type = "lowpass";
    filter.frequency.value = 2400;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(.14, now + .004);
    gain.gain.exponentialRampToValueAtTime(.001, now + .11);
    oscillator.connect(filter);
    filter.connect(gain);
    gain.connect(menuAudioContext.destination);
    oscillator.onended = () => { oscillator.disconnect(); filter.disconnect(); gain.disconnect(); };
    oscillator.start(now);
    oscillator.stop(now + .12);
  } catch {
    // Audio restrictions must never interrupt navigation.
  }
}
const stage = $("#stage"), tabsEl = $("#tabs");
let current = 0, started = false;
const sections = CONFIG.pages.map((page, i) => {
  const section = document.createElement("section");
  section.className = "report-section";
  section.id = page.key;
  section.setAttribute("aria-labelledby", `${page.key}-heading`);
  section.innerHTML = `
    <header class="section-heading">
      <span class="section-number">${String(i + 1).padStart(2, "0")} / 06</span>
      <h1 id="${page.key}-heading">${page.label}</h1>
      <a class="section-next" href="#${CONFIG.pages[i + 1]?.key || CONFIG.pages[0].key}">${i < CONFIG.pages.length - 1 ? "Next section ↓" : "Back to overview ↑"}</a>
    </header>
    <div class="frame" aria-busy="true">
      <iframe title="${page.label} — GTA Franchise Analytics (Power BI)" allowfullscreen></iframe>
      <div class="cover">
        <div class="data-skeleton" aria-hidden="true">
          <div class="skeleton-metrics"><i></i><i></i><i></i></div>
          <div class="skeleton-chart"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
          <div class="skeleton-scan"></div>
        </div>
        <div class="cover-label" role="status">Preparing ${page.label}</div>
        <div class="cover-hint">Your interactive report will appear here.</div>
        <button class="retry" type="button" hidden>Retry report</button>
      </div>
    </div>`;
  stage.appendChild(section);
  const tab = document.createElement("a");
  tab.className = "tab";
  tab.href = `#${page.key}`;
  tab.textContent = page.label;
  tab.addEventListener("click", playTabSound);
  tabsEl.appendChild(tab);
  const frame = section.querySelector(".frame");
  const iframe = section.querySelector("iframe");
  const label = section.querySelector(".cover-label");
  const retry = section.querySelector(".retry");
  const state = { section, frame, iframe, tab, loaded: false, timer: null, revealTimer: null, generation: 0 };
  state.load = (force = false) => {
    if (state.loaded && !force) return;
    state.loaded = true;
    clearTimeout(state.timer);
    clearTimeout(state.revealTimer);
    const generation = ++state.generation;
    const began = performance.now();
    frame.classList.remove("ready", "load-delayed");
    frame.setAttribute("aria-busy", "true");
    retry.hidden = true;
    label.textContent = `Loading ${page.label}`;
    iframe.onload = () => {
      if (generation !== state.generation) return;
      clearTimeout(state.timer);
      // Publish-to-web exposes no chart-rendered event. Keep the custom
      // animation over the embed while its client initializes after load.
      state.revealTimer = setTimeout(() => {
        if (generation !== state.generation) return;
        frame.classList.add("ready");
        frame.classList.remove("load-delayed");
        frame.setAttribute("aria-busy", "false");
        if (!introDone) updateBoot();
      }, Math.max(CONFIG.minCoverMs - (performance.now() - began), CONFIG.settleAfterLoadMs));
    };
    iframe.src = CONFIG.reportUrl + "&pageName=" + encodeURIComponent(page.id);
    state.timer = setTimeout(() => {
      frame.classList.add("load-delayed");
      frame.setAttribute("aria-busy", "false");
      label.textContent = "Taking longer than expected";
      retry.hidden = false;
    }, CONFIG.failAfterMs);
  };
  retry.addEventListener("click", () => state.load(true));
  return state;
});

function markActive(i) {
  current = i;
  sections.forEach((state, k) => {
    state.tab.classList.toggle("active", k === i);
    if (k === i) state.tab.setAttribute("aria-current", "location");
    else state.tab.removeAttribute("aria-current");
  });
  const tab = sections[i].tab;
  tabsEl.scrollTo({ left: tab.offsetLeft - tabsEl.offsetLeft - (tabsEl.clientWidth - tab.clientWidth) / 2, behavior: reduceMotion ? "instant" : "smooth" });
  $("#btnOpen").href = CONFIG.reportUrl + "&pageName=" + CONFIG.pages[i].id;
}
function goTo(i) {
  if (!sections[i]) return;
  sections[i].load();
  sections[i].section.scrollIntoView({ behavior: reduceMotion ? "instant" : "smooth", block: "start" });
}
function startReport() {
  if (started) return;
  started = true;
  const index = Math.max(0, CONFIG.pages.findIndex(p => p.key === location.hash.slice(1)));
  markActive(index);
  sections[index].load();
  if (index > 0) requestAnimationFrame(() => goTo(index));
  if ("IntersectionObserver" in window) {
    const reveal = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("in-view");
          reveal.unobserve(entry.target);
        }
      });
    }, { threshold: .08 });
    sections.forEach(s => { s.section.classList.add("scroll-reveal"); reveal.observe(s.section); });
  }
  let scheduled = false;
  const update = () => {
    scheduled = false;
    const line = $(".top").getBoundingClientRect().bottom + innerHeight * .25;
    let active = 0;
    sections.forEach((s, i) => { if (s.section.getBoundingClientRect().top <= line) active = i; });
    if (active !== current) markActive(active);
  };
  const queue = () => { if (!scheduled) { scheduled = true; requestAnimationFrame(update); } };
  addEventListener("scroll", queue, { passive: true });
  $("#theater").addEventListener("scroll", queue, { passive: true });
  addEventListener("resize", queue);
}
addEventListener("hashchange", () => {
  const i = CONFIG.pages.findIndex(p => p.key === location.hash.slice(1));
  if (introDone && i >= 0) goTo(i);
});
addEventListener("keydown", e => {
  if (!introDone || e.altKey || e.ctrlKey || e.metaKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.target.isContentEditable) return;
  if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
    e.preventDefault();
    const i = Math.max(0, Math.min(sections.length - 1, current + (e.key === "ArrowRight" ? 1 : -1)));
    location.hash = CONFIG.pages[i].key;
  }
});
$("#btnFull").addEventListener("click", () => {
  const el = $("#theater");
  if (document.fullscreenElement) document.exitFullscreen();
  else if (el.requestFullscreen) el.requestFullscreen();
  else window.open($("#btnOpen").href, "_blank", "noopener");
});
$("#btnReplay").addEventListener("click", runIntro);
document.documentElement.style.setProperty("--edge", (CONFIG.edgeCoverPx || 0) + "px");
document.documentElement.style.setProperty("--cropx", ((CONFIG.cropFooter ? CONFIG.footerPx : 0) + (CONFIG.hideZoomBar ? CONFIG.zoomBarPx : 0) + CONFIG.fitExtraPx) + "px");
document.documentElement.style.setProperty("--foot", ((CONFIG.cropFooter ? 0 : CONFIG.footerPx) + (CONFIG.hideZoomBar ? 0 : CONFIG.zoomBarPx)) + "px");

/* ---------- start ---------- */
runIntro();
