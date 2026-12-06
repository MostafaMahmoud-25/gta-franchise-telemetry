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
  minCoverMs: 1200,     // minimum time the loading bar covers the report
  settleAfterLoadMs: 500, // extra wait AFTER Power BI reports "loaded", so its logo splash is hidden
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
  //   1) a zoom row (zoom slider, % and fit-to-page), kept visible, height zoomBarPx
  //   2) a footer bar (page arrows, share, social icons), cropped off, height footerPx
  // cropFooter: true = hide the footer bar (recommended, the site's tabs replace its page arrows)
  cropFooter: true,
  footerPx: 37,       // height of the footer bar. A thin light line at the very bottom? raise it by 1-2
  zoomBarPx: 22,      // height of the zoom row that stays visible. Zoom row looks cut off? lower footerPx by 1-2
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
let introDone = false;
function endIntro() {
  if (introDone) return;
  introDone = true;
  $("#intro").classList.add("hide");
  $("#app").classList.add("show");
  startReport();
}
function runIntro() {
  introDone = false;
  const intro = $("#intro"), bar = $("#introBar");
  intro.classList.remove("hide");
  $("#app").classList.remove("show");
  const dur = reduceMotion ? 600 : CONFIG.introMs;
  const t0 = performance.now();
  (function tick(now) {
    if (introDone) return;
    const p = Math.min(1, (now - t0) / dur);
    bar.style.width = (p * 100) + "%";
    if (p < 1) requestAnimationFrame(tick); else endIntro();
  })(t0);
}
["click", "keydown"].forEach(ev => $("#intro").addEventListener(ev, endIntro));
addEventListener("keydown", e => { if (!introDone) endIntro(); });

/* =====================================================================
   3. REPORT + PAGE SWITCHING (with bar-fill transition)
   ===================================================================== */
const iframe = $("#report"), frameEl = $("#frame"), tabsEl = $("#tabs");
if (CONFIG.revealEffect) {
  frameEl.classList.add("fx");
  const sweep = document.createElement("div");
  sweep.className = "sweep";
  frameEl.appendChild(sweep);
}
const coverBar = $("#coverBar"), progTop = $("#progTop"), coverLabel = $("#coverLabel");
let current = -1, token = 0, started = false;

// build tabs
CONFIG.pages.forEach((p, i) => {
  const b = document.createElement("button");
  b.className = "tab"; b.type = "button"; b.dataset.i = i;
  b.innerHTML = `<span>${p.label}</span><span class="fill"></span>`;
  b.addEventListener("click", () => goTo(i));
  tabsEl.appendChild(b);
});
const tabs = [...tabsEl.children];

function pageUrl(i) {
  return CONFIG.reportUrl + (CONFIG.reportUrl.includes("?") ? "&" : "?") + "pageName=" + CONFIG.pages[i].id;
}
function setProgress(p, i) {
  const v = Math.max(0, Math.min(100, p)) + "%";
  coverBar.style.width = v; progTop.style.width = v;
  const fill = tabs[i].querySelector(".fill");
  if (fill) fill.style.width = v;
}
function markActive(i) {
  tabs.forEach((t, k) => {
    t.classList.toggle("active", k === i);
    if (k !== i) t.querySelector(".fill").style.width = "0%";
  });
  tabs[i].scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
}

function goTo(i, opts = {}) {
  if (i < 0 || i >= CONFIG.pages.length) return;
  if (i === current && !opts.force) return;
  current = i;
  const my = ++token;
  markActive(i);
  coverLabel.textContent = "LOADING  \u2014  " + CONFIG.pages[i].label.toUpperCase();
  frameEl.classList.remove("ready");
  progTop.style.opacity = 1;
  setProgress(0, i);
  history.replaceState(null, "", "#" + CONFIG.pages[i].key);

  let loaded = false, loadedAt = 0, cur = 0;
  const t0 = performance.now();
  const done = () => { loaded = true; loadedAt = performance.now(); };
  iframe.addEventListener("load", done, { once: true });
  iframe.src = pageUrl(i);

  (function tick(now) {
    if (my !== token) return;                       // a newer page switch took over
    const t = now - t0;
    const ready = loaded && t >= CONFIG.minCoverMs && (now - loadedAt) >= CONFIG.settleAfterLoadMs;
    const timedOut = t > CONFIG.failAfterMs;
    const target = (ready || timedOut) ? 100 : Math.min(90, 90 * (1 - Math.exp(-t / 1100)));
    cur += (target - cur) * (target === 100 ? .14 : .06) + (target === 100 ? .4 : 0);
    if (cur > target) cur = target;
    setProgress(cur, i);
    if (cur >= 99.5 && target === 100) {
      setProgress(100, i);
      frameEl.classList.add("ready");
      setTimeout(() => { if (my === token) progTop.style.opacity = 0; }, 500);
      return;
    }
    requestAnimationFrame(tick);
  })(t0);
}

function startReport() {
  if (started) return;
  started = true;
  const hash = location.hash.replace("#", "");
  const i = Math.max(0, CONFIG.pages.findIndex(p => p.key === hash));
  goTo(i, { force: true });
}

/* ---------- controls ---------- */
addEventListener("keydown", e => {
  if (!introDone) return;
  if (e.key === "ArrowRight") goTo(Math.min(CONFIG.pages.length - 1, current + 1));
  if (e.key === "ArrowLeft")  goTo(Math.max(0, current - 1));
});
addEventListener("hashchange", () => {
  const i = CONFIG.pages.findIndex(p => p.key === location.hash.replace("#", ""));
  if (introDone && i >= 0) goTo(i);
});
$("#btnFull").addEventListener("click", () => {
  const el = $("#theater");
  if (document.fullscreenElement) document.exitFullscreen();
  else if (el.requestFullscreen) el.requestFullscreen();
  else window.open(CONFIG.reportUrl, "_blank", "noopener");
});
$("#btnOpen").href = CONFIG.reportUrl;
$("#btnReplay").addEventListener("click", runIntro);

document.documentElement.style.setProperty("--edge", (CONFIG.edgeCoverPx || 0) + "px");
// auto-fit: scale the iframe so the report page fills the frame (hides Power BI's side margins + footer sliver)
function fitReport() {
  if (!CONFIG.autoFit) return;
  const W = iframe.offsetWidth;
  if (!W) return;
  const s = W / (W - 2 * CONFIG.pageMarginPx);
  iframe.style.transformOrigin = "50% 0";
  iframe.style.transform = "scale(" + s.toFixed(5) + ")";
}
if (window.ResizeObserver) new ResizeObserver(fitReport).observe(frameEl);
addEventListener("resize", fitReport);
fitReport();

// crop Power BI's footer bar
document.documentElement.style.setProperty("--cropx", CONFIG.cropFooter ? (CONFIG.footerPx + CONFIG.fitExtraPx) + "px" : (CONFIG.fitExtraPx) + "px");
document.documentElement.style.setProperty("--foot", ((CONFIG.cropFooter ? 0 : CONFIG.footerPx) + CONFIG.zoomBarPx) + "px");

/* ---------- start ---------- */
if (params.has("nointro")) { introDone = true; $("#intro").classList.add("hide"); $("#app").classList.add("show"); startReport(); }
else runIntro();
