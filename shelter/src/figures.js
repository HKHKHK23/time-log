/* 小人：一副骨架，两套外形（幸存者、丧尸）。同一种外形的所有人一起画，省手机电。
   每个人的衣服、裤子、头发、肤色、帽子、背包各不相同：col 给颜色，wear 列出要戴的零件，miss 列出缺的。
   pose(名字, 时间, 个体差异) 只改关节角度，所以动作可以单独拿去拍动画。 */
const Figures = (() => {
  const T = THREE, B = Engine.Boxes, { DYE, cloth, plain } = Engine.MT, HIP = .84;
  const TOP = ['torso', 'uaL', 'uaR', 'laL', 'laR'], LEG = ['thL', 'thR', 'shL', 'shR'], HAIR = ['short', 'long', 'beard', 'strands'], TOOLS = ['hammer', 'crate', 'broom', 'gun', 'bowl'];
  const PARTS = [...TOP, ...LEG, ...HAIR, 'head', 'cap', 'beanie', 'pack', 'vest', 'gore', ...TOOLS];
  const make = (seed, f) => { const x = new B(seed); f(x); return x.geo(); }, W = 0xffffff, C = DYE + cloth, P = DYE + plain;
  function survivor() {
    const g = {}, b = f => make(3, f), boot = 0x2c2620, belt = 0x2a221c;
    g.torso = b(x => { // 外套敞着，里面一件深色衣服
      x.box(0, -.04, 0, .33, .12, .21, belt).box(0, -.01, .108, .06, .05, .02, 0x8a8371).box(0, .07, 0, .38, .30, .23, W, C).box(0, .33, 0, .44, .22, .25, W, C);
      x.box(0, .08, .118, .09, .42, .02, 0x3b3a37).box(-.07, .06, .125, .04, .47, .02, 0xcfcfcf, C).box(.07, .06, .125, .04, .47, .02, 0xcfcfcf, C);
      x.box(-.14, .13, .12, .10, .09, .03, 0xb4b4b4, C).box(.14, .13, .12, .10, .09, .03, 0xb4b4b4, C).box(0, .53, -.02, .24, .06, .22, 0xbdbdbd, C).box(0, .53, 0, .13, .10, .13, 0x9a7a63); });
    g.head = b(x => { x.box(0, 0, 0, .23, .29, .24, W, P).box(0, .11, .13, .05, .08, .04, 0xe8e8e8, P).box(-.125, .11, 0, .03, .07, .06, 0xdadada, P).box(.125, .11, 0, .03, .07, .06, 0xdadada, P);
      for (const k of [-.06, .06]) x.box(k, .155, .122, .05, .03, .01, 0xd8d4c8).box(k, .155, .126, .025, .03, .01, 0x1d1a17).box(k, .195, .124, .065, .018, .012, 0x3a2c22); x.box(0, .05, .122, .09, .018, .01, 0x7c5144); });
    g.short = b(x => x.box(0, .24, -.01, .26, .09, .27, W, P).box(0, .10, -.12, .25, .17, .04, W, P).box(-.125, .17, -.03, .02, .1, .17, W, P).box(.125, .17, -.03, .02, .1, .17, W, P).box(.04, .25, .12, .17, .05, .03, W, P));
    g.long = b(x => x.box(0, .24, -.01, .27, .09, .28, W, P).box(0, -.12, -.13, .25, .40, .06, W, P).box(-.13, .0, -.03, .035, .27, .20, W, P).box(.13, .0, -.03, .035, .27, .20, W, P).box(-.05, .24, .125, .15, .05, .03, W, P));
    g.beard = b(x => x.box(0, -.04, .10, .21, .10, .07, W, P).box(0, .065, .128, .11, .022, .02, W, P).box(-.115, -.0, .04, .02, .12, .14, W, P).box(.115, 0, .04, .02, .12, .14, W, P));
    g.cap = b(x => x.box(0, .23, -.01, .27, .10, .28, 0x4a4b3b, cloth).box(0, .235, .17, .22, .025, .12, 0x3b3c30, cloth));
    g.beanie = b(x => x.box(0, .20, -.01, .275, .06, .285, 0x3f3b3a, cloth).box(0, .26, -.01, .25, .09, .26, 0x55504d, cloth));
    g.pack = b(x => x.box(0, .10, -.21, .32, .38, .17, 0x55573f, cloth).box(0, .16, -.31, .24, .18, .06, 0x474936, cloth).box(0, .49, -.20, .38, .10, .12, 0x6e6552, cloth).box(-.13, .12, .13, .05, .42, .02, 0x33352a).box(.13, .12, .13, .05, .42, .02, 0x33352a).box(.20, .10, -.2, .06, .16, .08, 0x66757a));
    g.vest = b(x => x.box(0, .06, 0, .41, .40, .27, 0x3c382f, cloth).box(-.11, .10, .145, .13, .11, .03, 0x4c4738).box(.11, .10, .145, .13, .11, .03, 0x4c4738).box(0, .30, .145, .30, .05, .02, 0x2c2923));
    const ua = b(x => x.box(0, -.30, 0, .125, .34, .14, W, C)), la = b(x => x.box(0, -.18, 0, .115, .20, .125, 0xdedede, C).box(0, -.20, 0, .125, .04, .135, 0xa8a8a8, C).box(0, -.30, .01, .085, .11, .10, 0xa9826a));
    const th = b(x => x.box(0, -.42, 0, .165, .44, .19, W, C)), sh = b(x => x.box(0, -.32, 0, .145, .34, .165, 0xe2e2e2, C).box(0, -.34, .0, .16, .13, .18, boot).box(0, -.42, .045, .16, .09, .28, boot));
    Object.assign(g, { uaL: ua, uaR: ua, laL: la, laR: la, thL: th, thR: th, shL: sh, shR: sh });
    g.hammer = b(x => x.box(0, -.27, .16, .035, .035, .42, 0x7b6248).box(0, -.33, .35, .07, .16, .07, 0x767a78));
    g.broom = b(x => x.box(0, -.95, .1, .04, 1.45, .04, 0x7b6248).box(0, -1.10, .1, .36, .18, .09, 0x7d6b45, Engine.MT.wood));
    g.gun = b(x => x.box(0, .02, .05, .04, .05, .74, 0x26282a).box(0, -.03, -.22, .05, .10, .26, 0x59412c).box(0, .075, .02, .04, .04, .18, 0x1b1d1f));
    g.bowl = b(x => x.box(0, -.36, .10, .15, .07, .15, 0x9a9a90).box(0, -.30, .10, .12, .012, .12, 0x8a4a26));
    g.crate = b(x => x.box(0, 0, 0, .46, .30, .34, 0x8f7450, Engine.MT.wood).box(0, .30, 0, .30, .05, .22, 0x5b6152, cloth).box(-.16, -.01, 0, .05, .32, .36, 0x5f4c36).box(.16, -.01, 0, .05, .32, .36, 0x5f4c36));
    return g;
  }
  /* 丧尸：瘦、衣服烂、皮肤灰绿、眼窝黑。头的颜色跟皮肤走 */
  function shade() {
    const g = {}, b = f => make(5, f), blood = 0x3b1512, bone = 0xa69c80, skin = 0x747a64;
    g.torso = b(x => x.box(0, -.04, 0, .28, .14, .18, 0x2b2621).box(0, .08, 0, .30, .24, .17, W, C).box(.01, .30, 0, .39, .22, .21, W, C).box(-.09, .02, .09, .10, .12, .02, W, C).box(.12, .04, .0, .07, .10, .19, W, C).box(.05, .22, .108, .17, .20, .01, blood).box(-.02, .10, .09, .10, .14, .01, blood).box(0, .50, 0, .11, .12, .12, skin));
    g.head = b(x => { x.box(0, .06, 0, .21, .22, .22, W, P).box(0, -.03, .035, .15, .08, .15, 0xcfcfcf, P).box(0, .035, .115, .11, .045, .01, 0x1d0f0d).box(0, .055, .118, .09, .014, .01, bone);
      for (const k of [-.055, .055]) x.box(k, .13, .108, .065, .055, .012, 0x1c1714).box(k, .14, .116, .022, .022, .01, W, { glow: 11 }); x.box(0, .095, .11, .035, .05, .02, 0x35241f).box(.09, .02, .07, .04, .10, .08, blood); });
    g.strands = b(x => x.box(0, .27, -.02, .225, .035, .22, W, P).box(-.09, .02, -.11, .05, .27, .03, W, P).box(.03, -.03, -.12, .07, .32, .03, W, P).box(.11, .10, -.02, .02, .18, .08, W, P));
    g.gore = b(x => { x.box(-.08, .10, .10, .16, .20, .02, 0x2a0e0c); for (let i = 0; i < 4; i++) x.box(-.08, .115 + i * .048, .114, .15, .018, .01, bone); });
    const ua = b(x => x.box(0, -.30, 0, .095, .34, .11, W, C)), la = b(x => x.box(0, -.10, 0, .10, .13, .11, 0xc4c4c4, C).box(0, -.27, 0, .065, .22, .07, skin).box(0, -.36, .01, .075, .10, .045, 0x5a4a40).box(-.025, -.42, .02, .015, .07, .02, 0x4a3b33).box(.02, -.43, .02, .015, .08, .02, 0x4a3b33));
    const th = b(x => x.box(0, -.42, 0, .135, .44, .15, W, C)), sh = b(x => x.box(0, -.22, 0, .115, .24, .13, 0xd0d0d0, C).box(0, -.40, 0, .075, .22, .085, skin).box(0, -.42, .04, .11, .08, .23, 0x241f1b));
    return Object.assign(g, { uaL: ua, uaR: ua, laL: la, laR: la, thL: th, thR: th, shL: sh, shR: sh });
  }
  /* 骨架，只算位置不画 */
  function rig() {
    const n = {}, mk = (k, p, x, y, z) => { const o = new T.Object3D(); o.position.set(x, y, z); if (p) p.add(o); return n[k] = o; };
    const root = mk('root', null, 0, 0, 0), hip = mk('hip', root, 0, HIP, 0), torso = mk('torso', hip, 0, 0, 0), head = mk('head', torso, 0, .60, .01);
    for (const [s, x] of [['L', -1], ['R', 1]]) { const u = mk('ua' + s, torso, x * .265, .52, 0); mk('la' + s, u, 0, -.30, 0); const h = mk('th' + s, hip, x * .092, 0, 0); mk('sh' + s, h, 0, -.42, 0); }
    for (const k of ['short', 'long', 'beard', 'strands', 'cap', 'beanie']) mk(k, head, 0, 0, 0); for (const k of ['pack', 'vest', 'gore']) mk(k, torso, 0, 0, 0);
    mk('hammer', n.laR, 0, 0, 0); mk('broom', torso, .1, .22, .34); mk('bowl', n.laL, 0, 0, 0); mk('crate', torso, 0, .10, .36); mk('gun', torso, .06, .22, .26); n.gun.userData.r = [.5, -1.1, 0]; return n;
  }
  const S = Math.sin, sw = (t, k) => S(t * k), up = v => Math.max(0, v), arms = (n, a, b = a) => { n.uaL.rotation.x = a; n.uaR.rotation.x = b; }, fore = (n, a, b = a) => { n.laL.rotation.x = a; n.laR.rotation.x = b; };
  const breathe = (n, t) => { n.torso.scale.z = 1 + sw(t, 1.7) * .02; };
  const stride = p => Math.asin(.97 * S(p)) / 1.325; // 踩在地上的那半步匀速往后，脚才不打滑
  const POSES = {
    /* 站着也有重心：一条腿松着，隔一阵换过来，头跟着看 */
    stand(n, t, k = 0) { const w = S(t * .35 + k * 6), v = w / (.25 + Math.abs(w)); breathe(n, t); n.hip.rotation.z = v * .05; n.torso.rotation.z = -v * .06; n.torso.rotation.x = .03 + sw(t, 1.7) * .012; n.thL.rotation.x = -.12 * up(v); n.shL.rotation.x = .22 * up(v); n.thR.rotation.x = -.12 * up(-v); n.shR.rotation.x = .22 * up(-v); n.head.rotation.y = S(t * .5 + k * 4) * .45; n.head.rotation.x = .05; arms(n, .05 + sw(t, 1.7) * .02, -.1); fore(n, -.2, -.45); n.uaL.rotation.z = -.07; n.uaR.rotation.z = .07; },
    walk(n, t, k = 0, p = t * 5) { const a = stride(p); n.thL.rotation.x = -a * .55 - .04; n.thR.rotation.x = a * .55 - .04; n.shL.rotation.x = .08 + up(S(p + 1.9)) * .95; n.shR.rotation.x = .08 + up(-S(p + 1.9)) * .95; n.hip.position.y = HIP - .035 + Math.abs(Math.cos(p)) * .04; n.hip.rotation.y = a * .10; n.hip.rotation.z = Math.cos(p) * .03; n.torso.rotation.y = -a * .20; n.torso.rotation.x = .07; n.head.rotation.y = a * .10 + S(t * .7 + k * 5) * .2; arms(n, a * .48, -a * .48); fore(n, -.25 - up(-a) * .35, -.25 - up(a) * .35); n.uaL.rotation.z = -.05; n.uaR.rotation.z = .05; },
    carry(n, t, k, p) { POSES.walk(n, t, k, p); n.torso.rotation.y *= .3; n.torso.rotation.x = -.09; n.head.rotation.x = .1; arms(n, -.62); fore(n, -.85); },
    /* 抡锤：慢慢举，停一下，快速砸，回弹 */
    hammer(n, t, k = 0) { const p = (t * .95 + k) % 1, a = p < .5 ? S(p * Math.PI) : p < .58 ? 1 : p < .68 ? 1 - (p - .58) / .1 * 1.12 : -.12 + (p - .68) * .37, hit = p > .68 && p < .76 ? 1 : 0; n.uaR.rotation.x = -.95 - a * 1.35; n.laR.rotation.x = -.35 - a * 1.0; n.uaL.rotation.x = -1.35; n.laL.rotation.x = -.35; n.torso.rotation.x = .13 - a * .14 + hit * .05; n.torso.rotation.y = -.1 + a * .28; n.head.rotation.y = -a * .22; n.head.rotation.x = .08; n.thL.rotation.x = -.38; n.shL.rotation.x = .4; n.thR.rotation.x = .16; n.shR.rotation.x = .12; n.hip.position.y = HIP - .05 - hit * .015; },
    crank(n, t) { const a = t * 4.4, c = Math.cos(a); n.hip.position.y = HIP - .12 + S(a) * .025; n.torso.rotation.x = .55 + S(a) * .10; n.torso.rotation.y = c * .10; arms(n, -1.25 + S(a) * .34); fore(n, -.45 + c * .4); n.thL.rotation.x = -.6; n.shL.rotation.x = .75; n.thR.rotation.x = .05; n.shR.rotation.x = .5; n.head.rotation.x = -.3; },
    search(n, t, k = 0) { const q = S(t * .8 + k * 5), a = sw(t, 5) * (.5 + .5 * Math.abs(q)); n.hip.position.y = .46; n.thL.rotation.x = -1.55; n.shL.rotation.x = 1.75; n.thR.rotation.x = -.25; n.shR.rotation.x = 1.75; n.torso.rotation.x = .5 + q * .08; n.torso.rotation.y = q * .2; arms(n, -1.0 + a * .25, -1.0 - a * .25); fore(n, -.5 - a * .3, -.5 + a * .3); n.head.rotation.x = q > .85 ? -.5 : .12; n.head.rotation.y = q > .85 ? .7 : 0; },
    sweep(n, t) { const a = sw(t, 2.6); n.torso.rotation.y = a * .42; n.hip.rotation.y = a * .12; n.torso.rotation.x = .24; n.head.rotation.x = .2; arms(n, -.85, -.6); fore(n, -.55, -.75); n.thL.rotation.x = -.18; n.thR.rotation.x = .14; n.shR.rotation.x = .1; },
    /* 坐着烤火：两种坐姿，搓手，偶尔往火里看 */
    sit(n, t, k = 0) { breathe(n, t); const q = S(t * .42 + k * 6), rub = q > .3 ? S(t * 8) * .08 : 0; n.hip.position.y = .47; n.thL.rotation.x = -1.42; n.thR.rotation.x = -1.42 + k * .25; n.shL.rotation.x = 1.3 + k * .2; n.shR.rotation.x = 1.4 - k * .5; n.thL.rotation.y = .15; n.thR.rotation.y = -.15; n.torso.rotation.x = .24 + k * .14 + sw(t, 1.3) * .015; n.head.rotation.x = -.05 + k * .12; n.head.rotation.y = S(t * .37 + k * 9) * .5; if (k < .55) { arms(n, -.95 + rub, -.95 - rub); fore(n, -.45); n.uaL.rotation.z = .16; n.uaR.rotation.z = -.16; } else { arms(n, -.55); fore(n, -.65 + rub); } },
    /* 端着碗吃：低头，一勺一勺送 */
    eat(n, t, k = 0) { POSES.sit(n, t, k); const p = Math.pow(up(S(t * 2.1 + k * 7)), .7); arms(n, -.62, -.55 - p * .35); fore(n, -1.0, -.8 - p * 1.15); n.uaL.rotation.z = .22; n.uaR.rotation.z = -.2; n.head.rotation.x = .22 - p * .1; n.head.rotation.y *= .4; },
    /* 紧张：半蹲，端着枪，一段一段地转头 */
    wary(n, t, k = 0) { const q = Math.sign(S(t * .7 + k * 6)); breathe(n, t * 1.6); n.hip.position.y = HIP - .09; n.thL.rotation.x = -.45; n.shL.rotation.x = .6; n.thR.rotation.x = .12; n.shR.rotation.x = .42; n.torso.rotation.x = .2; n.torso.rotation.y = q * .18; n.head.rotation.y = q * .55; arms(n, -.95, -.55); fore(n, -.75, -1.15); },
    /* 塔上放哨：枪横在身前，跟着探照灯慢慢看 */
    guard(n, t, k = 0) { POSES.stand(n, t, k); arms(n, -.75, -.45); fore(n, -1.0, -1.25); n.uaL.rotation.z = .25; n.uaR.rotation.z = -.1; },
    cheer(n, t, k = 0) { const a = Math.abs(S(t * 4.4 + k * 3)); n.hip.position.y = HIP + a * .10; n.shL.rotation.x = n.shR.rotation.x = (1 - a) * .25; n.thL.rotation.x = n.thR.rotation.x = -(1 - a) * .13; arms(n, -2.6 - a * .2, k > .5 ? -.5 : -2.6 - a * .2); fore(n, -.35, k > .5 ? -1.2 : -.35); n.uaL.rotation.z = -.25; n.uaR.rotation.z = .2; n.head.rotation.x = -.2; },
    /* 丧尸站着：肩膀塌、手臂垂着晃，头歪一边，隔一阵抽一下。不举手、不拖腿、不盯着东西看 */
    lurk(n, t, k = 0) { const a = S(t * 1.1 + k * 9), tw = Math.pow(up(S(t * .63 + k * 20)), 24) * S(t * 23), side = k > .5 ? 1 : -1; n.hip.position.y = HIP - .04; n.hip.rotation.z = a * .04; n.torso.rotation.x = .24 + k * .16 + S(t * 1.1 + k * 9 - .8) * .05; n.torso.rotation.z = S(t * 1.1 + k * 9 - .6) * .09 + side * .06; n.torso.rotation.y = side * .12 + tw * .1; n.head.rotation.z = side * (.30 + a * .06); n.head.rotation.x = .10 - k * .3 + tw * .3; arms(n, -.24 - k * .12 + S(t * 1.1 + k * 9 - 1.4) * .10, -.18 + S(t * 1.1 + k * 9 - 1.9) * .12); fore(n, -.12 - k * .3, -.25); n.uaL.rotation.z = .10; n.uaR.rotation.z = -.10; n.thL.rotation.x = -.12 - a * .05; n.shL.rotation.x = .2; n.thR.rotation.x = .10; n.shR.rotation.x = .16; },
    /* 丧尸走：像半夜刚出酒吧的人，上身先栽出去，脚再赶上，两步长短不一 */
    shamble(n, t, k = 0, p = t * 3) { const a = stride(p), late = S(p - .9), side = k > .5 ? 1 : -1; n.hip.position.y = HIP - .05 + Math.abs(Math.cos(p)) * .025; n.hip.rotation.z = Math.cos(p) * .07; n.thL.rotation.x = -a * .36 - .06; n.thR.rotation.x = a * .28 - .02; n.shL.rotation.x = .12 + up(S(p + 1.8)) * .55; n.shR.rotation.x = .10 + up(-S(p + 1.8)) * .38; n.torso.rotation.x = .26 + k * .12 + late * .09; n.torso.rotation.z = Math.cos(p - .7) * .15; n.torso.rotation.y = late * .16; n.head.rotation.z = side * .25 + Math.cos(p - 1.5) * .14; n.head.rotation.x = -.08 - late * .1; arms(n, -.3 - k * .5 + S(p - 1.4) * .2, -.22 + S(p - 1.9) * .22); fore(n, -.2 - k * .3, -.3); n.uaL.rotation.z = .08; n.uaR.rotation.z = -.08; },
    /* 贴到墙上：整个身子压上去，两只手轮流扒、砸 */
    claw(n, t, k = 0) { const p = t * 2.1 + k * 9, a = S(p), c = S(p * 1.31 + 2); n.hip.position.y = HIP - .05; n.hip.position.z = .10 + up(a) * .06; n.torso.rotation.x = .16 + up(a) * .10; n.torso.rotation.y = a * .22; n.torso.rotation.z = c * .08; n.head.rotation.x = -.22; n.head.rotation.z = c * .3; arms(n, -1.75 - up(a) * .65, -1.6 - up(-a) * .7); fore(n, -.45 + up(a) * .3, -.4 + up(-a) * .3); n.thL.rotation.x = -.22; n.shL.rotation.x = .3; n.thR.rotation.x = .3 + a * .05; n.shR.rotation.x = .12; }
  };
  /* 抬头看镜头、挥手：叠在原来的动作上，慢进慢出 */
  function greet(n, a) {
    const w = Math.min(1, a.greet * 2.5, (2.6 - a.greet) * 4), d = Math.max(-1.7, Math.min(1.7, Math.atan2(S(a.face - a.ry), Math.cos(a.face - a.ry)))), mix = (o, k, v) => { o.rotation[k] += (v - o.rotation[k]) * w; };
    mix(n.torso, 'y', d * .4); mix(n.head, 'y', d * .6); mix(n.head, 'x', -.35); mix(n.head, 'z', 0); if (a.tool != 'crate') { mix(n.uaL, 'x', -2.5); mix(n.uaL, 'z', -.35 + S(a.t * 9) * .12); mix(n.laL, 'x', -.3); }
  }
  /* 换动作时用四分之一秒过渡，不会一格跳过去 */
  const JOINT = ['hip', 'torso', 'head', 'uaL', 'uaR', 'laL', 'laR', 'thL', 'thR', 'shL', 'shR'];
  function blend(n, a) {
    const v = a.now || (a.now = new Float32Array(35)), read = f => { JOINT.forEach((k, i) => { const r = n[k].rotation; f(i * 3, r.x, r.y, r.z, r); }); };
    if (a.was != a.pose) { a.old = a.was ? v.slice() : null; a.was = a.pose; a.at = a.t; }
    const w = a.old ? Math.min(1, Math.max(0, a.t - a.at) / .28) : 1; if (w >= 1) a.old = null;
    if (a.old) { const e = w * w * (3 - 2 * w), o = a.old, m = (x, y) => x + (y - x) * e; read((i, x, y, z, r) => r.set(m(o[i], x), m(o[i + 1], y), m(o[i + 2], z))); n.hip.position.y = m(o[33], n.hip.position.y); n.hip.position.z = m(o[34], n.hip.position.z); }
    read((i, x, y, z) => { v[i] = x; v[i + 1] = y; v[i + 2] = z; }); v[33] = n.hip.position.y; v[34] = n.hip.position.z;
  }
  /* list: [{x,y,z,ry,scale,pose,t,k 个体差异 0 到 1,ph 走了多远算出的步子,tool,col:{top,leg,hair,skin},wear:[],miss:[]}] */
  function crowd(geos, max, material = Engine.matFigure) {
    const n = rig(), g = new T.Object3D(), keys = PARTS.filter(k => geos[k]), mesh = {}, c = new T.Color(), opt = new Set([...HAIR, 'cap', 'beanie', 'pack', 'vest', 'gore']), tools = new Set(TOOLS), W1 = [1, 1, 1], none = [];
    const paint = k => TOP.includes(k) ? 'top' : LEG.includes(k) ? 'leg' : HAIR.includes(k) ? 'hair' : 'skin', slot = Object.fromEntries(keys.map(k => [k, paint(k)]));
    for (const k of keys) { const m = mesh[k] = new T.InstancedMesh(geos[k], material, max); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; m.setColorAt(0, c.set(1, 1, 1)); m.count = 0; g.add(m); }
    g.show = list => {
      const cnt = {}; for (const k of keys) cnt[k] = 0; // 只画真正有的零件
      list.forEach(a => {
        for (const k in n) { const r = n[k].userData.r; if (r) n[k].rotation.set(r[0], r[1], r[2]); else n[k].rotation.set(0, 0, 0); } n.hip.position.set(0, HIP, 0); n.torso.scale.z = 1;
        n.root.position.set(a.x, a.y || 0, a.z); n.root.rotation.y = a.ry || 0; n.root.scale.setScalar(a.scale || 1.2);
        (POSES[a.pose] || POSES.stand)(n, a.t, a.k || 0, a.ph); blend(n, a); if (a.greet > 0) greet(n, a); n.root.updateMatrixWorld(true); const col = a.col || none, wear = a.wear || none, miss = a.miss || none;
        for (const k of keys) { if (tools.has(k) ? a.tool != k : opt.has(k) ? !wear.includes(k) : miss.includes(k)) continue; const i = cnt[k]++, q = col[slot[k]] || W1; mesh[k].setMatrixAt(i, n[k].matrixWorld); mesh[k].setColorAt(i, c.setRGB(q[0], q[1], q[2])); }
      });
      for (const k of keys) { mesh[k].count = cnt[k]; mesh[k].visible = cnt[k] > 0; mesh[k].instanceMatrix.needsUpdate = true; mesh[k].instanceColor.needsUpdate = true; }
    };
    return g;
  }
  return { survivor, shade, crowd, POSES };
})();
