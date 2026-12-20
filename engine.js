"use strict";
/* Tiny WebGL engine: primitives, scene graph, one lit shader. No dependencies. */
(function (global) {
  const V = {
    add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
    sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
    dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    len: (a) => Math.hypot(a[0], a[1], a[2]),
    norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
    lerp: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
  };

  const M4 = {
    mul(a, b) {
      const o = new Float32Array(16);
      for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
        let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
        o[c * 4 + r] = s;
      }
      return o;
    },
    persp(fov, asp, n, f) {
      const t = 1 / Math.tan(fov / 2), o = new Float32Array(16);
      o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f);
      return o;
    },
    ortho(l, r, b, t, n, f) {
      const o = new Float32Array(16);
      o[0] = 2 / (r - l); o[5] = 2 / (t - b); o[10] = -2 / (f - n);
      o[12] = -(r + l) / (r - l); o[13] = -(t + b) / (t - b); o[14] = -(f + n) / (f - n); o[15] = 1;
      return o;
    },
    lookAt(e, c, u) {
      const z = V.norm(V.sub(e, c)), x = V.norm(V.cross(u, z)), y = V.cross(z, x);
      return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -V.dot(x, e), -V.dot(y, e), -V.dot(z, e), 1]);
    },
    trs(p, r, s) {
      const cx = Math.cos(r[0]), sx = Math.sin(r[0]), cy = Math.cos(r[1]), sy = Math.sin(r[1]), cz = Math.cos(r[2]), sz = Math.sin(r[2]);
      const R = [
        [cy * cz + sy * sx * sz, -cy * sz + sy * sx * cz, sy * cx],
        [cx * sz, cx * cz, -sx],
        [-sy * cz + cy * sx * sz, sy * sz + cy * sx * cz, cy * cx]
      ];
      const o = new Float32Array(16);
      for (let c = 0; c < 3; c++) for (let rr = 0; rr < 3; rr++) o[c * 4 + rr] = R[rr][c] * s[c];
      o[12] = p[0]; o[13] = p[1]; o[14] = p[2]; o[15] = 1;
      return o;
    },
    normalMat(m) {
      const c0 = [m[0], m[1], m[2]], c1 = [m[4], m[5], m[6]], c2 = [m[8], m[9], m[10]];
      const a = V.cross(c1, c2), b = V.cross(c2, c0), c = V.cross(c0, c1);
      const det = V.dot(c0, a) || 1;
      return new Float32Array([a[0] / det, a[1] / det, a[2] / det, b[0] / det, b[1] / det, b[2] / det, c[0] / det, c[1] / det, c[2] / det]);
    }
  };

  /* ---------- geometry ---------- */
  const C = (w, e) => { const c = Math.cos(w); return Math.sign(c) * Math.pow(Math.abs(c), e); };
  const S = (w, e) => { const s = Math.sin(w); return Math.sign(s) * Math.pow(Math.abs(s), e); };

  function finish(pos, nor, uv, idx) {
    // make winding agree with normals
    if (idx.length >= 3) {
      let flip = 0, tot = 0;
      for (let t = 0; t < idx.length; t += 3) {
        const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
        const e1 = [pos[b] - pos[a], pos[b + 1] - pos[a + 1], pos[b + 2] - pos[a + 2]];
        const e2 = [pos[c] - pos[a], pos[c + 1] - pos[a + 1], pos[c + 2] - pos[a + 2]];
        const n = V.cross(e1, e2);
        if (V.len(n) < 1e-9) continue;
        tot++; if (V.dot(n, [nor[a], nor[a + 1], nor[a + 2]]) < 0) flip++;
      }
      if (flip > tot / 2) for (let t = 0; t < idx.length; t += 3) { const x = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = x; }
    }
    return { pos: new Float32Array(pos), nor: new Float32Array(nor), uv: new Float32Array(uv), idx: new Uint16Array(idx) };
  }

  function superellipsoid(o = {}) {
    const e1 = o.e1 ?? 1, e2 = o.e2 ?? 1, nu = o.nu ?? 40, nv = o.nv ?? 24;
    const v0 = o.v0 ?? -Math.PI / 2, v1 = o.v1 ?? Math.PI / 2, u0 = o.u0 ?? 0, u1 = o.u1 ?? Math.PI * 2;
    const pos = [], nor = [], uv = [], idx = [];
    for (let j = 0; j <= nv; j++) {
      const t = j / nv, v = v0 + (v1 - v0) * t;
      for (let i = 0; i <= nu; i++) {
        const s = i / nu, u = u0 + (u1 - u0) * s;
        pos.push(C(v, e1) * C(u, e2), S(v, e1), -C(v, e1) * S(u, e2));
        const n = V.norm([C(v, 2 - e1) * C(u, 2 - e2), S(v, 2 - e1), -C(v, 2 - e1) * S(u, 2 - e2)]);
        nor.push(n[0], n[1], n[2]);
        uv.push(s, t);
      }
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
    return finish(pos, nor, uv, idx);
  }

  function cylinder(seg = 28) {
    const pos = [], nor = [], uv = [], idx = [];
    for (let i = 0; i <= seg; i++) {
      const a = i / seg * Math.PI * 2, x = Math.cos(a), z = Math.sin(a);
      pos.push(x, -0.5, z, x, 0.5, z); nor.push(x, 0, z, x, 0, z); uv.push(i / seg, 0, i / seg, 1);
    }
    for (let i = 0; i < seg; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    for (const y of [-0.5, 0.5]) {
      const base = pos.length / 3; pos.push(0, y, 0); nor.push(0, Math.sign(y), 0); uv.push(0.5, 0.5);
      for (let i = 0; i <= seg; i++) {
        const a = i / seg * Math.PI * 2; pos.push(Math.cos(a), y, Math.sin(a)); nor.push(0, Math.sign(y), 0); uv.push(0.5 + Math.cos(a) / 2, 0.5 + Math.sin(a) / 2);
      }
      for (let i = 0; i < seg; i++) idx.push(base, base + 1 + i, base + 2 + i);
    }
    return finish(pos, nor, uv, idx);
  }

  function box() {
    const pos = [], nor = [], uv = [], idx = [];
    const faces = [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 1, 0], [0, 0, -1]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [0, 0, -1], [1, 0, 0]], [[0, 0, 1], [0, 1, 0], [-1, 0, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]]];
    faces.forEach(([n, up, rt]) => {
      const b = pos.length / 3;
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, c]) => {
        pos.push(n[0] * .5 + rt[0] * a * .5 + up[0] * c * .5, n[1] * .5 + rt[1] * a * .5 + up[1] * c * .5, n[2] * .5 + rt[2] * a * .5 + up[2] * c * .5);
        nor.push(n[0], n[1], n[2]); uv.push((a + 1) / 2, (c + 1) / 2);
      });
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    });
    return finish(pos, nor, uv, idx);
  }

  function quad() {
    return finish([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], [0, 0, 1, 0, 1, 1, 0, 1], [0, 1, 2, 0, 2, 3]);
  }

  function torusKnot(o = {}) {
    const p = o.p ?? 2, q = o.q ?? 3, seg = o.seg ?? 180, rad = o.rad ?? 16, R = o.R ?? 1, r = o.r ?? 0.27;
    const pos = [], nor = [], uv = [], idx = [];
    const calc = (u) => { const qp = q / p * u, cs = Math.cos(qp); return [R * (2 + cs) * 0.5 * Math.cos(u), R * (2 + cs) * 0.5 * Math.sin(u), R * Math.sin(qp) * 0.5]; };
    for (let i = 0; i <= seg; i++) {
      const u = i / seg * p * Math.PI * 2, P1 = calc(u), P2 = calc(u + 0.01);
      const T = V.sub(P2, P1); let N = V.add(P2, P1), B = V.cross(T, N); N = V.cross(B, T); B = V.norm(B); N = V.norm(N);
      for (let j = 0; j <= rad; j++) {
        const v = j / rad * Math.PI * 2, cx = -r * Math.cos(v), cy = r * Math.sin(v);
        const x = P1[0] + cx * N[0] + cy * B[0], y = P1[1] + cx * N[1] + cy * B[1], z = P1[2] + cx * N[2] + cy * B[2];
        pos.push(x, y, z); const n = V.norm([x - P1[0], y - P1[1], z - P1[2]]); nor.push(n[0], n[1], n[2]); uv.push(i / seg, j / rad);
      }
    }
    for (let i = 0; i < seg; i++) for (let j = 0; j < rad; j++) { const a = i * (rad + 1) + j, b = a + 1, c = a + rad + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    return finish(pos, nor, uv, idx);
  }

  /* ---------- scene ---------- */
  class Node {
    constructor(o = {}) {
      this.geo = o.geo || null; this.mat = o.mat || null;
      this.p = o.p || [0, 0, 0]; this.r = o.r || [0, 0, 0];
      this.s = typeof o.s === "number" ? [o.s, o.s, o.s] : (o.s || [1, 1, 1]);
      this.kids = []; this.visible = true; this.world = null;
    }
    add(...n) { n.forEach((k) => this.kids.push(k)); return this; }
    update(pm) {
      const l = M4.trs(this.p, this.r, this.s);
      this.world = pm ? M4.mul(pm, l) : l;
      for (const k of this.kids) k.update(this.world);
    }
  }

  /* cylinder-based limb between two points (cylinder is unit height along Y) */
  function limb(node, a, b, radius) {
    const d = V.sub(b, a), len = V.len(d) || 1e-4, n = V.mul(d, 1 / len);
    node.p = V.mul(V.add(a, b), 0.5);
    node.r = [Math.acos(Math.max(-1, Math.min(1, n[1]))), Math.atan2(n[0], n[2]), 0];
    node.s = [radius, len, radius];
  }

  const lin = (hex) => {
    const n = parseInt(hex.replace("#", ""), 16);
    return [Math.pow((n >> 16 & 255) / 255, 2.2), Math.pow((n >> 8 & 255) / 255, 2.2), Math.pow((n & 255) / 255, 2.2)];
  };
  function mat(hex, o = {}) {
    return Object.assign({ color: lin(hex), spec: 0.1, shin: 24, rim: 0.3, emis: [0, 0, 0], emisStr: 0, tex: null, unlit: false, alpha: 1, under: false, blend: false }, o);
  }

  const VS = `attribute vec3 aPos;attribute vec3 aNor;attribute vec2 aUv;
uniform mat4 uModel;uniform mat4 uVP;uniform mat3 uNM;
varying vec3 vN;varying vec3 vW;varying vec2 vUv;varying vec4 vSh;uniform mat4 uLVP;
void main(){vec4 w=uModel*vec4(aPos,1.0);vW=w.xyz;vN=uNM*aNor;vUv=aUv;vSh=uLVP*w;gl_Position=uVP*w;}`;
  const FS = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec3 vN;varying vec3 vW;varying vec2 vUv;varying vec4 vSh;
uniform sampler2D uShadow;uniform float uShadowOn;uniform float uCatcher;uniform float uTexel;
uniform vec3 uColor;uniform vec3 uEmis;uniform float uEmisStr;uniform vec3 uCam;
uniform vec3 uKeyDir;uniform vec3 uKeyCol;uniform vec3 uFillDir;uniform vec3 uFillCol;
uniform vec3 uSky;uniform vec3 uGround;uniform vec3 uRimCol;uniform vec3 uRimDir;
uniform vec3 uPtPos;uniform vec3 uPtCol;
uniform float uAdd;uniform float uSpec;uniform float uShin;uniform float uRim;uniform float uUseTex;uniform float uUnlit;uniform float uAlpha;uniform float uTexEmis;
uniform sampler2D uTex;
float shadowAt(float nl){
  if(uShadowOn<0.5)return 1.0;
  vec3 p=vSh.xyz/vSh.w*0.5+0.5;
  if(p.x<0.0||p.x>1.0||p.y<0.0||p.y>1.0||p.z>1.0)return 1.0;
  float bias=max(0.011*(1.0-nl),0.0045);float s=0.0;
  for(int i=-1;i<=1;i++){for(int j=-1;j<=1;j++){
    float d=texture2D(uShadow,p.xy+vec2(float(i),float(j))*uTexel*1.5).r;
    s+=(p.z-bias>d)?0.0:1.0;}}
  return s/9.0;
}
void main(){
  vec4 tx=vec4(1.0);
  if(uUseTex>0.5){tx=texture2D(uTex,vUv);tx.rgb=pow(tx.rgb,vec3(2.2));}
  if(uCatcher>0.5){gl_FragColor=vec4(0.0,0.0,0.0,(1.0-shadowAt(1.0))*0.62*tx.a);return;}
  if(uUnlit>0.5){float ua=tx.a*uAlpha;if(uAdd>0.5){gl_FragColor=vec4(pow(uColor*tx.rgb,vec3(1.0/2.2))*ua,0.0);return;}gl_FragColor=vec4(pow(uColor*tx.rgb,vec3(1.0/2.2))*ua,ua);return;}
  vec3 N=normalize(vN);vec3 V=normalize(uCam-vW);
  vec3 base=uColor*tx.rgb;
  float h=N.y*0.5+0.5;vec3 amb=mix(uGround,uSky,h);
  float nl=clamp((dot(N,uKeyDir)+0.25)/1.25,0.0,1.0);
  float nf=clamp((dot(N,uFillDir)+0.25)/1.25,0.0,1.0);
  float sh=shadowAt(nl);
  vec3 col=base*(amb+uKeyCol*nl*sh+uFillCol*nf);
  vec3 L=uPtPos-vW;float d=length(L);L/=d;
  col+=base*uPtCol*max(dot(N,L),0.0)/(1.0+d*d*1.4)*2.2;
  vec3 Hh=normalize(uKeyDir+V);col+=uKeyCol*pow(max(dot(N,Hh),0.0),uShin)*uSpec*sh;
  float fr=pow(1.0-max(dot(N,V),0.0),3.0);
  col+=uRimCol*fr*uRim*(0.35+0.65*max(dot(N,uRimDir),0.0));
  if(uTexEmis>0.5)col+=tx.rgb*uEmisStr;else col+=uEmis*uEmisStr;
  float fa=uAlpha*tx.a;gl_FragColor=vec4(pow(col,vec3(1.0/2.2))*fa,fa);
}`;

  class Renderer {
    constructor(canvas, opts = {}) {
      const gl = canvas.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "high-performance" }) ||
        canvas.getContext("experimental-webgl");
      if (!gl) throw new Error("WebGL unavailable");
      this.gl = gl; this.canvas = canvas;
      const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
      const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
      gl.useProgram(pr); this.pr = pr;
      this.u = {}; const n = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(pr, i); this.u[a.name] = gl.getUniformLocation(pr, a.name); }
      this.a = { pos: gl.getAttribLocation(pr, "aPos"), nor: gl.getAttribLocation(pr, "aNor"), uv: gl.getAttribLocation(pr, "aUv") };
      gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      this.light = {
        keyDir: V.norm([0.5, 0.8, 0.7]), keyCol: [1.05, 1.0, 0.95], fillDir: V.norm([-0.8, 0.2, 0.5]), fillCol: [0.16, 0.2, 0.35],
        sky: [0.2, 0.22, 0.3], ground: [0.05, 0.05, 0.08], rimCol: [0.45, 0.4, 1.0], rimDir: V.norm([-0.4, 0.4, -0.8]), ptPos: [0, 1, -1], ptCol: [0, 0, 0]
      };
      this.white = this.texture(null);
      this.shadow = { on: false, res: 2048, center: [0, 0.8, -0.3], radius: 3.0 };
      if (opts.shadows) this.initShadow();
    }
    initShadow() {
      const gl = this.gl, ext = gl.getExtension("WEBGL_depth_texture");
      if (!ext) return;
      const res = this.shadow.res;
      const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
      const pr = gl.createProgram();
      gl.attachShader(pr, sh(gl.VERTEX_SHADER, "attribute vec3 aPos;uniform mat4 uModel;uniform mat4 uLVP;void main(){gl_Position=uLVP*uModel*vec4(aPos,1.0);}"));
      gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, "precision mediump float;void main(){gl_FragColor=vec4(1.0);}"));
      gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
      const dt = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, dt);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT, res, res, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
      [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
      const ct = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, ct);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, res, res, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, ct, 0);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, dt, 0);
      const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      if (!ok) return;
      Object.assign(this.shadow, { on: true, fb, dt, pr, uModel: gl.getUniformLocation(pr, "uModel"), uLVP: gl.getUniformLocation(pr, "uLVP"), aPos: gl.getAttribLocation(pr, "aPos") });
    }
    geometry(g) {
      const gl = this.gl, mk = (t, d) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, gl.STATIC_DRAW); return b; };
      return { p: mk(gl.ARRAY_BUFFER, g.pos), n: mk(gl.ARRAY_BUFFER, g.nor), t: mk(gl.ARRAY_BUFFER, g.uv), i: mk(gl.ELEMENT_ARRAY_BUFFER, g.idx), count: g.idx.length };
    }
    texture(canvas, opts = {}) {
      const gl = this.gl, t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      if (canvas) {
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
        const pot = (n) => (n & (n - 1)) === 0;
        if (opts.mip && pot(canvas.width) && pot(canvas.height)) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
        else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      } else {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      }
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    }
    updateTexture(tex, canvas) {
      const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    }
    resize(dprCap = 2) {
      const c = this.canvas, d = Math.min(window.devicePixelRatio || 1, dprCap);
      const w = Math.max(1, Math.floor(c.clientWidth * d)), h = Math.max(1, Math.floor(c.clientHeight * d));
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      this.gl.viewport(0, 0, w, h);
      return w / h;
    }
    render(root, cam) {
      const gl = this.gl, u = this.u, L = this.light;
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const asp = this.canvas.width / this.canvas.height;
      const P = M4.persp(cam.fov * Math.PI / 180, asp, cam.near || 0.1, cam.far || 100);
      const sx = cam.sx || 0, sy = cam.sy || 0;
      if (sx || sy) for (let c = 0; c < 4; c++) { P[c * 4] += sx * P[c * 4 + 3]; P[c * 4 + 1] += sy * P[c * 4 + 3]; }
      const VP = M4.mul(P, M4.lookAt(cam.pos, cam.target, [0, 1, 0]));
      root.update(null);
      const list = []; (function walk(n) { if (!n.visible) return; if (n.geo && n.mat) list.push(n); n.kids.forEach(walk); })(root);
      let LVP = new Float32Array(16);
      const SH = this.shadow;
      if (SH.on) {
        const c = SH.center, r = SH.radius, ld = L.keyDir;
        const eye = [c[0] + ld[0] * 9, c[1] + ld[1] * 9, c[2] + ld[2] * 9];
        LVP = M4.mul(M4.ortho(-r, r, -r, r, 0.5, 20), M4.lookAt(eye, c, [0, 1, 0]));
        gl.bindFramebuffer(gl.FRAMEBUFFER, SH.fb); gl.viewport(0, 0, SH.res, SH.res);
        gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.useProgram(SH.pr); gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT);
        gl.uniformMatrix4fv(SH.uLVP, false, LVP);
        gl.enableVertexAttribArray(SH.aPos);
        list.forEach((n) => {
          const m = n.mat; if (m.under || m.blend || m.unlit || m.noShadow || m.catcher) return;
          gl.uniformMatrix4fv(SH.uModel, false, n.world);
          gl.bindBuffer(gl.ARRAY_BUFFER, n.geo.p); gl.vertexAttribPointer(SH.aPos, 3, gl.FLOAT, false, 0, 0);
          gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, n.geo.i); gl.drawElements(gl.TRIANGLES, n.geo.count, gl.UNSIGNED_SHORT, 0);
        });
        gl.cullFace(gl.BACK); gl.enable(gl.BLEND);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.canvas.width, this.canvas.height);
        gl.useProgram(this.pr);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, SH.dt); gl.activeTexture(gl.TEXTURE0);
      }
      gl.uniform1i(u.uShadow, 1); gl.uniform1f(u.uShadowOn, SH.on ? 1 : 0); gl.uniform1f(u.uTexel, 1 / SH.res);
      gl.uniformMatrix4fv(u.uLVP, false, LVP);
      gl.uniformMatrix4fv(u.uVP, false, VP);
      gl.uniform3fv(u.uCam, cam.pos);
      gl.uniform3fv(u.uKeyDir, L.keyDir); gl.uniform3fv(u.uKeyCol, L.keyCol); gl.uniform3fv(u.uFillDir, L.fillDir); gl.uniform3fv(u.uFillCol, L.fillCol);
      gl.uniform3fv(u.uSky, L.sky); gl.uniform3fv(u.uGround, L.ground); gl.uniform3fv(u.uRimCol, L.rimCol); gl.uniform3fv(u.uRimDir, L.rimDir);
      gl.uniform3fv(u.uPtPos, L.ptPos); gl.uniform3fv(u.uPtCol, L.ptCol);
      gl.uniform1i(u.uTex, 0);
      const draw = (n, mask) => {
        const m = n.mat, g = n.geo;
        gl.depthMask(mask);
        gl.uniformMatrix4fv(u.uModel, false, n.world);
        gl.uniformMatrix3fv(u.uNM, false, M4.normalMat(n.world));
        gl.uniform3fv(u.uColor, m.color); gl.uniform3fv(u.uEmis, m.emis); gl.uniform1f(u.uEmisStr, m.emisStr);
        gl.uniform1f(u.uSpec, m.spec); gl.uniform1f(u.uShin, m.shin); gl.uniform1f(u.uRim, m.rim);
        gl.uniform1f(u.uUseTex, m.tex ? 1 : 0); gl.uniform1f(u.uUnlit, m.unlit ? 1 : 0); gl.uniform1f(u.uAlpha, m.alpha); gl.uniform1f(u.uTexEmis, m.texEmis ? 1 : 0); gl.uniform1f(u.uCatcher, m.catcher ? 1 : 0); gl.uniform1f(u.uAdd, m.additive ? 1 : 0);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, m.tex || this.white);
        if (m.doubleSided) gl.disable(gl.CULL_FACE); else gl.enable(gl.CULL_FACE);
        gl.bindBuffer(gl.ARRAY_BUFFER, g.p); gl.enableVertexAttribArray(this.a.pos); gl.vertexAttribPointer(this.a.pos, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, g.n); gl.enableVertexAttribArray(this.a.nor); gl.vertexAttribPointer(this.a.nor, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, g.t); gl.enableVertexAttribArray(this.a.uv); gl.vertexAttribPointer(this.a.uv, 2, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.i);
        gl.drawElements(gl.TRIANGLES, g.count, gl.UNSIGNED_SHORT, 0);
      };
      list.filter((n) => n.mat.under).forEach((n) => draw(n, false));
      list.filter((n) => !n.mat.under && !n.mat.blend).forEach((n) => draw(n, true));
      list.filter((n) => n.mat.blend).forEach((n) => draw(n, false));
      gl.depthMask(true);
    }
  }

  global.GX = { V, M4, Node, Renderer, limb, mat, lin, geo: { superellipsoid, cylinder, box, quad, torusKnot } };
})(window);
