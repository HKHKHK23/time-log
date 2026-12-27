#!/usr/bin/env node
/* 时间记录的 MCP：让你的 AI 改你自己复制的这一份。装法见 README.md。
 * 只用 Node 18 以上自带的东西。只写这个文件夹里的 index.html（MINE 那一行、标题）和 manifest.webmanifest。
 * 它看不到任何人的时间记录：记录在各人手机的浏览器里，不在这个文件夹。 */
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), vm = require('vm'), {execFileSync} = require('child_process');
const ROOT = path.resolve(__dirname, '..'), PAGE = path.join(ROOT, 'index.html'), MANIFEST = path.join(ROOT, 'manifest.webmanifest');
const OURS = ['index.html', 'manifest.webmanifest'], ORIGIN = 'hkhkhk23/time-log', NAME = '时间记录';
const COLOURS = {'学习': {'蓝': 1, '浅蓝': 17, '青': 2, '深蓝': 13}, '睡觉': {'灰': 11, '深灰': 18}, '运动': {'红': 7, '赤陶': 16, '玫红': 8},
  '做饭吃饭': {'绿': 4, '翠绿': 3, '薄荷': 14}, '娱乐': {'橙': 6, '金': 5, '米': 10}, '杂事': {'墨黑': 19, '青灰': 20, '褐灰': 21}};
const SPARE = {'靛紫': 0, '紫': 9, '浅紫': 12, '淡紫': 15}; /* 一个大类的颜色用完了才用；还有空的时程序会自己换回大类的颜色 */
const GROUPS = Object.keys(COLOURS), MOST = 22; /* 程序一共 22 种颜色，一个分类一种 */
class Say extends Error {} /* 说给 AI 听的错：改什么就能过 */

/* ---------- 读和写 ---------- */
const read = f => fs.readFileSync(f, 'utf8');
function put(f, text) { const t = f + '.new'; fs.writeFileSync(t, text); fs.renameSync(t, f); }
const LINE = /^var MINE=(\{.*\});$/m;
/* index.html 里的一个 var，照它写的样子取出来 */
function valueOf(html, name) {
  const at = html.search(new RegExp('^(var |.*,)' + name + '=[\\[{]', 'm'));
  if (at < 0) throw new Say('index.html 里找不到 ' + name + '，这一份和这个 MCP 的版本对不上。先从原仓库更新。');
  const from = html.indexOf(name + '=', at) + name.length + 1; let deep = 0, q = '';
  for (let i = from; i < html.length; i++) {
    const c = html[i];
    if (q) { if (c === '\\') i++; else if (c === q) q = ''; continue; }
    if (c === "'" || c === '"') q = c;
    else if (c === '[' || c === '{') deep++;
    else if ((c === ']' || c === '}') && !--deep) return JSON.parse(JSON.stringify(vm.runInNewContext('(' + html.slice(from, i + 1) + ')', {TANK: 'tank', SHELTER: 'shelter'})));
  }
  throw new Say('index.html 里的 ' + name + ' 读不懂');
}
function state() {
  const html = read(PAGE), m = LINE.exec(html);
  if (!m) throw new Say('index.html 里没有 MINE 那一行，这一份比 3.18.1 旧。先从原仓库更新。');
  const mine = JSON.parse(m[1]), built = valueOf(html, 'DEFAULT_ITEMS');
  return {html, mine, built, items: mine.items || built.map(x => ({...x})), backs: {...valueOf(html, 'BACK_OF'), ...(mine.backs || {})},
    pictures: valueOf(html, 'BACKS').filter(b => b.k !== 'home').map(b => ({id: b.k, name: b.name}))}; /* 小屋选中后不再跟着换，只能在手机上选 */
}
const esc = t => t.replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
/* 名字和分类写进 MINE，一行 JSON；< 换掉，免得名字里的字把网页的脚本提前结束 */
function save(st, change) {
  const mine = {...st.mine, ...change, v: Math.max(Date.now(), (st.mine.v || 0) + 1)}, name = mine.name || NAME;
  let html = st.html.replace(LINE, () => 'var MINE=' + JSON.stringify(mine).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, ' ') + ';');
  html = html.replace(/<title>[^<]*<\/title>/, () => '<title>' + esc(name) + '</title>')
    .replace(/(<meta name="apple-mobile-web-app-title" content=")[^"]*/, (_, a) => a + esc(name));
  const man = JSON.parse(read(MANIFEST)); man.name = man.short_name = name;
  put(PAGE, html); put(MANIFEST, JSON.stringify(man) + '\n');
}

/* ---------- 查错 ---------- */
function word(v, what, max) {
  const t = typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '';
  if (!t) throw new Say(what + '不能空着');
  if ([...t].length > max) throw new Say(what + '最多 ' + max + ' 个字，现在 ' + [...t].length + ' 个');
  return t;
}
function groupOf(v) { if (!GROUPS.includes(v)) throw new Say('大类只能是：' + GROUPS.join('、')); return v; }
const colourName = x => { const all = {...COLOURS[x.group], ...SPARE}; return Object.keys(all).find(k => all[k] === x.color) || '其他'; };
/* 给 x 定颜色；不显示的分类占着这个颜色时，让它换一个 */
function paint(items, x, want) {
  const own = COLOURS[x.group], rest = items.filter(y => y !== x), taken = c => rest.some(y => !y.hidden && y.color === c), open = o => Object.keys(o).filter(k => !taken(o[k]));
  const all = open(own).length ? own : SPARE, free = open(all);
  if (!free.length) throw new Say('颜色用完了，先把一个分类设成不显示');
  if (want != null && !free.includes(want)) throw new Say('「' + x.group + '」现在能选的颜色：' + free.join('、') + (want in own ? '。「' + want + '」已经有别的分类在用' : ''));
  x.color = all[want == null ? free[0] : want];
  const y = rest.find(z => z.color === x.color);
  if (y) for (let c = 0; c < MOST; c++) if (!items.some(z => z.color === c)) { y.color = c; break; }
}
function problems(st) {
  const out = [], seen = {}, names = {}, cols = {};
  st.items.forEach(x => {
    if (seen[x.id]) out.push('分类 id 重复：' + x.id); seen[x.id] = 1;
    if (!GROUPS.includes(x.group)) out.push(x.name + ' 的大类不认识：' + x.group);
    if (cols[x.color]) out.push(x.name + ' 和 ' + cols[x.color] + ' 同色'); cols[x.color] = x.name;
    if (x.hidden) return;
    if (names[x.name]) out.push('两个分类同名：' + x.name); names[x.name] = 1;
  });
  st.built.forEach(b => { if (!seen[b.id]) out.push('少了自带的分类 ' + b.name + '（' + b.id + '），程序要用它'); });
  if (!st.items.some(x => !x.hidden)) out.push('至少要显示一个分类');
  Object.keys(st.backs).forEach(k => { if (!st.pictures.some(p => p.id === st.backs[k])) out.push(k + ' 的背景不存在：' + st.backs[k]); });
  const scripts = [...st.html.matchAll(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g)].filter(m => !/type="(?!text\/javascript|module)/.test(m[1]));
  if (!scripts.length) out.push('index.html 里没有程序');
  scripts.forEach(m => { try { new vm.Script(m[2]); } catch (e) { out.push('程序有语法错误：' + e.message); } });
  try { const m = JSON.parse(read(MANIFEST)); if (m.name !== (st.mine.name || NAME)) out.push('manifest.webmanifest 里的名字和程序不一样，再设一次名字就好'); } catch (e) { out.push('manifest.webmanifest 读不懂'); }
  return out;
}

/* ---------- git ---------- */
function git(...a) {
  try { return execFileSync('git', ['-C', ROOT, ...a], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 120000, env: {...process.env, GIT_TERMINAL_PROMPT: '0'}}).trim(); }
  catch (e) { throw new Say('git ' + a[0] + ' 没成功：' + String(e.stderr || e.message).replace(/\/\/[^@\s/]*@/g, '//').trim().slice(0, 300)); }
}
/* 推送地址可以有好几个，git 会每个都推，所以全部取出来看 */
function where() {
  let urls = '', branch = '';
  try { if (path.resolve(git('rev-parse', '--show-toplevel')) !== fs.realpathSync(ROOT)) return {repo: '', branch: ''}; try { urls = git('config', '--get-all', 'remote.origin.pushurl'); } catch (e) { urls = git('config', '--get-all', 'remote.origin.url'); } branch = git('rev-parse', '--abbrev-ref', 'HEAD'); } catch (e) { return {repo: '', branch: ''}; }
  const all = urls.split('\n').map(u => /(?:^|@|\/\/)[^/:@]*github[^/:@]*(?::\d+(?=\/))?[:/]+([^/\s]+)\/([^/\s]+?)(?:\.git)?\/?$/i.exec(u.trim())), odd = all.includes(null), m = odd ? null : all.find(x => (x[1] + '/' + x[2]).toLowerCase() === ORIGIN) || all[0];
  return {repo: m ? m[1] + '/' + m[2] : '', odd, branch, site: m ? 'https://' + m[1].toLowerCase() + '.github.io/' + (m[2].toLowerCase() === m[1].toLowerCase() + '.github.io' ? '' : m[2] + '/') : ''};
}
const changed = () => git('status', '--porcelain', '--', ...OURS).split('\n').filter(Boolean).map(l => l.trim().split(/\s+/).pop());

/* ---------- 本机预览 ---------- */
const TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.mp3': 'audio/mpeg'};
let site = null;
function preview() {
  if (site) return Promise.resolve(site);
  return new Promise((ok, no) => {
    const srv = http.createServer((q, r) => {
      let f; try { f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); } catch (e) { f = '\0'; }
      if (f.includes('\0')) { r.writeHead(400); return r.end(); }
      const rel = path.relative(ROOT, f);
      if (rel.startsWith('..') || path.isAbsolute(rel) || rel.split(path.sep).some(x => x.startsWith('.'))) { r.writeHead(404); return r.end(); }
      if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
      fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, {'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store'}); r.end(e ? '' : b); });
    });
    srv.on('error', no); srv.listen(0, '127.0.0.1', () => { site = 'http://127.0.0.1:' + srv.address().port + '/'; srv.unref(); ok(site); });
  });
}

/* ---------- 工具 ---------- */
const show = (x, st) => ({id: x.id, 名字: x.name, 大类: x.group, 颜色: colourName(x), 显示: !x.hidden, ...(st ? {背景: (st.pictures.find(p => p.id === (st.backs[x.id] || st.backs[x.group])) || {}).name} : {})});
function edit(id, fn) {
  const st = state(), items = st.items.map(x => ({...x})), x = items.find(y => y.id === id);
  if (!x) throw new Say('没有 id 是「' + id + '」的分类。现有：' + items.map(y => y.id + '＝' + y.name).join('、'));
  fn(x, items, st); save(st, {items}); return show(x);
}
function free(items, name, id) { if (items.some(y => y.id !== id && !y.hidden && y.name === name)) throw new Say('已经有一个分类叫「' + name + '」'); return name; }
const T = {
  get_app: ['看现状：App 名字、全部分类、每类配哪个背景、可选的大类颜色和背景、这份代码会发布到哪里。改之前先调这个。', {}, [], () => {
    const st = state(), w = where();
    return {名字: st.mine.name || NAME, 分类: st.items.map(x => show(x, st)),
      可选: {大类和颜色: Object.fromEntries(GROUPS.map(g => [g, Object.keys(COLOURS[g])])), 大类的颜色用完时: Object.keys(SPARE), 背景: st.pictures},
      发布到: w.repo ? {仓库: w.repo, 分支: w.branch, 网址: w.site, 能发布: w.repo.toLowerCase() !== ORIGIN} : '还没有连到你自己的 GitHub 仓库',
      说明: '自带的分类能改名、换色、不显示，不能删，程序要用。时间记录在各人手机里，这里看不到也改不了。'};
  }],
  set_name: ['改 App 的名字。手机主屏图标下面的字在「添加到主屏幕」时定下，已经加过的不会变。', {name: {type: 'string', description: '新名字，最多 12 个字'}}, ['name'], a => { const name = word(a.name, '名字', 12); save(state(), {name}); return {名字: name}; }],
  set_item: ['改一个分类：名字、大类、颜色、显示不显示。只写要改的。', {id: {type: 'string', description: 'get_app 里的 id'}, name: {type: 'string'}, group: {type: 'string', enum: GROUPS}, color: {type: 'string', description: '这一大类还空着的颜色名'}, show: {type: 'boolean'}}, ['id'], a => {
    if (a.name == null && a.group == null && a.color == null && a.show == null) throw new Say('没写要改什么');
    return edit(a.id, (x, items, st) => {
      const was = x.group, hid = x.hidden;
      if (a.show != null) x.hidden = !a.show;
      if (a.group != null) {
        const b = st.built.find(y => y.id === x.id);
        if (b && b.group !== groupOf(a.group)) throw new Say('「' + x.name + '」是自带的分类，不能换大类。想要别的大类，请新加一个分类，再把这个设成不显示。');
        x.group = a.group;
      }
      if (a.name != null) x.name = word(a.name, '名字', 12);
      if (!x.hidden) free(items, x.name, x.id);
      if (a.color != null) paint(items, x, a.color);
      else if (x.group !== was || hid && !x.hidden) paint(items, x);
      if (!items.some(y => !y.hidden)) throw new Say('至少要显示一个分类');
    });
  }],
  add_item: ['加一个分类。', {name: {type: 'string', description: '最多 12 个字'}, group: {type: 'string', enum: GROUPS}, color: {type: 'string', description: '不写就自动挑一个没用过的'}}, ['name', 'group'], a => {
    const st = state(), items = st.items.map(x => ({...x})), x = {id: 'my' + Date.now().toString(36), name: free(items, word(a.name, '名字', 12)), group: groupOf(a.group), color: 0};
    while (items.some(y => y.id === x.id)) x.id += 'x';
    if (items.length >= MOST) throw new Say('最多 ' + MOST + ' 个分类');
    paint(items, x, a.color); items.push(x); save(st, {items}); return show(x);
  }],
  remove_item: ['删掉自己加的分类。手机上已经用它记过的时间还在，只是不再列出来。自带的分类请用 set_item 设成不显示。', {id: {type: 'string'}}, ['id'], a => {
    const st = state(), x = st.items.find(y => y.id === a.id);
    if (!x) throw new Say('没有 id 是「' + a.id + '」的分类');
    if (st.built.some(b => b.id === a.id)) throw new Say('「' + x.name + '」是自带的，程序要用，不能删。用 set_item 写 show: false 就不显示了。');
    const backs = {...(st.mine.backs || {})}; delete backs[a.id];
    save(st, {items: st.items.filter(y => y !== x), backs: Object.keys(backs).length ? backs : null}); return {删掉了: x.name};
  }],
  order_items: ['排分类的先后。', {ids: {type: 'array', items: {type: 'string'}, description: '按新顺序写 id，没写到的接在后面'}}, ['ids'], a => {
    const st = state(), ids = [...new Set(Array.isArray(a.ids) ? a.ids : [])], no = ids.filter(i => !st.items.some(x => x.id === i));
    if (!ids.length) throw new Say('ids 不能空着'); if (no.length) throw new Say('没有这些分类：' + no.join('、'));
    const items = ids.map(i => st.items.find(x => x.id === i)).concat(st.items.filter(x => !ids.includes(x.id)));
    save(st, {items}); return items.map(x => x.name);
  }],
  set_background: ['选做某件事时首屏用哪个背景。手机上要在「设置 → 背景」里开着才看得到。', {for: {type: 'string', description: '分类的 id，或一个大类'}, background: {type: 'string', description: '背景的 id，见 get_app'}}, ['for', 'background'], a => {
    const st = state(); if (!GROUPS.includes(a.for) && !st.items.some(x => x.id === a.for)) throw new Say('for 要写分类的 id 或大类：' + GROUPS.join('、'));
    if (!st.pictures.some(p => p.id === a.background)) throw new Say('背景只有：' + st.pictures.map(p => p.id + '＝' + p.name).join('、'));
    const backs = {...(st.mine.backs || {}), [a.for]: a.background}; save(st, {backs});
    const own = st.items.filter(x => x.group === a.for && st.backs[x.id]).map(x => x.name);
    return {[a.for]: a.background, ...(own.length ? {注意: own.join('、') + ' 有自己的背景，不跟着这一大类换；要换就用它的 id 再设一次'} : {})};
  }],
  reset: ['全部改回原样：名字、分类、背景。', {confirm: {type: 'boolean', description: '本人明确说要改回才写 true'}}, ['confirm'], a => {
    if (a.confirm !== true) throw new Say('先问本人：要全部改回原样吗？同意了再写 confirm: true'); const st = state(); save(st, {name: null, items: st.mine.items ? st.built : null, backs: null}); return '已改回原样';
  }],
  check: ['查错。发布前会自动再查一次。', {}, [], () => { const p = problems(state()); return p.length ? {有问题: p} : '没有问题'; }],
  preview: ['在本机打开看。返回一个只有这台电脑能开的网址，请让本人看过再发布。预览里的记录是空的，和手机上的互不相干。', {}, [], async () => ({网址: await preview()})],
  publish: ['提交并推送到你自己的 GitHub 仓库，网站约 1 到几分钟后更新。必须先让本人看过预览、明确说可以。', {confirm: {type: 'boolean', description: '本人明确同意发布才写 true'}, message: {type: 'string', description: '这次改了什么，一句话'}}, ['confirm'], a => {
    if (a.confirm !== true) throw new Say('先给本人看预览，问「可以发布吗？」，同意了再写 confirm: true');
    const w = where(); if (w.odd) throw new Say('推送地址里有一个认不出是哪个 GitHub 仓库，没有发布。用 git remote -v 看看，只留你自己那一份。');
    if (!w.repo) throw new Say('这份代码还没连到你自己的 GitHub 仓库。先在 GitHub 上 Fork，再克隆你那一份。');
    if (w.repo.toLowerCase() === ORIGIN) throw new Say('这是原仓库，不能从这里发布。先在 GitHub 上 Fork，再克隆你那一份。');
    if (w.branch === 'HEAD') throw new Say('现在不在任何分支上，先 git switch main');
    const p = problems(state()); if (p.length) throw new Say('还有问题，没有发布：' + p.join('；'));
    git('push', '--dry-run', 'origin', 'HEAD:refs/heads/' + w.branch);   /* 没权限、别处先推过：停在这里，不留下提交 */
    if (changed().includes('index.html') && state().mine.v) save(state(), {});   /* 改动的时间按发布这一刻算，手机才认它是新的 */
    const files = changed();
    if (files.length) git('commit', '-m', (typeof a.message === 'string' && a.message.trim() || '改成我的样子').slice(0, 200), '--', ...OURS);
    git('push', 'origin', 'HEAD:refs/heads/' + w.branch);
    return {推送到: w.repo + ' 的 ' + w.branch, 改了的文件: files, 网址: w.site, 还要: '第一次要在仓库的 Settings → Pages 里把 Branch 选成 ' + w.branch + '。手机上打开两次才是新的。'};
  }]
};

/* ---------- MCP：一行一条 JSON-RPC ---------- */
const VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];
async function answer(m) {
  if (m.method === 'initialize') {
    const v = m.params && m.params.protocolVersion;
    return {protocolVersion: VERSIONS.includes(v) ? v : VERSIONS[0], capabilities: {tools: {}}, serverInfo: {name: 'time-log', version: '1.0.0'},
      instructions: '改的是用户自己复制的一份「时间记录」。顺序：get_app 看现状 → 改 → check → preview 给本人看 → 本人明确同意后才 publish。'};
  }
  if (m.method === 'ping') return {};
  if (m.method === 'tools/list') return {tools: Object.entries(T).map(([name, t]) => ({name, description: t[0], inputSchema: {type: 'object', properties: t[1], required: t[2], additionalProperties: false}}))};
  if (m.method === 'tools/call') {
    const name = m.params && m.params.name, t = Object.prototype.hasOwnProperty.call(T, name) ? T[name] : null;
    if (!t) throw {code: -32602, message: '没有这个工具：' + name};
    try {
      const a = m.params.arguments || {}, no = Object.keys(a).filter(k => !(k in t[1])), miss = t[2].filter(k => a[k] === undefined);
      if (no.length) throw new Say('不认识的参数：' + no.join('、')); if (miss.length) throw new Say('少了参数：' + miss.join('、'));
      const r = await t[3](a);
      return {content: [{type: 'text', text: typeof r === 'string' ? r : JSON.stringify(r, null, 1)}]};
    } catch (e) { return {isError: true, content: [{type: 'text', text: e instanceof Say ? e.message : '出错了：' + (e && e.message || e)}]}; }
  }
  throw {code: -32601, message: '不支持：' + m.method};
}
const send = o => process.stdout.write(JSON.stringify({jsonrpc: '2.0', ...o}) + '\n');
let line = Promise.resolve(); /* 一次做一件：两次修改不会同时写一个文件 */
require('readline').createInterface({input: process.stdin}).on('line', s => {
  if (!s.trim()) return;
  let m; try { m = JSON.parse(s); } catch (e) { return send({id: null, error: {code: -32700, message: '不是 JSON'}}); }
  if (!m || typeof m !== 'object' || Array.isArray(m)) return send({id: null, error: {code: -32600, message: '不支持成批的请求'}});
  if (m.id === undefined || !m.method) return; /* 通知不用回 */
  line = line.then(() => answer(m)).then(result => send({id: m.id, result}), e => send({id: m.id, error: {code: e.code || -32603, message: e.message || String(e)}}));
}).on('close', () => line.then(() => process.exit(0)));
