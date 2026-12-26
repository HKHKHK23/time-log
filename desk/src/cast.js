/* 小人骨架、手里的东西、姿势。头 8×8×8、身 8×12×4、手脚 4×12×4；正面朝 +z；手肘、膝盖各能弯一下。 */
const Cast = (() => {
  const { T, Mesh, tone } = Vox, V3 = (...a) => new T.Vector3(...a);
  const PIV = { body: [0, 12, 0], head: [0, 24, 0], armR: [-6, 22, 0], armL: [6, 22, 0], legR: [-2, 12, 0], legL: [2, 12, 0], skirt: [0, 12, 0], plume: [0, 34, -2] }, TOP = ['body', 'head', 'armR', 'armL'], ELBOW = 17, KNEE = 6, HANG = 19;
  const BASE = { head: [[-4, 24, -4], [8, 8, 8]], body: [[-4, 12, -2], [8, 12, 4]], armR: [[-8, 12, -2], [4, 12, 4]], armL: [[4, 12, -2], [4, 12, 4]], legR: [[-4, 0, -2], [4, 12, 4]], legL: [[0, 0, -2], [4, 12, 4]] };
  const CAST = {}, INK = {}, def = (id, name, fn) => CAST[id] = { id, name, fn };
  const kitMesh = (atlas, mat, fn) => { const m = new Mesh(atlas); fn((x, y, z, w, h, d, c, o) => m.box([x, y, z], [w, h, d], c, o)); const g = new T.Mesh(m.build(), mat); g.frustumCulled = false; return g; };
  function make(id, atlas, mat, rim) {
    const c = CAST[id], P = {}; for (const k in PIV) P[k] = [];
    const add = (k, p, s, c, o = {}) => P[k].push([p, s, c, o]), kit = { base: (k, c, o) => add(k, ...BASE[k], c, o), box: (k, x, y, z, w, h, d, c, o) => add(k, [x, y, z], [w, h, d], c, o), over: (k, c, g = .5, o = {}) => add(k, ...BASE[k], c, { g, ...o }) };
    const opt = c.opt = c.fn(kit) || {};
    /* 垂在胸前的头发、胡子只到桌面以上，坐近了不会插进桌子 */
    P.head = P.head.flatMap(([p, s, col, o]) => { if (p[1] >= HANG || p[2] + s[2] <= 0) return [[p, s, col, o]]; const back = p[2] < -1.5 ? [[p, [s[0], s[1], -1 - p[2]], col, o]] : [], z = back.length ? -1 : p[2], h = p[1] + s[1] - HANG; return h > .3 ? [...back, [[p[0], HANG, z], [s[0], h, p[2] + s[2] - z], col, o]] : back; });
    /* 外轮廓上的点：每个方向最远的那一个，量离窗帘多远用 */
    const hull = (list, q) => { const all = list.flatMap(([p, s, , o = {}]) => { const g = o.g || 0, r = []; for (const x of [p[0] - g, p[0] + s[0] + g]) for (const y of [p[1] - g, p[1] + s[1] + g]) for (const z of [p[2] - g, p[2] + s[2] + g]) r.push(V3(x - q[0], y - q[1], z - q[2])); return r; }), out = new Set(); if (all.length) for (const x of [-1, -.4, 0, .4, 1]) for (const y of [-1, -.4, 0, .4, 1]) for (const z of [-1, -.4, 0, .4]) if (x || y || z) { const d = V3(x, y, z); let b = all[0]; for (const v of all) if (v.dot(d) > b.dot(d) + 1e-6) b = v; out.add(b); } return [...out]; };
    const root = new T.Group(), hip = new T.Group(), J = { root, hip, opt, scale: opt.scale || 1, item: {} };
    hip.position.set(0, 12, 0); root.add(hip);
    /* 帽子单独一块，睡觉时摘掉；headBack、headTop 是后脑勺和头顶（不算帽子），躺下时用 */
    const hat = opt.hat ? P.head.filter(b => b[0][1] >= opt.hat) : [], bare = P.head.filter(b => !hat.includes(b)); P.head = bare; J.front = Math.max(...P.body.map(([p, s]) => p[2] + s[2])); J.headBack = Math.max(4, ...bare.map(([p]) => -p[2])); { const q = P.head.concat(hat), lo = [0, 1, 2].map(j => Math.min(...q.map(([p]) => p[j]))), hi = [0, 1, 2].map(j => Math.max(...q.map(([p, s]) => p[j] + s[j]))), top = hi[1]; J.corner = []; for (const x of [lo[0], hi[0]]) for (const y of [Math.max(24, lo[1]), 30, 33, top]) for (const z of [lo[2], hi[2]]) J.corner.push(V3(x, y - 24, z)); } J.torso = Math.max(...P.body.filter(([p]) => p[1] < 20).map(([p, s]) => Math.max(-p[0], p[0] + s[0]))); J.wide = Math.max(...P.body.concat(P.head.filter(([p]) => p[1] < 19), P.armR, P.armL).map(([p, s]) => Math.max(-p[0], p[0] + s[0]))); for (const [k, f] of [['rad', 1], ['back', 0]]) J[k] = Math.max(...P.head.concat(hat).map(([p, s]) => Math.hypot(Math.max(-p[0], p[0] + s[0]), Math.max(-p[2], f * (p[2] + s[2]))))); { const [h, s] = P.armR.reduce((a, b) => b[0][1] < a[0][1] - .01 ? b : a); J.hand = [s[0] / 2, s[2] / 2, 17 - h[1]]; } J.headTop = Math.max(32, ...bare.map(([p, s]) => p[1] + s[1]));
    /* 一串方块 → 一个网格；crop 只要一段高度。勾线 = 翻过来的外壳 */
    const mesh = (list, q, to, crop) => {
      const keep = list.filter(([p, s]) => !crop || p[1] < crop[1] - .01 && p[1] + s[1] > crop[0] + .01); if (!keep.length) return null; const G = new T.Group(); to.add(G);
      const one = (m, mt) => { const g = new T.Mesh(m.build(), mt); g.position.set(-q[0], -q[1], -q[2]); g.frustumCulled = false; G.add(g); }, m = new Mesh(atlas); for (const [p, s, c, o] of keep) m.box(p, s, c, { ...o, crop }); one(m, mat);
      if (opt.line) { const e = new Mesh(atlas); for (const [p, s, , o] of keep) if (!o.noline) e.box(p, s, () => opt.ink || 0x15121a, { g: (o.g || 0) + opt.line * (o.ln || 1), e: 1, k: .01, crop }); one(e, rim); } return G; };
    /* 关节处上下两段各多出半截：弯到 90 度时正好补成一个方角 */
    const cut = (list, y, h = 2) => { const up = [], lo = []; for (const b of list) { const a = b[0][1], z = a + b[1][1]; if (z > y + h + .01 || a >= y - h) up.push(b); if (a < y - h - .01 || a < y && z <= y + h + .01) lo.push(b); } return [up, lo]; };
    for (const k in PIV) {
      if (k == 'plume') { const g = J.plume = new T.Group(), q = PIV.plume; g.position.set(q[0], q[1] - 24, q[2]); J.head.add(g); if (P.plume.length) mesh(P.plume, q, g); continue; }
      const g = J[k] = new T.Group(), top = TOP.includes(k), q = PIV[k]; g.position.set(q[0], q[1] - (top ? 12 : 0), q[2]); g.rotation.order = k == 'head' ? 'YXZ' : 'XYZ'; (top ? hip : root).add(g);
      if (k.startsWith('arm')) { const [u, l] = cut(P[k], ELBOW), f = J['fore' + k[3]] = new T.Group(); f.position.y = ELBOW - q[1]; g.add(f); mesh(u, q, g, [ELBOW - 2, 99]); mesh(l, [q[0], ELBOW, q[2]], f, [-99, ELBOW + 2]); }
      else if (k.startsWith('leg')) { const f = J['shin' + k[3]] = new T.Group(); f.position.y = KNEE - q[1]; g.add(f); mesh(P[k], q, g, [KNEE - 2, 99]); mesh(P[k], [q[0], KNEE, q[2]], f, [KNEE, KNEE + 2]); J['calf' + k[3]] = mesh(P[k], [q[0], KNEE, q[2]], f, [-99, KNEE]); }
      else if (P[k].length) mesh(P[k], q, g);
      if (k == 'head') { J.hat = new T.Group(); g.add(J.hat); if (hat.length) mesh(hat, q, J.hat); }
    }
    J.rim = { head: hull(P.head.concat(hat), PIV.head), body: hull(P.body, [0, 12, 0]), plume: hull(P.plume, PIV.plume), foreR: hull(P.armR.filter(([p]) => p[1] < 14), [-6, 17, 0]), foreL: hull(P.armL.filter(([p]) => p[1] < 14), [6, 17, 0]) };
    /* 手里的东西：原点在手心 */
    const put = (k, fn, side = 'R', rx = 0, y = -4.6, z = 0) => { const m = J.item[k] = kitMesh(atlas, mat, fn); m.position.set(0, y, z); m.rotation.x = rx; m.visible = false; J['fore' + side].add(m); return m; };
    const wood = 0xb5803e, W = 0xf6f2e4;
    put('pen', b => { b(-.4, -3, -.4, .8, .8, .8, 0x2a2622); b(-.4, -2.2, -.4, .8, 4.6, .8, 0xf4f4f0); b(-.4, 2.4, -.4, .8, .8, .8, 0x9fb0c0); }, 'R', .5, -4.8, 1.9);
    put('stick', b => { for (const x of [-.9, .4]) b(x, -5, -.3, .5, 8, .5, wood); b(-.9, -5.6, -.5, 1.8, 1, 1, W); }, 'R', 1.3, -4.6, 1.6);
    put('mug', b => { b(-1, -1.2, -1, 2, 2.4, 2, 0xf4f1ea); b(-.8, 1, -.8, 1.6, .3, 1.6, 0x6a4632); b(1, -.6, -.3, .7, 1.2, .6, 0xf4f1ea); }, 'R', 1.571, -5.4, 1.2);
    put('phone', b => { b(-1, -1.7, -.2, 2, 3.4, .4, 0x1d2028, { per: { f: (f, u, v) => 0x6aa0ea } }); }, 'R', .5, -5.4, 1.9);
    put('book', b => { b(-3, -.3, -2, 3, .5, 4, 0x8a3a34, { per: { t: (f, u, v) => v % 2 && u ? 0x9aa0ac : W } }); b(0, -.3, -2, 3, .5, 4, 0x8a3a34, { per: { t: (f, u, v) => v % 2 && u < 2 ? 0x9aa0ac : W } }); }, 'R', 1.1, -5, 2.2).position.x = 3.6;
    put('cloth', b => b(-2.4, -.4, -1.8, 4.8, .5, 4.4, 0x6fc0d8), 'R', 1.2, -5.2, 0);
    put('tooth', b => { b(-.35, -.4, -3, .7, .7, 6, 0x4f9fd0); b(-.35, .3, 1.6, .7, .7, 1.4, 0xfbfaf6); }, 'R', .2, -5, .6);
    put('towel', b => b(-2.6, -.6, -3.4, 5.2, 1, 7, tone(0xe9edf0, .04)), 'R', 1.2, -5.4, 1);
    put('bottle', b => { b(-1, -1.6, -1, 2, 4, 2, 0x4f9fd0); b(-.7, 2.4, -.7, 1.4, 1, 1.4, 0xf4f1ea); }, 'R', 1.2, -5.4, 1);
    put('tube', b => { b(-.4, -1, -.4, .8, 4, .8, 0xd4ecf2); b(-.3, -.8, -.3, .9, 1.8, .9, 0x58c08a, { e: 1 }); }, 'R', 1.4, -5, 1.4);
    const body = (k, fn, to, x, y, z) => { const m = J.item[k] = kitMesh(atlas, mat, fn); m.position.set(x, y, z); m.visible = false; to.add(m); return m; };
    body('pad', b => { b(-2.6, -.5, -1.2, 5.2, 1, 2.6, 0x343846); b(-3.2, -.8, .2, 1.4, 1, 2, 0x343846); b(1.8, -.8, .2, 1.4, 1, 2, 0x343846); b(-2, .5, -.4, .9, .4, .9, 0x8d92a0); b(.4, .5, -.8, .7, .3, .7, 0xd9503a); b(1.4, .5, -.2, .7, .3, .7, 0x6fbf5a); }, hip, 0, 5.3, 7.4).rotation.x = .3;
    body('bar', Gym.barbell, hip, 0, 0, 0); for (const k of ['R', 'L']) put('bell' + k, Gym.dumbbell, k, 0, -5.2, 0);
    body('broom', b => { for (let y = -8; y < 9; y++) b(-.5, y, -.5, 1, 1, 1, y % 5 ? 0x9a6a34 : 0x7f5628); b(-3, -10, -1, 6, 2, 2, 0x7a2f22); b(-3.5, -14, -1.5, 7, 4, 3, (f, u, v) => u % 2 ? 0xd9b45a : 0xc29a42); }, root, 0, 14, 0);
    body('box', b => { b(-4, -3, -3, 8, 6, 6, tone(0xb98a56, .06)); b(-1, -3.1, -3.1, 2, 6.2, 6.2, 0xe0cfa0); }, hip, 0, 5, 7);
    { const e = opt.eye, m = J.lids = kitMesh(atlas, mat, b => { for (const x of opt.fine ? [-3.5, .7] : [-3, 1]) b(x, e[0] - (opt.fine ? .9 : 0), opt.fine ? 3.95 : 3.9, opt.fine ? 2.8 : 2, e[1] + (opt.fine ? 1.6 : 0), .25, e[2], { v: 0 }); }); m.position.y = -24; m.visible = false; J.head.add(m); }
    root.scale.setScalar(J.scale); return J;
  }
  return { CAST, INK, def, make, PIV, kitMesh };
})();
