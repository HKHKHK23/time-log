/* 方块底层：一切按「像素」拼，1 像素 = 1/16 格 = 5 厘米；贴图最近邻、每像素一个色。
   死的东西（房间）把光烤进贴图，手机上不再算灯；活的东西（人物）用同一套光现算。没有投影、没有高光。 */
const Vox = (() => {
  const T = THREE; T.ColorManagement.enabled = false;
  const FACE = { r: [1, 0, 0], l: [-1, 0, 0], t: [0, 1, 0], d: [0, -1, 0], f: [0, 0, 1], b: [0, 0, -1] };
  const SH = { t: 1, f: .86, b: .86, r: .72, l: .72, d: .5 };
  const rgb = c => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
  const hash = (a, b, c = 0) => { let h = Math.imul(a * 374761393 + b * 668265263 + c * 2147483647 | 0, 1274126177); h ^= h >>> 13; h = Math.imul(h, 1103515245); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const mul = (c, k) => { const v = rgb(c).map(x => Math.max(0, Math.min(255, Math.round(x * k)))); return v[0] << 16 | v[1] << 8 | v[2]; };
  /* 一种颜色配 4 档明暗，像素块状散开 */
  const tone = (c, a = .07) => { const p = [mul(c, 1 - a * 1.3), mul(c, 1 - a * .4), c, mul(c, 1 + a)]; return (f, u, v, w, h, s) => p[Math.min(3, hash(u, v, s) * 4 | 0)]; };

  /* 贴图总表 */
  class Atlas {
    constructor(n = 1024) { this.n = n; this.d = new Uint8Array(n * n * 4); this.x = this.y = this.h = 0; }
    alloc(w, h) { if (this.x + w > this.n) { this.x = 0; this.y += this.h; this.h = 0; } if (this.y + h > this.n) throw Error('贴图满了'); const r = [this.x, this.y]; this.x += w; this.h = Math.max(this.h, h); return r; }
    set(x, y, c, a = 255) { this.d.set([c[0], c[1], c[2], a], (y * this.n + x) * 4); }
    tex() { const t = this.t = new T.DataTexture(this.d, this.n, this.n, T.RGBAFormat); t.magFilter = t.minFilter = T.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; }
  }
  /* 从外面看：u 向右，v 向下。返回这一点在盒子里的位置 0..1 */
  const AT = {
    f: (u, v) => [u, 1 - v, 1], b: (u, v) => [1 - u, 1 - v, 0], r: (u, v) => [1, 1 - v, 1 - u], l: (u, v) => [0, 1 - v, u], t: (u, v) => [u, 1, v], d: (u, v) => [u, 0, 1 - v] };
  const DIM = { f: [0, 1], b: [0, 1], r: [2, 1], l: [2, 1], t: [0, 2], d: [0, 2] };
  class Mesh {
    constructor(atlas, light) { this.a = atlas; this.light = light; this.p = []; this.n = []; this.uv = []; this.e = []; this.i = []; this.boxes = []; this.tx = []; }
    /* p 左下后角，s 尺寸，c 颜色或画法，o:{g 外扩, e 自发光, skip:'d', per:{f:画法}} */
    box(p, s, c, o = {}) { this.boxes.push({ p, s, c, o }); return this; }
    build() {
      this.boxes.forEach(({ p, s, c, o }, bi) => {
        const RT = o.rot, xf = RT ? (m => { const a = m[0] - RT[0], b = m[2] - RT[1], c = Math.cos(RT[2]), q = Math.sin(RT[2]); return [RT[0] + a * c + b * q, m[1], RT[1] - a * q + b * c]; }) : (m => m); /* rot:[x, z, 弧度] 绕竖轴斜放 */ const g = o.g || 0, P = p.map(v => v - g), S = s.map(v => v + 2 * g), cr = o.crop || [-1e3, 1e3], y0 = Math.max(P[1], cr[0] - g), y1 = Math.min(P[1] + S[1], cr[1] + g), top = P[1] + S[1]; // crop：只留一段高度，关节两边各用一段
        const v0 = (top - y1) / S[1], v1 = (top - y0) / S[1], cutT = y1 < top - .01, cutD = y0 > P[1] + .01;
        for (const k in FACE) {
          if (o.skip && o.skip.includes(k)) continue;
          const D = o.k || 1, nn = x => Math.max(1, o.k ? Math.round(x * D) : Math.ceil(x - .01)), w = nn(s[DIM[k][0]]), h = nn(s[DIM[k][1]]), [ax, ay] = this.a.alloc(w, h);
          let paint = (o.per && o.per[k]) || (typeof c == 'function' ? c : tone(c, o.v ?? .07)); if (k == 't' && cutT || k == 'd' && cutD) { const H = nn(s[1]), W = nn(s[0]), pf = (o.per && o.per.f) || (typeof c == 'function' ? c : tone(c, o.v ?? .07)), row = Math.min(H - 1, Math.max(0, Math.floor((k == 't' ? v0 : v1) * H - (k == 't' ? 0 : 1)))); paint = (f, u, v, w, h, s) => pf('f', Math.min(W - 1, u), row, W, H, s); }
          for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) {
            const col = paint(k, u, v, w, h, bi * 7 + k.charCodeAt(0)); if (col == null) { this.a.set(ax + u, ay + v, [0, 0, 0], 0); continue; }
            const q = rgb(col);
            if (this.ao && !o.e) { const m = AT[k]((u + .5) / w, (v + .5) / h).map((t, j) => P[j] + t * S[j]); const m2 = xf(m); this.tx.push(((ay + v) * this.a.n + ax + u) * 4, q[0], q[1], q[2], this.ao(m2, FACE[k]) * SH[k], m2[0], m2[1], m2[2]); }
            else this.a.set(ax + u, ay + v, q);
          }
          const b = this.p.length / 3, n = this.a.n, e = .002;
          const side = k != 't' && k != 'd'; for (const [u, q] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const v = side ? v0 + q * (v1 - v0) : q, m = AT[k](u, v); if (k == 't') m[1] = 1 - v0; if (k == 'd') m[1] = 1 - v1; this.p.push(...xf(m.map((t, j) => P[j] + t * S[j]))); { const N = FACE[k]; this.n.push(...(RT ? [N[0] * Math.cos(RT[2]) + N[2] * Math.sin(RT[2]), N[1], N[2] * Math.cos(RT[2]) - N[0] * Math.sin(RT[2])] : N)); } this.uv.push((ax + e + u * (w - 2 * e)) / n, (ay + e + v * (h - 2 * e)) / n); this.e.push(o.e ? 1 : 0); }
          this.i.push(b, b + 2, b + 1, b, b + 3, b + 2);
        }
      });
      const G = new T.BufferGeometry(); for (const [k, a, z] of [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.uv, 2], ['glow', this.e, 1]]) G.setAttribute(k, new T.BufferAttribute(new Float32Array(a), z)); G.setIndex(this.i); return G;
    }
  }
  /* 房间换光（白天、晚上、睡觉）：遮挡只算一次，亮度重新乘一遍 */
  function relight(mesh, amb, lamps) {
    const f = lightAt(amb, lamps), d = mesh.a.d, x = mesh.tx; if (!(x instanceof Float32Array)) mesh.tx = new Float32Array(x);
    for (let i = 0, t = mesh.tx; i < t.length; i += 8) { const L = f([t[i + 5], t[i + 6], t[i + 7]]), k = t[i + 4], a = t[i]; for (let j = 0; j < 3; j++) d[a + j] = Math.min(255, t[i + 1 + j] * L[j] * k); d[a + 3] = 255; }
    if (mesh.a.t) mesh.a.t.needsUpdate = true;
  }
  /* 光：环境色 + 几盏灯，按距离一格格变暗 */
  const LN = 4;
  const lampU = { amb: { value: new T.Vector3(1, 1, 1) }, lp: { value: Array.from({ length: LN }, () => new T.Vector4(0, 0, 0, 1)) }, lc: { value: Array.from({ length: LN }, () => new T.Vector3()) } };
  function setLight(amb, lamps) { lampU.amb.value.set(...amb); lampU.lp.value.forEach((v, i) => { const l = lamps[i]; v.set(...(l ? [...l.p, l.r] : [0, 0, 0, 1])); lampU.lc.value[i].set(...(l ? l.c : [0, 0, 0])); }); }
  const lightAt = (amb, lamps) => m => { const o = [...amb]; for (const l of lamps) { const d = Math.hypot(m[0] - l.p[0], m[1] - l.p[1], m[2] - l.p[2]), k = Math.max(0, 1 - d / l.r) ** 1.6; for (let j = 0; j < 3; j++) o[j] += l.c[j] * k; } return o; };
  /* 角落遮挡：看外面那半边有多少被挡住 */
  function occluder(boxes, lo, hi) {
    const N = lo.map((v, j) => hi[j] - v), g = new Uint8Array(N[0] * N[1] * N[2]), id = (x, y, z) => (y * N[2] + z) * N[0] + x;
    for (const { p, s, o } of boxes) { if (o.e || o.noao || o.rot) continue; const a = p.map((v, j) => Math.max(0, Math.round(v - lo[j]))), b = p.map((v, j) => Math.min(N[j], Math.round(v + s[j] - lo[j]))); for (let y = a[1]; y < b[1]; y++) for (let z = a[2]; z < b[2]; z++) for (let x = a[0]; x < b[0]; x++) g[id(x, y, z)] = 1; }
    const dirs = []; for (let i = 0; i < 40; i++) { const y = 1 - (i + .5) / 20, r = Math.sqrt(1 - y * y), a = i * 2.39996; dirs.push([Math.cos(a) * r, y, Math.sin(a) * r]); }
    return (m, n) => { let hit = 0, all = 0; for (const d of dirs) { const c = d[0] * n[0] + d[1] * n[1] + d[2] * n[2]; if (c < .12) continue; all += c; for (let t = .7; t < 7; t += 1) { const q = [0, 1, 2].map(j => Math.floor(m[j] + n[j] * .3 + d[j] * t - lo[j])); if (q.some((v, j) => v < 0 || v >= N[j])) break; if (g[id(...q)]) { hit += c * (1 - t / 9); break; } } } return 1 - .62 * hit / all; };
  }
  /* 光已经烤进贴图的（房间、屏幕）：只查一次贴图，不丢像素，被挡住的地方显卡能提前跳过 */
  const plain = tex => new T.ShaderMaterial({ side: 0, uniforms: { map: { value: tex } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'precision mediump float; varying highp vec2 u; uniform sampler2D map; void main(){ gl_FragColor=vec4(texture2D(map,u).rgb,1.); }' });
  /* 一个网格里的面按离镜头远近排好，近的先画 */
  const sortFor = (geo, eye) => { const p = geo.attributes.position, q = [...geo.index.array], f = []; for (let i = 0; i < q.length; i += 6) { let d = 1e9; for (const j of [0, 1, 2, 4]) { const v = q[i + j]; d = Math.min(d, Math.hypot(p.getX(v) - eye[0], p.getY(v) - eye[1], p.getZ(v) - eye[2])); } f.push([d, q.slice(i, i + 6)]); } geo.setIndex(f.sort((a, b) => a[0] - b[0]).flatMap(v => v[1])); return geo; };
  const material = (tex, baked, ink = 0, side = T.DoubleSide) => new T.ShaderMaterial({ side, uniforms: { ...lampU, ink: { value: ink }, dot: { value: 5 }, map: { value: tex }, baked: { value: baked ? 1 : 0 } },
    vertexShader: `attribute float glow; varying vec2 u; varying vec3 n,w; varying float g; void main(){ u=uv; g=glow; vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; n=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*p; }`,
    fragmentShader: `precision highp float; float dot3(vec3 a){ return a.r*.3+a.g*.59+a.b*.11; } varying vec2 u; varying vec3 n,w; varying float g; uniform sampler2D map; uniform float baked, ink, dot; uniform vec3 amb,lc[${LN}]; uniform vec4 lp[${LN}];
      void main(){ vec4 t=texture2D(map,u); if(t.a<.5||w.z>86.) discard; /* 走出房门就看不见了 */ vec3 c=t.rgb;
        if(baked<.5&&g<.5){ vec3 m=normalize(n); float s=m.x*m.x*.6+m.z*m.z*.8+m.y*m.y*(m.y>0.?1.:.5); vec3 L=amb; for(int i=0;i<${LN};i++) L+=lc[i]*pow(max(0.,1.-distance(w,lp[i].xyz)/lp[i].w),1.6);
          if(ink<.5) c*=s*L;
          else { /* 漫画：明暗只分两三档 */ s=m.y>.5?1.06:abs(m.x)>.6?.74:m.y<-.5?.6:1.; vec3 K=mix(vec3(dot3(L)),L,.45); 
            if(ink<1.5) c*=s*K;
            else { vec2 q=mat2(.707,-.707,.707,.707)*gl_FragCoord.xy/dot; float r=length(fract(q)-.5);
              if(ink<2.5){ float red=step(.28,c.r-max(c.g,c.b)); float y=dot3(c)*(s<.8?.62:1.); vec3 o=y>.74?vec3(.97):y>.5?vec3(r<.24?.12:.97):y>.27?vec3(r<.42?.1:.92):vec3(.09); c=mix(o,c*s,red)*min(1.,dot3(L)*1.08); }
              else { float sh=s<.8?1.:0.; c=c*K*(sh>.5?(r<.36?.55:.9):1.05); } } } }
        gl_FragColor=vec4(c,1.); }` });
  /* 字符画当贴图：rows 每行一个字符串，pal 对色，空格 = 用底色，'.' = 透明 */
  const art = (rows, pal, base) => (f, u, v, w, h, s) => { const ch = (rows[v] || '')[u]; if (ch === '.') return null; if (ch === undefined || ch === ' ') return typeof base == 'function' ? base(f, u, v, w, h, s) : tone(base)(f, u, v, w, h, s); return pal[ch]; };
  return { T, Atlas, Mesh, tone, mul, hash, art, material, plain, sortFor, setLight, relight, AT, lightAt, occluder };
})();
