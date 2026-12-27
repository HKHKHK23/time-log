/* 从时间记录推出「现在该演什么」。只读 tt.v1、tt.didname 和 tt.doing（首屏上这件事写的名字），什么都不存；一天从 05:00 起算，和 App 一样。 */
const DeskLive = (() => {
  const M = 6e4, H = 36e5, DAY_HOUR = 5;
  /* 每件事在哪做、做什么。先看这一段自己的名字，名字没说清再看它属于哪一类 */
  const NAMED = [
    ['sleep', /睡(?!前)|午休/],
    ['wash', /洗澡|洗漱|冲凉|冲澡|淋浴|泡澡|刷牙|洗脸|洗头|护肤|刮胡|剃须/],
    ['out', /出门|出去|外出|回程|路上|通勤|散步|走走|户外|骑车|游泳|打球|实验室(?!项目)|去图书馆|去学校|上课|讲座|组会|开会|医院|诊所|看病|门诊|体检|剪头发|理发|聚餐|桌游|电影院|逛|超市|采购|买菜|买东西|购物|取件|快递|包裹|垃圾|旅游|旅行/],
    ['out', /饭|餐|做菜|备菜|厨/],                    /* 做饭吃饭在厨房，厨房不在这几间屋里，所以人走出房门 */
    ['play', /视频|抖音|看剧/],                      /* 「看健身视频」是坐着看，不是去练 */
    ['run', /跑步|[慢晨夜长]跑|间歇跑|跑了?\d/], ['gym', /健身|撸铁|力量|卧推|深蹲|硬拉|哑铃|拉伸|瑜伽|俯卧撑|练腿|练背|练胸/],
    ['chore', /家务|打扫|扫地|拖地|吸尘|卫生|收拾|整理(房间|屋|床|桌|衣|柜)|洗衣|晾衣|叠衣|洗碗/],
    ['play', /游戏|视频|抖音|看剧|动漫|小说|音乐/],
    ['study', /专业课|复习|学习|驾照|理论|求职|网申|简历|邮件|证件|账单/]
  ];
  const BY_ITEM = { sleep: 'sleep', wash: 'wash', gym: 'gym', life: 'out', chore: 'chore', misc: 'misc', course: 'study', theory: 'study', side: 'study', kif: 'study', fun: 'play' };
  const BY_GROUP = { '睡觉': 'sleep', '运动': 'gym', '做饭吃饭': 'out', '学习': 'study', '娱乐': 'play', '杂事': 'misc' };
  /* 学习类的一段，名字里明说人出去了才算出门，不然都在桌前（整理笔记不是收拾屋子） */
  const AWAY = /实验室(?!项目)|去学校|去图书馆|上课|讲座|组会|开会/;
  const named = n => { const r = n && NAMED.find(q => q[1].test(n)); return r ? r[0] : ''; };
  const dayNo = t => { const d = new Date(t - DAY_HOUR * H); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
  function jobOf(e, items, did) { // e 一段记录；did 时间记录另存的「这一段具体做了什么」
    const it = items.find(x => x && x.id == e.k) || {}, own = String(did && did[e.id] && did[e.id].n || e.n || '');
    if (BY_ITEM[e.k] == 'study') return AWAY.test(own) ? 'out' : 'study';
    return own != it.name && named(own) || BY_ITEM[e.k] || named(String(it.name || '')) || BY_GROUP[it.group] || 'misc';
  }
  function derive(raw, now, didRaw, doingRaw) {
    const read = v => { try { return JSON.parse(v) || {}; } catch (e) { return {}; } }, o = read(raw), did = read(didRaw), doing = read(doingRaw);
    const items = Array.isArray(o.items) ? o.items : [], seen = new Set(), today = dayNo(now), s = { act: 'wait', id: '', min: 0, study: 0, done: null };
    let run = null, last = null;
    Object.values(o.days || {}).forEach(d => (d && Array.isArray(d.e) ? d.e : []).forEach(e => {
      if (!e || typeof e.s != 'number' || seen.has(e.id) || e.s > now) return; seen.add(e.id); const z = e.e == null ? now : Math.min(e.e, now), job = jobOf(e, items, did);
      if (e.e == null) { if (!run || e.s > run.s) run = e; } else if (!last || e.e > last.e) last = e;
      if (job == 'study' && dayNo(e.s) == today) s.study += Math.max(0, z - e.s) / M;
    }));
    if (run) { s.act = jobOf(run, items, doing.id == run.id && doing.n ? { [run.id]: doing } : did); s.id = String(run.id); s.min = (now - run.s) / M; }
    else if (last) s.done = { id: String(last.id), ago: (now - last.e) / M };
    return s;
  }
  /* 出门又天黑：屋里灯关着，和睡觉一样暗 */
  const lightAt = (t, act) => { if (act == 'sleep') return 'sleep'; const d = new Date(t), h = d.getHours() * 60 + d.getMinutes(), k = h >= 480 && h < 930 ? 'day' : h >= 930 && h < 1020 || h >= 420 && h < 480 ? 'dusk' : 'night'; return act == 'out' && k == 'night' ? 'sleep' : k; };
  const SAY = { study: '在学习', misc: '在忙杂事', chore: '在收拾屋子', wash: '在洗漱', gym: '在健身', run: '在跑步', eat: '在吃饭', play: '在休息', sleep: '睡着了', out: '出门了', wait: '没在记事' };
  return { derive, lightAt, SAY, jobOf, dayNo };
})();
