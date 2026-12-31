





























 
'use strict';

var VERSION = '73';

 
var CORE_CACHE = 'binyan-core-v' + VERSION;
/* الكاش المحفوظ بالاستخدام مش مربوط بالنسخة.

   قبل كده كان 'binyan-seen-v' + VERSION، وactivate بيمسح أي كاش binyan-*
   مش من التلاتة الحاليين. يعني كل ترقية للعامل كانت بتمسح كل الصفحات
   والملفات اللي حفظها الزائر، وده عكس اللي مكتوب في README حرفيًا. دلوقتي
   الاسم ثابت، فالصفحات المحفوظة بتفضل بعد الترقية، وبتتحدّث من الشبكة في
   أول فتح وهي متصلة (الشبكة أولًا). */
var SEEN_CACHE = 'binyan-seen-v1';

 
var STATE_CACHE = 'binyan-state-v1';

var PAGE_WAIT = 5000;
var FILE_WAIT = 3500;
var SEEN_LIMIT = 120;
var FILE_MAX = 3 * 1024 * 1024;



 
var CORE_ALL = [
  './',
  'offline.html',
  'offline.js',
  'boot-base.js',
  'styles.min.css',
  'intro.css',
  'data.js',
  'app.min.js',
  'i18n.min.js',
  'nav.min.js',
  'player-bar.min.js',
  'reminders.min.js',
  'intro.js',
  'boot-route.js',
  'boot-intro.js',
  'quran-cache.js',
  'salah-times.js',
  'tab-phase.js',
  'hijri.js',
  'radio.js',
  'spa.js',
  'radio.css',
  'track.js',
  'insights.js',
  'he/daily.js',
  'quran.html',
  'quran.min.js',
  'quran-page.css',
  'quran-page.js',
  'ayah-panel.css',
  'ayah-panel.js',
  'tajweed.css',
  'tajweed.js',
  'mutashabih.js',
  'fadl.js',
  'irab.js',
  'tilawa.min.js',

  'minshawi.html',
  'minshawi.js',
  'minshawi.css',
  'minshawi-data.js',
  'mnsh-keep.js',
  'site.webmanifest'
];




 
var QURAN_DATA = 'quran-data.js';
var CORE = CORE_ALL;


 
var EXTRA = [
  'favicon.ico',
  'favicon.svg',
  'apple-touch-icon.png',
  'icon-192.png',
  'icon-512.png',
  'fonts/amiri-arabic-400-normal.woff2',
  'fonts/amiri-arabic-700-normal.woff2',
  'fonts/amiri-latin-400-normal.woff2',
  'fonts/amiri-latin-700-normal.woff2',
  'fonts/ibm-plex-sans-arabic-arabic-400-normal.woff2',
  'fonts/ibm-plex-sans-arabic-arabic-500-normal.woff2',
  'fonts/ibm-plex-sans-arabic-arabic-600-normal.woff2',
  'fonts/kfgqpc-hafs-uthmanic.woff2',
  'fonts/noto-naskh-arabic-arabic-400-normal.woff2',
  'fonts/scheherazade-new-arabic-400-normal.woff2',
  'fonts/plex-latin-400-normal.woff2',
  'fonts/plex-latin-600-normal.woff2'
];


 
 
var PRIVATE = [/\/admin(-|\.|$)/];

 

self.addEventListener('install', function (event) {
  event.waitUntil((async function () {
    var cache = await caches.open(CORE_CACHE);
    var extras = EXTRA.slice();

    var results = await Promise.all(CORE.map(function (url) { return addOne(cache, url); }));
    await Promise.all(extras.map(function (url) { return addOne(cache, url); }));

    var missing = CORE.filter(function (url, i) { return !results[i]; });
    if (missing.length) {
      

 
      throw new Error('binyan sw: core precache incomplete: ' + missing.join(', '));
    }
    await self.skipWaiting();
  })());
});

function addOne(cache, url) {
  





 
  function attempt() {
    return fetch(new Request(url, { cache: 'reload' }))
      .then(function (res) {
        if (!res || !res.ok) { throw new Error('precache ' + url + ': ' + (res ? res.status : 'no response')); }
        return clean(res).then(function (stored) { return cache.put(url, stored); });
      });
  }
  return attempt().catch(function () {
    return wait(400).then(attempt);
  })
    .then(function () { return true; })
    .catch(function () { return false; });
}

 

self.addEventListener('activate', function (event) {
  event.waitUntil((async function () {
    var names = await caches.keys();
    await Promise.all(names.map(function (name) {
      if (name.indexOf('binyan-') !== 0) { return null; }
      if (name === CORE_CACHE || name === SEEN_CACHE || name === STATE_CACHE) { return null; }
      
 
      return caches.delete(name);
    }));

    
 
    try {
      var seen = await caches.open(SEEN_CACHE);
      var seenKeys = await seen.keys();
      await Promise.all(seenKeys.map(function (req) {
        var u;
        try { u = new URL(req.url); } catch (e) { return null; }
        if (u.origin !== self.location.origin) { return null; }
        if (u.pathname === '/api' || u.pathname.indexOf('/api/') === 0) { return seen.delete(req); }
        return null;
      }));
    } catch (e) {   }

    await self.clients.claim();
  })());
});

 

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') { return; }

  var url;
  try { url = new URL(req.url); } catch (e) { return; }

   
  if (url.origin !== self.location.origin) { return; }
  if (req.cache === 'only-if-cached' && req.mode !== 'same-origin') { return; }
   
  if (req.headers.has('range')) { return; }

  

 
  if (url.pathname === '/api' || url.pathname.indexOf('/api/') === 0) { return; }

  
 
  if (url.pathname.indexOf('/media/') === 0) { return; }
  if (url.pathname.indexOf('/pdf/') === 0) { return; }

  if (isPrivate(url.pathname)) {
    
 
    if (req.mode === 'navigate' || req.destination === 'document') {
      event.respondWith(fetch(req).catch(function () { return offlinePage(); }));
    }
    return;
  }

  
 
  if (req.mode === 'navigate' || req.destination === 'document') {
    event.respondWith(pageResponse(req, url).catch(function () { return offlinePage(); }));
    return;
  }
  event.respondWith(fileResponse(req, url).catch(function () { return fetch(req); }));
});

function isPrivate(path) {
  for (var i = 0; i < PRIVATE.length; i++) {
    if (PRIVATE[i].test(path)) { return true; }
  }
  return false;
}

 
async function pageResponse(req, url) {
  var net = fetch(req);
  net.catch(function () { });  

  var first = await Promise.race([
    net.then(function (res) { return { res: res }; }, function (err) { return { err: err }; }),
    wait(PAGE_WAIT).then(function () { return null; })
  ]);

  if (first && first.res) {
    var res = first.res;
    if (res.ok) {
      
 
      if (storable(res)) { await keep(SEEN_CACHE, url.href, res.clone()); }
      return res;
    }
     
    if (res.status === 404) { return res; }
    var savedOnError = await savedPage(url);
    return savedOnError || res;
  }

  var hit = await savedPage(url);
  if (hit) { return hit; }

  if (first && first.err) { return offlinePage(); }

  
 
  try {
    var late = await net;
    if (late && late.ok) {
      if (storable(late)) { await keep(SEEN_CACHE, url.href, late.clone()); }
      return late;
    }
    if (late) { return late; }
  } catch (e) {   }
  return offlinePage();
}

 
async function fileResponse(req, url) {
  var net = fetch(req);
  net.catch(function () { });

  var first = await Promise.race([
    net.then(function (res) { return { res: res }; }, function (err) { return { err: err }; }),
    wait(FILE_WAIT).then(function () { return null; })
  ]);

  if (first && first.res) {
    var res = first.res;
    if (res.ok && storable(res)) {
      if (isQuranData(url)) { await keepQuranData(req, res.clone()); }
      else { await keep(SEEN_CACHE, req, res.clone()); }
    }
    return res;
  }

  var hit = await savedFile(url);
  if (hit) { return hit; }
  if (first && first.err) { return Response.error(); }

  try {
    var late = await net;
    if (late && late.ok && storable(late)) {
      if (isQuranData(url)) { await keepQuranData(req, late.clone()); }
      else { await keep(SEEN_CACHE, req, late.clone()); }
    }
    return late;
  } catch (e) { return Response.error(); }
}

 


 
function pageKeys(url) {
  var keys = [url.href];
  var path = url.pathname;
  var scope = self.registration.scope;

  if (/\/$/.test(path)) {
    keys.push(url.origin + path + 'index.html');
  } else if (/\.html$/.test(path)) {
    keys.push(url.origin + path.slice(0, -5));
  } else {
    keys.push(url.origin + path + '.html');
    keys.push(url.origin + path + '/index.html');
  }
  if (path === '/' || /\/$/.test(path) || /\/index\.html$/.test(path)) {
    keys.push(scope);
  }
  return keys;
}

async function savedPage(url) {
  var core = await caches.open(CORE_CACHE);
  var seen = await caches.open(SEEN_CACHE);
  var keys = pageKeys(url);
  for (var i = 0; i < keys.length; i++) {
    var hit = await seen.match(keys[i], { ignoreSearch: true }) ||
              await core.match(keys[i], { ignoreSearch: true });
    if (hit) { return hit; }
  }
  return null;
}

async function savedFile(url) {
  var seen = await caches.open(SEEN_CACHE);
  var core = await caches.open(CORE_CACHE);
  return (await seen.match(url.href)) || (await core.match(url.href));
}

 

function storable(res) {
  if (!res || !res.ok) { return false; }
  var cc = res.headers.get('cache-control') || '';
  if (/no-store/i.test(cc)) { return false; }
  var len = Number(res.headers.get('content-length') || 0);
  if (len > FILE_MAX) { return false; }
  return true;
}

function isQuranData(url) {
  return url && url.pathname.slice(-QURAN_DATA.length - 1) === '/' + QURAN_DATA;
}


 
async function keepQuranData(req, res) {
  try {
    var cache = await caches.open(CORE_CACHE);
    await cache.put(req, await clean(res));
  } catch (e) {   }
}

async function keep(name, req, res) {
  try {
    var cache = await caches.open(name);
    await cache.put(req, await clean(res));
    await trim(cache);
  } catch (e) {   }
}



 
function clean(res) {
  if (!res.redirected) { return Promise.resolve(res); }
  return res.arrayBuffer().then(function (body) {
    var headers = new Headers(res.headers);
    headers.delete('content-encoding');
    headers.delete('content-length');
    return new Response(body, {
      status: res.status,
      statusText: res.statusText,
      headers: headers
    });
  });
}


 
async function trim(cache) {
  try {
    var keys = await cache.keys();
    if (keys.length <= SEEN_LIMIT) { return; }
    var extra = keys.length - SEEN_LIMIT;
    for (var i = 0; i < extra; i++) { await cache.delete(keys[i]); }
  } catch (e) { }
}

 

async function offlinePage() {
  try {
    var cache = await caches.open(CORE_CACHE);
    var hit = await cache.match(new URL('offline.html', self.registration.scope).href, { ignoreSearch: true });
    if (hit) { return hit; }
  } catch (e) { }

   
  var body = '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8">' +
    '<title>لا يوجد اتصال — بنيان</title>' +
    '<body style="margin:0;background:#18232D;color:#F5F0E6;font-family:system-ui,sans-serif;' +
    'line-height:1.9;padding:2rem 1.2rem;text-align:center">' +
    '<h1 style="font-size:1.2rem;margin:0 0 .6rem">لا يوجد اتصال بالإنترنت</h1>' +
    '<p style="margin:0;font-size:.9rem;color:rgba(245,240,230,.7)">' +
    'افتح الموقع تاني لما الشبكة ترجع.</p></body></html>';
  return new Response(body, {
    status: 503,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }
  });
}

function wait(ms) {
  return new Promise(function (resolve) { setTimeout(resolve, ms); });
}












 

var KEY_REMINDERS = 'https://binyan-state.invalid/reminders';
var KEY_LESSONS = 'https://binyan-state.invalid/lessons';
var KEY_CLOCK = 'https://binyan-state.invalid/clock';
var CHECK_EVERY = 3 * 60 * 1000;
var REMINDER_WINDOW = 6 * 60 * 60 * 1000;

var COURSE_NAMES = { fiqh: 'الفقه الميسر', aqeeda: 'العقيدة' };

async function stateGet(key) {
  try {
    var cache = await caches.open(STATE_CACHE);
    var hit = await cache.match(key);
    if (!hit) { return null; }
    return await hit.json();
  } catch (e) { return null; }
}

async function statePut(key, value) {
  try {
    var cache = await caches.open(STATE_CACHE);
    await cache.put(key, new Response(JSON.stringify(value), {
      headers: { 'Content-Type': 'application/json' }
    }));
  } catch (e) {   }
}

function canNotify() {
  try { return !!(self.Notification && self.Notification.permission === 'granted'); }
  catch (e) { return false; }
}

function assetUrl(name) {
  try { return new URL(name, self.registration.scope).href; }
  catch (e) { return name; }
}

function dayKey(d) {
  return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
}

 
function timeToday(at, now) {
  var m = /^(\d{1,2}):(\d{2})$/.exec(String(at || ''));
  if (!m) { return null; }
  var d = new Date(now.getTime());
  d.setHours(Number(m[1]), Number(m[2]), 0, 0);
  return d;
}


 
async function checkReminders() {
  if (!canNotify()) { return; }
  var now = new Date();
  var today = dayKey(now);
  var state = (await stateGet(KEY_REMINDERS)) || {};
  var slots = ['morning', 'evening'];
  var changed = false;

  for (var i = 0; i < slots.length; i++) {
    var name = slots[i];
    var slot = state[name];
    if (!slot || slot.on === false || !slot.at) { continue; }
    if (slot.last === today) { continue; }
    var due = timeToday(slot.at, now);
    if (!due || now < due) { continue; }
    if (now - due > REMINDER_WINDOW) { continue; }

    var morning = name === 'morning';
    try {
      await self.registration.showNotification(morning ? 'أذكار الصباح' : 'أذكار المساء', {
        body: morning ? 'وقت أذكار الصباح. اضغط لتقرأها.' : 'وقت أذكار المساء. اضغط لتقرأها.',
        tag: 'binyan-adhkar-' + name,
        icon: assetUrl('icon-192.png'),
        badge: assetUrl('icon-192.png'),
        dir: 'rtl',
        lang: 'ar',
        data: { url: './#' + name }
      });
      slot.last = today;
      state[name] = slot;
      changed = true;
    } catch (e) {   }
  }

  if (changed) { await statePut(KEY_REMINDERS, state); }
}


 
async function checkNewLessons() {
  var res;
  try {
    res = await fetch(new Request('/api/lessons', { cache: 'no-store', credentials: 'same-origin' }));
  } catch (e) { return; }
  if (!res || !res.ok) { return; }

  var data = null;
  try { data = await res.json(); } catch (e) { return; }
  if (!data || !Array.isArray(data.lessons) || !data.lessons.length) { return; }

  var ids = [];
  for (var i = 0; i < data.lessons.length; i++) {
    var id = String(data.lessons[i].id || data.lessons[i].filename || '');
    if (id) { ids.push(id); }
  }
  if (!ids.length) { return; }

  var seen = await stateGet(KEY_LESSONS);
  if (!seen || !Array.isArray(seen.ids) || !seen.ids.length) {
    await statePut(KEY_LESSONS, { ids: ids, at: Date.now() });
    return;
  }

  var known = {};
  for (var k = 0; k < seen.ids.length; k++) { known[seen.ids[k]] = true; }

  var fresh = [];
  for (var j = 0; j < data.lessons.length; j++) {
    var one = data.lessons[j];
    var oid = String(one.id || one.filename || '');
    if (oid && !known[oid]) { fresh.push(one); }
  }

  if (fresh.length && canNotify()) {
    fresh.sort(function (a, b) { return (Number(b.number) || 0) - (Number(a.number) || 0); });
    var top = fresh[0];
    var course = COURSE_NAMES[String(top.course || '')] || '';
    var title = String(top.title || '');
    var one_ = course ? (course + (title ? ' · ' + title : '')) : (title || 'درس جديد');
    var body = fresh.length === 1 ? one_ : (fresh.length + ' دروس جديدة، أحدثها: ' + one_);
    try {
      await self.registration.showNotification('درس جديد في بنيان', {
        body: body,
        tag: 'binyan-lesson-new',
        icon: assetUrl('icon-192.png'),
        badge: assetUrl('icon-192.png'),
        dir: 'rtl',
        lang: 'ar',
        data: { url: './lessons.html' }
      });
    } catch (e) {   }
  }

  await statePut(KEY_LESSONS, { ids: ids, at: Date.now() });
}


 
async function runChecks(force) {
  var now = Date.now();
  if (!force) {
    var clock = await stateGet(KEY_CLOCK);
    if (clock && (now - Number(clock.at || 0)) < CHECK_EVERY) { return; }
  }
  await statePut(KEY_CLOCK, { at: now });
  await checkReminders();
  await checkNewLessons();
}

async function openTarget(url) {
  var target;
  try { target = new URL(url || './', self.registration.scope).href; }
  catch (e) { target = self.registration.scope; }

  var windows = [];
  try { windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true }); }
  catch (e) { windows = []; }

  for (var i = 0; i < windows.length; i++) {
    var client = windows[i];
    if (String(client.url).indexOf(self.registration.scope) !== 0) { continue; }
    try { await client.focus(); } catch (e) {   }
    if (client.navigate) { try { await client.navigate(target); } catch (e) {   } }
    return;
  }
  try { await self.clients.openWindow(target); } catch (e) {   }
}

self.addEventListener('message', function (event) {
  var data = event.data || {};
  if (!data || data.type !== 'binyan-check') { return; }
  event.waitUntil(runChecks(!!data.force));
});

self.addEventListener('periodicsync', function (event) {
  if (event.tag !== 'binyan-check') { return; }
  event.waitUntil(runChecks(true));
});

self.addEventListener('notificationclick', function (event) {
  var data = (event.notification && event.notification.data) || {};
  event.notification.close();
  event.waitUntil(openTarget(data.url));
});
