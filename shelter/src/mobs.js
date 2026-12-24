/* 会动的东西：小人、丧尸、手里的家伙、箭、碎屑。全由长方体拼，一个像素 1/16 格；同一种长方体一次画完 */
const Mobs = (() => {
  const T = THREE, P = 1 / 16 * .94, SK = ['hs', 'hs', 'ht', 'hb', 'hf', 'hn', 'bs', 'bs', 'bt', 'bt', 'bf', 'bn', 'a', 'a', 'at', 'ab', 'a', 'a', 'l', 'l', 'lb', 'lb', 'l', 'l']; let sn = 0;
  const hex = c => [0, 2, 4].map(i => parseInt(c.slice(i, i + 2), 16)), dark = c => hex(c).map(v => Math.round(v * .82).toString(16).padStart(2, '0')).join('');
  /* 一张皮：头、身子、手、脚共 24 个面，连着放进贴图；返回第一张的编号 */
  function skin(o) {
    const r = TEX.rng(500 + sn * 31), kk = sn++, E = o.zombie, S = o.skin, H = o.hair, C = c => [...hex(c), 255], v = (c, q = 9) => { const d = (r() - .5) * q * 2; return [...hex(c).map(a => Math.max(0, Math.min(255, a + d))), 255]; };
    const hairAt = (x, y, f) => f == 't' || (f == 'n' ? y < (o.long ? 8 : 6) : f == 'f' ? y < 2 || y == 2 && (x < 1 || x > 6) : f == 's' && y < (x > 4 ? (o.long ? 8 : 5) : 3));
    const head = f => (x, y) => {
      if (x > 7 || y > 7) return null; if (o.hat && (f == 't' || y < 3 && f != 'b')) return y == 2 && f != 't' ? v(o.hat2 || dark(o.hat), 5) : v(o.hat);
      if (f == 'f') { if (y == 4 && (x == 1 || x == 2 || x == 5 || x == 6)) return E ? C('16201a') : x == 1 || x == 6 ? C('f2f2f2') : C(o.eye || '3a4a7a'); if (E && y == 5 && (x == 2 || x == 5)) return v('3c5a34', 4); if (y == 6 && x > 1 && x < 6) return o.beard ? v(H) : E ? v('2c4028', 5) : x > 2 && x < 5 ? v('8a5646', 4) : v(S); if (o.beard && (y > 5 || y == 5 && (x < 1 || x > 6))) return v(H); if (y == 5 && (x == 3 || x == 4)) return v(dark(S), 4); }
      return H && (E ? f == 't' || f != 'b' && y < 1 : hairAt(x, y, f)) ? v(H, 8) : v(S, 6);
    };
    const torn = (x, y, h) => E && (h == 12 ? (x + kk) % 5 < 2 && (y + kk * 2) % 6 < 2 : y >= h - 1 - (x + kk) % 2 && y < h);
    const body = f => (x, y) => { if (x > 7 || y > 11) return null; if (torn(x, y, 12)) return v(S, 7); if (f == 'f') { if (o.vest && (x < 2 || x > 5) && y < 9) return v(o.vest); if (o.strap && x == (y >> 1) + 1) return v('4a331c', 4); if (y == 0 && x > 2 && x < 5) return v(S); } if (f == 'n' && o.vest && y < 9) return v(o.vest); if (y == 9) return x == 3 || x == 4 ? v('b9a46a', 4) : v('2f2418', 4); return y > 9 ? v(o.leg) : y == 8 ? v(dark(o.top), 5) : v(o.top, 6); };
    const sl = o.sleeve || 8, F = { hs: head('s'), ht: head('t'), hb: head('b'), hf: head('f'), hn: head('n'), bf: body('f'), bn: body('n'), bt: () => v(o.top), bs: (x, y) => x > 3 || y > 11 ? null : y == 9 ? v('2f2418', 4) : y > 9 ? v(o.leg) : v(o.vest && y < 9 ? o.vest : o.top), a: (x, y) => x > 3 || y > 11 ? null : torn(x, y, sl) ? v(S) : y < sl ? v(y == sl - 1 ? dark(o.top) : o.top, 6) : v(S, 6), at: () => v(o.top), ab: () => v(S), l: (x, y) => x > 3 || y > 11 ? null : y > 9 ? v('2f2a26', 5) : torn(x, y, 10) ? v(S) : v(y == 5 && !E ? dark(o.leg) : o.leg, 6), lb: () => v('2f2a26') };
    let first; SK.forEach((k, i) => { const n = TEX.tile('skin' + kk + '_' + i, F[k]); if (!i) first = n; }); return first;
  }
  /* 手里的东西：16×16 的画片，厚 1/16 */
  const ITEM = {
    sword: [['.............ab.', '............abc.', '...........abc..', '..........abc...', '.........abc....', '........abc.....', '.......abc......', '..d...abc.......', '..dd.abc........', '...ddbc.........', '....dd..........', '...edd..........', '..ee..dd........', '.ee.............', 'ee..............', 'e...............'], { a: 'eef3f4', b: 'c3ccd0', c: '8b969b', d: '4b4f52', e: '6c4d2b' }],
    bow: [['.....eee........', '....e..ffs......', '...e.....fs.....', '..e.......s.....', '..e......s......', '.e......s.......', '.e.....s........', '.f....s.........', '.f...s..........', '..f.s...........', '..fs............', '..s.............'], { e: '8a663d', f: '6c4d2b', s: 'd8d8d8' }],
    hammer: [['......aab.......', '.....aaabb......', '.....abbbbb.....', '......bbebb.....', '.......eebb.....', '......ee.b......', '.....ee.........', '....ee..........', '...ee...........', '..ee............', '.ee.............', 'ee..............'], { a: 'd8dcdd', b: '8b9397', e: '7a5933' }],
    hoe: [['....abb.........', '...ab..e........', '...b..ee........', '.....ee.........', '....ee..........', '...ee...........', '..ee............', '.ee.............', 'ee..............'], { a: 'd8dcdd', b: '9aa2a5', e: '7a5933' }],
    bowl: [['.dddddd.', 'abccccba', '.abbbba.', '..aaaa..'], { a: '6c4d2b', b: '8a663d', c: 'c8803a', d: 'd99a4a' }],
    axe: [['.....aa.........', '....aabb........', '...aabbeb.......', '...abbeeb.......', '....b.ee........', '.....ee.........', '....ee..........', '...ee...........', '..ee............', '.ee.............', 'ee..............'], { a: 'e8ecee', b: '9aa2a5', e: '7a5933' }],
    mug: [['.wwwww..', '.dddddee', '.ddddd.e', '.dddddee', '.ddddd..'], { d: '5f86a8', e: '45647e', w: 'c98a4a' }],
    can: [['...gg.....', '..g..g....', '.gggggg..b', '.ghhhhg.b.', '.ghhhhgb..', '.ggggggg..'], { g: '6f8f95', h: '87a8ae', b: '55737a' }],
    lantern: [['..kk..', '.k..k.', '.kkkk.', '.ffff.', '.fyyf.', '.fyyf.', '.kkkk.'], { k: '3b2917', f: 'ffc766', y: 'fff3c4' }],
    guitar: [['.............ee.', '............ee..', '...........ee...', '..........ee....', '...oooo..ee.....', '..oppppoee......', '..opppeeo.......', '..oppkkpo.......', '.oppskkpo.......', 'oppppsppo.......', 'oppppppo........', 'oppppppo........', '.oppppo.........', '..oooo..........'], { e: '4a331c', o: '8a4f22', p: 'c98340', k: '2a1a0a', s: 'e8d8b0' }],
    arrow: [['a..............f', '.eeeeeeeeeeeeeef', 'a..............f'], { a: 'c9ccca', e: '8a663d', f: 'e8e8e8' }] };
  const { FACE, LIT, FOG, FOGV, FS, uniforms } = World;
  const vert = `attribute vec3 aT,aC; attribute vec4 iL; attribute vec3 iC; attribute float iS; varying vec3 vC; varying vec2 vU; varying float vT; ${FOG} ${LIT}
    void main(){ vT=aT.z+iS; vU=aT.xy; vec3 n=normalize(mat3(instanceMatrix)*normal); float s=n.x*n.x*.6+n.y*n.y*(n.y>0.?1.:.5)+n.z*n.z*.8; vC=lit(iL.x,iL.y)*s*iC*aC; vec4 q=viewMatrix*instanceMatrix*vec4(position,1.); ${FOGV} gl_Position=projectionMatrix*q; }`;
  const mat = new T.ShaderMaterial({ uniforms, vertexShader: vert, fragmentShader: FS(false) }), cutMat = new T.ShaderMaterial({ uniforms, vertexShader: vert, fragmentShader: FS(true), side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const blobMat = new T.ShaderMaterial({ uniforms, vertexShader: vert, fragmentShader: FS(true).replace('fogC,vF),1.)', 'fogC,vF),.3*(1.-vF))'), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const glowMat = new T.ShaderMaterial({ uniforms, vertexShader: vert, fragmentShader: 'varying vec3 vC; varying vec2 vU; void main(){ vec2 p=floor(vU*vec2(6.,4.))/vec2(6.,4.); float x=p.x/16.,d=abs(p.y-7.9)/(2.6+x*5.2),q=max(0.,1.-d*d),a=q*q*pow(1.-x,1.4)*min(1.,x*7.+.25); gl_FragColor=vec4(vC*(floor(a*14.+.5)/14.)*.3,1.); }', transparent: true, depthWrite: false, blending: T.AdditiveBlending });
  /* 任意大小的盒子：贴图按盒子有几个像素来铺，不拉伸 */
  const boxMat = new T.ShaderMaterial({ uniforms, fragmentShader: FS(false).replace('clamp(vU,.01,15.99)', 'mod(vU+.01,16.)'), vertexShader: vert.replace('vU=aT.xy;', `vec3 z=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)); vU=aT.xy*(abs(normal.x)>.5?z.zy:abs(normal.y)>.5?z.xz:z.xy);`) });
  /* 盒子：[x,y,z,w,h,d,面贴图(6 个编号或一个),颜色]，单位像素 */
  function boxes(list) {
    const p = [], n = [], a = [], c = [], idx = [];
    for (const [x, y, z, w, h, d, t, col = [1, 1, 1]] of list) for (let f = 0; f < 6; f++) { const F = FACE[f], s = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]][f], k = p.length / 3, U = [[0, 0], [s[0], 0], [s[0], s[1]], [0, s[1]]]; F.c.forEach((q, j) => { p.push((x + q[0] * w) * P, (y + q[1] * h) * P, (z + q[2] * d) * P); n.push(...F.n); a.push(U[j][0], U[j][1], Array.isArray(t) ? t[f] : t); c.push(...col); }); idx.push(k, k + 3, k + 2, k, k + 2, k + 1); }
    const g = new T.BufferGeometry(); for (const [k, v] of [['position', p], ['normal', n], ['aT', a], ['aC', c]]) g.setAttribute(k, new T.Float32BufferAttribute(v, 3)); g.setIndex(idx); return g;
  }
  const kinds = [];
  function kind(geo, max, m = mat) {
    const o = new T.InstancedMesh(geo, m, max), L = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4), C = new T.InstancedBufferAttribute(new Float32Array(max * 3), 3), S = new T.InstancedBufferAttribute(new Float32Array(max), 1); let n = 0;
    geo.setAttribute('iL', L); geo.setAttribute('iC', C); geo.setAttribute('iS', S); o.frustumCulled = false; [L, C, S, o.instanceMatrix].forEach(b => b.setUsage(T.DynamicDrawUsage));
    kinds.push({ begin() { n = 0; }, end() { o.count = n; o.visible = n > 0; if (n) [L, C, S, o.instanceMatrix].forEach(b => { b.clearUpdateRanges(); b.addUpdateRange(0, n * b.itemSize); b.needsUpdate = true; }); } });
    group.add(o); return (mx, l, tint, s = 0) => { if (n >= max) return; mx.toArray(o.instanceMatrix.array, n * 16); L.setXYZW(n, l[0], l[1], 0, 0); C.setXYZ(n, tint[0], tint[1], tint[2]); S.setX(n, s); n++; };
  }
  const group = new T.Group(), six = o => [0, 1, 2, 3, 4, 5].map(i => i + o), W = TEX.id.white;
  const draw = { head: kind(boxes([[-4, 0, -4, 8, 8, 8, six(0)]]), 60), body: kind(boxes([[-4, 0, -2, 8, 12, 4, six(6)]]), 60), arm: kind(boxes([[-2, -10, -2, 4, 12, 4, six(12)]]), 120), leg: kind(boxes([[-2, -12, -2, 4, 12, 4, six(18)]]), 120), load: kind(boxes([[-6, 0, -5, 12, 11, 11, 0]]), 8), bit: kind(boxes([[-.5, -.5, -.5, 1, 1, 1, W]]), 420), box: kind(boxes([[-.5, -.5, -.5, 1, 1, 1, TEX.id.grain]]), 640, boxMat), blob: null, crack: null };
  for (const k in ITEM) { const [rows, pal] = ITEM[k], l = []; rows.forEach((row, j) => [...row].forEach((ch, i) => { if (pal[ch]) l.push([i, rows.length - 1 - j, -.5, 1, 1, 1, W, hex(pal[ch]).map(v => v / 255)]); })); draw[k] = kind(boxes(l), k == 'arrow' ? 16 : 10); }
  { const flat = (P4, nrm) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P4.flat(), 3)); g.setAttribute('normal', new T.Float32BufferAttribute([nrm, nrm, nrm, nrm].flat(), 3)); g.setAttribute('aT', new T.Float32BufferAttribute([0, 0, 0, 16, 0, 0, 16, 16, 0, 0, 16, 0], 3)); g.setAttribute('aC', new T.Float32BufferAttribute(new Array(12).fill(1), 3)); g.setIndex([0, 3, 2, 0, 2, 1]); return g; };
    draw.blob = kind(flat([[-.5, 0, -.5], [.5, 0, -.5], [.5, 0, .5], [-.5, 0, .5]], [0, 1, 0]), 60, blobMat); draw.glow = kind(flat([[-.5, 0, -.5], [.5, 0, -.5], [.5, 0, .5], [-.5, 0, .5]], [0, 1, 0]), 6, glowMat); draw.crack = kind(flat([[0, 1, 0], [1, 1, 0], [1, 0, 0], [0, 0, 0]], [0, 0, 1]), 24, cutMat); }
  const M = () => new T.Matrix4(), e = new T.Euler(), B = M(), J = M(), K = M(), I = M(), ONE = [1, 1, 1], HIT = [1.25, .5, .46];
  const place = (m, x, y, z, rx, ry, rz) => m.makeRotationFromEuler(e.set(rx, ry, rz, 'YXZ')).setPosition(x, y, z);
  /* 关节角：手 aR aL（前后 x、外张 z、内收 y），脚 lR lL，头 hx hy，身子前倾 lean；up 抬高多少像素 */
  const KEYS = ['aR', 'aRz', 'aRy', 'aL', 'aLz', 'aLy', 'lR', 'lL', 'hx', 'hy', 'lean', 'up', 'spread', 'ix'];
  const CAP = [[0, 8, 0, 9.2, 2, 9.2, [.94, .95, .96]], [0, 10.2, 0, 7.6, 2.6, 7.6, [.72, .17, .15]], [.8, 12.6, -.6, 5, 2.4, 5, [.76, .19, .17]], [2.6, 14, -1.4, 2.6, 2.4, 2.6, [.96, .97, .98]]]; // 圣诞帽
  function show(o) {
    const j = o.j, l = World.at(o.x, Math.max(o.y, o.floor || 0) + 1.1, o.z), t = o.hurt > 0 ? HIT : ONE, s = o.scale || 1, k = o.skin;
    place(B, o.x, o.y, o.z, 0, o.ry, 0); if (o.fall) B.multiply(place(K, 0, 0, 0, 0, 0, o.fall)); if (j.lean) B.multiply(place(K, 0, 0, 0, j.lean, 0, 0)); if (s != 1) B.scale(e2.set(s, s, s)); B.multiply(place(K, 0, j.up * P, 0, 0, 0, 0));
    const part = (d, x, y, rx, ry, rz) => { J.multiplyMatrices(B, place(K, x * P, y * P, 0, rx, ry, rz)); d(J, l, t, k); return J; };
    part(draw.body, 0, 12, 0, 0, 0); part(draw.head, 0, 24, j.hx, j.hy, 0); if (o.cap) for (const [x, y, z, w, h, d, c] of CAP) { I.copy(J).multiply(place(K, x * P, y * P, z * P, 0, 0, 0)).scale(e2.set(w, h, d)); draw.box(I, l, c); } part(draw.arm, 6, 22, j.aL, j.aLy, j.aLz); part(draw.leg, -2, 12, j.lR, -j.spread, 0); part(draw.leg, 2, 12, j.lL, j.spread, 0); part(draw.arm, -6, 22, j.aR, j.aRy, -j.aRz);
    if (o.hold && draw[o.hold]) { I.copy(J).multiply(place(K, 0, -9 * P, P, j.ix, -Math.PI / 2, 0)); if (o.hold == 'bow') I.multiply(place(K, 0, 0, 0, 0, 0, -.78)).multiply(place(K, -6 * P, -6 * P, 0, 0, 0, 0)); else I.multiply(place(K, -2 * P, -2 * P, 0, 0, 0, 0)); draw[o.hold](I, l, ONE); }
    if (o.load) { I.copy(B).multiply(place(K, 0, 13 * P, 9 * P, 0, 0, 0)); draw.load(I, l, ONE, TEX.id[o.load]); }
    if (o.floor != null && !o.fall) { place(K, o.x, o.floor + .02, o.z, 0, 0, 0); draw.blob(K.scale(e2.set(.85, 1, .85)), l, ONE, TEX.id.blob); }
  }
  const e2 = new T.Vector3();
  return { skin, show, draw, KEYS, group, place, M, hex, begin: () => kinds.forEach(k => k.begin()), end: () => kinds.forEach(k => k.end()) };
})();
