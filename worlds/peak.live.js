/* 雪山：轮到哪件事、说什么话 */
const LIVE = (() => {
  const calm = c => !c.quiet, day = c => c.light != 'night' && !c.night && !c.quiet, xmas = c => c.hol == 'xmas' && !c.quiet;
  const L = WorldLive('town', { rare: [{ k: 'avalanche' }, { k: 'crash', when: calm }, { k: 'fight', when: calm }, { k: 'snowman', when: calm }, { k: 'deer' }, { k: 'fox' }, { k: 'birds', when: c => !c.night }, { k: 'glide', when: c => day(c) && c.wx == 'clear' }, { k: 'balloon', when: c => day(c) && c.wx == 'clear' }, { k: 'blizzard', when: calm }, { k: 'torches', when: c => c.night && !c.quiet, n: 2 }, { k: 'aurora', when: c => c.night && c.wx == 'clear' }, { k: 'sleigh', when: xmas, n: 4 }, { k: 'fireworks', when: c => (c.hol == 'newyear' || c.hol == 'spring') && c.night && !c.quiet, n: 4 }], lucky: [{ k: 'yeti' }] });
  /* 山上一年到头积着雪，不下雨；停下来超过一小时起雾 */
  const look = (s, now) => { const o = L.look(s, now); o.wx = s.idle > 60 && !s.run ? 'fog' : o.wx == 'rain' ? 'snow' : o.wx; o.snow = 1; o.people = Math.min(5, 3 + Math.floor(s.done / 6)); return o; };
  const line = s => s.run ? { wall: '登山队在往山顶插旗。', power: '压雪车在修滑道。', scavenge: '五个人一起往下滑。', house: '他们在铲雪。', rest: '围着火喝点热的。', sleep: '缆车停了，山上睡了。' }[s.run.job] : s.dawn > 0 ? '天亮了，太阳先照到山尖。' : s.idle > 60 ? '起雾了。开始一件事，雾就散。' : '今天的雪很好滑。';
  return { ...L, look, day: s => `雪山第 ${s.day} 天`, line, today: s => s.today ? `今天做完 ${s.today} 件` : '', brief: s => `雪山第 ${s.day} 天` + (s.today ? `，今天做完 ${s.today} 件` : ''), feed: '热饮' };
})();
