/* 末日避难所：一座被围起来的加油站。只看状态画画面，自己不记账。
   set({power,wall,crates,beds,people,day,act,light}) 改状态；event('finish'|'join') 演一下收获。 */
const Shelter = (canvas, opt) => {
  const T = THREE, E = Engine, B = E.Boxes, F = Figures, st = E.Stage(canvas, opt), { scene, cam, uniforms: U } = st, R = E.rng(11);
  const s = { power: 1, wall: 20, crates: 12, beds: 4, posts: 2, people: 4, day: 12, act: 'idle', light: 'night' };
  const CONC = 0x6f7776, STEEL = 0x5d696c, RUST = 0x6d5a50, WOOD = 0x7a6e5e, DARK = 0x2b3234;
  const add = (b, m = E.matBlock) => { const o = new T.Mesh(b.geo(), m); o.frustumCulled = false; scene.add(o); return o; };

  /* ---------- 地面 ---------- */
  const g = new B(2);
  for (let x = -44; x < 44; x += 2) for (let z = -44; z < 44; z += 2) {
    const r = Math.hypot(x + 1, z + 1); if (r > 46) continue; const yard = Math.abs(x + 1) < 9 && Math.abs(z + 1) < 9, road = z >= 12 && z < 18;
    const c = road ? [.21, .235, .245] : yard ? [.37, .395, .39] : [.29, .315, .30];
    g.box(x + 1, -.5, z + 1, 2, .5 + (yard || road ? 0 : R() * .12), 2, c, { cell: r < 26 ? .5 : 1, vary: yard ? .07 : road ? .06 : .14, skip: yard || road ? [0, 1, 3, 4, 5] : [3] });
  }
  for (let x = -40; x < 40; x += 3) if (R() > .25) g.box(x, 0, 15, 1.4, .015, .16, 0x7f8886, { vary: .15 });
  for (let i = 0; i < 40; i++) { const x = -8 + R() * 16, z = -3 + R() * 11; g.box(x, 0, z, .2 + R() * .3, .05 + R() * .1, .2 + R() * .3, CONC); }
  add(g);

  /* ---------- 店面、雨棚、油机、发电机、招牌 ---------- */
  const b = new B(4), O = { cell: .5, foot: .7 };
  // 店：缺一块屋顶的平房，橱窗亮着
  b.box(-4, 0, -6, 7, 3.1, 4, 0x808a89, O).box(-4, 3.1, -6, 7.4, .35, 4.4, 0x59656a, { cell: .5 });
  b.box(-5.3, .7, -3.97, 3.2, 1.6, .1, 0xc9b9a0, { glow: 2, cell: .8 });
  for (let i = 0; i < 5; i++) b.box(-6.9 + i * .8, .6, -3.9, .1, 1.8, .1, DARK);
  b.box(-5.3, 1.45, -3.88, 3.3, .1, .08, DARK).box(-5.3, .55, -3.86, 3.5, .12, .16, DARK).box(-5.3, 2.35, -3.8, 3.6, .14, .4, 0x47545a);
  b.at(-5.9, 1.75, -3.86, 0, q => q.box(0, 0, 0, 1.5, .24, .06, WOOD), 0, .12);   // 钉上的木板
  b.box(-2.1, 0, -3.95, 1.1, 2.2, .12, 0x39454a).box(-1.75, 1, -3.86, .08, .2, .06, E.ACCENT);
  b.box(-2.1, 2.5, -3.9, .5, .16, .16, 0xffffff, { glow: 2 });
  // 屋顶：水箱、天线、太阳能板
  b.box(-6.2, 3.45, -6.6, 1.8, .3, 1.8, DARK).box(-6.2, 3.75, -6.6, 1.6, 1.5, 1.6, 0x707c7f, { cell: .4 }).box(-6.2, 5.25, -6.6, 1.2, .2, 1.2, 0x5d686b);
  b.box(-1.4, 3.45, -7, .12, 3.4, .12, DARK).box(-1.4, 6, -7, 1.3, .08, .08, DARK).box(-1.4, 5.4, -7, .9, .08, .08, DARK).box(-1.4, 6.85, -7, .16, .16, .16, 0xffffff, { glow: 5 });
  for (let i = 0; i < 2; i++) b.at(-4 + i * 1.7, 3.6, -5.4, 0, q => q.box(0, 0, 0, 1.4, .08, 1.1, 0x35444e, { cell: .35 }), .45);
  // 雨棚：两排灯条，一角塌了
  const cx = 3.6, cz = .4;
  for (const [x, z] of [[1.4, -1], [5.8, -1], [1.4, 1.8], [5.8, 1.8]]) b.box(x, 0, z, .4, 4.2, .4, 0x7d8786, { cell: .5, foot: .6 }).box(x, 0, z, .7, .35, .7, CONC);
  for (let i = 0; i < 7; i++) for (let j = 0; j < 5; j++) { if ((i == 6 && j > 2) || (i == 5 && j == 4) || (i == 2 && j == 1)) continue; b.box(cx - 3 + i, 4.2, cz - 2 + j, 1, .45, 1, i == 0 || j == 0 || i == 6 || j == 4 ? 0x89928f : 0x6d7776, { cell: .5 }); }
  for (let i = 0; i < 7; i++) if (i < 5) b.box(cx - 3 + i, 4.3, cz + 2.53, 1, .2, .06, E.ACCENT, { vary: .1 });
  b.box(1.9, 4.06, .4, .3, .14, 3.6, 0xffffff, { glow: 3 }).box(4.8, 4.06, 0, .3, .14, 2.8, 0xffffff, { glow: 4 });
  b.at(6.7, 2.2, 2.4, .3, q => q.box(0, 0, 0, 1, .3, 1.6, 0x6d7776, { cell: .5 }), 0, -.9);
  for (const x of [2.6, 4.6]) { b.box(x, 0, .4, .9, .2, 2, CONC, { cell: .5 }); for (const z of [-.2, 1]) b.box(x, .2, z, .6, 1.5, .5, 0x76807f, { cell: .5 }).box(x, 1.2, z + .26, .4, .3, .03, 0x20282b).box(x, 1.7, z, .66, .18, .56, E.ACCENT); }
  // 发电机：油桶、排气管、一圈电缆
  b.box(-6.1, 0, .6, 1.9, .2, 1.3, DARK).box(-6.1, .2, .6, 1.7, .95, 1.1, 0x66726f, { cell: .4 }).box(-6.4, 1.15, .6, .7, .3, .8, 0x4a5558).box(-5.24, .5, .6, .06, .35, .5, 0xffffff, { glow: 5 }).box(-6.7, 1.15, .3, .16, .9, .16, RUST);
  for (const [x, z] of [[-7.5, 1.8], [-7.4, .4], [-6.9, 2.2]]) b.box(x, 0, z, .62, .9, .62, x == -7.4 ? 0x8a5a3a : 0x59666a, { cell: .3 });
  for (let i = 0; i < 7; i++) b.box(-5 + i * .9, 0, 1.6 + Math.sin(i) * .15, .92, .05, .08, 0x1d2325);
  // 篝火桶和坐的东西
  b.box(-1.8, 0, 4.2, .75, .95, .75, RUST, { cell: .25, vary: .2 }).box(-1.8, .9, 4.2, .6, .1, .6, 0xffffff, { glow: 1 }).box(-1.8, .35, 4.59, .3, .2, .03, 0xffffff, { glow: 1 });
  b.box(-3.5, 0, 4.4, .5, .42, 1.6, WOOD, { cell: .4 }).box(-1.6, 0, 6, 1.7, .42, .5, 0x707b78, { cell: .4 }).box(-.2, 0, 3.4, .6, .45, .6, 0x5d6a6c);
  // 集装箱当左墙，车当前墙
  b.box(-8.9, 0, -2.4, 2.3, 2.4, 5.4, 0x52666c, { cell: .45, vary: .1, foot: .6 });
  add(b);
  const car = (q, c) => { q.box(0, .3, 0, 1.8, .6, 4, c, { cell: .5, vary: .1, foot: .7 }).box(0, .9, -.2, 1.5, .6, 2, 0x2e383b, { cell: .5 }).box(0, 1.5, -.2, 1.55, .1, 2.05, c); for (const x of [-.8, .8]) for (const z of [-1.3, 1.3]) q.box(x, 0, z, .3, .6, .7, 0x181d1f); q.box(-.6, .5, 2.01, .3, .2, .04, 0x8b9490).box(.6, .5, 2.01, .3, .2, .04, 0x8b9490); };
  /* 外围分块：挡在镜头和加油站中间的那几块不画 */
  const o = new B(9), outer = [], block1 = (x, z, f) => { const q = new B(9); f(q); const m = add(q), r = Math.hypot(x, z); outer.push([m, x / r, z / r]); };
  o.at(-6.2, 0, 14.2, 1.3, q => car(q, RUST)); o.at(9.8, 0, 16.6, 1.75, q => car(q, 0x5c6b70)); o.at(15, 0, 13.4, 1.2, q => car(q, 0x6b6f66)); o.at(-15, .1, 11, .4, q => car(q, 0x59686a), 0, .15);
  // 外面：枯树、电线杆、塌了的房子，都淹在雾里
  for (let i = 0; i < 46; i++) { const a = R() * 6.283, r = 15 + R() * 17, x = Math.sin(a) * r, z = Math.cos(a) * r; if (z > 9 || (x > 8 && z > 3)) continue; const h = 3.5 + R() * 4.5; block1(x, z, o => { o.box(x, 0, z, .35, h, .35, 0x2c3230, { cell: .5 }); for (let j = 0; j < 4; j++) { const y = h * (.4 + R() * .5), l = .8 + R() * 1.2, d = R() > .5; o.box(x + (d ? (R() - .5) * l : 0), y, z + (d ? 0 : (R() - .5) * l), d ? l : .16, .16, d ? .16 : l, 0x2c3230); } }); }
  for (let i = 0; i < 6; i++) { const x = -27 + i * 11; block1(x + 3, -13.5, o => { o.box(x, 0, -13.5, .3, 9, .3, 0x33302b).box(x, 8, -13.5, 2.2, .18, .18, 0x33302b); if (i < 5) for (let k = 0; k < 11; k++) o.box(x + .5 + k, 7.95 - Math.sin((k + .5) / 11 * 3.14) * 1.1, -13.5, 1.02, .05, .05, 0x1c2123); }); }
  for (const [x, z, w, h, d] of [[-20, -17, 7, 6, 6], [2, -23, 9, 8, 6], [21, -13, 6, 10, 7], [-26, 4, 6, 7, 8], [25, 5, 6, 5, 7]]) block1(x, z, o => { o.box(x, 0, z, w, h, d, 0x3a4446, { cell: 1, vary: .12 }); for (let k = 0; k < 7; k++) o.box(x - w / 2 + R() * w, h, z - d / 2 + R() * d, 1.1, .4 + R() * 1.8, 1.1, 0x3a4446); for (let u = 1; u < w - .5; u += 1.6) for (let v = 1; v < h - 1; v += 2) o.box(x - w / 2 + u + .3, v, z + d / 2 + .02, .8, 1, .05, 0x161c1e); });
  add(o);

  /* ---------- 瞭望塔和探照灯 ---------- */
  const tw = new B(6), TX = 3.6, TZ = -7.1;
  for (const x of [-.95, .95]) for (const z of [-.95, .95]) tw.box(TX + x, 0, TZ + z, .24, 6.2, .24, WOOD, { cell: .5, foot: .6 });
  for (let y = 1; y < 6; y += 1.6) for (const k of [-1, 1]) tw.box(TX, y, TZ + k * .97, 2, .14, .1, WOOD).box(TX + k * .97, y + .6, TZ, .1, .14, 2, WOOD);
  tw.box(TX, 6.2, TZ, 2.7, .2, 2.7, WOOD, { cell: .34, vary: .14 }); for (const k of [-1, 1]) tw.box(TX, 6.4, TZ + k * 1.28, 2.7, .75, .12, 0x66736f, { cell: .4 }).box(TX + k * 1.28, 6.4, TZ, .12, .75, 2.6, 0x66736f, { cell: .4 });
  for (const x of [-1.2, 1.2]) for (const z of [-1.2, 1.2]) tw.box(TX + x, 7.1, TZ + z, .14, 1.7, .14, DARK); tw.box(TX, 8.8, TZ, 3, .22, 3, 0x4d595c, { cell: .5 });
  for (let y = .4; y < 6.2; y += .45) tw.box(TX - .3, y, TZ + 1.12, .7, .07, .07, 0x8a8f88);
  add(tw);
  const beamHead = new T.Mesh(new B(1).box(0, -.25, 0, .5, .5, .6, DARK).box(0, -.2, .32, .4, .4, .06, 0xffffff, { glow: 6 }).geo(), E.matFigure); beamHead.position.set(TX - .9, 7.6, TZ + 1.5); scene.add(beamHead);
  const coneG = new T.ConeGeometry(1, 1, 20, 1, true); coneG.translate(0, -.5, 0); coneG.rotateX(-Math.PI / 2);
  const cone = new T.Mesh(coneG, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { k: { value: 0 }, accent: U.accent }, vertexShader: 'varying float z; void main(){ z=position.z; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float z; uniform float k; uniform vec3 accent; void main(){ float a=floor((1.-z)*8.+.5)/8.; gl_FragColor=vec4((accent*.7+.3)*a*a*k*.16,1.); }' })); cone.layers.set(1); cone.frustumCulled = false; scene.add(cone);

  /* ---------- 天数招牌：原来的油价牌 ---------- */
  const DIG = ['757557', '262227', '71747', '71717', '55711', '74717', '74757', '71122', '75757', '75717'].map((d, i) => i == 0 ? '75557' : i == 1 ? '26227' : d);
  const SX = 3.4, SZ = 2.55, SY = 4.75; let sign = null, signDay = -1;
  { const p = new B(8); for (const k of [-1.1, 1.1]) p.box(SX + k, 4.6, SZ - .3, .16, .9, .16, DARK); p.box(SX, SY + .3, SZ - .25, 3.5, 2.3, .3, 0x2a3336, { cell: .4 }).box(SX, SY + 2.6, SZ - .2, 3.7, .16, .5, 0x59656a).box(SX, SY + .16, SZ - .2, 3.7, .14, .5, 0x59656a); add(p); }
  function setDay(n) {
    if (n == signDay) return; signDay = n; if (sign) { scene.remove(sign); sign.geometry.dispose(); }
    const q = new B(1), t = String(n), px = t.length > 2 ? .26 : .34, w = t.length * 4 * px - px; [...t].forEach((c, i) => { for (let y = 0; y < 5; y++) for (let x = 0; x < 3; x++) if (+DIG[c][y] >> (2 - x) & 1) q.box(SX - w / 2 + (i * 4 + x + .5) * px, SY + 1.45 + (2 - y) * px - px / 2, SZ - .07, px * .88, px * .88, .06, 0xffffff, { glow: 7 }); });
    sign = new T.Mesh(q.geo(), E.matBlock); sign.frustumCulled = false; scene.add(sign);
  }

  /* ---------- 围墙：先木板，再钢板，再沙袋 ---------- */
  const seg = []; for (let i = -4; i < 4; i++) { const k = i * 2 + 1; if (Math.abs(k) != 1) seg.push([k, 9, 0]); seg.push([9, k, Math.PI / 2], [k, -9, Math.PI]); if (k > 0 || k < -5) seg.push([-9, k, -Math.PI / 2]); }
  const pr = ([x, z]) => (z == 9 ? 0 : x == 9 ? 1 : x == -9 ? 2 : 3) + R() * 1.4; seg.forEach(q => q.push(pr(q))); seg.sort((a, c) => a[3] - c[3]);
  const inst = (f, m = E.matBlock) => { const q = new B(12); f(q); const i = new T.InstancedMesh(q.geo(), m, 64); i.frustumCulled = false; i.count = 0; scene.add(i); return i; };
  const post = inst(q => { q.box(-1, 0, 0, .18, 2.2, .18, WOOD, { cell: .5, foot: .6 }).box(1, 0, 0, .18, 2.2, .18, WOOD, { cell: .5, foot: .6 }); for (let k = 0; k < 4; k++) q.box(0, .4 + k * .5, 0, 2, .04, .04, 0x525c5e); });
  const plank = inst(q => { for (let k = 0; k < 5; k++) q.at(0, .12 + k * .46, .1, 0, w => w.box(0, 0, 0, 2.08, .38, .1, k == 3 ? 0x8b7d69 : WOOD, { cell: .5, vary: .12 }), 0, (k * 7 % 5 - 2) * .015); });
  const steel = inst(q => { q.box(-.5, 0, .24, .98, 2.7, .12, 0x6b797c, { cell: .45, vary: .1, foot: .6 }).box(.5, 0, .26, .98, 2.95, .12, 0x5b6a6e, { cell: .45, vary: .1, foot: .6 }); for (let k = -3; k < 4; k++) q.at(k * .3, 2.8, .3, 0, w => w.box(0, 0, 0, .07, .6, .07, 0x818c8d), .5); q.box(.5, 1.3, .33, .98, .14, .02, E.ACCENT); });
  const bags = inst(q => { for (let r = 0; r < 3; r++) for (let k = 0; k < 3 - (r == 2); k++) q.box(-.66 + k * .66 + (r % 2 ? .1 : 0), r * .3, .75 - r * .1, .62, .28, .42, 0x7d7a6a, { vary: .12 }); });
  const d0 = new T.Object3D(), put = (m, i, x, y, z, ry, k = 1) => { d0.position.set(x, y, z); d0.rotation.set(0, ry, 0); d0.scale.set(1, k, 1); d0.updateMatrix(); m.setMatrixAt(i, d0.matrix); m.instanceMatrix.needsUpdate = true; };
  seg.forEach((q, i) => put(post, i, q[0], 0, q[1], q[2])); post.count = seg.length;
  let shown = 0; const drawn = [0, 0, 0]; // 已经画出来的墙，慢慢追上 s.wall
  function wall(dt) { const goal = Math.min(seg.length * 3, s.wall); shown += (goal - shown) * Math.min(1, dt * 1.6); if (Math.abs(goal - shown) < .002) shown = goal; [plank, steel, bags].forEach((m, k) => { const v = Math.max(0, Math.min(seg.length, shown - k * seg.length)), n = Math.ceil(v); for (let i = Math.max(0, Math.min(n, drawn[k]) - 1); i < n; i++) put(m, i, seg[i][0], 0, seg[i][1], seg[i][2], Math.max(.02, Math.min(1, v - i))); m.count = drawn[k] = n; }); }
  // 大门：两扇，夜里关、有人进出就开
  const gate = [-1, 1].map(k => { const h = new T.Mesh(new B(3).box(-k * 1, .1, 0, 1.96, 2.5, .14, 0x59676b, { cell: .4, vary: .1 }).box(-k * 1, .5, .09, 1.96, .14, .04, E.ACCENT).box(-k * 1, 2, .09, 1.96, .14, .04, E.ACCENT).geo(), E.matBlock); h.position.set(k * 2, 0, 9); scene.add(h); return h; }); let gateK = 0;
  { const p = new B(3); for (const x of [-2.15, 2.15]) p.box(x, 0, 9, .34, 3.4, .34, DARK, { cell: .5 }).box(x, 3.4, 9, .4, .3, .4, 0xffffff, { glow: 6 }); add(p); }

  /* ---------- 物资、菜箱 ---------- */
  const crateM = inst(q => q.box(0, 0, 0, .8, .62, .7, 0x877b68, { cell: .4, vary: .1 }).box(0, .24, 0, .83, .12, .73, E.ACCENT)), slot = []; for (let y = 0; y < 3; y++) for (let z = 0; z < 2; z++) for (let x = 0; x < 6 - y; x++) slot.push([.3 + x * .9 + y * .45, y * .63, -4.3 + z * .8]);
  const bedM = inst(q => { q.box(0, 0, 0, 1.3, .4, .8, WOOD, { cell: .4 }).box(0, .4, 0, 1.15, .05, .65, 0x3a3531); for (let i = 0; i < 8; i++) q.box(-.42 + (i % 4) * .28, .42, i < 4 ? -.17 : .17, .16, .25 + (i * 7 % 5) * .07, .16, 0x5f7a5c, { vary: .15 }); }), bedAt = []; for (let i = 0; i < 8; i++) bedAt.push([-7.4 + (i % 2) * 1.6, 0, 4 + (i >> 1) * 1.05]);
  let popC = 0, popB = 0; const pile = (m, at, n, v) => { v += Math.sign(n - v) * Math.min(Math.abs(n - v), .06); const c = Math.min(at.length, Math.ceil(v)); for (let i = 0; i < c; i++) put(m, i, at[i][0], at[i][1] + (i == c - 1 ? (1 - Math.min(1, v - i || 1)) * 1.4 : 0), at[i][2], (i * 37 % 7 - 3) * .02); m.count = c; return v; };

  // 墙头灯：修好一次发电机多一盏
  const postAt = [[8.7, 8.7], [-8.7, 8.7], [8.7, 0], [-8.7, 3], [8.7, -8.7], [5, 8.8], [-8.7, -6], [-5, 8.8]], postM = inst(q => q.box(0, 0, 0, .16, 4, .16, DARK, { cell: .5 }).box(0, 4, 0, .5, .3, .5, 0xffffff, { glow: 4 }).box(0, 4.3, 0, .62, .1, .62, DARK)), postG = E.glows(8); let popP = 0;
  postAt.forEach(q => postG.add1(q[0], 4.15, q[1], 4, 3.2)); scene.add(postG);

  /* ---------- 灯 ---------- */
  const L = [[-1.8, 1.5, 4.2, 6.5], [-5.2, 1.7, -2.6, 6], [2, 3.7, .6, 7], [4.8, 3.7, .2, 7], [-4.6, 1.1, .8, 4.2], [0, 3.6, 9.4, 7], [0, -9, 0, 1], [3.4, 6.2, 5, 5]];
  L.forEach((q, i) => U.lampP.value[i].set(...q));
  const GLOW = [0, 1, 2, 3, 4, 5, 6, 7], lampV = new Array(8).fill(0), gl = E.glows(40);
  gl.add1(-1.8, 1.3, 4.2, 1, 5); gl.add1(-5.3, 1.6, -3.7, 2, 5.5); gl.add1(1.9, 4, .4, 3, 4.5); gl.add1(4.8, 4, .2, 4, 4.5); gl.add1(-5.1, .7, .6, 5, 1.8); gl.add1(-1.4, 6.95, -7, 5, 1.6); gl.add1(-2.15, 3.55, 9, 6, 2.6); gl.add1(2.15, 3.55, 9, 6, 2.6); gl.add1(SX, SY + 1.4, SZ + .2, 7, 6.5); scene.add(gl);
  /* 灯按这个次序灭：招牌最后，火桶永远不灭 */
  const TH = [-1, .3, .72, .56, .44, .86, 0, .14];
  let flash = 0, flashAt = [0, 2, 0];
  // 飘灰
  const ashN = 260, ashG = new T.BufferGeometry(), ashP = new Float32Array(ashN * 3); for (let i = 0; i < ashN * 3; i += 3) { ashP[i] = R() * 36 - 18; ashP[i + 1] = R() * 14; ashP[i + 2] = R() * 36 - 18; } ashG.setAttribute('position', new T.BufferAttribute(ashP, 3));
  const ash = new T.Points(ashG, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, px: { value: 1 }, fogC: U.fogC }, vertexShader: 'uniform float t,px; void main(){ vec3 p=position; p.y=mod(p.y-t*.5,14.); p.x+=sin(t*.4+position.z)*1.2+mod(t*.35,36.); p.x=mod(p.x+18.,36.)-18.; vec4 q=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*q; gl_PointSize=max(1.5,px*.07/-q.z); }', fragmentShader: 'uniform vec3 fogC; void main(){ gl_FragColor=vec4(fogC*1.7+.12,.6); }' })); ash.layers.set(1); ash.frustumCulled = false; scene.add(ash);

  // 天幕：雾色往上变深
  const dome = new T.Mesh(new T.SphereGeometry(60, 16, 10), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { fogC: U.fogC }, vertexShader: 'varying float y; void main(){ y=position.y/60.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float y; uniform vec3 fogC; void main(){ gl_FragColor=vec4(fogC*(1.05-floor(clamp(y*1.6,0.,1.)*9.)/9.*.62),1.); }' })); dome.layers.set(1); dome.renderOrder = -1; scene.add(dome);

  /* ---------- 天色：天一直没亮透 ---------- */
  const LIGHTS = { // 天光, 地光, 斜光, 雾
    night: [[.34, .42, .47], [.15, .19, .22], [.40, .52, .60], [.150, .195, .220]], day: [[.60, .66, .67], [.30, .34, .35], [.42, .46, .46], [.40, .455, .465]],
    dusk: [[.44, .50, .53], [.21, .25, .27], [.46, .50, .52], [.245, .290, .310]], sleep: [[.25, .33, .38], [.11, .145, .17], [.34, .45, .53], [.115, .155, .18]], dawn: [[.55, .56, .55], [.27, .28, .28], [.80, .58, .40], [.46, .40, .355]] };
  const sky = LIGHTS.night.map(c => new T.Vector3(...c)), tmp = new T.Vector3();
  const mood = k => LIGHTS[s.light].forEach((c, i) => { sky[i].lerp(tmp.set(...c), k); [U.sky, U.gnd, U.moon, U.fogC][i].value.copy(sky[i]); });

  /* ---------- 找路 ---------- */
  const N = 26, key = (x, z) => (Math.round(z) + 9) * N + Math.round(x) + 13, block = new Uint8Array(N * 28);
  const bar = (x0, x1, z0, z1) => { for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) block[key(x, z)] = 1; };
  bar(-8, -1, -8, -4); bar(-10, -8, -5, 0); bar(0, 5, -4, -3); bar(3, 5, -8, -6); bar(-8, -5, 0, 2); bar(-8, -5, 4, 7); bar(3, 3, 0, 1); bar(5, 5, 0, 1); bar(-2, -2, 4, 4); bar(-13, -2, 9, 9); bar(2, 12, 9, 9); bar(9, 9, -9, 9); bar(-9, 9, -9, -9); bar(-9, -9, -9, 9); bar(-8, -4, 13, 15);
  function path(ax, az, bx, bz) {
    const s0 = key(ax, az), e = key(bx, bz), from = new Int32Array(N * 28).fill(-1), q = [s0]; from[s0] = s0; let best = s0, bd = 1e9;
    for (let h = 0; h < q.length; h++) { const c = q[h], x = c % N - 13, z = (c / N | 0) - 9, d = Math.hypot(x - bx, z - bz); if (d < bd) { bd = d; best = c; } if (c == e) break; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Z = z + dz; if (X < -13 || X > 12 || Z < -9 || Z > 18) continue; const k = key(X, Z); if (block[k] || from[k] >= 0) continue; from[k] = c; q.push(k); } }
    const out = []; for (let c = best; c != s0; c = from[c]) out.unshift([c % N - 13, (c / N | 0) - 9]); return out;
  }

  /* ---------- 人 ---------- */
  const folk = F.crowd(F.survivor(), 10), dead = F.crowd(F.shade(), 48); scene.add(folk, dead);
  const TINT = [[1, 1, 1], [.86, .93, 1], [1.06, 1, .9], [.8, .86, .84], [1.1, 1.06, 1.04], [.9, .84, .82], [1, .95, 1.05], [.95, 1.05, 1]], men = [];
  const spawn = (i, x, z) => ({ i, x, z, ry: 0, t: R() * 9, tint: TINT[i % 8], pose: 'stand', job: '', step: 0, wait: 0, way: [], scale: 1.5 + (i * 5 % 3 - 1) * .07 });
  const SEAT = [[-3.35, 4.1, 1.57], [-1.4, 5.9, 3.14], [-.3, 3.5, -1.9], [-3.35, 4.9, 1.57], [-2, 5.9, 3.14], [-2.4, 2.7, .3], [-.4, 4.8, -1.57]];
  const STAND = [[-3.1, 3.4], [-.6, 3.2], [-3, 5.2], [-.5, 5.2], [-1.8, 2.8], [-1.8, 5.6], [-3.4, 4.3]];
  /* 每种活一串步骤：[到哪, 朝哪, 动作, 几秒, 手里拿什么走过去] */
  const face1 = seg.filter(q => q[1] == 9 && q[0] >= -3); // 四面墙照样长，人只在默认视角看得见的大门两边干活
  function plan(m) {
    const k = m.i - 1, n = Math.floor(s.wall) % seg.length, sg = face1[(n + (k >> 1)) % face1.length], inx = Math.sin(sg[2]), inz = Math.cos(sg[2]);
    const out = sg[1] == 9 || sg[0] == 9 ? 1.25 : -1.1, off = k % 2 ? .55 : -.55; // 前墙右墙在外面干，看得见
    const atWall = [sg[0] + inx * out + inz * off, sg[1] + inz * out - inx * off], face = sg[2] + (out > 0 ? Math.PI : 0);
    const crank = [[-4.7, .7, -1.57], [-6, 2.35, 3.14], [-4.6, 1.6, -2.2]], pack = [.6 + k * .9, -2, 3.14];
    switch (s.act) {
      case 'wall': return k < 2 || k == 3 ? [[pack[0], pack[1], 3.14, 'search', 1.2, 'hammer'], [...atWall, face, 'hammer', 14, 'hammer'], [atWall[0] + inz * .3, atWall[1] - inx * .3, face, 'hammer', 14, 'hammer'], [...atWall, face, 'hammer', 20, 'hammer']] : [[pack[0], pack[1], 3.14, 'search', 1.4], [atWall[0], atWall[1], face, 'stand', 1, 'crate']];
      case 'power': return k < 2 ? [[...crank[k], 'crank', 9]] : [[pack[0], pack[1], 3.14, 'search', 1.4], [crank[2][0] + (k > 3 ? 1 : 0), crank[2][1] + (k % 2) * 1.1, crank[2][2], 'stand', 1, 'crate']];
      case 'scavenge': return [[-6.6 + k * 1.15, 12.3, (k % 3 - 1) * .4, 'search', 4], [pack[0], pack[1], 3.14, 'stand', .8, 'crate']];
      case 'house': return k < 2 ? [[-4.6, 4 + k * 2.2, -1.57, 'search', 6], [-4.6, 5 + k * 1.6, -1.57, 'search', 6]] : [[1.2 + (k - 2) * 1.4, 4.2 + (k % 2) * 1.6, 0, 'sweep', 6, 'broom'], [-3.4 + (k - 2) * 1.3, 1 - (k % 2) * 1.6, 0, 'sweep', 6, 'broom']];
      case 'sleep': return [[-2.1, -3.6, 3.14, 'gone', 99]];
      case 'dawn': { const q = SEAT[k % 7], a = Math.atan2(q[0] + 1.8, q[1] - 4.3); return [[q[0] + Math.sin(a) * .45, q[1] + Math.cos(a) * .45, 0, 'cheer', 3], [...q, 'sit', 60]]; } // 站在自己座位外侧欢呼，再坐下
      case 'rest': return [[...SEAT[k % 7], 'sit', 60]];
      default: { if (s.power > .55) return [[...SEAT[k % 7], 'sit', 60]]; const p = STAND[k % 7]; return [[p[0], p[1], Math.atan2(p[0] + 1.8, p[1] - 4.2), 'wary', 60]]; }
    }
  }
  function move(m, dt) {
    m.t += dt; const job = s.act + (s.act == 'idle' && s.power <= .55 ? '!' : '') ; if (m.join) { m.join -= dt; if (m.join <= 0) m.join = 0; }
    if (m.job != job) { m.job = job; m.step = 0; m.go = null; m.wait = 0; }
    if (!m.go) { const p = plan(m); m.go = p[m.step % p.length]; m.way = keepRight(m, path(m.x, m.z, m.go[0], m.go[1])); if (!block[key(m.go[0], m.go[1])]) m.way.push([m.go[0], m.go[1]]); m.wait = m.go[4]; m.hid = false; }
    if (m.way.length != m.left) { m.left = m.way.length; m.stuck = 0; } else m.stuck += dt; if (m.stuck > 1.6) { m.stuck = 0; m.free = 1.2; } m.free = Math.max(0, (m.free || 0) - dt); // 一格走了 1.6 秒还没到就是互相让住了，先不让
    m.hold = Math.max(0, (m.hold || 0) - dt); if (m.way.length && !m.free && !m.hold && behind(m)) m.hold = .5; // 一等就等半秒，不一格走一格停
    if (m.way.length && !m.free && m.hold) { const c = m.go[5] == 'crate'; m.pose = c ? 'carry' : 'stand'; m.tool = c ? 'crate' : null; if (c) m.t -= dt; }
    else if (m.way.length) { const [x, z] = m.way[0], dx = x - m.x, dz = z - m.z, d = Math.hypot(dx, dz), v = dt * (m.go[5] == 'crate' ? 1.9 : 2.5); if (d < v || d < .02) { m.x = x; m.z = z; m.way.shift(); } else { m.x += dx / d * v; m.z += dz / d * v; turn(m, Math.atan2(dx, dz), dt * 9); } m.pose = m.go[5] == 'crate' ? 'carry' : 'walk'; m.tool = m.go[5]; }
    else { turn(m, m.go[2], dt * 7); m.pose = m.go[3]; m.tool = m.pose == 'hammer' ? 'hammer' : m.pose == 'sweep' ? 'broom' : null; m.wait -= dt; if (m.pose == 'gone') m.hid = true; else if (m.wait <= 0) { m.step++; m.go = null; } }
  }
  /* 各走右边，对面来人时错得开 */
  const keepRight = (m, w) => w.map((q, i) => { const a = w[i - 1] || [m.x, m.z], b = w[i + 1] || q, dx = b[0] - a[0], dz = b[1] - a[1], d = Math.hypot(dx, dz) || 1; return [q[0] - dz / d * .32, q[1] + dx / d * .32]; });
  /* 走路排队：前面近处有人同向走就等一步，不会叠成一个人；完全站在一处时号小的先走 */
  const behind = m => men.some(o => { if (o == m || !o.i || o.hid || !o.way.length || o.job != m.job) return false; const dx = o.x - m.x, dz = o.z - m.z, d = Math.hypot(dx, dz); if (d > .8) return false; if (d < .05) return o.i < m.i; const [x, z] = m.way[0], [ox, oz] = o.way[0]; return (x - m.x) * dx + (z - m.z) * dz > 0 && (dx * (ox - o.x) + dz * (oz - o.z) >= 0) && ((o.x - ox) * -dx + (o.z - oz) * -dz > 0 || o.i < m.i); });
  /* 擦身而过时让开一点，只推正在走的人，不推进墙里 */
  function apart(dt) {
    for (let a = 1; a < men.length; a++) for (let b = a + 1; b < men.length; b++) {
      const p = men[a], q = men[b]; if (p.hid || q.hid || !p.way.length && !q.way.length) continue;
      let dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz); if (d >= .7) continue; if (d < .02) { dx = Math.cos(a * 2.4); dz = Math.sin(a * 2.4); d = 1; }
      const v = Math.min(.7 - d + .02, dt * 2.6) / d;
      [[p, -1], [q, 1]].forEach(([m, k]) => { if (m.way.length < 2 || m.free) return; const x = m.x + dx * v * k, z = m.z + dz * v * k; if (!block[key(x, z)]) { m.x = x; m.z = z; } });
    }
  }
  const turn = (m, a, k) => { let d = a - m.ry; d = Math.atan2(Math.sin(d), Math.cos(d)); m.ry += d * Math.min(1, k); };

  /* ---------- 墙外的影子 ---------- */
  const shades = []; for (let i = 0; i < 46; i++) { const a = i % 3 ? i * 2.39996 + R() * .5 : (i / 46 - .5) * 2.4 + .3; shades.push({ a, r: 34, k: R(), x: 0, z: 0, t: R() * 20, ry: 0, scale: 1.4 + R() * .4, pose: 'lurk', tint: [.8 + R() * .5, .85 + R() * .4, .85 + R() * .4], push: 0 }); }
  const free = (x, z) => Math.max(Math.abs(x), Math.abs(z)) > 10.6;
  function haunt(dt, bx, bz) {
    const fear = s.act == 'sleep' || s.act == 'rest' ? 0 : 1 - s.power, n = 5 + Math.round(fear * 41), calm = s.light == 'dawn';
    shades.forEach((z, i) => {
      const on = i < n && !calm, near = 11 + z.k * 5 + (i % 3) * .8, want = on ? 24 - fear * (24 - near) + (i % 4) * (1 - fear) * 1.6 : 40;
      z.push = Math.max(0, z.push - dt * .25); if (bx !== null && Math.hypot(z.x - bx, z.z - bz) < 2.8) z.push = 1;
      const goal = want + z.push * 5, d = goal - z.r, v = Math.min(Math.abs(d), dt * (d > 0 ? 3.2 : 1.5)); z.r += Math.sign(d) * v; z.a += Math.sin(z.t * .13 + i) * dt * .008;
      z.x = Math.sin(z.a) * z.r; z.z = Math.cos(z.a) * z.r; if (!free(z.x, z.z)) { const q = 10.7 / Math.max(Math.abs(z.x), Math.abs(z.z)); z.x *= q; z.z *= q; }
      z.t += dt * (1 + z.k * .3); turn(z, Math.atan2(-z.x, -z.z) + (d > .3 && v > 0 ? Math.PI * (z.push > .5 ? 1 : 0) : 0), dt * 2.5); z.pose = Math.abs(d) > .25 ? 'shamble' : 'lurk';
    });
    const vis = shades.filter(z => z.r < 38); dead.show(vis); return vis.filter(z => z.r < 19).length;
  }

  /* ---------- 镜头 ---------- */
  const view = { yaw: .38, pitch: .42, zoom: 1, vy: 0 }; let auto = 0, still = matchMedia('(prefers-reduced-motion: reduce)').matches, shake = 0;
  function aim(dt) {
    auto += dt; const a = cam.aspect, wide = Math.min(1, a / 1.1), half = Math.tan(cam.fov * Math.PI / 360), fit = Math.max(10.4 / (half * a), 9.4 / half); // 竖屏按宽放，横条按高放
    const dist = fit * (st.shift[0] ? 1.02 : a < 1 ? .92 : a > 1.9 ? .72 : .86) / view.zoom, y = view.yaw + (still ? 0 : Math.sin(auto * .09) * .1), p = view.pitch;
    const ty = a < 1 ? 1.6 : 2.6; cam.position.set(Math.sin(y) * Math.cos(p) * dist, ty + Math.sin(p) * dist, Math.cos(y) * Math.cos(p) * dist); cam.lookAt(-.3, ty + (opt && opt.lift || 0), 0); const cx = Math.sin(y), cz = Math.cos(y); outer.forEach(q => { const d = q[1] * cx + q[2] * cz; q[0].visible = d < (q[0].visible ? .4 : .3); }); cam.near = Math.max(1, dist - 45); cam.far = dist + 75; cam.updateProjectionMatrix();
  }

  /* ---------- 每一格 ---------- */
  let time = 0, near = 0, fear = 0; const from = new T.Vector3(), to = new T.Vector3();
  function step(dt) {
    dt = Math.min(dt, .1); time += dt; fear += ((s.act == 'sleep' || s.act == 'rest' ? 0 : 1 - s.power) - fear) * dt * .8; U.fogR.value.set(14 - fear * 2.5, 36 - fear * 9); mood(Math.min(1, dt * .9)); setDay(s.day); wall(dt); popC = pile(crateM, slot, Math.min(slot.length, s.crates), popC); popB = pile(bedM, bedAt, Math.min(8, s.beds), popB);
    popP = pile(postM, postAt.map(q => [q[0], 0, q[1]]), Math.min(8, s.posts), popP); postG.geometry.setDrawRange(0, Math.floor(popP + .01));
    flash = Math.max(0, flash - dt * 1.1);
    for (let i = 0; i < 8; i++) { let v = i == 6 ? 0 : s.power > TH[i] ? 1 : 0; if (s.act == 'sleep' && i > 0) v = i == 7 ? .6 : i == 5 ? .5 : 0; const e = s.power - TH[i]; if (v && e < .05 && s.act == 'idle' && i) v = Math.sin(time * 31 + i) + Math.sin(time * 17) > -.4 ? .8 : .1; // 快灭的那盏先闪
      lampV[i] += (v - lampV[i]) * Math.min(1, dt * 9); U.lampI.value[i] = lampV[i] * [1.15, .95, 1, 1, .8, .85, 0, .5][i] * (i == 0 ? .92 + .08 * Math.sin(time * 9) * Math.sin(time * 5.3) : 1); }
    U.glowI.value = [0, lampV[0], lampV[1], lampV[2], lampV[3], lampV[4], lampV[5], .35 + lampV[7] * .65, 0, 0, .9, s.light == 'dawn' ? .3 : .85];
    if (flash > 0) { U.lampP.value[6].set(...flashAt, 13); U.lampI.value[6] = flash > .7 ? 1.5 : flash * 1.6; }
    else { const q = men.find(m => m.i && m.pose == 'hammer'); if (q) U.lampP.value[6].set(q.x + .4, 2.6, q.z + 1, 5.5); work += ((q ? .95 : 0) - work) * Math.min(1, dt * 4); U.lampI.value[6] = work; } // 干活的人带着一盏工作灯
    const a = time * .22, on = (s.act == 'sleep' ? .5 : 1) * lampV[5]; from.copy(beamHead.position); to.set(Math.sin(a) * 15.5, .6, Math.cos(a) * 15.5); beamHead.lookAt(to); from.addScaledVector(tmp.copy(to).sub(from).normalize(), .5); st.spot(from, to, on);
    const len = from.distanceTo(to); cone.position.copy(from); cone.lookAt(to); cone.scale.set(len * .165, len * .165, len); cone.material.uniforms.k.value = on;
    const n = Math.max(1, Math.min(8, s.people)); while (men.length < n) { const i = men.length, q = i && plan({ i, step: 0 })[0], m = spawn(i, i ? STAND[(i - 1) % 7][0] : 0, i ? STAND[(i - 1) % 7][1] : 0); if (joining) { m.x = 11; m.z = 14; joining = 0; } men.push(m); } men.length = n;
    men.forEach((m, i) => { if (i) return move(m, dt); m.t += dt; m.y = 6.4; m.x = TX - .2; m.z = TZ + .5; m.ry = Math.atan2(to.x - TX, to.z - TZ); m.pose = s.power > .3 ? 'stand' : 'wary'; });
    apart(dt); folk.show(men.filter(m => !m.hid)); near = haunt(dt, on > .3 ? to.x : null, to.z);
    const out = men.some(m => m.i && Math.hypot(m.x, m.z - 9) < 3.4); gateK += ((out ? 1 : 0) - gateK) * Math.min(1, dt * 3); gate[0].rotation.y = gateK * 1.5; gate[1].rotation.y = -gateK * 1.5;
    ash.material.uniforms.t.value = still ? 0 : time; aim(dt);
  }
  let joining = 0, work = 0;
  const api = { state: s, view, men, stage: st, step, get near() { return near; }, get lamps() { return lampV.filter((v, i) => i != 6 && i != 0 && v > .4).length; },
    set(o) { Object.assign(s, o); }, event(k) { if (k == 'finish') { flash = 1; flashAt = s.act == 'scavenge' ? [3, 2.5, -4.5] : s.act == 'power' ? [-5, 2.5, 1.5] : s.act == 'house' ? [-5, 2.5, 5] : [seg[Math.floor(s.wall) % seg.length][0] * .85, 2.5, seg[Math.floor(s.wall) % seg.length][1] * .85]; } if (k == 'join') joining = 1; },
    /* 一步到位：换幕、截图用 */
    settle(sec = 14) { for (let i = 0; i < sec * 10; i++) step(.1); mood(1); }, resize() { st.size(canvas.clientWidth, canvas.clientHeight); }, draw: () => st.draw() };
  /* 播放：每秒 30 格封顶，20 秒没人碰降到 15 格，切后台停；连着掉帧就降清晰度 */
  let raf = 0, last = 0, seen = performance.now(), slow = 0; api.fps = 0;
  const loop = n => { raf = requestAnimationFrame(loop); const gap = n - seen > 2e4 ? 1000 / 15 : 1000 / 30, d = n - last; if (d < gap - 3) return; last = n; step(d / 1000); st.draw(); api.fps += (1000 / d - api.fps) * .06; if (d < 400) { slow = d > gap * 1.45 ? slow + 1 : Math.max(0, slow - .5); if (slow > 24 && st.dpr > 1.1) { st.setDpr(Math.max(1.1, st.dpr - .45)); slow = 0; } } };
  api.play = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }; api.stop = () => { cancelAnimationFrame(raf); raf = 0; }; api.touch = () => { seen = performance.now(); };
  // 手指：左右转、上下抬、双指放大
  const pt = new Map(); let pin = 0;
  canvas.addEventListener('pointerdown', e => { pt.set(e.pointerId, e); canvas.setPointerCapture(e.pointerId); pin = 0; api.touch(); });
  canvas.addEventListener('pointermove', e => { const o = pt.get(e.pointerId); if (!o) return; api.touch(); if (pt.size == 1) { view.yaw -= (e.clientX - o.clientX) * .007; view.pitch = Math.max(.12, Math.min(1.1, view.pitch + (e.clientY - o.clientY) * .005)); } pt.set(e.pointerId, e); if (pt.size == 2) { const [a, c] = [...pt.values()], d = Math.hypot(a.clientX - c.clientX, a.clientY - c.clientY); if (pin) view.zoom = Math.max(.75, Math.min(2.6, view.zoom * d / pin)); pin = d; } });
  for (const k of ['pointerup', 'pointercancel']) canvas.addEventListener(k, e => { pt.delete(e.pointerId); pin = 0; });
  canvas.addEventListener('wheel', e => { e.preventDefault(); api.touch(); view.zoom = Math.max(.75, Math.min(2.6, view.zoom * Math.exp(-e.deltaY * .001))); }, { passive: false });
  api.resize(); mood(1); return api;
};
