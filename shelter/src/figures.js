/* 小人：一副骨架，两套外形（幸存者、影子）。同一种外形的所有人一起画，省手机电。
   pose(名字, 时间) 只改关节角度，所以动作可以单独拿去拍动画。 */
const Figures = (() => {
  const T = THREE, B = Engine.Boxes, O = Engine.ACCENT;
  const PARTS = ['torso', 'head', 'uaL', 'laL', 'uaR', 'laR', 'thL', 'shL', 'thR', 'shR', 'hammer', 'crate', 'broom'];
  function survivor() {
    const g = {}, b = f => { const x = new B(3); f(x); return x.geo(); }, coat = 0x7d8584, dark = 0x3d4446, skin = 0xb99a86;
    g.torso = b(x => { x.box(0, -.02, 0, .46, .2, .3, dark); x.box(0, .16, 0, .52, .46, .34, coat); x.box(0, .26, 0, .55, .12, .37, O); x.box(-.15, .38, .01, .09, .25, .37, O); x.box(.15, .38, .01, .09, .25, .37, O); x.box(0, .14, -.27, .4, .46, .2, 0x565c58); x.box(0, .58, -.27, .46, .12, .14, 0x8a8b80); });
    g.head = b(x => { x.box(0, 0, 0, .36, .16, .34, 0x8d9290); x.box(0, .12, .02, .34, .22, .32, skin); x.box(-.08, .2, .185, .06, .06, .02, 0x1b1f21); x.box(.08, .2, .185, .06, .06, .02, 0x1b1f21); x.box(0, .32, 0, .42, .14, .4, 0x565e60); x.box(0, .3, .2, .4, .05, .1, 0x565e60); x.box(0, .35, .22, .12, .1, .06, 0xffffff, { glow: 10 }); });
    const ua = b(x => x.box(0, -.32, 0, .16, .36, .18, coat)), la = b(x => { x.box(0, -.24, 0, .15, .26, .17, coat); x.box(0, -.34, 0, .16, .12, .18, 0x2f3436); });
    const th = b(x => x.box(0, -.36, 0, .19, .38, .22, dark)), sh = b(x => { x.box(0, -.24, 0, .18, .26, .2, dark); x.box(0, -.36, .04, .2, .14, .3, 0x24282a); });
    Object.assign(g, { uaL: ua, uaR: ua, laL: la, laR: la, thL: th, thR: th, shL: sh, shR: sh });
    g.hammer = b(x => { x.box(0, -.36, .2, .05, .05, .5, 0x6e6257); x.box(0, -.43, .44, .12, .2, .12, 0x9aa2a4); });
    g.broom = b(x => { x.box(0, -1.05, .1, .05, 1.35, .05, 0x8b7d69); x.box(0, -1.2, .1, .42, .2, .12, 0x6d6250); });
    g.crate = b(x => { x.box(0, 0, 0, .5, .36, .42, 0x8b7f6c); x.box(0, .13, 0, .52, .08, .44, O); });
    return g;
  }
  function shade() {
    const g = {}, b = f => { const x = new B(5); f(x); return x.geo(); }, c = 0x2a3234, d = 0x1c2224, k = 0x59666a;
    g.torso = b(x => { x.box(0, -.02, 0, .4, .22, .26, d); x.box(.02, .18, .03, .48, .5, .3, c); x.box(-.16, .3, .19, .14, .2, .02, d); });
    g.head = b(x => { x.box(0, -.02, .06, .32, .36, .32, k); x.box(0, .28, .02, .34, .1, .3, d); x.box(-.08, .15, .225, .06, .05, .02, 0xffffff, { glow: 11 }); x.box(.08, .15, .225, .06, .05, .02, 0xffffff, { glow: 11 }); });
    const ua = b(x => x.box(0, -.34, 0, .13, .38, .15, c)), la = b(x => { x.box(0, -.26, 0, .11, .28, .12, k); x.box(0, -.4, 0, .13, .16, .08, k); });
    const th = b(x => x.box(0, -.36, 0, .17, .38, .19, d)), sh = b(x => { x.box(0, -.26, 0, .14, .28, .16, d); x.box(0, -.36, .04, .16, .12, .26, 0x14191a); });
    return Object.assign(g, { uaL: ua, uaR: ua, laL: la, laR: la, thL: th, thR: th, shL: sh, shR: sh });
  }
  /* 骨架，只算位置不画 */
  function rig() {
    const n = {}, mk = (k, p, x, y, z) => { const o = new T.Object3D(); o.position.set(x, y, z); if (p) p.add(o); return n[k] = o; };
    const root = mk('root', null, 0, 0, 0), hip = mk('hip', root, 0, .74, 0), torso = mk('torso', hip, 0, 0, 0); mk('head', torso, 0, .64, 0);
    for (const [s, x] of [['L', -1], ['R', 1]]) { const u = mk('ua' + s, torso, x * .34, .58, 0); mk('la' + s, u, 0, -.32, 0); const h = mk('th' + s, hip, x * .125, 0, 0); mk('sh' + s, h, 0, -.36, 0); }
    mk('hammer', n.laR, 0, 0, 0); mk('broom', torso, .1, .28, .42); mk('crate', torso, 0, .16, .42); return n;
  }
  const S = Math.sin, sw = (t, k) => S(t * k);
  const POSES = {
    stand(n, t) { n.torso.rotation.x = sw(t, 1.6) * .02; n.head.rotation.y = sw(t, .5) * .35; n.uaL.rotation.x = n.uaR.rotation.x = sw(t, 1.6) * .04; n.uaL.rotation.z = -.08; n.uaR.rotation.z = .08; },
    walk(n, t) { const a = sw(t, 7); n.thL.rotation.x = -a * .65; n.thR.rotation.x = a * .65; n.shL.rotation.x = Math.max(0, S(t * 7 + 1.2)) * .9; n.shR.rotation.x = Math.max(0, -S(t * 7 + 1.2)) * .9; n.uaL.rotation.x = a * .55; n.uaR.rotation.x = -a * .55; n.laL.rotation.x = n.laR.rotation.x = -.35; n.torso.rotation.x = .07; n.hip.position.y = .74 + Math.abs(a) * .04; },
    carry(n, t) { POSES.walk(n, t); n.uaL.rotation.x = n.uaR.rotation.x = -.75; n.laL.rotation.x = n.laR.rotation.x = -.7; n.torso.rotation.x = -.06; },
    hammer(n, t) { const p = (t * 1.5) % 1, a = p < .55 ? -2.5 * (p / .55) : -2.5 + 2.1 * Math.min(1, (p - .55) / .14); n.uaR.rotation.x = -.5 + a * .75; n.laR.rotation.x = -.5 + (p < .55 ? -p : -.2); n.uaL.rotation.x = -1.35; n.laL.rotation.x = -.25; n.torso.rotation.x = .1 + (p > .6 ? .14 : 0); n.torso.rotation.y = -.15; n.thL.rotation.x = -.3; n.shL.rotation.x = .3; },
    crank(n, t) { const a = t * 5; n.torso.rotation.x = .45 + S(a) * .1; n.uaL.rotation.x = n.uaR.rotation.x = -1.25 + S(a) * .4; n.laL.rotation.x = n.laR.rotation.x = -.4 + Math.cos(a) * .35; n.thL.rotation.x = -.35; n.shL.rotation.x = .45; n.head.rotation.x = -.25; },
    search(n, t) { n.hip.position.y = .42; n.thL.rotation.x = -1.5; n.shL.rotation.x = 1.6; n.thR.rotation.x = -.3; n.shR.rotation.x = 1.5; n.torso.rotation.x = .4; n.uaL.rotation.x = -1.1 + sw(t, 6) * .3; n.uaR.rotation.x = -1.1 - sw(t, 6) * .3; n.head.rotation.x = .15; },
    sweep(n, t) { n.torso.rotation.y = sw(t, 3) * .4; n.torso.rotation.x = .25; n.uaL.rotation.x = n.uaR.rotation.x = -.8; n.laL.rotation.x = n.laR.rotation.x = -.4; },
    sit(n, t) { n.hip.position.y = .4; n.thL.rotation.x = n.thR.rotation.x = -1.45; n.shL.rotation.x = n.shR.rotation.x = 1.35; n.torso.rotation.x = .12 + sw(t, 1.3) * .03; n.uaL.rotation.x = n.uaR.rotation.x = -.95 + sw(t, 1.1) * .06; n.laL.rotation.x = n.laR.rotation.x = -.3; n.head.rotation.y = sw(t, .6) * .4; },
    /* 紧张：缩着、来回看外面 */
    wary(n, t) { n.hip.position.y = .68; n.thL.rotation.x = -.35; n.shL.rotation.x = .5; n.thR.rotation.x = .1; n.shR.rotation.x = .25; n.torso.rotation.x = .2; n.head.rotation.y = Math.sign(sw(t, .9)) * .6; n.uaL.rotation.x = n.uaR.rotation.x = -.7; n.laL.rotation.x = n.laR.rotation.x = -1.2 + sw(t, 9) * .04; },
    cheer(n, t) { const a = Math.abs(sw(t, 5)); n.hip.position.y = .74 + a * .16; n.uaL.rotation.x = n.uaR.rotation.x = -2.7 + a * .3; n.uaL.rotation.z = -.25; n.uaR.rotation.z = .25; },
    lurk(n, t) { const a = sw(t, 1.7); n.torso.rotation.x = .3 + a * .05; n.torso.rotation.z = a * .1; n.head.rotation.x = -.15; n.head.rotation.z = .25 * sw(t, .7); n.uaL.rotation.x = -.55 + a * .15; n.uaR.rotation.x = -.2 - a * .15; n.laL.rotation.x = -.35; n.thL.rotation.x = -a * .16; n.thR.rotation.x = a * .16; },
    shamble(n, t) { const a = sw(t, 3); POSES.lurk(n, t); n.thL.rotation.x = -a * .4; n.thR.rotation.x = a * .3; n.shR.rotation.x = Math.max(0, a) * .5; n.uaL.rotation.x = -1.1; }
  };
  /* list: [{x,y,z,ry,scale,pose,t,tool:'hammer'|'crate'|'broom',tint}] */
  function crowd(geos, max, material = Engine.matFigure) {
    const n = rig(), g = new T.Object3D(), zero = new T.Matrix4().makeScale(0, 0, 0), keys = PARTS.filter(k => geos[k]), mesh = {}, c = new T.Color();
    for (const k of keys) { const m = mesh[k] = new T.InstancedMesh(geos[k], material, max); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; m.setColorAt(0, c.set(1, 1, 1)); m.count = 0; g.add(m); }
    g.show = list => {
      list.forEach((a, i) => {
        for (const k in n) { n[k].rotation.set(0, 0, 0); } n.hip.position.y = .74;
        n.root.position.set(a.x, a.y || 0, a.z); n.root.rotation.y = a.ry || 0; n.root.scale.setScalar(a.scale || 1.3);
        (POSES[a.pose] || POSES.stand)(n, a.t); n.root.updateMatrixWorld(true);
        for (const k of keys) { const off = (k == 'hammer' || k == 'crate' || k == 'broom') && a.tool != k; mesh[k].setMatrixAt(i, off ? zero : n[k].matrixWorld); const q = a.tint || [1, 1, 1]; mesh[k].setColorAt(i, c.setRGB(q[0], q[1], q[2])); }
      });
      for (const k of keys) { mesh[k].count = list.length; mesh[k].instanceMatrix.needsUpdate = true; mesh[k].instanceColor.needsUpdate = true; }
    };
    return g;
  }
  return { survivor, shade, crowd, POSES };
})();
