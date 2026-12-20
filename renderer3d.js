// renderer3d.js — Zero-dependency WebGL 3D Toon / Diorama Engine (Let's Go inspired)

(function (global) {
  'use strict';

  const { Mat4, clamp } = global.Math3D;

  const PRECISION_HDR = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
  `;

  // -------- Skybox Dome Shader --------
  const SKY_VS = PRECISION_HDR + `
    attribute vec3 aPos;
    uniform mat4 uProj;
    uniform mat4 uViewRot;
    varying vec3 vDir;
    void main() {
      vDir = normalize(aPos);
      vec4 clip = uProj * uViewRot * vec4(aPos, 1.0);
      gl_Position = clip.xyww;
    }
  `;

  const SKY_FS = PRECISION_HDR + `
    varying vec3 vDir;
    uniform vec3 uSkyTop;
    uniform vec3 uSkyHorizon;
    uniform vec3 uSkyGround;
    uniform vec3 uSunDir;
    uniform vec3 uSunColor;
    uniform float uTime;
    uniform float uAurora;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
    }
    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
                 mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
    }

    void main() {
      vec3 d = normalize(vDir);
      float h = d.y;
      vec3 col = mix(uSkyHorizon, uSkyTop, pow(clamp(h, 0.0, 1.0), 0.65));
      if (h < 0.0) {
        col = mix(uSkyHorizon, uSkyGround, clamp(-h * 3.0, 0.0, 1.0));
      }

      // Stylized fluffy clouds
      if (h > 0.04) {
        vec2 uv = d.xz / (h + 0.25) * 1.4 + vec2(uTime * 0.015, uTime * 0.007);
        float c1 = noise(uv * 2.2);
        float c2 = noise(uv * 4.5 + vec2(3.1, 1.7));
        float cloud = smoothstep(0.54, 0.72, c1 * 0.65 + c2 * 0.35) * smoothstep(0.04, 0.22, h);
        col = mix(col, vec3(1.0, 0.99, 0.97), cloud * 0.72);
      }

      // Optional aurora ribbons for Frostfjord
      if (uAurora > 0.01 && h > 0.05) {
        float wave = sin(d.x * 5.0 + uTime * 0.45) * 0.14 + cos(d.z * 4.0 - uTime * 0.3) * 0.1;
        float band = exp(-pow((h - 0.36 - wave) * 7.5, 2.0));
        vec3 aurCol = mix(vec3(0.28, 0.98, 0.76), vec3(0.55, 0.65, 1.0), sin(d.x * 3.0 + uTime * 0.4) * 0.5 + 0.5);
        col += aurCol * band * uAurora * 0.55;
      }

      // Bright sunny disc + soft warm halo
      float sunAmt = max(dot(d, normalize(uSunDir)), 0.0);
      col += uSunColor * pow(sunAmt, 12.0) * 0.28;
      col += vec3(1.0, 0.98, 0.88) * smoothstep(0.9955, 0.9982, sunAmt) * 0.95;

      gl_FragColor = vec4(col, 1.0);
    }
  `;

  // -------- Main Stylized Toon / Cel Shader (Let's Go Nintendo-toy vibe) --------
  const TOON_VS = PRECISION_HDR + `
    attribute vec3 aPos;
    attribute vec3 aNormal;
    attribute vec3 aColor;

    uniform mat4 uModel;
    uniform mat4 uViewProj;

    varying vec3 vWorldPos;
    varying vec3 vNormal;
    varying vec3 vColor;

    void main() {
      vec4 wp = uModel * vec4(aPos, 1.0);
      vWorldPos = wp.xyz;
      // Normal transform supporting uniform & non-uniform scale cleanly enough for stylized models
      vNormal = normalize(mat3(uModel[0].xyz, uModel[1].xyz, uModel[2].xyz) * aNormal);
      vColor = aColor;
      gl_Position = uViewProj * wp;
    }
  `;

  const TOON_FS = PRECISION_HDR + `
    varying vec3 vWorldPos;
    varying vec3 vNormal;
    varying vec3 vColor;

    uniform vec3 uCamPos;
    uniform vec3 uSunDir;
    uniform vec3 uSunColor;
    uniform vec3 uSkyAmbient;
    uniform vec3 uGroundAmbient;
    uniform vec3 uFogColor;
    uniform float uFogStart;
    uniform float uFogEnd;
    uniform vec3 uTint;
    uniform float uEmissive;
    uniform float uRimStrength;
    uniform float uAlpha;

    void main() {
      vec3 N = normalize(vNormal);
      vec3 L = normalize(uSunDir);
      vec3 V = normalize(uCamPos - vWorldPos);

      float ndotl = dot(N, L);
      // Soft two-step cel shading ramp (crisp toy look, never harsh black shadows)
      float ramp = smoothstep(-0.08, 0.14, ndotl) * 0.55 + smoothstep(0.45, 0.72, ndotl) * 0.45;
      float hemi = N.y * 0.5 + 0.5;
      vec3 ambient = mix(uGroundAmbient, uSkyAmbient, hemi);

      vec3 baseCol = vColor * uTint;
      vec3 lit = baseCol * (ambient * 0.62 + uSunColor * (0.28 + ramp * 0.72));

      // Subtle glossy toy specular highlight
      vec3 H = normalize(L + V);
      float spec = pow(max(dot(N, H), 0.0), 28.0);
      lit += uSunColor * smoothstep(0.38, 0.65, spec) * 0.16;

      // Soft warm/sky Fresnel rim light for lively silhouette pop
      float rim = pow(1.0 - max(dot(N, V), 0.0), 3.0);
      lit += mix(uSkyAmbient, vec3(1.0, 0.99, 0.94), 0.5) * rim * uRimStrength;

      // Emissive boost (for glowing eyes, portals, fire tails, crystals)
      lit = mix(lit, baseCol * 1.25, uEmissive);

      // Gentle pastel atmospheric distance fog
      float dist = length(uCamPos - vWorldPos);
      float fogF = clamp((dist - uFogStart) / max(1.0, (uFogEnd - uFogStart)), 0.0, 1.0);
      fogF = fogF * fogF * 0.72;
      vec3 finalCol = mix(lit, uFogColor, fogF);

      gl_FragColor = vec4(finalCol, uAlpha);
    }
  `;

  // -------- Stylized Animated Water Shader --------
  const WATER_VS = PRECISION_HDR + `
    attribute vec3 aPos;
    attribute vec3 aNormal;
    attribute vec3 aColor;
    uniform mat4 uModel;
    uniform mat4 uViewProj;
    uniform float uTime;
    varying vec3 vWorldPos;
    varying vec3 vColor;
    void main() {
      vec4 wp = uModel * vec4(aPos, 1.0);
      wp.y += sin(wp.x * 0.55 + uTime * 2.1) * 0.06 + cos(wp.z * 0.62 - uTime * 1.8) * 0.05;
      vWorldPos = wp.xyz;
      vColor = aColor;
      gl_Position = uViewProj * wp;
    }
  `;

  const WATER_FS = PRECISION_HDR + `
    varying vec3 vWorldPos;
    varying vec3 vColor;
    uniform vec3 uCamPos;
    uniform vec3 uFogColor;
    uniform float uFogStart;
    uniform float uFogEnd;
    uniform float uTime;
    void main() {
      float r1 = sin(vWorldPos.x * 1.4 + uTime * 2.2) * cos(vWorldPos.z * 1.3 - uTime * 1.7);
      float r2 = sin((vWorldPos.x + vWorldPos.z) * 2.1 - uTime * 2.8);
      float foam = smoothstep(0.62, 0.88, r1 * 0.55 + r2 * 0.45);
      vec3 col = mix(vColor, vec3(0.92, 0.99, 1.0), foam * 0.42);

      // Distance sparkle
      vec3 V = normalize(uCamPos - vWorldPos);
      float fres = pow(1.0 - max(V.y, 0.0), 2.5);
      col = mix(col, vec3(0.75, 0.94, 1.0), fres * 0.35);

      float dist = length(uCamPos - vWorldPos);
      float fogF = clamp((dist - uFogStart) / max(1.0, (uFogEnd - uFogStart)), 0.0, 1.0);
      col = mix(col, uFogColor, fogF * fogF * 0.72);
      gl_FragColor = vec4(col, 0.84);
    }
  `;

  // -------- Soft Particle / Billboard Glow Shader --------
  const PARTICLE_VS = PRECISION_HDR + `
    attribute vec3 aPos;
    attribute vec3 aColor;
    attribute float aSize;
    attribute float aAlpha;

    uniform mat4 uViewProj;
    uniform float uScale;

    varying vec3 vColor;
    varying float vAlpha;

    void main() {
      vec4 clip = uViewProj * vec4(aPos, 1.0);
      gl_Position = clip;
      gl_PointSize = clamp(aSize * uScale / max(0.5, clip.w), 2.0, 96.0);
      vColor = aColor;
      vAlpha = aAlpha;
    }
  `;

  const PARTICLE_FS = PRECISION_HDR + `
    varying vec3 vColor;
    varying float vAlpha;
    void main() {
      vec2 p = gl_PointCoord - vec2(0.5);
      float r = length(p);
      if (r > 0.5) discard;
      float soft = smoothstep(0.5, 0.08, r);
      vec3 col = mix(vColor, vec3(1.0), smoothstep(0.24, 0.0, r) * 0.55);
      gl_FragColor = vec4(col, soft * vAlpha);
    }
  `;

  // -------- Geometry Builder Utilities --------
  function createMeshBuilder() {
    const pos = [];
    const norm = [];
    const col = [];
    const idx = [];

    function pushVert(x, y, z, nx, ny, nz, c) {
      const i = pos.length / 3;
      pos.push(x, y, z);
      norm.push(nx, ny, nz);
      col.push(c[0], c[1], c[2]);
      return i;
    }

    function addTri(a, b, c) {
      idx.push(a, b, c);
    }

    function addBox(cx, cy, cz, sx, sy, sz, color, rx = 0, ry = 0, rz = 0) {
      const hx = sx * 0.5, hy = sy * 0.5, hz = sz * 0.5;
      const m = Mat4.fromTRS(cx, cy, cz, rx, ry, rz, 1, 1, 1);
      const xform = (x, y, z) => [
        m[0] * x + m[4] * y + m[8] * z + m[12],
        m[1] * x + m[5] * y + m[9] * z + m[13],
        m[2] * x + m[6] * y + m[10] * z + m[14]
      ];
      const xnorm = (x, y, z) => {
        const nx = m[0] * x + m[4] * y + m[8] * z;
        const ny = m[1] * x + m[5] * y + m[9] * z;
        const nz = m[2] * x + m[6] * y + m[10] * z;
        const l = Math.hypot(nx, ny, nz) || 1;
        return [nx / l, ny / l, nz / l];
      };
      const faces = [
        { n: [0, 0, 1], v: [[-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz]] },
        { n: [0, 0, -1], v: [[hx, -hy, -hz], [-hx, -hy, -hz], [-hx, hy, -hz], [hx, hy, -hz]] },
        { n: [0, 1, 0], v: [[-hx, hy, hz], [hx, hy, hz], [hx, hy, -hz], [-hx, hy, -hz]] },
        { n: [0, -1, 0], v: [[-hx, -hy, -hz], [hx, -hy, -hz], [hx, -hy, hz], [-hx, -hy, hz]] },
        { n: [1, 0, 0], v: [[hx, -hy, hz], [hx, -hy, -hz], [hx, hy, -hz], [hx, hy, hz]] },
        { n: [-1, 0, 0], v: [[-hx, -hy, -hz], [-hx, -hy, hz], [-hx, hy, hz], [-hx, hy, -hz]] }
      ];
      for (const f of faces) {
        const n = xnorm(f.n[0], f.n[1], f.n[2]);
        const base = pos.length / 3;
        for (const v of f.v) {
          const p = xform(v[0], v[1], v[2]);
          pushVert(p[0], p[1], p[2], n[0], n[1], n[2], color);
        }
        addTri(base, base + 1, base + 2);
        addTri(base, base + 2, base + 3);
      }
    }

    function addSphere(cx, cy, cz, rx, ry, rz, color, segs = 12, rings = 9) {
      const base = pos.length / 3;
      for (let r = 0; r <= rings; r++) {
        const v = r / rings;
        const phi = v * Math.PI;
        const sp = Math.sin(phi);
        const cp = Math.cos(phi);
        for (let s = 0; s <= segs; s++) {
          const u = s / segs;
          const theta = u * Math.PI * 2;
          const ct = Math.cos(theta);
          const st = Math.sin(theta);
          const nx = sp * ct;
          const ny = cp;
          const nz = sp * st;
          const nl = Math.hypot(nx / (rx || 1), ny / (ry || 1), nz / (rz || 1)) || 1;
          pushVert(
            cx + nx * rx, cy + ny * ry, cz + nz * rz,
            (nx / (rx || 1)) / nl, (ny / (ry || 1)) / nl, (nz / (rz || 1)) / nl,
            color
          );
        }
      }
      const stride = segs + 1;
      for (let r = 0; r < rings; r++) {
        for (let s = 0; s < segs; s++) {
          const a = base + r * stride + s;
          const b = a + stride;
          addTri(a, a + 1, b);
          addTri(a + 1, b + 1, b);
        }
      }
    }

    function addCone(cx, cy, cz, rBot, rTop, h, color, segs = 10, rx = 0, ry = 0, rz = 0) {
      const m = Mat4.fromTRS(cx, cy, cz, rx, ry, rz, 1, 1, 1);
      const xform = (x, y, z) => [
        m[0] * x + m[4] * y + m[8] * z + m[12],
        m[1] * x + m[5] * y + m[9] * z + m[13],
        m[2] * x + m[6] * y + m[10] * z + m[14]
      ];
      const xnorm = (x, y, z) => {
        const nx = m[0] * x + m[4] * y + m[8] * z;
        const ny = m[1] * x + m[5] * y + m[9] * z;
        const nz = m[2] * x + m[6] * y + m[10] * z;
        const l = Math.hypot(nx, ny, nz) || 1;
        return [nx / l, ny / l, nz / l];
      };
      const halfH = h * 0.5;
      const slope = (rBot - rTop) / (h || 1);
      const base = pos.length / 3;
      for (let i = 0; i <= segs; i++) {
        const th = (i / segs) * Math.PI * 2;
        const ct = Math.cos(th), st = Math.sin(th);
        const n = xnorm(ct, slope, st);
        const pb = xform(ct * rBot, -halfH, st * rBot);
        const pt = xform(ct * rTop, halfH, st * rTop);
        pushVert(pb[0], pb[1], pb[2], n[0], n[1], n[2], color);
        pushVert(pt[0], pt[1], pt[2], n[0], n[1], n[2], color);
      }
      for (let i = 0; i < segs; i++) {
        const i0 = base + i * 2;
        addTri(i0, i0 + 1, i0 + 2);
        addTri(i0 + 1, i0 + 3, i0 + 2);
      }
      // Caps
      if (rTop > 0.001) {
        const nTop = xnorm(0, 1, 0);
        const centerTop = pushVert(...xform(0, halfH, 0), nTop[0], nTop[1], nTop[2], color);
        const ringStart = pos.length / 3;
        for (let i = 0; i <= segs; i++) {
          const th = (i / segs) * Math.PI * 2;
          pushVert(...xform(Math.cos(th) * rTop, halfH, Math.sin(th) * rTop), nTop[0], nTop[1], nTop[2], color);
        }
        for (let i = 0; i < segs; i++) addTri(centerTop, ringStart + i + 1, ringStart + i);
      }
      if (rBot > 0.001) {
        const nBot = xnorm(0, -1, 0);
        const centerBot = pushVert(...xform(0, -halfH, 0), nBot[0], nBot[1], nBot[2], color);
        const ringStart = pos.length / 3;
        for (let i = 0; i <= segs; i++) {
          const th = (i / segs) * Math.PI * 2;
          pushVert(...xform(Math.cos(th) * rBot, -halfH, Math.sin(th) * rBot), nBot[0], nBot[1], nBot[2], color);
        }
        for (let i = 0; i < segs; i++) addTri(centerBot, ringStart + i, ringStart + i + 1);
      }
    }

    function addDisc(cx, cy, cz, r, color, segs = 16) {
      const center = pushVert(cx, cy, cz, 0, 1, 0, color);
      const start = pos.length / 3;
      for (let i = 0; i <= segs; i++) {
        const th = (i / segs) * Math.PI * 2;
        pushVert(cx + Math.cos(th) * r, cy, cz + Math.sin(th) * r, 0, 1, 0, color);
      }
      for (let i = 0; i < segs; i++) {
        addTri(center, start + i + 1, start + i);
      }
    }

    function addQuad(p0, p1, p2, p3, color) {
      const ux = p1[0] - p0[0], uy = p1[1] - p0[1], uz = p1[2] - p0[2];
      const vx = p2[0] - p0[0], vy = p2[1] - p0[1], vz = p2[2] - p0[2];
      let nx = uy * vz - uz * vy;
      let ny = uz * vx - ux * vz;
      let nz = ux * vy - uy * vx;
      const l = Math.hypot(nx, ny, nz) || 1;
      nx /= l; ny /= l; nz /= l;
      const b = pos.length / 3;
      pushVert(p0[0], p0[1], p0[2], nx, ny, nz, color);
      pushVert(p1[0], p1[1], p1[2], nx, ny, nz, color);
      pushVert(p2[0], p2[1], p2[2], nx, ny, nz, color);
      pushVert(p3[0], p3[1], p3[2], nx, ny, nz, color);
      addTri(b, b + 1, b + 2);
      addTri(b, b + 2, b + 3);
    }

    return {
      pos, norm, col, idx,
      pushVert, addTri, addBox, addSphere, addCone, addDisc, addQuad,
      toData() {
        return {
          positions: new Float32Array(pos),
          normals: new Float32Array(norm),
          colors: new Float32Array(col),
          indices: pos.length / 3 > 65535 ? new Uint32Array(idx) : new Uint16Array(idx)
        };
      }
    };
  }

  class Renderer3D {
    constructor(canvas) {
      this.canvas = canvas;
      const gl = canvas.getContext('webgl', { antialias: true, alpha: false, powerPreference: 'high-performance' })
        || canvas.getContext('experimental-webgl');
      if (!gl) throw new Error('WebGL is not available in this browser.');
      this.gl = gl;
      this.uintExt = gl.getExtension('OES_element_index_uint');

      this.skyProg = this._createProgram(SKY_VS, SKY_FS);
      this.toonProg = this._createProgram(TOON_VS, TOON_FS);
      this.waterProg = this._createProgram(WATER_VS, WATER_FS);
      this.particleProg = this._createProgram(PARTICLE_VS, PARTICLE_FS);

      this.skyCube = this._buildSkyCube();
      this.shadowDisc = this.uploadMesh(this._buildShadowDisc());

      // Dynamic particle buffers
      this.maxParticles = 900;
      this.pPosData = new Float32Array(this.maxParticles * 3);
      this.pColData = new Float32Array(this.maxParticles * 3);
      this.pSizeData = new Float32Array(this.maxParticles);
      this.pAlphaData = new Float32Array(this.maxParticles);
      this.pPosBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.pPosBuf);
      gl.bufferData(gl.ARRAY_BUFFER, this.pPosData.byteLength, gl.DYNAMIC_DRAW);
      this.pColBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.pColBuf);
      gl.bufferData(gl.ARRAY_BUFFER, this.pColData.byteLength, gl.DYNAMIC_DRAW);
      this.pSizeBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.pSizeBuf);
      gl.bufferData(gl.ARRAY_BUFFER, this.pSizeData.byteLength, gl.DYNAMIC_DRAW);
      this.pAlphaBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.pAlphaBuf);
      gl.bufferData(gl.ARRAY_BUFFER, this.pAlphaData.byteLength, gl.DYNAMIC_DRAW);
      this._enabledAttribs = new Set();

      this.proj = Mat4.identity();
      this.view = Mat4.identity();
      this.viewProj = Mat4.identity();
      this.viewRot = Mat4.identity();
      this.camPos = [0, 12, 18];
      this.time = 0;

      // Current biome atmosphere defaults (bright sunny Let's Go palette)
      this.theme = {
        skyTop: [0.24, 0.62, 0.98],
        skyHorizon: [0.76, 0.92, 1.0],
        skyGround: [0.46, 0.72, 0.56],
        sunDir: [0.48, 0.82, 0.34],
        sunColor: [1.0, 0.96, 0.86],
        skyAmbient: [0.72, 0.86, 1.0],
        groundAmbient: [0.42, 0.54, 0.44],
        fogColor: [0.78, 0.92, 0.99],
        fogStart: 42,
        fogEnd: 128,
        aurora: 0.0
      };

      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.BACK);
      this.resize();
    }

    _compile(type, src) {
      const gl = this.gl;
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        const log = gl.getShaderInfoLog(sh);
        throw new Error('Shader compile error: ' + log);
      }
      return sh;
    }

    _createProgram(vsSrc, fsSrc) {
      const gl = this.gl;
      const p = gl.createProgram();
      gl.attachShader(p, this._compile(gl.VERTEX_SHADER, vsSrc));
      gl.attachShader(p, this._compile(gl.FRAGMENT_SHADER, fsSrc));
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
        throw new Error('Program link error: ' + gl.getProgramInfoLog(p));
      }
      return {
        program: p,
        a: {
          pos: gl.getAttribLocation(p, 'aPos'),
          normal: gl.getAttribLocation(p, 'aNormal'),
          color: gl.getAttribLocation(p, 'aColor'),
          size: gl.getAttribLocation(p, 'aSize'),
          alpha: gl.getAttribLocation(p, 'aAlpha')
        },
        u: {}
      };
    }

    _syncAttribs(locations) {
      const gl = this.gl;
      const wanted = new Set(locations.filter((loc) => loc >= 0));
      for (const idx of this._enabledAttribs) {
        if (!wanted.has(idx)) {
          gl.disableVertexAttribArray(idx);
          this._enabledAttribs.delete(idx);
        }
      }
      for (const idx of wanted) {
        if (!this._enabledAttribs.has(idx)) {
          gl.enableVertexAttribArray(idx);
          this._enabledAttribs.add(idx);
        }
      }
    }

    _u(progObj, name) {
      if (!(name in progObj.u)) {
        progObj.u[name] = this.gl.getUniformLocation(progObj.program, name);
      }
      return progObj.u[name];
    }

    _buildSkyCube() {
      const gl = this.gl;
      const v = new Float32Array([
        -1,-1, 1,  1,-1, 1,  1, 1, 1, -1, 1, 1,
        -1,-1,-1, -1, 1,-1,  1, 1,-1,  1,-1,-1,
        -1, 1,-1, -1, 1, 1,  1, 1, 1,  1, 1,-1,
        -1,-1,-1,  1,-1,-1,  1,-1, 1, -1,-1, 1,
         1,-1,-1,  1, 1,-1,  1, 1, 1,  1,-1, 1,
        -1,-1,-1, -1,-1, 1, -1, 1, 1, -1, 1,-1
      ]);
      const i = new Uint16Array([
        0,2,1, 0,3,2,  4,6,5, 4,7,6,
        8,10,9, 8,11,10, 12,14,13, 12,15,14,
        16,18,17, 16,19,18, 20,22,21, 20,23,22
      ]);
      const vb = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, vb);
      gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
      const ib = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, i, gl.STATIC_DRAW);
      return { vb, ib, count: i.length };
    }

    _buildShadowDisc() {
      const mb = createMeshBuilder();
      mb.addDisc(0, 0.03, 0, 1.0, [0.12, 0.18, 0.24], 18);
      return mb.toData();
    }

    uploadMesh(data) {
      const gl = this.gl;
      const posBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
      gl.bufferData(gl.ARRAY_BUFFER, data.positions, gl.STATIC_DRAW);

      const normBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, normBuf);
      gl.bufferData(gl.ARRAY_BUFFER, data.normals, gl.STATIC_DRAW);

      const colBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, colBuf);
      gl.bufferData(gl.ARRAY_BUFFER, data.colors, gl.STATIC_DRAW);

      const idxBuf = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
      const is32 = data.indices instanceof Uint32Array;
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, data.indices, gl.STATIC_DRAW);

      return {
        posBuf, normBuf, colBuf, idxBuf,
        count: data.indices.length,
        idxType: is32 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT
      };
    }

    deleteMesh(mesh) {
      if (!mesh) return;
      const gl = this.gl;
      gl.deleteBuffer(mesh.posBuf);
      gl.deleteBuffer(mesh.normBuf);
      gl.deleteBuffer(mesh.colBuf);
      gl.deleteBuffer(mesh.idxBuf);
    }

    setTheme(t) {
      this.theme = { ...this.theme, ...t };
    }

    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.floor(this.canvas.clientWidth * dpr));
      const h = Math.max(1, Math.floor(this.canvas.clientHeight * dpr));
      if (this.canvas.width !== w || this.canvas.height !== h) {
        this.canvas.width = w;
        this.canvas.height = h;
      }
      this.gl.viewport(0, 0, w, h);
      this.width = w;
      this.height = h;
      this.dpr = dpr;
    }

    beginFrame(eye, target, time, fovDeg = 46) {
      const gl = this.gl;
      this.time = time;
      this.camPos = [eye[0], eye[1], eye[2]];
      this.resize();

      const aspect = this.width / Math.max(1, this.height);
      Mat4.perspective((fovDeg * Math.PI) / 180, aspect, 0.25, 260, this.proj);
      Mat4.lookAt(eye, target, [0, 1, 0], this.view);
      Mat4.multiply(this.proj, this.view, this.viewProj);

      this.viewRot.set(this.view);
      this.viewRot[12] = 0; this.viewRot[13] = 0; this.viewRot[14] = 0;

      const fc = this.theme.fogColor;
      gl.clearColor(fc[0], fc[1], fc[2], 1.0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      // Draw sky dome
      gl.depthFunc(gl.LEQUAL);
      gl.disable(gl.CULL_FACE);
      gl.useProgram(this.skyProg.program);
      this._syncAttribs([this.skyProg.a.pos]);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.skyCube.vb);
      gl.vertexAttribPointer(this.skyProg.a.pos, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.skyCube.ib);
      gl.uniformMatrix4fv(this._u(this.skyProg, 'uProj'), false, this.proj);
      gl.uniformMatrix4fv(this._u(this.skyProg, 'uViewRot'), false, this.viewRot);
      gl.uniform3fv(this._u(this.skyProg, 'uSkyTop'), this.theme.skyTop);
      gl.uniform3fv(this._u(this.skyProg, 'uSkyHorizon'), this.theme.skyHorizon);
      gl.uniform3fv(this._u(this.skyProg, 'uSkyGround'), this.theme.skyGround);
      gl.uniform3fv(this._u(this.skyProg, 'uSunDir'), this.theme.sunDir);
      gl.uniform3fv(this._u(this.skyProg, 'uSunColor'), this.theme.sunColor);
      gl.uniform1f(this._u(this.skyProg, 'uTime'), time);
      gl.uniform1f(this._u(this.skyProg, 'uAurora'), this.theme.aurora || 0.0);
      gl.drawElements(gl.TRIANGLES, this.skyCube.count, gl.UNSIGNED_SHORT, 0);

      gl.depthFunc(gl.LESS);
      gl.enable(gl.CULL_FACE);

      // Prepare Toon shader shared uniforms
      gl.useProgram(this.toonProg.program);
      gl.uniformMatrix4fv(this._u(this.toonProg, 'uViewProj'), false, this.viewProj);
      gl.uniform3fv(this._u(this.toonProg, 'uCamPos'), this.camPos);
      gl.uniform3fv(this._u(this.toonProg, 'uSunDir'), this.theme.sunDir);
      gl.uniform3fv(this._u(this.toonProg, 'uSunColor'), this.theme.sunColor);
      gl.uniform3fv(this._u(this.toonProg, 'uSkyAmbient'), this.theme.skyAmbient);
      gl.uniform3fv(this._u(this.toonProg, 'uGroundAmbient'), this.theme.groundAmbient);
      gl.uniform3fv(this._u(this.toonProg, 'uFogColor'), this.theme.fogColor);
      gl.uniform1f(this._u(this.toonProg, 'uFogStart'), this.theme.fogStart);
      gl.uniform1f(this._u(this.toonProg, 'uFogEnd'), this.theme.fogEnd);
      this._activeProg = 'toon';
    }

    drawMesh(mesh, modelMat, opts = {}) {
      if (!mesh) return;
      const gl = this.gl;
      if (this._activeProg !== 'toon') {
        gl.useProgram(this.toonProg.program);
        this._activeProg = 'toon';
      }
      const alpha = opts.alpha !== undefined ? opts.alpha : 1.0;
      const tint = opts.tint || [1, 1, 1];
      const emissive = opts.emissive || 0.0;
      const rim = opts.rim !== undefined ? opts.rim : 0.24;

      if (alpha < 0.99) {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        if (opts.noDepthWrite) gl.depthMask(false);
      }
      if (opts.doubleSided) gl.disable(gl.CULL_FACE);

      gl.uniformMatrix4fv(this._u(this.toonProg, 'uModel'), false, modelMat);
      gl.uniform3fv(this._u(this.toonProg, 'uTint'), tint);
      gl.uniform1f(this._u(this.toonProg, 'uEmissive'), emissive);
      gl.uniform1f(this._u(this.toonProg, 'uRimStrength'), rim);
      gl.uniform1f(this._u(this.toonProg, 'uAlpha'), alpha);

      this._syncAttribs([this.toonProg.a.pos, this.toonProg.a.normal, this.toonProg.a.color]);

      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.posBuf);
      gl.vertexAttribPointer(this.toonProg.a.pos, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.normBuf);
      gl.vertexAttribPointer(this.toonProg.a.normal, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.colBuf);
      gl.vertexAttribPointer(this.toonProg.a.color, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.idxBuf);
      gl.drawElements(gl.TRIANGLES, mesh.count, mesh.idxType, 0);

      if (opts.doubleSided) gl.enable(gl.CULL_FACE);
      if (alpha < 0.99) {
        if (opts.noDepthWrite) gl.depthMask(true);
        gl.disable(gl.BLEND);
      }
    }

    drawShadow(x, y, z, radius, alpha = 0.28) {
      const m = Mat4.fromTRS(x, y, z, 0, 0, 0, radius, 1, radius);
      this.drawMesh(this.shadowDisc, m, { alpha, noDepthWrite: true, rim: 0, emissive: 0.2 });
    }

    drawWater(mesh, modelMat) {
      if (!mesh) return;
      const gl = this.gl;
      gl.useProgram(this.waterProg.program);
      this._activeProg = 'water';
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);

      gl.uniformMatrix4fv(this._u(this.waterProg, 'uViewProj'), false, this.viewProj);
      gl.uniformMatrix4fv(this._u(this.waterProg, 'uModel'), false, modelMat);
      gl.uniform3fv(this._u(this.waterProg, 'uCamPos'), this.camPos);
      gl.uniform3fv(this._u(this.waterProg, 'uFogColor'), this.theme.fogColor);
      gl.uniform1f(this._u(this.waterProg, 'uFogStart'), this.theme.fogStart);
      gl.uniform1f(this._u(this.waterProg, 'uFogEnd'), this.theme.fogEnd);
      gl.uniform1f(this._u(this.waterProg, 'uTime'), this.time);

      this._syncAttribs([this.waterProg.a.pos, this.waterProg.a.color]);

      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.posBuf);
      gl.vertexAttribPointer(this.waterProg.a.pos, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.colBuf);
      gl.vertexAttribPointer(this.waterProg.a.color, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.idxBuf);
      gl.drawElements(gl.TRIANGLES, mesh.count, mesh.idxType, 0);

      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }

    drawParticles(particles) {
      if (!particles || particles.length === 0) return;
      const gl = this.gl;
      const count = Math.min(particles.length, this.maxParticles);
      for (let i = 0; i < count; i++) {
        const p = particles[i];
        this.pPosData[i * 3] = p.x;
        this.pPosData[i * 3 + 1] = p.y;
        this.pPosData[i * 3 + 2] = p.z;
        this.pColData[i * 3] = p.color[0];
        this.pColData[i * 3 + 1] = p.color[1];
        this.pColData[i * 3 + 2] = p.color[2];
        this.pSizeData[i] = p.size;
        this.pAlphaData[i] = clamp(p.alpha, 0, 1);
      }

      gl.useProgram(this.particleProg.program);
      this._activeProg = 'particle';
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);

      gl.uniformMatrix4fv(this._u(this.particleProg, 'uViewProj'), false, this.viewProj);
      gl.uniform1f(this._u(this.particleProg, 'uScale'), this.height * 0.55);

      this._syncAttribs([
        this.particleProg.a.pos,
        this.particleProg.a.color,
        this.particleProg.a.size,
        this.particleProg.a.alpha
      ]);

      gl.bindBuffer(gl.ARRAY_BUFFER, this.pPosBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.pPosData.subarray(0, count * 3));
      gl.vertexAttribPointer(this.particleProg.a.pos, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, this.pColBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.pColData.subarray(0, count * 3));
      gl.vertexAttribPointer(this.particleProg.a.color, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, this.pSizeBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.pSizeData.subarray(0, count));
      gl.vertexAttribPointer(this.particleProg.a.size, 1, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, this.pAlphaBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.pAlphaData.subarray(0, count));
      gl.vertexAttribPointer(this.particleProg.a.alpha, 1, gl.FLOAT, false, 0, 0);

      gl.drawArrays(gl.POINTS, 0, count);

      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }
  }

  global.Renderer3D = Renderer3D;
  global.createMeshBuilder = createMeshBuilder;
})(window);
