/* 健身房：运动时才出现的另一间屋。和家用同一把尺子（1 像素 = 5 厘米），摆在 x 200 往右，两间不同时画。 */
const Gym = (() => {
  const { Mesh, tone, mul, hash, art, occluder } = Vox, { block, tile, wool } = Room;
  const X0 = 200, X1 = 312, Z0 = -42, Z1 = 42, TOP = 54, BENCH = 226, RACK = 289, MILL = [268, 302];
  /* 一直开着灯，不分早晚 */
  const LIGHT = { amb: [.74, .75, .8], lamps: [[226, .4], [289, .4]].map(([x, k]) => ({ p: [x, 46, 0], r: 96, c: [k, k * .95, k * .84] })) };
  const RUB = 0x4a4d57, STEEL = 0xb9c0c9, BLK = 0x23262f, DRK = 0x1b1d24, RED = 0xb5443a, PAD = 0x2f3340, WALL = 0xdfe0e4, LOW = 0x5b6676;
  /* 橡胶地：一块 16 像素，散几粒灰点 */
  const rubber = (f, u, v, w, h, s) => mul(u % 16 == 0 || v % 16 == 0 ? mul(RUB, .84) : RUB, hash(u, v, 3) < .05 ? 1.45 : hash(u, v, 8) < .3 ? .95 : 1);
  const wall = (f, u, v, w, h, s) => h - v > 18 ? block(WALL)(f, u, v, w, h, s) : h - v > 16 ? 0xd9a441 : block(LOW)(f, u, v, w, h, s);
  const glass = (f, u, v, w, h) => !u || !v || u == w - 1 || v == h - 1 ? 0x8f98a4 : (u + v) % 17 < 3 ? 0xd4e2ea : (u + v) % 17 == 5 ? 0xc9dae3 : 0xb7cad5;
  /* 杠铃：中间一根杆，两头片。b(x, y, z, w, h, d, 颜色)，原点在杆正中 */
  const barbell = b => { b(-20, -.4, -.4, 40, .8, .8, STEEL); for (const s of [-1, 1]) { const at = (x, w) => s > 0 ? x : -x - w; b(at(14.6, 1.6), -4.5, -4.5, 1.6, 9, 9, tone(DRK, .12)); b(at(14.6, 1.6), -3.3, -5.3, 1.6, 6.6, 10.6, tone(DRK, .12)); b(at(14.6, 1.6), -5.3, -3.3, 1.6, 10.6, 6.6, tone(DRK, .12)); b(at(16.2, 1.2), -3, -3, 1.2, 6, 6, tone(RED, .06)); b(at(17.4, .7), -.9, -.9, .7, 1.8, 1.8, STEEL); } };
  const dumbbell = b => { b(-1.6, -.45, -.45, 3.2, .9, .9, STEEL); for (const x of [-3.4, 1.6]) b(x, -1.4, -1.4, 1.8, 2.8, 2.8, tone(DRK, .14)); };
  function build(atlas) {
    const M = new Mesh(atlas), walls = [], on = m => (x, y, z, w, h, d, c, o) => m.box([x, y, z], [w, h, d], c, o), b = on(M), side = up => { const m = new Mesh(atlas); walls.push({ m, up }); return on(m); };
    const wN = side((x, z) => z > .05), wW = side(x => x > .05), wE = side(x => x < -.05), wS = side((x, z) => z < -.05), W = X1 - X0, D = Z1 - Z0;
    b(X0, -2, Z0, W, 2, D, rubber);
    wN(X0 - 3, 0, Z0 - 2, W + 5, TOP, 2, wall, { skip: 'd' }); wW(X0 - 3, 0, Z0, 3, TOP, D, wall, { skip: 'd' }); wE(X1, 0, Z0, 2, TOP, D, wall, { skip: 'd' }); wS(X0 - 3, 0, Z1, W + 5, TOP, 2, wall, { skip: 'd' });
    /* 三面大镜子，对着器械 */
    for (let i = 0; i < 3; i++) wN(X0 + 5 + i * 35, 19, Z0, 34, 27, .6, glass, { noao: 1 });
    /* 哑铃架：两层，成对摆 */
    for (const x of [205, 243]) { b(x, 0, -40, 1.4, 15, 1.4, BLK); b(x, 0, -34, 1.4, 9.5, 1.4, BLK); b(x, 0, -40.4, 1.4, 1, 8.4, BLK); }
    for (const [y, z] of [[7, -36], [13, -40]]) { b(205, y, z, 39.4, .9, 3.6, tone(0x3a3e4a, .05)); b(205, y + .9, z + 3.2, 39.4, .7, .5, RED, { v: .03 }); for (let i = 0; i < 5; i++) if (y > 10 || i != 4) for (const k of [0, 3.5]) { const x = 207 + i * 7.4 + k; b(x, y + .9, z, 2.8, 2.6, 1.2, tone(DRK, .14)); b(x + .9, y + 1.8, z + 1.2, 1, .8, 1, STEEL); b(x, y + .9, z + 2.2, 2.8, 2.6, 1.2, tone(DRK, .14)); } }
    /* 卧推架：一条长凳，头顶两根立柱托着杠铃 */
    b(BENCH - 3, 7, -14, 6, 2, 23, tone(PAD, .05)); b(BENCH - 1, 1, -12, 2, 6, 1.6, BLK); b(BENCH - 1, 1, 5, 2, 6, 1.6, BLK); b(BENCH - 1, .4, -12, 2, 1.2, 18, BLK); b(BENCH - 5, 0, 5, 10, 1, 1.6, BLK);
    for (const s of [-11, 9.6]) { b(BENCH + s, 0, -9.6, 1.4, 23.4, 1.6, BLK); b(BENCH + s, 0, -15, 1.4, 1, 9, BLK); b(BENCH + s, 19.6, -8, 1.4, 1, 2, RED, { v: .03 }); b(BENCH + s, 20.4, -6.4, 1.4, 1, .6, RED, { v: .03 }); } b(BENCH - 11, 2, -10, 22, 1.2, 1.2, BLK);
    /* 深蹲架：木台面，四根立柱，后面两根上挂杠铃 */
    b(266, 0, -39, 46, .5, 37, (f, u, v, w, h) => f != 't' ? 0x8a6238 : u < 9 || u > w - 10 ? mul(0x34373f, hash(u, v, 2) < .1 ? 1.3 : 1) : mul(0xb98d58, (v % 5 == 4 ? .82 : 1) * (hash(u >> 3, v / 5 | 0, 4) < .4 ? .93 : 1)));
    for (const x of [-11.4, 10]) { for (const z of [-32, -10]) b(RACK + x, .5, z, 1.4, 45, 1.4, tone(0x343945, .04), { per: { f: (f, u, v) => v % 3 == 1 ? 0x171920 : 0x343945 } }); b(RACK + x, 44.6, -32, 1.4, 1.4, 23.4, 0x343945); b(RACK + x, .5, -32, 1.4, 1.2, 23.4, 0x343945); b(RACK + x, 21, -30.6, 1.4, 1, 2.9, RED, { v: .03 }); b(RACK + x, 21.8, -28.3, 1.4, 1, .6, RED, { v: .03 }); b(RACK + x + .2, 11, -30.6, 1, 1, 20.6, 0xd9a441); }
    for (const z of [-32, -10]) b(RACK - 11.4, 44.6, z, 22.8, 1.4, 1.4, 0x343945); b(RACK - 10, 38, -32, 20, .9, .9, STEEL);
    /* 墙角立着的备用片 */
    for (const [i, c] of [[0, DRK], [1, RED], [2, DRK]]) b(306.4, .5, -36 + i * 3, 1.6, 9.6 - i, 2.2, tone(c, .08));
    /* 跑步机：朝右跑，仪表在右头 */
    const [A, B] = MILL; b(A, 0, 6, B - A, 2.4, 18, tone(0x2b2e38, .04)); b(A, 2.4, 6, B - A, .8, 2.4, 0x59606e); b(A, 2.4, 21.6, B - A, .8, 2.4, 0x59606e); b(B - 7, 2.4, 7, 7, 3.4, 16, tone(0x343945, .04));
    for (const z of [6.4, 22]) { b(B - 3.6, 3, z, 1.6, 21, 1.6, 0x59606e); b(B - 14, 17, z, 12, 1.2, 1.4, BLK); } b(B - 4.4, 23, 6, 3, 1.4, 18, 0x343945); b(B - 4, 24.4, 8, 1.6, 7, 14, 0x23262f, { per: { l: (f, u, v, w, h) => !u || !v || u == w - 1 || v == h - 1 ? 0x23262f : v > 4 ? 0x58c08a : (u * 3 + v) % 5 ? 0x2f5fa8 : 0x7fb0ea } });
    /* 垫子、壶铃、药球、水桶 */
    b(206, 0, 23.5, 34, .7, 12, tone(0x3f74b0, .04)); b(206, .7, 23.5, 2, .1, 12, 0x5a90cc, { noao: 1 }); b(238, .7, 23.5, 2, .1, 12, 0x5a90cc, { noao: 1 });
    for (const [z, s, c] of [[-22, 4.6, RED], [-15, 4, 0xd9a441], [-9, 3.4, 0x3f74b0]]) { b(203 - s / 2, 0, z, s, s, s, tone(c, .06)); b(203 - s / 2 + .4, s, z + s / 2 - .4, .8, 1.8, .8, STEEL); b(203 + s / 2 - 1.2, s, z + s / 2 - .4, .8, 1.8, .8, STEEL); b(203 - s / 2 + .4, s + 1.8, z + s / 2 - .4, s - .8, .8, .8, STEEL); }
    for (const [z, c] of [[4, 0x5b6676], [12, 0x8a4a42]]) { b(201, 0, z, 5, 5, 5, tone(c, .05)); b(200.6, 1, z + .8, 5.8, 3, 3.4, tone(c, .05)); b(201.8, 1, z - .4, 3.4, 3, 5.8, tone(c, .05)); }
    const q = occluder([M, ...walls.map(w => w.m)].flatMap(m => m.boxes), [196, -3, -46], [316, 58, 46]), ao = (m, n) => Math.round(q(m, n) * 10) / 10; M.ao = ao; for (const w of walls) w.m.ao = ao;
    return { room: M, walls, edge: [[X0, Z0], [X1, Z0], [X1, Z1], [X0, Z1]] };
  }
  /* 站的地方：r 朝向，h 离地多高；via 从那里走到中间过道要经过的点。中间过道是 HALL 两点连成的一条线 */
  const HALL = [257, 25], BACK = [257, -2], PLACE = {
    bench: { x: BENCH, z: 19, r: 0, lie: 1, h: -1.8, via: [[BENCH, 25], HALL] }, rack: { x: RACK, z: -23.6, r: 0, h: .5, via: [[RACK, -2], BACK, HALL] }, mill: { x: 280, z: 15, r: PI2(), h: 3, via: [[261, 15], HALL] },
    bells: { x: 252, z: -23, r: .2, via: [BACK, HALL] }, mat: { x: 223, z: 29.5, r: .3, h: .7, via: [[240, 25], HALL] }, rest: { x: 252, z: 4, r: .3, via: [HALL] } };
  function PI2() { return Math.PI / 2; }
  /* 从 a 到 b：各自走到过道，去掉两边都要走的那一段 */
  const way = (a, b) => { const p = a ? [...a] : [HALL], q = [...b]; while (p.length > 1 && q.length > 1 && p[p.length - 2] == q[q.length - 2]) { p.pop(); q.pop(); } q.pop(); return [...p, ...q.reverse()]; };
  return { build, LIGHT, PLACE, way, barbell, dumbbell, TOP, BENCH, RACK, MILL };
})();
