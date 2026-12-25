/* 大海：轮到哪件事、说什么话 */
const LIVE = (() => {
  const calm = c => !c.quiet, clear = c => c.wx == 'clear', xmas = c => c.hol == 'xmas' && !c.quiet;
  const L = WorldLive('harbor', { rare: [{ k: 'whale', n: 2 }, { k: 'pod', n: 2 }, { k: 'flyfish' }, { k: 'shark', when: c => c.act != 'scavenge' }, { k: 'turtle' }, { k: 'ship' }, { k: 'storm', when: calm }, { k: 'birds', when: c => !c.night }, { k: 'rainbow', when: c => c.light == 'day' && c.wx != 'fog' && c.wx != 'snow' }, { k: 'glow', when: c => c.night, n: 2 }, { k: 'aurora', when: c => c.night && clear(c) }, { k: 'sleigh', when: xmas, n: 4 }, { k: 'fireworks', when: c => (c.hol == 'newyear' || c.hol == 'spring') && c.night && !c.quiet, n: 4 }], lucky: [{ k: 'kraken' }] });
  const line = s => s.run ? { wall: '他们在收网。', power: '他们在修船。', scavenge: '有人在冲浪。', house: '他们在刷甲板。', rest: '停下来钓钓鱼。', sleep: '海静下来了，月亮照着船。' }[s.run.job] : s.dawn > 0 ? '天亮了，太阳从海上出来。' : s.power < .45 ? '海面很静。开始一件事，浪就回来。' : '小船又出海了。';
  return { ...L, day: s => `大海第 ${s.day} 天`, line, today: s => s.today ? `今天做完 ${s.today} 件` : '', brief: s => `大海第 ${s.day} 天` + (s.today ? `，今天做完 ${s.today} 件` : ''), feed: '小鱼' };
})();
