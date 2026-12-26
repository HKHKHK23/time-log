/* 屋里的人。样子只在这张表里改，改完重新合成。 */
const LOOK = {
  hair: 'short',      /* 头发：short 短发，long 过肩，cap 戴帽子 */
  hairColor: 0x2b2422,
  glasses: false,     /* 眼镜：true 戴上 */
  skin: 0xecc4a0,
  top: 0xe0a63e,      /* 上衣 */
  trousers: 0x39465c, /* 裤子 */
  shoes: 0xf3f1ea,    /* 鞋 */
  capColor: 0x3f5f8a  /* 帽子，hair 是 cap 时才用 */
};
Cast.def('me', '', ({ base, box }) => {
  const { art, tone, mul } = Vox, L = LOOK, H = tone(L.hairColor, .1), S = tone(L.skin, .025), W = 0xfaf8f3, K = 0x2a2a34, long = L.hair == 'long';
  const face = art(['HHHHHHHH', 'HHHHHHHH', 'HHhHHhsH', 'HssssssH', 'sWKssKWs', 'ssssssss', 'sssmmsss', 'ssssssss'], { H: L.hairColor, h: mul(L.hairColor, 1.25), W, K, m: mul(L.skin, .74), s: L.skin }, S);
  /* 侧面：靠脸的几列露出皮肤，耳朵前留鬓角 */
  const sideOf = (f, u, v, w, h, s) => { const front = f == 'r' ? u : w - 1 - u; return front < 4 && v > (front > 2 ? 4 : 2) || v > 5 && !long ? S(f, u, v, w, h, s) : H(f, u, v, w, h, s); };
  base('head', (f, u, v, w, h, s) => f == 'f' ? face(f, u, v, w, h, s) : f == 'd' ? S(f, u, v, w, h, s) : f == 'l' || f == 'r' ? sideOf(f, u, v, w, h, s) : f == 'b' && v > 6 && !long ? S(f, u, v, w, h, s) : H(f, u, v, w, h, s));
  box('head', -4.4, 30.4, -4.4, 8.8, 2.4, 8.2, H); box('head', -4.4, 26, -4.5, 8.8, 5, 1.4, H); box('head', -3.4, 32.8, -3, 5.6, .7, 5.4, H); box('head', -4.4, 30.2, 3.4, 5.4, 1.8, 1.1, H);
  if (long) { box('head', -4.6, 19, -4.8, 9.2, 12, 2.6, H); for (const x of [-4.8, 3.8]) box('head', x, 21, -2.6, 1, 10, 4.4, H); }
  if (L.hair == 'cap') { box('head', -4.7, 30, -4.7, 9.4, 3.4, 9.4, L.capColor); box('head', -4, 30, 4.6, 8, .8, 3, mul(L.capColor, .85)); }
  if (L.glasses) { for (const x of [-3.6, .6]) { box('head', x, 26.4, 4, 3, .5, .5, K); box('head', x, 28.2, 4, 3, .5, .5, K); for (const q of [0, 2.5]) box('head', x + q, 26.4, 4, .5, 2.3, .5, K); } box('head', -.6, 27.6, 4, 1.2, .5, .5, K); }
  /* 连帽衫：帽子垂在背后，胸前一个口袋，两根帽绳 */
  const top = tone(L.top, .035), dark = tone(mul(L.top, .86), .03);
  base('body', top); box('body', -4.3, 11.4, -2.3, 8.6, 1.6, 4.6, dark); box('body', -2.8, 13.4, 1.8, 5.6, 3.4, .5, dark); box('body', -3.6, 21.4, -3.7, 7.2, 2.8, 2, dark); box('body', -3.4, 22.6, -2.4, 6.8, 1.6, 5, dark); for (const x of [-1.6, 1]) box('body', x, 19.4, 2, .6, 3, .4, W);
  for (const k of ['armR', 'armL']) base(k, (f, u, v, w, h, s) => f == 'd' || v > 9 ? S(f, u, v, w, h, s) : (v > 8 ? dark : top)(f, u, v, w, h, s));
  const leg = tone(L.trousers, .06); for (const k of ['legR', 'legL']) base(k, (f, u, v, w, h, s) => f == 'd' || v > 10 ? mul(L.shoes, .8) : v > 8 ? L.shoes : leg(f, u, v, w, h, s));
  return { eye: [27, 1, mul(L.skin, .86)] };
});
