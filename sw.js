/* Offline shell. Each file is answered from the cache at once and refreshed from the network in the
   background. When the page itself has changed, open windows are told, and they reload at a quiet moment. */
var CACHE = 'tt-shell-v6';
var KNOCK = 'tt-knock'; /* what the page and the lock screen tell each other */
var FILES = ['./', 'index.html', 'manifest.webmanifest', 'app-icon-180.png', 'app-icon-512.png'];
function tell(id) {
  return self.clients.matchAll({type: 'window', includeUncontrolled: true}).then(function (list) {
    list.forEach(function (c) { c.postMessage({type: 'tt-updated', id: id}); });
  });
}
function later(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
/* The window that asked for the page may not exist yet when the answer is known, so it is told more
   than once. The id lets a page ignore news it has already acted on. */
function announce() {
  var id = Date.now();
  return tell(id).then(function () { return later(900); }).then(function () { return tell(id); })
    .then(function () { return later(2200); }).then(function () { return tell(id); });
}
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    /* 'reload' skips the browser's own HTTP cache, which could hand back the previous version */
    return c.addAll(FILES.map(function (f) { return new Request(f, {cache: 'reload'}); }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    var old = keys.filter(function (k) { return k !== CACHE && k !== KNOCK; });
    return Promise.all(old.map(function (k) { return caches.delete(k); })).then(function () {
      return self.clients.claim();
    }).then(function () {
      if (!old.length) return;
      /* windows opened under the previous worker are showing the previous page: move them over now.
         Pages before 1.5 do not listen for the message, so they are navigated instead. */
      return self.clients.matchAll({type: 'window'}).then(function (list) {
        /* not waited for: the navigation is answered by this worker, which must finish activating first */
        list.forEach(function (c) {
          try { c.navigate(c.url).catch(function () {}); } catch (err) {}
        });
      });
    });
  }));
});
self.addEventListener('fetch', function (e) {
  var url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  /* one cache entry per file, whatever the query string; only v counts: another v is another page, and the one before is let go */
  var path = url.origin + url.pathname, v = url.searchParams.get('v'), key = v ? path + '?v=' + v : path;
  var root = new URL('./', self.location.href).pathname, page = url.pathname === root || url.pathname === root + 'index.html'; /* not the fish tank: a new tank is there the next time it moves */
  var work = caches.open(CACHE).then(function (c) {
    return c.match(key).then(function (hit) {
      var before = hit && page ? hit.clone() : null;
      var fresh = fetch(key, {cache: 'no-cache'}).then(function (r) {
        if (!(r && r.ok && !r.redirected)) return r;
        var after = before ? r.clone() : null;
        return c.put(key, r.clone()).then(function () {
          if (v) return c.keys().then(function (l) {
            return Promise.all(l.filter(function (q) { return q.url !== key && q.url.split('?')[0] === path; }).map(function (q) { return c.delete(q); }));
          });
        }).then(function () {
          if (!before) return;
          return Promise.all([before.text(), after.text()]).then(function (t) {
            if (t[0] !== t[1]) return announce();
          }).catch(function () {});
        }).then(function () { return r; });
      }).catch(function () { return hit || c.match(path, {ignoreSearch: true}); }); /* no network: an older copy is better than none */
      return {hit: hit, fresh: fresh};
    });
  });
  e.waitUntil(work.then(function (w) { return w.fresh; }));
  e.respondWith(work.then(function (w) { return w.hit || w.fresh; }));
});
/* 3.5: the relay knocks, with nothing in the message. iOS wants something shown every time.
   3.15: the page keeps what is going on under 'now': {id, n name, s start, at [when to say so], rest: a break with an end} or {gap: since when
   nothing is recorded}, either with nx, the name of what comes next */
function hm(t) { var d = new Date(t); return d.getHours() + ':' + ('0' + d.getMinutes()).slice(-2); }
function long(ms) {
  var m = Math.max(1, Math.round(ms / 60000)), h = Math.floor(m / 60);
  return (h ? h + ' 小时' + (m % 60 ? ' ' : '') : '') + (m % 60 || !h ? m % 60 + ' 分' + (h ? '' : '钟') : '');
}
function words(x, now) {
  var next = x && x.nx ? '下一件：' + x.nx + '。' : '';
  if (x && x.id && x.at && now >= x.at[0] - 120000) {
    if (x.rest) return {title: '歇到点了', body: next + '点开就能开始，也能再歇 10 分钟', id: x.id};
    return {title: x.n + '做完了吗？', body: hm(x.s) + ' 开始，已经 ' + long(now - x.s) + '。' + next + '点开选做完没做完', id: x.id};
  }
  if (x && x.gap && now > x.gap) return {title: '现在在做什么？', body: hm(x.gap) + ' 之后没有记录。' + next + (next ? '点开就能开始' : '点一下补上')};
  return {title: '现在在做什么？', body: '点一下就能答完'};
}
self.addEventListener('push', function (e) {
  var now = Date.now();
  e.waitUntil(caches.open(KNOCK).then(function (c) {
    return c.put('t', new Response(String(now))).then(function () { return c.match('now'); });
  }).then(function (r) { return r ? r.json() : null; }).catch(function () { return null; }).then(function (x) {
    var w = words(x, now);
    return self.registration.showNotification(w.title, {body: w.body, tag: 'knock', renotify: true, icon: 'app-icon-180.png', data: {id: w.id || ''}});
  }).then(function () { return wake(); }));
});
function wake() {
  return self.clients.matchAll({type: 'window', includeUncontrolled: true}).then(function (l) {
    l.forEach(function (c) { c.postMessage({type: 'tt-knock'}); });
    return l;
  });
}
/* a tap on 做完了吗 opens the page, which asks (3.20): it finds {id, t} under 'tap', whether it was open or has to be opened */
self.addEventListener('notificationclick', function (e) {
  var id = e.notification.data && e.notification.data.id;
  e.notification.close();
  e.waitUntil((id ? caches.open(KNOCK).then(function (c) { return c.put('tap', new Response(JSON.stringify({id: id, t: Date.now()}))); }).catch(function () {}) : Promise.resolve())
    .then(wake).then(function (l) { return l.length ? l[0].focus() : self.clients.openWindow('./'); }));
});
