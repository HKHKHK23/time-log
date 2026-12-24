/* 雪山小镇：轮到哪件事、说什么话 */
const LIVE = (() => {
  const calm = c => !c.quiet, day = c => !c.night && !c.quiet, xmas = c => c.hol == 'xmas' && !c.quiet;
  const L = WorldLive('town', { rare: [{ k: 'dogsled', when: calm }, { k: 'snowman', when: calm }, { k: 'mail', when: calm }, { k: 'fox' }, { k: 'cat' }, { k: 'deer' }, { k: 'fight', when: calm }, { k: 'guitar', when: calm }, { k: 'plow', when: calm }, { k: 'birds', when: c => !c.night }, { k: 'balloon', when: c => day(c) && c.wx != 'snow' }, { k: 'sleigh', when: xmas, n: 4 }, { k: 'carol', when: xmas, n: 2 }, { k: 'fireworks', when: c => (c.hol == 'newyear' || c.hol == 'spring') && c.night && !c.quiet, n: 4 }], lucky: [{ k: 'candle', when: c => c.night && !c.quiet }, { k: 'stag' }] });
  /* 这里一年到头积着雪，不下雨；停下来超过一小时起雾 */
  const look = (s, now) => { const o = L.look(s, now); o.wx = s.idle > 60 && !s.run ? 'fog' : o.wx == 'rain' ? 'snow' : o.wx; o.snow = 1; return o; };
  const line = s => s.run ? { wall: '他们在盖新屋。', power: '他们在修铁轨。', scavenge: '大家在冰上滑冰。', house: '他们在扫雪、搬东西。', rest: '围着火喝点热的。', sleep: '末班车开走了，镇上睡了。' }[s.run.job] : s.dawn > 0 ? '天亮了，头班车快到了。' : s.idle > 60 ? '起雾了。开始一件事，雾就散。' : '小火车准点来。';
  return { ...L, look, day: s => `小镇第 ${s.day} 天`, line, today: s => s.today ? `今天做完 ${s.today} 件` : '', brief: s => `小镇第 ${s.day} 天` + (s.today ? `，今天做完 ${s.today} 件` : ''), feed: '热饮' };
})();
