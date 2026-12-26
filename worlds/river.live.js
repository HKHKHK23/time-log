/* 逆流：轮到哪件事、说什么话 */
const LIVE = (() => {
  const calm = c => !c.quiet, clear = c => c.wx == 'clear', xmas = c => c.hol == 'xmas' && !c.quiet, up = c => !c.quiet && c.act != 'rest';
  const L = WorldLive('river', { rare: [{ k: 'surge', when: up, n: 2 }, { k: 'swept', when: up, n: 2 }, { k: 'logs', when: calm }, { k: 'leapers', n: 2 }, { k: 'cranes', when: c => !c.night }, { k: 'raft', when: calm }, { k: 'rockfall', when: calm }, { k: 'turtle' }, { k: 'leaves', when: c => c.wx != 'snow' }, { k: 'lamps', when: c => c.night, n: 2 }, { k: 'floes', when: c => c.wx == 'snow' || c.snow > .4, n: 2 }, { k: 'storm', when: up }, { k: 'rainbow', when: c => c.light == 'day' && c.wx != 'fog' && c.wx != 'snow' }, { k: 'aurora', when: c => c.night && clear(c) }, { k: 'sleigh', when: xmas, n: 4 }, { k: 'fireworks', when: c => (c.hol == 'newyear' || c.hol == 'spring') && c.night && !c.quiet, n: 4 }], lucky: [{ k: 'golden' }] });
  const line = s => s.run ? { wall: '他顶着水，一步一步往上走。', power: '他顶着水，一步一步往上走。', scavenge: '他在水里跑起来了。', house: '他还在往上走。', rest: '他坐在石头上歇一会儿。', sleep: '水慢了下来，他在月亮底下打坐。' }[s.run.job] : s.dawn > 0 ? '天亮了，河口有光。' : s.power < .45 ? '他站在水里等你。开始一件事，他就往前走。' : '他站住了，没有退。';
  return { ...L, day: s => `逆流第 ${s.day} 天`, line, today: s => s.today ? `今天做完 ${s.today} 件` : '', brief: s => `逆流第 ${s.day} 天` + (s.today ? `，今天做完 ${s.today} 件` : ''), feed: '一口水' };
})();
