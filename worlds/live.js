/* 从时间记录（localStorage 的 tt.v1）推算每个世界现在的样子。不另存进度，每次都重算；只读 tt.v1。
   和避难所同一套算法（shelter/src/live.js 的 derive），这里不分围墙、箱子，只数做完几件。 */
const WorldLive = (key, deck) => {
  const M = 6e4, H = 36e5, GRACE = 20, FADE = 90, WARM = 12, NIGHT = 180, DAWN = 25;
  const GROUP = { course: '学习', theory: '学习', side: '学习', gym: '运动', life: '做饭吃饭', fun: '娱乐' }, pad = n => String(n).padStart(2, '0'), dkey = t => { const d = new Date(t - 5 * H); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  const jobOf = (k, items) => { const it = items.find(x => x.id == k) || { name: '', group: GROUP[k] || '' }; if (k == 'sleep' || it.group == '睡觉' || /睡/.test(it.name)) return 'sleep'; if (it.group == '做饭吃饭' || it.group == '娱乐') return 'rest'; if (it.group == '运动') return 'scavenge'; if (k == 'kif' || /实验|项目|GBA/i.test(it.name)) return 'power'; return it.group == '学习' ? 'wall' : 'house'; };
  function derive(raw, since, now) {
    let o = {}; try { o = JSON.parse(raw) || {}; } catch (e) {} const items = Array.isArray(o.items) ? o.items : [], seen = new Set(), list = [], kept = new Set(), days = new Set(), tk = dkey(now);
    Object.values(o.days || {}).forEach(d => (d && Array.isArray(d.e) ? d.e : []).forEach(e => { if (!e || typeof e.s != 'number' || seen.has(e.id)) return; seen.add(e.id); if ((e.e == null ? now : e.e) > since && e.s <= now) list.push(e); })); list.sort((a, b) => a.s - b.s);
    const s = { power: 1, done: 0, today: 0, day: 1, best: 0, run: null, idle: 0, dawn: 0, away: 0 }; let at = since; const fade = m => { s.power = Math.max(0, s.power - Math.max(0, m - GRACE) / FADE); };
    for (const e of list) { const job = jobOf(e.k, items), a = Math.max(e.s, since), live = e.e == null, z = live ? now : Math.min(e.e, now), min = Math.max(0, (z - a) / M); fade((a - at) / M); at = Math.max(at, z);
      if (job == 'sleep') { if (live) s.run = { job, min }; else { s.power = Math.max(s.power, .9); if (min >= NIGHT) s.dawn = Math.max(0, DAWN - (now - z) / M); } continue; }
      if (job != 'rest') s.power = Math.min(1, s.power + min / WARM); if (live) { s.run = { job, min }; continue; } if (min < 1) continue; days.add(dkey(e.s)); if (job == 'rest') continue; s.done++; if (dkey(e.s) == tk) s.today++; else kept.add(dkey(e.s)); }
    if (!s.run) { s.idle = Math.max(0, (now - at) / M); fade(s.idle); if (list.length) s.away = s.idle; } s.day = 1 + kept.size;
    let run = 0, prev = 0; [...days].sort().forEach(d => { const t = Date.parse(d) / 864e5; run = t == prev + 1 ? run + 1 : 1; prev = t; s.best = Math.max(s.best, run); }); return s;
  }
  const EV = WorldEvents(key, deck);
  function look(s, now) { const d = new Date(now), h = d.getHours() * 60 + d.getMinutes(), act = s.run ? s.run.job : s.dawn > 0 ? 'dawn' : 'idle'; return { power: s.power, done: s.done, people: Math.min(9, 6 + Math.floor(s.done / 6)), day: s.day, best: s.best, wx: EV.weather(now), snow: EV.snow(now), hol: EV.holiday(now), act, light: act == 'sleep' ? 'sleep' : act == 'dawn' ? 'dawn' : h >= 480 && h < 930 ? 'day' : h >= 930 && h < 1020 || h >= 420 && h < 480 ? 'dusk' : 'night' }; }
  return { EV, derive, look };
};
