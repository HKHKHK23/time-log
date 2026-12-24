/* 世界的事件表：什么时候轮到哪件事。各世界共用，只算数，不存东西，也不知道事情怎么演。
   一切由「世界名 + 时刻」推出：同一时刻重开，轮到的是同一件。一天从 05:00 起。
   const ev = WorldEvents('shelter', { rare: [{ k: 'dog', when: c => !c.quiet, n: 1 }], lucky: [...] })
   n 是一轮里出现几次；when 收到 {night, quiet, wx, snow, hol, act}，不给就是随时可以。 */
const WorldEvents = (world, deck) => {
  const M = 6e4, H = 36e5, SLOT = 3 * M; // 3 分钟一格，每格一件；打开首屏一般只看一两分钟，再疏就看不到了
  const hash = str => { let h = 2166136261; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h = Math.imul(h ^ h >>> 15, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const day = t => { const d = new Date(t - 5 * H); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); }, date = n => new Date(n * 864e5).toISOString().slice(0, 10);
  /* ---------- 节日 ---------- */
  const LUNAR = { '2027-02-05': 'spring', '2027-02-06': 'spring', '2027-02-07': 'spring', '2027-02-08': 'spring', '2027-02-20': 'spring', '2027-09-15': 'moon', '2028-01-25': 'spring', '2028-01-26': 'spring', '2028-01-27': 'spring', '2028-01-28': 'spring', '2028-02-09': 'spring', '2028-10-03': 'moon' };
  const holiday = t => { const q = date(day(t)), m = q.slice(5); return LUNAR[q] || (m >= '12-24' && m <= '12-26' ? 'xmas' : m == '12-31' || m == '01-01' ? 'newyear' : ''); };
  /* ---------- 天气：晴、雪、雨、雾，一天最多变一次 ---------- */
  const draw = (n, k) => { const m = +date(n).slice(5, 7), w = m == 12 || m < 3 ? [['clear', 48], ['snow', 24], ['rain', 16], ['fog', 12]] : [['clear', 62], ['rain', 26], ['fog', 12]]; let r = hash(world + n + k) * 100; for (const [a, b] of w) if ((r -= b) < 0) return a; return 'clear'; };
  const weather = t => { if (holiday(t) == 'xmas') return 'snow'; const n = day(t), h = (t - 5 * H - new Date(t - 5 * H).setHours(0, 0, 0, 0)) / H, turn = 4 + hash(world + n + 'turn') * 14; return draw(n, h > turn && hash(world + n + 'two') < .45 ? 'b' : 'a'); };
  /* 地上积了多少雪：下雪一个多小时盖满，停了一天半化完，下雨化得快 */
  const snow = t => { let c = 0; for (let i = 150; i >= 0; i--) { const w = weather(t - i * 15 * M); c = w == 'snow' ? Math.min(1, c + .2) : Math.max(0, c - (w == 'rain' ? .12 : .008)); } return c; };
  /* ---------- 稀有事：像洗牌，一轮里每件都轮到，连着两件不重样 ---------- */
  const cards = deck.rare.flatMap(e => Array(e.n || 1).fill(e)), N = cards.length, ok = (e, c) => !e.when || e.when(c);
  const order = p => cards.map((e, i) => [hash(world + p + ':' + i), e]).sort((a, b) => a[0] - b[0]).map(q => q[1]);
  function pickAt(slot, c) {
    const wk = Math.floor((day(slot * SLOT) + 3) / 7), L = deck.lucky || []; // 每周有一天，会碰上很少见的
    if (L.length && (day(slot * SLOT) + 3) % 7 == Math.floor(hash(world + 'lucky' + wk) * 7) && hash(world + 'l' + slot) < 1 / 6) for (let i = 0; i < L.length; i++) { const e = L[(wk + i) % L.length]; if (ok(e, c)) return e.k; }
    const p = Math.floor(slot / N); let last = null, got = null; const used = {}, since = e => used[e.k] == null ? -1e9 : used[e.k];
    for (const q of [p - 1, p]) { const left = order(q), all = left.slice(); for (let i = 0; i <= (q == p ? slot % N : N - 1); i++) { let j = left.findIndex(e => ok(e, c) && e.k != last); got = j >= 0 ? left.splice(j, 1)[0] : all.filter(e => ok(e, c) && e.k != last).sort((a, b) => since(a) - since(b))[0] || null; if (got) { last = got.k; used[last] = q * N + i; } } } // 合适的都轮过了，就挑最久没来的
    return got && got.k;
  }
  /* 每秒问一次：该演了就给名字。刚打开的那一格，几秒后就演；busy 时等一等，等不到就算了 */
  let from = 0, done = -1;
  function tick(now, c, busy) {
    const slot = Math.floor(now / SLOT), start = slot * SLOT; if (!from) from = now; if (slot == done) return null;
    if (done < 0) { if (now - from < 2500 || busy) return null; done = slot; return pickAt(slot, c); }
    if (now < start + 4e3 + hash(world + 'at' + slot) * 5e4) return null; if (start + SLOT - now < 35e3) { done = slot; return null; }
    if (busy) return null; done = slot; return pickAt(slot, c);
  }
  return { SLOT, day, holiday, weather, snow, pickAt, tick, hash };
};
