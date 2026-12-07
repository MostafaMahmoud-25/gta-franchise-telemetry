/* =====================================================================
   GTA Franchise Analytics - navigation, artwork intro and native report boot.
   The original Power BI link is retained as a reference-only Open report link.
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

  introMs: 5200,
  failAfterMs: 25000,
  settleAfterLoadMs: 0,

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
let soundContext = null;
function getSoundContext() {
  if (!soundContext) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) throw new Error("Web Audio is unavailable in this browser.");
    soundContext = new AudioContextClass();
  }
  return soundContext;
}
const params = new URLSearchParams(location.search);
let introDone = false, introElapsed = false, gateTimer = null, starOpening = false;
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
  if (introDone || starOpening) return;
  if (!force && !sections.every(s => s.frame.classList.contains("ready"))) return;
  starOpening = true;
  stopArtwork();
  clearTimeout(gateTimer);
  const app = $("#app"), intro = $("#intro"), star = $("#travelStar"), anchor = $(".i-stars-slot");
  const wanted = $("#wantedStars");
  let revealFallback;
  const finish = () => {
    if (introDone) return;
    clearTimeout(revealFallback);
    wanted.hidden = true;
    wanted.className = "wanted-stars is-lit";
    anchor.appendChild(wanted);
    wanted.removeAttribute("style");
    intro.style.transition = "none";
    intro.classList.add("hide");
    app.classList.add("show");
    app.classList.remove("star-revealing");
    app.style.clipPath = "";
    app.inert = false;
    intro.inert = false;
    star.setAttribute("hidden", "");
    intro.classList.remove("star-flight");
    anchor.style.opacity = "";
    document.body.classList.remove("booting");
    starOpening = false;
    introDone = true;
    startReport();
  };
  if (reduceMotion || !CSS.supports("clip-path", "polygon(0px 0px, 1px 0px, 0px 1px)")) { finish(); return; }
  // Reveal the dashboard even if the animation is interrupted.
  revealFallback = setTimeout(finish, 6000);
  const points = Array.from({length:10}, (_,i) => {
    const angle = -Math.PI / 2 + i * Math.PI / 5;
    const radius = i % 2 ? .43 : 1;
    return [Math.cos(angle)*radius, Math.sin(angle)*radius];
  });
  const shape = $("#travelStarShape");
  shape.setAttribute("points",points.map(([x,y])=>`${x*30},${y*30}`).join(" "));
  const origin = wanted.getBoundingClientRect();
  const starRadius = wanted.querySelector("svg").getBoundingClientRect().width * 30 / 64;
  wanted.hidden = false;
  wanted.className = "wanted-stars is-lit is-traveling";
  document.body.appendChild(wanted);
  const startX = origin.left + origin.width / 2;
  const startY = origin.top + origin.height / 2;
  wanted.style.left = `${startX}px`;
  wanted.style.top = `${startY}px`;
  intro.classList.add("star-flight");
  star.classList.remove("is-opening");
  anchor.style.opacity = "0";
  app.inert = true;
  intro.inert = true;
  const place = (x,y,scale=1) => {
    star.style.left = `${x}px`;
    star.style.top = `${y}px`;
    star.style.transform = `translate(-50%,-50%) scale(${scale})`;
  };
  const begin = performance.now();
  const animationTempo = .85;
  function choreograph(now) {
    const elapsed = now-begin;
    // Preserve the timing of the centered star sequence.
    const sequenceElapsed = 900 + Math.max(0, elapsed-900)*animationTempo;
    const cx = innerWidth/2, cy = innerHeight/2;
    if (elapsed < 900) {
      const t = Math.min(1, elapsed / 900);
      const p = t*t*(3-2*t);
      wanted.style.left = `${startX+(cx-startX)*p}px`;
      wanted.style.top = `${startY+(cy-startY)*p}px`;
    } else if (sequenceElapsed < 2450) {
      wanted.style.left = `${cx}px`;
      wanted.style.top = `${cy}px`;
    } else if (sequenceElapsed < 2900) {
      wanted.classList.remove("is-lit");
    } else if (sequenceElapsed < 3150) {
      wanted.classList.add("is-merging");
    } else if (sequenceElapsed < 3275) {
      wanted.hidden = true;
      star.removeAttribute("hidden");
      place(cx,cy,starRadius/30);
    } else {
      // The merged star becomes a luminous window into the report.
      const p = Math.min(1,(sequenceElapsed-3275)/300);
      const radius = starRadius+(Math.hypot(innerWidth,innerHeight)/.8-starRadius)*p**3;
      const rect = app.getBoundingClientRect();
      app.style.clipPath = `polygon(${points.map(([x,y])=>`${cx-rect.left+x*radius}px ${cy-rect.top+y*radius}px`).join(",")})`;
      app.classList.add("star-revealing", "show");
      star.classList.add("is-opening");
      place(cx,cy,radius/30);
      if(p===1){finish();return;}
    }
    requestAnimationFrame(choreograph);
  }
  requestAnimationFrame(choreograph);
}
function runIntro() {
  if (starOpening) return;
  introDone = false;
  introElapsed = false;
  $("#wantedStars").hidden = false;
  $("#intro").style.transition = "";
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
   3. NATIVE SCROLLING REPORTS
   Prepare all local D3 pages before leaving the artwork intro.
   ===================================================================== */
async function playTabSound() {
  if (document.hidden) return;
  try {
    const menuAudioContext = getSoundContext();
    if (menuAudioContext.state === "suspended") await menuAudioContext.resume();
    if (document.hidden) return;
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
      <a class="section-next" href="#${CONFIG.pages[i + 1]?.key || CONFIG.pages[0].key}">${i < CONFIG.pages.length - 1 ? "Next section &darr;" : "Back to overview &uarr;"}</a>
    </header>
    <div class="report-host" aria-busy="true"></div>`;
  stage.appendChild(section);
  const tab = document.createElement("a");
  tab.className = "tab";
  tab.href = `#${page.key}`;
  tab.textContent = page.label;
  tab.addEventListener("click", playTabSound);
  tabsEl.appendChild(tab);
  const frame = section.querySelector(".report-host");
  const state = { section, frame, tab, loaded: false };
  state.load = (force = false) => {
    if (state.loaded && !force) return;
    state.loaded = true;
    frame.classList.remove("ready");
    frame.setAttribute("aria-busy", "true");
    // Schedule each page separately so boot progress can paint between pages.
    setTimeout(() => {
      try {
        if (!window.Dashboard) throw new Error("The chart library could not be loaded. Refresh to retry.");
        Dashboard.renderPage(i, frame);
        frame.classList.add("ready");
      } catch (error) {
        state.loaded = false;
        frame.textContent = "Unable to prepare this report. Use Retry pending reports on the loading screen.";
        console.error(error);
      } finally {
        frame.setAttribute("aria-busy", "false");
        if (!introDone) updateBoot();
      }
    }, i * 30);
  };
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
  window.Dashboard?.activateAnimations();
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
/* ---------- start ---------- */
runIntro();
