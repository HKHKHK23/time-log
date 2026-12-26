/* 动作。每个姿势是「第 t 秒时手脚头在哪」：
   手 r、l：[x, y, z, 肘]（弧度，肘往上弯是正数），或 {room:[x,y,z], on:1} 落在房间里的一点（on = 手底贴着那个高度），或 {body:[x,y,z]} 落在自己身上的一点（站直时的坐标），或 {mix:[甲, 乙, 0..1]}
   腿 legs：'sit'、'stand'，或 [右胯, 右膝, 左胯, 左膝, 张开]；头 h：[左右, 上下, 歪]，左右写 'cam' 就看镜头；lean 前倾，tw 拧腰，up 离地 */
const Acts = (() => {
  const S = Math.sin, C = Math.cos, PI = Math.PI, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
  const ramp = (t, a, b) => ease((t - a) / (b - a)), pulse = (t, a, b, c, d) => ramp(t, a, b) * (1 - ramp(t, c, d)), pos = x => Math.max(0, x);
  const KEY = 15.7, TOP = 15, PADY = 15.55;
  const at = (x, y, z, o) => ({ room: [x, y, z], on: 1, ...o }), me = (x, y, z, o) => ({ body: [x, y, z], ...o }), mix = (a, b, k) => ({ mix: [a, b, k] });
  /* 打字：两只手各在键盘一半，落点小范围换，一根根敲下去 */
  const key = (t, side, k = 1) => { const n = Math.floor(t * 5 + side * .5), j = Vox.hash(n, side, 4), z = side ? -9.6 : -5.6; return at(5.5 + (j - .5) * .8, KEY + pos(S(t * 31 * .5 + side * 2)) * .5 * k, z + (Vox.hash(n >> 1, side, 7) - .5) * 1.6); };
  const REST_L = at(5.4, KEY, -9.6), REST_R = at(5.4, KEY, -5.6), MOUSE = t => at(2.2 + S(t * 1.3) * .35, TOP + .75, -3.2 + S(t * .9) * .4), KNEE_R = me(-2.4, 14.6, 5.4), KNEE_L = me(2.4, 14.6, 5.4), HANG = s => [.05, 0, s * .06, .12];
  const MUG = at(4.5, TOP + 1.2, -1.9), mouth = me(-1, 25, 7), CHIN = me(-1.4, 22.6, 5.6);
  const sway = (t, a = .02) => a * S(t * 1.6);
  const P = {
    /* —— 坐着做事 —— */
    type: t => ({ r: key(t, 0), l: key(t, 1), legs: 'sit', h: [-.62 + S(t * .4) * .12, .06 + S(t * 1.7) * .02, 0], lean: .1 + sway(t, .012) }),
    fast: t => ({ r: key(t * 1.8, 0, 1.5), l: key(t * 1.8, 1, 1.5), legs: 'sit', h: [-.5, .1, S(t * 4) * .02], lean: .13 + sway(t * 3, .012) }),
    mouse: t => ({ r: MOUSE(t), l: key(t * .6, 1, .6), legs: 'sit', h: [-.56 + S(t * .7) * .16, .04, S(t * .5) * .04], lean: .07 }),
    note: t => ({ r: at(2.1 + S(t * 7) * .22 + S(t * .5) * .5, PADY + .2, -8 + S(t * 1.1) * .9), l: at(1.2, PADY, -11.4), legs: 'sit', h: [-.55, .34 + S(t * 2) * .03, .05], lean: .16 }),
    read: t => { const k = pulse(t % 6, 4.6, 5, 5.3, 5.7); return { r: mix(me(-2.2, 18.8, 8), me(1.6, 19.8, 8.6), k), l: me(3, 18.8, 8), legs: 'sit', h: [S(t * 1.05) * .1, .38, 0], lean: -.02 }; },
    chin: t => ({ r: CHIN, l: at(5, KEY, -9.4), legs: 'sit', h: [-.72 + S(t * .5) * .1, -.02 + S(t * .8) * .06, .1], lean: .12 }),
    tube: t => ({ r: me(-3.4 + S(t * 3) * .5, 25.4, 10), l: at(2, TOP, -11.6), legs: 'sit', h: [-.6, -.04, .06], lean: .02 }),
    eat: t => { const k = pulse(t % 3.2, .5, 1.1, 1.9, 2.5); return { r: mix(at(2.6, TOP + 3.6, -6.6), me(-1.2, 24, 8.4), k), l: at(1.3, TOP + .6, -8.8), legs: 'sit', h: [-.68, .26 - k * .22 + (k > .9 ? S(t * 16) * .03 : 0), 0], lean: .14 - k * .06 }; },
    slurp: t => { const k = pulse(t % 6, .4, 1.2, 4, 5); return { r: mix(at(2.4, TOP + .8, -5.4), me(-2.6, 23.6, 8), k), l: mix(at(2.4, TOP + .8, -9.6), me(2.6, 23.6, 8), k), legs: 'sit', h: [-.5 - (1 - k) * .2, .1 - k * .24, 0], lean: .1 - k * .12, bowl: k }; },
    full: t => ({ r: me(-1 + S(t * 3) * .9, 16.6 + C(t * 3) * .5, 4.6), l: me(3.4, 15.6, 4.8), legs: 'sit', h: ['cam', -.12, S(t * 1.1) * .06], lean: -.16 }),
    pad: t => ({ r: me(-2.7 + S(t * 9) * .1, 17.4, 7.4), l: me(2.7 + S(t * 7) * .1, 17.4, 7.4), legs: 'sit', h: [-.2 + S(t * .9) * .1, .08, S(t * 1.6) * .1], lean: -.04 + S(t * 1.6) * .03, tw: S(t * 1.6) * .1 }),
    padWin: t => ({ r: [-2.7 + S(t * 9) * .15, 0, -.35, .5], l: [-2.7 - S(t * 9) * .15, 0, .35, .5], legs: 'sit', h: ['cam', -.18, S(t * 9) * .08], lean: -.08 }),
    phone: t => ({ r: me(-1.6, 21, 7.6), l: mix(KNEE_L, me(.6, 21, 9), pulse(t % 2.6, .6, .9, 1.2, 1.5)), legs: 'sit', h: [-.06, .34 + S(t * .8) * .03, .04], lean: -.06 }),
    idle: t => ({ r: KNEE_R, l: me(2.4, 14.6 + pos(S(t * 9)) * .5 * (t % 7 < 2), 5.4), legs: 'sit', h: ['cam', .02 + S(t * 1.1) * .03, S(t * .45) * .06], lean: -.03 + sway(t) }),
    lookup: t => ({ r: me(-4.4, 27.6, 3, { out: 1 }), l: me(4.4, 27.6, 3, { out: 1 }), legs: 'sit', h: [-.5 + S(t * .5) * .2, -.2, 0], lean: -.07 + sway(t) }),
    doze: t => { const k = .5 + .5 * S(t * .8); return { r: me(-1.2, 23.4, 5.2), l: at(4, KEY, -9), legs: 'sit', h: [-.45, .24 + k * .22, .14], lean: .1 + k * .05, shut: 1 }; },
    nap5: t => { const k = pulse(t, 0, 1.8, 4.6, 5.8); return { r: at(3.2, TOP + .7, -9.6), l: at(3.6, TOP + .7, -5.6), legs: 'sit', h: [-.4, .1 + k * .32, k * .16], lean: .12 + k * .22 + sway(t, .01), shut: k > .5 }; },
    deskNap: t => ({ r: at(3.2, TOP + .7, -9.6), l: at(3.6, TOP + .7, -5.6), legs: 'sit', h: [-.3, .42 + S(t * 1.1) * .015, .16 + S(t * .3) * .03], lean: .34 + S(t * 1.1) * .012, shut: 1 }),
    leanNap: t => ({ r: me(-1.4, 15.6 + S(t * 1.2) * .15, 4.6), l: me(1.4, 15.6 + S(t * 1.2) * .15, 4.8), legs: 'sit', h: [S(t * .16) * .3, -.2 + S(t * 1.2) * .03, .16 + S(t * .16) * .1], lean: -.06 + S(t * 1.2) * .012, shut: 1 }),
    yawn: t => { const k = pulse(t, .3, 1.2, 2.6, 3.4); return { r: mix(KNEE_R, me(-.8, 24.4, 6.4), k), l: mix(KNEE_L, [-2.4, 0, .7, .9], k), legs: 'sit', h: [-.2, .06 - k * .3, k * .08], lean: -.03 - k * .03, shut: k > .4 }; },
    padHot: t => ({ r: me(-2.7 + S(t * 16) * .16, 19.2, 7.6), l: me(2.7 + S(t * 13) * .16, 19.2, 7.6), legs: 'sit', h: [-.24 + S(t * 1.4) * .12, .1, S(t * 2.4) * .2], lean: .12 + S(t * 2.4) * .04, tw: S(t * 2.4) * .14 }),
    eatPhone: t => { const k = pulse(t % 5, 2.6, 3.2, 4, 4.6); return { r: me(-1.6, 20.4, 7.8), l: mix(at(1.3, TOP + .6, -9.4), me(1.4, 24, 7), k), legs: 'sit', h: [-.1, .32 - k * .1, 0], lean: .04 }; },
    /* —— 坐着的小动作 —— */
    stretch: t => { const k = pulse(t, 0, 1, 2.8, 3.7); return { r: mix(REST_R, [-2.9, 0, -.42, .25], k), l: mix(REST_L, [-2.9, 0, .42, .25], k), legs: 'sit', h: [-.6 * (1 - k * .5), .06 - k * .32, k * S(t * 2) * .06], lean: .1 - k * .26, shut: k > .8 }; },
    drink: t => { const a = ramp(t, 0, .8), b = pulse(t, 1, 1.9, 3.9, 4.8), z = ramp(t, 4.9, 5.6), s = pulse(t, 2, 2.4, 3.4, 3.8); return { r: mix(mix(mix(REST_R, MUG, a), mouth, b), REST_R, z), l: REST_L, legs: 'sit', h: [-.6 - a * .1 + b * .1, .08 - s * .26, 0], lean: .1 - b * .12, mug: t > .85 && t < 4.85 }; },
    spin: t => ({ r: at(3.4, TOP + 3.6, -5.6), l: CHIN2, legs: 'sit', h: [-.62, .16, .1], lean: .12, roll: t * 11 }),
    eyes: t => { const k = pulse(t, 0, .6, 2.4, 3); return { r: mix(REST_R, me(-2 + S(t * 9) * .4, 26.8, 6.4), k), l: mix(REST_L, me(2 - S(t * 9) * .4, 26.8, 6.4), k), legs: 'sit', h: [-.6 + k * .2, .06 + k * .18, 0], lean: .1, shut: k > .3 }; },
    neck: t => { const k = pulse(t, 0, .6, 3.4, 4); return { r: mix(REST_R, me(-4.4, 23.6, 1, { out: 1.2 }), k), l: REST_L, legs: 'sit', h: [-.6, .06 + k * C(t * 2.6) * .2, k * S(t * 2.6) * .36], lean: .06 }; },
    scratch: t => { const k = pulse(t, 0, .6, 2.6, 3.2); return { r: mix(REST_R, me(-3.4 + S(t * 15) * .5, 32.6, 1.6, { out: 2.4 }), k), l: REST_L, legs: 'sit', h: [-.6, .1, -.1 * k], lean: .08 }; },
    back: t => { const k = pulse(t, 0, 1, 4, 5); return { r: mix(REST_R, KNEE_R, k), l: mix(REST_L, KNEE_L, k), legs: 'sit', h: [-.6 + k * S(t * 1.4) * .4, .06 - k * .1, 0], lean: .1 - k * .28 }; },
    turnchair: t => ({ r: KNEE_R, l: KNEE_L, legs: 'sit', h: [0, -.06, 0], lean: -.06 }),
    slide: t => ({ r: me(-3, 18.6, 3.8, { out: 0 }), l: me(3, 18.6, 3.8, { out: 0 }), legs: 'sit', h: [0, .06, 0], lean: .1, face: 1 }),
    glance: t => { const k = pulse(t, 0, .5, 2.6, 3.2); return { r: key(t, 0, 1 - k), l: key(t, 1, 1 - k), legs: 'sit', h: ['cam', .04, k * .07], lean: .06, soft: k }; },
    fist: t => { const k = pulse(t, 0, .4, 1.6, 2.2); return { r: mix(REST_R, [-1.9, 0, -.25, 1.5 + S(t * 12) * .25], k), l: REST_L, legs: 'sit', h: [-.6, -.1 * k, 0], lean: .06 }; },
    /* —— 站着、走着 —— */
    stand: t => ({ r: HANG(-1), l: HANG(1), legs: 'stand', h: [0, 0, 0], lean: sway(t, .01) }),
    walk: (t, w) => { const g = S(w); return { r: [-g * .55, 0, -.05, .25 + pos(-g) * .4], l: [g * .55, 0, .05, .25 + pos(g) * .4], legs: [g * .55, pos(C(w)) * .7, -g * .55, pos(-C(w)) * .7, 0], h: [0, 0, 0], lean: .03, up: Math.abs(S(w)) * -.25 }; },
    /* 贴着桌边走、退着坐：手收在胸前，不扫到桌子和窗帘 */
    step: (t, w) => { const g = S(w); return { r: me(-3.6, 18.4 + g * .5, 4.4, { out: 0 }), l: me(3.6, 18.4 - g * .5, 4.4, { out: 0 }), legs: [g * .4, pos(C(w)) * .5, -g * .4, pos(-C(w)) * .5, 0], h: [0, .08, 0], lean: .04 }; },
    rise: () => ({ r: me(-3, 14, 5), l: me(3, 14, 5), legs: 'stand', h: [0, .1, 0], lean: .14 }),
    window: t => { const k = pulse(t, .3, 1.2, 5.2, 6); return { r: [-.1, 0, -.1, .2], l: mix(HANG(1), me(4.4, 23, 6.6), k), legs: 'stand', h: [S(t * .7) * .24, -.08, 0], lean: .04 }; },
    armsup: t => { const k = pulse(t, 0, 1, 3, 4); return { r: mix(HANG(-1), [-2.9, 0, -.4, .2], k), l: mix(HANG(1), [-2.9, 0, .4, .2], k), legs: 'stand', h: [0, -.3 * k, 0], lean: -.08 * k, tw: k * S(t * 2) * .3, shut: k > .8 }; },
    sheets: t => ({ r: at(2, TOP + 1, -14.6), l: at(2.6, TOP + 1 + pos(S(t * 6)) * .8, -17), legs: 'sit', h: [-.1, .3, 0], lean: -.02, tw: .08 }),
    /* —— 健身房。bb 是杠铃中心在身上的位置；rest 是这个动作还剩几秒，收尾时把杠铃放回架上 —— */
    benchUp: t => ({ r: me(-6.6, 21, 5, { out: 1 }), l: me(6.6, 21, 5, { out: 1 }), legs: BENT, h: [0, .1, 0] }),
    press: (t, w, rest = 9) => { const on = Math.min(ramp(t, .1, 1.1), ramp(rest, .1, 1.1)), k = .5 - .5 * C(Math.max(0, t - 1.1) * 2.3), y = 26.2 - 5 * on, z = 9 - on * k * 4.6; return { r: me(-7.6, y, z, { out: 1 }), l: me(7.6, y, z, { out: 1 }), legs: BENT, h: [0, .1, 0], bb: [0, y, z] }; },
    squat: (t, w, rest = 9) => { const k = Math.min(ramp(t, .8, 1.6), ramp(rest, .3, 1.1)) * (.5 - .5 * C(Math.max(0, t - .8) * 2)); return { r: me(-8.4, 22.6, -2.6, { out: 1.6 }), l: me(8.4, 22.6, -2.6, { out: 1.6 }), legs: [-1.35 * k, 1.8 * k, -1.35 * k, 1.8 * k, .14], h: [0, -.3 * k - .02, 0], lean: .42 * k, bb: [0, 22.4, -4.4] }; },
    curl: t => { const a = .5 - .5 * C(t * 2.4), b = .5 + .5 * C(t * 2.4); return { r: [-.12 - a * .3, 0, -.08, .15 + a * 2.05], l: [-.12 - b * .3, 0, .08, .15 + b * 2.05], legs: [0, 0, 0, 0, .1], h: [(a - b) * .14, .08, 0], lean: -.02, tw: (b - a) * .06 }; },
    overhead: t => { const k = .5 - .5 * C(t * 2.1); return { r: mix(me(-8, 23.4, 2.2, { out: 1.6 }), me(-7.4, 31.6, .6, { out: 1.6 }), k), l: mix(me(8, 23.4, 2.2, { out: 1.6 }), me(7.4, 31.6, .6, { out: 1.6 }), k), legs: [0, 0, 0, 0, .12], h: [0, -.1 * k, 0], lean: -.03 }; },
    run: t => { const w = t * 9.4, g = S(w); return { r: [-g * .9, 0, -.05, 1.5], l: [g * .9, 0, .05, 1.5], legs: [-pos(-g) * 1.1 + pos(g) * .3, pos(C(w)) * 1 + .3, -pos(g) * 1.1 + pos(-g) * .3, pos(-C(w)) * 1 + .3, 0], h: [0, 0, 0], lean: .1, up: g ** 4 * 1.5 }; },
    stroll: t => { const w = t * 5.4, g = S(w); return { r: [-g * .55, 0, -.05, .25 + pos(-g) * .4], l: [g * .55, 0, .05, .25 + pos(g) * .4], legs: [g * .55, pos(C(w)) * .7, -g * .55, pos(-C(w)) * .7, 0], h: [0, 0, 0], lean: .03, up: Math.abs(S(w)) * -.25 }; },
    sip: t => { const k = pulse(t, .5, 1.3, 3.6, 4.4); return { r: mix([-.3, 0, -.06, 1.1], me(-1.2, 24.4, 6.6), k), l: HANG(1), legs: 'stand', h: [0, -.24 * k, 0], lean: -.05 * k }; },
    towel: t => ({ r: me(-2.6 + S(t * 5) * 1.6, 26.4 + C(t * 5) * .8, 6), l: [-.1, 0, .3, .9], legs: 'stand', h: [S(t * 2.5) * .1, .12, 0], lean: .04, shut: S(t * 5) > .2 }),
    lunge: t => { const k = .5 - .5 * C(t * 1.5); return { r: me(-4.4, 13.4, 3), l: me(4.4, 13.4, 3), legs: [-.3 - k * .8, .3 + k * 1, .3 + k * .35, .1 + k * .5, .03], h: [0, -.04, 0], lean: .04 }; },
    side: t => { const s = S(t * 1.2); return { r: [0, 0, -(.2 + 2.6 * pos(s)), .2], l: [0, 0, .2 + 2.6 * pos(-s), .2], legs: [0, 0, 0, 0, .2], h: [0, 0, s * .2], roll2: -s * .3 }; },
    sweep: (t, w) => { const s = S(t * 3.2), g = S(w) * .4; return { r: me(-.8 + s * 1.2, 17.6, 6.4), l: me(-.2 + s * .1, 21.4, 5.6), legs: [g, pos(C(w)) * .4, -g, pos(-C(w)) * .4, 0], h: [s * .12, .3, 0], lean: .14, tw: s * .2, broom: s }; },
    wipe: t => ({ r: at(2 + S(t * 4) * 1.1, TOP + 1.1, -4.2 + C(t * 4) * .7), l: at(4.4, KEY, -9.4), legs: 'sit', h: [-.4, .3, 0], lean: .16, tw: S(t * 4) * .06 }),
    bedmake: t => { const k = .5 + .5 * S(t * 2.4); return { r: me(4.4, 15 + k * 7, 8.6 - k * 1.4), l: me(-4.4, 15 + k * 7, 8.6 - k * 1.4), legs: [-.12, .1, .1, .05, .08], h: [0, .3 - k * .2, 0], lean: .3 - k * .2, flap: k }; },
    carry: (t, w) => { const g = S(w); return { r: me(-4, 15.6, 7.4), l: me(4, 15.6, 7.4), legs: [g * .45, pos(C(w)) * .6, -g * .45, pos(-C(w)) * .6, 0], h: [0, .04, 0], lean: -.08 }; },
    lieArm: t => ({ r: [-.1, 0, -.04, .1], l: me(.6, 33.4, 5.2, { out: 1.6 }), legs: [0, 0, 0, 0, .08], h: [-.12, .04, -.06], shut: 1 }),
    lieHug: t => ({ r: [-.05, 0, 0, .05], l: [-.05, 0, .05, .05], legs: [0, 0, 0, 0, .02], h: [-.3, .06, -.05], shut: 1 }),
    lie: t => ({ r: [-.25, 0, .04, .5], l: [-.25, 0, -.04, .5], legs: [0, 0, 0, 0, .06], h: [S(t * .09) > .3 ? -.7 : .1, .05, 0], shut: 1 }),
    /* —— 洗手台前 —— */
    brush: t => ({ r: me(-1.6 + S(t * 13) * .7, 24.4, 6.6), l: [-.1, 0, .06, .3], legs: 'stand', h: [S(t * .6) * .12, .04, S(t * 1.1) * .05], lean: .04 }),
    splash: t => { const k = .5 - .5 * C(t * 1.6); return { r: mix(me(-1.7, 22.5, 7.6), me(-1.8, 25, 6.6), k), l: mix(me(1.7, 22.5, 7.6), me(1.8, 25, 6.6), k), legs: [-.1, .1, -.1, .1, .04], h: [0, .4 - k * .14, 0], lean: .3 - k * .1, shut: k > .4 }; },
    dry: t => ({ r: me(-3.6 + S(t * 8) * .6, 28.6 + C(t * 8) * .5, 5, { out: 1.4 }), l: me(3.6 + S(t * 8) * .6, 28.6 - C(t * 8) * .5, 5, { out: 1.4 }), legs: 'stand', h: [0, .16 + S(t * 8) * .03, S(t * 4) * .06], lean: .06, shut: 1 }),
    mirror: t => ({ r: me(-3.4 + S(t * 2.4) * .6, 30, 5, { out: 1.8 }), l: HANG(1), legs: 'stand', h: [S(t * .8) * .3, -.02, S(t * .8) * .06], lean: .05 }),
    dance: t => { const s = S(t * 5); return { r: [-.4, 0, -1.3 - s * .9, .8], l: [-.4, 0, 1.3 - s * .9, .8], legs: [-pos(s) * .7, pos(s) * 1.1, -pos(-s) * .7, pos(-s) * 1.1, .06], h: [0, 0, s * .16], roll2: s * .08, tw: s * .24, up: Math.abs(s) * .7 }; },
  };
  const BENT = [.28, 1.25, .28, 1.25, .3]; /* 躺在长凳上，脚踩地 */
  const CHIN2 = me(1.4, 22.6, 5.6);
  /* 点一下画面：招手；做完一件长的：欢呼。只动上半身，坐着站着都能用 */
  const OVER = { wave: t => ({ l: null, r: [-.2, 0, -2.3 + S(t * 11) * .28, .35], h: ['cam', -.08, .08] }), cheer: t => ({ r: [-2.8, 0, -.4 - S(t * 12) * .2, .3], l: [-2.8, 0, .4 + S(t * 12) * .2, .3], h: ['cam', -.16, S(t * 6) * .06] }) };
  /* 地方。床尾到近墙只有 24 像素，站位和朝向别让手脚越过墙。sink 洗手台前，out 房门外（看不见）。sit 坐着；走动都从椅子后面让出来再走 */
  const PLACE = { sit: {}, turn: {}, floor: { x: 24, z: 28, r: 1 }, face: { x: 24, z: 29.4, r: .2 }, lane: { x: 22, z: 29.2, r: .1 }, curtain: { x: 9, z: 24.6, r: -2.6 }, low: { x: 24, z: 27.8, r: .1 }, foot: { x: 30, z: 28.8, r: PI }, bed: {}, sink: { x: 85.4, z: -12.4, r: PI / 2 }, out: { x: 61.2, z: 98, r: 0 }, ...Gym.PLACE };
  /* 动作表：p 姿势，w 在哪，d 几秒（最短、最长），i 手里拿什么 */
  const A = {
    type: { p: 'type', w: 'sit', d: [10, 18] }, mouse: { p: 'mouse', w: 'sit', d: [8, 14] }, note: { p: 'note', w: 'sit', d: [10, 18], i: 'pen' }, read: { p: 'read', w: 'turn', d: [10, 18], i: 'book' }, chin: { p: 'chin', w: 'sit', d: [6, 10] }, tube: { p: 'tube', w: 'sit', d: [7, 11], i: 'tube' },
    eat: { p: 'eat', w: 'sit', d: [12, 20], i: 'stick' }, slurp: { p: 'slurp', w: 'sit', d: [6, 12] }, eatwatch: { p: 'mouse', w: 'sit', d: [6, 9] }, full: { p: 'full', w: 'turn', d: [5, 8] },
    pad: { p: 'pad', w: 'turn', d: [12, 20], i: 'pad' }, padWin: { p: 'padWin', w: 'turn', d: [3, 4], i: null }, fast: { p: 'fast', w: 'sit', d: [10, 16] }, phone: { p: 'phone', w: 'turn', d: [10, 16], i: 'phone' }, idle: { p: 'idle', w: 'turn', d: [8, 14] }, lookup: { p: 'lookup', w: 'turn', d: [6, 11] }, doze: { p: 'doze', w: 'sit', d: [14, 24] }, nap5: { p: 'nap5', w: 'sit', d: [6, 6] },
    stretch: { p: 'stretch', w: 'sit', d: [3.8, 3.8] }, drink: { p: 'drink', w: 'sit', d: [5.8, 5.8] }, spin: { p: 'spin', w: 'sit', d: [4, 6], i: 'pen' }, eyes: { p: 'eyes', w: 'sit', d: [3.1, 3.1] }, neck: { p: 'neck', w: 'sit', d: [4.1, 4.1] }, scratch: { p: 'scratch', w: 'sit', d: [3.3, 3.3] }, back: { p: 'back', w: 'sit', d: [5, 5] }, glance: { p: 'glance', w: 'sit', d: [3.3, 3.3] }, fist: { p: 'fist', w: 'sit', d: [2.3, 2.3] }, sheets: { p: 'sheets', w: 'sit', d: [4, 5] },
    window: { p: 'window', w: 'curtain', d: [6.2, 8] }, armsup: { p: 'armsup', w: 'floor', d: [4.1, 4.1] }, pace: { p: 'walk', w: 'lane', d: [7, 10], path: [19, 31] },
    press: { p: 'press', w: 'bench', d: [16, 22], i: 'bar', g: 1 }, squat: { p: 'squat', w: 'rack', d: [16, 22], i: 'bar', g: 1 }, curl: { p: 'curl', w: 'bells', d: [12, 17], i: 'bell', g: 1 }, overhead: { p: 'overhead', w: 'bells', d: [10, 14], i: 'bell', g: 1 },
    run: { p: 'run', w: 'mill', d: [22, 34], g: 1 }, stroll: { p: 'stroll', w: 'mill', d: [9, 13], g: 1 }, sip: { p: 'sip', w: 'rest', d: [5, 6], i: 'bottle', g: 1 }, towel: { p: 'towel', w: 'rest', d: [4, 6], i: 'towel', g: 1 }, side: { p: 'side', w: 'mat', d: [8, 11], g: 1 }, lunge: { p: 'lunge', w: 'mat', d: [9, 13], g: 1 },
    sweep: { p: 'sweep', w: 'low', d: [14, 22], i: 'broom', path: [23, 32] }, bedmake: { p: 'bedmake', w: 'foot', d: [8, 11] }, wipe: { p: 'wipe', w: 'sit', d: [8, 12], i: 'cloth' }, carry: { p: 'carry', w: 'lane', d: [9, 14], i: 'box', path: [19, 31] },
    lie: { p: 'lie', w: 'bed', d: [40, 60] }, lieArm: { p: 'lieArm', w: 'bed', d: [30, 50] }, lieHug: { p: 'lieHug', w: 'bed', d: [30, 50] },
    deskNap: { p: 'deskNap', w: 'sit', d: [14, 20] }, leanNap: { p: 'leanNap', w: 'turn', d: [14, 20] }, yawn: { p: 'yawn', w: 'turn', d: [3.6, 3.6] }, padHot: { p: 'padHot', w: 'turn', d: [9, 14], i: 'pad' }, eatPhone: { p: 'eatPhone', w: 'sit', d: [9, 13], i: 'phone' },
    brush: { p: 'brush', w: 'sink', d: [14, 22], i: 'tooth' }, splash: { p: 'splash', w: 'sink', d: [7.8, 11.8] }, dry: { p: 'dry', w: 'sink', d: [6, 9], i: 'towel' }, mirror: { p: 'mirror', w: 'sink', d: [6, 9] },
    dance: { p: 'dance', w: 'face', d: [7, 9] }, out: { p: 'stand', w: 'out', d: [600, 600] }
  };
  /* 每件事：m 主动作轮着来，f 中间的小动作，w 起身的，k 一轮的顺序 */
  const SIT_F = ['stretch', 'drink', 'eyes', 'neck', 'scratch', 'back', 'glance', 'fist'];
  const JOB = {
    study: { m: ['type', 'note', 'read', 'mouse', 'chin'], f: [...SIT_F, 'spin', 'sheets'], w: ['window', 'armsup', 'pace'], k: 'mfmfmfmwmfmf' },
    play: { m: ['pad', 'fast', 'padHot', 'phone'], f: ['padWin', 'drink', 'stretch', 'scratch', 'fist'], w: ['armsup', 'dance'], k: 'mfmfmfmfmw' },
    eat: { m: ['eat', 'slurp', 'eatPhone', 'eatwatch'], f: ['drink', 'full', 'glance'], w: ['window'], k: 'mfmmfmmfmw' },
    gym: { m: ['press', 'squat', 'curl', 'run', 'overhead'], f: ['sip', 'towel'], w: ['side', 'lunge'], k: 'mfmmfmw' },
    run: { m: ['run'], f: ['stroll', 'sip', 'towel'], w: ['side', 'lunge'], k: 'mfmfmw' },
    chore: { m: ['sweep', 'wipe', 'carry', 'bedmake'], f: ['armsup'], w: ['window'], k: 'mmfmmmw' },
    misc: { m: ['phone', 'mouse', 'type', 'wipe'], f: [...SIT_F, 'sheets'], w: ['window', 'pace'], k: 'mfmfmfmw' },
    wash: { m: ['brush', 'splash', 'dry', 'mirror'], f: [], w: [], k: 'm' },
    wait: { m: ['idle', 'phone', 'lookup', 'read'], f: ['drink', 'stretch', 'neck', 'scratch'], w: ['window', 'pace', 'armsup'], k: 'mfmwmfmfmfmw' },
    sleep: { m: ['lie', 'lieArm', 'lieHug'], f: [], w: [], k: 'm' },
    out: { m: ['out'], f: [], w: [], k: 'm' }
  };
  return { P, A, JOB, OVER, PLACE, ease, clamp };
})();
