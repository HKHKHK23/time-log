/* 小屋：一个小人照时间记录里正在做的事动。Desk(canvas) → { set, day, light, nod, cheer, play, stop, step, draw } */
const Desk = (canvas, opt = {}) => {
  const { T, Atlas, Mesh, tone, hash, material, plain, sortFor, setLight, relight } = Vox, C = Cast, { P: POSE, A: ACT, JOB, OVER, PLACE, ease, clamp } = Acts, S = Math.sin, PI = Math.PI;
  const R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power', preserveDrawingBuffer: true }); R.outputColorSpace = T.LinearSRGBColorSpace || 'srgb-linear'; R.setClearColor(0x0e1219);
  const scene = new T.Scene(), home = new T.Group(), cam = new T.PerspectiveCamera(30, 1, 30, 1600);
  scene.add(home);
  /* 房间 */
  const A = new Atlas(1024), SA = new Atlas(64), { room, walls, sash, drapes, wWall, win, top: TOP, chair, base, screens } = Room.build(A, SA), gR = sortFor(room.build(), [150, 230, 260]), gC = chair.build(), gB = base.build(), gS = screens.build(), mRoom = plain(A.tex()), mScr = plain(SA.tex());
  { const m = new T.Mesh(gR, mRoom); m.renderOrder = 5; home.add(m, new T.Mesh(gS, mScr)); for (const w of walls) { w.g = new T.Mesh(w.m.build(), mRoom); w.g.renderOrder = 6; home.add(w.g); } }
  /* 窗：下扇往上推就开了，窗帘上端不动、下摆跟着风轻轻动。都挂在窗那面墙上，墙落下时一起落 */
  const mGlass = new T.MeshBasicMaterial({ color: 0xf2fbff, transparent: true, opacity: .3, depthWrite: false }), glass = (y, h, x, to) => { const m = new T.Mesh(new T.PlaneGeometry(win.z[1] - win.z[0] - 3, h), mGlass); m.rotation.y = PI / 2; m.position.set(x, y + h / 2, (win.z[0] + win.z[1]) / 2); m.renderOrder = 7; to.add(m); };
  const lift = new T.Mesh(sash.build(), mRoom); lift.renderOrder = 6; wWall.g.add(lift); glass(win.y[0] + 15.4, 13.4, win.x - 2.2, wWall.g); glass(win.y[0] + 1.4, 13.6, win.x - 1.2, lift);
  /* 窗外的天：跟着早晚变色，夜里有几颗星 */
  const SKY = { day: [0x8fc8ec, 0xd8eef8], dusk: [0x6f7fb8, 0xf2b48a], night: [0x0e1736, 0x24356a], sleep: [0x0a1029, 0x182450] }, skyA = new Atlas(32), sky = new T.Mesh(new T.PlaneGeometry(win.z[1] - win.z[0], win.y[1] - win.y[0]), plain(skyA.tex())); sky.rotation.y = PI / 2; sky.position.set(win.x - 3.1, (win.y[0] + win.y[1]) / 2, (win.z[0] + win.z[1]) / 2); wWall.g.add(sky);
  const skyTo = k => { const [a, b] = SKY[k]; for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const f = Math.floor(y / 4) / 7, star = k != 'day' && k != 'dusk' && hash(x, y, 5) < .012; skyA.set(x, y, [16, 8, 0].map(q => star ? 230 : (b >> q & 255) + ((a >> q & 255) - (b >> q & 255)) * f)); } skyA.t.needsUpdate = true; mGlass.opacity = k == 'day' ? .3 : k == 'dusk' ? .18 : .06; };
  const sway = drapes.map(m => { const g = new T.Mesh(m.build(), mRoom), o = new T.Group(); g.position.y = -50; o.position.y = 50; g.renderOrder = 6; o.add(g); wWall.g.add(o); g.position.x = -win.x; o.position.x = win.x; return o; }); /* 房间最后画：被人挡住的地方就不用算了，省电 */ const seat = new T.Group(), top = new T.Group(); for (const [g, to] of [[gB, seat], [gC, top]]) { const m = new T.Mesh(g, mRoom); m.position.set(5.5, 0, 7.5); to.add(m); } seat.add(top); home.add(seat);
  let light = ''; const lit = () => { const L = here == 'gym' ? Gym.LIGHT : Room.LIGHT[light]; setLight(L.amb, L.lamps); }, relit = k => { if (k == light) return; light = k; const L = Room.LIGHT[k]; for (const m of [room, sash, ...drapes, ...walls.map(w => w.m), chair, base]) relight(m, L.amb, L.lamps); lit(); skyTo(k); };
  /* 健身房：第一次运动时才搭。here 是现在演的是哪间屋 */
  let here = 'home', gym = null;
  function gymBuild() {
    const A = new Atlas(1024), G = Gym.build(A), g = new T.Group(), m = plain(A.tex()), PA = new Atlas(256), mp = material(null, 0); for (const q of [G.room, ...G.walls.map(w => w.m)]) { const o = new T.Mesh(q.build(), m); o.renderOrder = q == G.room ? 5 : 6; g.add(o); const w = G.walls.find(w => w.m == q); if (w) { w.g = o; w.k = -1; } relight(q, Gym.LIGHT.amb, Gym.LIGHT.lamps); }
    const put = (f, x, y, z) => { const o = Cast.kitMesh(PA, mp, f); o.position.set(x, y, z); g.add(o); return o; };
    /* 架上的两根杠铃、架上那一对哑铃：拿在手里时架上就没有；跑带上的横条跟着跑 */
    const bars = { press: put(Gym.barbell, Gym.BENCH, 21.4, -7.2), squat: put(Gym.barbell, Gym.RACK, 22.9, -28) }, bells = put(b => { for (const x of [207, 210.5]) for (const z of [0, 2.2]) b(x + 29.6, 7.9, -36 + z, 2.8, 2.6, 1.2, 0x1f2129); }, 0, 0, 0);
    const belt = []; for (let i = 0; i < 5; i++) belt.push(put(b => b(-.5, 2.45, 8.5, 1, .1, 13, 0x4a4e5b), 0, 0, 0)); mp.uniforms.map.value = PA.tex();
    scene.add(g); return { ...G, g, bars, bells, belt };
  }
  function go(to) { const moved = to != here; if (to == 'gym' && !gym) gym = gymBuild(); here = to; home.visible = to == 'home'; if (gym) gym.g.visible = to == 'gym'; if (light) lit(); if (W && moved) { flyTo('', true); wallsTo(0); aim(); } }
  /* 四块会变的屏：大屏、显示器、笔记本、灯泡，各占贴图里一小块 */
  const reg = {}; { const q = [['tv', 19, 11], ['mon', 15, 9], ['lap', 7, 5]], a = new Atlas(64); for (const [k, w, h] of q) { const [x, y] = a.alloc(w, h); reg[k] = [x, y, w, h]; } }
  const paint = (k, f) => { const [x, y, w, h] = reg[k]; for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) { const c = f(u, v, w, h); SA.set(x + u, y + v, [c >> 16 & 255, c >> 8 & 255, c & 255]); } SA.t.needsUpdate = true; };
  const DIG = { 0: [7, 5, 5, 5, 7], 1: [2, 6, 2, 2, 7], 2: [7, 1, 7, 4, 7], 3: [7, 1, 7, 1, 7], 4: [5, 5, 7, 1, 1], 5: [7, 4, 7, 1, 7], 6: [7, 4, 7, 5, 7], 7: [7, 1, 1, 1, 1], 8: [7, 5, 7, 5, 7], 9: [7, 5, 7, 1, 7], h: [4, 4, 7, 5, 5] };
  const frame = (w, h, u, v) => !u || !v || u == w - 1 || v == h - 1;
  const dark = () => st.act == 'sleep' || st.act == 'out' || st.act == 'gym' || st.act == 'run'; /* 睡觉、出门、去运动：屏幕都黑着 */
  function tvPaint() { // 大屏右半边露在外面，所以数字靠右：不到 100 分钟写分钟，再久写小时
    const m = Math.floor(st.min), on = !['wait', 'sleep', 'out', 'gym', 'run'].includes(st.act), t = m < 100 ? String(m) : Math.floor(m / 60) + 'h', p = m < 100 ? Math.min(1, m / 60) : m % 60 / 60;
    paint('tv', (u, v, w, h) => { if (frame(w, h, u, v)) return 0x14161d; if (dark()) return 0x0d1220; let x = w - 1 - t.length * 4; const bg = 0x3a6fb4;
      if (!on) return v > 3 && v < 7 && u > 9 && u < 15 && (u % 2 == 0) && v == 5 ? 0x9fc0e8 : 0x274c80;
      for (const c of t) { if (u >= x && u < x + 3 && v >= 2 && v < 7 && DIG[c][v - 2] >> (2 - u + x) & 1) return 0xf4f7fb; x += 4; }
      return v == 8 && u > 8 && u < w - 2 ? (u - 9 < Math.round(p * 8) ? 0xffd25a : 0x2b4f86) : bg; });
  }
  let scr = -1; const line = (n, w) => 5 + Math.floor(Vox.hash(n, 7, 3) * (w - 7));
  function monPaint(t) { // 显示器：每秒换 4 格，按在做的事画
    const k = Math.floor(t * 4), a = st.act; if (k == scr) return; const fresh = scr < 0; scr = k;
    const row = Math.floor(k / 10), pos = k % 10 * 1.4;
    paint('mon', (u, v, w, h) => { if (frame(w, h, u, v)) return 0x20232d; const x = u - 1, y = v - 1, W = w - 2, H = h - 2;
      if (dark()) return 0x0e1018; if (a == 'wait') return x == 6 && y == 3 && k % 4 < 2 ? 0x9fc0e8 : 0x1d3d70;
      if (a == 'lab') { const g = 2 + Math.round(2.2 + 2.2 * S(x * 1.7 + Math.floor(k / 3))); return y >= H - g && x % 2 == 0 ? [0x58c08a, 0xf0b92e, 0xe0605a, 0x5fa8e0][(x >> 1) % 4] : 0x18283c; }
      if (a == 'play') { const bx = Math.abs((k * 1) % 20 - 10) + 1, by = Math.abs((k * .7) % 8 - 4); return y == H - 1 && Math.abs(x - bx) < 2 ? 0xf4f7fb : x == bx && y == Math.floor(by) + 1 ? 0xffd25a : y == 0 && (x + (k >> 5)) % 3 ? 0xe0605a : 0x1b2440; }
      if (a == 'eat') return y > 4 ? 0x3c7a44 : (x + (k >> 2)) % 13 > 8 && y > 1 ? 0x8a5a32 : y < 2 ? 0x8fc4ec : 0xb7dcf2;
      if (a == 'chore' || a == 'wash') return y % 2 ? (x == 1 ? (y >> 1 < 1 + (k >> 4) % 3 ? 0x58c08a : 0xb8c2cc) : x > 2 && x < 10 - (y >> 1) ? 0x7f8a98 : 0xe9eef4) : 0xe9eef4;
      if (y % 2) return 0xe9eef4; const n = row + (y >> 1), end = y == H - 1 ? Math.min(pos, line(n, W)) : line(n, W); return x > 0 && x <= end ? (n % 4 == 0 ? 0x4a80d0 : 0x5a6474) : 0xe9eef4; });
    if (k % 4 == 0 || fresh) paint('lap', (u, v, w, h) => frame(w, h, u, v) ? 0x20232d : dark() ? 0x0e1018 : Vox.hash(u, v, a == 'wait' ? 1 : k >> 3) < .4 ? 0xbcd0ff : 0x3f6fe8);
  }
  /* 淋浴间的玻璃 */
  { const m = new T.Mesh(new T.PlaneGeometry(9.4, 37), new T.MeshBasicMaterial({ color: 0xbfe0ea, transparent: true, opacity: .17, depthWrite: false, side: T.DoubleSide })); m.position.set(96.3, 20.5, -20.2); m.renderOrder = 8; home.add(m); }
  /* 小影子、桌上的东西 */
  const flat = (w, h, c, o, to = home) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false })); m.rotation.x = -PI / 2; to.add(m); return m; };
  const shade = [flat(12, 7, 0, .16, scene), flat(9, 5, 0, .22, scene)], under = [flat(17, 17, 0, .1), flat(12, 12, 0, .16)], palm = [flat(4.4, 4, 0, .2), flat(4.4, 4, 0, .2)]; shade[0].position.y = .05; shade[1].position.y = .07; under[0].position.y = .04; under[1].position.y = .06;
  const PA = new Atlas(512), mP = material(null, 0), prop = (f, x, y, z) => { const m = C.kitMesh(PA, mP, f); m.position.set(x, y, z); home.add(m); return m; }, W0 = 0xf6f2e4;
  const sheets = []; for (let i = 0; i < 14; i++) sheets.push(prop(b => b(0, 0, 0, 3, .22, 4, i % 2 ? 0xdedacb : W0, { v: .02 }), .4 + (i * 7 % 3) * .16, 15 + i * .22, -17.4 + (i * 5 % 3) * .16));
  const mug = prop(b => { b(-1, 0, -1, 2, 2.4, 2, 0xf4f1ea); b(-.8, 2.2, -.8, 1.6, .3, 1.6, 0x6a4632); b(1, .6, -.3, .7, 1.2, .6, 0xf4f1ea); }, 4.5, 15.2, -1.7);
  const bowl = prop(b => { b(-1.2, 0, -1.2, 2.4, .5, 2.4, 0x3f74b0); b(-1.8, .5, -1.8, 3.6, 1.6, 3.6, 0x4f8fd0); b(-1.4, 1.8, -1.4, 2.8, .6, 2.8, 0xf0dca8, { per: { t: (f, u, v) => (u + v) % 3 ? 0xf3e2b4 : 0xd9b45a } }); b(-.9, 2.2, -.6, 1, .5, 1, 0xf0b92e); b(.3, 2.2, .1, .8, .4, .8, 0x6fbf5a); }, 2.4, 15, -7.5), rest = prop(b => { b(-.3, 0, -2, .6, .5, 4, 0xb5803e); }, 2.4, 15.55, -8);
  /* 床上的被子：盖到胸口，中间鼓起来 */
  const TEAL = (f, u, v) => (u >> 1) + (v >> 1) & 1 ? 0x5f8b9b : 0x547f90, HEM = 0x86aab4, BX = 42;
  const quilt = prop(b => { b(-6.4, 9.9, -8.6, 12.8, 1.4, 21, TEAL); b(-5.7, 11, -8.6, 11.4, 2.4, 20.4, TEAL); b(-5, 13, -8.6, 10, 3, 19.8, TEAL); b(-6.5, 9.8, -10.6, 13, 1.7, 2.2, HEM, { v: .03 }); b(-5.8, 11.3, -10.4, 11.6, 2.4, 2, HEM, { v: .03 }); b(-5.1, 13.5, -10.3, 10.2, 2.7, 1.9, HEM, { v: .03 }); }, BX, 0, 0);
  const side = prop(b => { b(12.4, 9.9, -9, 23.9, 1.3, 28.6, TEAL); b(12.3, 9.8, -11.2, 24, 1.6, 2.4, HEM, { v: .03 }); b(12.3, 4, -9, .6, 7, 28.6, TEAL); b(48, 9.9, -9, 4.4, 1.3, 28.6, TEAL); b(36.3, 9.9, 2, 11.7, 1.3, 17.9, TEAL); b(12.4, 4, 19.4, 40, 7, .6, TEAL); }, 0, 0, 0);
  const flatQ = prop(b => { b(12.4, 9.9, -9, 40, 1.3, 28.6, TEAL); b(12.4, 9.8, -11.2, 40, 1.6, 2.4, HEM, { v: .03 }); for (const x of [12.3, 51.9]) b(x, 4, -9, .6, 7, 28.6, TEAL); b(12.4, 4, 19.4, 40, 7, .6, TEAL); }, 0, 0, 0);
  /* 长抱枕：平时摆在两个枕头前面正中，有人睡就挪到旁边 */
  const bolster = prop(b => { b(-9.6, 0, -1.7, 19.2, 3.2, 3.4, tone(0xefe5d2, .03)); for (const x of [-10.1, 9.6]) b(x, .5, -1.2, .5, 2.2, 2.4, 0xe2d5bc); }, 32.4, 10, -13);
  mP.uniforms.map.value = PA.tex();
  /* 角色 */
  let J = null, hold = null, id = '', mat = null, rim = null, SX = -4, HY = 10;
  function day(k) {
    if (k == id) return; if (J) for (const o of [J.root, hold]) { scene.remove(o); o.traverse(m => m.geometry && m.geometry.dispose()); } if (mat) { mat.uniforms.map.value.dispose(); mat.dispose(); } if (rim) rim.dispose();
    id = k; const B = new Atlas(1024); mat = material(null, 0, C.INK[k] || 0); mat.uniforms.dot.value = 2.1 * R.getPixelRatio() * (W || 393) / 393; rim = material(null, 0, 0, 1); J = C.make(k, B, mat, rim); scene.add(J.root); hold = new T.Group(); scene.add(hold);
    const o = J.opt, s = J.scale;
    /* 高矮不同：椅子升降、离桌子远近都跟着变，手正好够到键盘 */
    const fat = J.fat = Math.max(0, 5.7 - 9 * s + J.front * s); SX = 5.9 - 9 * s - fat; HY = 11.6 + (1 - s) * 6;
    mat.uniforms.map.value = rim.uniforms.map.value = B.tex(); place = null; plan = []; cur = null;
  }
  /* —— 演什么：一轮一轮排，主动作打乱着来，同一个不连着 —— */
  const st = { act: 'wait', min: 0, paper: 0 }; let t = 0, t0 = opt.clock ?? Date.now() / 1000 % 864e5, cur = null, plan = [], place = null, n = 0, over = null, forced = '', wp = 0;
  const shuffle = (a, s) => a.map((v, i) => [hash(i, s, 31), v]).sort((p, q) => p[0] - q[0]).map(v => v[1]);
  const bag = {}, take = (k, list) => { let b = bag[k]; if (!b || !b.length) { b = shuffle(list, Math.floor(t0) + n * 7 + k.length); if (b.length > 1 && b[0] == cur?.k) b.push(b.shift()); bag[k] = b; } return bag['_' + k] = b.shift(); };
  function next() { // 下一个动作
    if (forced) return forced; const j = JOB[st.act], c = j.k[n++ % j.k.length], q = take(st.act + c, j[c].length ? j[c] : j.m); return q; }
  const L = { x: 0, z: 0, r: 0, sit: 1, lie: 0, h: 0 }, CH = { x: -5, z: -7.5, r: PI / 2 };
  const PARK = { x: 3, z: 9 }, LIE = { x: BX }, kind = w => w == 'sit' || w == 'turn' ? 'sit' : w == 'bed' ? 'bed' : 'up', homeOf = w => w == 'turn' ? { x: SX - .4, z: -7.5, r: PI / 2 - .26 } : { x: SX, z: -7.5, r: PI / 2 }, BEDSIDE = { x: 36, z: 28.5 };
  const spot = (a) => { const w = a.w; if (kind(w) == 'sit') return { ...homeOf(w), sit: 1, lie: 0, h: 0 }; if (w == 'bed') return { x: LIE.x, z: Math.min(14.5, J.headTop * J.scale - 23.4), r: 0, sit: 0, lie: 1, h: 0 }; const p = PLACE[w]; return { x: a.path ? a.path[0] : p.x, z: p.z, r: a.path ? PI / 2 : p.r, sit: 0, lie: p.lie || 0, h: p.h || 0 }; };
  /* 换地方：椅子先退出来，转身，站起来，走过去；回来反着做 */
  const near = (a, b) => { let d = (b - a) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; return a + d; };
  function walkTo(q, x, z, r) { const d = Math.hypot(x - q.x, z - q.z); if (d > .6) { const h = near(q.r, Math.atan2(x - q.x, z - q.z)); q.push({ d: Math.max(.25, Math.abs(h - q.r) / 5), to: { r: h }, p: 'stand' }); q.push({ d: d / 15, to: { x, z }, p: 'walk', dist: d }); q.r = h; q.x = x; q.z = z; } if (r != null) { r = near(q.r, r); if (Math.abs(r - q.r) > .1) q.push({ d: Math.abs(r - q.r) / 5 + .1, to: { r }, p: 'stand' }); q.r = r; } }
  /* 屋里分五块：桌边、床尾、浴室、门外，都从床尾右边的 EAST 岔开。每一块到 EAST 要经过哪几个点 */
  const EAST = [63, 30], ZONE = { desk: [[11.4, 28.5]], floor: [], bath: [[81, -8], [63.4, -8], EAST], out: [[61.2, 80], [62.6, 64], EAST] }, zone = p => p.x > 75 ? 'bath' : p.z > 46 ? 'out' : p.x < 12 ? 'desk' : 'floor';
  const way = (a, b) => { const p = zone(a), q = zone(b), far = z => z == 'bath' || z == 'out'; if (p == q) return []; const o = [...ZONE[p]]; if (far(p) && far(q)) o.pop(); else if (far(q) && !far(p)) o.push(EAST); const i = [...ZONE[q]].reverse(); if (far(q)) i.shift(); if (far(p) && far(q)) i.unshift(EAST); return [...o, ...i]; };
  function gymRoute(a) { // 健身房里：先下器械，沿中间过道走，再上器械
    const q = [], from = PLACE[cur0], g = PLACE[a.w]; q.x = L.x; q.z = L.z; q.r = L.r; if (cur0 == a.w) return q;
    if (L.lie > .5) q.push({ d: 1.2, to: { lie: 0, h: 0 }, p: 'rise', hop: 2 }); const way = Gym.way(from && from.via, g.via), off = p => ({ x: p[0], z: p[1] });
    if (L.lie < .5 && L.h) { const p = off(way[0]); q.r = near(q.r, Math.atan2(p.x - q.x, p.z - q.z)); q.push({ d: .4, to: { r: q.r }, p: 'stand' }, { d: Math.hypot(p.x - q.x, p.z - q.z) / 13, to: { ...p, h: 0 }, p: 'walk', dist: Math.hypot(p.x - q.x, p.z - q.z) }); q.x = p.x; q.z = p.z; way.shift(); }
    for (const p of way) walkTo(q, ...p); if (g.h > 0) { q.r = near(q.r, Math.atan2(g.x - q.x, g.z - q.z)); const d = Math.hypot(g.x - q.x, g.z - q.z); q.push({ d: .35, to: { r: q.r }, p: 'stand' }, { d: d / 13, to: { x: g.x, z: g.z, h: g.h }, p: 'walk', dist: d }); q.x = g.x; q.z = g.z; }
    walkTo(q, g.x, g.z, g.r); if (g.lie) q.push({ d: 1.4, to: { lie: 1, h: g.h }, p: 'benchUp', hop: 2 }); return q;
  }
  let cur0 = '', veil = 0, veilTo = 0;
  function route(a) {
    if (here == 'gym') return gymRoute(a);
    const q = [], g = spot(a), from = L.lie > .5 ? 'bed' : L.sit > .5 ? 'sit' : 'up', to = kind(a.w); q.x = L.x; q.z = L.z; q.r = L.r;
    if (from == 'bed' && to == 'bed') return q;
    if (from == 'sit' && to == 'sit') { if (Math.abs(g.r - L.r) > .05 || Math.abs(g.x - L.x) > .05) q.push({ d: .7, to: { x: g.x, z: g.z, r: near(L.r, g.r) }, p: 'turnchair', ch: 1, keep: 1 }); return q; }
    /* 桌子和窗帘之间只有半米：先把腿转出来，坐着滑到桌子外面，再站起来；回来反着做 */
    const near0 = { x: SX - .6, z: -7.5 };
    if (from == 'sit') { q.push({ d: .7, to: { ...near0, r: .02 }, p: 'slide', ch: 1 }, { d: .75, to: { x: near0.x + .6, z: 2 }, p: 'slide', ch: 1 }, { d: .5, to: PARK, p: 'slide', ch: 1 }, { d: .8, to: { z: PARK.z + 5.4, sit: 0 }, p: 'rise' }); q.x = PARK.x; q.z = PARK.z + 5.4; q.r = .02; }
    if (from == 'bed') { q.push({ d: 1.4, to: { ...BEDSIDE, r: 0, lie: 0 }, p: 'stand', hop: 10 }); q.x = BEDSIDE.x; q.z = BEDSIDE.z; q.r = 0; }
    const mid = { x: 5.4, z: 24 }; /* 绕过床角 */
    if (from == 'sit') walkTo(q, mid.x, mid.z);
    const end = to == 'bed' ? BEDSIDE : to == 'sit' ? mid : g; for (const p of way(q, end)) walkTo(q, ...p);
    if (to == 'up') walkTo(q, g.x, g.z, g.r);
    if (to == 'bed') { walkTo(q, BEDSIDE.x, BEDSIDE.z, 0); q.push({ d: 1.5, to: { x: g.x, z: g.z, r: 0, lie: 1 }, p: 'lie', hop: 10 }); }
    if (to == 'sit') { walkTo(q, mid.x, mid.z); walkTo(q, PARK.x, PARK.z + 7, 0); q.push({ d: .5, to: { z: PARK.z + 5.4 }, p: 'step', dist: 1.6 }, { d: .8, to: { z: PARK.z, r: .02, sit: 1 }, p: 'rise', sitting: 1 }, { d: .5, to: { x: near0.x + .6, z: 2, r: .02 }, p: 'slide', ch: 1 }, { d: .75, to: near0, p: 'slide', ch: 1 }, { d: .7, to: { r: g.r, x: g.x, z: g.z }, p: 'slide', ch: 1 }); }
    return q;
  }
  const len = a => a.d[0] + (a.d[1] - a.d[0]) * hash(n, Math.floor(t0) & 1023, 11);
  function begin(k, snap) {
    const a = ACT[k]; cur = { k, a, w: a.w, len: len(a), s: 0, on: false }; const to = a.g ? 'gym' : 'home';
    /* 换屋：从家里先走出房门，画面暗下去，再亮起来已经在那边了 */
    if (!snap && to != here) { plan = here == 'home' && L.z < 94 ? route(ACT.out) : []; plan.push({ d: .5, to: {}, p: L.lie > .5 ? 'benchUp' : 'stand', veil: 1, then() { go(to); if (to == 'home') { Object.assign(L, spot(ACT.out)); from = null; mix = 1; last = null; plan.push(...route(a)); cur0 = a.w; } else begin(k, true); } }); return; }
    if (snap) go(to); plan = snap ? [] : route(a); cur0 = a.w; const g = spot(a);
    if (snap) { Object.assign(L, g); if (g.sit) Object.assign(CH, { x: g.x, z: g.z, r: g.r }); else Object.assign(CH, { ...PARK, r: .02 }); from = null; mix = 1; last = null; }
  }
  /* —— 骨头 —— */
  const v1 = new T.Vector3(), v2 = new T.Vector3(), X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3(), M4 = new T.Matrix4(), inv = new T.Matrix4(), LEN = 5;
  function reach(side, tx, ty, tz, out) { // 手心放到身体坐标 (tx,ty,tz)：两段手臂求肩和肘
    const sx = side ? 6 : -6, dx = tx - sx, dy = ty - 10, dz = tz, d = Math.max(1.2, Math.min(9.96, Math.hypot(dx, dy, dz))), l = Math.hypot(dx, dy, dz) || 1, u = v1.set(dx / l, dy / l, dz / l), p = v2.set((side ? 1 : -1) * out, -1, -.5); p.addScaledVector(u, -p.dot(u)).normalize();
    const c = Math.min(1, d / (2 * LEN)), sn = Math.sqrt(1 - c * c); Y.copy(u).multiplyScalar(-c).addScaledVector(p, -sn); Z.copy(u).multiplyScalar(sn).addScaledVector(p, -c); Z.addScaledVector(Y, -Z.dot(Y)).normalize(); X.crossVectors(Y, Z); M4.makeBasis(X, Y, Z); return { q: new T.Quaternion().setFromRotationMatrix(M4), e: 2 * Math.acos(c) };
  }
  const eul = new T.Euler();
  function arm(side, a) {
    if (Array.isArray(a)) return { q: new T.Quaternion().setFromEuler(eul.set(a[0], a[1], a[2], 'XYZ')), e: a[3] || 0 };
    if (a.mix) { const k = a.mix[2]; if (k <= .001) return arm(side, a.mix[0]); if (k >= .999) return arm(side, a.mix[1]); const p = arm(side, a.mix[0]), q = arm(side, a.mix[1]); return { q: p.q.slerp(q.q, k), e: p.e + (q.e - p.e) * k }; }
    if (a.body) { let r = reach(side, a.body[0], a.body[1] - 12, a.body[2], a.out ?? .5); if (L.sit < .5) return r;
      /* 坐着：手伸到桌子上方时，至少抬到桌面，不从桌板里穿过去 */
      for (let i = 0, up = 0; i < 4; i++) { low(side, r); const k = clamp((PX + 2.2) / 1.2) * (PZ > -26 && PZ < 2 ? 1 : 0), need = (15.1 - LOW) * k; if (need < .05) break; up += need / J.scale; r = reach(side, a.body[0], a.body[1] - 12 + up, a.body[2], a.out ?? .5); } return r; }
    let y = a.room[1] + 1.4 * J.scale, r; inv.copy(J.hip.matrixWorld).invert(); const w = new T.Vector3(), g = J.scale;
    for (let i = 0; i < 4; i++) { w.set(a.room[0], y, a.room[2]).applyMatrix4(inv); r = reach(side, w.x, w.y, w.z, a.out ?? (L.sit > .5 ? .8 + clamp((4.6 - a.room[0]) / 2.4) * 1.2 : .3)); if (!a.on) break; low(side, r); y += (a.room[1] - LOW) * .9; }
    return r;
  }
  let LOW = 0, PX = 0, PZ = 0, push = 0; const qh = new T.Quaternion(), qe = new T.Quaternion(), AX = new T.Vector3(1, 0, 0);
  function low(side, r) { // 这样摆的话，手的最低点有多高
    qh.setFromRotationMatrix(M4.extractRotation(J.hip.matrixWorld)); const e = v1.set(side ? 6 : -6, 10, 0), up = new T.Vector3(0, -LEN, 0).applyQuaternion(r.q); e.add(up); qe.setFromAxisAngle(AX, -r.e); const q = r.q.clone().multiply(qe); e.add(new T.Vector3(0, -J.hand[2], 0).applyQuaternion(q)); e.applyMatrix4(J.hip.matrixWorld); q.premultiply(qh);
    const ax = Math.abs(new T.Vector3(1, 0, 0).applyQuaternion(q).y) * J.hand[0], az = Math.abs(new T.Vector3(0, 0, 1).applyQuaternion(q).y) * J.hand[1]; LOW = e.y - (ax + az) * J.scale; PX = e.x; PZ = e.z; }
  const LEGS = { sit: () => [-PI / 2, PI / 2, -PI / 2, PI / 2, .05], stand: () => [0, 0, 0, 0, 0] };
  const num = p => { const g = Array.isArray(p.legs) ? p.legs : LEGS[p.legs || 'stand'](), h = p.h || [0, 0, 0]; let y = h[0]; if (y == 'cam') { y = Math.atan2(cam.position.x - L.x, cam.position.z - L.z) - L.r - (p.tw || 0); y = Math.max(-1.15, Math.min(1.15, near(0, y))); } return [...g, y, h[1], h[2], (p.lean || 0) + (cur && cur.w == 'sit' && !plan.length ? J.fat * .06 : 0), p.tw || 0, p.up || 0, p.roll2 || 0, p.squat || 0]; };
  const CURTAIN = -9.6; /* 窗帘正面 */
  let beltAt = 0, from = null, mix = 1, last = null, pk = '', blinkT = 0, pose = {};
  function step(dt) {
    t += dt; t0 += dt; if (!cur) begin(next(), true);
    /* 走到下一步 */
    let p = null, name = '', tt = 0, hop = 0, guard = 0, moving = false;
    while (guard++ < 8) {
      if (plan.length) { moving = true; const q = plan[0]; if (!q.from) { if ('r' in q.to) L.r = near(q.to.r, L.r); /* 走一路朝向会积到一圈以上，先收回来，不然会白转 */ q.from = { ...L }; q.t = 0; } q.t += dt; const k = clamp(q.t / q.d), e = q.dist ? k : ease(k); for (const c in q.to) L[c] = q.from[c] + (q.to[c] - q.from[c]) * (c == 'h' && q.dist ? (q.to.h > q.from.h ? clamp(k * 5) : clamp(k * 4 - 3)) : e); if (q.ch) Object.assign(CH, { x: L.x, z: L.z, r: L.r }); if (q.dist) wp += dt / q.d * q.dist / 3.4; hop = q.hop ? q.hop * 4 * k * (1 - k) : 0; name = q.p; tt = q.t; if (q.keep && last) name = q.p; if (q.veil) veilTo = 1; if (k >= 1) { plan.shift(); if (q.then) { q.then(); veilTo = 0; if (!plan.length) continue; } if (!plan.length) cur.s = 0; } break; }
      cur.s += dt; const jobless = !forced && cur.act != st.act;
      if (cur.act == null) cur.act = st.act; else if (jobless && cur.s > .4 || cur.s >= cur.len) { if (!forced || cur.k != forced ) { begin(next()); cur.act = st.act; dt = 0; continue; } }
      name = cur.a.p; tt = cur.s; break;
    }
    const act = moving ? null : cur.a, /* 走到位的那一格还算走路，不然手里的东西会闪一下 */ s = J.scale;
    /* 来回走的：搬箱子、踱步走到头转身；扫地到头不转身，倒着退回来，扫帚才不会甩到床上、墙上 */
    if (act && act.path) { const [a, b] = act.path; if (cur.dir == null) cur.dir = L.x > (a + b) / 2 ? -1 : 1; const back = act.p == 'sweep' && cur.dir < 0, want = near(L.r, cur.dir > 0 || back ? PI / 2 - .3 : -PI / 2 + .3), sp = act.p == 'sweep' ? 2.6 : act.p == 'stiff' ? 4 : act.p == 'walk' ? 8 : 5.5; L.r += Math.max(-dt * 3.4, Math.min(dt * 3.4, want - L.r)); if (Math.abs(L.r - want) < .1) { L.x += cur.dir * sp * dt; wp += (back ? -1 : 1) * dt * sp / 3.4; } if (L.x > b) cur.dir = -1; if (L.x < a) cur.dir = 1; }
    if (act && act.w == 'sit' || act && act.w == 'turn') Object.assign(CH, { x: L.x, z: L.z, r: L.r });
    p = POSE[name](tt, wp, act ? cur.len - cur.s : 9); if (p.face) p.tw = Math.min(1.5, Math.max(0, near(0, PI / 2 - L.r))); if (over && t > over.end) over = null; if (over && L.lie < .1) { const o = OVER[over.k](t); p = { ...p, h: o.h || p.h, r: o.r || p.r, l: o.l || p.l, shut: 0, broom: null, mug: 0 }; if (over.k == 'cheer') p.up = (p.up || 0) + Math.abs(S(t * 6)) * (L.sit > .5 ? .5 : 3); }
    const key = name + (over ? over.k : ''); if (key != pk) { if (last) { from = last; mix = 0; } pk = key; } mix = Math.min(1, mix + dt / (/Nap$/.test(name) ? 1.8 : .42)); const m = ease(mix);
    /* 身子。站着：最低的那只脚正好踩地（up 是跳起来多高）；坐着：胯在椅面上；坐下站起的中间，大腿按坐下多少弯，脚一直在地上 */
    let v = num(p); if (from && m < 1) v = v.map((x, i) => from.v[i] + (x - from.v[i]) * m); const bend = L.lie < .01 && L.sit > 0 ? clamp(L.sit * 6) * PI / 2 * L.sit : 0, bw = bend ? clamp(L.sit * 6) : 0; if (bw) [-1, 1, -1, 1].forEach((g, i) => v[i] += (g * PI / 2 * L.sit - v[i]) * bw); let [hr, kr, hl, kl, sp, hy, hp, hz, lean, tw, up, roll0] = v, roll = J.opt.lift ? roll0 * .4 : roll0;
    if (hp < 0 && L.sit > .5) hp *= clamp(1 - (J.back - 7) / 3.5, .3); /* 后面头发多的，坐着仰头少一点，不顶窗帘 */
    const sit = L.sit, lie = L.lie, lift = (J.opt.lift || 0) * s, thigh = 6 * s * Math.cos(PI / 2 * sit), calf = 6 * s + (HY - 6 * s) * clamp((sit - .3) / .7), st2 = lie > .3 ? 1 : calf / (6 * s); if (J.calfR) J.calfR.scale.y = st2; if (J.calfL) J.calfL.scale.y = st2;
    const foot = (h, k) => Math.cos(sp) * (6 * Math.cos(h) + 6 * Math.cos(h + k) + 2 * Math.abs(S(h + k))) + 2 * Math.abs(S(sp)) + Math.abs(S(roll)) * 3, low0 = sit > 0 ? (thigh + calf) / s : Math.max(foot(hr, kr), foot(hl, kl));
    const hipY = low0 * s + lift * (1 - sit) + Math.max(0, up) * s, y = (hipY - 12 * s) * (1 - lie) + (10 + Math.min(4.7, J.headBack) * s) * lie + hop + L.h;
    J.root.visible = here == 'gym' || L.z < 94; J.root.position.set(L.x, y, L.z); J.root.rotation.set(-PI / 2 * lie, L.r, roll, 'YXZ'); J.hip.rotation.set(lean, tw, 0); J.legR.rotation.set(hr, 0, -sp); J.legL.rotation.set(hl, 0, sp); J.shinR.rotation.x = kr; J.shinL.rotation.x = kl; J.head.rotation.set(hp, hy, hz);
    J.hat.visible = J.plume.visible = lie < .05; J.plume.rotation.x = -(lean + hp) * 1.1 + .3 + sit * .95 + S(t * 2.3) * .05; const down = Math.max(0, 12 * s + lift + Math.max(0, up) * s - hipY) / s; J.skirt.position.y = J.opt.lift ? 12 + down : 12; J.skirt.scale.y = J.opt.lift ? 1 : clamp(1 - down / 9, .5, 1);
    /* 头快碰到显示器就把椅子往后让一点；头、帽子、背快碰到窗帘就少仰头、脖子和身子往前一点，再不够椅子往前挪。只算桌边这一段 */
    J.head.position.set(0, 12, 0); const was0 = push; push = 0; if (lie < .01) {
      const by = clamp((9 - L.x) / 2) * clamp((10 - L.z) / 3), need = () => { J.root.updateMatrixWorld(true); let m = 0; for (const [k, o] of [['head', J.head], ['body', J.hip]]) for (const c of J.rim[k]) { v1.copy(c).applyMatrix4(o.matrixWorld); m = Math.max(m, CURTAIN - v1.x); } return m * by; };
      let hi = 0, lo = need(), q, nk = 0; if (lo > 0) { const h = J.head.rotation, fwd = Math.max(0, S(L.r + tw)); if (h.x < 0) { h.x += Math.min(-h.x, lo / 9); lo = need(); }
        q = Math.min(1.5, lo); if (q > 0) { nk = q * fwd; J.head.position.z += nk / s; lo = need(); } if (lo > 0) { J.hip.rotation.x += Math.min(.2, lo / 17); lo = need(); } }
      if (sit > .5) for (const c of J.corner) { v1.copy(c).applyMatrix4(J.head.matrixWorld); if (v1.z < 1) hi = Math.max(hi, (v1.x - 8.7) * clamp((28 - v1.y) / 2)); }
      hi *= clamp(sit * 2 - 1); if (hi > 0 && nk > 0) { const u = Math.min(hi, nk); J.head.position.z -= u / s; hi -= u; } if (hi > 1) J.hip.rotation.x -= Math.min(.3, (hi - 1) / 15); const w = Math.min(.9, Math.max(0, lo)) - Math.min(1, hi); push = dt ? was0 + Math.max(-dt * 9, Math.min(dt * 9, w - was0)) : w; J.root.position.x += push; }
    /* 长翎：坐着时收短，再往前转到不碰窗帘 */
    if (J.rim.plume.length) { J.plume.scale.setScalar(1 - .4 * sit); J.root.updateMatrixWorld(true); for (let i = 0; i < 3; i++) { let m = 0; for (const c of J.rim.plume) { v1.copy(c).applyMatrix4(J.plume.matrixWorld); m = Math.max(m, CURTAIN - v1.x); } if (m < .05 || sit < .5) break; J.plume.rotation.x += m / 9; J.plume.updateMatrixWorld(true); } }
    J.root.updateMatrixWorld(true); const a = [arm(0, p.r), arm(1, p.l)]; if (from && m < 1) a.forEach((q, i) => { q.q = from.a[i].q.clone().slerp(q.q, m); q.e = from.a[i].e + (q.e - from.a[i].e) * m; });
    [[J.armR, J.foreR], [J.armL, J.foreL]].forEach(([u, f], i) => { u.quaternion.copy(a[i].q); f.rotation.x = -a[i].e; }); last = { v, a: a.map(q => ({ q: q.q.clone(), e: q.e })) }; pose = p;
    /* 椅子、影子 */
    const cx = CH.x + (sit > .5 ? push : 0); seat.position.set(cx, 0, CH.z); seat.rotation.y = CH.r - PI / 2; top.position.y = HY - 2 * s - 9; for (const q of under) { q.position.x = cx; q.position.z = CH.z; }
    J.skirt.visible = sit < .4 && lie < .01 && hop < .5; for (const q of shade) { q.visible = sit < .6 && L.lie < .4 && L.z < 81; q.position.x = L.x; q.position.z = L.z; q.position.y = L.h + .05 + (q == shade[1]) * .02; q.rotation.z = L.r; q.scale.setScalar(s * (1 - up * .05)); }
    J.root.updateMatrixWorld(true); palm.forEach((q, i) => { const f = i ? J.foreL : J.foreR; v1.set(0, -LEN + .6, 0).applyMatrix4(f.matrixWorld); const on = v1.x > -.6 && v1.x < 12 && v1.z > -24 && v1.z < 0 && v1.y > 15 && v1.y < 20; q.visible = on; if (on) { q.position.set(v1.x, 15.02 + (v1.x > 4.9 && v1.x < 7.6 && v1.z < -2.9 && v1.z > -11.7 ? .72 : v1.x < 4.6 && v1.z < -5 && v1.z > -11 ? .52 : 0), v1.z); q.material.opacity = .3 * (1 - (v1.y - 15) / 5); } });
    /* 手里的东西 */
    J.item.pad.position.y = 5.3 + Math.max(0, lean) * 8; const it = over ? null : p.mug ? 'mug' : act ? act.i : null, ready = m > .5; for (const n in J.item) J.item[n].visible = (n == it || it == 'bell' && /^bell/.test(n)) && ready; mug.visible = !(it == 'mug' && ready);
    if (it == 'pen') J.item.pen.rotation.z = p.roll || 0;
    if (p.bb && it == 'bar') { J.item.bar.position.set(p.bb[0], p.bb[1] - 12, p.bb[2]); J.item.bar.rotation.x = 0; }
    if (gym && here == 'gym') { for (const k in gym.bars) gym.bars[k].visible = !(J.item.bar.visible && cur.k == k); gym.bells.visible = !J.item.bellR.visible; const v = name == 'run' ? 26 : name == 'stroll' ? 11 : 0; beltAt = (beltAt + v * dt) % 25; gym.belt.forEach((q, i) => q.position.x = Gym.MILL[0] + 1 + (i * 5 + 25 - beltAt) % 25); }
    if (veil != veilTo) { veil = veil + clamp(veilTo - veil, -dt / .5, dt / .4); canvas.style.opacity = 1 - veil; }
    if (p.broom != null) { const lo = [-.8 + p.broom * 1.2, 17.6, 6.4], hi = [-.2 + p.broom * .1, 21.4, 5.6]; aimAt(J.item.broom, lo, hi); }
    J.lids.visible = !!p.shut && m > .5 || t0 % 4.3 < .13 || t0 % 11.7 < .11;
    const eat = st.act == 'eat'; bowl.visible = eat && !(p.bowl > .02); rest.visible = eat && it != 'stick'; if (eat && p.bowl > .02) { bowl.visible = true; v1.set(0, -LEN, 0).applyMatrix4(J.foreR.matrixWorld); v2.set(0, -LEN, 0).applyMatrix4(J.foreL.matrixWorld); bowl.position.set(2.4 + ((v1.x + v2.x) / 2 - 2.4) * p.bowl, 15 + Math.max(0, (v1.y + v2.y) / 2 - 16.6) * Math.min(1, p.bowl * 1.6), (v1.z + v2.z) / 2); } else bowl.position.set(2.4, 15, -7.5);
    sheets.forEach((q, i) => q.visible = i < st.paper); quilt.visible = side.visible = here == 'home' && L.lie > .85; flatQ.visible = !quilt.visible; { const to = L.lie > 0 || cur && cur.w == 'bed' ? 22.6 : 32.4; bolster.position.x += (to - bolster.position.x) * (dt ? 1 - Math.exp(-dt * 6) : 1); } if (quilt.visible) { const k = (J.root.position.y + Math.min(5.4, J.front) * s + .5 - 9.9) / 6.1 + S(t * 1.3) * .012, z = Math.max(1, (L.z + 13.4) / 23); quilt.scale.set(Math.max(1, Math.min(1.17, (J.torso * s + .4) / 5)), k, z); quilt.position.z = 10.6 * (z - 1); quilt.position.y = 9.9 * (1 - k); } { const q = p.flap ? -p.flap * .13 * m : 0, py = 10, pz = -11; flatQ.rotation.x = q; flatQ.position.set(0, py - (py * Math.cos(q) - pz * S(q)), pz - (py * S(q) + pz * Math.cos(q))); }
    turning(dt); windowTo(dt);
    monPaint(t);
  }
  const pulse = (t, a, b, c, d) => ease((t - a) / (b - a)) * (1 - ease((t - c) / (d - c)));
  /* 扫帚：穿过两只手 */
  function aimAt(m, lo, hi) { J.hip.updateMatrix(); v1.set(lo[0], lo[1] - 12, lo[2]).applyMatrix4(J.hip.matrix); v2.set(hi[0], hi[1] - 12, hi[2]).applyMatrix4(J.hip.matrix); const d = v2.clone().sub(v1).normalize(); m.quaternion.setFromUnitVectors(Y.set(0, 1, 0), d); X.set(1, 0, 0).applyQuaternion(m.quaternion); Z.set(0, 0, 1).applyQuaternion(m.quaternion); const floor = -J.root.position.y / J.scale, low = 14 * d.y + 3.5 * Math.abs(X.y) + 1.5 * Math.abs(Z.y); m.position.copy(v1).addScaledVector(d, (floor + .1 + low - v1.y) / d.y); }
  let W = 0, H = 0, sharp = 1, frames = 0; const draw = () => { R.render(scene, cam); frames++; };
  /* 镜头：几个固定的机位，点一下平滑飞到下一个。yaw 0 是从进门那头看；pitch 越大越像俯视图；zoom 1 刚好装下整间屋，x、z 是从正中挪开多少 */
  const HOME = opt.home || { yaw: .34, pitch: .86 }, WHOLE = { ...HOME, zoom: 1, x: 0, z: 0 }, LOW_WALL = 3 / TOP;
  const VIEWS = {
    home: { desk: { yaw: .62, pitch: .62, zoom: 2.5, x: -44, z: -30 }, bed: { yaw: .3, pitch: .8, zoom: 2.4, x: -8, z: -32 }, bath: { yaw: -.45, pitch: .66, zoom: 2.3, x: 54, z: -26 } },
    gym: { bench: { yaw: .55, pitch: .56, zoom: 1.75, x: -24, z: 4 }, rack: { yaw: .08, pitch: .74, zoom: 1.6, x: 28, z: 5 } } };
  const V = { ...WHOLE }; let at = '', seen0 = [], fly = null, inset = opt.inset || [.02, .02, .03, .03];
  const HOME_EDGE = [[-14, -34], [75, -38], [103, -38], [103, 6], [77, 87], [50, 87], [-14, 45]], wallsHere = () => here == 'gym' ? gym.walls : walls, edgeHere = () => here == 'gym' ? gym.edge : HOME_EDGE;
  for (const w of walls) w.k = -1;
  function wallsTo(dt) { // 挡在镜头和屋里之间的墙落成矮边，转过去再立起来
    const dx = S(V.yaw), dz = Math.cos(V.yaw); let mv = false;
    for (const w of wallsHere()) { const to = w.up(dx, dz, V.pitch) ? 1 : 0, k = w.k < 0 || !dt ? to : w.k + clamp(to - w.k, -dt * 3.2, dt * 3.2); if (k == w.k) continue; w.k = k; mv = true; if (w.hang) { w.g.visible = k > .5; continue; } if (w.fold) w.g.visible = k > .02; { const lo = w.low || LOW_WALL; w.g.scale.y = lo + (1 - lo) * ease(k); } }
    return mv;
  }
  const RT = new T.Vector3(), UP = new T.Vector3(), DR = new T.Vector3(), AT0 = new T.Vector3(); let D0 = 300, asp = 1;
  function aim() { // 先算多远刚好装下整个家（跟着转动连续变），再乘放大倍数、加上挪动
    const cp = Math.cos(V.pitch), sp = S(V.pitch); DR.set(S(V.yaw) * cp, sp, Math.cos(V.yaw) * cp); RT.set(Math.cos(V.yaw), 0, -S(V.yaw)); UP.crossVectors(DR, RT);
    const [l, r, t, b] = inset, ty = Math.tan(cam.fov * PI / 360), tx = ty * asp, P = []; for (const [x, z] of edgeHere()) { P.push([x, -2, z]); }
    for (const w of wallsHere()) if (!w.hang && w.k > .02) { w.box ||= (w.g.geometry.computeBoundingBox(), w.g.geometry.boundingBox); const B = w.box; for (const x of [B.min.x, B.max.x]) for (const z of [B.min.z, B.max.z]) P.push([x, TOP * ease(w.k), z]); }
    const Q = P.map(p => [p[0] * RT.x + p[2] * RT.z, p[0] * UP.x + p[1] * UP.y + p[2] * UP.z, p[0] * DR.x + p[1] * DR.y + p[2] * DR.z]); let D = D0, cx = 0, cy = 0;
    /* 四条边各自取最紧的一点：左右算横向，上下算纵向，取要退得更远的 */
    const fit = (i, k, a, c) => { let m = -1e9, n = -1e9; for (const q of Q) { m = Math.max(m, q[i] + a * k * q[2]); n = Math.max(n, -q[i] + c * k * q[2]); } return [m, n]; };
    const ar = 1 - 2 * r, al = 1 - 2 * l, at = 1 - 2 * t, ab = 1 - 2 * b, [m1, n1] = fit(0, tx, ar, al), [m2, n2] = fit(1, ty, at, ab); const DX = (m1 + n1) / (tx * (ar + al)), DY = (m2 + n2) / (ty * (at + ab)); D = D0 = Math.max(DX, DY);
    /* 右边：q + ar·tx·qz − cx ≤ ar·tx·D；左边同理。多出来的空两边平分 */
    cx = (m1 - ar * tx * D - (n1 - al * tx * D)) / 2; cy = (m2 - at * ty * D - (n2 - ab * ty * D)) / 2;
    AT0.set(0, 0, 0).addScaledVector(RT, cx).addScaledVector(UP, cy); /* 看的这一点挪到地面高度，放大时才不会漂 */
    const g = (4 - AT0.y) / DR.y; AT0.addScaledVector(DR, g); const far = (D - g) / V.zoom; AT0.x += V.x; AT0.z += V.z;
    cam.position.copy(AT0).addScaledVector(DR, far); cam.up.set(0, 1, 0); cam.lookAt(AT0); cam.near = Math.max(4, far - 170); cam.far = far + 320; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  }
  /* 飞到一个机位：a 是名字，空的就是整间屋 */
  function flyTo(a, now) { at = a; const to = a ? VIEWS[here][a] : WHOLE; if (now) { Object.assign(V, to); fly = null; aim(); return; } fly = { from: { ...V }, to, t: 0 }; }
  /* 点一下换一个：先去小人在的那一处，再把别处看一遍，最后回到整间屋 */
  const nearMan = () => here == 'gym' ? (L.x < 262 ? 'bench' : 'rack') : L.x > 75 && L.z < 6 ? 'bath' : L.lie > .3 ? 'bed' : 'desk';
  function nextView() { if (!at) seen0 = []; else seen0.push(at); const all = Object.keys(VIEWS[here]), left = all.filter(k => !seen0.includes(k)), first = nearMan(); flyTo(at || left.length < all.length ? left[0] || '' : first); }
  function turning(dt) {
    if (!dt) { if (wallsTo(0)) aim(); return; } let mv = false;
    if (fly) { fly.t += dt; const k = clamp(fly.t / 1.3), e = ease(k), { from: a, to: b } = fly; for (const c in b) V[c] = c == 'zoom' ? a[c] * (b[c] / a[c]) ** e : a[c] + (b[c] - a[c]) * e; if (k >= 1) fly = null; mv = true; }
    if (show > 0) { show = Math.max(0, show - dt / 2.6); const k = ease(1 - show); V.pitch = 1.5 + (HOME.pitch - 1.5) * k; V.yaw = HOME.yaw - .42 * (1 - k); mv = true; }
    if (wallsTo(dt)) mv = true; if (mv) aim();
  }
  let show = 0;
  function size(w, h, dpr) {
    if (!w || !h) return; W = w; H = h; R.setPixelRatio(dpr || Math.max(Math.min(1.25, window.devicePixelRatio || 1), Math.min(3, window.devicePixelRatio || 1) * sharp)); R.setSize(w, h, false); cam.aspect = asp = w / h; if (mat) mat.uniforms.dot.value = 2.1 * R.getPixelRatio() * w / 393;
    cam.fov = asp < 1 ? 2 * Math.atan(Math.tan(.2) / Math.max(.46, asp)) * 180 / PI : 23; wallsTo(0); aim();
  }
  /* 窗：白天开着，天黑、睡觉时关上；点窗户就开或关，到下一次天亮天黑再按时间来 */
  let open = -1, wish = null, wishFor = '';
  function windowTo(dt) {
    const by = light + (st.act == 'sleep'); if (by != wishFor) { wishFor = by; wish = null; } const to = (wish ?? (light == 'day' && st.act != 'sleep')) ? 1 : 0;
    open = open < 0 || !dt ? to : open + clamp(to - open, -dt / 1.5, dt / 1.5); lift.position.y = ease(open) * 6.6;
    sway.forEach((o, i) => { o.rotation.z = ease(open) * (.012 + .012 * S(t * 1.1 + i * 1.7) + .005 * S(t * 2.7 + i)); });
  }
  /* 点到窗户了吗：从镜头往那一点看过去，穿过窗洞、前面又没挡着人 */
  function onWindow(x, y) {
    if (wWall.k < .5) return false; v1.set(x * 2 - 1, 1 - y * 2, .5).unproject(cam).sub(cam.position).normalize(); const k = (win.x - cam.position.x) / v1.x; if (k < 0) return false; const Y0 = cam.position.y + v1.y * k, Z0 = cam.position.z + v1.z * k, pad = 2;
    if (Y0 < win.y[0] - pad || Y0 > win.y[1] + pad || Z0 < win.z[0] - pad || Z0 > win.z[1] + pad) return false; v2.setFromMatrixPosition(J.head.matrixWorld).sub(cam.position); v2.y += 3 * J.scale; const a = v2.dot(v1); return Math.sqrt(Math.max(0, v2.lengthSq() - a * a)) > 5.5 * J.scale;
  }
  /* 每秒 30 帧，省电；换机位的时候每帧都画；停在后台就不画。连着一阵跟不上（平均一帧超过 46 毫秒）就把清晰度降一档，最多降 3 档 */
  let raf = 0, was = 0, pace = 33, seen = 0; const loop = n => { raf = requestAnimationFrame(loop); if (n - was < (fly ? 14 : 31)) return; const gap = was ? n - was : 33, dt = Math.min(.1, was ? gap / 1000 : 0); was = n; step(dt);
    if (++seen > 25) pace += (Math.min(200, gap) - pace) * .06; if (seen > 70 && pace > 46 && sharp > .52) { sharp *= .8; seen = 0; pace = 33; size(W, H); }
    draw(); };
  return {
    day, size, step: d => step(d), draw, light: relit, get cam() { return cam; }, get scene() { return scene; }, get room() { return room; }, get J() { return J; }, get hold() { return hold; }, get HY() { return HY; }, get id() { return id; }, get frames() { return frames; }, get sharp() { return sharp; }, get st() { return st; }, get now() { return cur && (plan.length ? '走动' : cur.k); },
    set(o) { const c = o.act != st.act; Object.assign(st, o); if (c) { over = null; scr = -1; if (at) flyTo(''); } tvPaint(); },
    nod() { if (!dark()) over = { k: 'wave', end: t + 2.4 }; }, cheer() { if (!dark()) over = { k: 'cheer', end: t + 3.6 }; },
    /* 检查用：force 只演某个动作的第几秒 */
    force(k, at = 1) { forced = k || ''; cur = null; plan = []; over = null; if (k) { begin(k, true); cur.act = st.act; cur.s = at; step(0); mix = 1; step(0); } }, release(k) { forced = ''; if (k) { begin(k); cur.act = st.act; } else if (cur) cur.s = 1e3; }, view(p, q, f) { cam.position.set(...p); cam.lookAt(...q); if (f) { cam.fov = f; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(); },
    /* 开场：先是一张俯视图，再斜下来 */ intro() { show = 1; turning(1e-3); }, tap(x, y) { if (at == 'desk' && onWindow(x, y)) wish = open < .5; else nextView(); }, flyTo, get at() { return at; }, get here() { return here; }, get gym() { return gym; }, get open() { return open; }, inset(a) { inset = a; aim(); }, look(o) { Object.assign(V, o); fly = null; wallsTo(0); aim(); }, get V() { return V; }, get walls() { return walls; },
    jump(v) { t0 += v; n = Math.floor(v / 9); cur = null; step(0); mix = 1; step(0); }, play() { if (!raf) { was = seen = 0; pace = 33; raf = requestAnimationFrame(loop); } }, stop() { cancelAnimationFrame(raf); raf = 0; }
  };
};
