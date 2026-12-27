/* 整个家：卧室、进门走道、浴室。x 往床，y 往上，z 往进门这头；1 像素 = 5 厘米，原点在桌子近端靠椅子的角。 */
const Room = (() => {
  const { Mesh, tone, mul, hash, art, occluder, lightAt } = Vox;
  /* 一天四种光。灯：台灯、大屏、房间灯 */
  const L1 = c => ({ p: [8.5, 21, -17], r: 50, c }), L2 = c => ({ p: [0, 25, -20], r: 40, c }), L3 = c => ({ p: [29.6, 42, 7], r: 104, c }), L4 = c => ({ p: [89, 40, -15], r: 44, c });
  const LIGHT = {
    day: { amb: [.86, .87, .9], lamps: [L1([.42, .28, .12]), L2([.08, .13, .2]), L3([.36, .35, .32]), L4([.2, .22, .24])] },
    dusk: { amb: [.58, .56, .64], lamps: [L1([.9, .56, .24]), L2([.12, .2, .32]), L3([.56, .42, .29]), L4([.32, .32, .32])] },
    night: { amb: [.4, .44, .58], lamps: [L1([1.25, .78, .32]), L2([.16, .26, .42]), L3([.62, .51, .36]), L4([.4, .42, .42])] },
    sleep: { amb: [.24, .30, .54], lamps: [L1([.16, .1, .04]), L2([.05, .08, .16]), L3([.05, .07, .13]), L4([.04, .05, .08])] } };
  /* 16 像素一块的砖墙板：边上一圈略深，一眼看出是一格格方块 */
  const block = (c, n = 16, e = .9) => { const q = tone(c, .035); return (f, u, v, w, h, s) => { const k = q(f, u, v, w, h, s), a = u % n, b = v % n; return a == 0 || b == n - 1 ? mul(k, e) : a == n - 1 || b == 0 ? mul(k, 1.03) : k; }; };
  /* 木地板：每条 4 像素宽，错缝 */
  const plank = c => (f, u, v, w, h, s) => { const r = v >> 2, j = (u + (r % 2 ? 8 : 0)) % 16, k = [.92, 1, .96, 1.05][(r * 7 + ((u + (r % 2 ? 8 : 0)) >> 4) * 3) & 3]; return mul(c, v % 4 == 3 || j == 0 ? .74 : k * (hash(u >> 1, v, s) < .22 ? .93 : 1)); };
  /* 地毯：灰褐色粗织，一行行交错的线圈 */
  const carpet = c => (f, u, v, w, h, s) => mul(c, [1.03, .95, 1, .91][(u + (v >> 1) * 2 + v) & 3] * (hash(u >> 2, v >> 2, 9) < .3 ? .95 : 1));
  /* 瓷砖：n 像素一块，缝浅一点 */
  const tile = (c, n) => { const q = tone(c, .02); return (f, u, v, w, h, s) => u % n == n - 1 || v % n == n - 1 ? mul(c, .88) : q(f, u, v, w, h, s); };
  const wool = (c, a = .09) => (f, u, v, w, h, s) => mul(c, [1 - a, 1, 1 + a * .6, 1][(u + v * 3 + (hash(u, v, s) * 2 | 0)) & 3]);

  /* 门板：四格 */
  const door = (f, u, v, w, h) => { if (f == 't' || f == 'd') return 0xe6e2d6; const a = u / w, b = v / h, in1 = (x0, x1, y0, y1) => a > x0 && a < x1 && b > y0 && b < y1, cell = in1(.14, .44, .08, .5) || in1(.56, .86, .08, .5) || in1(.14, .44, .58, .92) || in1(.56, .86, .58, .92); return cell ? 0xe3dfd2 : 0xf3f0e7; };

  function build(atlas, screenAtlas) {
    const M = new Mesh(atlas), SC = new Mesh(screenAtlas), CH = new Mesh(atlas), CB = new Mesh(atlas), on = m => (x, y, z, w, h, d, c, o) => m.box([x, y, z], [w, h, d], c, o), b = on(M), c = on(CH), e = on(CB), dark = () => 0x14161d;
    /* 每面墙一组，挂在墙上的东西跟着墙走。up(x, z)：镜头在 (x, z) 方向时这面墙要不要立起来；挡视线的就落成一条矮边 */
    const walls = [], wall = up => { const m = new Mesh(atlas); walls.push({ m, up }); return on(m); };
    const wN = wall((x, z) => z > .05), wW = wall(x => x > .05), wS = wall((x, z) => z < -.05 && x > -.25), wH = wall((x, z) => x > .05 && z < .1), wD = wall((x, z) => z < -.05), wE = wall((x, z) => x < -.05 && z < .25), wP = wall(() => false), vN = wall((x, z) => z > .05), vE = wall(x => x < -.05), vS = wall((x, z) => z < -.05 && x < .25);
    const cl = wall((x, z, p) => p < .5); walls[walls.length - 1].hang = 1;
    /* 挂在墙上的零碎：墙落到底就收起来 */
    const fold = i => { const f = wall(walls[i].up); walls[walls.length - 1].fold = 1; return f; }, fN = fold(0), fW = fold(1), fE = fold(8), fS = fold(9);
    const BLK = 0x2a2d37, DRK = 0x1d2028, WHT = 0xf0ede4, WALL = 0xe3e4ea, PIL = 0xebebef, TRIM = 0xf6f4ee, CHR = 0xb9c0ca;
    const X0 = -11.4, X1 = 75, Z0 = -32, Z1 = 43.4, HX = 51.8, HZ = 84.8, TOP = 54, PX0 = 9.4, PX1 = 54.4, PZ = -24.4, BX = 101, BZ0 = -36, BZ1 = 4.4;
    /* 地：主房间加进门走道，L 形 */
    b(X0, -2, Z0, X1 - X0, 2, Z1 - Z0, carpet(0xa09b95)); b(HX, -2, Z1 - .05, X1 - HX, 2, HZ - Z1 + .05, carpet(0xa09b95)); b(X1 + 2, -2, BZ0, BX - X1 - 2, 2, BZ1 - BZ0, tile(0x858b95, 8));
    /* 大屏和床头那面墙；床头这段凸出来，右边是凹角 */
    wN(X0, 0, Z0 - 2, PX0 - X0, TOP, 2, block(WALL), { skip: 'd' }); wN(PX0, 0, Z0 - 2, PX1 - PX0, TOP, PZ - Z0 + 2, block(PIL), { skip: 'd' }); wN(PX1, 0, Z0 - 2, X1 - PX1, TOP, 2, block(WALL), { skip: 'd' });
    b(X0, 0, Z0, PX0 - X0, 2.4, .8, TRIM); b(PX0 - .8, 0, Z0, .8, 2.4, PZ - Z0, TRIM); b(PX0, 0, PZ, PX1 - PX0, 2.4, .6, TRIM); b(PX1, 0, Z0, .8, 2.4, PZ - Z0, TRIM); b(PX1, 0, Z0, X1 - PX1, 2.4, .8, TRIM);
    wN(X0, TOP - 2, Z0, PX0 - X0, 2, 1.6, TRIM); wN(PX0 - 1.6, TOP - 2, Z0, 1.6, 2, PZ - Z0 + 1.6, TRIM); wN(PX0, TOP - 2, PZ, PX1 - PX0, 2, 1.6, TRIM); wN(PX1, TOP - 2, Z0, 1.6, 2, PZ - Z0 + 1.6, TRIM); wN(PX1, TOP - 2, Z0, X1 - PX1, 2, 1.6, TRIM);
    /* 窗帘那面墙，中间开窗 */
    const W0 = -20, W1 = 1.2, WY = 17.6, WT = 47.6, wl = (z, y, d, h) => wW(X0 - 3, y, z, 3, h, d, block(WALL), { skip: 'd' });
    wl(Z0 - 2, 0, W0 - Z0 + 2, TOP); wl(W1, 0, Z1 - W1, TOP); wl(W0, 0, W1 - W0, WY); wl(W0, WT, W1 - W0, TOP - WT);
    /* 上下推拉窗：两扇，每扇两列两行格子。上扇在外、不动；下扇在里、往上推，底下就空出来 */
    const MZ = (W0 + W1) / 2 - .4, SW = W1 - W0 - 2, pane = (f, x, y, h) => { const o = { v: .02, noao: 1 }; f(x, y, W0 + 1, .8, 1.3, SW, TRIM, o); f(x, y + h - 1.1, W0 + 1, .8, 1.1, SW, TRIM, o); f(x, y, W0 + 1, .8, h, 1.1, TRIM, o); f(x, y, W1 - 2.1, .8, h, 1.1, TRIM, o); f(x, y, MZ, .8, h, .7, TRIM, o); f(x, y + h / 2, W0 + 1, .8, .7, SW, TRIM, o); };
    const fr = (y, z, h, d) => wW(X0 - 3, y, z, 3, h, d, TRIM, { v: .02 }); fr(WY, W0, .8, W1 - W0); fr(WT - .8, W0, .8, W1 - W0); fr(WY, W0, WT - WY, 1); fr(WY, W1 - 1, WT - WY, 1);
    const SH = new Mesh(atlas), sh = on(SH); pane(wW, X0 - 2.6, WY + 14.6, 14.7); pane(sh, X0 - 1.6, WY + .8, 15.2); sh(X0 - .8, WY + 1.1, MZ - 1.1, .6, .8, 2.9, 0xc9a24a, { noao: 1 });
    wW(X0 - 2, WY - .8, W0 - .6, 2.8, .8, W1 - W0 + 1.2, TRIM); b(X0, 0, Z0, .8, 2.4, Z1 - Z0, TRIM); wW(X0, TOP - 2, Z0, 1.6, 2, Z1 - Z0, TRIM);
    /* 两幅深蓝落地窗帘，收拢在窗两边，中间窗全露出来 */
    const CT = [[-26.6, 9], [-.6, 11]].map(([a, n]) => { const m = new Mesh(atlas), f = on(m); for (let i = 0; i < n; i++) f(X0 + (i % 2 ? .1 : .5), .8, a + i, 1.4, 49.4, 1, wool(i % 2 ? 0x223f8c : 0x2c53a8, .06), { skip: 'l' }); return m; });
    fW(X0 + .6, 50.6, -26.8, 1, 1, 39.2, 0xf1ead2); for (const z of [-27.6, 12]) fW(X0 + .3, 50.3, z, 1.6, 1.6, 1.4, 0xf1ead2);
    /* 背后墙、走道、右墙 */
    wS(X0 - 3, 0, Z1, HX - X0 + 3, TOP, 2, block(WALL), { skip: 'd' }); b(X0, 0, Z1 - .8, HX - X0, 2.4, .8, TRIM); wS(X0, TOP - 2, Z1 - 1.6, HX - X0, 2, 1.6, TRIM);
    wH(HX - 2, 0, Z1 + 2, 2, TOP, HZ - Z1, block(WALL), { skip: 'd' }); b(HX, 0, Z1, .8, 2.4, HZ - Z1, TRIM);
    wD(HX, 0, HZ, .6, TOP, 2, block(WALL), { skip: 'd' }); wD(69.4, 0, HZ, X1 - 69.4 + 2, TOP, 2, block(WALL), { skip: 'd' }); wD(HX + .6, 40.4, HZ, 69.4 - HX - .6, TOP - 40.4, 2, block(WALL), { skip: 'd' }); for (const x of [HX + .4, 68.2]) wD(x, 0, HZ - .8, 1.4, 41.4, 1, TRIM); wD(HX + .4, 40.4, HZ - .8, 17.8, 1.4, 1, TRIM);
    wE(X1, 0, BZ1, 2, TOP, HZ - BZ1, block(WALL), { skip: 'd' }); b(X1 - .8, 0, 0, .8, 2.4, HZ, TRIM); b(X1 - .8, 0, Z0, .8, 2.4, 14, TRIM); wE(X1 - 1.6, TOP - 2, BZ1, 1.6, 2, HZ - BZ1, TRIM);
    /* 房间和浴室中间这道墙一直是矮的，两边都看得见；门板不跟着墙矮下去，一直是整扇、开着 */
    wP(X1, 0, Z0 - 4, 2, TOP, 19.2, block(WALL), { skip: 'd' }); wP(X1, 0, 0, 2, TOP, BZ1, block(WALL), { skip: 'd' }); b(X1, -2, -16.8, 2, 2.2, 16.8, 0xd9d6cc);
    b(59.5, .3, -17.6, 15.5, 40, .9, door, { rot: [75, -16.8, -0.2], k: 1 }); for (const z of [-18.5, -16.7]) b(60.6, 19, z, 1.2, 1.2, 1, 0xc9a24a, { rot: [75, -16.8, -0.2], k: 1 });
    b(HX + .6, .3, HZ - 17, .9, 40, 16.8, door); b(HX + 1.5, 19, HZ - 16.4, 1, 1.2, 1.2, 0xc9a24a); b(HX + .4, -2, HZ, 17.6, 2.2, 1.6, 0xcfae56);
    /* 浴室：左边淋浴，正对面洗手台、镜子、马桶，右边毛巾暖气 */
    const TILE = tile(0xa9aaa8, 6), SHW = tile(0x5d6068, 8), half = (f, u, v, w, h, s) => h - v > 24 ? block(0xe9ebef)(f, u, v, w, h, s) : TILE(f, u, v, w, h, s), SZ = -19.8;
    vN(X1 + 2, 0, BZ0 - 2, BX - X1, TOP, 2, SHW, { skip: 'd' }); vE(BX, 0, BZ0 - 2, 2, TOP, SZ - BZ0 + 2, SHW, { skip: 'd' }); vE(BX, 0, SZ, 2, TOP, BZ1 - SZ + 2, half, { skip: 'd' }); vS(X1 + 2, 0, BZ1, BX - X1 - 2, TOP, 2, half, { skip: 'd' });
    b(X1 + 2, 0, BZ0, BX - X1 - 2, 1.4, SZ - BZ0, tone(0xdfe3e6, .02)); b(X1 + 2, 1.4, SZ - .7, BX - X1 - 2, .4, .7, 0xf2f4f5); b(88, 1.4, -28.6, 1.6, .15, 1.6, 0x8d929a);
    b(91.4, 1.4, SZ - .8, .7, 38, .7, 0xd3d8de); b(91.4, 39.2, SZ - .8, BX - 91.4, .6, .7, 0xd3d8de); b(91.4, 1.4, SZ - .8, BX - 91.4, .5, .7, 0xd3d8de);
    fE(100.2, 20, -24, .6, 20, .6, 0xd3d8de); fE(98, 39.4, -24.7, 2.8, .8, 2, 0xd3d8de); fE(98.6, 27, -33, 2.4, 3, 4.4, 0xeef0f2);
    b(95.4, 1.4, -16.4, 5.6, 14, 7.8, tone(0x26304a, .05)); b(95.1, 12.4, -15.2, .3, .6, 5.4, 0xd3d8de, { noao: 1 }); b(94.8, 15.4, -16.8, 6.2, 2.8, 8.6, 0xf6f7f8, { per: { t: (f, u, v, w, h) => u > 0 && u < w - 2 && v > 0 && v < h - 1 ? 0xcfd6dc : 0xf6f7f8 } }); b(99.4, 18.2, -13, .8, 2, .9, 0xc3c9d0); b(97.6, 19.6, -12.9, 2, .6, .7, 0xc3c9d0);
    fE(100.2, 25.6, -13.8, .8, 12.4, 12, 0x17181d, { per: { l: (f, u, v, w, h) => !u || !v || u == w - 1 || v == h - 1 ? 0x17181d : (u + v) % 9 < 2 ? 0xd9e8ef : 0xbdd2dd } }); fE(99.6, 24.2, -14, 1.4, .5, 5.4, 0x17181d);
    b(90.6, 0, -5, 6.4, 5.4, 3.6, 0xeceef0); b(88.6, 5.4, -6.4, 8.8, 2, 6.4, 0xf7f8f9, { v: .02 }); b(87.8, 5.4, -5.4, 1, 2, 4.4, 0xf7f8f9, { v: .02 }); b(88.8, 7.4, -6.2, 8.4, .6, 6, (f, u, v, w, h) => f == 't' && u > 0 && u < w - 2 && v > 0 && v < h - 1 ? 0xf4f6f8 : 0xc2c8d0); b(88, 7.4, -5.2, .9, .6, 4, 0xc2c8d0); b(97.2, 5.4, -7, 3.8, 10, 7.6, 0xf4f5f7); b(97, 15.4, -7.2, 4, .8, 8, 0xffffff); b(98.6, 16.2, -5, 2, 5, 3.4, 0xf1f2f4); b(97.8, 21, -6.6, 3.2, 1.8, 6.6, 0xf7f8f9);
    b(94.6, 0, 1.4, 2.2, 7, 2.2, 0xf4f5f7);
    for (let i = 0; i < 7; i++) fS(80.4, 6 + i * 3, 3.2, 10, 1, .8, 0x3d434f); for (const x of [80.4, 89.6]) fS(x, 5, 3, .9, 21, .9, 0x3d434f); fS(81.8, 10, 2.4, 7, 13, .9, wool(0xeceff1, .04));
    /* 右墙暖气片，上面搭一块深色布 */
    for (let i = 0; i < 10; i++) b(72.8, 1.6, 13.8 + i * 1.6, 1.8, 11, 1.1, 0xf1efe8); b(73.2, 2.4, 13.8, 1, 1, 15.6, 0xe2dfd6); b(72.4, 12.6, 14.6, 2.6, 1.2, 13.6, wool(0x39404f, .04)); b(72, 9.6, 14.6, .5, 4.2, 13.6, wool(0x39404f, .04));
    /* 抽象画 */
    fN(-5.6, 25.4, Z0, 10, 10, 1, 0x20222a, { per: { f: art(['kkkkkkkkkk', 'kaabbbbcck', 'kabbddbbck', 'kbbdeedbbk', 'kbddeffdbk', 'kbdeffedbk', 'kabddddbak', 'kaabbbbaak', 'kcaaabaack', 'kkkkkkkkkk'], { k: 0x1a1c24, a: 0x17305c, b: 0x20497f, c: 0x122447, d: 0x3a74ad, e: 0x79b0cf, f: 0xd8c98f }, 0x17305c) } });
    /* 边柜、保温杯、圆柱音箱、路由器 */
    b(-11.4, 0, -31.2, 8.6, 11.4, 4, BLK, { per: { f: art(['aaaaaaaaa', 'abbbabbba', 'abbbabbba', 'abbcacbba', 'abbbabbba', 'aaaaaaaaa', 'abbbabbba', 'abbcacbba', 'abbbabbba', 'abbbabbba', 'aaaaaaaaa', 'aaaaaaaaa'], { a: 0x22252e, b: 0x323642, c: 0x8b8f9c }, BLK) } });
    b(-9.6, 11.4, -29.6, 1.6, 3, 1.6, 0x274063); b(-9.6, 14.4, -29.6, 1.6, 1, 1.6, DRK); b(-7.2, 11.4, -29.4, 2.8, 1.6, 1.6, 0x33363f, { per: { r: tone(0xb0562f) } }); b(-3.9, 11.4, -29.4, 1, .6, 1.6, 0x23252e); b(-3.7, 12, -29, .6, 2.6, .6, 0x23252e);
    /* 立式大屏，斜 12 度朝着椅子 */
    { const o = { rot: [0, -24.7, -.203] }; b(.5, 0, -26.4, 1, 22, 1, DRK, o); b(-3.5, 0, -27.4, 9, 1, 4, DRK, o); b(-9.4, 19.6, -25.2, 18.8, 10.6, .8, 0x14161d, { ...o, k: 1 }); SC.box([-9.4, 19.6, -24.35], [19, 11, .02], dark, { e: 1, skip: 'lrtdb', ...o }); }
    /* 桌子：白桌面，圆腿往里缩 */
    b(0, 14, -24, 12, 1, 24, tone(WHT, .025)); for (const x of [.9, 10.1]) for (const z of [-1.9, -23.1]) b(x, 0, z, 1, 14, 1, 0xe2dfd6);
    /* 桌下的小暖气片 */
    for (let i = 0; i < 4; i++) b(5.4 + i * 1.6, 1.2, -22.8, 1, 7.6, .8, 0xe9e6de); b(5.4, 8.2, -22.9, 5.8, .8, .5, 0xd9d6ce);
    /* 曲面显示器（侧对镜头，屏幕朝椅子） */
    b(9, 17, -15, 1, 9, 15, 0x23262f); SC.box([8.9, 17, -15], [.02, 9, 15], dark, { e: 1, skip: 'rtdfb' }); b(10, 18, -8.5, 1, 4, 3, DRK); b(10.4, 15, -7.5, 1, 6, 1, DRK); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) b(10.2 - i * .7, 15, -7.4 + s * (1 + i), 1, .5, 1.2, DRK);
    /* 笔记本，斜 33 度 */
    { const o = { rot: [4.4, -19.2, -.576] }; b(.9, 15, -21.7, 7, .5, 5, 0x474b59, { ...o, per: { t: art(['       ', 'kkkkkkk', 'kkkkkkk', '  ppp  ', '  ppp  '], { k: 0x1b1d26, p: 0x5a5f70 }, 0x474b59) } }); b(.9, 15.5, -22.1, 7, 5, .5, 0x333745, { noao: 1, ...o }); SC.box([.9, 15.5, -21.55], [7, 5, .02], dark, { e: 1, skip: 'lrtdb', ...o }); }
    /* 水瓶（无商标） */
    b(4.5, 15, -14.4, 1.8, 2, 1.8, 0xb8dce6); b(4.4, 17, -14.5, 2, 1.5, 2, 0x7fb93c); b(4.5, 18.5, -14.4, 1.8, 1, 1.8, 0xc9e8ef); b(4.9, 19.5, -14, 1, 1, 1, 0x4fa84a);
    /* 平板、键盘、鼠标、音箱 */
    b(3.6, 15, -11, 1, 1, 6, 0x2f323d); b(.1, 15, -11, 3.6, .5, 6, 0x23262f, { per: { t: art(['kkkk', 'kwwk', 'kbwk', 'kwwk', 'kwbk', 'kkkk'], { k: 0x20232d, w: 0x9fb0c0, b: 0x5d9ad0 }, 0xe6eef6) } });
    b(4.9, 15, -11.7, 2.7, .4, 8.8, 0x23252e); for (let i = 0; i < 3; i++) for (let j = 0; j < 9; j++) b(5 + i * .86, 15.4, -11.55 + j * .95, .7, .3, .78, j == 8 && i == 0 ? 0xc8543f : (i + j) % 5 == 2 ? 0x7b8092 : 0x5a5f6f, { noao: 1, v: .03 });
    b(1.6, 15, -4, 1.1, .7, 1.7, 0x2b2e39); b(2.1, 15.7, -4.4, .3, .15, .5, 0x8d92a0, { noao: 1 });
    for (const z of [-2.6, -14.8]) b(6.7, 15, z, 2, 2, 2, 0x2b2e39, { per: { l: art(['aa', 'bb'], { a: 0x8d92a0, b: 0x4a4e5b }, 0) } });
    /* 台灯：白座、铜杆、白灯罩 */
    b(9.4, 15, -20, 2.4, 1, 2.6, 0xf1efe8); b(10.2, 16, -19, 1, 7, 1, 0xb98d3e); b(8, 22, -19, 3.2, 1, 1, 0xb98d3e);
    b(7, 20, -19.6, 2.6, 2, 2.6, 0xf6f1e2); SC.box([7.4, 19.5, -19.2], [1.8, .5, 1.8], 0xffe7a0, { e: 1 });
    /* 便利贴、白色小音箱 */
    b(6.4, 15, -16.6, 1.4, .3, 1.4, 0x6fd0e6, { noao: 1 }); b(9.9, 15, -23.6, 2, 2.6, 2, 0xf1efe9); b(10.4, 17.6, -23.1, 1, .3, 1, 0xd9d6ce, { noao: 1 });
    /* 床：不贴墙，白床架、灰床单、灰枕头、米白长抱枕 */
    b(12.8, 0, -23.4, 39.2, 7.6, 42.8, block(0xf1efe8, 16, .95)); b(14, 7.6, -22.6, 36.8, 2.4, 40.8, wool(0x8b8d98, .04)); b(12.8, 0, PZ, 39.2, 20, 1, block(0xf3f1ea, 16, .95));
    for (const x of [15, 34.4]) { b(x, 10, -22.4, 15.4, 2, 7.8, wool(0xb4bcc2, .03)); b(x + 1, 12, -21.6, 13.4, .7, 6.2, wool(0xbec6cb, .03)); }
    /* 夹灯 */
    b(12, 18, -23.5, 1, 3, 1, 0xf4f2ec); b(11, 21, -23, 2, 1, 1, 0xf4f2ec); b(10, 21, -22.5, 1, 1, 2, 0xf4f2ec);
    /* 凹角里的白色挂衣架和蓝桶 */
    for (const x of [55.4, 67.4]) { b(x, 0, -27.4, .8, 32, .8, TRIM); b(x, 0, -29.4, .8, .8, 4.8, TRIM); } b(55.4, 32, -27.4, 12.8, .8, .8, TRIM); b(55.4, 5, -27.4, 12.8, .8, .8, TRIM);
    for (const [x, c] of [[57.6, 0x2b2e39], [60, 0x3a3e4b], [62.4, 0x2b2e39]]) { b(x, 16, -28.8, 1.5, 15, 3.6, wool(c, .05)); b(x + .3, 31, -27.4, .6, 1.2, .8, 0xb58a5a, { noao: 1 }); } b(55.4, 0, -32, 4.4, 7.4, 4, tone(0x2457a4, .05)); b(55.8, 7.2, -31.6, 3.6, .3, 3.2, 0x173b75);
    /* 黑色多层架 */
    for (const x of [-11.2, -6.2]) for (const z of [7.6, 12.8]) b(x, 0, z, .6, 26.6, .6, DRK); for (const y of [5.4, 9, 12.6, 16, 19.4, 22.8, 26]) b(-11.2, y, 7.6, 5.6, .5, 5.8, 0x30333d);
    for (const [y, h, c] of [[5.9, 2.2, 0xe6e2d8], [9.5, 2.2, 0x55606e], [13.1, 2.2, 0xe6e2d8], [16.5, 2.2, 0x55606e]]) b(-10.4, y, 8.4, 4.2, h, 4.2, tone(c, .03), { per: { r: art(['cccc', 'cddc'], { c, d: 0x2b2e39 }, c) } });
    /* 银色大衣架：挂衣服，上下有层板，底下是鞋 */
    for (const x of [-11.2, -6.4]) for (const z of [13.9, 31.5]) b(x, 0, z, .9, 41.2, .9, CHR); for (const y of [4.2, 8.2, 34.2, 40.6]) b(-11.2, y, 13.9, 5.7, .6, 18.5, (f, u, v) => f == 't' || f == 'd' ? ((u + v) & 1 ? CHR : 0x8d95a2) : CHR); b(-8.9, 32.8, 14.4, .6, .6, 17.4, CHR);
    /* 衣服按颜色排、一样长、间隔一样 */
    [0x2b2e39, 0x2b2e39, 0x353945, 0x353945, 0x4c5160, 0x6d7280, 0x8a909d, 0x3f9fb8].forEach((k, i) => { const z = 30 - i * 2.05; b(-11, 18.4, z - .1, 4.8, 13.6, 1.4, wool(k, .05)); b(-9, 32, z + .2, .8, 1, .5, 0xb58a5a, { noao: 1 }); });
    for (const [z, c] of [[15.4, 0x353945], [20.8, 0x8a909d], [26.2, 0x353945]]) for (let i = 0; i < 3; i++) b(-10.4, 34.8 + i * .9, z, 4.4, .8, 4.4, wool(i == 1 ? 0x6d7280 : c, .04)); for (const [z, c] of [[15.2, 0xd9d4c8], [20.6, 0x55606e], [26, 0xd9d4c8]]) b(-10.4, 8.8, z, 4.6, 3, 4.8, tone(c, .03), { per: { r: art(['ccccc', 'ccdcc', 'ccccc'], { c, d: 0x2b2e39 }, c) } });
    for (let i = 0; i < 4; i++) for (const q of [0, 1.6]) { b(-10.2, 4.8, 15.4 + i * 4 + q, 4, 1.4, 1.2, [0x1d2028, 0xe6e4dd, 0x2b2e39, 0x6b5a48][i]); b(-10.2, 6.2, 15.4 + i * 4 + q, 1.8, .9, 1.2, [0x1d2028, 0xd8d5cc, 0x2b2e39, 0x5a4a3a][i]); }
    /* 背后墙边的大衣架：黑色大衣、顶上帽子、脚下黑包 */
    for (const x of [-10.6, 2.4]) for (const z of [33.2, 42]) b(x, 0, z, .9, 40.6, .9, CHR); for (const z of [33.2, 42]) b(-10.6, 39.8, z, 13.9, .8, .9, CHR); for (const x of [-10.6, 2.4]) { b(x, 39.8, 33.2, .9, .8, 9.7, CHR); b(x, 5, 33.2, .9, .8, 9.7, CHR); }
    b(-9.6, 39.2, 37.4, 12.6, .7, .7, CHR); [[-9, 25, 0x2b2e39], [-6.8, 25, 0x353945], [-4.6, 25, 0x2b2e39], [-2.4, 25, 0x5b5146], [-.2, 25, 0x353945]].forEach(([x, h, k]) => b(x, 38.6 - h, 34.2, 1.9, h, 7.8, wool(k, .06))); 
    b(-5, 40.6, 35, 6.4, 3.4, 6, wool(0x1f222b, .06)); b(-6, 40.6, 34.4, 8.4, .9, 7.2, wool(0x262933, .06)); b(5.4, 0, 36, 5.4, 6, 6, wool(0x2b2e39, .05)); b(6, 6, 36.6, 4.2, 1.4, 4.8, wool(0x353945, .05)); b(7.6, 7.4, 38, 1, 1, 2, 0x4a4e5b);
    /* 吊灯：棕橙色圆筒布罩。从上面看时和天花板一起拿掉 */
    cl(29.3, 48.4, 6.7, .6, 5.6, .6, 0xe9e4da); for (const [w, d] of [[7, 4.4], [4.4, 7], [6, 6]]) cl(29.6 - w / 2, 43.8, 7 - d / 2, w, 4.8, d, wool(0xb8824a, .05), { skip: 'd' }); cl(27.2, 43.6, 4.6, 4.8, .3, 4.8, 0xffeec0, { e: 1 });
    /* 白拖鞋 */
    for (const x of [7.6, 9.8]) { b(x, 0, 1.4, 1.8, .7, 4.6, 0xf3f1ea); b(x, .7, 1.8, 1.8, .7, 1.7, 0xf9f7f0); }
    /* 黑色网椅，朝显示器 */
    c(-10, 8, -12, 9, 1, 9, 0x3a3d4a); c(-10.5, 7.4, -11, 8, .6, 7, 0x23252e); c(-11, 9, -9, 1, 2, 3, 0x2b2e39); c(-6.2, 5, -8.2, 1.4, 2.6, 1.4, DRK);
    c(-11, 10.5, -12, 1, 10, 9, (f, u, v, w, h) => u == 0 || v == 0 || u == w - 1 || v == h - 1 ? 0x2b2e39 : (u + v) & 1 ? 0x565a6a : 0x3f4351);
    for (const z of [-13.4, -2.6]) { c(-8.6, 8.2, z, 1, 4.4, 1, 0x2b2e39); c(-9.4, 12.6, z - .3, 5, .8, 1.5, 0x4a4e5b); }
    e(-6, 2, -8, 1, 5, 1, 0x4a4e5b); e(-10, 1.4, -8, 9, 1, 1, DRK); e(-6, 1.4, -12, 1, 1, 9, DRK); for (const [x, z] of [[-10, -8], [-2, -8], [-6, -12], [-6, -4]]) e(x, 0, z, 1, 1.4, 1, 0x14161d);
    const ao = occluder([M, SH, ...CT, ...walls.map(w => w.m)].flatMap(m => m.boxes), [-16, -3, -40], [122, 60, 130]), q = (m, n) => Math.round(ao(m, n) * 10) / 10; M.ao = SH.ao = q; for (const m of CT) m.ao = q; for (const w of walls) w.m.ao = q; { const own = occluder([...CH.boxes, ...CB.boxes], [-25, -3, -35], [57, 64, 67]); CH.ao = CB.ao = own; }
    return { room: M, walls, sash: SH, drapes: CT, wWall: walls[1], win: { x: X0, y: [WY, WT], z: [W0, W1] }, top: TOP, chair: CH, base: CB, screens: SC };
  }
  return { build, LIGHT, block, tile, wool };
})();
