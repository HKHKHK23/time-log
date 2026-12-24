/* 真实数据版：避难所不另存进度，每次都从时间记录（localStorage 的 tt.v1）重新推算，
   所以撤销、改时间、删记录、换手机同步都自动对得上。只读 tt.v1，自己只写 tt.shelter.*。 */
const ShelterLive = (() => {
  const M = 6e4, H = 36e5, DAY_HOUR = 5;
  const GRACE = 20, FADE = 90, WARM = 12, NIGHT = 180, DAWN = 25, FRESH = 3; // 分钟；FRESH：刚做完的收获说 3 分钟
  const WALL = .024, CRATE = 20, POST = 2, BED = 3, JOIN = 6; // 每分钟修几段墙；几分钟一箱；几件一盏灯、一畦菜、来一个人
  const MAX = { wall: 81, posts: 8, beds: 8, people: 8 }, START = { wall: 6, crates: 3, beds: 1, posts: 0, people: 3 };
  const LAMP_AT = [.3, .44, .56, .72, .86], lampsOut = s => LAMP_AT.filter(v => s.power <= v).length;
  const pad = n => String(n).padStart(2, '0');
  const dkey = t => { const d = new Date(t - DAY_HOUR * H); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  const BUILT_IN = { course: '学习', theory: '学习', side: '学习', gym: '运动', life: '做饭吃饭', fun: '娱乐' }; // 项目表读不到时按内置项目认
  function jobOf(k, items) {
    const it = items.find(x => x.id == k) || { name: '', group: BUILT_IN[k] || '' };
    if (k == 'sleep' || it.group == '睡觉' || /睡/.test(it.name)) return 'sleep';
    if (it.group == '做饭吃饭' || it.group == '娱乐') return 'rest';
    if (it.group == '运动') return 'scavenge';
    if (k == 'kif' || /实验|项目|GBA/i.test(it.name)) return 'power';
    return it.group == '学习' ? 'wall' : 'house';
  }
  /* raw：tt.v1 的原文；since：第一次选避难所的时刻；now：现在 */
  function derive(raw, since, now) {
    let o = {}; try { o = JSON.parse(raw) || {}; } catch (e) {}
    const items = Array.isArray(o.items) ? o.items : [], seen = new Set(), list = [];
    Object.values(o.days || {}).forEach(d => (d && Array.isArray(d.e) ? d.e : []).forEach(e => { if (!e || typeof e.s != 'number' || seen.has(e.id)) return; seen.add(e.id); if ((e.e == null ? now : e.e) > since && e.s <= now) list.push(e); }));
    list.sort((a, b) => a.s - b.s);
    const s = { ...START, wall: START.wall, power: 1, done: 0, day: 1, today: { wall: 0, crates: 0, posts: 0, beds: 0, people: 0, n: 0 }, last: null, run: null, idle: 0, slept: 0, dawn: 0 }, tk = dkey(now), kept = new Set(), days = new Set();
    let at = since; // 上一段结束的时刻
    const fade = m => { s.power = Math.max(0, s.power - Math.max(0, m - GRACE) / FADE); };
    list.forEach(e => {
      const job = jobOf(e.k, items), a = Math.max(e.s, since), live = e.e == null, z = live ? now : Math.min(e.e, now), min = Math.max(0, (z - a) / M);
      fade((a - at) / M); at = Math.max(at, z);
      if (job == 'sleep') { if (live) { s.run = { job, min }; s.slept = min; } else { s.power = Math.max(s.power, .9); if (min >= NIGHT) s.dawn = Math.max(0, DAWN - (now - z) / M); s.last = { job, t: z, text: min >= NIGHT ? 'night' : '小睡醒了，外面没动静。' }; } return; }
      if (job != 'rest') s.power = Math.min(1, s.power + min / WARM);
      if (live) { s.run = { job, min }; if (job == 'wall') s.wall = Math.min(MAX.wall, s.wall + min * WALL); return; }
      if (min < 1) return; // 误触不算
      days.add(dkey(e.s));
      if (job == 'rest') { s.last = { job, t: z, text: '歇好了，外面没动静。' }; return; }
      const b = { wall: s.wall, crates: s.crates, posts: s.posts, beds: s.beds, people: s.people }, day = dkey(e.s); let t;
      s.done++; if (day < tk) kept.add(day);
      if (job == 'wall') { s.wall = Math.min(MAX.wall, s.wall + Math.max(1, Math.round(min * WALL))); t = s.wall > b.wall ? `围墙多加固了 ${s.wall - b.wall} 段。` : '围墙已经全部加固好了。'; }
      if (job == 'scavenge') { s.crates += Math.max(1, Math.round(min / CRATE)); t = `带回 ${s.crates - b.crates} 箱物资。`; }
      if (job == 'power') { s.nPower = (s.nPower || 0) + 1; if (s.nPower % POST == 0) s.posts = Math.min(MAX.posts, s.posts + 1); t = s.posts > b.posts ? '墙头多亮了一盏灯。' : '发电机修好了一截。'; }
      if (job == 'house') { s.nHouse = (s.nHouse || 0) + 1; if (s.nHouse % BED == 0) s.beds = Math.min(MAX.beds, s.beds + 1); t = s.beds > b.beds ? '菜地多了一畦。' : '里里外外收拾干净了。'; }
      if (s.done % JOIN == 0 && s.people < MAX.people) { s.people++; t += '有个人看见灯光，找过来了。'; }
      if (day == tk) { s.today.n++; for (const k in b) s.today[k] += s[k] - b[k]; }
      s.last = { job, t: z, text: t };
    });
    if (!s.run) { s.idle = Math.max(0, (now - at) / M); fade(s.idle); }
    s.day = 1 + kept.size;
    let run = 0, prev = 0; s.best = 0; [...days].sort().forEach(d => { const t = Date.parse(d) / 864e5; run = t == prev + 1 ? run + 1 : 1; prev = t; s.best = Math.max(s.best, run); }); // 最长连着几天有记录，断了也不往回退
    s.away = list.length && !s.run ? (now - at) / M : 0; return s;
  }
  function line(s, now) {
    const out = lampsOut(s), r = s.run;
    if (r && r.job == 'sleep') return s.slept < NIGHT ? '门关好了，塔上有人守夜。' : '一夜平安。';
    if (r) return { wall: '他们在加固围墙', power: '他们在修发电机', scavenge: '他们出门找物资', house: '他们在收拾菜地', rest: '大家围着火歇会儿' }[r.job] + (r.job == 'rest' ? (out ? '，外面有人盯着。' : '，灯不会灭。') : out ? '，灯在一盏盏接回来。' : '。');
    if (s.dawn > 0) return `天亮了，丧尸退了。守到第 ${s.day} 天。`;
    if (s.last && s.last.text != 'night' && now - s.last.t < FRESH * M) return s.last.text;
    if (s.idle > 1440) return '避难所还在，墙和物资一样没少。开始一件事，灯就能接回来。';
    return out == 0 ? '灯都亮着，墙守得住。' : out < 5 ? `灭了 ${out} 盏灯，来的丧尸多了。` : '只剩火堆还亮着，墙还守着。开始一件事，灯就能接回来。';
  }
  /* 今天的收获，一行 */
  function today(s) {
    const t = s.today; if (!t.n) return '';
    const a = [t.wall && `围墙 ${t.wall} 段`, t.crates && `物资 ${t.crates} 箱`, t.posts && `墙头灯 ${t.posts} 盏`, t.beds && `菜地 ${t.beds} 畦`, t.people && `来了 ${t.people} 个人`].filter(Boolean);
    return `今天做完 ${t.n} 件` + (a.length ? '：' + a.join('，') : '');
  }
  /* 首屏点一下画面时说的一句，20 个字以内 */
  function brief(s) {
    const t = s.today, out = lampsOut(s), a = t.wall ? `今天围墙修了 ${t.wall} 段` : t.crates ? `今天带回 ${t.crates} 箱` : t.people ? `今天来了 ${t.people} 个人` : t.posts ? '今天多了盏灯' : t.beds ? '今天多了畦菜' : t.n ? `今天做完 ${t.n} 件` : s.run ? '' : out ? `灭了 ${out} 盏灯` : '';
    const q = `守到第 ${s.day} 天` + (a && '，' + a); return q.length > 20 ? q.replace(/ /g, '') : q;
  }
  /* 天气、节日、稀有事的日程（events.js）。n 是一轮里轮到几次 */
  const dark = c => c.night && !c.quiet, day = c => !c.night && !c.quiet, calm = c => !c.quiet, snowy = c => c.snow > .5 && !c.quiet, xmas = c => c.hol == 'xmas';
  const EV = WorldEvents('shelter', {
    rare: [{ k: 'dog', when: calm }, { k: 'fox' }, { k: 'cat', when: c => c.wx != 'rain' }, { k: 'birds', when: c => !c.night }, { k: 'drop', when: c => !c.quiet && c.act != 'rest' }, { k: 'trade', when: calm }, { k: 'flare', when: dark }, { k: 'snowball', when: snowy }, { k: 'patrol', when: dark }, { k: 'skylamp', when: c => dark(c) && c.wx != 'rain' }, { k: 'guitar', when: c => !c.quiet && c.wx != 'rain' }, { k: 'balloon', when: c => day(c) && c.wx != 'rain' }, { k: 'sleigh', when: c => xmas(c) && !c.quiet, n: 5 }, { k: 'carol', when: c => xmas(c) && !c.quiet, n: 2 }, { k: 'fireworks', when: c => (c.hol == 'newyear' || c.hol == 'spring') && dark(c), n: 4 }, { k: 'crackers', when: c => c.hol == 'spring' && !c.quiet, n: 2 }],
    lucky: [{ k: 'aurora', when: c => c.night }, { k: 'conga', when: calm }, { k: 'stag' }] });
  function look(s, now) {
    const d = new Date(now), h = d.getHours() * 60 + d.getMinutes(), act = s.run ? s.run.job : s.dawn > 0 ? 'dawn' : 'idle';
    return { power: s.power, wall: s.wall, crates: s.crates, beds: s.beds, posts: s.posts, people: s.people, day: s.day, best: s.best, wx: EV.weather(now), snow: EV.snow(now), hol: EV.holiday(now), act, light: act == 'sleep' ? 'sleep' : act == 'dawn' ? 'dawn' : h >= 480 && h < 930 ? 'day' : h >= 930 && h < 1020 || h >= 420 && h < 480 ? 'dusk' : 'night' };
  }
  return { EV, derive, line, brief, today, look, jobOf, dkey, START };
})();
