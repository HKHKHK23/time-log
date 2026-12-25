/* 避难所：被围起来的加油站。这里搭场景、演日常和丧尸来攻。
   外面只给状态（天数、墙、箱子、菜地、灯、人数、在做什么、白天黑夜），怎么演由这里决定；丧尸来攻只是看的，不改任何进度。 */
const Shelter = (canvas, opt = {}) => {
  const T = THREE, W = World, { def, set, name } = W, G = 8, H = G + 1, PI = Math.PI, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const s = { power: 1, wall: 6, crates: 3, beds: 1, posts: 0, people: 3, day: 1, act: 'idle', light: 'day' };
  let sd = 20261224; const R = () => { sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ sd >>> 15, 1 | sd); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const rr = (a, b) => a + R() * (b - a), pick = a => a[Math.floor(R() * a.length)], clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------- 方块 ---------- */
  for (const n of ['dirt', 'gravel', 'asph', 'line', 'conc', 'stone', 'cobble', 'mossy', 'sbrick', 'brick', 'brickM', 'brickO', 'oak', 'spruce', 'dark', 'wWhite', 'wRed', 'wGreen', 'wBlue', 'wSand', 'cRed', 'cWhite', 'cYel', 'cBlk', 'cBlue', 'cGray', 'tin', 'tinR', 'tinB', 'iron', 'crate', 'solar', 'winD', 'water', 'leafS', 'leafO', 'lampO']) def(n, n, { tread: /^(gravel|asph|line|conc|cobble)$/.test(n) });
  def('grass', { t: 'grassT', s: 'grassS', b: 'dirt' }); def('slog', { t: 'slogT', s: 'slog' }); def('olog', { t: 'ologT', s: 'olog' }); def('farm', { t: 'farmT', s: 'dirt', b: 'dirt' }, { tread: 1 }); def('barrel', { t: 'barrelT', s: 'barrelS' }); def('chest', { s: 'chestS', t: 'chestS', f: 'chestF' }, { sh: [[1, 0, 1, 15, 14, 15]] });
  def('craft', { t: 'craftT', s: 'craftS', b: 'oak' }); def('furnace', { t: 'stone', s: 'stone', f: 'furn' }, { em: 9 }); def('hay', { t: 'hayT', s: 'hayS' }); def('win', 'win', { em: 11, glow: 1 }); def('lamp', 'lamp', { em: 15, glow: 1 });
  const one = (n, t, sh, o = {}) => def(n, t, { sh, ...o }), cut = { cut: 1 }, glow = { em: 14, glow: 1 };
  one('bars', 'bars', [[0, 0, 7, 16, 16, 9]], cut); one('barsZ', 'bars', [[7, 0, 0, 9, 16, 16]], cut); one('vineF', 'vine', [[0, 0, 1, 16, 16, 1]], cut);
  for (const c of ['tuft', 'crop0', 'crop1', 'crop2', 'carrot']) def(c, c, { x: 1 }); def('fire', 'fire0', { x: 1, em: 15, glow: 1 });
  for (const n of ['spruce', 'cobble', 'tin', 'tinR', 'cRed', 'cWhite', 'conc']) { one(n + '_', n, [[0, 0, 0, 16, 8, 16]]); one(n + '^', n, [[0, 8, 0, 16, 16, 16]]); }
  for (const n of ['dark', 'wGreen']) for (const [k, b] of Object.entries({ S: [0, 8, 8, 16, 16, 16], N: [0, 8, 0, 16, 16, 8], E: [8, 8, 0, 16, 16, 16], W: [0, 8, 0, 8, 16, 16] })) one(n + k, n, [[0, 0, 0, 16, 8, 16], b]);
  const post = [6, 0, 6, 10, 16, 10]; one('fS', 'spruce', [post]); one('fSX', 'spruce', [post, [0, 12, 7, 16, 15, 9], [0, 6, 7, 16, 9, 9]]); one('fSZ', 'spruce', [post, [7, 12, 0, 9, 15, 16], [7, 6, 0, 9, 9, 16]]);
  one('spike', 'oak', [[6, 0, 6, 10, 11, 10], [7, 11, 7, 9, 15, 9]]); one('gate', 'door', [[0, 0, 1, 16, 16, 4]]); one('gateL', 'door', [[0, 0, 0, 3, 16, 16]]); one('gateR', 'door', [[13, 0, 0, 16, 16, 16]]);
  one('torch', 'torch', [[7, 0, 7, 9, 10, 9]], { ...glow, ...cut }); one('torchO', 'torchO', [[7, 0, 7, 9, 10, 9]], cut); one('wtorch', 'torch', [[7, 2, 1, 9, 12, 3]], { ...glow, ...cut }); one('wtorchO', 'torchO', [[7, 2, 1, 9, 12, 3]], cut);
  const lan = [[5, 1, 5, 11, 8, 11], [6, 8, 6, 10, 10, 10], [7, 10, 7, 9, 16, 9]]; one('lantern', 'lamp', lan, { em: 15, glow: 1 }); one('lanternO', 'lampO', lan); one('ladder', 'ladder', [[0, 0, 15, 16, 16, 15]], cut); one('ladderF', 'ladder', [[0, 0, 1, 16, 16, 1]], cut);
  one('bed', { t: 'bedR', s: 'oak', b: 'oak' }, [[0, 3, 0, 16, 9, 16]]); one('logSit', { t: 'olog', s: 'olog' }, [[0, 0, 3, 16, 9, 13]], { dry: 1 }); one('ring', 'cobble', [[0, 0, 0, 16, 8, 16]], { dry: 1 }); one('stump', { t: 'ologT', s: 'olog' }, [[2, 0, 2, 14, 8, 14]], { dry: 1 }); one('tub', { t: 'water', s: 'cGray', b: 'cGray' }, [[2, 2, 2, 14, 13, 14], [0, 0, 0, 16, 3, 2], [0, 3, 0, 16, 16, 2], [0, 3, 14, 16, 16, 16], [0, 3, 2, 2, 16, 14], [14, 3, 2, 16, 16, 14]]);
  one('sandbag', 'wSand', [[0, 0, 2, 8, 8, 14], [8, 0, 2, 16, 8, 14], [4, 8, 3, 12, 15, 13]]); 
  // 节日和连着记录挣来的
  def('xl', 'xl0', { em: 8 }); def('star', 'star', { x: 1, em: 10, glow: 1 }); for (let i = 0; i < 3; i++) one('gift' + i, 'gift' + i, [[2, 0, 2, 14, 10, 14]], { dry: 1 });
  one('lites', 'li0', [[0, 0, 1, 16, 16, 1]], { ...cut, em: 6, glow: 1 }); one('reds', 'reds', [[0, 0, 1, 16, 16, 1]], { ...cut, em: 5, glow: 1 }); one('bunt', 'flags', [[0, 0, 1, 16, 16, 1]], cut); one('lanR', 'lanR', [[4, 2, 4, 12, 11, 12], [7, 11, 7, 9, 16, 9]], { em: 12, glow: 1 });
  for (let i = 0; i < 6; i++) def('sg' + i, { a: 'dark', f: 'sg' + i }, { glow: 0 });

  /* ---------- 地形 ---------- */
  const hash = (x, z) => { let t = Math.imul(x * 374761393 + z * 668265263 | 0, 1274126177); t ^= t >>> 13; t = Math.imul(t, 1103515245); return ((t ^ t >>> 16) >>> 0) / 4294967296; };
  const bump = (x, z) => { const f = (a, q) => { const X = Math.floor(x / q), Z = Math.floor(z / q), k = t => t * t * (3 - 2 * t), u = k(x / q - X), v = k(z / q - Z), h = (i, j) => hash(X + i + a, Z + j); return (h(0, 0) * (1 - u) + h(1, 0) * u) * (1 - v) + (h(0, 1) * (1 - u) + h(1, 1) * u) * v; }; return f(0, 13) * .7 + f(91, 6) * .3; };
  const hgt = (x, z) => G + Math.round(Math.min(Math.max(Math.abs(x) - 13, -z - 14, 0) / 3.2, 9) * bump(x, z) * 1.5 * clamp(Math.min(46 - Math.abs(x), 30 - z, z + 62) / 9, 0, 1)); // 到地图边上落回平地
  function land() {
    for (let z = W.Z0; z < W.Z0 + W.NZ; z++) for (let x = W.X0; x < W.X0 + W.NX; x++) { const road = z >= 13 && z <= 18, h = road ? G : hgt(x, z); for (let y = Math.max(0, h - 4); y < h; y++) set(x, y, z, 'dirt'); set(x, h, z, road ? z == 16 && ((x % 5) + 5) % 5 < 2 ? 'line' : hash(x, z) < .08 ? 'gravel' : 'asph' : z == 12 || z == 19 ? 'gravel' : z > 8 && bump(x * 2, z * 2) > .2 ? (hash(x, z) < .8 ? 'dirt' : 'gravel') : 'grass'); }
    const leaf = (x, y, z, n) => name(x, y, z) || set(x, y, z, n);
    const spruce = (x, z, h) => { const y = hgt(x, z) + 1; for (let i = 0; i < h; i++) set(x, y + i, z, 'slog'); for (let i = h + 1; i > 1 + (h > 8 ? 1 : 0); i--) { const k = i > h ? 0 : i == h ? 1 : ((h - i) % 2 ? 2 : 1) + (h - i > 5 && (h - i) % 2 ? 1 : 0); for (let a = -k; a <= k; a++) for (let b = -k; b <= k; b++) if (!(k && Math.abs(a) == k && Math.abs(b) == k)) leaf(x + a, y + i, z + b, 'leafS'); } };
    const oak = (x, z, h) => { const y = hgt(x, z) + 1; for (let i = 0; i < h; i++) set(x, y + i, z, 'olog'); for (let i = h - 2; i <= h + 1; i++) { const k = i >= h ? 1 : 2; for (let a = -k; a <= k; a++) for (let b = -k; b <= k; b++) if (!(Math.abs(a) == k && Math.abs(b) == k && (i > h || hash(x + a + i, z + b) < .5))) leaf(x + a, y + i, z + b, 'leafO'); } };
    /* 远处两栋没人住的房子 */
    const ruin = (x, z, w, d, h, m, roof) => { for (let j = 1; j <= h; j++) for (let a = 0; a < w; a++) for (let b = 0; b < d; b++) if ((a == 0 || b == 0 || a == w - 1 || b == d - 1) && !(j == h && hash(x + a, z + b) < .35)) set(x + a, G + j, z + b, j == 2 && (a + b) % 3 == 1 ? hash(a, b) < .5 ? 'winD' : 'spruce' : m); for (let j = 0; j < roof; j++) { for (let a = -1; a <= w; a++) for (const b of [j - 1, d - j]) if (hash(x + a + j, z + b) > .12) set(x + a, G + h + 1 + j, z + b, b < d / 2 ? 'darkS' : 'darkN'); for (const a of [0, w - 1]) for (let b = j; b < d - j; b++) set(x + a, G + h + 1 + j, z + b, m); } };
    ruin(-24, -23, 8, 7, 4, 'brickO', 4); ruin(15, -24, 8, 8, 4, 'oak', 4);
    for (let z = W.Z0 + 3; z < -13; z++) for (let x = W.X0 + 3; x < W.X0 + W.NX - 3; x++) if (((x + z * 3) % 4 + 4) % 4 == 0 && hash(x * 3, z * 5) < (z < -22 ? .2 : .11) && !(Math.abs(x + 20) < 8 && z > -26 && z < -14) && !(Math.abs(x - 19) < 8 && z > -27 && z < -15)) hash(x, z * 7) < .75 ? spruce(x, z, 6 + Math.floor(hash(z, x) * 5)) : oak(x, z, 5);
    for (const [x, z, h] of [[-15, -6, 8], [-17, 3, 7], [15, -7, 8], [18, 1, 9], [-14, -12, 9], [14, -13, 7], [17, 9, 6], [-19, 8, 8]]) spruce(x, z, h);
    const bare = (x, z, h) => { for (let i = 1; i <= h; i++) set(x, G + i, z, 'slog'); for (const [a, b, y, n] of [[1, 0, h - 1, 2], [-1, 0, h - 2, 3], [0, 1, h - 1, 2], [0, -1, h - 3, 2], [-1, 0, h, 1]]) for (let i = 1; i <= n; i++) set(x + a * i, G + y + (i > 1 ? 1 : 0), z + b * i, 'slog'); };
    ruin(-13, 23, 8, 6, 4, 'brickO', 4); ruin(5, 24, 7, 6, 3, 'oak', 3); for (const [x, z, h] of [[-3, 23, 8], [1, 26, 7], [13, 22, 8], [-15, 21, 7], [14, 27, 9], [-1, 29, 9]]) bare(x, z, h); for (const [x, z, h] of [[-18, 27, 8], [18, 25, 9], [3, 30, 8], [-6, 30, 9]]) spruce(x, z, h);
    for (let z = -40; z < 31; z++) for (let x = -40; x < 40; x++) { const h = hgt(x, z); if (name(x, h, z) == 'grass' && !name(x, h + 1, z) && hash(x * 7, z * 11) < .09) set(x, h + 1, z, 'tuft'); }
  }

  /* ---------- 据点里一直在的 ---------- */
  const LAMP = [[], [], [], [], []], lamp = (g, x, y, z, on, off) => LAMP[g].push([x, y, z, on, off]); // 5 组灯，和 live.js 的 LAMP_AT 一一对应
  function fort() {
    for (let z = -7; z <= 11; z++) for (let x = -8; x <= 8; x++) { if (z > 8 && (x < -4 || x > 4)) continue; const r = hash(x * 5, z * 3); set(x, G, z, r < .1 ? 'grass' : r < .2 ? 'gravel' : r < .27 ? 'cobble' : 'conc'); if (z < 9) set(x, H, z, 0); if (z < 8 && r < .06) set(x, H, z, 'tuft'); }
    for (const x of [-2, 3]) { for (let y = 1; y <= 4; y++) set(x, G + y, 8, 'slog'); lamp(1, x, G + 5, 8, 'torch', 'torchO'); lamp(1, x, G + 3, 9, 'wtorch', 'wtorchO'); } for (let x = -1; x <= 2; x++) set(x, G + 4, 8, 'spruce_');
    for (let x = -8; x <= 8; x++) if (x < -1 || x > 2) { set(x, G + 3, 7, 'spruce^'); if (x % 3 == 0) for (const y of [1, 2]) set(x, G + y, 7, 'fS'); } for (const x of [-2, 4]) for (const y of [1, 2, 3]) set(x, G + y, 6, 'ladder');
    for (const [x, z] of [[-8, 10], [-7, 11], [7, 11], [8, 10], [-3, 10], [4, 10], [6, 10]]) set(x, H, z, 'spike'); set(7, H, 9, 'barrel'); set(-3, H, 9, 'crate'); set(-7, H, 9, 'sandbag');
    // 便利店
    W.box(-8, -1, H, G + 4, -7, -3, (x, y, z) => x == -8 || x == -1 || z == -7 || z == -3 ? hash(x * 3 + y, z + y * 7) < .22 ? 'brickM' : 'brick' : 0); W.box(-8, -1, G, G, -7, -3, 'spruce');
    for (const [x, y] of [[-7, 2], [-6, 2], [-7, 3], [-3, 3]]) lamp(2, x, G + y, -3, 'win', 'winD'); set(-6, G + 3, -3, 'spruce'); set(-3, G + 2, -3, 'spruce'); set(-5, H, -3, 'gateL'); set(-5, G + 2, -3, 'gateL');
    W.box(-9, 0, G + 5, G + 5, -8, -2, (x, y, z) => x == -9 || x == 0 || z == -8 || z == -2 ? 'cRed_' : 'conc_'); for (let x = -8; x < 0; x++) set(x, G + 4, -2, x % 2 ? 'cWhite^' : 'cRed^'); W.box(-8, -7, G + 5, G + 6, -7, -6, 'barrel'); W.box(-5, -3, G + 5, G + 5, -6, -5, 'solar'); set(-1, G + 5, -7, 'cobble'); set(-1, G + 6, -7, 'cobble'); set(-1, G + 7, -7, 'cobble_'); for (const [x, y] of [[-2, 3], [-1, 3], [-1, 2]]) set(x, G + y, -2, 'vineF');
    // 加油棚和招牌
    for (const x of [2, 7]) for (const z of [-5, 0]) for (let y = 1; y <= 4; y++) set(x, G + y, z, y == 1 ? 'cRed' : 'cWhite');
    W.box(1, 8, G + 5, G + 5, -6, 1, (x, y, z) => x == 1 || x == 8 || z == -6 || z == 1 ? hash(x, z) < .18 ? 'tin' : 'cRed' : hash(x + 2, z) < .3 ? 'tin_' : hash(x + 2, z) < .4 ? 0 : 'cWhite_');
    for (let i = 0; i < 6; i++) set(3 + i % 3, G + 7 - (i / 3 | 0), 1, 'sg' + i); set(4, G + 5, -1, 'cWhite_'); lamp(0, 4, G + 4, -1, 'lantern', 'lanternO'); lamp(3, 2, G + 6, 1, 'lamp', 'lampO'); lamp(3, 6, G + 6, 1, 'lamp', 'lampO');
    for (const z of [-4, -2]) { set(4, H, z, 'cRed'); set(4, G + 2, z, 'cWhite'); }
    // 校车当左墙
    W.box(-9, -7, G + 2, G + 4, -1, 5, (x, y, z) => x == -8 && y < G + 4 && z > -1 && z < 5 ? 0 : y == G + 3 && z % 2 == 0 && x != -8 ? 'winD' : 'cYel'); for (let z = -1; z <= 5; z++) { set(-7, H, z, z == 3 ? 0 : 'cBlk'); set(-9, H, z, 'cBlk'); } set(-7, H, 3, 'cBlk'); set(-7, G + 2, 3, 'cBlk'); for (const z of [2, 3]) set(-8, G + 5, z, 'sandbag'); set(-9, G + 5, 0, 'crate'); lamp(0, -7, G + 5, 5, 'torch', 'torchO');
    // 火堆、长木、工作台、发电机、帐篷、水桶
    set(0, G, 3, 'cobble'); set(0, H, 3, 'fire'); for (const [x, z] of [[-1, 3], [1, 3], [0, 2], [0, 4]]) set(x, H, z, 'ring'); for (const x of [-1, 0, 1]) set(x, H, 1, 'logSit'); set(-2, H, 2, 'logSit'); set(5, H, 3, 'craft'); set(6, H, 2, 'furnace'); set(7, H, 2, 'iron'); set(8, H, 2, 'barrel'); set(-3, H, 1, 'tub'); set(3, H, 4, 'stump');
    for (let z = 4; z <= 5; z++) { set(6, H, z, 'wGreenE'); set(8, H, z, 'wGreenW'); set(7, G + 2, z, 'wGreen'); set(7, H, z, 'bed'); }
    // 瞭望塔
    for (const x of [1, 5]) for (const z of [-13, -10]) for (let y = 1; y <= 10; y++) set(x, G + y, z, y == 8 || y == 9 || y == 10 ? 0 : 'slog'); for (let x = 2; x < 5; x++) set(x, G + 3, -10, 'fSX'); for (const z of [-12, -11]) set(1, G + 3, z, 'fSZ');
    W.box(0, 6, G + 7, G + 7, -14, -9, 'spruce'); W.box(0, 6, G + 8, G + 8, -14, -9, (x, y, z) => x == 0 || x == 6 ? z % 2 ? 'fSZ' : 'tin' : z == -14 || z == -9 ? x % 3 ? 'tin' : 'spruce' : 0); for (const x of [0, 6]) for (const z of [-14, -9]) for (let y = 8; y <= 10; y++) set(x, G + y, z, 'slog'); W.box(-1, 7, G + 11, G + 11, -15, -8, (x, y, z) => hash(x, z) < .3 ? 'tinR_' : 'tin_'); for (let y = 1; y <= 6; y++) set(3, G + y, -9, 'ladderF'); lamp(0, 4, G + 10, -12, 'lantern', 'lanternO');
    // 门外的废车和路障
    W.box(9, 13, H, H, 16, 17, (x, y, z) => z == 17 && (x == 10 || x == 13) ? 'cBlk' : 'cBlue'); W.box(10, 12, G + 2, G + 2, 16, 17, 'winD'); W.box(10, 12, G + 3, G + 3, 16, 17, 'tin_'); set(-9, H, 14, 'cobble'); lamp(1, -9, G + 2, 14, 'fire', 0); for (const x of [1, 8]) { set(x, H, 19, 'fS'); lamp(1, x, G + 2, 19, 'torch', 'torchO'); }
  }

  /* ---------- 跟着状态变的：墙、箱子、菜地、灯、大门 ---------- */
  const COL = []; { const add = (x, z) => COL.push([x, z]); for (let i = 0; i < 7; i++) { if (4 + i <= 9) add(4 + i, 8); if (-3 - i >= -9) add(-3 - i, 8); } for (let z = 7; z >= -7; z--) add(9, z); for (let z = 7; z >= -7; z--) if (z < -1 || z > 5) add(-9, z); for (let x = 9; x >= -9; x--) add(x, -8); }
  const GOOD = ['mossy', 'slog', 'tin', 'cobble', 'tin', 'slog', 'spruce', 'tinB', 'slog', 'tinB', 'oak', 'spruce', 'slog', 'slog', 'tinR', 'tinR', 'cobble', 'mossy', 'brick', 'slog', 'tin'], POOR = ['spruce', 'spruce', 'oak', 'crate', 'spruce', 'slog', 'oak'], broken = new Set();
  const front = i => COL[i][1] == 8;
  function column(i, good) { // 一根墙：起先是木板凑合，修过的换成石头、铁皮、圆木，加顶
    const [x, z] = COL[i], h = hash(i, 9), n = good ? GOOD[i % GOOD.length] : POOR[i % POOR.length], top = good || front(i) ? 3 : 2; for (let y = 1; y <= 3; y++) set(x, G + y, z, y > top || y == 3 && broken.has(i) ? 0 : n == 'cobble' && y == 3 ? 'mossy' : n);
    const cap = !good ? (front(i) ? 0 : h < .4 ? 'fS' : 0) : n == 'slog' ? h < .7 ? 'spike' : 0 : h < .35 ? z == 8 || z == -8 ? 'bars' : 'barsZ' : h < .7 ? 'sandbag' : 0; if (!postAt.some((p, k) => k < built.posts && p[0] == x && p[1] == z)) set(x, G + 1 + top, z, broken.has(i) ? 0 : cap);
  }
  const postAt = [[-9, 8], [9, 8], [6, 8], [9, 1], [-5, 8], [9, -8], [-9, -8], [0, -8]], slot = [], built = { wall: -1, crates: -1, beds: -1, posts: 0, day: -1, mask: -1, gate: -1 };
  for (let y = 1; y <= 2; y++) for (const [x, z] of [[8, -5], [8, -4], [7, -6], [8, -3], [6, -6], [8, -6], [5, -6], [8, -2], [4, -6], [7, -4], [3, -6], [6, -5]]) slot.push([x, y, z]); for (const [x, z] of [[8, -5], [7, -6], [8, -6]]) slot.push([x, 3, z]); const PILE = ['crate', 'crate', 'hay', 'barrel', 'crate', 'hay', 'barrel'];
  const lampMask = () => LIVE_AT.map((v, i) => s.power > v && !(s.act == 'sleep' && (i == 2 || i == 3)) ? 1 << i : 0).reduce((a, b) => a + b), LIVE_AT = [.3, .44, .56, .72, .86];
  const goodN = () => clamp(Math.round((s.wall - 6) / 75 * COL.length), 0, COL.length);
  function sync(first) {
    let sky = false, light = false; const g = goodN();
    if (s.posts != built.posts || first) { built.posts = Math.min(8, s.posts); LAMP[4].length = 0; for (const [x, z] of postAt.slice(0, built.posts)) { set(x, G + 4, z, 'slog'); lamp(4, x, G + 5, z, 'torch', 'torchO'); } built.mask = -1; }
    if (g != built.wall) { for (let i = 0; i < COL.length; i++) if (first || i >= Math.min(g, built.wall) && i < Math.max(g, built.wall)) { column(i, i < g); if (!first && i < g) puff(COL[i][0] + .5, G + 3, COL[i][1] + .5, 14, DUST, .7); } built.wall = g; sky = !first; }
    const c = clamp(Math.floor(s.crates), 0, slot.length); if (c != built.crates) { slot.forEach(([x, y, z], i) => { set(x, G + y, z, i < c ? PILE[(x * 3 + z + y * 2 + 70) % 7] : 0); if (!first && i < c && i >= built.crates) puff(x + .5, G + y + .5, z + .5, 10, DUST, .6); }); built.crates = c; ING.length = 0; }
    const b = clamp(Math.floor(s.beds), 0, 8); if (b != built.beds) { for (let i = 0; i < 8; i++) for (const k of [0, 1]) { const x = -6 + (i % 2) * 2 + k, z = 2 + (i / 2 | 0); if (i < b) { set(x, G, z, 'farm'); set(x, H, z, ['crop2', 'carrot', 'crop1', 'crop2'][i / 2 | 0]); } } built.beds = b; }
    if (s.day != built.day) { TEX.sign(String(clamp(Math.floor(s.day), 1, 9999))); built.day = s.day; }
    const m = lampMask(); if (m != built.mask) { LAMP.forEach((l, i) => l.forEach(([x, y, z, on, off]) => set(x, y, z, m >> i & 1 ? on : off))); built.mask = m; light = true; }
    if (!first && (light || sky)) W.relight(sky); if (sky || first) for (const g of [ING, OUTG]) g.length = 0;
  }
  function gate(open) { if (built.gate == open) return; built.gate = open; for (let y = 1; y <= 3; y++) for (let x = -1; x <= 2; x++) set(x, G + y, 8, open ? x == -1 ? 'gateL' : x == 2 ? 'gateR' : 0 : 'gate'); }

  /* ---------- 皮 ---------- */
  const LOOK = [{ skin: 'd6a888', hair: '9a7a46', top: '4c6078', leg: '5a4a38', vest: '5b6f35', sleeve: 12 }, { skin: 'c99a78', hair: '2c221c', top: '565b60', leg: '2f3338', vest: '3a3e42', sleeve: 12, hat: '3c4a34' }, { skin: 'c99a78', hair: '3a281c', top: '7a5a3a', leg: '3d4652', beard: 1, sleeve: 9, hat: '5a4630', hat2: '3f3020' }, { skin: 'b98a6a', hair: '6f6a62', top: 'c2b48c', leg: '3f4a3a', beard: 1, sleeve: 6 }, { skin: 'e0b494', hair: '8a3a1e', top: '3f6a5a', leg: '30363f', long: 1, sleeve: 7, eye: '2f6a3a' }, { skin: '74503c', hair: '15110f', top: 'd0a030', leg: '3a3f4c', sleeve: 5, strap: 1 }, { skin: '8d6248', hair: '1f1815', top: '8f3b30', leg: '3a3c44', long: 1, strap: 1, sleeve: 5 }, { skin: 'd9ae8c', hair: '4a3324', top: '5a6d8a', leg: '4a4238', sleeve: 8 }].map(Mobs.skin);
  const DEAD = [{ skin: '5f8a4e', hair: '3b5a30', top: '4f7f86', leg: '3c3f66', sleeve: 6 }, { skin: '6d8f58', hair: '46643a', top: '7a4038', leg: '4a4238', sleeve: 9 }, { skin: '557d4a', top: '8a8468', leg: '3a4048', sleeve: 5 }, { skin: '74965e', hair: '4f6e42', top: '4a4e52', leg: '5a4630', sleeve: 10 }, { skin: '638a52', hair: '42603a', top: 'b0702a', leg: '33383f', vest: 'c08030', sleeve: 7 }].map(o => Mobs.skin({ ...o, zombie: 1 }));

  const SANTA = Mobs.skin({ skin: 'e0b494', hair: 'eef0f2', top: 'b5302a', leg: '9a2823', beard: 1, sleeve: 10 });

  /* ---------- 碎屑和箭 ---------- */
  const bits = [], arrows = [], DUST = ['b9b4a8', '9a958a', '8a663d'], CHIP = ['7a5933', '5a3f23', '8a663d'], SOIL = ['79553a', '5f8a3a', '8f6b4a'], SMOKE = ['d8d8d8', 'b9b9b9', 'eeeeee'], SNOW = ['ffffff', 'e6eef4', 'f4f8fb'];
  const puff = (x, y, z, n, cols, r = .6, up = 1.6, big = 1) => { for (let i = 0; i < n && bits.length < 300; i++) bits.push({ x: x + rr(-r, r) * .7, y: y + rr(-r, r) * .6, z: z + rr(-r, r) * .7, vx: rr(-1, 1), vy: rr(.2, 1) * up, vz: rr(-1, 1), life: rr(.5, 1.1), c: Mobs.hex(pick(cols)).map(v => v / 255), s: rr(1, 2.4) * big, lo: big > 1 ? 11 : 5, /* 手指点出来的，夜里也看得见 */ g: cols == SMOKE ? -.4 : 7 }); };

  /* ---------- 找路：院里一张图，院外一张图 ---------- */
  const QX = -20, QZ = -14, QW = 41, QD = 42, ING = [], OUTG = [], cell = (x, z) => (Math.floor(z) - QZ) * QW + Math.floor(x) - QX;
  const PASS = { tuft: 1, crop0: 1, crop1: 1, crop2: 1, carrot: 1, ladder: 1, gate: 1, gateL: 1, gateR: 1 }, open = (x, z) => [H, G + 2].every(y => { const n = name(x, y, z); return !n || PASS[n]; }), inside = (x, z) => x > -9 && x < 9 && z > -8 && z < 8;
  function grid(g, z0) { if (!g.length) for (let z = QZ; z < QZ + QD; z++) for (let x = QX; x < QX + QW; x++) { const yard = inside(x, z), door = z == 8 && x >= -1 && x <= 2; g.push((z0 ? !yard && !(Math.abs(x) <= 9 && Math.abs(z) <= 8) : yard || door || z > 8 && z < 21 && Math.abs(x) < 12) && open(x, z) && hgt(x, z) == G ? 1 : 0); } return g; }
  const fits = (g, x, z) => [[.3, .3], [-.3, .3], [.3, -.3], [-.3, -.3]].every(([u, v]) => g[cell(x + u, z + v)]);
  function path(ax, az, bx, bz, zed) {
    const g = grid(zed ? OUTG : ING, zed), N = QW * QD, from = new Int32Array(N).fill(-1), a = cell(clamp(ax, QX, QX + QW - .01), clamp(az, QZ, QZ + QD - .01)), b = cell(bx, bz), q = [a]; from[a] = a; let best = a, bd = 1e9;
    for (let h = 0; h < q.length; h++) { const c = q[h], x = c % QW, z = c / QW | 0, d = Math.hypot(x + QX + .5 - bx, z + QZ + .5 - bz); if (d < bd) { bd = d; best = c; } if (c == b) { best = b; break; } for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + i, Z = z + j, k = Z * QW + X; if (X < 0 || Z < 0 || X >= QW || Z >= QD || from[k] >= 0 || !g[k] && k != b) continue; from[k] = c; q.push(k); } }
    const o = []; for (let c = best; c != a; c = from[c]) o.unshift([c % QW + QX + .5, (c / QW | 0) + QZ + .5]);
    /* 看得见的地方直着走，不走锯齿 */
    const clear = (p, q) => { const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) * 4); for (let i = 0; i <= n; i++) { const x = p[0] + (q[0] - p[0]) * i / n, z = p[1] + (q[1] - p[1]) * i / n; if (!fits(g, x, z)) return false; } return true; };
    if (best == b) { o.pop(); o.push([bx, bz]); } const w = []; let p = [ax, az]; for (let i = 0; i < o.length;) { let j = o.length - 1; while (j > i && !clear(p, o[j])) j--; w.push(o[j]); p = o[j]; i = j + 1; } return w;
  }

  /* ---------- 动作：每个姿势给出关节该在的角度，用约 0.15 秒靠过去，不会一格跳变 ---------- */
  const S = Math.sin, stride = p => Math.asin(.97 * S(p)) / 1.325;
  const POSE = {
    stand: (t, k) => ({ aR: S(t * 1.3 + k * 9) * .05, aL: -S(t * 1.3 + k * 9) * .05, hy: S(t * .5 + k * 7) * .4, hx: .05 }), walk: (t, k, p) => ({ lR: stride(p) * .62, lL: -stride(p) * .62, aR: -stride(p) * .55, aL: stride(p) * .55 }),
    carry: (t, k, p) => ({ lR: stride(p) * .5, lL: -stride(p) * .5, aR: -1.12, aL: -1.12 }), hold: () => ({ aR: -1.12, aL: -1.12 }), climb: (t, k, p) => ({ aR: -2.4 + S(p * 2) * .5, aL: -2.4 - S(p * 2) * .5, lR: -.4 + S(p * 2) * .4, lL: -.4 - S(p * 2) * .4 }),
    hammer: t => { const q = (t * 1.35) % 1, a = q < .6 ? q / .6 : 1 - (q - .6) / .12; return { aR: -1.15 - Math.max(0, a) * 1.35, aL: -.75, hx: .12, lean: .05, lL: -.12, lR: .12 }; }, hoe: t => { const a = .5 + .5 * S(t * 3.1); return { aR: -.7 - a * .7, aL: -.5 - a * .7, aLy: -.25, aRy: .15, hx: .35, lean: .12, ix: 2 }; }, sweep: t => ({ ix: 2.1, aR: -.8, aL: -.8, aRy: S(t * 3) * .5, aLy: S(t * 3) * .5, hx: .3 }), search: t => ({ aR: -1 + S(t * 5) * .25, aL: -1 - S(t * 5) * .25, lean: .3, hx: .3 }),
    sit: (t, k) => ({ lR: -1.45, lL: -1.45, spread: .12, up: -10, aR: -.75 + S(t * .9 + k * 5) * .06, aL: -.75, hx: .15 + S(t * .4 + k * 4) * .08, hy: S(t * .33 + k * 8) * .35 }), eat: (t, k) => { const a = Math.max(0, S(t * 2.4 + k * 6)); return { lR: -1.45, lL: -1.45, spread: .12, up: -10, aR: -.95 - a * .5, aRy: .35, aL: -.8, hx: .25 - a * .1, ix: .9 }; },
    guard: (t, k) => ({ aR: -.55, aRz: .1, aL: -.35, hy: S(t * .45 + k * 6) * .7, hx: .12 }), wary: (t, k) => ({ aR: -.9, aL: -.3, hy: S(t * 1.1 + k * 6) * .8, lL: -.15, lR: .15 }), aim: () => ({ aR: -1.6, aL: -1.5, aLy: -.5, hx: .2, ix: 0, lL: -.2, lR: .2 }), brace: t => ({ aR: -1.5 + S(t * 9) * .05, aL: -1.5 - S(t * 9) * .05, lR: .55, lL: -.4, lean: .16, hx: .1 }),
    slash: (t, k, p, m) => { const q = clamp((1.25 - m.cool) / .8, 0, 1); return { ix: 1.2, aR: q < .35 ? -2.7 : -2.7 + Math.min(1, (q - .35) / .2) * 2.1, aL: -.5, hx: .35, lR: .2, lL: -.25, lean: .1 }; }, cheer: t => ({ aR: -2.9 + S(t * 11) * .2, aL: -2.9 - S(t * 11) * .2, aRz: .2, aLz: .2, hx: -.15 }), wave: t => ({ aR: -2.8, aRz: .35 + S(t * 9) * .3, aL: 0, hx: -.1 }),
    warm: (t, k) => ({ aR: -1.2 + S(t * 5) * .06, aL: -1.2 - S(t * 5) * .06, aRy: .12, aLy: -.12, hx: .22, lean: .1 }), talk: (t, k) => { const a = Math.max(0, S(t * .7 + k * 9)); return { aR: -.25 - a * (.9 + S(t * 5) * .25), aL: -.15 - a * (.5 + S(t * 4.1) * .2), hx: S(t * 3) * .06 * a, hy: S(t * .6 + k * 5) * .15 }; },
    chop: t => { const q = (t * .62) % 1, a = q < .5 ? q / .5 : q < .6 ? 1 - (q - .5) / .1 : 0; return { aR: -.75 - a * 2.1, aL: -.75 - a * 2.1, aRy: .28, aLy: -.28, lean: .3 - a * .32, hx: .2, ix: 1.75, lR: .16, lL: -.16 }; }, pour: t => ({ aR: -.95 + S(t * 1.6) * .1, aL: -.2, hx: .35, lean: .12, hy: S(t * .8) * .2, ix: .35 }), hone: t => ({ ix: 1.7, aR: -1.05, aL: -1.1 + S(t * 7) * .12, aLy: -.35 - S(t * 7) * .18, hx: .4, lean: .08 }), wash: t => { const a = Math.max(0, S(t * 1.7)); return { aR: -.8 - a * 1.25, aL: -.8 - a * 1.25, aRy: .3, aLy: -.3, hx: .5 - a * .25, lean: .42 - a * .25 }; },
    drill: t => { const q = (t * .8) % 1; return { ix: 1.4, aR: q < .45 ? -.6 - q / .45 * 1.5 : q < .6 ? -2.1 + (q - .45) / .15 * 1.6 : -.5, aL: -.5, lR: q > .45 && q < .8 ? -.35 : .1, lL: q > .45 && q < .8 ? .3 : -.1, lean: q > .45 && q < .8 ? .14 : 0, hx: .05 }; }, jack: t => { const a = Math.abs(S(t * 4)); return { aRz: .1 + a * 2.6, aLz: .1 + a * 2.6, spread: 0, lR: 0, lL: 0, up: a * 2.4 }; }, scan: (t, k) => ({ aR: -2.15, aRy: .55, aL: -2.15, aLy: -.55, hx: -.02, hy: S(t * .5 + k * 3) * .55 }), hang: t => { const a = .5 + .5 * S(t * 1.5); return { aR: -1.7 - a * .6, aL: -1.5 - (1 - a) * .7, hx: -.25, lean: .04 }; },
    sing: (t, k) => ({ aR: -.7, aL: -.7, aRy: .35, aLy: -.35, hx: -.12 + Math.abs(S(t * 3)) * .1, hy: S(t * 1.4) * .22, lean: S(t * 1.4) * .04, lR: S(t * 1.4) * .08, lL: -S(t * 1.4) * .08 }), lampup: t => ({ aR: -1.9 + S(t * 1.8) * .08, aL: -.1, hy: S(t * 1.4) * .6, hx: .05, ix: 1.55 }), throwy: (t, k, p, m) => m.shot ? { aR: -2.9, aL: -.9, lean: -.08, lR: .3, lL: -.3 } : (m.tt || 0) > 1.1 ? { aR: -.7, aL: -.5, lean: .22, lR: -.2, lL: .2 } : { aR: -.7 + S(t * 6) * .15, aL: -.7 - S(t * 6) * .15, aRy: .3, aLy: -.3, lean: .1 },
    release: (t, k, p, m) => m.let && (m.lt = (m.lt || 0) + .03) > 2.4 ? { aR: -.1, aL: -.1, hx: -.5 } : { aR: -2.5, aL: -2.5, aRy: .2, aLy: -.2, hx: -.35 }, strum: t => ({ lR: -1.45, lL: -1.45, spread: .12, up: -10, aR: -.75 + S(t * 9) * .12, aRy: .5, aL: -1.05 + S(t * 1.3) * .1, aLy: .25, hx: .2 + S(t * 4.5) * .07, hy: S(t * .8) * .2, ix: .65 }), sitclap: (t, k) => ({ lR: -1.45, lL: -1.45, spread: .12, up: -10, aR: -1.15, aL: -1.15, aRy: .3 + S(t * 9 + k) * .22, aLy: -.3 - S(t * 9 + k) * .22, hx: S(t * 4.5 + k) * .08, hy: S(t * .7 + k * 8) * .25 }),
    /* 丧尸：手一直往前伸，走得一脚重一脚轻 */
    trip: (t, k, p, m) => { const u = 1 - m.trip / 2.8, a = u < .14 ? u / .14 : u > .6 ? Math.max(0, 1 - (u - .6) / .36) : 1; return { lean: 1.42 * a, aR: -1.4 - 1.5 * a, aL: -1.5 - 1.3 * a, hx: -.35 * a, lR: S(t * 5) * .12 * a, lL: -S(t * 5) * .12 * a }; }, sniff: (t, k) => ({ aR: -.5, aL: -.7, hx: -.25 + S(t * 6) * .05, hy: S(t * .9 + k * 9) * .95 }), conga: (t, k, p) => ({ aR: -1.45, aL: -1.45, lR: stride(p) * .8, lL: -stride(p) * .8, hx: S(p * 2) * .12, hy: S(p) * .3, lean: .05 }),
    reach: (t, k) => ({ aR: -1.5 + S(t * 1.7 + k * 9) * .22, aL: -1.4 - S(t * 1.5 + k * 5) * .22, aRy: .1, aLy: -.1, hx: -.12, hy: S(t * .8 + k * 9) * .25, aRz: .05, aLz: .05, lean: .1 + S(t * 1.1 + k * 4) * .05 }), shamble: (t, k, p) => ({ aR: -1.42 + S(p + k) * .12, aL: -1.5 - S(p * .9 + k * 3) * .14, lR: stride(p) * .55, lL: -stride(p) * .42, hx: .1 + S(p) * .07, hy: S(t * .7 + k * 9) * .2, lean: .07 }), lurk: (t, k) => ({ aR: -.9 + S(t * .9 + k * 9) * .12, aL: -1.1 - S(t * .8 + k * 5) * .12, hx: .25, hy: S(t * .5 + k * 9) * .5, lean: .05 }), claw: (t, k, p, m) => { const q = clamp(1 - m.cool / 1.1, 0, 1), a = q < .55 ? q / .55 : Math.max(0, 1 - (q - .55) / .14), b = m.left; return { aR: b ? -1.35 : -1.35 - a * 1.25, aL: b ? -1.35 - a * 1.25 : -1.35, lean: .1 + a * .05, hx: .05, lR: .12, lL: -.12 }; }, dead: () => ({ aR: -.6, aL: -.9, lR: .1, lL: -.2 }) };
  /* 手上正忙着也会顺带做的小动作：只改手和头，脚不动；拿着家伙的时候用左手 */
  const FID = { drink: t => ({ aR: -1.75 - Math.max(0, S(t * 1.6)) * .45, aRy: .42, hx: -.22, ix: .9 }), stretch: t => ({ aR: -2.95, aL: -2.95, aRz: .15 + S(t * 2) * .1, aLz: .15 - S(t * 2) * .1, hx: -.3, lean: -.1 }), yawn: () => ({ aL: -2.05, aLy: -.62, hx: -.3 }), wipe: t => ({ aL: -2.25, aLy: -.55 + S(t * 6) * .16, hx: .08 }), scratch: t => ({ aL: -2.65 + S(t * 13) * .1, aLy: -.3, hx: .1, hy: .15 }), look: t => ({ hx: -.42, hy: S(t * .7) * .3, aL: -2.2, aLy: -.5 }), warm: t => ({ aR: -1.3, aL: -1.3, aRy: .3 + S(t * 9) * .12, aLy: -.3 + S(t * 9) * .12, hx: .2 }), nod: t => ({ hx: .1 + S(t * 6) * .14 }), talk: t => ({ aR: -.95 + S(t * 4) * .3, aRy: -.15, hx: S(t * 4) * .05 }), poke: t => ({ aR: -1.05 + S(t * 5) * .1, ix: 2.1, aRy: S(t * 2.4) * .2, hx: .28, lean: .12 }), doze: t => ({ hx: .5 + S(t * 1.4) * .06, aR: -.5, aL: -.5 }),
    cheer: t => ({ aR: -2.9 + S(t * 11) * .2, aL: -2.9 - S(t * 11) * .2, aRz: .2, aLz: .2, hx: -.2 }), clap: t => ({ aR: -1.35, aL: -1.35, aRy: .28 + S(t * 12) * .24, aLy: -.28 - S(t * 12) * .24, hx: S(t * 6) * .06 }), toast: (t, u) => ({ aR: -1.2 - Math.min(1, u * 3) * 1.15 + (u > .5 ? S(t * 3) * .15 : 0), aL: -.4, hx: -.15, ix: .9 }), dance: (t, u, sit) => ({ aR: -1.9 + S(t * 7) * .8, aL: -1.9 - S(t * 7) * .8, aRz: .3, aLz: .3, hy: S(t * 3.5) * .4, hx: S(t * 7) * .08, ...(sit ? {} : { lR: S(t * 7) * .4, lL: -S(t * 7) * .4, up: Math.abs(S(t * 7)) * 1.6 }) }), point: t => ({ aR: -1.65 + S(t * 5) * .06, aRy: -.1, hx: -.05 }), waveup: t => ({ aR: -2.8, aRz: .35 + S(t * 9) * .3, hx: -.35 }) };
  const MOVE = { walk: 1, carry: 1, climb: 1, aim: 1, slash: 1, brace: 1 }, SITS = { sit: 1, eat: 1, sitclap: 1, strum: 1 }, FTOOL = { drink: 'mug', toast: 'mug', poke: 'hoe' }, BUSY = { hammer: 1, hoe: 1, sweep: 1, chop: 1, pour: 1, hone: 1, drill: 1, hold: 1 }, OPEN = { sit: ['drink', 'warm', 'stretch', 'talk', 'nod', 'poke', 'yawn', 'doze', 'scratch'], guard: ['yawn', 'scratch', 'look', 'wipe'], work: ['wipe', 'wipe', 'scratch'], idle: ['stretch', 'wipe', 'yawn', 'scratch', 'look', 'drink'] };
  function fidget(m, act, dt) {
    if (m.fid) { if (FTOOL[m.fid.k] && !m.load) m.tool = FTOOL[m.fid.k]; return; }
    const l = act == 'sit' ? OPEN.sit : act == 'guard' || act == 'wary' ? OPEN.guard : BUSY[act] ? OPEN.work : act == 'talk' || act == 'warm' || act == 'stand' || act == 'search' ? OPEN.idle : null; if (!l) return; m.fw = (m.fw == null ? rr(2, 9) : m.fw) - dt; if (m.fw > 0) return;
    m.fw = rr(5, 12); let k = pick(l); if (k == m.lastF) k = pick(l); if ((k == 'poke' || k == 'warm') && act == 'sit' && Math.hypot(m.x - .5, m.z - 3.5) > 2.4) k = 'nod'; m.lastF = k; const d = k == 'doze' ? rr(5, 8) : rr(2.4, 4); m.fid = { k, t: d, d };
  }
  const joints = () => Object.fromEntries(Mobs.KEYS.map(k => [k, k == 'ix' ? -.35 : 0]));
  function pose(m, dt) { m.lift = (m.lift || 0) + ((SITS[m.pose] ? m.seat || 0 : 0) - (m.lift || 0)) * Math.min(1, dt * 9); const g = m.greet > 0 && !m.zed ? { ...POSE.wave(m.t), ...(SITS[m.pose] ? { lR: -1.45, lL: -1.45, spread: .12, up: -10 } : {}) } : m.fid && !m.zed && !MOVE[m.pose] ? { ...POSE[m.pose](m.t, m.k, m.ph, m), ...FID[m.fid.k](m.t, 1 - m.fid.t / m.fid.d, SITS[m.pose]) } : POSE[m.pose](m.t, m.k, m.ph, m), k = Math.min(1, dt * 14); for (const n of Mobs.KEYS) m.j[n] += ((g[n] == null ? n == 'ix' ? -.35 : 0 : g[n]) - m.j[n]) * (n == 'up' ? Math.min(1, dt * 9) : k); }
  const turn = (m, a, k) => { let d = a - m.ry; d = Math.atan2(S(d), Math.cos(d)); m.ry += clamp(d, -k, k); };
  /* 顺着路走：没转过身先慢走；脚步按实际走过的路算 */
  function walk(m, dt, v) {
    const w = m.way[0]; if (!w) return false; const dy = w[2] == null ? 0 : w[2] - m.y; if (Math.abs(dy) > .02 && Math.hypot(w[0] - m.x, w[1] - m.z) < .05) { const u = Math.min(Math.abs(dy), dt * 2.4); m.y += Math.sign(dy) * u; m.ph += u * 3; turn(m, 0, dt * 9); m.pose = 'climb'; return true; }
    const dx = w[0] - m.x, dz = w[1] - m.z, d = Math.hypot(dx, dz), a = Math.atan2(dx, dz); if (d > .05) turn(m, a, dt * 7); v *= dt * (d < .12 ? 1 : Math.max(.08, Math.cos(a - m.ry))); if (d <= v || d < .01) { m.x = w[0]; m.z = w[1]; if (w[2] == null || Math.abs(dy) < .02) { if (w[2] != null) m.y = w[2]; m.way.shift(); } m.ph += Math.min(d, v) * 3.9; } else { m.x += dx / d * v; m.z += dz / d * v; m.ph += v * 3.9; } return true;
  }

  /* ---------- 人 ---------- */
  const men = [], UP = G + 4, SEAT = [[.5, 1.5, 0], [-.6, 1.5, .1], [-1.5, 2.5, PI / 2], [1.6, 1.5, -.1], [2.4, 3.5, -PI / 2], [.5, 5.5, PI], [2.3, 4.7, -2.2]], LOGS = 4; // 前 4 个坐在长木上，其余坐地上
  const FRONT = [-7.4, 3.4, -3.6, 7.2]; // 墙上的站位
  const spawn = (i, x, z) => ({ i, x, y: H, z, ry: 0, t: R() * 9, k: (i * 37 % 100) / 100, ph: R() * 6, j: joints(), skin: LOOK[i % 8], scale: 1, pose: 'stand', job: '', step: 0, way: [], cool: 0, greet: 0, floor: H });
  /* 闲着时待的地方：谁占了别人就换一处；下雨只挑棚下的（dry） */
  const SPOTS = [...SEAT.map((a, i) => ({ p: [a[0], a[1], 0, a[2], 'sit'], sit: 1 })), { p: [-1.35, 4.35, 0, 2.1, 'warm'] }, { p: [3.5, 5.45, 0, PI, 'chop', 'axe'] }, { p: [-2.55, 3.5, 0, -PI / 2, 'pour', 'can'], when: () => s.wx != 'rain' && s.beds > 3 }, { p: [5.5, 4.45, 0, PI, 'hone', 'sword'] }, { p: [-2.5, .4, 0, 0, 'wash'] }, { p: [-.7, -.8, 0, .5, 'drill', 'sword'], when: () => s.hol != 'xmas' }, { p: [2.7, 6.3, 0, .2, 'jack'], when: () => s.light != 'night' },
    { p: [3.35, -.5, 0, PI / 2, 'talk'], dry: 1 }, { p: [4.9, -.5, 0, -PI / 2, 'talk'], dry: 1 }, { p: [6.3, .45, 0, 0, 'stand'], dry: 1 }, { p: [7.3, -.7, 0, 2.7, 'search'], dry: 1 }, { p: [5.9, -.9, 0, -.4, 'hone', 'sword'], dry: 1 }, { p: [3.65, .55, 0, -.6, 'warm'], dry: 1, when: () => s.wx == 'rain' }, { p: [7.2, 7.5, 1, 0, 'scan'] }, { p: [-5.5, 7.5, 1, .3, 'talk'] }, { p: [3.5, 7.5, 1, .5, 'stand'] }, { p: [4.9, 7.5, 1, -.1, 'guard', 'bow'] },
    { p: [-.7, .1, 0, -PI / 2, 'hang'], when: () => s.hol == 'xmas' }, { p: [-4.6, -1.6, 0, .3, 'hang'], when: () => s.hol == 'xmas' }, { p: [-1.2, 6.4, 0, 2.2, 'sweep', 'hoe'], when: () => s.snow > .3 }, { p: [3.4, 2.5, 0, 1, 'sweep', 'hoe'], when: () => s.snow > .3 }];
  function choose(m) {
    free(m); const rain = s.wx == 'rain', K = C2.keep, c = SPOTS.filter(q => { const p = q.p; return (!q.who || !men.includes(q.who) || q.who.sta != q) && q != m.last && (!q.when || q.when()) && (!rain || q.dry) && !(K && Math.hypot(p[0] - K[0], p[1] - K[1]) < K[2]) && !men.some(o => o != m && o.go && o.go != m.go && !!o.go[2] == !!p[2] && Math.hypot(o.go[0] - p[0], o.go[1] - p[1]) < .8) && (p[2] || fits(grid(ING), p[0], p[1])); }), a = c.filter(q => q.sit), b = c.filter(q => !q.sit), l = a.length && (R() < (s.act == 'rest' ? .5 : .3) || !b.length) ? a : b, q = l.length ? pick(l) : SPOTS[(m.i - 1) % 7]; q.who = m; m.sta = m.last = q; return [...q.p.slice(0, 5), q.sit ? rr(16, 28) : rr(13, 22), q.p[5] || null];
  }
  const free = m => { if (m.sta && m.sta.who == m) m.sta.who = null; m.sta = null; };
  /* 每种活一串步骤 [x, z, 在墙上, 朝哪, 动作, 几秒, 手里拿什么, 路上抱什么] */
  function plan(m, k) {
    const seat = q => { const a = SEAT[q % 7]; return [a[0], a[1], 0, a[2], 'sit', 60]; }, OP = COL.slice(0, 12).filter(c => c[1] == 8 && open(c[0], 9)), at = n => OP[(goodN() + n) % OP.length][0] + .5, wx = at(0), PL = [[5.5, -3.5], [6.5, -3.5], [5.4, -2.3], [3.4, -3.5]][k % 4], pile = [...PL, 0, PI, 'search', 1.4], drop = o => [...PL, 0, PI, 'hold', .8, null, o], till = [[-5.4, 1.5, 0, 0, 'hoe', 8, 'hoe'], [-2.6, 4.5, 0, -PI / 2, 'hoe', 8, 'hoe']], watch = [[-7.4, 7.5, 1, .1, 'guard', 14, 'bow'], [-3.6, 7.5, 1, -.1, 'guard', 16, 'bow']];
    if (treat > 0 && k > 1) { const a = SEAT[(k - 2) % 7]; return [[a[0], a[1], 0, a[2], 'eat', 60, 'bowl']]; }
    if (k == 1 && s.act != 'dawn') return mend ? watch.slice(0, 1) : [[-4.6, 7.5, 1, 0, 'guard', 30, 'bow'], [4.4, 7.5, 1, 0, 'guard', 20, 'bow']]; if (k > 5 && (s.act == 'wall' || s.act == 'power')) return k == 6 ? till : ['*'];
    switch (s.act) {
      case 'wall': return [[[wx, 9.45, 0, PI, 'hammer', 12, 'hammer'], [at(1), 9.45, 0, PI, 'hammer', 9, 'hammer'], pile], [pile, [Math.min(wx + .3, 8.4), 6.4, 0, 0, 'hold', 1.2, null, 'crate']], [[5.5, 4.45, 0, PI, 'hammer', 8, 'hammer'], pile, [2.6, 6.5, 0, 0, 'hold', 1, null, 'spruce']], [[4.6, 7.5, 1, 0, 'hammer', 12, 'hammer'], [7.4, 7.5, 1, 0, 'hammer', 12, 'hammer']]][(k - 2) % 4];
      case 'power': return [[[6.5, 1.5, 0, 0, 'hammer', 10, 'hammer'], [7.3, 1.5, 0, 0, 'search', 6]], [pile, [4.4, 1.5, 0, PI / 2, 'hold', 1.2, null, 'barrel']], [[8.4, 1.4, 0, 0, 'search', 9], pile], [[5.5, 2.4, 0, 0, 'hammer', 9, 'hammer'], pile]][(k - 2) % 4];
      case 'scavenge': return [[[8.4, 16.6, 0, PI / 2, 'search', 5], drop('crate')], [[-6.5 + k * .8, 14.6, 0, PI * .8, 'search', 5], drop('crate')], [[11.5, 15.4, 0, 0, 'search', 5], drop('barrel')], till, [[-3.4, 16.4, 0, 0, 'search', 5], drop('barrel')], ['*']][k - 2];
      case 'house': return k % 2 ? [[2.6 + (k - 3) * .6, 2.5, 0, 0, 'sweep', 7, 'hoe'], [-1.4 + (k - 3) * .7, -.6, 0, 1, 'sweep', 7, 'hoe']] : [[-6.65 + k * .55, 1.5, 0, 0, 'hoe', 8, 'hoe'], [-2.6, 1.6 + k * .55, 0, -PI / 2, 'hoe', 8, 'hoe'], [[-2.5, .4, 0, 0, 'search', 3], [-1.5, 1.4, 0, -PI / 2, 'search', 3], [-3.5, .4, 0, .7, 'search', 3]][k / 2 - 1]];
      case 'sleep': return [[-4.5, -3.6, 0, PI, 'gone', 99]]; case 'dawn': { const a = SEAT[(k + 5) % 7]; return [[a[0] * 1.2, a[1] + (a[1] < 3 ? -.9 : .6), 0, 0, 'cheer', 3], '*', '*', '*']; }
      case 'rest': return ['*'];
      default: return s.power <= .56 ? [[[-1.6, 4.6, 0, 0, 'wary', 20, 'sword'], [1.7, 4.7, 0, 0, 'wary', 20, 'sword'], [-1.6, .5, 0, 2.6, 'wary', 20, 'sword'], [2.4, 2.4, 0, 1.6, 'wary', 20], [-.4, 5.4, 0, 0, 'wary', 20], [1, .4, 0, PI, 'wary', 20]][(k - 2) % 6]] : k == 4 ? [till[0], '*', till[1], '*'] : k == 6 ? [pile, '*', '*'] : ['*'];
    }
  }
  /* 有丧尸来：前 4 个上墙，第 5、6 个顶门，其余回院里等着补墙 */
  function post2(k) { if (k <= 4) return [FRONT[k - 1], 7.5, 1, 0, k == 2 ? 'fight' : 'shoot', 99]; if (k <= 6) return [k == 5 ? .1 : 1.8, 7.15, 0, 0, 'brace', 99]; return [-1.6, 5.4, 0, 0, 'wary', 99, null, null]; }
  function route(m, x, z, up) {
    const w = [], side = v => v < .5 ? -1.5 : 4.5; let a = [m.x, m.z], lift = m.y > H + 1; m.way = w;
    if (lift && !(up && side(m.x) == side(x))) { const l = side(m.x); w.push([l, 7.5, UP], [l, 6.55, UP], [l, 6.55, H]); a = [l, 6.55]; lift = false; } else if (!lift && m.y > H + .6) m.y = H;
    if (up && !lift) { const l = side(x); w.push(...path(a[0], a[1], l, 6.55).map(q => [q[0], q[1], H]), [l, 6.55, UP], [l, 7.5, UP], [x, z, UP]); } else if (up) w.push([x, z, UP]); else w.push(...path(a[0], a[1], x, z).map(q => [q[0], q[1], H]));
  }
  const up2 = m => m.y > H + 1, alarm = () => war.on && war.t < 60;
  function man(m, dt) {
    const k = m.i, fight = alarm() && s.act != 'sleep', job = fight ? 'war' : treat > 0 && k > 1 ? 'eat' : mend && k == mend.who ? 'mend' : hap.job(m) ? 'ev' + hap.id : s.act + (k == 1 && mend ? '~' : '') + (s.act == 'idle' && s.power <= .56 ? '!' : ''); m.t += dt; m.cool = Math.max(0, m.cool - dt);
    if (m.job != job) { m.job = job; m.step = 0; m.go = null; m.load = null; if (m.fid && m.fid.t < 90) m.fid = null; } const K = C2.keep; if (K && m.go && job.slice(0, 2) != 'ev' && !m.way.length && !up2(m) && Math.hypot(m.x - K[0], m.z - K[1]) < K[2]) { m.step++; m.go = null; } // 有东西要落下来，让开
    if (hap.cur && hap.cur.jobs.size && m.go && job.slice(0, 2) != 'ev' && job != 'war' && !m.way.length && men.some(o => o != m && o.go && o.job.slice(0, 2) == 'ev' && !!o.go[2] == !!m.go[2] && Math.hypot(o.go[0] - m.x, o.go[1] - m.z) < .8)) { m.step++; m.go = null; }
    if (!m.go) { const p = job == 'war' ? [post2(k)] : job == 'mend' ? [[mend.x, 7.5, 1, 0, 'hammer', 3.4, 'hammer', 'spruce']] : job.slice(0, 2) == 'ev' ? hap.job(m) : plan(m, k); let g = p[m.step % p.length]; if (g != '*' && !g[2] && inside(g[0], g[1]) && g[4] != 'gone' && !SITS[g[4]] && !fits(grid(ING), g[0], g[1])) g = '*'; if (g != '*' && k > 1 && job.slice(0, 2) != 'ev' && !/war|mend|eat/.test(job) && men.some(o => o != m && o.go && !o.way.length && !!o.go[2] == !!g[2] && Math.hypot(o.go[0] - g[0], o.go[1] - g[1]) < .7)) g = '*'; if (g != '*' && m.step % 5 == 4 && k > 1 && /^(wall|power|house|scavenge)/.test(job)) g = '*'; /* 干一会儿活，歇一口气 */ if (g == '*') g = choose(m); else free(m); if (g[4] == 'free') { hap.cur.jobs.delete(k); return; } m.go = g; m.wait = m.go[5]; m.hid = false; route(m, m.go[0], m.go[1], m.go[2]); }
    const [, , up, face, act, , hold, load] = m.go, out = m.z > 8.4;
    if (out && !fight) { const z = zeds.find(z => z.up && z.hp > 0 && Math.hypot(z.x - m.x, z.z - m.z) < 1.9); if (z || m.cool > .3) { m.pose = 'slash'; m.tool = 'sword'; m.load = null; if (z) turn(m, Math.atan2(z.x - m.x, z.z - m.z), dt * 8); if (m.cool <= 0) { m.cool = 1.25; m.hitAt = z; } if (m.hitAt && m.cool < .85) { hurt(m.hitAt, m); m.hitAt = null; } return; } } // 在外面碰上丧尸，就地打退
    if (m.way.length) {
      const blocked = men.some(o => o != m && o.i && o.way.length && !o.hid && Math.abs(o.y - m.y) < 1 && (o.x - m.x) ** 2 + (o.z - m.z) ** 2 < .75 && (o.x - m.x) * (m.way[0][0] - m.x) + (o.z - m.z) * (m.way[0][1] - m.z) > 0 && o.i < m.i && !o.held); m.held = blocked && (m.hold = (m.hold || 0) + dt) < 1.2; if (!blocked) m.hold = 0;
      m.load = load || null; m.tool = m.load ? null : job == 'war' ? k == 2 ? 'sword' : k <= 4 ? 'bow' : null : hold;
      if (m.held) m.pose = m.load ? 'hold' : 'stand'; else { m.pose = m.load ? 'carry' : 'walk'; walk(m, dt, fight ? out ? 2.9 : 2.5 : m.load ? 1.5 : 1.85); } m.floor = m.y; return;
    }
    m.y = up ? UP : H; m.floor = m.y; if (act == 'gone') { m.hid = true; return; } if (job != 'mend') m.load = act == 'hold' ? load : null; else m.load = null;
    m.tool = act == 'hold' ? null : hold; turn(m, m.greet > 0 ? Math.atan2(cam.position.x - m.x, cam.position.z - m.z) : face, dt * 7);
    if (act == 'shoot' || act == 'fight') defend(m, act, dt); else { m.pose = act; fidget(m, act, dt); if (SITS[act]) { const q = SEAT.findIndex(a => a[0] == m.go[0] && a[1] == m.go[1]); m.seat = q >= 0 && q < LOGS ? .42 : -.02; } if (act == 'cheer') m.y = H + Math.abs(S(m.t * 7)) * .28;
      if (act == 'chop' && (m.t * .62) % 1 < .6 && (m.t * .62) % 1 + dt * .62 >= .6) puff(3.5, H + .7, 4.5, 7, CHIP, .25, 2.2); if (act == 'pour' && R() < dt * 16) puff(m.x + S(m.ry) * .95, m.y + .75, m.z + Math.cos(m.ry) * .95, 1, ['6f9bd8', 'a8c8ee'], .16, .3); if (act == 'wash' && R() < dt * 7) puff(m.x + S(m.ry) * .6, m.y + 1.25, m.z + Math.cos(m.ry) * .6, 1, ['6f9bd8', 'a8c8ee'], .2, .8); if (act == 'sweep' && s.snow > .3 && R() < dt * 9) puff(m.x + S(m.ry) * .9, H + .15, m.z + Math.cos(m.ry) * .9, 1, ['ffffff', 'e4edf6'], .3, 1.4);
      if (act == 'hammer' && (m.t * 1.35) % 1 < .75 && (m.t * 1.35) % 1 + dt * 1.35 >= .75) puff(m.x + S(m.ry) * .75, m.y + 1.2, m.z + Math.cos(m.ry) * .75, 2, s.act == 'power' ? ['ffd873', 'ffb83d'] : DUST, .15);
      m.wait -= dt; if (m.wait <= 0) { if (job == 'mend') { broken.delete(mend.i); column(mend.i, mend.i < built.wall); puff(mend.x, G + 3.6, 8.5, 12, DUST, .6); mend = null; m.go = null; } else { m.step++; m.go = null; } } }
  }
  function defend(m, act, dt) {
    const close = act == 'fight' && zeds.find(z => z.up && z.hp > 0 && Math.abs(z.x - m.x) < 1.9 && z.z < 10.8);
    if (act == 'fight') { m.tool = 'sword'; if (close) { m.pose = 'slash'; turn(m, Math.atan2(close.x - m.x, close.z - m.z), dt * 7); if (m.cool <= 0) { m.cool = 1.25; m.hitAt = close; } if (m.hitAt && m.cool < .85) { hurt(m.hitAt, m); m.hitAt = null; } return; } }
    let z = m.aim; if (!z || !z.up || z.hp <= 0) { z = null; let bd = 17; for (const o of zeds) if (o.up && o.hp > 0 && o.state != 'roam' && !o.dig && o.z < 14.6) { const d = Math.hypot(o.x - m.x, o.z - m.z) + (o.aimed || 0) * 3; if (d < bd) { bd = d; z = o; } } m.aim = z; if (z) z.aimed = (z.aimed || 0) + 1; }
    m.tool = act == 'fight' && !z ? 'sword' : 'bow'; if (!z) { m.pose = act == 'fight' ? 'wary' : 'guard'; m.cool = Math.max(m.cool, .7); return; }
    m.pose = 'aim'; turn(m, Math.atan2(z.x - m.x, z.z - m.z), dt * 6); if (m.cool <= 0) { m.cool = rr(2.4, 3.8); arrows.push({ a: [m.x + S(m.ry) * .6, m.y + 1.35, m.z + Math.cos(m.ry) * .6], z, t: 0, d: Math.max(.25, Math.hypot(z.x - m.x, z.z - m.z) / 21), who: m }); }
  }

  /* ---------- 丧尸 ---------- */
  const zeds = [], war = { on: false, t: 0, next: 9 }; let mend = null;
  /* 门前和墙前的位置，后面一排等着 */
  const GATE = [[-.55, 9.72], [.5, 9.7], [1.55, 9.72], [2.5, 9.75]], WALLS = [[-4.5, 9.7], [-5.6, 9.75], [4.6, 9.7], [5.7, 9.75], [-8.5, 9.75]], BACK = [[0, 10.85], [1.1, 10.9], [2.2, 10.95], [-1, 11], [-5.1, 11], [5.2, 11.1], [.6, 12], [-.6, 12.1], [1.9, 12.1]], SPOT = [...GATE, ...WALLS, ...BACK].map((p, i) => ({ x: p[0], z: p[1], front: i < 9, gate: i < 4, who: null, dmg: 0 }));
  const zed = i => ({ zed: 1, i, x: 0, y: H, z: 0, ry: 0, t: R() * 20, k: R(), ph: R() * 6, j: joints(), skin: DEAD[i % 5], scale: 1.14 + R() * .14, pose: 'lurk', way: [], up: false, hp: 0, hurt: 0, state: 'roam', wait: 0, cool: 0, greet: 0, floor: H }); for (let i = 0; i < 36; i++) zeds.push(zed(i));
  const RING = [[-6.4, 11.6], [-3.8, 11.6], [-1.2, 11.6], [1.4, 11.6], [4.0, 11.6], [6.6, 11.6], [-7.0, 13.4], [-4.4, 13.4], [-1.8, 13.4], [0.8, 13.4], [3.4, 13.4], [6.0, 13.4], [8.4, 13.4], [-6.0, 15.3], [-3.4, 15.3], [-0.8, 15.3], [1.8, 15.3], [4.4, 15.3], [7.0, 15.3], [-7.4, 17.2], [-4.8, 17.2], [-2.2, 17.2], [0.4, 17.2], [3.0, 17.2], [5.6, 17.2], [-5.3, 19.4], [-2.3, 19.4], [0.7, 19.4], [3.7, 19.4]];
  /* 看得见的地方不凭空多一只、少一只：从土里爬出来，走的时候钻回去 */
  const seen2 = (x, z) => { cam.updateMatrixWorld(); v3.set(x, H + 1, z).project(cam); return Math.abs(v3.x) < 1.12 && v3.y > -1.3 && v3.y < 1.12; };
  const born = (z, x, zz) => { z.dig = !placing && seen2(x, zz) ? 1.5 : 0; z.sink = 0; z.up = true; z.x = x; z.z = zz; z.y = H; z.fall = 0; z.dead = 0; z.hurt = 0; z.way = []; z.state = 'roam'; z.wait = 0; z.hp = 3; z.kx = z.kz = 0; z.aimed = 0; z.trip = 0; z.spot = null; z.ry = Math.atan2(-x, 4 - zz); };
  const edge0 = i => { const q = i == null ? R() : (i % 3 + .5) / 3; return q < .38 ? [rr(-17, -15), rr(13, 18.9)] : q < .76 ? [rr(15, 17), rr(11, 15)] : [rr(-9, 6), rr(24, 27)]; };
  /* 只从走得进来的地方来：两边有几块被房子围死的空地 */
  const edge = i => { for (let k = 0; k < 12; k++) { const p = edge0(k < 6 ? i : null), w = path(...p, .4, 13.4, 1), e = w[w.length - 1]; if (e && Math.hypot(e[0] - .4, e[1] - 13.4) < 1.5) return p; } return [rr(-6, 6), rr(24, 26)]; };
  const quiet = () => s.act == 'sleep' || s.act == 'dawn', night = () => s.light == 'night' || s.light == 'sleep';
  const crowd = () => quiet() ? 1 : 20 + Math.round((1 - s.power) * 2);
  function startWave() {
    const n = clamp((s.light == 'day' ? 5 : s.light == 'dusk' ? 8 : 10) - (s.act == 'rest' ? 2 : 0) + Math.round((1 - s.power) * 5) - (s.hol ? 4 : 0), 3, 14); war.on = true; war.t = 0; war.break = 0; SPOT.forEach(p => p.who = null); let c = 0;
    for (const z of zeds.filter(z => z.up && z.hp > 0).concat(zeds.filter(z => !z.up))) { if (c >= n) break; if (!z.up) born(z, ...edge(c)); z.state = 'come'; z.hp = s.light == 'day' ? 3 : 4; z.way = []; z.wait = c < 5 ? rr(0, 3) : rr(5, 15); /* 分两拨来 */ z.aimed = 0; c++; }
  }
  const leave = z => { if (z.spot) z.spot.who = null; z.spot = null; z.state = 'go'; z.way = path(z.x, z.z, ...pick([[-16.5, 15.5], [16.5, 13.5], [-6.5, 26.5], [4.5, 26.5]]), 1); };
  function endWave() { war.on = false; war.next = (s.light == 'day' ? rr(55, 85) : s.light == 'dusk' ? rr(40, 60) : rr(26, 42)) * (.6 + .4 * s.power); zeds.forEach(z => z.up && z.hp > 0 && (z.state == 'come' || z.state == 'hit') && leave(z)); }
  function hurt(z, by) { if (!z.up || z.hp <= 0 || z.dig > 0 || z.sink > 0) return; z.trip = 0; z.hp -= war.on && war.t > 38 ? 2 : 1; /* 拖久了下手更重，保证是打退的 */ z.hurt = .32; const a = Math.atan2(z.x - by.x, z.z - by.z); z.kx = S(a) * 3.4; z.kz = Math.abs(Math.cos(a)) * 3.4; z.wait = .4; if (z.state == 'hit') z.state = 'come'; if (z.hp <= 0) { if (z.spot) z.spot.who = null; z.spot = null; z.state = 'dead'; z.dead = 0; z.way = []; } }
  function shade(z, dt) {
    z.t += dt; z.hurt = Math.max(0, z.hurt - dt); z.cool = Math.max(0, z.cool - dt); z.floor = H; z.y = H;
    if (z.dig > 0 || z.sink > 0) { const q = z.dig > 0 ? (z.dig = Math.max(0, z.dig - dt)) / 1.5 : 1 - (z.sink = Math.max(.001, z.sink - dt)) / 1.5; z.y = H - 1.95 * q; z.pose = 'claw'; if (z.cool <= 0) { z.cool = 1.1; z.left = !z.left; } if (R() < dt * 14) puff(z.x, H + .15, z.z, 2, SOIL, .5, 1.8); if (z.sink > 0 && z.sink <= .001) z.up = false; return; }
    if (z.kx || z.kz) { const x = z.x + z.kx * dt, q = z.z + z.kz * dt, e = Math.exp(-dt * 9); if (fits(grid(OUTG, 1), x, q)) { z.x = x; z.z = q; } z.kx *= e; z.kz *= e; if (Math.abs(z.kx) + Math.abs(z.kz) < .1) z.kx = z.kz = 0; }
    if (z.hp <= 0) { z.dead += dt; z.pose = 'dead'; z.fall = Math.min(1, z.dead / .45) ** 2 * 1.5; z.y = H + (z.fall > 1 ? .12 : 0); z.hurt = .1; if (z.dead > 1.3) { puff(z.x, H + .4, z.z, 14, SMOKE, .7, .9); z.up = false; } return; }
    if (z.wait > 0) { z.wait -= dt; z.pose = 'lurk'; return; }
    if (z.state == 'come') {
      if (!z.spot || !z.spot.front) { let best = null, bd = 1e9; for (const p of SPOT) if (!p.who && (!z.spot || p.front)) { const d = Math.hypot(p.x - z.x, p.z - z.z) + (p.front ? 0 : 9) + (p.gate ? 0 : 2.5); if (d < bd) { bd = d; best = p; } } if (best) { if (z.spot) z.spot.who = null; best.who = z; z.spot = best; z.way = path(z.x, z.z, best.x, best.z, 1); } }
      if (z.way.length) { z.pose = 'shamble'; walk(z, dt, (.85 + z.k * .4) * (Math.hypot(z.x, z.z - 9) > 9 ? 1.5 : 1)); return; }
      if (!z.spot) { z.pose = 'lurk'; return; } if (Math.hypot(z.spot.x - z.x, z.spot.z - z.z) > .25) { z.way = [[z.spot.x, z.spot.z]]; return; } turn(z, PI, dt * 4); if (z.spot.front) { z.state = 'hit'; z.cool = rr(.4, 1.1); } else z.pose = 'lurk'; return;
    }
    if (z.state == 'hit') { turn(z, PI, dt * 4); z.pose = 'claw'; const b = z.cool; if (b <= 0) { z.cool = 1.1; z.left = !z.left; z.done = false; } if (!z.done && z.cool < .42 && z.cool > 0) { z.done = true; const p = z.spot; p.dmg = Math.min(20, p.dmg + 1); puff(z.x, G + 2.3, 8.95, 4, p.gate ? CHIP : DUST, .3);
        if (!p.gate && p.dmg >= 9 && !war.break && !mend && s.light != 'day') { const i = COL.findIndex(c => c[1] == 8 && c[0] == Math.floor(p.x)); if (i >= 0) { war.break = 1; broken.add(i); column(i, i < built.wall); puff(p.x, G + 4, 8.5, 26, ['858c8f', '9ea5a7', '7a5933'], .8, 2.2); } } } return; }
    if (z.state == 'go') { z.pose = 'shamble'; if (!walk(z, dt, 1.15 + z.k * .4)) { if (seen2(z.x, z.z)) z.sink = 1.5; else z.up = false; } return; }
    const prey = men.find(m => m.i && !m.hid && m.z > 8.6 && m.y < H + 1 && Math.hypot(m.x - z.x, m.z - z.z) < 6); z.hunt = Math.max(0, (z.hunt || 0) - dt);
    if (prey) { const d = Math.hypot(prey.x - z.x, prey.z - z.z); if (d < 1.25) { turn(z, Math.atan2(prey.x - z.x, prey.z - z.z), dt * 5); z.way = []; z.pose = 'claw'; if (z.cool <= 0) { z.cool = 1.1; z.left = !z.left; } return; } if (!z.hunt) { z.hunt = .8; z.way = path(z.x, z.z, prey.x, Math.max(9.6, prey.z), 1); } }
    // 平时：在外面慢慢晃，走走停停，不靠墙，偶尔绊一跤
    if (z.trip > 0) { z.trip = Math.max(0, z.trip - dt); const u = 1 - z.trip / 2.8; z.pose = 'trip'; z.y = H + .13 * clamp(Math.min(u / .14, (.96 - u) / .36), 0, 1); return; } if (z.way.length && R() < dt * .025) { z.trip = 2.8; return; }
    if (z.way.length) { z.pose = 'shamble'; walk(z, dt, .6 + z.k * .3); return; } z.pose = 'reach'; turn(z, PI + (z.k - .5) * .7, dt * 2); /* 停下来就朝着墙里伸手 */ z.idle = (z.idle || 0) - dt; if (z.idle <= 0) { z.idle = rr(3, 9); const p = pick(RING.filter(q => Math.hypot(q[0] - z.x, q[1] - z.z) < 7 && !zeds.some(o => o != z && o.up && Math.hypot(o.x - q[0], o.z - q[1]) < 1.6))) || pick(RING); z.way = path(z.x, z.z, p[0] + rr(-.4, .4), p[1] + rr(-.4, .4), 1); }
  }
  function war1(dt) {
    const up = zeds.filter(z => z.up), roam = up.filter(z => z.state == 'roam'), want = war.on ? 13 : crowd(); // 打起来的时候外面也还站着一大群
    if (roam.length < want && (!war.on || R() < dt * 1.5)) { const z = zeds.find(z => !z.up); if (z) { if (placing) { const p = pick(RING.filter(q => !up.some(o => Math.hypot(o.x - q[0], o.z - q[1]) < 1.5)).concat([RING[0]])); born(z, p[0], p[1]); } else born(z, ...edge()); } } else if (!war.on && roam.length > want + 1) leave(roam[0]);
    if (war.on) { war.t += dt; const n = up.filter(z => z.hp > 0 && (z.state == 'come' || z.state == 'hit')).length; if (!n || war.t > 60 || quiet()) endWave(); } else if (!quiet()) { war.next -= dt; if (war.next <= 0) startWave(); }
    if (mend && mend.who >= men.length) mend = null;
    if (!war.on) { SPOT.forEach(p => p.dmg = Math.max(0, p.dmg - dt * .9)); if (!mend && broken.size && men.length > 1) { const i = [...broken][0]; mend = { i, x: COL[i][0] + .5, who: Math.min(men.length - 1, 3) }; } }
    zeds.forEach(z => z.up && shade(z, dt)); const g = grid(OUTG, 1);
    for (let a = 0; a < up.length; a++) for (let b = a + 1; b < up.length; b++) { const p = up[a], q = up[b]; if (p.hp <= 0 || q.hp <= 0) continue; const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz); if (d > .95 || d < .001) continue; const v = Math.min(.95 - d, dt * (d < .6 ? 1.6 : .8)) / d / 2; for (const [m, k] of [[p, -1], [q, 1]]) if (m.state != 'hit' && !(m.spot && !m.way.length) && fits(g, m.x + dx * v * k, m.z + dz * v * k)) { m.x += dx * v * k; m.z += dz * v * k; } }
  }

  /* ---------- 镜头和天色 ---------- */
  const r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power', preserveDrawingBuffer: !!opt.keep }); r.outputColorSpace = 'srgb-linear'; r.autoClear = false;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(36, 1, 1, 170), view = { yaw: PI + .1, pitch: .5, zoom: 1, d: 25.6, at: [-.6, 9.4, 15.6] }, U = W.uniforms; let dpr = Math.min(window.devicePixelRatio || 1, 2), auto = 0, cw = 0, ch = 0;
  const st = { r, scene, cam, frames: 0, shift: [0, 0], get dpr() { return dpr; }, setDpr(v) { dpr = v; st.size(cw, ch); }, size(w, h) { if (!w || !h) return; cw = w; ch = h; r.setPixelRatio(dpr); r.setSize(w, h, false); cam.aspect = w / h; cam.setViewOffset(w, h, -w * st.shift[0], h * st.shift[1], w, h); aim(0); }, draw() { r.clear(); r.render(scene, cam); st.frames++; } };
  function aim(dt) { auto += dt; const a = cam.aspect, back = 0, /* 背后是林子：抬高、拉远一点，不贴进树里 */ d = view.d * (a < .82 ? .82 / a * .97 + .03 : a > 1.2 ? .84 : 1) / Math.min(view.zoom, 2.6 - 1.4 * back), y = view.yaw + (still ? 0 : S(auto * .09) * .06), p = Math.max(view.pitch, .32 + .4 * back); const [ox, oy, oz] = view.at; cam.position.set(ox + S(y) * Math.cos(p) * d, oy + S(p) * d, oz + Math.cos(y) * Math.cos(p) * d); cam.lookAt(ox, oy, oz); far = d; cam.far = d + 110; cam.updateProjectionMatrix(); dome.position.copy(cam.position); }
  let far = 43.5; const c3 = h => Mobs.hex(h).map(v => v / 255), LIGHT = { day: [[.96, .97, .9], .05, c3('a3b09c'), c3('6d858a'), 29, 60], dusk: [[.8, .62, .52], .06, c3('b9825c'), c3('5a4f70'), 29, 64], night: [[.33, .45, .58], .06, c3('182a32'), c3('0b151a'), 29, 62], sleep: [[.17, .24, .43], .05, c3('0b1120'), c3('060a15'), 50, 94], dawn: [[.88, .76, .7], .06, c3('e3b796'), c3('8fb0e0'), 50, 96] }, mood = JSON.parse(JSON.stringify(LIGHT.day)), top = { value: new T.Vector3() };
  const WX = { snow: [.86, 'aebccb', .55, -4], rain: [.7, '8696a4', .7, -6], fog: [.84, 'b4bec4', .8, -15] }; // [天光剩几成, 雾色, 雾色掺几成, 雾近几格]
  const cloudy = to => { const w = WX[s.wx]; if (!w) return to; const k = to[0][0] + .12, g = c3(w[1]).map(v => v * Math.min(1, k)), m = c => c.map((v, i) => v + (g[i] - v) * w[2]), l = (to[0][0] + to[0][1] + to[0][2]) / 3; return [to[0].map(v => (v + (l - v) * .35) * w[0]), to[1], m(to[2]), m(to[3]), to[4] + w[3], to[5] + w[3] * 1.6]; };
  const lerp = k => { const to = cloudy(LIGHT[s.light] || LIGHT.day); to.forEach((v, i) => { if (Array.isArray(v)) v.forEach((q, j) => mood[i][j] += (q - mood[i][j]) * k); else mood[i] += (v - mood[i]) * k; }); U.sky.value.set(...mood[0]); U.amb.value = mood[1]; U.fogC.value.set(...mood[2]); top.value.set(...mood[3]); const e = Math.max(0, far - 43.5); U.fogR.value.set(mood[4] + e, mood[5] + e); }; // 竖长屏退得远，雾跟着退
  const dome = new T.Mesh(new T.SphereGeometry(100, 16, 12), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, depthTest: false, uniforms: { a: U.fogC, b: top }, vertexShader: 'varying float y; void main(){ y=normalize(position).y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float y; uniform vec3 a,b; void main(){ gl_FragColor=vec4(mix(a,b,clamp(y*2.6,0.,1.)),1.); }' })); dome.renderOrder = -1; dome.frustumCulled = false;

  /* 地图外面接着铺草地，转到哪边都看不到世界的边 */
  const field = (() => { const g = new T.BufferGeometry(), a = -150, b = 150, y = H - .02; g.setAttribute('position', new T.Float32BufferAttribute([a, y, a, a, y, b, b, y, b, b, y, a], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: U, vertexShader: `varying vec2 p; void main(){ p=position.xz; vec4 q=viewMatrix*vec4(position,1.); gl_Position=projectionMatrix*q; }`, fragmentShader: `precision highp float; uniform sampler2D map; uniform vec3 sky,fogC; uniform float amb; uniform vec2 fogR; varying vec2 p; ${W.SNOW} void main(){ if(p.x>${W.X0 + .1}&&p.x<${W.X0 + W.NX - .1}&&p.y>${W.Z0 + .1}&&p.y<${W.Z0 + W.NZ - .1}) discard; ivec2 t=ivec2(floor(mod(p,1.)*16.)); float z=floor(p.y),n=z>12.5&&z<18.5?(abs(z-16.)<.5&&mod(floor(p.x),5.)<1.5?${TEX.id.line}.:${TEX.id.asph}.):abs(z-15.5)<3.6?${TEX.id.gravel}.:${TEX.id.grassT}.; vec3 c=texelFetch(map,ivec2(int(mod(n,${TEX.N}.)),int(floor(n/${TEX.N}.)))*16+t,0).rgb; if(snow>.02) c=snowy(c,floor(p*16.),n==${TEX.id.grassT}.?1.05:.42); float f=clamp((distance(vec3(p.x,${H}.,p.y),cameraPosition)-fogR.x)/(fogR.y-fogR.x),0.,1.); gl_FragColor=vec4(mix(c*(sky+amb),fogC,f),1.); }` })); m.frustumCulled = false; return m; })();

  /* ---------- 搭起来 ---------- */
  const C2 = { G, H, R, rr, pick, clamp, PI, S, W, puff, walk, path, turn, joints, men, zeds, war, s, scene, SEAT, SANTA, DEAD, DUST, SMOKE, pose, bit: b => { if (bits.length < 400) bits.push(b); }, see: (x, y, z) => { cam.updateMatrixWorld(); v3.set(x, y, z).project(cam); return Math.abs(v3.x) < 1.06 && Math.abs(v3.y) < 1.1; }, keep: null, glowSky: 0 }, hap = Happen(C2);
  land(); fort(); hap.dress(); sync(true); gate(false); W.build(); U.map.value = TEX.done(); scene.add(dome, field, W.group, Mobs.group);
  let time = 0, treat = 0, flare = 0, joining = 0, placing = true, gateT = 0; const BM = Mobs.M(), v3 = new T.Vector3(), WHITE = [1, 1, 1];
  function people(dt) {
    const n = clamp(Math.floor(s.people), 1, 8); while (men.length < n) { const i = men.length, m = spawn(i, i ? SEAT[(i - 1) % 7][0] : 3.5, i ? SEAT[(i - 1) % 7][1] - .1 : -9.8); if (joining && i) { m.x = -9.5; m.z = 15.5; joining = 0; } if (!i) m.y = m.floor = G + 8; men.push(m); } men.length = n;
    const t = men[0]; t.t += dt; t.cool = Math.max(0, t.cool - dt); t.tool = 'bow'; t.greet > 0 ? (t.pose = 'guard', turn(t, Math.atan2(cam.position.x - t.x, cam.position.z - t.z), dt * 5)) : war.on ? defend(t, 'shoot', dt) : (t.pose = 'guard', turn(t, S(t.t * .16) * 1.1, dt * 2)); // 塔上的
    for (let i = 1; i < n; i++) man(men[i], dt); const want = men.some(m => m.i && (m.z > 8.4 || m.way.some((w, j) => j < 3 && w[1] > 8.4 || w[1] < 7.6 && m.z > 8)) && m.z > 5 && Math.abs(m.x) < 14) || hap.door(); gateT = want ? .7 : Math.max(0, gateT - dt); const near = zeds.some(z => z.up && z.hp > 0 && z.z < 10.6 && z.z > 8 && Math.abs(z.x) < 4); if (!(near && !want)) gate(gateT > 0 ? 1 : 0); else gate(0);
  }
  function step(dt) {
    dt = Math.min(dt, .1); time += dt; treat = Math.max(0, treat - dt); [...men, ...zeds].forEach(m => { m.greet = Math.max(0, m.greet - dt); if (m.fid && (m.fid.t -= dt) <= 0) m.fid = null; }); if (hap.dress()) { ING.length = OUTG.length = 0; W.relight(true); } sync(); lerp(Math.min(1, dt * .9)); hap.step(dt); people(dt); war1(dt);
    for (let i = arrows.length - 1; i >= 0; i--) { const a = arrows[i]; a.t += dt / a.d; if (a.t >= 1) { hurt(a.z, a.who); if (a.z.aimed) a.z.aimed--; arrows.splice(i, 1); } }
    for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.life -= dt; if (b.life <= 0) { bits.splice(i, 1); continue; } b.vy -= b.g * dt; if (b.drag) { const e = Math.exp(-dt * b.drag); b.vx *= e; b.vy *= e; b.vz *= e; } b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.y < H + .04 && b.z < 21) { b.y = H + .04; b.vy = 0; b.vx *= .8; b.vz *= .8; } }
    men.forEach(m => pose(m, dt)); zeds.forEach(z => z.up && pose(z, dt)); U.time.value = time; flare = Math.max(0, flare - dt * .8); U.fireK.value = (still ? 1 : .97 + .03 * S(time * 9) * S(time * 5.3)) + flare * .35; aim(dt); paint(); W.update();
  }
  function paint() {
    Mobs.begin(); const cap = s.hol == 'xmas'; men.forEach(m => { if (!m.hid) { Mobs.show({ ...m, cap: cap && m.i % 3 != 1 && !name(Math.floor(m.x), G + 3, Math.floor(m.z)), y: m.y + m.lift, hold: m.tool, load: m.load }); } }); zeds.forEach(z => z.up && Mobs.show({ ...z, hold: null, cap: cap && z.i == 2 }));
    for (const b of bits) { Mobs.place(BM, b.x, b.y, b.z, 0, 0, 0).scale(v3.set(b.s, b.s, b.s)); Mobs.draw.bit(BM, b.lit ? [15, 15] : W.at(b.x, b.y, b.z).map(v => Math.max(v, b.lo || 5)), b.lit && b.life < .5 ? b.c.map(v => v * (.35 + b.life * 1.3)) : b.c); } hap.paint();
    for (const a of arrows) { const p = q => { const z = a.z; return [a.a[0] + (z.x - a.a[0]) * q, a.a[1] + (z.y + 1.1 - a.a[1]) * q + S(q * PI) * a.d * 1.6, a.a[2] + (z.z - a.a[2]) * q]; }, u = p(a.t), v = p(a.t + .04), d = Math.hypot(v[0] - u[0], v[2] - u[2]); Mobs.place(BM, ...u, -Math.atan2(v[1] - u[1], d), Math.atan2(v[0] - u[0], v[2] - u[2]), 0).multiply(Mobs.place(BM2, 0, 0, 0, 0, -PI / 2, 0)); Mobs.draw.arrow(BM, [15, 9], WHITE); }
    for (const p of SPOT) if (p.front && p.dmg > 2 && !(p.gate && built.gate)) { const c = Math.min(2, p.dmg / 5 | 0), x = Math.floor(p.x); for (const y of [H, G + 2]) Mobs.draw.crack(Mobs.place(BM, x, y, p.gate ? 8.255 : 9.005, 0, 0, 0), [15, 15], WHITE, TEX.id['crack' + (y == H ? Math.max(0, c - 1) : c)]); }
    Mobs.end();
  }
  const BM2 = Mobs.M();
  const api = { state: s, view, men, zeds, war, stage: st, step, get near() { return zeds.filter(z => z.up && z.hp > 0).length; }, get lamps() { return LIVE_AT.filter(v => s.power > v).length; },
    set(o) { Object.assign(s, o); }, event(k, n = 0) { if (hap.ACT[k]) return hap.start(k, n); if (k == 'finish') { hap.start(hap.FINISH[n % hap.FINISH.length], n); const a = s.act == 'scavenge' ? [6.5, G + 2.5, -4] : s.act == 'power' ? [6.5, G + 2.4, 2.5] : s.act == 'house' ? [-4, G + 1.8, 4] : [COL[clamp(goodN(), 0, 11)][0] + .5, G + 4, 8.5]; puff(...a, 30, ['ffd873', 'ffb83d', 'eef3f4'], .8, 3); } if (k == 'join') joining = 1; }, hapo: () => hap.cur && hap.cur.o, get happening() { return hap.cur && hap.cur.k; }, get busy() { return !!hap.cur || war.on && war.t < 60 || treat > 0; }, spots: SPOTS,
    /* 加餐：除了放哨的，大家围到火边吃一顿；只是动画，不碰进度 */
    feed() { treat = 18; if (war.on) endWave(); war.next = Math.max(war.next, 22); }, // 吃饭这会儿不来
    /* 点画面（0 到 1，左上角是 0,0），点哪里哪里有反应：丧尸被推开一步，人抬头挥手，火堆蹿起火星、大家围过来吃一顿，大门开一下，别处溅起碎屑 */
    tap(x, y) {
      api.touch(); cam.updateMatrixWorld(); const at = (a, b, c) => { v3.set(a, b, c).project(cam); return [(v3.x + 1) / 2, (1 - v3.y) / 2]; }, off = p => Math.hypot(p[0] - x, (p[1] - y) / cam.aspect);
      let best = null, bd = .07; for (const m of [...men, ...zeds]) { if (m.hid || m.zed && (!m.up || m.hp <= 0)) continue; const d = off(at(m.x, m.y + 1.1, m.z)); if (d < bd) { bd = d; best = m; } }
      const fire = off(at(.5, H + .6, 3.5)); if (fire < .065 && fire < bd) { flare = 1; for (let i = 0; i < 34 && bits.length < 360; i++) bits.push({ x: .5 + rr(-.3, .3), y: H + rr(.3, .9), z: 3.5 + rr(-.3, .3), vx: rr(-.9, .9), vy: rr(2.2, 5.4), vz: rr(-.9, .9), drag: 1.1, life: rr(.5, 1.5), c: Mobs.hex(pick(['ffd873', 'ffb03a', 'ff7a2a'])).map(v => v / 255), s: rr(1.8, 3.8), g: 1.2, lit: 1 }); if (treat <= 0 && !war.on) api.feed(); return 'fire'; }
      if (best) { if (best.zed) { best.hp += war.on && war.t > 38 ? 2 : 1; hurt(best, { x: best.x, z: best.z - 1 }); puff(best.x, best.y + 1.3, best.z, 12, CHIP, .5, 2.2, 1.6); } else { best.greet = 2.6; best.fid = null; } return best.zed ? 'zed' : 'man'; }
      const q = [at(-1, H, 8.6), at(3, H, 8.6), at(3, H + 3.4, 8.6), at(-1, H + 3.4, 8.6)], within = q.every((p, i) => { const o = q[(i + 1) % 4]; return (o[0] - p[0]) * (y - p[1]) - (o[1] - p[1]) * (x - p[0]) <= 0; }); if (within) { gateT = 1.8; puff(1, H + .1, 9, 18, s.snow > .3 ? SMOKE : DUST, 1.6, 1.2, 1.6); return 'gate'; }
      v3.set(x * 2 - 1, 1 - y * 2, .5).unproject(cam).sub(cam.position).normalize(); const d = [v3.x, v3.y, v3.z], o = cam.position; for (let k = 8; k < 110; k += .12) { const X = o.x + d[0] * k, Y = o.y + d[1] * k, Z = o.z + d[2] * k; if (Y < G) break; const n = name(Math.floor(X), Math.floor(Y), Math.floor(Z)); if (!n || n == 'tuft') continue; const e = k - .5; puff(o.x + d[0] * e, o.y + d[1] * e, o.z + d[2] * e, 24, s.snow > .3 ? SNOW : /grass|dirt|leaf/.test(n) ? SOIL : DUST, .5, 3.4, 2); return 'spot'; }
      puff(o.x + d[0] * 34, o.y + d[1] * 34, o.z + d[2] * 34, 24, SMOKE, .8, 3.4, 2); return 'sky';
    },
    /* 一步到位：打开时直接是进行中的样子，截图也用它 */
    settle(sec = 14) { placing = true; if (time < 1) { war.next = night() ? 24 + sec : 34 + sec; /* 先让小庆祝、稀有事演完，再来攻 */ for (let i = 0; i < 8; i++) war1(.01); } for (let i = 0; i < sec * 10; i++) step(.1); placing = false; lerp(1); U.snow.value = s.snow || 0; W.update(true); }, resize() { st.size(canvas.clientWidth, canvas.clientHeight); }, draw: () => st.draw() };
  /* 播放：每秒 30 格封顶，20 秒没人碰降到 20 格，切后台停；连着掉帧就降清晰度 */
  let raf = 0, last = 0, seen = performance.now(), slow = 0; api.fps = 0;
  const loop = n => { raf = requestAnimationFrame(loop); const gap = n - seen > 2e4 ? 50 : 1000 / 30, d = n - last; if (d < gap - 3) return; last = n; step(d / 1000); st.draw(); api.fps += (1000 / d - api.fps) * .06; if (d < 400) { slow = d > gap * 1.45 ? slow + 1 : Math.max(0, slow - .5); if (slow > 24 && dpr > 1.1) { st.setDpr(Math.max(1.1, dpr - .45)); slow = 0; } } };
  api.play = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }; api.stop = () => { cancelAnimationFrame(raf); raf = 0; }; api.touch = () => { seen = performance.now(); };
  // 手指：左右转、上下抬、双指放大
  const pt = new Map(); let pin = 0;
  canvas.addEventListener('pointerdown', e => { pt.set(e.pointerId, e); canvas.setPointerCapture(e.pointerId); pin = 0; api.touch(); });
  canvas.addEventListener('pointermove', e => { const o = pt.get(e.pointerId); if (!o) return; api.touch(); if (pt.size == 1) { view.yaw -= (e.clientX - o.clientX) * .007; view.pitch = clamp(view.pitch + (e.clientY - o.clientY) * .005, .32, 1.2); } pt.set(e.pointerId, e); if (pt.size == 2) { const [a, c] = [...pt.values()], d = Math.hypot(a.clientX - c.clientX, a.clientY - c.clientY); if (pin) view.zoom = clamp(view.zoom * d / pin, .8, 2.6); pin = d; } });
  for (const k of ['pointerup', 'pointercancel']) canvas.addEventListener(k, e => { pt.delete(e.pointerId); pin = 0; });
  canvas.addEventListener('wheel', e => { e.preventDefault(); api.touch(); view.zoom = clamp(view.zoom * Math.exp(-e.deltaY * .001), .8, 2.6); }, { passive: false });
  api.resize(); lerp(1); return api;
};
