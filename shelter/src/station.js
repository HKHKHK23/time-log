/* 末日避难所：一座被围起来的加油站。只看状态画画面，自己不记账。
   set({power,wall,crates,beds,people,day,act,light}) 改状态；event('finish'|'join') 演一下收获。 */
const Shelter = (canvas, opt) => {
  const T = THREE, E = Engine, B = E.Boxes, F = Figures, st = E.Stage(canvas, opt), { scene, cam, uniforms: U } = st, R = E.rng(11);
  const s = { power: 1, wall: 20, crates: 12, beds: 4, posts: 2, people: 4, day: 12, act: 'idle', light: 'night' };
  const M = E.MT, CONC = 0x7c7a70, STEEL = 0x6c7069, RUST = 0x6b4a36, WOOD = 0x80694c, PLY = 0x9a835e, DARK = 0x2a2b28, OLIVE = 0x55593f, IVY = 0x4a5a2b, TARP = 0x4d6470;
  const add = (b, m = E.matBlock) => { const o = new T.Mesh(b.geo(), m); o.frustumCulled = false; scene.add(o); b.p = b.n = b.c = b.g = b.k = []; return o; };
  const pick = (...a) => a[R() * a.length | 0], rr = (a, b) => a + R() * (b - a);
  /* 一丛草、一片爬藤、一堆落叶 */
  const tuft = (q, x, z, k = 1) => { for (let i = 0; i < 6; i++) q.at(x + rr(-.2, .2) * k, 0, z + rr(-.2, .2) * k, 0, w => w.box(0, 0, 0, .035, rr(.1, .3) * k, .035, pick(0x7a7a3a, 0x8c8048, 0x5f6a30), { vary: .2, foot: .5 }), rr(-.35, .35), rr(-.35, .35)); };
  const ivy = (q, x, y, z, w, h, d, n) => { for (let i = 0; i < n; i++) { const v = R(); q.box(x + (R() - .5) * w * (1.15 - v * .7), y + v * h, z + (R() - .5) * d, rr(.2, .6), rr(.2, .55), .1 + d * R(), pick(IVY, 0x5b6630, 0x6d5a2c), { mt: M.leaf, vary: .2 }); } };

  /* ---------- 地面：院子是一块块裂了的水泥板，缝里长草；外面是土、枯草和一条旧公路 ---------- */
  const g = new B(2);
  g.box(0, -.5, 0, 92, .47, 92, 0x5a5a5a, { mt: M.dirt, vary: 0, skip: [0, 1, 3, 4, 5] }).box(0, -.3, 1, 19, .3, 20, 0x757267, { mt: M.yard, vary: 0, skip: [3] }).box(0, -.3, 15.2, 92, .29, 6.4, 0x4d4e4c, { mt: M.road, vary: 0, skip: [0, 1, 3] }).box(0, -.3, 11.5, 5, .295, 1.6, 0x7a776c, { mt: M.yard, skip: [3] });
  for (let x = -42; x < 42; x += 3) if (R() > .3) g.box(x, 0, 15.2, rr(.7, 1.5), .012, .14, 0x9a8a4c, { mt: M.road, vary: .2 });
  for (let i = 0; i < 60; i++) { const x = rr(-8.6, 8.6), z = rr(-8.6, 8.6); g.box(x, 0, z, rr(.08, .3), rr(.03, .1), rr(.08, .3), pick(CONC, 0x5f5a4e, 0x4a3b2c), M.conc); }
  for (let i = 0; i < 26; i++) { const s = i % 4, u = rr(-8.6, 8.6); tuft(g, s == 0 ? 8.6 : s == 1 ? -8.6 : u, s > 1 ? (s == 2 ? 8.5 : -8.5) : u, rr(.7, 1.2)); }
  for (let i = 0; i < 90; i++) { const x = rr(-24, 24), z = R() < .55 ? rr(10.2, 12) : rr(18.5, 24); tuft(g, x, z, rr(.9, 1.7)); }
  for (let i = 0; i < 34; i++) g.box(rr(-8, 8), 0, rr(-3, 8.4), rr(.1, .22), .015, rr(.1, .22), pick(0x8a5a26, 0x6e4a24, 0x96712f), { mt: M.leaf });
  // 车轮印和油渍：从大门进来
  for (const x of [-.75, .75]) for (let z = 3; z < 13; z += .9) if (R() > .2) g.box(x + rr(-.05, .05), 0, z, .24, .008, .9, 0x4f4636, { mt: M.dirt, vary: .1 });
  g.box(3.6, 0, 2.6, 1.7, .008, 1.1, 0x3a3833, M.yard).box(-5.2, 0, 1.9, 1.3, .008, .8, 0x33312c, M.yard);
  add(g);

  /* ---------- 便利店：砖墙掉漆，窗子钉死只留射击缝，屋顶有人住过的痕迹 ---------- */
  const b = new B(4), at = (...a) => b.at(...a);
  b.box(-4, 0, -6, 7, 3.0, 4, 0xa09a88, { mt: M.block, foot: .6 }).box(-4, 2.35, -3.97, 7.02, .5, .06, 0x7a4034, { mt: M.paint }).box(-4, 3, -6, 7.3, .16, 4.3, 0x5a5850, M.conc);
  for (const [x, z, w, d] of [[-4, -3.95, 7.3, .22], [-4, -8.05, 7.3, .22], [-7.55, -6, .22, 4.1], [-.45, -6, .22, 4.1]]) b.box(x, 3.1, z, w, .42, d, 0x8f8a7a, M.conc);
  // 橱窗：三块长短不一的胶合板，缝里漏光
  b.box(-5.2, .62, -3.96, 3.3, 1.62, .05, 0xc9b9a0, { glow: 2 });
  [[-6.5, .62, .82, .9, .03], [-6.45, 1.68, .9, .5, -.04], [-5.45, .55, 1.0, .75, -.02], [-5.5, 1.55, 1.0, .62, .03], [-4.35, .6, 1.1, .98, .02], [-4.3, 1.75, 1.15, .42, -.05]].forEach(([x, y, w, h, r], i) => at(x, y, -3.9, 0, q => q.box(0, 0, 0, w, h, .05, [PLY, 0x7b6a50, WOOD][i % 3], M.wood), 0, r));
  at(-5.2, 1.40, -3.85, 0, q => q.box(0, 0, 0, 3.6, .15, .07, WOOD, M.wood), 0, .03); b.box(-5.2, .5, -3.84, 3.5, .1, .2, 0x6f6b60, M.conc);
  // 门：铁皮加固，顶着一根木头；旁边画着正字
  b.box(-2.15, 0, -3.94, 1.15, 2.2, .1, 0x4a3b2e, M.wood).box(-2.15, .15, -3.88, .95, 1.0, .05, 0x7b8078, M.tin).box(-1.72, 1.05, -3.84, .05, .22, .06, DARK); at(-2.75, .05, -3.3, 0, q => q.box(0, 0, 0, .1, 1.5, .1, WOOD, M.wood), -.42);
  b.box(-2.15, 2.5, -3.86, .42, .12, .18, 0xffffff, { glow: 2 }); for (let i = 0; i < 9; i++) b.box(-1.25 + (i % 5) * .1, 1.5 + (i > 4 ? -.35 : 0), -3.955, .025, .22, .02, 0xd8d2c0); 
  // 门前雨棚：油布搭的，一边塌下来
  at(-5.3, 2.45, -3.35, 0, q => { q.box(0, 0, 0, 3.7, .05, 1.35, 0x6d5f45, M.cloth); }, .22, .05); for (const x of [-7.0, -3.6]) b.box(x, 0, -2.75, .08, 2.3, .08, WOOD, M.wood);
  // 屋顶：塑料水桶、雨水管、太阳能板、铁皮补丁、沙袋哨位、折叠椅、天线
  for (const [x, z, c] of [[-6.7, -7.2, 0x4d5c66], [-5.5, -7.3, 0x4d5c66]]) b.box(x, 3.16, z, .95, 1.15, .95, c, M.paint).box(x, 4.31, z, .7, .08, .7, 0x3a464e).box(x, 3.55, z, 1.0, .06, 1.0, 0x8c8f88);
  b.box(-7.62, 0, -4.2, .12, 3.1, .12, 0x8b8c84, M.paint); for (let i = 0; i < 3; i++) at(-5.8 + i * 1.25, 3.2, -5.4, 0, q => q.box(0, 0, 0, 1.15, .06, .95, 0x27364a, { mt: M.block }).box(0, -.02, 0, 1.2, .05, 1.0, 0x9a9c96), .5);
  at(-2.4, 3.18, -6.8, .1, q => q.box(0, 0, 0, 1.8, .05, 1.5, 0x868a80, M.tin).box(.8, 0, .7, .3, .14, .3, 0x6c6a60, M.conc)); 
  for (let r = 0; r < 2; r++) for (let i = 0; i < 4 - r; i++) b.box(-2.55 + i * .5 + r * .22, 3.5 + r * .2, -4.0, .5, .2, .32, 0x8a7f60, { mt: M.cloth, vary: .12 });
  b.box(-1.2, 3.16, -5.0, .42, .4, .42, 0x4b5a62, M.cloth).box(-1.2, 3.5, -5.2, .42, .45, .05, 0x4b5a62, M.cloth).box(-.9, 3.16, -7.4, .07, 3.1, .07, DARK).box(-.9, 5.7, -7.4, 1.0, .05, .05, DARK).box(-.9, 5.2, -7.4, .7, .05, .05, DARK).box(-.9, 6.25, -7.4, .1, .1, .1, 0xffffff, { glow: 5 });
  ivy(b, -7.0, .1, -3.9, 1.4, 3.3, .14, 34); ivy(b, -7.55, .1, -5.4, .16, 3.2, 2.2, 26); ivy(b, -.9, .1, -3.94, .6, 1.5, .1, 9);
  // 店门口的日子：接雨桶、柴堆、长桌和地图、煤气罐、旧冰柜
  for (const [x, z, c] of [[-7.4, -3.2, 0x47606e], [-3.0, -3.45, 0x5b6350]]) b.box(x, 0, z, .62, .92, .62, c, M.paint).box(x, .92, z, .66, .04, .66, 0x9c9d92).box(x, .3, z, .65, .05, .65, 0x33403f).box(x, .65, z, .65, .05, .65, 0x33403f);
  for (let r = 0; r < 4; r++) for (let i = 0; i < 6 - r; i++) b.box(-1.15 + i * .19 + r * .09, r * .16, -3.45, .16, .15, .6, pick(WOOD, 0x6a5136, 0x8d7450), { mt: M.wood, vary: .2 });

  /* ---------- 加油棚：棚顶破了，补着油布和铁皮 ---------- */
  const cx = 3.6, cz = .4;
  for (const [x, z] of [[1.4, -1], [5.8, -1], [1.4, 1.8], [5.8, 1.8]]) b.box(x, 0, z, .34, 4.2, .34, 0xa8a294, { mt: M.paint, foot: .6 }).box(x, 0, z, .62, .5, .62, CONC, M.conc).box(x, .55, z, .36, .5, .36, 0xa08a3a, M.paint);
  for (let i = 0; i < 7; i++) for (let j = 0; j < 5; j++) { if ((i == 6 && j > 2) || (i == 5 && j == 4) || (i == 2 && j == 1)) continue; b.box(cx - 3 + i, 4.2, cz - 2 + j, 1.002, .14, 1.002, i > 4 || (i + j) % 4 == 0 ? 0x7d8078 : 0x898778, i % 3 ? M.tin : M.conc); }
  for (const j of [-2.5, 0, 2.4]) b.box(cx - (j > 2 ? 1 : 0), 4.02, cz + j, j > 2 ? 5 : 7, .18, .12, 0x6b5a48, M.paint);
  for (let i = 0; i < 5; i++) if (i != 3) b.box(cx - 3 + i, 4.12, cz + 2.52, 1, .55, .07, i == 1 ? 0x9c968a : 0x8f3b2c, { mt: M.paint, vary: .1 }); at(cx, 3.72, cz + 2.55, 0, q => q.box(0, 0, 0, 1, .5, .06, 0x8f3b2c, M.paint), 0, .5);
  for (let j = 0; j < 5; j++) if (j != 2) b.box(cx - 3.52, 4.12, cz - 2 + j, .07, .55, 1, 0x8a4334, { mt: M.paint, vary: .12 }); for (let j = 0; j < 3; j++) b.box(cx + 3.5, 4.12, cz - 2 + j, .07, .5, 1, 0x8a4334, M.paint);
  at(5.9, 4.36, -.2, .12, q => q.box(0, 0, 0, 2.2, .05, 2.6, TARP, M.cloth), 0, -.03); for (const [x, z] of [[5, -1.2], [6.6, .7], [5.1, .9]]) b.box(x, 4.4, z, .34, .2, .34, CONC, M.conc); at(1.7, 4.36, -1, -.15, q => q.box(0, 0, 0, 1.5, .04, 1.3, 0x7f5a40, M.tin));
  at(6.5, 0, 3.5, .4, q => q.box(0, 0, 0, 1.3, .07, 1.0, 0x7d8078, M.tin), .05, .06); ivy(b, 5.9, 3.0, 1.95, .5, 1.3, .5, 12);
  // 吊灯：电线上挂着的，不是灯带
  for (const [x, z, k] of [[2, .6, 3], [4.8, .2, 4]]) b.box(x, 3.85, z, .03, .35, .03, 0x1c1c1a).box(x, 3.72, z, .5, .1, .5, 0x4a4d46, M.tin).box(x, 3.6, z, .26, .13, .26, 0xffffff, { glow: k });
  for (const x of [2.6, 4.6]) { b.box(x, 0, .4, .9, .16, 2.1, CONC, M.conc); for (const z of [-.2, 1]) { if (x == 4.6 && z == 1) continue; b.box(x, .16, z, .58, 1.35, .46, pick(0xa39c88, 0x8d4a38), { mt: M.paint }).box(x, 1.0, z + .24, .4, .32, .02, 0x20221f).box(x, 1.51, z, .64, .24, .52, 0x7a3b2e, M.paint).box(x + .32, .5, z, .05, .8, .1, 0x1f1f1d); } }
  at(4.9, .3, 1.35, .7, q => q.box(0, 0, 0, .58, 1.35, .46, 0xa39c88, M.paint).box(0, 1.35, 0, .64, .24, .52, 0x7a3b2e, M.paint), 1.45);
  // 棚下的工作台：工具、零件、油灯
  b.box(3.6, .72, 1.75, 1.5, .07, .62, PLY, M.wood); for (const x of [2.95, 4.25]) b.box(x, 0, 1.75, .08, .72, .5, WOOD, M.wood); b.box(3.2, .79, 1.7, .3, .18, .22, 0x7d3a2b, M.paint).box(3.7, .79, 1.8, .4, .03, .3, 0xb9ae8f).box(4.1, .79, 1.68, .12, .2, .12, 0x59604a);
  // 发电机：油桶、排气管、电缆、挡雨的铁皮棚
  b.box(-6.1, 0, .6, 1.9, .16, 1.3, 0x5a4a38, M.wood).box(-6.1, .16, .6, 1.6, .85, 1.0, 0x5c6248, { mt: M.paint }).box(-6.5, 1.01, .6, .6, .3, .7, 0x3e3f3a, M.paint).box(-5.5, 1.01, .6, .5, .14, .6, 0x7a7a70, M.tin).box(-5.28, .45, .6, .05, .35, .5, 0xffffff, { glow: 5 }).box(-6.8, 1.0, .25, .13, 1.35, .13, RUST, M.paint);
  for (let i = 0; i < 4; i++) b.box(-5.27, .25 + i * .06, .1, .03, .03, .35, 0x1f1f1c);
  for (const [x, z] of [[-7.35, -.1], [-4.95, -.1]]) b.box(x, 0, z, .09, 2.35, .09, WOOD, M.wood); for (const x of [-7.35, -4.95]) b.box(x, 0, 1.35, .09, 1.95, .09, WOOD, M.wood); at(-6.15, 2.12, .62, 0, q => { for (let i = 0; i < 3; i++) q.box(-.95 + i * .95, i % 2 * .03, 0, .98, .04, 1.95, [0x868a80, 0x7a6f5e, 0x8d9088][i], M.tin); }, .22);
  for (const [x, z, c] of [[-7.6, 2.2, 0x7a3b2a], [-6.95, 2.35, 0x4c5b50]]) b.box(x, 0, z, .58, .88, .58, c, M.paint).box(x, .28, z, .61, .05, .61, c).box(x, .6, z, .61, .05, .61, c); b.box(-4.55, 0, 2.1, .3, .38, .2, 0x8f3b2c, M.paint).box(-4.2, 0, 2.25, .3, .38, .2, 0x55593f, M.paint);
  for (let i = 0; i < 9; i++) b.box(-4.9 + i * .72, 0, 1.55 + Math.sin(i * 1.3) * .18, .74, .035, .05, 0x1d1d1a);
  // 火桶：锅架在上面；旁边是翻倒的车座、箱子、木墩
  b.box(-1.8, 0, 4.2, .66, .88, .66, 0x59402f, { mt: M.paint, vary: .1 }).box(-1.8, .86, 4.2, .56, .06, .56, 0xffffff, { glow: 1 }); for (const [x, y] of [[-1.9, .3], [-1.65, .45], [-1.8, .62]]) b.box(x, y, 4.535, .1, .1, .02, 0xffffff, { glow: 1 }); for (const y of [.2, .55]) b.box(-1.8, y, 4.2, .7, .04, .7, 0x3f2e24);
  for (const [x, z] of [[-2.3, 4.2], [-1.3, 4.2]]) b.box(x, 0, z, .05, 1.45, .05, 0x3a3430); b.box(-1.8, 1.42, 4.2, 1.1, .04, .04, 0x3a3430).box(-1.8, 1.12, 4.2, .3, .2, .3, 0x2a2a28).box(-1.8, 1.3, 4.2, .03, .14, .03, 0x2a2a28);
  b.box(-3.6, .1, 4.5, .62, .32, 1.7, 0x5a3f33, M.cloth).box(-3.88, .4, 4.5, .14, .42, 1.7, 0x5a3f33, M.cloth).box(-3.6, 0, 4.5, .5, .1, 1.5, DARK); b.box(-1.75, 0, 6, 1.75, .40, .34, 0x6a5138, { mt: M.wood }).box(-.15, 0, 3.45, .5, .42, .5, 0x8d7450, M.wood).box(-.25, 0, 4.85, .42, .38, .42, 0x5e6a64, M.paint).box(-2.45, 0, 2.6, .46, .4, .46, 0x7a6246, M.wood);
  b.box(-.95, 0, 5.1, .1, .12, .1, 0x9a9a90).box(-2.6, 0, 5.15, .1, .1, .1, 0x9a3f2c).box(-3.0, 0, 3.45, .3, .06, .22, 0x6b6250, M.cloth);

  /* ---------- 右边院子：帐篷、晾衣绳、接雨布、独轮车 ---------- */
  const tent = (x, z, ry, c) => at(x, 0, z, ry, q => { const H = 1.45; for (const k of [-1, 1]) q.at(k * .9, 0, 0, 0, w => w.box(0, 0, 0, .05, 1.72, 2.5, c, { mt: M.cloth }), 0, k * .55); for (let i = 0; i < 6; i++) q.box(0, i * .23, -1.15, 1.8 - i * .31, .24, .04, c, M.cloth); q.box(0, 0, 1.1, .07, H + .1, .07, WOOD, M.wood).box(0, H - .02, 0, .08, .06, 2.7, 0x3a3a34).box(.05, .01, .35, .7, .12, 1.4, 0x7a6d58, M.cloth).box(.05, .13, -.1, .5, .12, .3, 0x9a9484, M.cloth); });
  tent(7.35, -1.4, -.95, 0x5a6147); tent(7.25, 2.1, -.62, 0x7f6f52);
  for (const z of [4.1, 7.3]) b.box(7.4, 0, z, .09, 2.15, .09, WOOD, M.wood); b.box(7.4, 2.02, 5.7, .025, .025, 3.2, 0xb8b2a0); [[4.45, .5, .75, 0x7e8c92], [5.05, .45, .62, 0x8a4a3c], [5.7, .62, .95, 0xa79f8a], [6.35, .4, .7, 0x4f5a66], [6.85, .42, .5, 0x8c8260]].forEach(([z, w, h, c]) => b.box(7.4, 2.03 - h, z, .035, h, w, c, { mt: M.sway }));
  at(-3.7, 0, 7.75, 1.1, q => q.box(0, .32, 0, .6, .3, .95, 0x6a7a5c, M.paint).box(0, 0, .55, .1, .36, .36, 0x1f1f1d).box(-.24, .36, -.8, .05, .05, .8, WOOD).box(.24, .36, -.8, .05, .05, .8, WOOD).box(0, .5, 0, .5, .2, .8, 0x4a3b2c, M.dirt));
  // 能开的皮卡：车斗里装着箱子和油布，前面焊了撞杆
  at(5.1, 0, 5.9, 1.32, q => { const c = 0x5f7078; q.box(0, .42, 0, 1.75, .5, 4.3, c, { mt: M.paint, foot: .7 }).box(0, .92, 1.45, 1.65, .16, 1.3, c, M.paint).box(0, .92, .1, 1.6, .5, 1.45, 0x1f2525).box(0, 1.42, .05, 1.6, .1, 1.4, c, M.paint); for (const x of [-.78, .78]) { for (const z of [-.6, .1, .8]) q.box(x, .92, z, .07, .52, .1, c, M.paint); q.box(x, .92, -1.4, .08, .32, 1.45, c, M.paint); for (const z of [-1.35, 1.35]) q.box(x, 0, z, .26, .66, .68, 0x1a1a19).box(x * 1.17, .2, z, .02, .26, .26, 0x7c7a70); } q.box(0, .92, -2.1, 1.6, .32, .08, c, M.paint).box(-.35, .92, -1.1, .7, .5, .6, 0x8f7450, M.wood).box(.4, .92, -1.55, .6, .42, .7, OLIVE, M.cloth).box(0, 1.52, .05, 1.2, .16, 1.0, 0x6d5f45, M.cloth); for (const y of [.45, .75, 1.05]) q.box(0, y, 2.28, 1.7, .07, .07, 0x3c3a35, M.paint); for (const x of [-.6, .6]) q.box(x, .35, 2.28, .08, .85, .08, 0x3c3a35, M.paint).box(x, .68, 2.17, .28, .18, .03, 0xb9b39f); });
  for (const [x, z, c] of [[8.3, 7.6, 0x47606e], [8.35, 6.9, 0x47606e]]) b.box(x, 0, z, .6, .9, .6, c, M.paint).box(x, .9, z, .64, .04, .64, 0x9c9d92);
  for (const [x, z, k] of [[7.9, -4.5, 4], [8.2, -5.2, 3], [7.2, -5.2, 2]]) for (let i = 0; i < k; i++) b.box(x + rr(-.05, .05), i * .22, z + rr(-.05, .05), .72, .21, .72, 0x262624, { mt: M.plain }).box(x, i * .22 + .2, z, .34, .015, .34, 0x121211);

  /* ---------- 旧校车横在左边当墙：窗子焊了铁皮，车顶堆沙袋 ---------- */
  at(-9.1, 0, -3.0, 0, q => { const Y = 0xa98a3c; q.box(0, .45, 0, 2.2, 1.15, 6.4, Y, { mt: M.paint, foot: .6 }).box(0, 1.6, 0, 2.1, .75, 6.3, 0x24282a).box(0, 2.35, 0, 2.2, .28, 6.4, Y, M.paint).box(0, 2.62, 0, 1.9, .1, 6.1, 0x9b8a55, M.paint).box(1.11, .95, 0, .03, .08, 6.3, 0x26231c).box(1.11, 1.3, 0, .03, .06, 6.3, 0x26231c);
    for (let i = 0; i < 7; i++) q.box(1.08, 1.6, -3.0 + i * .98, .06, .75, .1, Y, M.paint); for (const [i, c, r] of [[0, 0x7f8379, .03], [1, 0x6f5b46, -.05], [3, 0x868a80, .04], [4, PLY, -.03], [5, 0x7f8379, .02]]) q.at(1.14, 1.52, -2.5 + i * .98, 0, w => w.box(0, 0, 0, .05, .85, 1.0, c, i == 4 ? M.wood : M.tin), r);
    for (const z of [-2.1, 2.2]) q.box(.95, 0, z, .3, .95, .95, 0x1b1b1a).box(1.11, .3, z, .02, .36, .36, 0x6b655a, M.paint); for (let r = 0; r < 2; r++) for (let i = 0; i < 5 - r; i++) q.box(.7, 2.72 + r * .2, -1.6 + i * .56 + r * .28, .36, .2, .54, 0x8a7f60, { mt: M.cloth, vary: .12 }); q.box(-.2, 2.72, 1.9, 1.3, .3, 1.6, 0x4d6470, M.cloth).box(.35, .0, 3.35, 1.3, .5, .5, 0x3a3a35, M.paint); });
  ivy(b, -7.98, .3, -5.6, .1, 1.9, 1.3, 16);
  add(b);

  /* ---------- 外面 ---------- */
  const car = (q, c, open) => { q.box(0, .32, 0, 1.75, .5, 4.1, c, { mt: M.paint, foot: .7 }).box(0, .8, 1.35, 1.6, .1, 1.3, c, M.paint).box(0, .8, -1.7, 1.6, .1, .7, c, M.paint).box(0, .82, -.35, 1.5, .55, 2.0, 0x1f2424).box(0, 1.36, -.4, 1.45, .08, 1.75, c, M.paint); for (const k of [-.74, .74]) for (const z of [-1.3, -.3, .6]) q.box(k, .82, z, .07, .56, .08, c, M.paint); for (const x of [-.78, .78]) for (const z of [-1.3, 1.3]) q.box(x, 0, z, .24, .58, .62, 0x1a1a19); q.box(-.6, .5, 2.06, .3, .16, .03, 0x9d998a).box(.6, .5, 2.06, .3, .16, .03, 0x9d998a).box(0, .34, 2.08, 1.7, .14, .08, 0x5c5a52, M.paint);
    if (open) q.at(.88, .4, .55, -.95, w => w.box(.0, 0, -.5, .07, .85, 1.0, c, M.paint)); q.box(rr(-.5, .5), .9, 1.4, .3, .02, .4, 0x7c5a2a, M.leaf); for (let i = 0; i < 4; i++) q.box(rr(-1, 1), 0, rr(-2.1, 2.1), .08, rr(.3, .6), .08, 0x66702f, M.leaf); };
  /* 外围分成一圈小块：挡在镜头和加油站中间的那几块不画 */
  const o = new B(9), outer = [], ring = new Map(), block1 = (x, z, f) => { const k = Math.round(Math.atan2(x, z) / Math.PI * 9); if (!ring.has(k)) ring.set(k, [new B(9 + k), 0, 0]); const e = ring.get(k), r = Math.hypot(x, z); e[1] += x / r; e[2] += z / r; f(e[0]); };
  o.at(-6.2, 0, 14.3, 1.3, q => car(q, 0x7a5844, 1)).at(9.6, 0, 16.4, 1.75, q => car(q, 0x6e7a78)).at(15, 0, 13.6, 1.2, q => car(q, 0x8a8468, 1)).at(-15, .1, 11.4, .4, q => car(q, 0x5b6a62), 0, .15);
  // 门外右边三座坟，左边躺着没来得及拖走的
  for (let i = 0; i < 3; i++) { const x = 5.1 + i * 1.25, z = 11.5 + (i % 2) * .3; o.box(x, 0, z, .75, .16, 1.5, 0x5a5a5a, M.dirt).at(x, 0, z - .8, rr(-.2, .2), q => q.box(0, 0, 0, .09, .95, .07, 0x8a7a5e, M.wood).box(0, .58, .02, .5, .09, .06, 0x8a7a5e, M.wood), 0, rr(-.1, .1)); for (let k = 0; k < 5; k++) o.box(x + rr(-.35, .35), .12, z + rr(-.6, .6), .16, .12, .16, CONC, M.conc); }
  for (const [x, z, ry, c] of [[-10.6, 11.8, .8, 0x4c4a40], [-9.4, 12.5, 2.2, 0x57493c], [2.6, 17.2, 1.1, 0x3f4650], [12, 11.4, .3, 0x4c4a40]]) o.at(x, 0, z, ry, q => q.box(0, .02, 0, .42, .2, .6, c, M.cloth).box(0, .04, .48, .2, .2, .24, 0x6d725e).box(-.12, .02, -.62, .16, .15, .75, 0x37342c, M.cloth).box(.2, .02, -.5, .15, .14, .7, 0x37342c, M.cloth).box(.42, .02, .15, .5, .09, .11, c, M.cloth).box(.05, .005, .5, .8, .01, .7, 0x2a1512));
  // 树：松树和掉了一半叶子的阔叶树
  for (let i = 0; i < 60; i++) { const a = R() * 6.283, r = 15 + R() * 17, x = Math.sin(a) * r, z = Math.cos(a) * r; if (z > 10 || (x > 9 && z > 3)) continue; const h = 4 + R() * 5;
    block1(x, z, o => { const t = 0x4a3f33; if (i % 3) { o.box(x, 0, z, .3, h, .3, t, M.wood); const c = pick(0x323f27, 0x3b4526, 0x2d3a29); for (let j = 0; j < 6; j++) { const v = j / 6, w = (1 - v) * 2.6 + .5; o.box(x + rr(-.15, .15), h * (.28 + v * .72), z + rr(-.15, .15), w, .5, w * .9, c, { mt: M.leaf, vary: .2 }); o.box(x + rr(-.3, .3), h * (.28 + v * .72) + .35, z + rr(-.3, .3), w * .62, .5, w * .66, c, { mt: M.leaf, vary: .2 }); } }
      else { o.box(x, 0, z, .36, h, .36, t, M.wood); for (let j = 0; j < 7; j++) { const y = h * rr(.45, .93), l = rr(1, 2.2), d = R() > .5; o.box(x + (d ? rr(-.5, .5) * l : 0), y, z + (d ? 0 : rr(-.5, .5) * l), d ? l : .13, .13, d ? .13 : l, t, M.wood); if (R() > .35) o.box(x + (d ? rr(-.4, .4) * l : 0), y + .02, z + (d ? 0 : rr(-.4, .4) * l), rr(.6, 1.3), rr(.4, .8), rr(.6, 1.3), pick(0x7a5426, 0x6b5a2c, 0x5a552c), { mt: M.leaf, vary: .2 }); } } }); }
  for (let i = 0; i < 6; i++) { const x = -27 + i * 11; block1(x + 3, -13.5, o => { o.box(x, 0, -13.5, .28, 9, .28, 0x4a3f33, M.wood).box(x, 8, -13.5, 2.2, .16, .16, 0x4a3f33, M.wood).box(x + .5, 7.1, -13.5, .4, .7, .4, 0x6a6c66, M.paint); if (i < 5 && i != 2) for (let k = 0; k < 11; k++) o.box(x + .5 + k, 7.95 - Math.sin((k + .5) / 11 * 3.14) * 1.1, -13.5, 1.02, .045, .045, 0x1c1c1b); else for (let k = 0; k < 6; k++) o.box(x + .3 + k * .12, 7.6 - k * 1.25, -13.5, .05, 1.3, .05, 0x1c1c1b); }); }
  // 对面的人家：木板外墙、三角屋顶，有一栋烧塌了
  for (const [x, z, w, h, d, c, burnt] of [[-20, -18, 8, 5, 6, 0x8d8a7a], [3, -23, 9, 5.4, 6, 0x7c6a58, 1], [21, -14, 7, 5, 7, 0x6f7a78], [-25, 3, 6, 4.6, 8, 0x86795f], [25, 5, 6, 4.4, 7, 0x7a7f74]]) block1(x, z, o => { o.box(x, 0, z, w, h, d, burnt ? 0x4a4038 : c, { mt: M.wood, foot: .7 });
    for (let k = 0; k < 6; k++) { if (burnt && k > 2) { o.box(x - w / 2 + k * 1.2, h + .6, z, .2, rr(1, 2.6), .2, 0x2b2521, M.wood); continue; } o.box(x, h + k * .42, z, w + .7 - (burnt ? k * 1.1 : 0), .44, (d + .9) * (1 - k / 6), burnt ? 0x2f2a26 : 0x4b4640, { mt: M.block }); }
    for (let u = 1; u < w - .8; u += 1.9) for (const v of [.9, 3.0]) { o.box(x - w / 2 + u + .4, v, z + d / 2 + .03, .95, 1.15, .05, 0x15181a).box(x - w / 2 + u + .4, v - .1, z + d / 2 + .06, 1.15, .1, .1, 0xa39c88); if (R() > .45) o.at(x - w / 2 + u + .4, v + .45, z + d / 2 + .09, 0, q => q.box(0, 0, 0, 1.3, .2, .05, PLY, M.wood), 0, rr(-.3, .3)); } ivy(o, x + w * .3, 0, z + d / 2 + .05, 2, h, .15, 18); });
  ring.forEach(e => { const m = add(e[0]), r = Math.hypot(e[1], e[2]); outer.push([m, e[1] / r, e[2] / r]); });
  add(o);

  /* ---------- 瞭望塔和探照灯：电线杆做腿，拼板围栏，铁皮顶 ---------- */
  const tw = new B(6), TX = 3.6, TZ = -7.1;
  for (const x of [-.95, .95]) for (const z of [-.95, .95]) tw.at(TX + x * 1.12, 0, TZ + z * 1.12, 0, q => q.box(0, 0, 0, .2, 6.25, .2, 0x6a5640, { mt: M.wood, foot: .6 }), -z * .024, x * .024);
  for (let y = 0; y < 3; y++) for (const k of [-1, 1]) { const v = y % 2 ? k : -k; tw.at(TX - v, .5 + y * 1.9, TZ + k * 1.1, 0, q => q.box(0, 0, 0, .1, 2.56, .07, WOOD, M.wood), 0, -v * .896).at(TX + k * 1.1, .5 + y * 1.9, TZ - v, 0, q => q.box(0, 0, 0, .07, 2.56, .1, WOOD, M.wood), v * .896); }
  for (let i = 0; i < 9; i++) tw.box(TX - 1.28 + i * .32, 6.2, TZ, .30, .12, 2.75, pick(WOOD, 0x6f5a40, PLY), { mt: M.wood, vary: .15 });
  for (const k of [-1, 1]) for (let i = 0; i < 6; i++) { tw.box(TX - 1.1 + i * .44, 6.32, TZ + k * 1.3, .42, rr(.72, .95), .06, i == 2 ? 0x868a80 : pick(WOOD, 0x74604a, PLY), { mt: i == 2 ? M.tin : M.wood, vary: .15 }).box(TX + k * 1.3, 6.32, TZ - 1.1 + i * .44, .06, rr(.72, .95), .42, i == 4 ? 0x7a3b2a : pick(WOOD, 0x74604a), { mt: i == 4 ? M.paint : M.wood, vary: .15 }); }
  for (const x of [-1.2, 1.2]) for (const z of [-1.2, 1.2]) tw.box(TX + x, 6.3, TZ + z, .1, 2.35, .1, WOOD, M.wood); tw.at(TX, 8.62, TZ, 0, q => { for (let i = 0; i < 4; i++) q.box(-1.2 + i * .8, i % 2 * .03, 0, .83, .05, 3.2, [0x868a80, 0x7a5a42, 0x8d9088, 0x7d8078][i], M.tin); }, .09);
  tw.box(TX + .85, 6.32, TZ - .7, .4, .4, .4, 0x6a5138, M.wood).box(TX - .5, 6.95, TZ + 1.36, .9, .7, .04, 0x4d6470, { mt: M.sway });
  for (const x of [-.55, -.15]) tw.box(TX + x, 0, TZ + 1.42, .06, 6.6, .06, WOOD, M.wood); for (let y = .35; y < 6.4; y += .38) tw.box(TX - .35, y, TZ + 1.44, .42, .05, .05, 0x8a7355);
  add(tw);
  const beamHead = new T.Mesh(new B(1).box(0, -.22, 0, .44, .44, .5, 0x3f433a, M.paint).box(0, -.18, .26, .36, .36, .05, 0xffffff, { glow: 6 }).box(0, -.45, -.05, .08, .3, .08, DARK).geo(), E.matFigure); beamHead.position.set(TX - .9, 7.6, TZ + 1.5); scene.add(beamHead);
  const coneG = new T.ConeGeometry(1, 1, 20, 1, true); coneG.translate(0, -.5, 0); coneG.rotateX(-Math.PI / 2);
  const cone = new T.Mesh(coneG, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { k: { value: 0 }, accent: U.accent }, vertexShader: 'varying float z; void main(){ z=position.z; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float z; uniform float k; uniform vec3 accent; void main(){ float a=floor((1.-z)*8.+.5)/8.; gl_FragColor=vec4((accent*.7+.3)*a*a*k*.16,1.); }' })); cone.layers.set(1); cone.frustumCulled = false; scene.add(cone);

  /* ---------- 天数招牌：胶合板上刷的数字 ---------- */
  const DIG = ['757557', '262227', '71747', '71717', '55711', '74717', '74757', '71122', '75757', '75717'].map((d, i) => i == 0 ? '75557' : i == 1 ? '26227' : d);
  const SX = 3.4, SZ = 2.55, SY = 4.75; let sign = null, signDay = -1;
  { const p = new B(8); for (const k of [-1.2, 1.2]) p.box(SX + k, 4.3, SZ - .32, .12, 2.9, .12, WOOD, M.wood).at(SX + k, 4.35, SZ - .4, 0, q => q.box(0, 0, 0, .09, 2.4, .09, WOOD, M.wood), -.55); // 几块胶合板拼的牌子，数字是刷上去的，上面吊一盏灯照着
    [[-1.02, .3, 1.36, 2.2, .02, 0x4b4a3e], [.36, .22, 1.42, 2.15, -.015, 0x3f4238], [1.36, .4, .66, 2.0, .03, 0x544a3a]].forEach(([x, y, w, h, r, c]) => p.at(SX + x, SY + y, SZ - .2, 0, q => q.box(0, 0, 0, w, h, .07, c, M.wood), 0, r));
    p.box(SX, SY + 2.62, SZ + .18, .9, .1, .3, 0x4a4d46, M.tin).box(SX, SY + 2.55, SZ + .18, .7, .07, .16, 0xffffff, { glow: 7 }).box(SX, SY + 2.6, SZ - .05, .06, .06, .5, DARK); add(p); }
  function setDay(n) {
    if (n == signDay) return; signDay = n; if (sign) { scene.remove(sign); sign.geometry.dispose(); }
    const q = new B(1), t = String(n), px = t.length > 2 ? .26 : .34, w = t.length * 4 * px - px; [...t].forEach((c, i) => { for (let y = 0; y < 5; y++) for (let x = 0; x < 3; x++) if (+DIG[c][y] >> (2 - x) & 1) q.box(SX - w / 2 + (i * 4 + x + .5) * px, SY + 1.45 + (2 - y) * px - px / 2, SZ - .115, px * 1.01, px * 1.01, .02, 0xe2dcc8, { glow: 7 }); });
    sign = new T.Mesh(q.geo(), E.matBlock); sign.frustumCulled = false; scene.add(sign);
  }

  /* ---------- 围墙：先木板，再钢板，再沙袋 ---------- */
  const seg = []; for (let i = -4; i < 4; i++) { const k = i * 2 + 1; if (Math.abs(k) != 1) seg.push([k, 9, 0]); seg.push([9, k, Math.PI / 2], [k, -9, Math.PI]); if (k > 0 || k < -5) seg.push([-9, k, -Math.PI / 2]); }
  const pr = ([x, z]) => (z == 9 ? 0 : x == 9 ? 1 : x == -9 ? 2 : 3) + R() * 1.4; seg.forEach(q => q.push(pr(q))); seg.sort((a, c) => a[3] - c[3]);
  const inst = (f, m = E.matBlock) => { const q = new B(12); f(q); const i = new T.InstancedMesh(q.geo(), m, 64); i.frustumCulled = false; i.count = 0; scene.add(i); return i; };
  const d0 = new T.Object3D(), put = (m, i, x, y, z, ry, k = 1) => { d0.position.set(x, y, z); d0.rotation.set(0, ry, 0); d0.scale.set(1, k, 1); d0.updateMatrix(); m.setMatrixAt(i, d0.matrix); m.instanceMatrix.needsUpdate = true; };
  /* 每一段都不一样：手边有什么就钉什么。前面和右边矮一点，不挡院子；后面和左边高。
     局部坐标里 x 沿着墙，+z 朝外。四层：原来的围栏和杂物（一开始就有）→ 钉板 → 立铁皮、拉刀片网 → 沙袋和尖木桩 */
  const tall = q => q[1] == 9 || q[0] == 9 ? .74 : 1;
  const sheet = (q, x, y, z, w, h, r = 0) => { const k = R(), [c, m] = k < .42 ? [pick(0x868a80, 0x7d8078, 0x8d9088), M.tin] : k < .56 ? [0x7a5a42, M.tin] : k < .72 ? [PLY, M.wood] : k < .84 ? [pick(0x7a3b2a, 0x47606e, 0x9b8a4a), M.paint] : [pick(WOOD, 0x74604a), M.wood]; q.at(x, y, z, 0, w1 => w1.box(0, 0, 0, w, h, .06, c, { mt: m, vary: .1 }), rr(-.02, .02), r); };
  const tyre = (q, x, y, z) => q.box(x, y, z, .66, .2, .66, 0x272725, { vary: .12 }).box(x, y + .19, z, .32, .015, .32, 0x121211);
  const KIT = [
    (q, h, i) => { for (const x of [-.98, 0]) q.at(x, 0, 0, 0, w => w.box(0, 0, 0, .13, 1.9 * h + .5, .13, pick(WOOD, 0x5a4a38), { mt: M.wood, foot: .6 }), rr(-.04, .04), rr(-.05, .05)); for (let k = 0; k < 4; k++) q.at(0, .35 + k * .45 * h, 0, 0, w => w.box(0, 0, 0, 2.05, .025, .025, 0x8b8a80), 0, rr(-.02, .02));
      let x = -1; while (x < .9) { const w = Math.min(rr(.7, 1.25), 1.05 - x); if (R() > .1) sheet(q, x + w / 2, 0, .09, w + .05, rr(1.35, 1.95) * h, rr(-.05, .05)); x += w; }
      const k = i % 6; if (k == 0) { for (let y = 0; y < 4; y++) tyre(q, -.55, y * .2, .42); for (let y = 0; y < 2; y++) tyre(q, .2, y * .2, .42); } if (k == 1 || k == 4) q.at(.1, .02, .4, 0, w => { for (let j = 0; j < 6; j++) w.box(-.55 + j * .22, 0, 0, .15, 1.15, .04, PLY, { mt: M.wood, vary: .15 }); for (const y of [.1, .55, 1.0]) w.box(0, y, -.05, 1.3, .1, .06, WOOD, M.wood); }, -.2); if (k == 3) q.box(-.1, .1, .36, 1.6, .85, .42, 0x6f7a74, M.paint).box(-.1, .95, .36, 1.65, .05, .46, 0x9a9484, M.paint).box(.2, .3, .58, .7, .5, .02, 0x3a3f3e);
      if (k == 2 || k == 5) for (const x of [-.5, .3]) q.at(x, 0, .45, rr(-.15, .15), w => w.box(0, 0, 0, .12, 1.5, .12, 0x6a5136, M.wood).box(0, 1.5, 0, .06, .2, .06, 0xa08a62, M.wood), .85); },
    (q, h) => { for (let y = .08; y < 2.2 * h; y += .36) if (R() > .2) q.at(rr(-.1, .1), y, (R() > .5 ? .16 : -.1) + rr(0, .04), 0, w => w.box(0, 0, 0, rr(1.7, 2.3), rr(.2, .3), .055, pick(WOOD, PLY, 0x6a5136, 0x8a8068), { mt: M.wood, vary: .15 }), 0, rr(-.05, .05)); sheet(q, rr(-.4, .4), rr(.6, 1) * h, .17, rr(.8, 1.2), rr(.8, 1.2) * (h + .2), rr(-.12, .12)); q.at(-.98, 0, -.85, 0, w => w.box(0, 0, 0, .1, 1.9 * h + .35, .1, WOOD, M.wood), .5); },
    (q, h) => { let x = -1; while (x < .95) { const w = Math.min(rr(.55, .95), 1.08 - x); sheet(q, x + w / 2, rr(0, .1), .21 + (x > 0 ? .04 : 0), w + .06, 2.95 * h + rr(-.25, .3), rr(-.025, .025)); x += w; } for (const y of [.55, 2.2]) q.box(0, y * h, -.08, 2.05, .12, .09, 0x6b4a36, M.paint);
      q.at(.5, 0, -1.25 * h, 0, w => w.box(0, 0, 0, .14, 3.0 * h, .1, 0x6b4a36, M.paint).box(0, -.02, 0, .4, .1, .4, CONC, M.conc), .42); for (let i = 0; i < 9; i++) { const a = i * 1.9; q.at(-.9 + i * .225, 2.95 * h + .26, .16, a, w => w.box(0, -.16, 0, .025, .34, .025, 0xa9a89c).box(0, .0, 0, .3, .02, .02, 0xa9a89c), .5, .5); } q.at(rr(-.6, .6), rr(.9, 1.4) * h, .28, 0, w => w.box(0, 0, 0, .5, .4, .03, pick(0x9b8a4a, 0x47606e, 0x8d8a7a), M.paint), 0, rr(-.3, .3)); },
    (q, h) => { for (let r = 0; r < 3; r++) for (let k = 0; k < 4 - r; k++) if (R() > .06) q.box(-.72 + k * .48 + r * .24 + rr(-.03, .03), r * .2, .56 - r * .05, .46, .2, .34, pick(0x8a7f60, 0x7a7152, 0x948867), { mt: M.cloth, vary: .1 }); for (const x of [-.75, -.05, .65]) q.at(x + rr(-.1, .1), 0, .62, rr(-.15, .15), w => w.box(0, 0, 0, .13, 1.55, .13, 0x6a5136, M.wood).box(0, 1.55, 0, .07, .22, .07, 0xa08a62, M.wood), .85); }];
  /* 每层是一整块网格，按段记下从哪画到哪；正在修的那一段单独画，从地里立起来 */
  const layer = (f, k) => { const q = new B(20 + k), cut = [0]; seg.forEach((e, i) => { q.at(e[0], 0, e[1], e[2], w => f(w, tall(e), i)); cut.push(q.i.length); }); const m = add(q), up = new T.Mesh(m.geometry.clone(), E.matBlock); up.frustumCulled = false; scene.add(up); return { m, up, cut, set(v) { const n = Math.floor(v), r = v - n; m.geometry.setDrawRange(0, cut[n]); m.visible = n > 0; up.visible = r > .001 && n < seg.length; if (up.visible) { up.geometry.setDrawRange(cut[n], cut[n + 1] - cut[n]); up.position.y = (r - 1) * 2.6; } } }; };
  const layers = KIT.map(layer); layers[0].set(seg.length); let shown = 0; // 已经画出来的墙，慢慢追上 s.wall
  function wall(dt) { const goal = Math.min(seg.length * 3, s.wall); shown += (goal - shown) * Math.min(1, dt * 1.6); if (Math.abs(goal - shown) < .002) shown = goal; for (let k = 0; k < 3; k++) layers[k + 1].set(Math.max(0, Math.min(seg.length, shown - k * seg.length))); }
  // 后墙里侧的走道：站上去能看到外面
  { const p = new B(15); for (let i = 0; i < 11; i++) p.box(-.6 + i * .86 - 7.4, 1.35, -8.35, .84, .06, .75, pick(WOOD, PLY, 0x6a5136), { mt: M.wood, vary: .15 }); add(p); }
  // 大门：钢管框、铁皮和木板拼的两扇，有人进出就开
  const gate = [-1, 1].map(k => { const c = -k; const q = new B(3 + k).box(c, .1, 0, 1.96, .1, .1, 0x5a4334, M.paint).box(c, 2.15, 0, 1.96, .1, .1, 0x5a4334, M.paint); for (const x of [.05, 1.93]) q.box(c * x, .1, 0, .1, 2.15, .1, 0x5a4334, M.paint); q.box(c * .5, .18, .06, .92, 1.95, .05, k > 0 ? 0x868a80 : 0x7a5a42, M.tin).box(c * 1.45, .18, .06, .95, k > 0 ? 1.2 : 1.95, .05, 0x7d8078, M.tin); if (k > 0) for (let i = 0; i < 3; i++) q.at(c * 1.45, 1.45 + i * .26, .07, 0, w => w.box(0, 0, 0, 1.0, .2, .05, pick(WOOD, PLY), M.wood), 0, rr(-.04, .04)); q.at(c, .2, .12, 0, w => w.box(0, 0, 0, .1, 2.35, .06, 0x5a4334, M.paint), 0, k * .72); for (let i = 0; i < 6; i++) q.at(c * (.2 + i * .32), 2.2, 0, 0, w => w.box(0, 0, 0, .05, .4, .05, 0x8b8a80, M.paint), rr(-.2, .3), rr(-.2, .2)); q.box(c * 1.0, .3, .1, .5, .5, .01, 0x3b1a15, M.cloth);
    const h = new T.Mesh(q.geo(), E.matBlock); h.position.set(k * 2, 0, 9); scene.add(h); return h; }); let gateK = 0;
  { const p = new B(3); for (const x of [-2.15, 2.15]) p.box(x, 0, 9, .3, 3.3, .3, 0x5a4a38, { mt: M.wood, foot: .6 }).box(x, 3.3, 9.05, .3, .1, .4, 0x4a4d46, M.tin).box(x, 3.14, 9.12, .2, .17, .2, 0xffffff, { glow: 6 }); p.box(0, 3.15, 9, 4.2, .07, .07, 0x3a3430); add(p); }

  /* ---------- 物资、菜箱 ---------- */
  const D = M.DYE, crateM = inst(q => { q.box(0, 0, 0, .74, .56, .6, 0xffffff, { mt: D + M.wood, vary: .1 }); for (const x of [-.34, .34]) q.box(x, -.005, 0, .07, .57, .63, 0xb0b0b0, D + M.wood); q.box(0, .2, .305, .3, .16, .012, 0xd8d0b8); }), slot = []; for (let y = 0; y < 3; y++) for (let z = 0; z < 2; z++) for (let x = 0; x < 6 - y; x++) slot.push([.3 + x * .9 + y * .45, y * .57, -4.3 + z * .8]);
  { const c = new T.Color(); for (let i = 0; i < 64; i++) crateM.setColorAt(i, c.setHex([0x8f7450, 0x7a6246, 0x5b6152, 0x9a835e, 0x4f6068, 0x8a5a40][i * 5 % 6])); }
  const bedM = inst(q => { for (const [x, z, w, d] of [[0, .4, 1.4, .07], [0, -.4, 1.4, .07], [.68, 0, .07, .8], [-.68, 0, .07, .8]]) q.box(x, 0, z, w, .3, d, WOOD, { mt: M.wood, vary: .15 }); q.box(0, 0, 0, 1.3, .24, .74, 0x3a2f24, M.plain); for (let i = 0; i < 10; i++) { const x = -.5 + (i % 5) * .25, z = i < 5 ? -.18 : .18, h = .14 + (i * 7 % 5) * .06; q.box(x, .24, z, .05, h + .05, .05, 0x5f7a35).box(x, .24 + h, z, .17, .13, .17, i % 4 ? 0x5f7a35 : 0x7d8a3c, { mt: M.leaf, vary: .2 }); if (i % 4 == 1) q.box(x + .07, .26 + h, z + .07, .06, .06, .05, 0xa8402c); } q.box(.6, .2, .38, .04, .5, .04, 0x9a835e).box(.6, .6, .39, .18, .12, .02, 0xb8ab8a); }), bedAt = []; for (let i = 0; i < 8; i++) bedAt.push([-7.4 + (i % 2) * 1.6, 0, 4 + (i >> 1) * 1.05]);
  let popC = 0, popB = 0; const pile = (m, at, n, v) => { v += Math.sign(n - v) * Math.min(Math.abs(n - v), .06); const c = Math.min(at.length, Math.ceil(v)); for (let i = 0; i < c; i++) put(m, i, at[i][0], at[i][1] + (i == c - 1 ? (1 - Math.min(1, v - i || 1)) * 1.4 : 0), at[i][2], (i * 37 % 7 - 3) * .02); m.count = c; return v; };

  // 墙头灯：修好一次发电机多一盏
  const postAt = [[8.7, 8.7], [-8.7, 8.7], [8.7, 0], [-8.7, 3], [8.7, -8.7], [5, 8.8], [-8.7, -6], [-5, 8.8]], postM = inst(q => q.box(0, 0, 0, .13, 4, .13, 0x5a4a38, M.wood).box(0, 3.95, .16, .08, .07, .42, 0x3a3430).box(0, 4.0, .36, .4, .08, .4, 0x4a4d46, M.tin).box(0, 3.86, .36, .22, .15, .22, 0xffffff, { glow: 4 }).box(.03, 3.0, .08, .03, 1.0, .03, 0x1c1c1b)), postG = E.glows(8); let popP = 0;
  postAt.forEach(q => postG.add1(q[0], 3.95, q[1] + .36, 4, 2.4)); scene.add(postG);

  /* ---------- 灯 ---------- */
  const L = [[-1.8, 1.5, 4.2, 6.5], [-5.2, 1.7, -2.6, 6], [2, 3.7, .6, 7], [4.8, 3.7, .2, 7], [-4.6, 1.1, .8, 4.2], [0, 3.6, 9.4, 7], [0, -9, 0, 1], [3.4, 6.2, 5, 5]];
  L.forEach((q, i) => U.lampP.value[i].set(...q));
  const GLOW = [0, 1, 2, 3, 4, 5, 6, 7], lampV = new Array(8).fill(0), gl = E.glows(40);
  gl.add1(-1.8, 1.3, 4.2, 1, 5); gl.add1(-5.3, 1.6, -3.7, 2, 5.5); gl.add1(1.9, 4, .4, 3, 4.5); gl.add1(4.8, 4, .2, 4, 4.5); gl.add1(-5.1, .7, .6, 5, 1.8); gl.add1(-1.4, 6.95, -7, 5, 1.6); gl.add1(-2.15, 3.55, 9, 6, 2.6); gl.add1(2.15, 3.55, 9, 6, 2.6); gl.add1(SX, SY + 1.4, SZ + .2, 7, 6.5); scene.add(gl);
  /* 灯按这个次序灭：招牌最后，火桶永远不灭 */
  const TH = [-1, .3, .72, .56, .44, .86, 0, .14];
  let flash = 0, flashAt = [0, 2, 0];
  // 飘灰
  const ashN = 110, ashG = new T.BufferGeometry(), ashP = new Float32Array(ashN * 3); for (let i = 0; i < ashN * 3; i += 3) { ashP[i] = R() * 36 - 18; ashP[i + 1] = R() * 14; ashP[i + 2] = R() * 36 - 18; } ashG.setAttribute('position', new T.BufferAttribute(ashP, 3));
  const ash = new T.Points(ashG, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, px: { value: 1 }, fogC: U.fogC }, vertexShader: 'uniform float t,px; void main(){ vec3 p=position; p.y=mod(p.y-t*.5,14.); p.x+=sin(t*.4+position.z)*1.2+mod(t*.35,36.); p.x=mod(p.x+18.,36.)-18.; vec4 q=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*q; gl_PointSize=max(1.5,px*.07/-q.z); }', fragmentShader: 'uniform vec3 fogC; void main(){ gl_FragColor=vec4(fogC*1.7+.12,.6); }' })); ash.layers.set(1); ash.frustumCulled = false; scene.add(ash);

  /* 火苗和烟：火苗是几块会跳的小方块，烟一团团升起来散掉 */
  const flames = []; for (let i = 0; i < 6; i++) { const m = new T.Mesh(new B(1).box(0, 0, 0, .16, .34, .16, 0xffffff, { glow: 1 }).geo(), E.matFigure); m.layers.set(1); m.position.set(-1.8 + (i % 3 - 1) * .16, .9, 4.2 + (i > 2 ? .11 : -.11)); scene.add(m); flames.push(m); }
  const smokeG = new T.BufferGeometry(), sN = 26, sP = new Float32Array(sN * 3); for (let i = 0; i < sN; i++) { const k = i < 16; sP.set([k ? -1.8 : -6.8, k ? 1.6 : 2.4, k ? 4.2 : .25], i * 3); } smokeG.setAttribute('position', new T.BufferAttribute(sP, 3));
  const smoke = new T.Points(smokeG, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { time: U.time, px: { value: 1 }, fogC: U.fogC, on: { value: 1 } }, vertexShader: 'uniform float time,px,on; varying float a; void main(){ float i=float(gl_VertexID), k=fract(time*.13+i*.0625+(i>15.5?.3:0.)); vec3 p=position; p.y+=k*(i>15.5?2.6:4.6); p.x+=sin(i*2.1+k*4.)*.25*k+k*k*1.3; p.z+=cos(i*3.7)*.3*k; a=(i>15.5?on*.10:.13)*(1.-k)*min(1.,k*6.); vec4 q=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*q; gl_PointSize=px*(.3+k*1.1)/-q.z; }', fragmentShader: 'varying float a; uniform vec3 fogC; void main(){ vec2 c=(floor(gl_PointCoord*6.)+.5)/6.-.5; if(length(c)>.5) discard; gl_FragColor=vec4(fogC*1.3+.16,a); }' })); smoke.layers.set(1); smoke.frustumCulled = false; scene.add(smoke);

  // 天幕：雾色往上变深
  const dome = new T.Mesh(new T.SphereGeometry(60, 16, 10), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { fogC: U.fogC }, vertexShader: 'varying float y; void main(){ y=position.y/60.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float y; uniform vec3 fogC; void main(){ gl_FragColor=vec4(fogC*(1.05-floor(clamp(y*1.6,0.,1.)*9.)/9.*.62),1.); }' })); dome.layers.set(1); dome.renderOrder = -1; scene.add(dome);

  /* ---------- 天色：天一直没亮透 ---------- */
  const LIGHTS = { // 天光, 地光, 斜光, 雾
    night: [[.40, .49, .58], [.19, .22, .25], [.48, .60, .72], [.125, .165, .200]], day: [[.66, .69, .68], [.36, .35, .31], [.82, .76, .62], [.555, .570, .535]],
    dusk: [[.46, .47, .52], [.24, .22, .21], [.84, .56, .36], [.375, .335, .315]], sleep: [[.24, .32, .41], [.11, .14, .165], [.34, .46, .58], [.095, .130, .160]], dawn: [[.55, .55, .56], [.29, .27, .25], [1.0, .72, .46], [.56, .465, .385]] };
  const sky = LIGHTS.night.map(c => new T.Vector3(...c)), tmp = new T.Vector3();
  const mood = k => LIGHTS[s.light].forEach((c, i) => { sky[i].lerp(tmp.set(...c), k); [U.sky, U.gnd, U.moon, U.fogC][i].value.copy(sky[i]); });

  /* ---------- 找路 ---------- */
  const N = 26, key = (x, z) => (Math.round(z) + 9) * N + Math.round(x) + 13, block = new Uint8Array(N * 28);
  const bar = (x0, x1, z0, z1) => { for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) block[key(x, z)] = 1; };
  bar(-8, -1, -8, -4); bar(-10, -8, -5, 0); bar(0, 5, -4, -3); bar(3, 5, -8, -6); bar(-8, -5, 0, 2); bar(-8, -5, 4, 7); bar(2, 5, 0, 1); for (const x of [1, 5]) for (const z of [-1, 2]) bar(x, x + 1, z, z); bar(-3, -1, 6, 6); bar(-4, -3, 4, 5); bar(-2, -2, 4, 4); bar(0, 0, 5, 5); bar(-13, -2, 9, 9); bar(2, 12, 9, 9); bar(9, 9, -9, 9); bar(-9, 9, -9, -9); bar(-9, -9, -9, 9); bar(-8, -4, 13, 15); bar(6, 8, -6, 3); bar(7, 8, 4, 8); bar(3, 7, 5, 7); bar(3, 4, 2, 2);
  function path(ax, az, bx, bz) {
    const s0 = key(ax, az), e = key(bx, bz), from = new Int32Array(N * 28).fill(-1), q = [s0]; from[s0] = s0; let best = s0, bd = 1e9;
    for (let h = 0; h < q.length; h++) { const c = q[h], x = c % N - 13, z = (c / N | 0) - 9, d = Math.hypot(x - bx, z - bz); if (d < bd) { bd = d; best = c; } if (c == e) break; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Z = z + dz; if (X < -13 || X > 12 || Z < -9 || Z > 18) continue; const k = key(X, Z); if ((block[k] && k != e) || from[k] >= 0) continue; from[k] = c; q.push(k); } }
    const out = []; for (let c = best; c != s0; c = from[c]) out.unshift([c % N - 13, (c / N | 0) - 9]);
    for (let i = 1; i < out.length - 1; i++) { const a = out[i - 1], c = out[i + 1]; if (a[0] != c[0] && a[1] != c[1] && !block[key(a[0], c[1])] && !block[key(c[0], a[1])]) out.splice(i, 1); } // 拐角四格都空就斜着走，不走锯齿
    return out;
  }

  /* ---------- 人 ---------- */
  const folk = F.crowd(F.survivor(), 10), dead = F.crowd(F.shade(), 48); scene.add(folk, dead);
  // 每个人穿得不一样：外套、裤子、头发、肤色、帽子和背包
  const LOOK = [[0x6b5a44, 0x3c4046, 0x2c221c, 0xb48c72, ['short', 'beard', 'cap']], [0x5a6148, 0x39424e, 0x3a2a1e, 0xc09a80, ['short', 'beard', 'vest']], [0x7a3f34, 0x4a4438, 0x241c18, 0x8d6248, ['long', 'pack']], [0x4c5a66, 0x54503f, 0x6a4c2c, 0xc79f84, ['short', 'beanie']], [0x8a7a58, 0x343a44, 0x8a8478, 0xb98f78, ['short', 'beard', 'pack']], [0x4a4a44, 0x5a4a38, 0x7a4a26, 0xc9a288, ['long', 'cap']], [0x5d6b5c, 0x3a3c40, 0x1d1815, 0x74503c, ['short', 'vest']], [0x8c6a4a, 0x46505a, 0x4a3324, 0xbb9278, ['long', 'beanie', 'pack']]], men = [];
  const rgb = c => [(c >> 16 & 255) / 255, (c >> 8 & 255) / 255, (c & 255) / 255];
  const spawn = (i, x, z) => { const q = LOOK[i % 8]; return { i, x, z, ry: 0, t: R() * 9, k: (i * 37 % 100) / 100, col: { top: rgb(q[0]), leg: rgb(q[1]), hair: rgb(q[2]), skin: rgb(q[3]) }, wear: q[4], pose: 'stand', job: '', step: 0, wait: 0, way: [], scale: 1.2 + (i * 5 % 3 - 1) * .05 }; };
  const SEAT = [[-3.35, 4.1, 1.57], [-1.4, 5.9, 3.14], [-.3, 3.5, -1.9], [-3.35, 4.9, 1.57], [-2, 5.9, 3.14], [-2.4, 2.7, .3], [-.4, 4.8, -1.57]];
  const STAND = [[-2.8, 3.2], [-.7, 2.8], [-2.4, 5.2], [-.8, 5.3], [-1.8, 2.8], [-1.8, 5.3], [-3.2, 2.7]];
  /* 每种活一串步骤：[到哪, 朝哪, 动作, 几秒, 手里拿什么走过去] */
  const face1 = seg.filter(q => q[1] == 9 && q[0] >= -3); // 四面墙照样长，人只在默认视角看得见的大门两边干活
  function plan(m) {
    if (treat > 0) return [[...(m.i < 8 ? SEAT[m.i - 1] : SEAT[6]), 'eat', 60]];
    const k = m.i - 1, n = Math.floor(s.wall) % seg.length, sg = face1[(n + (k >> 1)) % face1.length], inx = Math.sin(sg[2]), inz = Math.cos(sg[2]);
    const out = sg[1] == 9 || sg[0] == 9 ? 1.25 : -1.1, off = k % 2 ? .55 : -.55; // 前墙右墙在外面干，看得见
    const atWall = [sg[0] + inx * out + inz * off, sg[1] + inz * out - inx * off], face = sg[2] + (out > 0 ? Math.PI : 0);
    const crank = [[-4.7, .7, -1.57], [-6, 2.35, 3.14], [-4.6, 1.6, -2.2]], pack = [.6 + k * .9, -2, 3.14];
    switch (s.act) {
      case 'wall': return k < 2 || k == 3 ? [[pack[0], pack[1], 3.14, 'search', 1.2, 'hammer'], [...atWall, face, 'hammer', 14, 'hammer'], [atWall[0] + inz * .3, atWall[1] - inx * .3, face, 'hammer', 14, 'hammer'], [...atWall, face, 'hammer', 20, 'hammer']] : [[pack[0], pack[1], 3.14, 'search', 1.4], [atWall[0], atWall[1], face, 'stand', 1, 'crate']];
      case 'power': return k < 2 ? [[...crank[k], 'crank', 9]] : [[pack[0], pack[1], 3.14, 'search', 1.4], [crank[2][0] + (k > 3 ? 1 : 0), crank[2][1] + (k % 2) * 1.1, crank[2][2], 'stand', 1, 'crate']];
      case 'scavenge': return [[-6.6 + k * 1.15, 12.3, (k % 3 - 1) * .4, 'search', 4], [pack[0], pack[1], 3.14, 'stand', .8, 'crate']];
      case 'house': return k < 2 ? [[-4.45, 3.1 + k * 3.1, -1.57, 'search', 6], [-4.45, 3.4 + k * 3.3, -1.57, 'search', 6]] : [[.8 + (k - 2) * .7, 2.9 + (k % 2) * 1.6, 0, 'sweep', 6, 'broom'], [-3.4 + (k - 2) * .8, 1 - (k % 2) * 1.6, 0, 'sweep', 6, 'broom']];
      case 'sleep': return [[-2.1, -3.6, 3.14, 'gone', 99]];
      case 'dawn': { const q = SEAT[k % 7], a = Math.atan2(q[0] + 1.8, q[1] - 4.3); return [[q[0] + Math.sin(a) * .45, q[1] + Math.cos(a) * .45, 0, 'cheer', 3], [...q, 'sit', 60]]; } // 站在自己座位外侧欢呼，再坐下
      case 'rest': return [[...SEAT[k % 7], 'sit', 60]];
      default: { if (s.power > .55) return [[...SEAT[k % 7], 'sit', 60]]; const p = STAND[k % 7]; return [[p[0], p[1], Math.atan2(p[0] + 1.8, p[1] - 4.2), 'wary', 60]]; }
    }
  }
  function move(m, dt) {
    m.t += dt; const job = treat > 0 ? 'eat' : s.act + (s.act == 'idle' && s.power <= .55 ? '!' : '') ; if (m.join) { m.join -= dt; if (m.join <= 0) m.join = 0; }
    if (m.job != job) { m.job = job; m.step = 0; m.go = null; m.wait = 0; }
    if (!m.go) { const p = plan(m); m.go = p[m.step % p.length]; m.way = keepRight(m, path(m.x, m.z, m.go[0], m.go[1])); m.way.push([m.go[0], m.go[1]]); m.wait = m.go[4]; m.hid = false; }
    if (m.way.length != m.left) { m.left = m.way.length; m.stuck = 0; } else m.stuck += dt; if (m.stuck > 1.6) { m.stuck = 0; m.free = 1.2; } m.free = Math.max(0, (m.free || 0) - dt); // 一格走了 1.6 秒还没到就是互相让住了，先不让
    m.hold = Math.max(0, (m.hold || 0) - dt); if (m.way.length && !m.free && !m.hold && behind(m)) m.hold = .5; // 一等就等半秒，不一格走一格停
    if (m.way.length && !m.free && m.hold) { const c = m.go[5] == 'crate'; m.pose = c ? 'carry' : 'stand'; m.tool = c ? 'crate' : null; }
    else if (m.way.length) { const [x, z] = m.way[0], dx = x - m.x, dz = z - m.z, d = Math.hypot(dx, dz), v = dt * (m.go[5] == 'crate' ? 1.35 : 1.75) * (d < .06 ? 1 : Math.max(.12, Math.cos(Math.atan2(dx, dz) - m.ry))); /* 没转过身来先慢走 */ m.ph = (m.ph || 0) + Math.min(d, v) * 3.05 / (m.scale / 1.2); if (d < v || d < .02) { m.x = x; m.z = z; m.way.shift(); } else { m.x += dx / d * v; m.z += dz / d * v; turn(m, Math.atan2(dx, dz), dt * 9); } m.pose = m.go[5] == 'crate' ? 'carry' : 'walk'; m.tool = m.go[5]; }
    else { turn(m, m.go[2], dt * 7); m.pose = m.go[3]; m.tool = m.pose == 'hammer' ? 'hammer' : m.pose == 'wary' ? 'gun' : m.pose == 'sweep' ? 'broom' : null; m.wait -= dt; if (m.pose == 'eat') m.tool = 'bowl'; if (m.pose == 'gone') m.hid = true; else if (m.wait <= 0) { m.step++; m.go = null; } }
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
  const ROT = [0x6f7560, 0x7d7a66, 0x646a5c, 0x86806a], RAG = [0x4f4a40, 0x5a4238, 0x3f4a52, 0x5d5a48, 0x6e6a5c, 0x463c3a], shades = [];
  for (let i = 0; i < 46; i++) { const a = i % 3 ? i * 2.39996 + R() * .5 : (i / 46 - .5) * 2.4 + .3, wear = [], miss = []; if (R() > .25) wear.push('strands'); if (R() > .6) wear.push('gore'); if (R() > .8) miss.push(R() > .5 ? 'laL' : 'laR');
    shades.push({ a, r: 34, k: R(), x: 0, z: 0, t: R() * 20, ry: 0, scale: 1.12 + R() * .16, pose: 'lurk', wear, miss, col: { top: rgb(pick(...RAG)), leg: rgb(pick(0x34363a, 0x453c30, 0x3a3f36)), hair: rgb(pick(0x2a221c, 0x4a3a2a, 0x6a6458)), skin: rgb(pick(...ROT)) }, push: 0 }); }
  const WRECK = [[-6.2, 14.3, 1.9], [9.6, 16.4, 1.9], [15, 13.6, 1.9], [-15, 11.4, 1.9], [-20, -18, 4.4], [3, -23, 4.6], [21, -14, 4.2], [-25, 3, 4.2], [25, 5, 4.2]];
  let place = true; // 刚打开时直接站到该在的地方
  function haunt(dt, bx, bz) {
    const fear = s.act == 'sleep' || s.act == 'rest' ? 0 : 1 - s.power, n = 5 + Math.round(fear * 41), calm = s.light == 'dawn';
    shades.forEach((z, i) => {
      const on = i < n && !calm, near = 9.9 + (i % 5 < 2 ? 0 : z.k * 6 + (i % 3) * .8), want = on ? 24 - fear * (24 - near) + (i % 4) * (1 - fear) * 1.6 : 40;
      z.push = Math.max(0, z.push - dt * .12); if (bx !== null && Math.hypot(z.x - bx, z.z - bz) < 2.8) z.push = 1;
      const d = want + z.push * 5 - z.r; if (place) z.r += d; z.go = Math.abs(d) > (z.go ? .08 : .6); z.t += dt * (1 + z.k * .3);
      // 先转身，朝着走的方向迈步；脚步按实际走过的路算，不打滑
      const edge = Math.max(Math.abs(z.x), Math.abs(z.z)), side = Math.abs(z.x) > Math.abs(z.z) ? (z.x > 0 ? -1.571 : 1.571) : z.z > 0 ? Math.PI : 0, home = Math.atan2(-z.x, -z.z);
      const face = z.go && d > 0 ? home + Math.PI : !z.go && edge < 10.6 ? side : home; turn(z, face, dt * 2.2);
      const v = z.go ? Math.min(Math.abs(d), dt * (.62 + z.k * .3) * Math.max(0, Math.cos(face - z.ry))) : 0; z.r += Math.sign(d) * v;
      for (const o of shades) if (o != z && o.r < 24 && z.r < 24) { const dx = o.x - z.x, dz = o.z - z.z; if (dx * dx + dz * dz < .8 && (dx || dz)) z.a += (Math.cos(z.a) * dx - Math.sin(z.a) * dz > 0 ? -1 : 1) * dt * (place ? .4 : .025); } // 挤在一起就慢慢挪开
      const ox = z.x, oz = z.z; z.x = Math.sin(z.a) * z.r; z.z = Math.cos(z.a) * z.r;
      const lim = z.x < 0 && Math.abs(z.x) > Math.abs(z.z) && z.z > -6.8 && z.z < .8 ? 10.7 : 9.96, m = Math.max(Math.abs(z.x), Math.abs(z.z)); if (m < lim) { z.x *= lim / m; z.z *= lim / m; } // 走到墙根为止，校车那边多让一点
      for (const [x, y, q] of WRECK) { const dx = z.x - x, dz = z.z - y, c = Math.hypot(dx, dz) || 1; if (c < q) { z.x = x + dx / c * q; z.z = y + dz / c * q; z.a = Math.atan2(z.x, z.z) + (dx * z.z - dz * z.x > 0 ? 1 : -1) * dt * .02; z.r = Math.hypot(z.x, z.z); } } // 绕开外面的废车和房子
      const gone = Math.hypot(z.x - ox, z.z - oz), moving = z.go && gone > dt * .15; z.ph = (z.ph || z.k * 9) + Math.min(gone, dt * 1.5) * 5.3 / (z.scale / 1.2);
      z.still = moving ? 0 : (z.still || 0) + dt; z.pose = z.still < .3 ? 'shamble' : edge < 10.8 && z.push < .1 && Math.cos(side - z.ry) > .8 ? 'claw' : 'lurk';
    }); place = false;
    const vis = shades.filter(z => z.r < 38); dead.show(vis); return vis.filter(z => z.r < 19).length;
  }

  /* ---------- 镜头 ---------- */
  const view = { yaw: .38, pitch: .47, zoom: 1, vy: 0 }; let auto = 0, still = matchMedia('(prefers-reduced-motion: reduce)').matches, shake = 0;
  function aim(dt) {
    auto += dt; const a = cam.aspect, wide = Math.min(1, a / 1.1), half = Math.tan(cam.fov * Math.PI / 360), fit = Math.max(10.4 / (half * a), 9.4 / half); // 竖屏按宽放，横条按高放
    const dist = fit * (st.shift[0] ? 1.02 : a < 1 ? .98 : a > 1.9 ? .72 : .86) / view.zoom, y = view.yaw + (still ? 0 : Math.sin(auto * .09) * .1), p = view.pitch;
    const ty = a < 1 ? 1.6 : 2.6; cam.position.set(Math.sin(y) * Math.cos(p) * dist, ty + Math.sin(p) * dist, Math.cos(y) * Math.cos(p) * dist); cam.lookAt(-.3, ty + (opt && opt.lift || 0), 0); const cx = Math.sin(y), cz = Math.cos(y); outer.forEach(q => { const d = q[1] * cx + q[2] * cz; q[0].visible = d < (q[0].visible ? .4 : .3); }); cam.near = Math.max(1, dist - 45); cam.far = dist + 75; cam.updateProjectionMatrix();
  }

  /* ---------- 每一格 ---------- */
  let time = 0, near = 0, fear = 0; const from = new T.Vector3(), to = new T.Vector3();
  function step(dt) {
    dt = Math.min(dt, .1); time += dt; fear += ((s.act == 'sleep' || s.act == 'rest' ? 0 : 1 - s.power) - fear) * dt * .8; U.fogR.value.set(14 - fear * 2.5, 36 - fear * 9); mood(Math.min(1, dt * .9)); setDay(s.day); wall(dt); popC = pile(crateM, slot, Math.min(slot.length, s.crates), popC); popB = pile(bedM, bedAt, Math.min(8, s.beds), popB);
    popP = pile(postM, postAt.map(q => [q[0], 0, q[1]]), Math.min(8, s.posts), popP); postG.geometry.setDrawRange(0, Math.floor(popP + .01));
    flash = Math.max(0, flash - dt * 1.1); treat = Math.max(0, treat - dt); [...men, ...shades].forEach(m => { m.greet = Math.max(0, (m.greet || 0) - dt); m.face = m.greet > 0 ? Math.atan2(cam.position.x - m.x, cam.position.z - m.z) : 0; });
    lamp += ((s.light == 'day' ? .42 : s.light == 'dusk' ? .8 : 1) - lamp) * Math.min(1, dt); // 白天灯显得弱
    for (let i = 0; i < 8; i++) { let v = i == 6 ? 0 : s.power > TH[i] ? 1 : 0; if (s.act == 'sleep' && i > 0) v = i == 7 ? .6 : i == 5 ? .5 : 0; const e = s.power - TH[i]; if (v && e < .05 && s.act == 'idle' && i) v = Math.sin(time * 31 + i) + Math.sin(time * 17) > -.4 ? .8 : .1; // 快灭的那盏先闪
      lampV[i] += (v - lampV[i]) * Math.min(1, dt * 9); U.lampI.value[i] = lampV[i] * lamp * [1.15, .95, 1, 1, .8, .85, 0, .5][i] * (i == 0 ? (treat > 0 ? 1.2 : 1) * .92 + .08 * Math.sin(time * 9) * Math.sin(time * 5.3) : 1); }
    U.glowI.value = [0, lampV[0], lampV[1], lampV[2], lampV[3], lampV[4], lampV[5], .35 + lampV[7] * .65, 0, 0, .9, s.light == 'dawn' ? .3 : .85];
    if (flash > 0) { U.lampP.value[6].set(...flashAt, 13); U.lampI.value[6] = flash > .7 ? 1.5 : flash * 1.6; }
    else { const q = men.find(m => m.i && m.pose == 'hammer'); if (q) U.lampP.value[6].set(q.x + .4, 2.6, q.z + 1, 5.5); work += ((q ? .95 : 0) - work) * Math.min(1, dt * 4); U.lampI.value[6] = work; } // 干活的人带着一盏工作灯
    const a = time * .22, on = (s.act == 'sleep' ? .5 : 1) * lampV[5] * Math.max(0, Math.min(1, (lamp - .42) * 3)) /* 白天不开探照灯 */; from.copy(beamHead.position); to.set(Math.sin(a) * 15.5, .6, Math.cos(a) * 15.5); beamHead.lookAt(to); from.addScaledVector(tmp.copy(to).sub(from).normalize(), .5); st.spot(from, to, on);
    const len = from.distanceTo(to); cone.position.copy(from); cone.lookAt(to); cone.scale.set(len * .165, len * .165, len); cone.material.uniforms.k.value = on;
    const n = Math.max(1, Math.min(8, s.people)); while (men.length < n) { const i = men.length, q = i && plan({ i, step: 0 })[0], m = spawn(i, i ? STAND[(i - 1) % 7][0] : 0, i ? STAND[(i - 1) % 7][1] : 0); if (joining) { m.x = 11; m.z = 14; joining = 0; } men.push(m); } men.length = n;
    men.forEach((m, i) => { if (i) return move(m, dt); m.t += dt; m.y = 6.32; m.tool = 'gun'; m.x = TX - .2; m.z = TZ + .5; m.ry = Math.atan2(to.x - TX, to.z - TZ); m.pose = s.power > .3 ? 'guard' : 'wary'; });
    apart(dt); folk.show(men.filter(m => !m.hid)); near = haunt(dt, on > .3 ? to.x : null, to.z);
    const out = men.some(m => m.i && Math.hypot(m.x, m.z - 9) < 3.4); gateK += ((out ? 1 : 0) - gateK) * Math.min(1, dt * 3); gate[0].rotation.y = gateK * 1.5; gate[1].rotation.y = -gateK * 1.5;
    U.time.value = still ? 0 : time; flames.forEach((m, i) => { const f = still ? .7 : .55 + .45 * Math.sin(time * (7 + i * 1.7) + i * 2) * Math.sin(time * 3.1 + i); m.scale.set(1, .45 + f * .9, 1); m.position.x = -1.8 + (i % 3 - 1) * .16 + Math.sin(time * 5 + i) * .02; }); smoke.material.uniforms.on.value = lampV[5]; ash.material.uniforms.t.value = still ? 0 : time; aim(dt);
  }
  let joining = 0, work = 0, lamp = 1, treat = 0;
  const api = { state: s, view, men, stage: st, step, get near() { return near; }, get lamps() { return lampV.filter((v, i) => i != 6 && i != 0 && v > .4).length; },
    set(o) { Object.assign(s, o); }, event(k) { if (k == 'finish') { flash = 1; flashAt = s.act == 'scavenge' ? [3, 2.5, -4.5] : s.act == 'power' ? [-5, 2.5, 1.5] : s.act == 'house' ? [-5, 2.5, 5] : [seg[Math.floor(s.wall) % seg.length][0] * .85, 2.5, seg[Math.floor(s.wall) % seg.length][1] * .85]; } if (k == 'join') joining = 1; },
    /* 加餐：大家放下手里的活，围到火边吃一顿，再各自回去；只是动画，不碰进度 */
    feed() { treat = 18; },
    /* 点画面（0 到 1）：点到的人抬头看过来、挥一下手；点到丧尸，它踉跄着退两步 */
    tap(x, y) {
      let best = null, bd = .11; const v = new T.Vector3(), a = cam.aspect;
      const near = (m, h, z) => { v.set(m.x, (m.y || 0) + h, m.z).project(cam); const d = Math.hypot((v.x + 1) / 2 - x, ((1 - v.y) / 2 - y) / a); if (d < bd) { bd = d; best = [m, z]; } };
      men.forEach(m => m.hid || near(m, 1.3, 0)); shades.forEach(m => m.r < 20 && near(m, 1.3, 1)); if (!best) return false;
      if (best[1]) best[0].push = .7; else best[0].greet = 2.6; api.touch(); return true;
    },
    /* 一步到位：换幕、截图用 */
    settle(sec = 14) { place = true; for (let i = 0; i < sec * 10; i++) step(.1); mood(1); }, resize() { st.size(canvas.clientWidth, canvas.clientHeight); }, draw: () => st.draw() };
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
