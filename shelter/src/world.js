/* 方块世界：网格、切面、逐格光照（天光和火光各 0 到 15）、4 级角落遮挡。
   光照级别存在顶点里，颜色在着色器里算，所以天黑、灯闪都不用重新切面；改了方块才重切那一块（16×16 格）。 */
THREE.ColorManagement.enabled = false;
const World = (() => {
  const T = THREE, X0 = -48, Z0 = -64, NX = 96, NZ = 96, NY = 32, A = new Uint8Array(NX * NY * NZ), SL = new Uint8Array(A.length), BL = new Uint8Array(A.length), DEF = [null], ID = {};
  const ix = (x, y, z) => ((y * NZ) + (z - Z0)) * NX + (x - X0), inn = (x, y, z) => x >= X0 && x < X0 + NX && z >= Z0 && z < Z0 + NZ && y >= 0 && y < NY;
  /* 贴图 t 顶 b 底 s 侧 f 前 a 全部；o.sh 形状（1/16 格的盒子），o.x 十字草，o.cut 带镂空，o.tread 常有人走、积不住雪，dry 不积雪，em 发光几级，o.glow 自己不受光 */
  function def(name, tex, o = {}) {
    if (typeof tex == 'string') tex = { a: tex };
    const pick = k => { const n = tex[k] || (k == 'b' && tex.t) || (k != 't' && tex.s) || tex.a || tex.s; if (!(n in TEX.id)) throw Error('没有贴图 ' + n); return TEX.id[n]; }, full = !o.sh && !o.x;
    DEF.push({ name, f: ['e', 'w', 't', 'b', 'f', 'n'].map(pick), full, op: full && !o.thin, em: o.em || 0, sh: o.sh, x: o.x, cut: o.cut || o.x, glow: o.glow, sn: o.glow || o.x || o.cut || o.dry ? 0 : o.tread ? .2 : .3 }); ID[name] = DEF.length - 1;
  }
  /* 近处（|x|≤24）改了方块，记下要重切的那块 */
  const dirty = new Set(), ck = (x, z) => (Math.floor(x / 16) + 8) * 16 + Math.floor(z / 16) + 8, NEAR = (x, z) => x >= -16 && x < 16 && z >= -16 && z < 32;
  let live = false;
  function set(x, y, z, n) {
    if (!inn(x, y, z)) return; if (n && !(n in ID)) throw Error('没有方块 ' + n); const i = ix(x, y, z), v = n ? ID[n] : 0; if (A[i] == v) return; A[i] = v;
    if (live) for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) if (NEAR(x + a, z + b)) dirty.add(ck(x + a, z + b));
  }
  const get = (x, y, z) => inn(x, y, z) ? A[ix(x, y, z)] : 0, name = (x, y, z) => { const d = DEF[get(x, y, z)]; return d ? d.name : ''; };
  const solid = (x, y, z) => { const d = DEF[get(Math.floor(x), y, Math.floor(z))]; return !!d && !d.x; };
  const box = (x0, x1, y0, y1, z0, z1, n) => { for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) set(x, y, z, typeof n == 'function' ? n(x, y, z) : n); };

  /* ---------- 光 ---------- */
  const NB = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  /* 每远一格减 1 级，挡光的整块过不去。b 是范围 [x0,x1,z0,z1]，不给就是全世界 */
  function light(b = [X0, X0 + NX - 1, Z0, Z0 + NZ - 1], sky = true) {
    const [x0, x1, z0, z1] = b, inb = (x, y, z) => x >= x0 && x <= x1 && z >= z0 && z <= z1 && y >= 0 && y < NY;
    const flood = (L, q) => { for (let h = 0; h < q.length; h += 3) { const x = q[h], y = q[h + 1], z = q[h + 2], l = L[ix(x, y, z)]; if (l < 2) continue; for (const n of NB) { const X = x + n[0], Y = y + n[1], Z = z + n[2]; if (!inb(X, Y, Z)) continue; const i = ix(X, Y, Z), d = DEF[A[i]]; if (d && d.op || L[i] >= l - 1) continue; L[i] = l - 1; q.push(X, Y, Z); } } };
    if (sky) {
      const q = [], top = new Int8Array(NX * NZ).fill(-1), tk = (x, z) => (z - Z0) * NX + x - X0; // 从天上直落到哪一层
      for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { let y = NY - 1; for (; y >= 0; y--) { const i = ix(x, y, z), d = DEF[A[i]]; if (d && d.op) break; SL[i] = 15; } top[tk(x, z)] = y + 1; for (; y >= 0; y--) SL[ix(x, y, z)] = 0; }
      for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { let m = 0; for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (x + a >= x0 && x + a <= x1 && z + c >= z0 && z + c <= z1) m = Math.max(m, top[tk(x + a, z + c)]); for (let y = top[tk(x, z)]; y < m; y++) q.push(x, y, z); }
      flood(SL, q);
    }
    const p = []; for (let y = 0; y < NY; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { const i = ix(x, y, z), d = DEF[A[i]]; BL[i] = d ? d.em : 0; if (BL[i]) p.push(x, y, z); } flood(BL, p);
  }
  const at = (x, y, z) => { x = Math.floor(x); y = Math.floor(y); z = Math.floor(z); return inn(x, y, z) ? [SL[ix(x, y, z)], BL[ix(x, y, z)]] : [15, 0]; };

  /* ---------- 切面 ---------- */
  const FACE = [{ n: [1, 0, 0], c: [[1, 1, 1], [1, 1, 0], [1, 0, 0], [1, 0, 1]], s: .6 }, { n: [-1, 0, 0], c: [[0, 1, 0], [0, 1, 1], [0, 0, 1], [0, 0, 0]], s: .6 }, { n: [0, 1, 0], c: [[0, 1, 0], [1, 1, 0], [1, 1, 1], [0, 1, 1]], s: 1 }, { n: [0, -1, 0], c: [[0, 0, 1], [1, 0, 1], [1, 0, 0], [0, 0, 0]], s: .5 }, { n: [0, 0, 1], c: [[0, 1, 1], [1, 1, 1], [1, 0, 1], [0, 0, 1]], s: .8 }, { n: [0, 0, -1], c: [[1, 1, 0], [0, 1, 0], [0, 0, 0], [1, 0, 0]], s: .8 }];
  FACE.forEach((F, f) => { const ax = f >> 1, o = [0, 1, 2].filter(i => i != ax); F.nb = F.c.map(c => { const e = [0, 1, 2].map(() => F.n.slice()); e[0][o[0]] += c[o[0]] ? 1 : -1; e[1][o[1]] += c[o[1]] ? 1 : -1; e[2][o[0]] += c[o[0]] ? 1 : -1; e[2][o[1]] += c[o[1]] ? 1 : -1; return e; }); });
  const AO = [.5, .7, .85, 1];
  /* 贴图按格内位置取，半砖、栅栏和整块的像素一样大 */
  const faceUV = (f, a, b) => { const R = [[16 - b[2], 16 - b[1], 16 - a[2], 16 - a[1]], [a[2], 16 - b[1], b[2], 16 - a[1]], [a[0], a[2], b[0], b[2]], [a[0], 16 - b[2], b[0], 16 - a[2]], [a[0], 16 - b[1], b[0], 16 - a[1]], [16 - b[0], 16 - b[1], 16 - a[0], 16 - a[1]]][f]; return [[R[0], R[1]], [R[2], R[1]], [R[2], R[3]], [R[0], R[3]]]; };
  const buf = () => ({ p: [], a: [], l: [], i: [] });
  function geom(M) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(M.p, 3)); g.setAttribute('aT', new T.Float32BufferAttribute(M.a, 3)); g.setAttribute('aL', new T.Float32BufferAttribute(M.l, 4)); g.setIndex(M.i); g.computeBoundingSphere(); return g; }
  function quad(M, P, U, t, L, flip) { const k = M.p.length / 3; for (let j = 0; j < 4; j++) { M.p.push(P[j][0], P[j][1], P[j][2]); M.a.push(U[j][0], U[j][1], t); M.l.push(L[j][0], L[j][1], L[j][2], L[j][3]); } flip ? M.i.push(k + 1, k, k + 3, k + 1, k + 3, k + 2) : M.i.push(k, k + 3, k + 2, k, k + 2, k + 1); }
  const full = i => { const d = DEF[A[i]]; return d && d.full; }, WHOLE = [[0, 0, 0, 16, 16, 16]];
  /* 切一片，skip(x,z) 为真的格子不切；结果分不透明和带镂空两份 */
  function mesh(x0, x1, z0, z1, skip) {
    const S = buf(), C = buf();
    for (let y = 0; y < NY; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
      const id = A[ix(x, y, z)]; if (!id || skip && skip(x, z)) continue; const d = DEF[id], M = d.cut ? C : S, me = ix(x, y, z);
      if (d.x) { const l = [SL[me], BL[me], 1, d.glow ? 1 : 0], U = [[0, 0], [16, 0], [16, 16], [0, 16]]; for (const [a, b] of [[[.1, .1], [.9, .9]], [[.1, .9], [.9, .1]]]) quad(M, [[x + a[0], y + 1, z + a[1]], [x + b[0], y + 1, z + b[1]], [x + b[0], y, z + b[1]], [x + a[0], y, z + a[1]]], U, d.f[4], [l, l, l, l]); continue; }
      for (const b of d.sh || WHOLE) for (let f = 0; f < 6; f++) {
        const F = FACE[f], ax = f >> 1, up = F.n[ax] > 0, edge = up ? b[ax + 3] == 16 : b[ax] == 0, nx = x + F.n[0], ny = y + F.n[1], nz = z + F.n[2];
        if (edge && (!inn(nx, ny, nz) || full(ix(nx, ny, nz)))) continue;
        const P = F.c.map(c => [x + b[c[0] ? 3 : 0] / 16, y + b[c[1] ? 4 : 1] / 16, z + b[c[2] ? 5 : 2] / 16]), sh = d.glow ? 1 : F.s, L = [], K = [];
        if (d.glow) for (let j = 0; j < 4; j++) { L.push([15, 15, 1, 1]); K.push(1); }
        else if (!d.sh || edge && f == 2) for (const e of F.nb) { const w = e.map(n => inn(x + n[0], y + n[1], z + n[2]) ? ix(x + n[0], y + n[1], z + n[2]) : -1), h = w.map(i => i >= 0 && full(i)), k = h[0] && h[1] ? 0 : 3 - h[0] - h[1] - h[2], n0 = ix(nx, ny, nz); let s = SL[n0], q = BL[n0], m = 1; w.forEach((i, j) => { if (i >= 0 && !h[j] && !(j == 2 && h[0] && h[1])) { s += SL[i]; q += BL[i]; m++; } }); K.push(AO[k]); L.push([s / m, q / m, sh * AO[k], 0]); }
        else for (let j = 0; j < 4; j++) { const o = d.op ? ix(nx, ny, nz) : me; L.push([SL[o], BL[o], sh, 0]); K.push(1); }
        if (d.sn) { // 露天的顶面记下能积多少雪，侧面顶边也挂一点
          const w = f == 2 ? (d.sh ? SL[me] : SL[ix(nx, Math.min(ny, NY - 1), nz)]) == 15 ? d.sn : 0 : f != 3 && d.full && d.sn > .25 && y < NY - 1 && SL[me + NX * NZ] == 15 ? .4 : 0; if (w) L.forEach(l => l[3] = w);
        }
        quad(M, P, faceUV(f, b.slice(0, 3), b.slice(3, 6)), d.f[f], L, K[0] + K[2] < K[1] + K[3]);
      }
    }
    return [geom(S), geom(C)];
  }

  /* ---------- 材质 ---------- */
  const V3 = (...a) => new T.Vector3(...a), uniforms = { map: { value: null }, sky: { value: V3(1, 1, 1) }, amb: { value: .05 }, fogC: { value: V3() }, fogR: { value: new T.Vector2(50, 90) }, fireK: { value: 1 }, time: { value: 0 }, fire: { value: TEX.id.fire0 }, xl: { value: TEX.id.xl0 }, snow: { value: 0 } };
  const LIT = `uniform vec3 sky; uniform float amb,fireK;
    float cv(float l){ float f=l/15.; return f/(4.-3.*f); }
    vec3 lit(float s,float b){ float c=cv(b)*fireK; vec3 w=vec3(c,c*((c*.6+.4)*.62+.38),c*(c*c*.55+.38)); vec3 v=clamp(cv(s)*sky+w*1.15+amb,0.,1.); return v+(1.-v)*v*.28; }`;
  /* 雪：按像素盖上去，薄的时候一块一块的 */
  const SNOW = `uniform float snow; float hh(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
    vec3 snowy(vec3 c,vec2 p,float k){ if(snow*k>1.) return vec3(.9,.945,1.)*(.95+.05*hh(p+7.)); float h=hh(p),n=.62*hh(floor(p/8.))+.26*hh(floor(p/3.))+.12*h; return n<snow*k?vec3(.9,.945,1.)*(.95+.05*hh(p+7.)):c; }`;
  const FS = cut => `precision highp float; uniform sampler2D map; uniform vec3 fogC; varying vec3 vC; varying vec2 vU; varying float vT,vF;
    void main(){ float t=floor(vT+.5); ivec2 b=ivec2(int(mod(t,${TEX.N}.)),int(floor(t/${TEX.N}.)))*16; vec4 c=texelFetch(map,b+ivec2(clamp(vU,.01,15.99)),0); ${cut ? 'if(c.a<.5) discard;' : ''} gl_FragColor=vec4(mix(c.rgb*vC,fogC,vF),1.); }`;
  const FSB = cut => FS(cut).replace('void main(){', `varying float vW; varying vec3 vP; ${SNOW} void main(){`).replace('gl_FragColor=', `if(snow>.02&&vW>.05&&vW<.5){ if(vW>.35){ vec2 q=floor(vec2(vP.x+vP.z,vP.y)*16.+.01); if(vU.y<snow*(1.+3.*hh(vec2(q.x,floor(vP.y+.01))))) c.rgb=vec3(.88,.93,1.); } else c.rgb=snowy(c.rgb,floor(vP.xz*16.+.01),vW>.25?1.05:.42); } gl_FragColor=`);
  const FOG = 'uniform vec2 fogR; varying float vF;', FOGV = 'vF=clamp((length(q.xyz)-fogR.x)/(fogR.y-fogR.x),0.,1.);';
  const blockMat = cut => new T.ShaderMaterial({ uniforms, side: cut ? T.DoubleSide : T.FrontSide, fragmentShader: FSB(cut), vertexShader: `attribute vec3 aT; attribute vec4 aL; varying vec3 vC,vP; varying float vW; varying vec2 vU; varying float vT; uniform float time,fire,xl; ${FOG} ${LIT}
    void main(){ vT=aT.z; if(abs(vT-fire)<.5) vT+=floor(mod(time*7.,4.)); if(abs(vT-xl)<.5||abs(vT-xl-4.)<.5) vT+=floor(mod(time*1.2,4.)); vW=aL.w; vP=position; vU=aT.xy; vC=aL.w>.5?vec3(1.):lit(aL.x,aL.y)*aL.z; vec4 q=viewMatrix*vec4(position,1.); ${FOGV} gl_Position=projectionMatrix*q; }` });
  const mats = [blockMat(false), blockMat(true)];

  /* ---------- 场景里的样子 ---------- */
  const group = new T.Group(), chunks = new Map(); const put = (geos, m) => geos.map((g, i) => { if (m) { m[i].geometry.dispose(); m[i].geometry = g; return m[i]; } const o = new T.Mesh(g, mats[i]); group.add(o); return o; });
  function build() { light(); put(mesh(X0, X0 + NX - 1, Z0, Z0 + NZ - 1, NEAR)); for (let x = -16; x < 16; x += 16) for (let z = -16; z < 32; z += 16) chunks.set(ck(x, z), [x, z, put(mesh(x, x + 15, z, z + 15))]); live = true; dirty.clear(); }
  /* 灯变了：重算院子周围的火光；一格画面只重切一块，不卡 */
  const relight = sky => { light([-26, 26, -26, 30], sky); for (const k of chunks.keys()) dirty.add(k); };
  function update(all) { for (const k of dirty) { const c = chunks.get(k); dirty.delete(k); if (c) { put(mesh(c[0], c[0] + 15, c[1], c[1] + 15), c[2]); if (!all) return; } } }
  return { def, set, get, solid, name, box, at, build, relight, update, group, uniforms, FACE, LIT, FOG, FOGV, FS, SNOW, X0, Z0, NX, NZ, NY, DEF };
})();
