/* 各个世界共用的一套：小人（动作、找路、换活）、动物、碎屑、下雪下雨、镜头、天色、手指、播放，还有「正在演哪件事」。
   每个世界自己写：方块和地形、哪里能待、各种活、自己的事件（见 town.js）。贴图、网格、小人模型、事件排期用 shelter/src 里的那几份。
   const api = Core(canvas, opt, K => ({ ... }))，K 是递给世界的工具，返回的东西见下面 w.xxx 的用处。 */
const Core = (canvas, opt, make) => {
  const T = THREE, W = World, { def, set, name } = W, G = 8, H = G + 1, PI = Math.PI, cos = Math.cos, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const s = { power: 1, done: 0, people: 4, day: 1, act: 'idle', light: 'day' }; let w = {}, time = 0, treat = 0, placing = true;
  let sd = 20261224; const R = () => { sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ sd >>> 15, 1 | sd); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const rr = (a, b) => a + R() * (b - a), pick = a => a[Math.floor(R() * a.length)], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const hash = (x, z) => { let t = Math.imul(x * 374761393 + z * 668265263 | 0, 1274126177); t ^= t >>> 13; t = Math.imul(t, 1103515245); return ((t ^ t >>> 16) >>> 0) / 4294967296; };
  const bump = (x, z) => { const f = (a, q) => { const X = Math.floor(x / q), Z = Math.floor(z / q), k = t => t * t * (3 - 2 * t), u = k(x / q - X), v = k(z / q - Z), h = (i, j) => hash(X + i + a, Z + j); return (h(0, 0) * (1 - u) + h(1, 0) * u) * (1 - v) + (h(0, 1) * (1 - u) + h(1, 1) * u) * v; }; return f(0, 13) * .7 + f(91, 6) * .3; };
  const bits = [], DUST = ['b9b4a8', '9a958a', '8a663d'], CHIP = ['7a5933', '5a3f23', '8a663d'], SOIL = ['79553a', '5f8a3a', '8f6b4a'], SMOKE = ['d8d8d8', 'b9b9b9', 'eeeeee'];
  const puff = (x, y, z, n, cols, r = .6, up = 1.6) => { for (let i = 0; i < n && bits.length < 300; i++) bits.push({ x: x + rr(-r, r) * .7, y: y + rr(-r, r) * .6, z: z + rr(-r, r) * .7, vx: rr(-1, 1), vy: rr(.2, 1) * up, vz: rr(-1, 1), life: rr(.5, 1.1), c: Mobs.hex(pick(cols)).map(v => v / 255), s: rr(1, 2.4), g: cols == SMOKE ? -.4 : 7 }); };

  /* ---------- 找路 ---------- */
  const QX = -20, QZ = -14, QW = 41, QD = 42, ING = [], cell = (x, z) => (Math.floor(z) - QZ) * QW + Math.floor(x) - QX;
  const PASS = { tuft: 1 }, open = (x, z) => [H, G + 2].every(y => { const n = name(x, y, z); return !n || PASS[n]; });
  function grid(g) { if (!g.length) for (let z = QZ; z < QZ + QD; z++) for (let x = QX; x < QX + QW; x++) g.push(w.walk(x, z) && open(x, z) && W.solid(x, G, z) ? 1 : 0); return g; }
  const fits = (g, x, z) => [[.3, .3], [-.3, .3], [.3, -.3], [-.3, -.3]].every(([u, v]) => g[cell(x + u, z + v)]);
  function path(ax, az, bx, bz) {
    const g = grid(ING); if (!g[cell(clamp(ax, QX, QX + QW - .01), clamp(az, QZ, QZ + QD - .01))]) { /* 站在不该站的地方（冰面中间）：先直走到最近能走的那格 */ let n = null, bd = 99; for (let k = 0; k < g.length; k++) if (g[k]) { const x = k % QW + QX + .5, z = (k / QW | 0) + QZ + .5, d = Math.hypot(x - ax, z - az); if (d < bd) { bd = d; n = [x, z]; } } if (n) return [n, ...path(...n, bx, bz)]; }
    const N = QW * QD, from = new Int32Array(N).fill(-1), a = cell(clamp(ax, QX, QX + QW - .01), clamp(az, QZ, QZ + QD - .01)), b = cell(bx, bz), q = [a]; from[a] = a; let best = a, bd = 1e9;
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
  };
  /* 手上正忙着也会顺带做的小动作：只改手和头，脚不动；拿着家伙的时候用左手 */
  const FID = { drink: t => ({ aR: -1.75 - Math.max(0, S(t * 1.6)) * .45, aRy: .42, hx: -.22, ix: .9 }), stretch: t => ({ aR: -2.95, aL: -2.95, aRz: .15 + S(t * 2) * .1, aLz: .15 - S(t * 2) * .1, hx: -.3, lean: -.1 }), yawn: () => ({ aL: -2.05, aLy: -.62, hx: -.3 }), wipe: t => ({ aL: -2.25, aLy: -.55 + S(t * 6) * .16, hx: .08 }), scratch: t => ({ aL: -2.65 + S(t * 13) * .1, aLy: -.3, hx: .1, hy: .15 }), look: t => ({ hx: -.42, hy: S(t * .7) * .3, aL: -2.2, aLy: -.5 }), warm: t => ({ aR: -1.3, aL: -1.3, aRy: .3 + S(t * 9) * .12, aLy: -.3 + S(t * 9) * .12, hx: .2 }), nod: t => ({ hx: .1 + S(t * 6) * .14 }), talk: t => ({ aR: -.95 + S(t * 4) * .3, aRy: -.15, hx: S(t * 4) * .05 }), poke: t => ({ aR: -1.05 + S(t * 5) * .1, ix: 2.1, aRy: S(t * 2.4) * .2, hx: .28, lean: .12 }), doze: t => ({ hx: .5 + S(t * 1.4) * .06, aR: -.5, aL: -.5 }),
    cheer: t => ({ aR: -2.9 + S(t * 11) * .2, aL: -2.9 - S(t * 11) * .2, aRz: .2, aLz: .2, hx: -.2 }), clap: t => ({ aR: -1.35, aL: -1.35, aRy: .28 + S(t * 12) * .24, aLy: -.28 - S(t * 12) * .24, hx: S(t * 6) * .06 }), toast: (t, u) => ({ aR: -1.2 - Math.min(1, u * 3) * 1.15 + (u > .5 ? S(t * 3) * .15 : 0), aL: -.4, hx: -.15, ix: .9 }), dance: (t, u, sit) => ({ aR: -1.9 + S(t * 7) * .8, aL: -1.9 - S(t * 7) * .8, aRz: .3, aLz: .3, hy: S(t * 3.5) * .4, hx: S(t * 7) * .08, ...(sit ? {} : { lR: S(t * 7) * .4, lL: -S(t * 7) * .4, up: Math.abs(S(t * 7)) * 1.6 }) }), point: t => ({ aR: -1.65 + S(t * 5) * .06, aRy: -.1, hx: -.05 }), waveup: t => ({ aR: -2.8, aRz: .35 + S(t * 9) * .3, hx: -.35 }) };
  const MOVE = { walk: 1, carry: 1, climb: 1, aim: 1, slash: 1, brace: 1 }, SITS = { sit: 1, eat: 1, sitclap: 1, strum: 1 }, FTOOL = { drink: 'mug', toast: 'mug', poke: 'hoe' }, BUSY = { hammer: 1, hoe: 1, sweep: 1, chop: 1, pour: 1, hone: 1, drill: 1, hold: 1 }, OPEN = { sit: ['drink', 'warm', 'stretch', 'talk', 'nod', 'poke', 'yawn', 'doze', 'scratch'], guard: ['yawn', 'scratch', 'look', 'wipe'], work: ['wipe', 'wipe', 'scratch'], idle: ['stretch', 'wipe', 'yawn', 'scratch', 'look', 'drink'] };
  function fidget(m, act, dt) {
    if (m.fid) { if (FTOOL[m.fid.k] && !m.load) m.tool = FTOOL[m.fid.k]; return; }
    const l = act == 'sit' ? OPEN.sit : act == 'guard' || act == 'wary' ? OPEN.guard : BUSY[act] ? OPEN.work : act == 'talk' || act == 'warm' || act == 'stand' || act == 'search' ? OPEN.idle : null; if (!l) return; m.fw = (m.fw == null ? rr(2, 9) : m.fw) - dt; if (m.fw > 0) return;
    m.fw = rr(5, 12); let k = pick(l); if (k == m.lastF) k = pick(l); if ((k == 'poke' || k == 'warm') && act == 'sit' && !(w.warm && w.warm(m))) k = 'nod'; m.lastF = k; const d = k == 'doze' ? rr(5, 8) : rr(2.4, 4); m.fid = { k, t: d, d };
  }
  const joints = () => Object.fromEntries(Mobs.KEYS.map(k => [k, k == 'ix' ? -.35 : 0]));
  function pose(m, dt) { m.lift = (m.lift || 0) + ((SITS[m.pose] ? m.seat || 0 : 0) - (m.lift || 0)) * Math.min(1, dt * 9); const g = m.greet > 0 && !m.zed ? { ...POSE.wave(m.t), ...(SITS[m.pose] ? { lR: -1.45, lL: -1.45, spread: .12, up: -10 } : {}) } : m.fid && !m.zed && !MOVE[m.pose] ? { ...POSE[m.pose](m.t, m.k, m.ph, m), ...FID[m.fid.k](m.t, 1 - m.fid.t / m.fid.d, SITS[m.pose]) } : POSE[m.pose](m.t, m.k, m.ph, m), k = Math.min(1, dt * 14); for (const n of Mobs.KEYS) m.j[n] += ((g[n] == null ? n == 'ix' ? -.35 : 0 : g[n]) - m.j[n]) * (n == 'up' ? Math.min(1, dt * 9) : k); }
  const turn = (m, a, k) => { let d = a - m.ry; d = Math.atan2(S(d), Math.cos(d)); m.ry += clamp(d, -k, k); };
  /* 顺着路走：没转过身先慢走；脚步按实际走过的路算 */
  function walk(m, dt, v) {
    const w = m.way[0]; if (!w) return false; const dy = w[2] == null ? 0 : w[2] - m.y; if (Math.abs(dy) > .02 && Math.hypot(w[0] - m.x, w[1] - m.z) < .05) { const u = Math.min(Math.abs(dy), dt * 2.4); m.y += Math.sign(dy) * u; m.ph += u * 3; turn(m, 0, dt * 9); m.pose = 'climb'; return true; }
    const dx = w[0] - m.x, dz = w[1] - m.z, d = Math.hypot(dx, dz), a = Math.atan2(dx, dz); if (d > .05) turn(m, a, dt * 7); v *= dt * (d < .12 ? 1 : Math.max(.08, Math.cos(a - m.ry))); if (d <= v || d < .01) { m.x = w[0]; m.z = w[1]; if (w[2] == null || Math.abs(dy) < .02) { if (w[2] != null) m.y = w[2]; m.way.shift(); } m.ph += Math.min(d, v) * 3.9; } else { m.x += dx / d * v; m.z += dz / d * v; m.ph += v * 3.9; } return true;
  }

  /* ---------- 盒子拼的东西 ---------- */
  const P = .94 / 16, ID = TEX.id, M = Mobs.M, KM = M(), D = M(), v = new T.Vector3(), v3 = new T.Vector3(), WHITE = [1, 1, 1], FULL = [15, 15], memo = {};
  const night = () => s.light == 'night' || s.light == 'sleep', col = c => memo[c] || (memo[c] = c in ID ? [WHITE, ID[c] - ID.grain] : [Mobs.hex(c).map(n => n / 255), 0]), at = (x, y, z) => W.at(x, y, z).map((n, i) => i ? n : Math.max(n, 3));
  const base = (x, y, z, ry = 0, k = 1, rx = 0, rz = 0) => Mobs.place(M(), x, y, z, rx, ry, rz).scale(v.set(k, k, k)), sub = (p, x, y, z, rx = 0, ry = 0, rz = 0) => M().multiplyMatrices(p, Mobs.place(KM, x * P, y * P, z * P, rx, ry, rz));
  /* 一组盒子 [x, y, z, 宽, 高, 深, 颜色或贴图名]，单位像素 */
  const vox = (m, list, l) => { for (const [x, y, z, w, h, d, c] of list) { const [t, n] = col(c); D.multiplyMatrices(m, Mobs.place(KM, (x + w / 2) * P, (y + h / 2) * P, (z + d / 2) * P, 0, 0, 0)).scale(v.set(w, h, d)); Mobs.draw.box(D, l, t, n); } };

  /* ---------- 四条腿的 ---------- */
  const PET = { dog: { c: 'b98a55', d: '8a6238', w: 'e8dcc4', k: 1.12 }, fox: { c: 'd07a34', d: '3a2a22', w: 'f0ebe0', k: 1, tail: 1 }, cat: { c: 'd8923e', d: 'a8652a', w: 'f4ece0', k: .86, up: 1 }, deer: { c: '8f6b45', d: '5e452c', w: 'd8c8a8', k: 1.45, long: 1 }, stag: { c: 'e9edf2', d: 'c4d0dc', w: 'ffffff', k: 1.7, long: 1, horn: 'ffe9a8' } };
  function pet(o, l) {
    const q = PET[o.kind], L = q.long ? 9 : 5, c = q.c, sit = o.sit || 0, b = base(o.x, o.y, o.z, o.ry, q.k), sw = o.go ? S(o.ph * 2.4) * .6 : 0, hy = o.go ? 0 : S(o.t * .8) * .5, wag = o.happy ? S(o.t * 16) * .6 : S(o.t * 2) * .15;
    const body = sub(b, 0, L - sit * 3.4, -5 + sit * 1, -.75 * sit), fy = L + 5;
    vox(body, [[-2.5, 0, -1, 5, 5, 11, c], [-1.5, -.4, 1, 3, 1, 8, q.w]], l); vox(sub(body, 0, 4, -1, q.up ? .5 : q.tail ? -.35 : .6, wag, 0), q.tail ? [[-1.5, -1.5, -8, 3, 3, 6, c], [-1.5, -1.5, -10, 3, 3, 2, q.w], [-1, -1, -2, 2, 2, 2, c]] : q.up ? [[-.6, 0, -1.2, 1.2, 8, 1.2, q.d]] : [[-.8, -.8, -6, 1.6, 1.6, 6, q.long ? q.w : q.d]], l);
    for (const [x, z, a] of [[-2.4, 3.6 - sit * 1.9, sw], [.6, 3.6 - sit * 1.9, -sw]]) vox(sub(b, 0, L, z, a), [[x, -L, -1, 1.8, L + .5 + sit * 3.6, 1.8, c], [x - .02, -L, -1.02, 1.84, 1.2, 1.84, q.d]], l);
    if (sit) for (const x of [-3, 1]) vox(b, [[x, 0, -4, 2, 2.2, 4.6, c]], l); else for (const [x, z, a] of [[-2.4, -4.6, -sw], [.6, -4.6, sw]]) vox(sub(b, 0, L, z, a), [[x, -L, -1, 1.8, L + .5, 1.8, c], [x - .02, -L, -1.02, 1.84, 1.2, 1.84, q.d]], l);
    if (q.long) vox(sub(b, 0, L + 3, 5, .5), [[-1.5, 0, -1.5, 3, 8, 3, c]], l); const hh = q.long ? L + 9 : fy - 1 + sit * 2.6, hd = sub(b, 0, hh, q.long ? 8 : 5.4 - sit * 3.6, o.go ? 0 : S(o.t * .5) * .12, hy);
    vox(hd, [[-2.5, 0, -1, 5, 4.6, 4.6, c], [-1.4, 0, 3.6, 2.8, 2.2, 2.4, q.w], [-.6, 1.4, 5.8, 1.2, .9, .5, '1e1a18'], [-1.9, 2.5, 3.45, 1, 1, .3, '1e1a18'], [.9, 2.5, 3.45, 1, 1, .3, '1e1a18']], l);
    vox(hd, q.long ? [[-4, 3.2, .4, 1.6, 1, 1, c], [2.4, 3.2, .4, 1.6, 1, 1, c]] : o.kind == 'dog' ? [[-3.2, 1.8, .4, 1, 3, 1.8, q.d], [2.2, 1.8, .4, 1, 3, 1.8, q.d]] : [[-2.4, 4.6, .4, 1.6, 1.8, 1, q.d], [.8, 4.6, .4, 1.6, 1.8, 1, q.d]], l);
    if (q.long) { const h = q.horn || 'cdb78f', hl = q.horn ? FULL : l; for (const g of [-1, 1]) vox(hd, [[g * 1.6 - .4, 4.6, 0, .8, 5, .8, h], [g * 3 - .9, 7.4, 0, 1.8, .8, .8, h], [g * 3.8 - .4, 7.4, 0, .8, 3, .8, h], [g * 1.6 - .4, 6, .4, .8, .8, 2, h]], hl); if (o.nose) vox(hd, [[-.9, 1.1, 5.6, 1.8, 1.6, 1.2, 'f04a3a']], FULL); }
    if (o.floor != null) Mobs.draw.blob(Mobs.place(KM, o.x, o.floor + .02, o.z, 0, o.ry, 0).scale(v.set(.42 * q.k, 1, .8 * q.k)), l, WHITE, ID.blob);
  }
  const mk = (kind, x, z, y = H) => ({ kind, x, y, z, ry: x < 0 ? PI / 2 : -PI / 2, ph: 0, t: R() * 9, way: [], pose: '', floor: y });
  const trot = (o, dt, sp) => { o.t += dt; if (o.way.length) walk(o, dt, sp); o.go = !!o.way.length; o.floor = o.y; return !o.go; };
  const SLEIGH = [[-8, 4, -12, 16, 3, 22, 'b5342c'], [-8, 7, -12, 2, 8, 22, 'b5342c'], [6, 7, -12, 2, 8, 22, 'b5342c'], [-8, 7, -14, 16, 14, 3, 'a32d26'], [-8.4, 14.4, -12, 2.8, 1.4, 22, 'f2cf5a'], [5.6, 14.4, -12, 2.8, 1.4, 22, 'f2cf5a'], [-8, 7, 9, 16, 4, 2, 'f2cf5a'], [-7, 0, -14, 2, 2, 30, 'd8b84a'], [5, 0, -14, 2, 2, 30, 'd8b84a'], [-7, 2, 14, 2, 4, 2, 'd8b84a'], [5, 2, 14, 2, 4, 2, 'd8b84a'], [-6, 7, -11, 12, 12, 8, '8a5a34'], [-5, 19, -10, 5, 4, 5, '3f6fae'], [1, 19, -9, 4, 5, 4, '4e8a3e'], [-6.4, 2, -8, 1, 3, 1, 'd8b84a'], [5.4, 2, -8, 1, 3, 1, 'd8b84a'], [-6.4, 2, 6, 1, 3, 1, 'd8b84a'], [5.4, 2, 6, 1, 3, 1, 'd8b84a']];
  const doll = (skin, o) => ({ t: R() * 9, k: R(), ph: 0, j: joints(), skin, scale: 1, pose: 'sit', way: [], cool: 0, greet: 0, ry: 0, hurt: 0, ...o });
  const spark = (x, y, z, cols, n = 40, sp = 5) => { for (let i = 0; i < n; i++) { const u = R() * 6.283, w = Math.acos(1 - 2 * R()), k = sp * rr(.8, 1.05); bit({ x, y, z, vx: S(w) * cos(u) * k, vy: cos(w) * k, vz: S(w) * S(u) * k, life: rr(.9, 1.6), c: Mobs.hex(pick(cols)).map(n => n / 255), s: rr(1, 1.7) * (sp > 6 ? 2.7 : 2), g: 1.6, lit: 1, drag: 1.5 }); } };
  const FW = [['ffd34d', 'fff3c4'], ['ff5a4a', 'ffb0a0'], ['5fc3ff', 'd8f2ff'], ['7be08a', 'e0ffd8'], ['d88aff', 'f4dcff']], stand = (k, sec) => men.forEach(m => { if (!m.hid && !m.way.length && !m.busy) m.fid = { k, t: sec, d: sec }; });
  const bit = b => { if (bits.length < 400) bits.push(b); }, see = (x, y, z) => { cam.updateMatrixWorld(); v3.set(x, y, z).project(cam); return Math.abs(v3.x) < 1.06 && Math.abs(v3.y) < 1.1; };
  const near = (x, z, n, skip = 0) => men.filter(m => m.i >= skip && !m.hid && !m.busy).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z)).slice(0, n);
  /* 从看不见的地方进来、走到看不见的地方去：side 是 -1 左、1 右 */
  const off = (side, y, z, gap = 2) => { let x = side * 12; while (Math.abs(x) < 46 && see(x, y, z)) x += side; return x + side * gap; }, cross = (e, y, z, v, tail, gap) => { e.x0 = off(-1, y, z, gap); e.d = (off(1, y, z) + tail - e.x0) / v; e.v = v; };

  /* ---------- 人 ---------- */
  const men = [], free = m => { if (m.sta && m.sta.who == m) m.sta.who = null; m.sta = null; }, LOOKS = [];
  const spawn = i => ({ i, x: 0, y: H, z: 0, ry: 0, t: R() * 9, k: (i * 37 % 100) / 100, ph: R() * 6, j: joints(), skin: LOOKS[i % LOOKS.length], scale: 1, pose: 'stand', job: '', step: 0, way: [], cool: 0, greet: 0, floor: H });
  /* 待的地方：谁占了别人就换一处 */
  /* 这会儿要让出来的地方：一个圈，或者一条路 */ const kept = (x, z) => K.keep && (typeof K.keep == 'function' ? K.keep(x, z) : Math.hypot(x - K.keep[0], z - K.keep[1]) < K.keep[2]);
  function choose(m, only) {
    free(m); const c = w.spots.filter(q => { const p = q.p; return (!only || only(q)) && (!q.who || !men.includes(q.who) || q.who.sta != q) && q != m.last && (!q.when || q.when(m)) && !kept(p[0], p[1]) && !men.some(o => o != m && o.go && Math.hypot(o.go[0] - p[0], o.go[1] - p[1]) < .8); });
    let t = c.reduce((a, q) => a + (q.n || 1), 0) * R(), q = c.find(q => (t -= q.n || 1) <= 0) || c[0]; if (!q) return [m.x, m.z, 0, m.ry, 'stand', 4]; q.who = m; m.sta = m.last = q; return [...q.p.slice(0, 5), q.sec || rr(14, 24), q.p[5] || null, null, q.seat];
  }
  /* 一步活 [x, z, 0, 朝哪, 动作, 几秒, 手里拿什么, 路上抱什么, 坐多高]；'*' 是自己找地方待 */
  function man(m, dt) {
    m.t += dt; m.busy = 0; if (w.own && w.own(m, dt)) { m.busy = 1; return; }
    const job = hap.job(m) ? 'ev' + hap.id : treat > 0 ? 'eat' : s.act + (w.tag ? w.tag(m) : ''); if (m.job != job) { m.job = job; m.step = 0; m.go = null; m.load = null; if (!m.fid || m.fid.d < 6) m.fid = null; }
    if (K.keep && m.go && job.slice(0, 2) != 'ev' && !m.way.length && kept(m.x, m.z)) { m.go = null; m.step++; }
    if (!m.go) { const p = job.slice(0, 2) == 'ev' ? hap.job(m) : w.plan(m, m.i, job == 'eat'); let g = p[m.step % p.length]; if (g != '*' && g[4] != 'gone' && job.slice(0, 2) != 'ev' && (kept(g[0], g[1]) || !SITS[g[4]] && !fits(grid(ING), g[0], g[1]) || men.some(o => o != m && o.go && !o.hid && Math.hypot(o.go[0] - g[0], o.go[1] - g[1]) < .75))) g = '*'; if (g == '*') g = choose(m); else free(m); if (g[4] == 'free') { hap.cur.jobs.delete(m.i); return; } m.go = g; m.wait = g[5]; m.way = path(m.x, m.z, g[0], g[1]); if (m.hid && Math.hypot(m.x - g[0], m.z - g[1]) < .3) m.way = []; if (m.hid && !m.way.length && g[4] != 'gone') m.hid = false; }
    const [, , , face, act, , hold, load, seat] = m.go;
    if (m.way.length) {
      m.hid = false; const blocked = men.some(o => o != m && o.way.length && !o.hid && (o.x - m.x) ** 2 + (o.z - m.z) ** 2 < .75 && (o.x - m.x) * (m.way[0][0] - m.x) + (o.z - m.z) * (m.way[0][1] - m.z) > 0 && o.i < m.i && !o.held); m.held = blocked && (m.hold = (m.hold || 0) + dt) < 1.2; if (!blocked) m.hold = 0;
      m.load = load || null; m.tool = load ? null : hold; if (w.stop && w.stop(m) || m.held) { m.pose = m.load ? 'hold' : 'stand'; if (!m.load) fidget(m, 'stand', dt); } else { m.pose = m.load ? 'carry' : 'walk'; walk(m, dt, (m.load ? 1.5 : 1.85) * (m.pace || 1)); } m.floor = m.y; return;
    }
    if (act == 'gone') { m.hid = true; m.wait -= dt; if (m.wait <= 0) { m.step++; m.go = null; } return; } m.hid = false; m.load = act == 'hold' ? load : null; m.tool = act == 'hold' ? null : hold; turn(m, m.greet > 0 ? Math.atan2(cam.position.x - m.x, cam.position.z - m.z) : face, dt * 7);
    m.pose = act; m.seat = seat == null ? -.02 : seat; fidget(m, act, dt); if (act == 'cheer') m.y = H + Math.abs(S(m.t * 7)) * .28; else m.y = H; if (w.work) w.work(m, act, dt); m.wait -= dt; if (m.wait <= 0) { m.step++; m.go = null; }
  }
  function people(dt) { const n = clamp(Math.floor(s.people), 1, w.max || 8); while (men.length < n) { const i = men.length, m = spawn(i); w.born(m, i); men.push(m); } men.length = n; for (const m of men) man(m, dt); }

  /* ---------- 镜头和天色 ---------- */
  const r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power', preserveDrawingBuffer: !!opt.keep }); r.outputColorSpace = 'srgb-linear'; r.autoClear = false;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(36, 1, 1, 170), view = { yaw: .36, pitch: .56, zoom: 1, at: [-.3, 9.7, 1.6], d: 43.5 }, U = W.uniforms; let dpr = Math.min(window.devicePixelRatio || 1, 2), auto = 0, cw = 0, ch = 0;
  const st = { r, scene, cam, frames: 0, shift: [0, 0], get dpr() { return dpr; }, setDpr(v) { dpr = v; st.size(cw, ch); }, size(w, h) { if (!w || !h) return; cw = w; ch = h; r.setPixelRatio(dpr); r.setSize(w, h, false); cam.aspect = w / h; cam.setViewOffset(w, h, -w * st.shift[0], h * st.shift[1], w, h); aim(0); }, draw() { r.clear(); r.render(scene, cam); st.frames++; } };
  function aim(dt) { auto += dt; const a = cam.aspect, back = clamp((.7 - Math.cos(view.yaw)) / .9, 0, 1), /* 背后是林子：抬高、拉远一点，不贴进树里 */ d = view.d * (a < .82 ? .82 / a * .97 + .03 : a > 1.2 ? .84 : 1) / Math.min(view.zoom, 2.6 - 1.4 * back), y = view.yaw + (still ? 0 : S(auto * .09) * .06), p = Math.max(view.pitch, .32 + .4 * back); const [ox, oy, oz] = view.at; cam.position.set(ox + S(y) * Math.cos(p) * d, oy + S(p) * d, oz + Math.cos(y) * Math.cos(p) * d); cam.lookAt(ox, oy, oz); far = d; cam.far = d + 110; cam.updateProjectionMatrix(); dome.position.copy(cam.position); }
  let far = 43.5; const c3 = h => Mobs.hex(h).map(v => v / 255), LIGHT = { day: [[1, 1, .98], .05, c3('b9d2ea'), c3('78a7ff'), 54, 98], dusk: [[.74, .56, .5], .06, c3('c98a66'), c3('5a5f94'), 50, 94], night: [[.22, .305, .52], .05, c3('0d1424'), c3('070b18'), 52, 98], sleep: [[.17, .24, .43], .05, c3('0b1120'), c3('060a15'), 50, 94], dawn: [[.88, .76, .7], .06, c3('e3b796'), c3('8fb0e0'), 50, 96] }, mood = JSON.parse(JSON.stringify(LIGHT.day)), top = { value: new T.Vector3() };
  const WX = { snow: [.86, 'aebccb', .55, -4], rain: [.7, '8696a4', .7, -6], fog: [.84, 'b4bec4', .8, -15] }; // [天光剩几成, 雾色, 雾色掺几成, 雾近几格]
  const cloudy = to => { const w = WX[s.wx]; if (!w) return to; const k = to[0][0] + .12, g = c3(w[1]).map(v => v * Math.min(1, k)), m = c => c.map((v, i) => v + (g[i] - v) * w[2]), l = (to[0][0] + to[0][1] + to[0][2]) / 3; return [to[0].map(v => (v + (l - v) * .35) * w[0]), to[1], m(to[2]), m(to[3]), to[4] + w[3], to[5] + w[3] * 1.6]; };
  const lerp = k => { const to = cloudy(LIGHT[s.light] || LIGHT.day); to.forEach((v, i) => { if (Array.isArray(v)) v.forEach((q, j) => mood[i][j] += (q - mood[i][j]) * k); else mood[i] += (v - mood[i]) * k; }); U.sky.value.set(...mood[0]); U.amb.value = mood[1]; U.fogC.value.set(...mood[2]); top.value.set(...mood[3]); const e = Math.max(0, far - 43.5); U.fogR.value.set(mood[4] + e, mood[5] + e); }; // 竖长屏退得远，雾跟着退
  const dome = new T.Mesh(new T.SphereGeometry(100, 16, 12), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, depthTest: false, uniforms: { a: U.fogC, b: top }, vertexShader: 'varying float y; void main(){ y=normalize(position).y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float y; uniform vec3 a,b; void main(){ gl_FragColor=vec4(mix(a,b,clamp(y*2.6,0.,1.)),1.); }' })); dome.renderOrder = -1; dome.frustumCulled = false;

  const field = new T.Mesh(new T.BufferGeometry(), null); /* 地图外面接着铺，转到哪边都看不到世界的边 */
  { const g = field.geometry, a = -150, b = 150, y = H - .02; g.setAttribute('position', new T.Float32BufferAttribute([a, y, a, a, y, b, b, y, b, b, y, a], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); field.frustumCulled = false; }
  const fieldMat = () => new T.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec2 p; void main(){ p=position.xz; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: `precision highp float; uniform sampler2D map; uniform vec3 sky,fogC; uniform float amb; uniform vec2 fogR; varying vec2 p; ${W.SNOW} void main(){ if(p.x>${W.X0 + .1}&&p.x<${W.X0 + W.NX - .1}&&p.y>${W.Z0 + .1}&&p.y<${W.Z0 + W.NZ - .1}) discard; ivec2 t=ivec2(floor(mod(p,1.)*16.)); float n=${TEX.id[w.floor || "grassT"]}.; vec3 c=texelFetch(map,ivec2(int(mod(n,${TEX.N}.)),int(floor(n/${TEX.N}.)))*16+t,0).rgb; if(snow>.02) c=snowy(c,floor(p*16.),1.05); float f=clamp((distance(vec3(p.x,${H}.,p.y),cameraPosition)-fogR.x)/(fogR.y-fogR.x),0.,1.); gl_FragColor=vec4(mix(c*(sky+amb),fogC,f),1.); }` });

  /* ---------- 天上下的 ---------- */
  const NF = 560, tops = new Float32Array(NF * 8), pos = [], cs = [], ix = [], drop = []; for (let i = 0; i < NF; i++) { const x = rr(-21, 21), z = rr(-17, 23), q = R(); drop.push([x, z]); for (let j = 0; j < 8; j++) { pos.push(x, 0, z); cs.push(j < 4 ? (j % 4 == 0 || j % 4 == 3 ? -.5 : .5) : 0, j % 4 < 2 ? .5 : -.5, j < 4 ? 0 : (j % 4 == 0 || j % 4 == 3 ? -.5 : .5), q); } for (const o of [0, 4]) ix.push(i * 8 + o, i * 8 + o + 3, i * 8 + o + 2, i * 8 + o, i * 8 + o + 2, i * 8 + o + 1); }
  const fg = new T.BufferGeometry(); fg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); fg.setAttribute('aC', new T.Float32BufferAttribute(cs, 4)); const topA = new T.Float32BufferAttribute(tops, 1); fg.setAttribute('aY', topA); fg.setIndex(ix);
  const fu = { sky: U.sky, amb: U.amb, time: U.time, fogC: U.fogC, fogR: U.fogR, k: { value: 0 }, rain: { value: 0 } };
  const fall = new T.Mesh(fg, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: fu, vertexShader: `attribute vec4 aC; attribute float aY; uniform vec3 sky,fogC; uniform vec2 fogR; uniform float amb,time,k,rain; varying vec3 c;
    void main(){ float q=aC.w,sp=26.-aY,v=mix(1.5+q,15.+q*3.,rain),y=26.-mod(time*v+q*173.,sp); vec3 p=vec3(position.x+(1.-rain)*sin(time*.9+q*40.)*.35,y,position.z+(1.-rain)*cos(time*.7+q*60.)*.35); vec3 s=mix(vec3(.12+.07*fract(q*7.)),vec3(.065,.9,.065),rain); p+=aC.xyz*s; if(fract(q*31.)>k) p.y=-90.;
      vec4 m=viewMatrix*vec4(p,1.); c=mix(mix(vec3(1.),vec3(.62,.72,.86),rain)*(sky*.8+amb+.16),fogC,clamp((length(m.xyz)-fogR.x)/(fogR.y-fogR.x),0.,1.)); gl_Position=projectionMatrix*m; }`, fragmentShader: 'varying vec3 c; void main(){ gl_FragColor=vec4(c,1.); }' })); fall.frustumCulled = false; scene.add(fall);
  const ground = () => { drop.forEach(([x, z], i) => { let y = W.NY - 1; while (y > 0 && !W.solid(x, y, z)) y--; for (let j = 0; j < 8; j++) tops[i * 8 + j] = y + 1; }); topA.array.set(tops); topA.needsUpdate = true; };
  /* 极光：林子后面竖着的几道光，一格一格的 */
  const curtain = new T.Mesh(new T.PlaneGeometry(90, 22), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { time: U.time, k: { value: 0 } }, vertexShader: 'varying vec2 p; void main(){ p=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 p; uniform float time,k; void main(){ float x=floor(p.x*220.)/220.,y=floor(p.y*52.)/52.,b=.5+.5*sin(x*34.+time*.35+sin(x*9.-time*.2)*3.),r=.5+.5*sin(x*150.+time*1.1),h=.12+.1*sin(x*13.+time*.25); float a=smoothstep(h,h+.08,y)*(1.-smoothstep(h+.1,1.,y))*(.25+.75*b)*(.65+.35*r); a=floor(a*7.+.5)/7.; gl_FragColor=vec4(mix(vec3(.3,1.,.6),vec3(.55,.4,1.),clamp(y*1.5-.2,0.,1.)),a*k*.95); }` })); curtain.position.set(0, 17.5, -15.5); curtain.visible = false; scene.add(curtain);
  let wasWx = '', flash = null, glowSky = 0;
  function sky(dt) {
    const x = s.wx || 'clear', on = x == 'snow' || x == 'rain'; if (x != wasWx) { if (on) ground(); wasWx = x; if (on && fu.k.value < .05) fu.rain.value = x == 'rain' ? 1 : 0; } if (on && fu.rain.value != (x == 'rain' ? 1 : 0)) { fu.k.value = Math.max(0, fu.k.value - dt * .6); if (!fu.k.value) fu.rain.value = x == 'rain' ? 1 : 0; } else fu.k.value += clamp((on ? 1 : 0) - fu.k.value, -dt * .3, dt * .3); fall.visible = fu.k.value > .01;
    U.snow.value += clamp((s.snow || 0) - U.snow.value, -dt * .06, dt * .06); glowSky = K.glowSky; curtain.visible = glowSky > .01; curtain.material.uniforms.k.value = glowSky; if (glowSky > .01) { const a = glowSky * (.09 + .03 * S(U.time.value * .7)); U.sky.value.y += a; U.sky.value.z += a * .5; }
    if (K.flash && night()) { const f = K.flash, a = (f.t = Math.max(0, f.t - dt * 1.6)) ** 2 * .34; U.sky.value.x += f.c[0] * a; U.sky.value.y += f.c[1] * a; U.sky.value.z += f.c[2] * a; if (!f.t) K.flash = null; }
  }

  /* ---------- 正在演哪件事：d 几秒；start 开场；step 每格；paint 画；jobs 谁去干什么；after 收场 ---------- */
  const ACT = {
    /* 各世界都有的 */
    fireworks: { d: 11, start(e) { e.q = Array.from({ length: 6 }, (_, i) => ({ at: .3 + i * 1.35, x: rr(-7, 7), z: rr(-4, 4), y: rr(17, 20), c: FW[(i + (e.seed | 0)) % 5] })); }, step(e, dt) { for (const q of e.q) { const u = (e.t - q.at) / 1.1; if (u > 0 && u < 1 && R() < dt * 30) bit({ x: q.x, y: H + 3 + (q.y - H - 3) * (1 - (1 - u) ** 2), z: q.z, vx: 0, vy: -.6, vz: 0, life: .45, c: [1, .85, .5], s: 1.8, g: 0, lit: 1 }); if (u >= 1 && !q.on) { q.on = 1; spark(q.x, q.y, q.z, q.c, 62, 8.5); K.flash = { c: Mobs.hex(q.c[0]).map(n => n / 255), t: 1 }; if (!(e.n = (e.n || 0) + 1) || e.n % 2) stand('cheer', 1.6); } } } },
    toast: { d: 7, start() { stand('toast', 6.5); }, step(e) { if (e.t > 2.4 && !e.on) { e.on = 1; men.forEach(m => m.fid && m.fid.k == 'toast' && puff(m.x + S(m.ry) * .4, m.y + 2.2, m.z + cos(m.ry) * .4, 6, ['ffd873', 'fff3c4'], .25, 2)); } }, loud: 1 },
    dance: { d: 9, start() { stand('dance', 8.5); }, loud: 1 }, cheers: { d: 5, start() { stand('cheer', 4); }, loud: 1 },
    welcome: { d: 5, start() { men.forEach(m => m.greet = rr(3, 4.5)); }, loud: 1 },
    streak: { d: 14, start(e) { ACT.fireworks.start(e); stand('cheer', 4); }, step(e, dt) { ACT.fireworks.step(e, dt); if (e.t > 9.5 && !e.w) { e.w = 1; men.forEach(m => m.greet = 3); } }, loud: 1 },
    birds: { d: 12, quiet: 1, start(e) { cross(e, ...K.birds, 4.9, 7); }, paint(e) { for (let i = 0; i < 9; i++) { const k = (i + 1) >> 1, g = i % 2 ? 1 : -1, x = e.x0 + e.t * 4.9 - k * 1.5, y = K.birds[0] + S(e.t * .8 + i) * .3, z = K.birds[1] + g * k * 1.2, f = S(e.t * 9 + i * 1.7) * .7, b = base(x, y, z, PI / 2, 2), l = [15, 5], c = 'e8eaee'; vox(b, [[-1, -1, -3, 2, 2, 6, c], [-.5, -.2, 3, 1, 1, 1.4, 'd8a040']], l); for (const q of [-1, 1]) vox(sub(b, q, .4, 0, 0, 0, q * f), [[q < 0 ? -5 : 0, -.3, -1.4, 5, .6, 2.8, 'c8cdd6']], l); } }, step(e) { if (e.t * 4.9 + e.x0 > -8 && !e.on) { e.on = 1; near(0, 3, 3).forEach(m => m.fid = { k: 'look', t: 4, d: 4 }); } } },
    aurora: { d: 60, quiet: 1, step(e) { K.glowSky = clamp(Math.min(e.t / 5, (60 - e.t) / 5), 0, 1); if (e.t > 5 && !e.on) { e.on = 1; near(0, 5, 5).forEach(m => m.fid = { k: 'look', t: 7, d: 7 }); } }, after() { K.glowSky = 0; } }
  }; ACT.fireworks.loud = 1;
  const hap = (() => {
    let cur = null, seq = 0; const end = () => { if (!cur) return; const e = cur, a = ACT[e.k]; cur = null; K.keep = null; if (a.after) a.after(e); };
    const start = (k, seed = 0) => { const a = ACT[k]; if (!a) return false; end(); cur = { k, t: 0, d: a.d, jobs: new Map(), id: ++seq, seed }; if (a.start) a.start(cur); return true; };
    const step = dt => { if (!cur) return; const a = ACT[cur.k]; if (s.act == 'sleep' && a.loud) return end(); cur.t += dt; if (a.step) a.step(cur, dt); if (cur && cur.t >= cur.d) end(); };
    return { start, end, step, paint() { if (cur && ACT[cur.k].paint) ACT[cur.k].paint(cur); }, job: m => cur && cur.jobs.get(m.i), get cur() { return cur; }, get id() { return cur ? cur.id : 0; } };
  })();

  /* ---------- 搭起来 ---------- */
  const K = { T, W, TEX, G, H, PI, S, cos, R, rr, pick, clamp, hash, bump, def, set, name, s, men, puff, bit, bits, DUST, SMOKE, CHIP, path, walk, turn, pose, joints, stride, POSE, FID, SITS, base, sub, vox, at, P, v, WHITE, FULL, night, pet, PET, mk, trot, doll, spark, stand, near, off, cross, see, SLEIGH, ACT, hap, LOOKS, scene, U, cam, view, LIGHT, ING, choose, free, keep: null, birds: [17.5, -1], glowSky: 0, flash: null, get time() { return time; }, get placing() { return placing; } };
  w = make(K); Object.assign(PASS, w.pass || {}); if (w.view) Object.assign(view, w.view); Object.assign(ACT, w.events || {}); w.land(); w.sync(true); W.build(); field.material = fieldMat(); U.map.value = TEX.done(); scene.add(dome, field, W.group, Mobs.group);
  const BM = Mobs.M();
  function step(dt) {
    dt = Math.min(dt, .1); time += dt; treat = Math.max(0, treat - dt); men.forEach(m => { m.greet = Math.max(0, m.greet - dt); if (m.fid && (m.fid.t -= dt) <= 0) m.fid = null; });
    const c = w.sync(false); if (c) { W.relight(c > 1); ING.length = 0; } lerp(Math.min(1, dt * .9)); hap.step(dt); sky(dt); if (w.step) w.step(dt); people(dt);
    for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.life -= dt; if (b.life <= 0) { bits.splice(i, 1); continue; } b.vy -= b.g * dt; if (b.drag) { const e = Math.exp(-dt * b.drag); b.vx *= e; b.vy *= e; b.vz *= e; } b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.y < H + .04 && b.vy < 0 && b.g > 0) { b.y = H + .04; b.vy = 0; b.vx *= .8; b.vz *= .8; } }
    men.forEach(m => m.hid || pose(m, dt)); U.time.value = time; U.fireK.value = still ? 1 : .97 + .03 * S(time * 9) * S(time * 5.3); aim(dt); paint(); W.update();
  }
  function paint() {
    Mobs.begin(); const cap = s.hol == 'xmas'; men.forEach(m => { if (!m.hid) Mobs.show({ ...m, cap: cap && m.i % 3 != 1, y: m.y + (m.lift || 0), hold: m.tool, load: m.load }); });
    for (const b of bits) { Mobs.place(BM, b.x, b.y, b.z, 0, 0, 0).scale(v3.set(b.s, b.s, b.s)); Mobs.draw.bit(BM, b.lit ? [15, 15] : W.at(b.x, b.y, b.z).map(v => Math.max(v, 5)), b.lit && b.life < .5 ? b.c.map(v => v * (.35 + b.life * 1.3)) : b.c); }
    if (w.paint) w.paint(); hap.paint(); Mobs.end();
  }
  const api = { state: s, view, men, stage: st, step, K, hapo: () => hap.cur && hap.cur.o, get happening() { return hap.cur && hap.cur.k; }, get busy() { return !!hap.cur || treat > 0; }, get world() { return w; },
    set(o) { Object.assign(s, o); }, event(k, n = 0) { if (k == 'finish') { const f = w.finish || ['fireworks', 'toast', 'dance', 'cheers']; if (w.won) w.won(n); return hap.start(f[n % f.length], n); } return hap.start(k, n); },
    /* 加餐：大家围到火边吃点热的；只是动画，不碰进度 */
    feed() { treat = 18; },
    /* 点画面（0 到 1）：点到人，抬头挥手；点到别的由各世界自己答 */
    tap(x, y) { let best = null, bd = .11; for (const m of men) { if (m.hid) continue; v3.set(m.x, m.y + 1.2, m.z).project(cam); const d = Math.hypot((v3.x + 1) / 2 - x, ((1 - v3.y) / 2 - y) / cam.aspect); if (d < bd) { bd = d; best = m; } } if (best) best.greet = 2.6; else if (!(w.tap && w.tap(x, y))) return false; api.touch(); return true; },
    /* 一步到位：打开时直接是进行中的样子，截图也用它 */
    settle(sec = 14) { placing = true; for (let i = 0; i < sec * 10; i++) step(.1); placing = false; lerp(1); U.snow.value = s.snow || 0; W.update(true); }, resize() { st.size(canvas.clientWidth, canvas.clientHeight); }, draw: () => st.draw() };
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