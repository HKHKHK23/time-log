/*
 * 时间记录 → Notion 的转发（Google Apps Script）
 *
 * 网页不能直接写 Notion，所以由这段脚本在中间转一下：时间记录把有改动的那几天整天发过来，
 * 脚本把每一段写成 Notion 数据库里的一行（按「记录ID」更新，不会重复），并把那天已经删掉的段移进废纸篓。
 *
 * 怎么装（一次）：
 * 1. 在 Notion 建一个数据库，列见 sync/README.md；在 https://www.notion.so/profile/integrations
 *    建一个内部集成，给它这个数据库的访问权限。
 * 2. 在 https://script.google.com 新建项目，把本文件全部内容粘贴进 Code.gs，填好下面的
 *    DATA_SOURCE_ID 和 KEY（KEY 随便写一串长的字母数字，当密码用）。
 * 3. 部署 → 新建部署 → 网页应用；执行身份选「我」，有权访问的用户选「任何人」。按提示授权。
 * 4. 打开 部署地址?k=你的KEY ，在页面里粘贴集成的密钥，点保存，看到「连上了」。
 * 5. 在时间记录的「设置 → 同步到 Notion」里填 部署地址?k=你的KEY 。
 *
 * 免费：Apps Script 普通 Google 账号每天可以调 20,000 次外部请求；Notion API 本身不收费，
 * 平均每秒 3 次，脚本在每次请求之间会等一下。
 */

var DATA_SOURCE_ID = 'PUT-YOUR-DATA-SOURCE-ID-HERE';
var KEY = 'PUT-A-LONG-RANDOM-KEY-HERE';
/* 可选：「今天的安排」那张表的数据源 ID，列见 sync/README.md。空着就没有安排，同步照旧 */
var PLAN_SOURCE_ID = '';

var NOTION = 'https://api.notion.com/v1';
var VERSION = '2026-03-11';

function doPost(e) {
  var out;
  try {
    if (!e || !e.parameter || e.parameter.k !== KEY) return json_({ok: false, error: 'key'});
    var token = PropertiesService.getScriptProperties().getProperty('NOTION_TOKEN');
    if (!token) return json_({ok: false, error: 'no notion token'});
    var body = JSON.parse(e.postData && e.postData.contents || '{}');
    if (body.plan) return json_(plan_(token, body.plan));
    var days = body.days || {};
    var lock = LockService.getScriptLock();
    lock.waitLock(60000);
    try {
      var done = [];
      Object.keys(days).forEach(function (day) {
        if (!/^\d{4}-\d\d-\d\d$/.test(day) || !Array.isArray(days[day])) return;
        syncDay_(token, day, days[day]);
        done.push(day);
      });
      out = {ok: true, days: done};
    } finally {
      lock.releaseLock();
    }
  } catch (err) {
    out = {ok: false, error: String(err && err.message || err).slice(0, 300)};
  }
  return json_(out);
}

/* the set-up page: paste the integration's secret once */
function doGet(e) {
  if (!e || !e.parameter || e.parameter.k !== KEY) {
    return HtmlService.createHtmlOutput('<p style="font:16px -apple-system,sans-serif;padding:24px">时间记录同步</p>');
  }
  var has = !!PropertiesService.getScriptProperties().getProperty('NOTION_TOKEN');
  var html =
    '<!DOCTYPE html><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<style>body{font:17px/1.5 -apple-system,"PingFang SC",sans-serif;margin:0;padding:28px 20px;max-width:460px}' +
    'h1{font-size:24px;margin:0 0 6px}p{color:#6e6e73;margin:0 0 18px}input{width:100%;box-sizing:border-box;font:inherit;' +
    'padding:12px 14px;border:0;border-radius:12px;background:rgba(118,118,128,.12)}button{margin-top:12px;width:100%;font:inherit;' +
    'font-weight:600;padding:13px;border:0;border-radius:14px;background:#1c1c1e;color:#fff}#s{margin-top:14px}</style>' +
    '<h1>时间记录 → Notion</h1><p id="state">' + (has ? '已经连上过。要换密钥就重新粘贴。' : '还没有连 Notion。') + '</p>' +
    '<input id="t" type="password" placeholder="ntn_…" autocomplete="off">' +
    '<button id="b" onclick="go()">保存并测试</button><div id="s"></div>' +
    '<script>function go(){var t=document.getElementById("t").value.trim(),s=document.getElementById("s");' +
    'if(!t){s.textContent="先粘贴密钥。";return;}s.textContent="正在测试…";' +
    'google.script.run.withSuccessHandler(function(m){s.textContent=m;document.getElementById("t").value="";})' +
    '.withFailureHandler(function(e){s.textContent="没成功："+(e&&e.message||e);}).saveToken(t,' + JSON.stringify(KEY) + ');}</script>';
  return HtmlService.createHtmlOutput(html).setTitle('时间记录同步').addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function saveToken(token, key) {
  if (key !== KEY) throw new Error('key');
  token = String(token || '').trim();
  var r = UrlFetchApp.fetch(NOTION + '/data_sources/' + DATA_SOURCE_ID, {
    method: 'get', muteHttpExceptions: true,
    headers: {'Authorization': 'Bearer ' + token, 'Notion-Version': VERSION}
  });
  if (r.getResponseCode() !== 200) {
    var msg = '';
    try { msg = JSON.parse(r.getContentText()).message; } catch (e) {}
    throw new Error('Notion 返回 ' + r.getResponseCode() + (msg ? '：' + msg : '') + '。检查密钥，以及集成有没有这个数据库的访问权限。');
  }
  PropertiesService.getScriptProperties().setProperty('NOTION_TOKEN', token);
  return '连上了。以后时间记录有改动就会自动写进 Notion。';
}

/* ---------- one day ---------- */
function syncDay_(token, day, rows) {
  var have = {}, extra = [];
  queryDay_(token, day).forEach(function (page) {
    var id = text_(page.properties['记录ID']);
    if (!id) return; /* added by hand in Notion: not ours to remove */
    if (have[id]) extra.push(page.id);
    else have[id] = {page: page.id, sig: text_(page.properties['签名'])};
  });
  rows.forEach(function (row) {
    if (!row || typeof row.id !== 'string') return;
    var sig = sig_(row), old = have[row.id];
    delete have[row.id];
    if (old && old.sig === sig) return;
    var props = props_(day, row, sig);
    if (old) call_(token, 'patch', '/pages/' + old.page, {properties: props});
    else {
      /* the same record may stand under another day (another time zone, a date changed in Notion): that row goes once the new one is there */
      var twins = call_(token, 'post', '/data_sources/' + DATA_SOURCE_ID + '/query', {filter: {property: '记录ID', rich_text: {equals: row.id}}, page_size: 20}).results || [];
      call_(token, 'post', '/pages', {parent: {type: 'data_source_id', data_source_id: DATA_SOURCE_ID}, properties: props});
      twins.forEach(function (p) { extra.push(p.id); });
    }
  });
  Object.keys(have).forEach(function (id) { extra.push(have[id].page); });
  extra.forEach(function (pageId) { call_(token, 'patch', '/pages/' + pageId, {in_trash: true}); });
}

function queryDay_(token, day) {
  var out = [], cursor = null;
  do {
    var body = {filter: {property: '日期', type: 'date', date: {equals: day}}, page_size: 100};
    if (cursor) body.start_cursor = cursor;
    var res = call_(token, 'post', '/data_sources/' + DATA_SOURCE_ID + '/query', body);
    out = out.concat(res.results || []);
    cursor = res.has_more ? res.next_cursor : null;
  } while (cursor);
  return out;
}

function props_(day, r, sig) {
  function num(v) { return {number: typeof v === 'number' ? v : null}; }
  function txt(v) { return {rich_text: v ? [{type: 'text', text: {content: String(v).slice(0, 1900)}}] : []}; }
  function change(a, b) { return typeof a === 'number' && typeof b === 'number' ? b - a : null; }
  return {
    '项目': {title: [{type: 'text', text: {content: String(r.item || '').slice(0, 200)}}]},
    '大类': {select: r.group ? {name: String(r.group).replace(/,/g, ' ').slice(0, 90)} : null},
    '日期': {date: {start: day}},
    '时段': {date: {start: r.start, end: r.end || null}},
    '分钟': num(r.min),
    '精力起': num(r.en0), '精力止': num(r.en), '精力变化': num(change(r.en0, r.en)),
    '开心起': num(r.hp0), '开心止': num(r.hp), '开心变化': num(change(r.hp0, r.hp)),
    '备注': txt(r.note),
    '进行中': {checkbox: !r.end},
    '记录ID': txt(r.id),
    '签名': txt(sig)
  };
}

/* ---------- today's plan (optional) ----------
 * Whoever writes the table, by hand or an AI through Notion's own MCP, decides the day; the App shows it and writes back 做完 and 不做. */
function plan_(token, q) {
  if (!PLAN_SOURCE_ID) return {ok: false, error: 'no plan'};
  if (q.op === 'list') return {ok: true, rows: planRows_(token, new Date())};
  if (q.op === 'set') {
    var id = String(q.id || '');
    /* only a row of today's: the App marks nothing else */
    if (!planRows_(token, new Date()).some(function (r) { return r.id === id; })) return {ok: false, error: 'not in today'};
    call_(token, 'patch', '/pages/' + id, {properties: {'做完': {checkbox: !!q.done}, '不做': {checkbox: !!q.skip}}});
    return {ok: true, done: !!q.done, skip: !!q.skip};
  }
  return {ok: false, error: 'unknown'};
}

/* a day runs from 05:00 to 05:00, as in the App. A row with a date and no clock time belongs to that date and keeps its place in the table */
function planRows_(token, now) {
  var zone = Session.getScriptTimeZone(), day = Utilities.formatDate(new Date(now.getTime() - 5 * 3600000), zone, 'yyyy-MM-dd');
  var next = Utilities.formatDate(new Date(Date.parse(day + 'T12:00:00Z') + 86400000), 'UTC', 'yyyy-MM-dd');
  var a = Utilities.parseDate(day + ' 05:00', zone, 'yyyy-MM-dd HH:mm').getTime(), z = Utilities.parseDate(next + ' 05:00', zone, 'yyyy-MM-dd HH:mm').getTime();
  var out = [], cursor = null, n = 0;
  do {
    /* a day more on either side: Notion compares dates in UTC, the exact hours are looked at below */
    var body = {filter: {and: [
      {property: '时间', date: {on_or_after: Utilities.formatDate(new Date(a - 86400000), 'UTC', 'yyyy-MM-dd')}},
      {property: '时间', date: {on_or_before: Utilities.formatDate(new Date(z + 86400000), 'UTC', 'yyyy-MM-dd')}}]},
      sorts: [{property: '时间', direction: 'ascending'}, {timestamp: 'created_time', direction: 'ascending'}], page_size: 100};
    if (cursor) body.start_cursor = cursor;
    var res = call_(token, 'post', '/data_sources/' + PLAN_SOURCE_ID + '/query', body);
    (res.results || []).forEach(function (page) {
      var p = page.properties, d = p['时间'] && p['时间'].date, name = text_(p['名称']).trim();
      if (!d || !d.start || !name) return;
      var clock = d.start.length > 10, s = clock ? Date.parse(d.start) : d.start === day ? a + (n++) * 60000 : NaN;
      if (!(s >= a && s < z)) return;
      out.push({id: page.id, name: name, plan: text_(p['怎么做']), start: new Date(s).toISOString(),
        end: clock && d.end && d.end.length > 10 ? new Date(Date.parse(d.end)).toISOString() : null,
        level: p['级别'] && p['级别'].select ? p['级别'].select.name : '',
        done: !!(p['做完'] && p['做完'].checkbox), skip: !!(p['不做'] && p['不做'].checkbox)});
    });
    cursor = res.has_more ? res.next_cursor : null;
  } while (cursor);
  return out.sort(function (x, y) { return x.start < y.start ? -1 : x.start > y.start ? 1 : 0; });
}

/* ---------- helpers ---------- */
function call_(token, method, path, payload) {
  for (var i = 0; i < 4; i++) {
    var r = UrlFetchApp.fetch(NOTION + path, {
      method: method, muteHttpExceptions: true, contentType: 'application/json',
      headers: {'Authorization': 'Bearer ' + token, 'Notion-Version': VERSION},
      payload: payload ? JSON.stringify(payload) : undefined
    });
    var code = r.getResponseCode();
    Utilities.sleep(350); /* Notion allows about three requests a second */
    /* a new row that was answered with 5xx may be there all the same: not sent again here, the app sends the whole day in a minute and finds it */
    if (code === 429 || code >= 500 && path !== '/pages') {
      var wait = Number(r.getHeaders()['Retry-After'] || r.getHeaders()['retry-after']) || (i + 1) * 2;
      Utilities.sleep(Math.min(wait, 20) * 1000);
      continue;
    }
    var body = {};
    try { body = JSON.parse(r.getContentText() || '{}'); } catch (e) {}
    if (code >= 300) throw new Error('Notion ' + code + ': ' + (body.message || ''));
    return body;
  }
  throw new Error('Notion is busy, try again later');
}

function text_(prop) {
  if (!prop) return '';
  var list = prop.rich_text || prop.title || [];
  return list.map(function (t) { return t.plain_text || (t.text && t.text.content) || ''; }).join('');
}

function sig_(row) {
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, JSON.stringify(row), Utilities.Charset.UTF_8);
  return bytes.map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
