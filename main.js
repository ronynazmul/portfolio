"use strict";
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const ease = (t) => t * t * (3 - 2 * t);
  const lerp = (a, b, t) => a + (b - a) * t;
  const lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const heroEl = $("#top");
  const isVertical = () => innerWidth / innerHeight < 1.1 || innerWidth < 760;
  const unit = () => heroEl.offsetHeight || innerHeight;
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const lowPower = (navigator.deviceMemory && navigator.deviceMemory <= 2) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2);
  const quality = { dpr: lowPower ? 1 : 2, frames: 0, acc: 0, level: 0 };
  function adapt(dt) {
    // drop render resolution, then shadows, if the device cannot keep up
    quality.frames++; quality.acc += dt;
    if (quality.frames >= 45) {
      const avg = quality.acc / quality.frames; quality.frames = 0; quality.acc = 0;
      if (avg > 0.034 && quality.level < 4) {
        quality.level++;
        if (quality.level <= 3) quality.dpr = [2, 1.5, 1.25, 1][quality.level];
        else if (hero && hero.shadow.on) hero.shadow.on = false;
      }
    }
  }

  /* ------------------------------------------------ links ------------------------------------------------ */
  // Put your profile links here. A link left empty is hidden everywhere on the site.
  const SOCIALS = {
    github: "https://github.com/ronynazmul",
    linkedin: "https://www.linkedin.com/in/md-nazmul-islam-rony/"
  };
  $$("[data-social]").forEach((a) => {
    const url = SOCIALS[a.dataset.social];
    if (url) a.href = url; else a.hidden = true;
  });

  /* ------------------------------------------------ content ------------------------------------------------ */
  const PROJECTS = [
    {
      name: "Akhi", cat: "Personal AI assistant",
      desc: "A voice assistant built on an ESP32-S3 with an INMP441 I2S microphone. It uses the Gemini API for answers, ElevenLabs for speech, and integrates with the Lome OS desktop.",
      tools: ["ESP32-S3", "INMP441", "Gemini API", "ElevenLabs", "Lome OS"], link: "", art: "wave"
    },
    {
      name: "Lumi", cat: "Personal project",
      desc: "One of my personal projects. Full details will be added here soon.",
      tools: [], link: "", art: "lumi"
    },
    {
      name: "Bus Reservation System", cat: "DIU programming lab",
      desc: "A menu-driven console application in C for booking and managing bus seats.",
      tools: ["C", "Code::Blocks"], link: "", art: "seats"
    },
    {
      name: "Passport Photo Maker", cat: "Browser-based tool",
      desc: "A browser tool for preparing passport photos, built with plain HTML, CSS and JavaScript.",
      tools: ["HTML", "CSS", "JavaScript"], link: "", art: "photo"
    },
    {
      name: "flowgrix", cat: "Web deployment",
      desc: "A web project deployed and hosted on Vercel.",
      tools: ["Web", "Vercel", "Git/GitHub"], link: "", art: "flow"
    }
  ];
  const ART = {
    lumi: `<svg viewBox="0 0 400 240"><defs><radialGradient id="lg" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffffff" stop-opacity=".95"/><stop offset=".3" stop-color="#c9c2ff" stop-opacity=".8"/><stop offset="1" stop-color="#8b7cff" stop-opacity="0"/></radialGradient></defs>
      <circle cx="200" cy="120" r="118" fill="url(#lg)" opacity=".6"/>
      ${[40, 62, 84, 106].map((r, i) => `<circle cx="200" cy="120" r="${r}" fill="none" stroke="${i % 2 ? "#5eead4" : "#8b7cff"}" stroke-width="1.5" opacity="${0.7 - i * 0.14}"/>`).join("")}
      ${Array.from({ length: 16 }, (_, i) => { const a = i / 16 * Math.PI * 2; return `<line x1="${200 + Math.cos(a) * 32}" y1="${120 + Math.sin(a) * 32}" x2="${200 + Math.cos(a) * (46 + (i % 2) * 14)}" y2="${120 + Math.sin(a) * (46 + (i % 2) * 14)}" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity=".7"/>`; }).join("")}
      <circle cx="200" cy="120" r="20" fill="#ffffff"/></svg>`,
    wave: `<svg viewBox="0 0 400 240"><defs><linearGradient id="g1" x1="0" x2="1"><stop offset="0" stop-color="#8b7cff"/><stop offset="1" stop-color="#5eead4"/></linearGradient></defs>
      ${Array.from({ length: 41 }, (_, i) => { const h = 14 + Math.abs(Math.sin(i * 0.55) * Math.cos(i * 0.21)) * 120; return `<rect x="${24 + i * 9}" y="${120 - h / 2}" width="5" height="${h}" rx="2.5" fill="url(#g1)" opacity="${0.45 + (i % 5) * 0.11}"/>`; }).join("")}
      <rect x="150" y="190" width="100" height="30" rx="6" fill="none" stroke="#5b6478" stroke-width="1.5"/><text x="200" y="210" text-anchor="middle" fill="#9aa3b5" font-size="13" font-family="monospace">ESP32-S3</text></svg>`,
    seats: `<svg viewBox="0 0 400 240">${Array.from({ length: 4 }, (_, r) => Array.from({ length: 9 }, (_, c) => { if (c === 4) return ""; const taken = (r * 7 + c * 3) % 5 === 0; return `<rect x="${40 + c * 38}" y="${40 + r * 38}" width="28" height="28" rx="7" fill="${taken ? "#8b7cff" : "none"}" stroke="${taken ? "#8b7cff" : "#4a5266"}" stroke-width="2" opacity="${taken ? 0.95 : 1}"/>`; }).join("")).join("")}
      <rect x="40" y="205" width="320" height="6" rx="3" fill="#232a3a"/><rect x="40" y="205" width="190" height="6" rx="3" fill="#5eead4"/></svg>`,
    photo: `<svg viewBox="0 0 400 240"><rect x="130" y="24" width="140" height="180" rx="8" fill="#161b29" stroke="#4a5266" stroke-width="2"/>
      <circle cx="200" cy="96" r="30" fill="#8b7cff" opacity=".9"/><path d="M142 204c4-44 28-62 58-62s54 18 58 62z" fill="#8b7cff" opacity=".6"/>
      ${[[122, 16, 1, 1], [278, 16, -1, 1], [122, 212, 1, -1], [278, 212, -1, -1]].map(([x, y, a, b]) => `<path d="M${x} ${y + 18 * b}V${y}H${x + 18 * a}" fill="none" stroke="#5eead4" stroke-width="3" stroke-linecap="round"/>`).join("")}
      <text x="200" y="232" text-anchor="middle" fill="#9aa3b5" font-size="12" font-family="monospace">35 x 45 mm</text></svg>`,
    flow: `<svg viewBox="0 0 400 240"><g stroke="#4a5266" stroke-width="2" fill="none"><path d="M90 120H160"/><path d="M160 120C200 120 190 60 240 60"/><path d="M160 120C200 120 190 180 240 180"/><path d="M240 60H300"/><path d="M240 180H300"/></g>
      ${[[70, 120, "#8b7cff"], [180, 120, "#5eead4"], [260, 60, "#8b7cff"], [260, 180, "#5eead4"], [320, 60, "#5eead4"], [320, 180, "#8b7cff"]].map(([x, y, c]) => `<rect x="${x - 26}" y="${y - 20}" width="52" height="40" rx="9" fill="#10141f" stroke="${c}" stroke-width="2"/>`).join("")}
      </svg>`
  };

  /* --------------------------------------------- DOM population --------------------------------------------- */
  $("#track").innerHTML = PROJECTS.map((p, i) => `
    <article class="proj" data-tilt>
      <div class="proj-art">${ART[p.art]}</div>
      <div class="proj-body">
        <div class="proj-top"><span class="num">0${i + 1}</span><span class="cat">${p.cat}</span></div>
        <h3>${p.name}</h3>
        <p>${p.desc}</p>
        ${p.tools.length ? `<div class="chips">${p.tools.map((t) => `<span>${t}</span>`).join("")}</div>` : ""}
        ${p.link ? `<a class="go" href="${p.link}" target="_blank" rel="noopener">View project <i>↗</i></a>` : ""}
      </div>
    </article>`).join("");

  // letter reveal for the hero heading
  $$("[data-split]").forEach((el) => {
    const out = []; let n = 0;
    [...el.childNodes].forEach((node) => {
      if (node.nodeType === 3) [...node.textContent].forEach((ch) => { out.push(ch === " " ? " " : `<span class="ch" style="--i:${n++}">${ch}</span>`); });
      else if (node.nodeName === "BR") out.push("<br>");
      else if (node.nodeType === 1) { const c = node.cloneNode(true); c.innerHTML = [...node.textContent].map((ch) => `<span class="ch" style="--i:${n++}">${ch}</span>`).join(""); out.push(c.outerHTML); }
    });
    el.innerHTML = out.join("");
  });

  // scroll reveal
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.15 });
  $$(".reveal").forEach((el) => io.observe(el));

  // word-by-word heading reveal
  function splitWords(el) {
    let n = 0; const frag = document.createDocumentFragment();
    const add = (txt, parent) => txt.split(/(\s+)/).forEach((tok) => {
      if (!tok) return;
      if (/^\s+$/.test(tok)) { parent.appendChild(document.createTextNode(" ")); return; }
      const w = document.createElement("span"), i = document.createElement("span");
      w.className = "w"; i.style.setProperty("--i", n++); i.textContent = tok; w.appendChild(i); parent.appendChild(w);
    });
    [...el.childNodes].forEach((node) => {
      if (node.nodeType === 3) add(node.textContent, frag);
      else if (node.nodeName === "BR") frag.appendChild(document.createElement("br"));
      else if (node.nodeType === 1) { const c = node.cloneNode(false); add(node.textContent, c); frag.appendChild(c); }
    });
    el.textContent = ""; el.appendChild(frag); el.classList.add("wr");
  }
  $$(".big,.huge,.panel h2").forEach((el) => { splitWords(el); io.observe(el); });

  // scramble text effect (kickers, hero role)
  const GLYPHS = "!<>-_/[]{}=+*^?#";
  function scrambleTo(el, text, ms = 650) {
    if (reduceMotion) { el.textContent = text; return; }
    const t0 = performance.now();
    (function step(now) {
      const p = clamp((now - t0) / ms); let out = "";
      for (let i = 0; i < text.length; i++) out += text[i] === " " ? " " : (p > (i / text.length) * 0.7 + 0.3 ? text[i] : GLYPHS[(Math.random() * GLYPHS.length) | 0]);
      el.textContent = p < 1 ? out : text;
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }
  $$(".kicker").forEach((el) => {
    const txt = el.textContent; el.textContent = "";
    new IntersectionObserver((es, ob) => es.forEach((e) => { if (e.isIntersecting) { scrambleTo(el, txt, 800); ob.disconnect(); } }), { threshold: 0.6 }).observe(el);
  });
  const ROLES = ["Embedded Systems Developer", "Web Developer", "ESP32-S3 Builder", "CSE Student at DIU"];
  (function roleLoop() {
    const el = $("#role"); let i = 0;
    setTimeout(function next() { i = (i + 1) % ROLES.length; scrambleTo(el, ROLES[i], 700); setTimeout(next, 2800); }, 3400);
  })();

  // tilt cards (mouse only)
  $$("[data-tilt]").forEach((el) => {
    el.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      el.style.transform = `perspective(900px) rotateY(${x * 7}deg) rotateX(${-y * 7}deg) translateY(-4px)`;
    });
    el.addEventListener("pointerleave", () => { el.style.transform = ""; });
  });

  // cursor glow
  const glow = $("#glow");
  addEventListener("pointermove", (e) => { glow.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; });

  // cursor ring, scroll progress, magnetic buttons
  const ring = $("#ring"), prog = $("#progress");
  addEventListener("pointermove", (e) => { ring.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; });
  document.addEventListener("pointerover", (e) => { ring.classList.toggle("big", !!e.target.closest("a,button,.proj,.panel")); });
  $$(".btn,.c-link").forEach((b) => {
    b.addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse") return; const r = b.getBoundingClientRect(); b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.18}px,${(e.clientY - r.top - r.height / 2) * 0.25}px)`; });
    b.addEventListener("pointerleave", () => { b.style.transform = ""; });
  });
  function updateProgress() { prog.style.transform = `scaleX(${clamp(scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight))})`; }

  // scroll-spy + back to top
  const spy = { about: $('.nav nav a[href="#about"]'), work: $('.nav nav a[href="#work"]'), contact: $('.nav nav a[href="#contact"]') };
  const topBtn = $("#toTop");
  topBtn.addEventListener("click", () => scrollTo({ top: 0, behavior: "smooth" }));
  function updateSpy() {
    const y = scrollY + innerHeight * 0.4; let cur = "";
    ["about", "work", "contact"].forEach((id) => { if (y >= absTop($("#" + id))) cur = id; });
    Object.entries(spy).forEach(([id, a]) => a.classList.toggle("active", id === cur));
    topBtn.classList.toggle("show", scrollY > innerHeight * 1.2);
  }

  // nav
  const nav = $(".nav");
  const mobileMenu = $("#menuBtn");
  mobileMenu.addEventListener("click", () => nav.classList.toggle("open"));
  $$(".nav a").forEach((a) => a.addEventListener("click", () => nav.classList.remove("open")));

  /* ----------------------------------------- pinned horizontal work ----------------------------------------- */
  const absTop = (el) => el.getBoundingClientRect().top + scrollY;
  const workSec = $("#work"), pin = $(".work-pin"), track = $("#track");
  let workMax = 0, workOn = false;
  function layoutWork() {
    workOn = !isVertical() && innerWidth >= 900;
    pin.classList.toggle("pinned", workOn);
    track.style.transform = "";
    if (!workOn) { workSec.style.height = ""; return; }
    workMax = Math.max(0, track.scrollWidth - (innerWidth - parseFloat(getComputedStyle(track).paddingLeft) * 2) + 40);
    workSec.style.height = innerHeight + workMax + "px";
  }
  function updateWork() {
    if (!workOn) return;
    const top = absTop(workSec), p = clamp((scrollY - top) / (workSec.offsetHeight - innerHeight));
    track.style.transform = `translate3d(${-p * workMax}px,0,0)`;
    $("#workBar").style.transform = `scaleX(${p})`;
  }

  // journey line
  const jl = $("#jline"), jsec = $("#journey");
  function updateJourney() {
    const r = jsec.getBoundingClientRect(), p = clamp((innerHeight * 0.65 - r.top) / (r.height * 0.9));
    jl.style.transform = `scaleY(${p})`;
    $$(".tl-item").forEach((it, i) => it.classList.toggle("on", p > (i + 0.2) / 3.2));
  }

  /* ------------------------------------------------ 3D hero ------------------------------------------------ */
  const heroCv = $("#hero3d");
  let hero = null, ch = null;
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener("pointermove", (e) => { mouse.tx = (e.clientX / innerWidth - 0.5) * 2; mouse.ty = (e.clientY / innerHeight - 0.5) * 2; });

  const K = [
    { pos: [0.0, 1.5, 1.72], tgt: [0.0, 1.43, 0.0], fov: 30 },
    { pos: [0.0, 1.32, 2.55], tgt: [0.0, 1.1, 0.0], fov: 30 },
    { pos: [2.0, 1.48, 2.15], tgt: [0.02, 0.98, -0.34], fov: 36 }
  ];
  let sSm = 0, lastScreen = 0;

  try {
    hero = new GX.Renderer(heroCv, { shadows: true });
    if (hero.shadow.on && innerWidth < 900) hero.shadow.res = 2048;
    hero.light.ptPos = [0, 1.15, -0.55]; hero.light.ptCol = [0.22, 0.42, 0.6];
    ch = buildCharacter(hero);
    document.body.classList.add("gl");
  } catch (err) {
    console.warn("3D disabled:", err.message);
    hero = null; ch = null;
    document.body.classList.add("no-gl");
  }

  function stageState() {
    const vh = unit(), s = clamp(scrollY / vh, 0, 2.0);
    return s;
  }

  function frameHero(t, dt) {
    if (!hero) return;
    const aspect = hero.resize(quality.dpr);
    const raw = window.__forceS !== undefined ? window.__forceS : stageState();
    sSm += (raw - sSm) * (reduceMotion || window.__forceS !== undefined ? 1 : clamp(dt * 5.5));
    const s = sSm, mobile = isVertical();
    const dk = ease(clamp((s - 0.35) / 0.85));
    const wave = ease(clamp((s - 0.3) / 0.25)) * (1 - ease(clamp((s - 0.82) / 0.2)));
    let a, b, w;
    if (s <= 1) { a = K[0]; b = K[1]; w = ease(s); } else { a = K[1]; b = K[2]; w = ease(s - 1); }
    const pos = lerp3(a.pos, b.pos, w), tgt = lerp3(a.tgt, b.tgt, w), fov = lerp(a.fov, b.fov, w);
    // subtle mouse parallax on camera
    mouse.x += (mouse.tx - mouse.x) * clamp(dt * 4); mouse.y += (mouse.ty - mouse.y) * clamp(dt * 4);
    const par = (1 - ease(clamp(s - 1))) * 0.5 + 0.2;
    pos[0] += mouse.x * 0.06 * par; pos[1] += -mouse.y * 0.03 * par;
    const fin = ease(clamp(s - 1.2) / 0.8);
    pos[0] += mouse.x * 0.34 * fin; pos[1] += -mouse.y * 0.14 * fin; pos[2] += mouse.x * 0.12 * fin;
    const widen = aspect < 1.1 ? lerp(1, 1.8, clamp((1.1 - aspect) / 0.7)) : 1;
    const cam = { pos, target: tgt, fov: fov * widen, sx: 0, sy: mobile ? lerp(0.3, 0.38, clamp((1.0 - aspect) / 0.55)) : 0, cam: pos };
    if (!mobile) { const base = s <= 1 ? lerp(0.33, 0.3, ease(s)) : lerp(0.3, 0.34, ease(s - 1)); cam.sx = base * clamp(1.9 / aspect, 0.62, 1.05); }
    const yaw = Math.PI * ease(clamp(s - 1.0));
    const type = ease(clamp((yaw / Math.PI - 0.55) / 0.4));
    const lookW = 1 - ease(clamp((s - 1.0) / 0.6));
    ch.update(t, dt, { cam: pos, reveal: dk, wave, yaw, type, look: [mouse.x * -0.55 * -1 * 0.8, mouse.y * 0.3], lookW });
    if (t - lastScreen > 0.06) { ch.updateScreen(t); lastScreen = t; }
    hero.render(ch.root, cam);
  }

  /* ----------------------------------------- tech spheres (free floating) ----------------------------------------- */
  const techCv = $("#tech3d");
  let tech = null, spheres = [], techVisible = false;
  const TECH = [
    ["C", "#5c6bc0"], ["Python", "#3776ab"], ["HTML", "#e34f26"], ["CSS", "#1572b6"], ["JavaScript", "#c9a100"],
    ["React", "#0aa5c9"], ["Tailwind", "#0ea5e9"], ["ESP32", "#e7352c"], ["Arduino", "#00979d"], ["Git", "#f05032"],
    ["Supabase", "#2fb37b"], ["Gemini", "#7c5cff"], ["GitHub", "#24292f"], ["REST API", "#d9480f"]
  ];
  function labelCanvas(text, color) {
    const c = document.createElement("canvas"); c.width = 1024; c.height = 512; const x = c.getContext("2d");
    x.fillStyle = "#f4f5fa"; x.fillRect(0, 0, 1024, 512);
    x.fillStyle = color; x.globalAlpha = 0.14; x.fillRect(0, 150, 1024, 212); x.globalAlpha = 1;
    x.textAlign = "center"; x.textBaseline = "middle";
    let fs = 118; x.font = `700 ${fs}px Inter, system-ui, sans-serif`;
    while (x.measureText(text).width > 270 && fs > 40) { fs -= 4; x.font = `700 ${fs}px Inter, system-ui, sans-serif`; }
    x.fillStyle = color; [256, 768].forEach((cx) => x.fillText(text, cx, 262));
    return c;
  }
  try {
    tech = new GX.Renderer(techCv);
    tech.light.keyDir = GX.V.norm([0.45, 0.8, 0.9]); tech.light.sky = [0.42, 0.44, 0.52]; tech.light.ground = [0.12, 0.12, 0.16];
    tech.light.keyCol = [0.95, 0.95, 1.0]; tech.light.rimCol = [0.55, 0.5, 1.0];
    const sg = tech.geometry(GX.geo.superellipsoid({ nu: 48, nv: 32 }));
    const root = new GX.Node();
    TECH.forEach(([label, color], i) => {
      const r = 1.05 + (i % 3) * 0.17;
      const m = GX.mat("#ffffff", { tex: tech.texture(labelCanvas(label, color), { mip: true }), spec: 0.6, shin: 46, rim: 0.5 });
      const n = new GX.Node({ geo: sg, mat: m, s: r });
      root.add(n);
      spheres.push({ n, r, br: r, hs: 0, x: (Math.random() - 0.5) * 18, y: (Math.random() - 0.5) * 9 - 4, z: (Math.random() - 0.5) * 2, vx: 0, vy: 0, rx: 0, ry: 0 });
    });
    tech.root = root;
  } catch (e) { console.warn("tech 3D disabled", e.message); }

  const techView = { halfW: 10, halfH: 6.4 };
  const techPtr = { x: 9999, y: 9999 };
  const techSec = $("#tech");
  addEventListener("pointermove", (e) => {
    const r = techSec.getBoundingClientRect();
    techPtr.x = e.clientX - r.left; techPtr.y = e.clientY - r.top; techPtr.on = e.clientY > r.top && e.clientY < r.bottom;
  });
  new IntersectionObserver((es) => es.forEach((e) => { techVisible = e.isIntersecting; }), { rootMargin: "100px" }).observe(techSec);
  techSec.addEventListener("pointerdown", (e) => {
    const r = techCv.getBoundingClientRect(), cx = ((e.clientX - r.left) / r.width - 0.5) * 2 * techView.halfW, cy = -((e.clientY - r.top) / r.height - 0.5) * 2 * techView.halfH;
    spheres.forEach((a) => { const dx = a.x - cx, dy = a.y - cy, d = Math.hypot(dx, dy) || 1; if (d < 9) { const f = (9 - d) * 0.9; a.vx += dx / d * f; a.vy += dy / d * f; } });
  });
  techSec.addEventListener("pointerup", (e) => { if (e.pointerType !== "mouse") techPtr.on = false; });
  techSec.addEventListener("pointercancel", () => { techPtr.on = false; });

  function frameTech(dt) {
    if (!tech || !techVisible) return;
    const aspect = tech.resize(quality.dpr);
    const fov = 32.5, th = Math.tan(fov * Math.PI / 360), camZ = Math.max(22, 6.8 / (th * aspect)), halfH = th * camZ, halfW = halfH * aspect;
    techView.halfW = halfW; techView.halfH = halfH;
    const px = techPtr.on ? (techPtr.x / techCv.clientWidth - 0.5) * 2 * halfW : 9999, py = techPtr.on ? -(techPtr.y / techCv.clientHeight - 0.5) * 2 * halfH : 9999;
    const h = Math.min(dt, 0.05);
    for (let i = 0; i < spheres.length; i++) {
      const a = spheres[i];
      // gentle pull to the centre so they gather like a cluster, plus slow drift
      a.vx += -a.x * 0.35 * h + Math.sin(performance.now() / 1700 + i) * 0.03;
      a.vy += -(a.y - 0.4) * 0.5 * h + Math.cos(performance.now() / 1900 + i * 2) * 0.03;
      a.vx += (-a.z * 0) * h;
      const dx = a.x - px, dy = a.y - py, d = Math.hypot(dx, dy);
      a.hs += ((d < a.br + 0.6 ? 1 : 0) - a.hs) * 0.12; a.r = a.br * (1 + 0.16 * a.hs); a.n.s = [a.r, a.r, a.r];
      if (d < 4.4 && d > 0.001) { const f = (4.4 - d) * 9 * h; a.vx += dx / d * f; a.vy += dy / d * f; }
      for (let j = i + 1; j < spheres.length; j++) {
        const b = spheres[j], ox = b.x - a.x, oy = b.y - a.y, od = Math.hypot(ox, oy), min = (a.r + b.r) * 1.0;
        if (od > 0.0001 && od < min) {
          const push = (min - od) * 0.5, nx = ox / od, ny = oy / od;
          a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
          const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
          if (rv < 0) { a.vx += nx * rv * 0.9; a.vy += ny * rv * 0.9; b.vx -= nx * rv * 0.9; b.vy -= ny * rv * 0.9; }
        }
      }
      a.vx *= 0.965; a.vy *= 0.965;
      a.x += a.vx * h * 60 * 0.12; a.y += a.vy * h * 60 * 0.12;
      const bx = halfW - a.r * 0.9, by = halfH - a.r * 0.9;
      if (a.x > bx) { a.x = bx; a.vx *= -0.5; } if (a.x < -bx) { a.x = -bx; a.vx *= -0.5; }
      if (a.y > by) { a.y = by; a.vy *= -0.5; } if (a.y < -by) { a.y = -by; a.vy *= -0.5; }
      a.rx += (a.vy * 0.12 - a.rx) * 0.1; a.ry += (a.vx * 0.12 - a.ry) * 0.1;
      a.n.p = [a.x, a.y, a.z]; a.n.r = [-a.rx, a.ry, 0];
    }
    tech.render(tech.root, { pos: [0, 0, camZ], target: [0, 0, 0], fov, near: 1, far: 100 });
  }

  /* ----------------------------------------- contact: glossy torus knot ----------------------------------------- */
  const knotCv = $("#knot3d"), contactSec = $("#contact");
  let knot = null, knotNode = null, knotVisible = false;
  try {
    knot = new GX.Renderer(knotCv);
    knot.light.keyDir = GX.V.norm([0.5, 0.7, 0.8]); knot.light.sky = [0.34, 0.34, 0.5]; knot.light.ground = [0.1, 0.1, 0.16];
    knot.light.keyCol = [1.1, 1.05, 1.1]; knot.light.rimCol = [0.5, 0.95, 0.85]; knot.light.fillCol = [0.3, 0.25, 0.6];
    const kc = document.createElement("canvas"); kc.width = 1024; kc.height = 64; const kx = kc.getContext("2d");
    for (let k = 0; k < 4; k++) { const g = kx.createLinearGradient(k * 256, 0, k * 256 + 256, 0); g.addColorStop(0, "#8b7cff"); g.addColorStop(0.5, "#5eead4"); g.addColorStop(1, "#8b7cff"); kx.fillStyle = g; kx.fillRect(k * 256, 0, 256, 64); }
    kx.fillStyle = "rgba(255,255,255,0.18)"; kx.fillRect(0, 18, 1024, 8);
    knotNode = new GX.Node({ geo: knot.geometry(GX.geo.torusKnot({ seg: 220, rad: 20, R: 1.15, r: 0.3 })), mat: GX.mat("#ffffff", { tex: knot.texture(kc, { mip: true }), spec: 1.0, shin: 90, rim: 0.9, texEmis: true, emisStr: 0.22 }) });
    knot.root = new GX.Node().add(knotNode);
    new IntersectionObserver((es) => es.forEach((e) => { knotVisible = e.isIntersecting; })).observe(contactSec);
  } catch (e) { console.warn("knot 3D disabled", e.message); knotCv.style.display = "none"; }
  function frameKnot(t) {
    if (!knot || !knotVisible) return;
    knot.resize(quality.dpr);
    knotNode.r = [0.5 + mouse.y * 0.5 + Math.sin(t * 0.4) * 0.1, t * 0.35 + mouse.x * 0.9, 0.3];
    knotNode.p = [0, Math.sin(t * 0.8) * 0.06, 0];
    knot.render(knot.root, { pos: [0, 0, 8.2], target: [0, 0, 0], fov: 34, near: 0.5, far: 30 });
  }

  /* --------------------------------------------------- loop --------------------------------------------------- */
  let last = performance.now(), t0 = last, started = false;
  function loop(now) {
    const rawDt = (now - last) / 1000; const dt = Math.min(0.05, rawDt); last = now; adapt(rawDt);
    const t = (now - t0) / 1000;
    const stageEnd = absTop($("#journey"));
    if (scrollY < stageEnd + 40) frameHero(t, dt);
    frameTech(dt); frameKnot(t);
    updateWork(); updateJourney(); updateProgress(); updateSpy();
    nav.classList.toggle("solid", scrollY > 30);
    if (!started) { started = true; document.body.classList.add("ready"); }
    requestAnimationFrame(loop);
  }
  addEventListener("resize", () => { layoutWork(); });
  addEventListener("load", layoutWork);
  layoutWork();
  requestAnimationFrame(loop);
  window.__app = { get s() { return sSm; } };
})();
