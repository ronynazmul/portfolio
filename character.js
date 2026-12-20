"use strict";
/* Procedural 3D character at a desk. Faces camera first, then swivels to the computer. */
(function (global) {
  const { V, Node, limb, mat, lin, geo } = GX;
  const ACC = "#8b7cff";

  function makeScreenCanvas() {
    const c = document.createElement("canvas"); c.width = 1024; c.height = 512; return c;
  }
  const CODE = [
    ["#8b7cff", "void"], ["#e8ecf3", " setup() {"], null,
    ["#7b8497", "  // ESP32-S3 + INMP441 I2S mic"], ["#5eead4", "  i2s_start"], ["#e8ecf3", "(MIC_PORT);"],
    ["#8b7cff", "  const "], ["#e8ecf3", "reply = "], ["#f0b35a", "await "], ["#5eead4", "gemini"], ["#e8ecf3", ".ask(prompt);"],
    ["#8b7cff", "  function "], ["#5eead4", "speak"], ["#e8ecf3", "(text) {"], ["#7b8497", "    // text to speech"], ["#e8ecf3", "  }"],
    ["#8b7cff", "  <section "], ["#f0b35a", "class"], ["#e8ecf3", "="], ["#5eead4", "\"hero\""], ["#8b7cff", ">"],
    ["#8b7cff", "  while "], ["#e8ecf3", "(true) loop();"], ["#e8ecf3", "}"]
  ];
  const LINES = [
    [["#8b7cff", "const "], ["#e8ecf3", "assistant = "], ["#8b7cff", "new "], ["#5eead4", "Akhi"], ["#e8ecf3", "({ mic: "], ["#f0b35a", "\"INMP441\""], ["#e8ecf3", " });"]],
    [["#7b8497", "// listen, think, speak"]],
    [["#8b7cff", "async function "], ["#5eead4", "loop"], ["#e8ecf3", "() {"]],
    [["#e8ecf3", "  const audio = "], ["#8b7cff", "await "], ["#5eead4", "readI2S"], ["#e8ecf3", "(mic);"]],
    [["#e8ecf3", "  const text  = "], ["#8b7cff", "await "], ["#5eead4", "stt"], ["#e8ecf3", "(audio);"]],
    [["#e8ecf3", "  const reply = "], ["#8b7cff", "await "], ["#5eead4", "gemini"], ["#e8ecf3", ".ask(text);"]],
    [["#e8ecf3", "  "], ["#5eead4", "speak"], ["#e8ecf3", "(reply);"]],
    [["#e8ecf3", "}"]],
    [["#e8ecf3", ""]],
    [["#8b7cff", "int "], ["#5eead4", "main"], ["#e8ecf3", "(void) {"]],
    [["#e8ecf3", "  printf("], ["#f0b35a", "\"Bus Reservation\\n\""], ["#e8ecf3", ");"]],
    [["#e8ecf3", "  "], ["#8b7cff", "return "], ["#f0b35a", "0"], ["#e8ecf3", ";"]],
    [["#e8ecf3", "}"]]
  ];

  function paintScreen(ctx, t) {
    const W = 1024, H = 512;
    ctx.fillStyle = "#0b0e16"; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#121726"; ctx.fillRect(0, 0, W, 44);
    ["#ff5f57", "#febc2e", "#28c840"].forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(26 + i * 26, 22, 8, 0, 7); ctx.fill(); });
    ctx.fillStyle = "#7b8497"; ctx.font = "500 20px monospace"; ctx.fillText("akhi.js  ·  VS Code", 120, 29);
    ctx.fillStyle = "#0f1320"; ctx.fillRect(0, 44, 64, H - 44);
    ctx.font = "500 24px monospace";
    const off = (t * 0.9) % 1;
    const typed = Math.floor(t * 14);
    let shown = 0;
    for (let i = 0; i < LINES.length + 4; i++) {
      const row = LINES[i % LINES.length], y = 92 + i * 34 - ((t * 10) % 34) * 0 - off * 0;
      if (y > H - 10) break;
      ctx.fillStyle = "#4b5468"; ctx.textAlign = "right"; ctx.fillText(String(i + 1), 46, y); ctx.textAlign = "left";
      let x = 84;
      for (const [col, txt] of row) {
        const remaining = typed - shown;
        let s = txt;
        if (i >= LINES.length) break;
        if (remaining <= 0) { s = ""; } else if (remaining < txt.length) { s = txt.slice(0, remaining); }
        shown += txt.length;
        ctx.fillStyle = col; ctx.fillText(s, x, y); x += ctx.measureText(txt).width;
      }
      shown += 1;
    }
    if (typed > 400) { /* loop text again */ }
    ctx.fillStyle = "rgba(139,124,255,.9)"; if (Math.floor(t * 2) % 2 === 0) ctx.fillRect(84 + (typed % 40) * 14.5, 70 + (Math.floor(typed / 40) % 12) * 34, 3, 28);
    ctx.fillStyle = "#121726"; ctx.fillRect(0, H - 30, W, 30);
    ctx.fillStyle = "#8b7cff"; ctx.fillRect(0, H - 30, 150, 30);
    ctx.fillStyle = "#fff"; ctx.font = "500 18px monospace"; ctx.fillText("main  ✓ 0 errors", 12, H - 9);
  }

  function makeKeyboardCanvas() {
    const c = document.createElement("canvas"); c.width = 512; c.height = 192; const x = c.getContext("2d");
    x.fillStyle = "#14161e"; x.fillRect(0, 0, 512, 192);
    for (let r = 0; r < 5; r++) for (let k = 0; k < 15; k++) {
      const w = (r === 4 && k > 3 && k < 9) ? 0 : 28; if (!w) continue;
      x.fillStyle = (r + k) % 7 === 0 ? "#3a3560" : "#242836"; x.beginPath();
      x.roundRect ? x.roundRect(14 + k * 32.5, 14 + r * 33, 28, 28, 5) : x.rect(14 + k * 32.5, 14 + r * 33, 28, 28);
      x.fill();
    }
    x.fillStyle = "#242836"; x.beginPath(); x.roundRect ? x.roundRect(14 + 4 * 32.5, 14 + 4 * 33, 5 * 32.5 - 4, 28, 5) : x.rect(14 + 4 * 32.5, 14 + 4 * 33, 5 * 32.5 - 4, 28); x.fill();
    return c;
  }

  function radialTex(rgb, edgeAlpha, midAlpha) {
    const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d");
    const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, `rgba(${rgb},${midAlpha})`); g.addColorStop(0.6, `rgba(${rgb},${midAlpha * 0.55})`); g.addColorStop(1, `rgba(${rgb},${edgeAlpha})`);
    x.fillStyle = g; x.fillRect(0, 0, 256, 256); return c;
  }

  function skyline() {
    const c = document.createElement("canvas"); c.width = 512; c.height = 320; const x = c.getContext("2d");
    const g = x.createLinearGradient(0, 0, 0, 320); g.addColorStop(0, "#0b1030"); g.addColorStop(0.7, "#2a1d5c"); g.addColorStop(1, "#4a2f86");
    x.fillStyle = g; x.fillRect(0, 0, 512, 320);
    for (let i = 0; i < 70; i++) { x.fillStyle = `rgba(255,255,255,${Math.random() * 0.8})`; x.fillRect(Math.random() * 512, Math.random() * 150, 1.6, 1.6); }
    let bx = 0;
    while (bx < 512) {
      const w = 26 + Math.random() * 34, h = 70 + Math.random() * 150; x.fillStyle = "#070914"; x.fillRect(bx, 320 - h, w, h);
      for (let yy = 320 - h + 8; yy < 312; yy += 11) for (let xx = bx + 5; xx < bx + w - 6; xx += 9) if (Math.random() < 0.42) { x.fillStyle = Math.random() < 0.7 ? "#ffd9a0" : "#5eead4"; x.globalAlpha = 0.55 + Math.random() * 0.4; x.fillRect(xx, yy, 4, 5); x.globalAlpha = 1; }
      bx += w + 2;
    }
    x.strokeStyle = "#1a2038"; x.lineWidth = 8; x.strokeRect(0, 0, 512, 320); x.beginPath(); x.moveTo(256, 0); x.lineTo(256, 320); x.stroke();
    return c;
  }
  function holoCanvas(kind) {
    const c = document.createElement("canvas"); c.width = 256; c.height = 320; const x = c.getContext("2d");
    const rr = (a, b, w, h, r) => { x.beginPath(); x.roundRect ? x.roundRect(a, b, w, h, r) : x.rect(a, b, w, h); };
    rr(6, 6, 244, 308, 26); x.fillStyle = "rgba(24,28,52,0.55)"; x.fill(); x.lineWidth = 3; x.strokeStyle = "rgba(139,124,255,0.95)"; x.stroke();
    x.strokeStyle = "#5eead4"; x.lineWidth = 6; x.lineCap = "round";
    if (kind === 0) { for (let i = 0; i < 17; i++) { const h = 20 + Math.abs(Math.sin(i * 0.8) * Math.cos(i * 0.3)) * 120; x.beginPath(); x.moveTo(34 + i * 11.5, 160 - h / 2); x.lineTo(34 + i * 11.5, 160 + h / 2); x.strokeStyle = i % 3 ? "#8b7cff" : "#5eead4"; x.stroke(); } }
    if (kind === 1) { x.strokeStyle = "#8b7cff"; x.lineWidth = 7; rr(78, 100, 100, 100, 14); x.stroke(); x.strokeStyle = "#5eead4"; x.lineWidth = 5; for (let i = 0; i < 4; i++) { const o = 94 + i * 24; [[o, 76, o, 100], [o, 200, o, 224], [54, o + 4, 78, o + 4], [178, o + 4, 202, o + 4]].forEach(([a, b, c2, d]) => { x.beginPath(); x.moveTo(a, b); x.lineTo(c2, d); x.stroke(); }); } x.fillStyle = "#8b7cff"; rr(108, 130, 40, 40, 8); x.fill(); }
    if (kind === 2) { x.strokeStyle = "#5eead4"; x.lineWidth = 9; x.beginPath(); x.moveTo(98, 110); x.lineTo(52, 160); x.lineTo(98, 210); x.stroke(); x.beginPath(); x.moveTo(158, 110); x.lineTo(204, 160); x.lineTo(158, 210); x.stroke(); x.strokeStyle = "#8b7cff"; x.beginPath(); x.moveTo(140, 100); x.lineTo(116, 220); x.stroke(); }
    return c;
  }
  function glareTex() {
    const c = document.createElement("canvas"); c.width = 256; c.height = 128; const x = c.getContext("2d");
    const g = x.createLinearGradient(0, 0, 256, 128); g.addColorStop(0, "rgba(255,255,255,0.16)"); g.addColorStop(0.38, "rgba(255,255,255,0.05)"); g.addColorStop(0.42, "rgba(255,255,255,0)"); g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g; x.fillRect(0, 0, 256, 128); return c;
  }
  function fadeTex() {
    const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d");
    const g = x.createRadialGradient(128, 128, 20, 128, 128, 128); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.55, "rgba(255,255,255,0.9)"); g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g; x.fillRect(0, 0, 256, 256); return c;
  }
  function build(R, opts = {}) {
    const G = {
      sph: R.geometry(geo.superellipsoid({ nu: 40, nv: 28 })),
      boxy: R.geometry(geo.superellipsoid({ e1: 0.35, e2: 0.35, nu: 28, nv: 18 })),
      soft: R.geometry(geo.superellipsoid({ e1: 0.55, e2: 0.55, nu: 36, nv: 22 })),
      cyl: R.geometry(geo.cylinder(32)), box: R.geometry(geo.box()), quad: R.geometry(geo.quad()),
      hairTop: R.geometry(geo.superellipsoid({ nu: 40, nv: 20, v0: 0.42, v1: Math.PI / 2 })),
      hairBack: R.geometry(geo.superellipsoid({ nu: 40, nv: 20, v0: -0.75, v1: 0.55, u0: Math.PI / 2 - 1.62, u1: Math.PI / 2 + 1.62 }))
    };
    const M = {
      skin: mat("#b57a52", { spec: 0.18, shin: 18, rim: 0.45 }),
      skinD: mat("#a06a45", { spec: 0.1 }),
      lip: mat("#8a4a3a", { spec: 0.2 }),
      hair: mat("#0a0909", { spec: 0.25, shin: 22, rim: 0.12 }),
      eyeW: mat("#f3efe9", { spec: 0.5, shin: 60, rim: 0 }),
      pupil: mat("#140d0a", { spec: 0.9, shin: 80, rim: 0 }),
      brow: mat("#120e0d", { spec: 0.05, rim: 0.1 }),
      shirt: mat("#2c3170", { spec: 0.08, rim: 0.55 }),
      shirtD: mat("#202455", { spec: 0.06, rim: 0.4 }),
      trim: mat(ACC, { spec: 0.2, emis: lin(ACC), emisStr: 0.25, rim: 0.1 }),
      pants: mat("#1c1f2a", { spec: 0.06, rim: 0.45 }),
      shoe: mat("#e9ebf1", { spec: 0.35, shin: 30, rim: 0.3 }),
      sole: mat("#6f7587", { spec: 0.1 }),
      chair: mat("#14161d", { spec: 0.35, shin: 32, rim: 0.7 }),
      chairA: mat("#2a2e3d", { spec: 0.4, shin: 36, rim: 0.6 }),
      metal: mat("#6c7384", { spec: 0.8, shin: 60, rim: 0.4 }),
      desk: mat("#5a4030", { spec: 0.28, shin: 30, rim: 0.25 }),
      deskD: mat("#161821", { spec: 0.4, shin: 40, rim: 0.5 }),
      mon: mat("#0a0b10", { spec: 0.5, shin: 50, rim: 0.7 }),
      white: mat("#e9ebf1", { spec: 0.5, shin: 40, rim: 0.2 }),
      pcb: mat("#0e5a3c", { spec: 0.4, shin: 40, rim: 0.2 }),
      chip: mat("#0c0d10", { spec: 0.6, shin: 50 }),
      gold: mat("#d4af37", { spec: 0.9, shin: 70 }),
      ledR: mat("#ff3b3b", { emis: [1, 0.15, 0.1], emisStr: 1.4, rim: 0 }),
      bulb: mat("#ffd9a0", { emis: [1, 0.78, 0.45], emisStr: 1.6, rim: 0 }),
      blue: mat("#2d6cff", { spec: 0.4, shin: 40 }),
      plantG: mat("#2f7a54", { spec: 0.2, rim: 0.4 }),
      pot: mat("#e9e4dc", { spec: 0.3 })
    };
    const screenCv = makeScreenCanvas(), sctx = screenCv.getContext("2d");
    paintScreen(sctx, 0);
    const screenTex = R.texture(screenCv);
    M.screen = mat("#ffffff", { tex: screenTex, texEmis: true, emisStr: 1.1, spec: 0.35, shin: 70, rim: 0, unlit: false });
    const kb = makeKeyboardCanvas(); M.kb = mat("#ffffff", { tex: R.texture(kb, { mip: true }), spec: 0.2, rim: 0.2, texEmis: true, emisStr: 0.08 });
    M.floor = mat("#ffffff", { tex: R.texture(radialTex("139,124,255", 0.0, 0.22)), unlit: true, under: true, blend: false, alpha: 1 });
    M.blob = mat("#000000", { tex: R.texture(radialTex("0,0,0", 0.0, 0.5)), unlit: true, under: true, alpha: 1 });
    M.catcher = mat("#000000", { tex: R.texture(radialTex("0,0,0", 0.0, 1.0)), catcher: true, under: true });
    M.wall = mat("#10131f", { tex: R.texture(fadeTex()), spec: 0.08, shin: 20, rim: 0.12, blend: true, alpha: 0 });
    M.wallStrip = mat("#8b7cff", { unlit: true, blend: true, alpha: 0 });
    M.wallStrip2 = mat("#5eead4", { unlit: true, blend: true, alpha: 0 });
    M.win = mat("#ffffff", { tex: R.texture(skyline()), unlit: true, blend: true, alpha: 0 });
    M.shelf = mat("#2a2f42", { spec: 0.3, shin: 30, rim: 0.3, blend: true, alpha: 0 });
    M.bookA = mat("#8b7cff", { spec: 0.2, rim: 0.2, blend: true, alpha: 0 });
    M.bookB = mat("#5eead4", { spec: 0.2, rim: 0.2, blend: true, alpha: 0 });
    M.bookC = mat("#e9ebf1", { spec: 0.2, rim: 0.2, blend: true, alpha: 0 });
    M.bookD = mat("#f0b35a", { spec: 0.2, rim: 0.2, blend: true, alpha: 0 });
    M.holo = [0, 1, 2].map((k) => mat("#ffffff", { tex: R.texture(holoCanvas(k)), unlit: true, blend: true, alpha: 0 }));
    M.dust = mat("#b9b0ff", { unlit: true, blend: true, alpha: 0 });
    M.glare = mat("#ffffff", { tex: R.texture(glareTex()), unlit: true, blend: true, alpha: 0 });
    M.glowMon = mat("#ffffff", { tex: R.texture(radialTex("110,140,255", 0.0, 0.55)), unlit: true, blend: true, additive: true, alpha: 0 });
    M.glowDesk = mat("#ffffff", { tex: R.texture(radialTex("139,124,255", 0.0, 0.5)), unlit: true, blend: true, additive: true, alpha: 0 });
    M.glowLamp = mat("#ffffff", { tex: R.texture(radialTex("255,190,110", 0.0, 0.6)), unlit: true, blend: true, additive: true, alpha: 0 });
    M.orb = mat("#9d92ff", { emis: lin("#8b7cff"), emisStr: 1.3, spec: 0.8, shin: 60, rim: 0.2 });
    M.orbGlow = mat("#ffffff", { tex: R.texture(radialTex("139,124,255", 0.0, 0.55)), unlit: true, blend: true, alpha: 0 });
    M.steam = mat("#ffffff", { unlit: true, blend: true, alpha: 0 });
    M.hp = mat("#15171f", { spec: 0.5, shin: 40, rim: 0.5 });
    M.hpCup = mat("#1f2230", { spec: 0.6, shin: 50, rim: 0.6 });
    M.hpGlow = mat(ACC, { emis: lin(ACC), emisStr: 0.9, rim: 0 });

    const mk = (g, m, o = {}) => new Node(Object.assign({ geo: G[g], mat: M[m] }, o));
    const root = new Node();

    /* ground glow + soft shadows */
    root.add(mk("quad", "floor", { p: [0, 0.002, -0.35], r: [-Math.PI / 2, 0, 0], s: [4.8, 4.8, 1] }));
    root.add(mk("quad", "catcher", { p: [0, 0.003, -0.25], r: [-Math.PI / 2, 0, 0], s: [4.6, 4.6, 1] }));
    root.add(mk("quad", "blob", { p: [0, 0.004, 0.12], r: [-Math.PI / 2, 0, 0], s: [0.9, 0.9, 1] }));

    /* ---------- room backdrop (fades in with the desk) ---------- */
    const room = new Node(); root.add(room);
    const roomMats = [M.wall, M.wallStrip, M.wallStrip2, M.win, M.shelf, M.bookA, M.bookB, M.bookC, M.bookD];
    room.add(mk("quad", "wall", { p: [0, 1.5, -1.75], s: [10, 5.2, 1] }));
    room.add(mk("box", "wallStrip", { p: [0.4, 2.6, -1.73], s: [3.2, 0.025, 0.01] }));
    room.add(mk("box", "wallStrip2", { p: [0.4, 0.55, -1.73], s: [3.2, 0.02, 0.01] }));
    room.add(mk("quad", "win", { p: [-1.15, 1.75, -1.72], s: [1.05, 0.66, 1] }));
    room.add(mk("box", "shelf", { p: [1.15, 1.62, -1.66], s: [1.1, 0.04, 0.2] }));
    room.add(mk("box", "shelf", { p: [1.15, 2.02, -1.66], s: [1.1, 0.04, 0.2] }));
    [["bookA", 0.78, 0.2, 1.7], ["bookB", 0.86, 0.17, 1.66], ["bookC", 0.94, 0.19, 1.68], ["bookD", 1.5, 0.16, 1.64], ["bookA", 1.58, 0.2, 1.68], ["bookB", 1.0, 0.15, 2.07], ["bookD", 1.09, 0.2, 2.1], ["bookC", 1.4, 0.17, 2.08]].forEach(([m, x, h, y]) => {
      const yy = y > 1.9 ? 2.04 : 1.64; room.add(mk("box", m, { p: [x, yy + h / 2, -1.66], s: [0.06, h, 0.14] }));
    });
    const glowMon = mk("quad", "glowMon", { p: [0, 1.14, -0.66], s: [1.7, 1.25, 1] }); root.add(glowMon);
    const glowDesk = mk("quad", "glowDesk", { p: [0.02, 0.77, -0.5], r: [-Math.PI / 2, 0, 0], s: [1.2, 0.9, 1] }); root.add(glowDesk);
    const glowLamp = mk("quad", "glowLamp", { p: [-0.53, 1.16, -0.6], s: [0.55, 0.55, 1] }); root.add(glowLamp);
    // Akhi assistant orb hovering on the desk
    const orb = new Node(); root.add(orb);
    const core = mk("sph", "orb", { s: 0.042 }); orb.add(core);
    const sats = [0, 1, 2].map((i) => { const m = mk("sph", "orb", { s: 0.011 }); orb.add(m); return m; });
    const orbGlow = mk("quad", "orbGlow", { s: [0.42, 0.42, 1], r: [0, -0.5, 0] }); root.add(orbGlow);
    const steam = []; for (let i = 0; i < 7; i++) { const d = mk("sph", "steam", { s: 0.01 }); d.ph = i / 7; root.add(d); steam.push(d); }
    const holos = [0, 1, 2].map((k) => { const h = mk("quad", "holo", { s: [0.34, 0.425, 1] }); h.mat = M.holo[k]; root.add(h); return h; });
    const dust = []; for (let i = 0; i < 46; i++) { const d = mk("sph", "dust", { s: 0.006 + Math.random() * 0.01 }); d.fx = [(Math.random() - 0.5) * 4.4, Math.random() * 2.6, -1.5 + Math.random() * 2.6, 0.05 + Math.random() * 0.12]; root.add(d); dust.push(d); }

    /* ---------- desk set ---------- */
    const desk = new Node(); root.add(desk);
    desk.add(mk("soft", "desk", { p: [0, 0.74, -0.58], s: [0.98, 0.028, 0.37] }));
    [[-0.86, -0.34], [0.86, -0.34], [-0.86, -0.82], [0.86, -0.82]].forEach(([x, z]) => desk.add(mk("cyl", "deskD", { p: [x, 0.36, z], s: [0.028, 0.72, 0.028] })));
    desk.add(mk("box", "deskD", { p: [0, 0.6, -0.84], s: [1.7, 0.1, 0.02] }));
    // monitor
    desk.add(mk("soft", "deskD", { p: [0, 0.762, -0.76], s: [0.17, 0.012, 0.1] }));
    desk.add(mk("cyl", "metal", { p: [0, 0.9, -0.77], s: [0.017, 0.26, 0.017] }));
    desk.add(mk("box", "mon", { p: [0, 1.12, -0.74], s: [0.92, 0.55, 0.026] }));
    desk.add(mk("soft", "mon", { p: [0, 1.12, -0.77], s: [0.2, 0.15, 0.03] }));
    desk.add(mk("quad", "screen", { p: [0, 1.138, -0.7265], s: [0.88, 0.47, 1] }));
    desk.add(mk("quad", "glare", { p: [0, 1.138, -0.7258], s: [0.88, 0.47, 1] }));
    desk.add(mk("sph", "chip", { p: [0, 1.382, -0.7255], s: 0.004 }));
    desk.add(mk("sph", "ledR", { p: [0.4, 0.862, -0.7255], s: [0.0035, 0.0035, 0.002] }));
    // keyboard + mouse
    desk.add(mk("soft", "deskD", { p: [-0.02, 0.768, -0.4], s: [0.215, 0.011, 0.075] }));
    desk.add(mk("quad", "kb", { p: [-0.02, 0.7798, -0.4], r: [-Math.PI / 2, 0, 0], s: [0.41, 0.151, 1] }));
    desk.add(mk("soft", "chairA", { p: [0.36, 0.768, -0.4], s: [0.032, 0.012, 0.05] }));
    // mug
    desk.add(mk("cyl", "white", { p: [0.62, 0.8, -0.5], s: [0.036, 0.075, 0.036] }));
    desk.add(mk("box", "white", { p: [0.66, 0.8, -0.5], s: [0.02, 0.04, 0.012] }));
    // lamp
    desk.add(mk("cyl", "deskD", { p: [-0.72, 0.762, -0.78], s: [0.07, 0.014, 0.07] }));
    const lampArm = mk("cyl", "metal"); limb(lampArm, [-0.72, 0.77, -0.78], [-0.66, 1.1, -0.74], 0.008); desk.add(lampArm);
    const lampArm2 = mk("cyl", "metal"); limb(lampArm2, [-0.66, 1.1, -0.74], [-0.56, 1.2, -0.62], 0.008); desk.add(lampArm2);
    desk.add(mk("soft", "deskD", { p: [-0.53, 1.19, -0.6], s: [0.06, 0.035, 0.06] }));
    desk.add(mk("sph", "bulb", { p: [-0.53, 1.16, -0.6], s: [0.026, 0.02, 0.026] }));
    // ESP32 board + breadboard
    desk.add(mk("box", "white", { p: [0.4, 0.762, -0.66], s: [0.18, 0.012, 0.1] }));
    desk.add(mk("box", "pcb", { p: [0.38, 0.773, -0.66], s: [0.055, 0.006, 0.095] }));
    desk.add(mk("box", "chip", { p: [0.38, 0.778, -0.66], s: [0.026, 0.005, 0.03] }));
    desk.add(mk("box", "gold", { p: [0.355, 0.777, -0.66], s: [0.004, 0.004, 0.085] }));
    desk.add(mk("box", "gold", { p: [0.405, 0.777, -0.66], s: [0.004, 0.004, 0.085] }));
    const led = mk("sph", "ledR", { p: [0.38, 0.78, -0.702], s: 0.005 }); desk.add(led);
    desk.add(mk("box", "blue", { p: [0.46, 0.774, -0.66], s: [0.026, 0.005, 0.026] }));
    ["#ff5a5a", "#ffd24a", "#47d18c", "#5aa0ff"].forEach((c, i) => {
      const w = mk("cyl", "metal", { s: 0.003 }); w.mat = mat(c, { spec: 0.3 });
      limb(w, [0.43, 0.78, -0.69 + i * 0.012], [0.46 + i * 0.012, 0.78, -0.62], 0.0022); desk.add(w);
    });
    // plant
    desk.add(mk("cyl", "pot", { p: [0.8, 0.8, -0.62], s: [0.05, 0.07, 0.05] }));
    [[0, 0.24, 0.1], [0.5, 0.2, 0.7], [-0.4, 0.18, -0.5], [0.2, 0.3, -0.6]].forEach(([a, h, d]) => {
      const l = mk("sph", "plantG"); limb(l, [0.8, 0.83, -0.62], [0.8 + Math.sin(a * 9) * 0.07 * d * 4, 0.83 + h, -0.62 + Math.cos(a * 9) * 0.07], 0.016); l.geo = G.cyl; l.mat = M.plantG; desk.add(l);
    });

    /* ---------- swivel group: chair + character ---------- */
    const swivel = new Node({ p: [0, 0, 0.12] }); root.add(swivel);
    swivel.add(mk("cyl", "metal", { p: [0, 0.24, 0], s: [0.028, 0.34, 0.028] }));
    swivel.add(mk("cyl", "chair", { p: [0, 0.07, 0], s: [0.06, 0.05, 0.06] }));
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * Math.PI * 2, arm = new Node({ r: [0, a, 0] });
      arm.add(mk("soft", "chair", { p: [0, 0.055, 0.17], s: [0.022, 0.017, 0.18] }));
      arm.add(mk("sph", "chair", { p: [0, 0.03, 0.34], s: 0.028 }));
      swivel.add(arm);
    }
    swivel.add(mk("soft", "chairA", { p: [0, 0.455, -0.01], s: [0.255, 0.05, 0.25] }));
    swivel.add(mk("soft", "chair", { p: [0, 0.43, -0.01], s: [0.24, 0.035, 0.235] }));
    const back = mk("soft", "chairA", { p: [0, 0.86, -0.26], r: [-0.08, 0, 0], s: [0.24, 0.3, 0.035] }); swivel.add(back);
    swivel.add(mk("soft", "trim", { p: [0, 1.0, -0.284], r: [-0.08, 0, 0], s: [0.17, 0.014, 0.01] }));
    swivel.add(mk("cyl", "metal", { p: [0, 0.6, -0.235], s: [0.014, 0.22, 0.014] }));
    [-1, 1].forEach((s) => {
      swivel.add(mk("cyl", "chair", { p: [s * 0.3, 0.57, -0.02], s: [0.016, 0.2, 0.016] }));
      swivel.add(mk("soft", "chairA", { p: [s * 0.3, 0.68, 0.02], s: [0.034, 0.014, 0.12] }));
    });

    /* character: hip origin at y .5 */
    const HIP = [0, 0.5, 0];
    const body = new Node({ p: HIP }); swivel.add(body);
    body.add(mk("soft", "pants", { p: [0, 0.02, 0.03], s: [0.225, 0.11, 0.17] }));
    const torso = new Node({ p: [0, 0.04, 0] }); body.add(torso);
    const chest = mk("boxy", "shirt", { p: [0, 0.37, 0], s: [0.245, 0.34, 0.165] }); torso.add(chest);
    torso.add(mk("soft", "shirtD", { p: [0, 0.14, 0.01], s: [0.225, 0.14, 0.15] }));
    torso.add(mk("soft", "trim", { p: [0, 0.66, 0.125], r: [0.5, 0, 0], s: [0.065, 0.007, 0.03] }));
    torso.add(mk("soft", "shirtD", { p: [0, 0.69, -0.02], s: [0.11, 0.05, 0.1] }));
    [-1, 1].forEach((s) => torso.add(mk("sph", "shirt", { p: [s * 0.255, 0.6, 0], s: [0.085, 0.085, 0.085] })));
    torso.add(mk("cyl", "skinD", { p: [0, 0.77, 0.005], s: [0.057, 0.13, 0.057] }));

    const head = new Node({ p: [0, 0.82, 0.01] }); torso.add(head);
    const HY = 0.2;
    head.add(mk("sph", "skin", { p: [0, HY, 0], s: [0.165, 0.19, 0.172] }));
    head.add(mk("sph", "skin", { p: [0, HY - 0.078, 0.004], s: [0.122, 0.118, 0.128] }));
    head.add(mk("sph", "skin", { p: [0, HY - 0.14, 0.05], s: [0.07, 0.045, 0.06] }));
    [-1, 1].forEach((s) => {
      head.add(mk("sph", "skinD", { p: [s * 0.162, HY - 0.015, -0.01], s: [0.022, 0.044, 0.034] }));
      head.add(mk("sph", "skin", { p: [s * 0.017, HY - 0.052, 0.163], s: [0.011, 0.011, 0.013] }));
    });
    head.add(mk("hairTop", "hair", { p: [0, HY + 0.008, -0.004], s: [0.176, 0.205, 0.184] }));
    head.add(mk("hairBack", "hair", { p: [0, HY + 0.004, -0.012], s: [0.178, 0.2, 0.184] }));
        // over-ear headphones
    for (let i = 0; i < 11; i++) {
      const a0 = -1.5 + i * 0.3, a1 = a0 + 0.3, P = (a) => [Math.sin(a) * 0.205, HY + Math.cos(a) * 0.238 - 0.006, -0.01];
      const seg = mk("cyl", "hp"); limb(seg, P(a0), P(a1), 0.0105); head.add(seg);
    }
    [-1, 1].forEach((s) => {
      head.add(mk("cyl", "hpCup", { p: [s * 0.186, HY - 0.02, -0.004], r: [0, 0, Math.PI / 2], s: [0.058, 0.042, 0.058] }));
      head.add(mk("cyl", "hpGlow", { p: [s * 0.208, HY - 0.02, -0.004], r: [0, 0, Math.PI / 2], s: [0.03, 0.006, 0.03] }));
    });
    const eyes = [];
    [-1, 1].forEach((s) => {
      const eg = new Node({ p: [s * 0.068, HY + 0.028, 0.15] }); head.add(eg);
      eg.add(mk("sph", "eyeW", { s: [0.034, 0.025, 0.017] }));
      const pup = mk("sph", "pupil", { p: [0, 0, 0.013], s: [0.0155, 0.0155, 0.008] }); eg.add(pup);
      eg.add(mk("sph", "eyeW", { p: [0.005, 0.005, 0.0195], s: [0.0042, 0.0042, 0.002] }));
      eyes.push({ g: eg, pup, s });
      head.add(mk("soft", "brow", { p: [s * 0.07, HY + 0.07, 0.143], r: [0.1, 0, s * -0.12], s: [0.04, 0.0085, 0.013] }));
    });
    head.add(mk("sph", "skin", { p: [0, HY - 0.025, 0.162], s: [0.022, 0.032, 0.026] }));
    head.add(mk("sph", "skin", { p: [0, HY - 0.052, 0.168], s: [0.026, 0.016, 0.02] }));
    // smile built from three bars
    head.add(mk("soft", "lip", { p: [0, HY - 0.098, 0.153], s: [0.02, 0.0045, 0.01] }));
    [-1, 1].forEach((s) => head.add(mk("soft", "lip", { p: [s * 0.024, HY - 0.092, 0.15], r: [0, s * -0.55, s * 0.4], s: [0.017, 0.0045, 0.009] })));
    
    /* arms (IK) + legs */
    const arms = [-1, 1].map((s) => ({
      s, up: mk("cyl", "shirt"), fo: mk("cyl", "shirt"), el: mk("sph", "shirt"), hand: mk("sph", "skin"), cuff: mk("cyl", "trim")
    }));
    arms.forEach((a) => swivel.add(a.up, a.fo, a.el, a.hand, a.cuff));
    const legs = [-1, 1].map((s) => ({ s, th: mk("cyl", "pants"), calf: mk("cyl", "pants"), knee: mk("sph", "pants"), shoe: mk("soft", "shoe"), sole: mk("soft", "sole") }));
    legs.forEach((l) => swivel.add(l.th, l.calf, l.knee, l.shoe, l.sole));
    legs.forEach((l) => {
      const hip = [l.s * 0.1, 0.5, 0.0], knee = [l.s * 0.115, 0.515, 0.42], foot = [l.s * 0.115, 0.095, 0.47];
      limb(l.th, hip, knee, 0.068); limb(l.calf, knee, foot, 0.056);
      l.knee.p = knee; l.knee.s = [0.07, 0.07, 0.07];
      l.shoe.p = [l.s * 0.115, 0.05, 0.53]; l.shoe.s = [0.062, 0.04, 0.115]; l.sole.p = [l.s * 0.115, 0.02, 0.53]; l.sole.s = [0.064, 0.016, 0.118];
    });

    function ik(S, T, L1, L2, pole) {
      const d = V.sub(T, S); let dist = V.len(d); const dn = V.mul(d, 1 / (dist || 1e-4));
      dist = Math.min(dist, L1 + L2 - 1e-3);
      const a = (L1 * L1 - L2 * L2 + dist * dist) / (2 * dist), h = Math.sqrt(Math.max(L1 * L1 - a * a, 0));
      const mid = V.add(S, V.mul(dn, a)), p = V.norm(V.sub(pole, V.mul(dn, V.dot(pole, dn))));
      return { E: V.add(mid, V.mul(p, h)), T: V.add(S, V.mul(dn, dist)) };
    }

    const st = { yaw: 0, look: [0, 0], lookW: 1, type: 0, t: 0, blink: 0 };
    let nextBlink = 2;

    function update(t, dt, s) {
      st.t = t;
      const k = s.reveal ?? 1;
      desk.s = [Math.max(k, 0.001), Math.max(k, 0.001), Math.max(k, 0.001)]; desk.visible = k > 0.002;
      roomMats.forEach((m) => { m.alpha = k; }); room.visible = k > 0.01;
      M.holo.forEach((m) => { m.alpha = k * 0.92; }); M.dust.alpha = k * 0.55; M.glare.alpha = k; M.glowMon.alpha = k * (0.5 + 0.06 * Math.sin(t * 9) + 0.04 * Math.sin(t * 3.3)); M.glowDesk.alpha = k * 0.55; M.glowLamp.alpha = k * 0.85;
      glowMon.visible = glowDesk.visible = glowLamp.visible = k > 0.01;
      if (s.cam) { const bb = (n) => { n.r = [0, Math.atan2(s.cam[0] - n.p[0], s.cam[2] - n.p[2]), 0]; }; bb(glowLamp); bb(orbGlow); } M.orbGlow.alpha = k * (0.75 + 0.25 * Math.sin(t * 2.4)); M.steam.alpha = k * 0.22;
      orb.p = [0.2, 0.95 + Math.sin(t * 1.3) * 0.02, -0.55]; const pul = 1 + Math.sin(t * 3.2) * 0.12; core.s = [0.042 * pul, 0.042 * pul, 0.042 * pul];
      sats.forEach((m, i) => { const a = t * (1.3 + i * 0.35) + i * 2.1; m.p = [Math.cos(a) * 0.085, Math.sin(a * 0.8) * 0.03, Math.sin(a) * 0.085]; });
      orbGlow.p = [0.2, 0.95, -0.53]; orb.visible = orbGlow.visible = k > 0.01; steam.forEach((d) => { d.visible = k > 0.01; });
      steam.forEach((d) => { const ph = (t * 0.22 + d.ph) % 1; d.p = [0.62 + Math.sin(ph * 9 + d.ph * 20) * 0.012, 0.84 + ph * 0.2, -0.5]; const sc = 0.012 * (1 - ph * 0.7); d.s = [sc, sc, sc]; });
      holos.forEach((h, i) => {
        const a = t * 0.35 + i * 2.1, r = 1.05;
        h.p = [0.9 + Math.cos(a) * 0.2, 1.22 + i * 0.27 + Math.sin(t * 0.9 + i) * 0.04, -0.55 + Math.sin(a) * 0.4 - i * 0.08];
        h.r = [0, -0.6 - Math.cos(a) * 0.25, 0]; h.visible = k > 0.01;
      });
      dust.forEach((d) => { d.fx[1] += d.fx[3] * dt; if (d.fx[1] > 2.7) d.fx[1] = 0.1; d.p = [d.fx[0] + Math.sin(t * 0.5 + d.fx[3] * 30) * 0.08, d.fx[1], d.fx[2]]; d.visible = k > 0.01; });
      const yaw = s.yaw;
      swivel.r = [0, yaw + Math.sin(t * 0.5) * 0.03 * (1 - s.type), 0];
      const breathe = Math.sin(t * 1.6) * 0.006;
      chest.s = [0.245 + breathe * 0.3, 0.34 + breathe * 1.2, 0.165 + breathe * 0.5];
      torso.r = [0.1 * s.type + Math.sin(t * 0.7) * 0.01, 0, 0];
      // head look
      const ly = s.look[0] * s.lookW, lp = s.look[1] * s.lookW;
      head.r = [lp + 0.08 * s.type + Math.sin(t * 3.1) * 0.012 * s.type, ly * 0.9, ly * -0.05];
      eyes.forEach((e) => { e.pup.p = [ly * 0.0075, -lp * 0.005, 0.013]; });
      // blink
      if (t > nextBlink) { st.blink = 0.14; nextBlink = t + 2.2 + Math.random() * 3; }
      if (st.blink > 0) st.blink -= dt;
      const bk = st.blink > 0 ? 0.08 : 1;
      eyes.forEach((e) => { e.g.s = [1, bk, 1]; });

      // arms
      const lean = torso.r[0], ch = Math.cos(lean), sh = Math.sin(lean);
      arms.forEach((a) => {
        const sx = a.s;
        const S = [sx * 0.255, 0.54 + 0.6 * ch, 0.04 + 0.6 * sh];
        const rest = [sx * 0.2, 0.67, 0.3];
        const tap = Math.sin(t * 13 + (sx > 0 ? 0 : 1.9)) * 0.007 + Math.sin(t * 7.3 + sx) * 0.004;
        const key = [sx * 0.11 + (sx > 0 ? 0.04 : -0.01), 0.74 + 0.0 + tap, 0.12 + 0.43 - 0.012];
        // keyboard target expressed in swivel-local space (swivel faces desk when type=1)
        const kbLocal = [-(-0.02 + sx * 0.09) * -1, 0.805 + tap, 0.12 + 0.4 - 0.02];
        let target = V.lerp(rest, [sx * 0.1 + (sx > 0 ? 0.05 : -0.02), 0.815 + tap, 0.5], s.type);
        let pole = [sx * 0.7, -1, -0.5];
        if (sx > 0 && s.wave > 0.001) {
          const wv = [0.34 + Math.sin(t * 7) * 0.075, 1.47 + Math.sin(t * 3.5) * 0.02, 0.26];
          target = V.lerp(target, wv, s.wave); pole = V.lerp(pole, [1, -0.55, -0.1], s.wave);
        }
        const r = ik(S, target, 0.3, 0.29, pole);
        limb(a.up, S, r.E, 0.052); limb(a.fo, r.E, r.T, 0.044);
        a.el.p = r.E; a.el.s = [0.054, 0.054, 0.054];
        a.hand.p = V.add(r.T, [0, -0.004, 0.02]); a.hand.s = [0.04, 0.026, 0.052];
        limb(a.cuff, V.lerp(r.E, r.T, 0.93), r.T, 0.047);
      });
    }

    function updateScreen(t) { paintScreen(sctx, t); R.updateTexture(screenTex, screenCv); led.mat = (Math.floor(t * 2) % 2) ? M.ledR : M.chip; }
    return { root, update, updateScreen, swivel, head, eyes, st, desk };
  }

  global.buildCharacter = build;
})(window);
