/* عامل الخدمة (service worker) — بنيان
   ---------------------------------------------------------------------
   الغرض: الأذكار ونصّ المصحف والقشرة (تنسيق وخطوط وملفات) تشتغل من غير
   إنترنت، والموقع يتثبّت على شاشة الهاتف.

   القواعد اللي بنمشي عليها، وسبب كل واحدة:

   ١) التنقّل بين الصفحات: الشبكة الأول، بمهلة خمس ثوانٍ، وبعدها المحفوظ.
      عشان النشر يوصل للزائر أول ما يفتح الصفحة، ومش نعرض له نسخة قديمة
      وهو عنده نت.

   ٢) ملفات الموقع الثابتة (js وcss وخطوط وصور): الشبكة الأول كذلك بمهلة
      أقصر، وبعدها المحفوظ. لو خلّيناها «المحفوظ الأول» تطلع صفحة جديدة
      مع جافاسكربت قديم بعد أي نشر، وده أسوأ عطل ممكن يحصل هنا. اللي
      بييجي من الشبكة بييجي كله من نفس النشر.

   ٣) نصّ المصحف (١.٣٥ م.ب) مش في التثبيت: بيتحفظ أول مرة يفتح الزائر
      صفحة المصحف، وفي كاش النواة عشان ما يتمسحش مع التنظيف.

   ٤) اللي على نطاقات تانية — تلاوة mp3quran، وعامل الدروس، وويكيبيديا،
      وتحليلات كلاودفلير — مش بنلمسه خالص. الموقع أصلًا بيحفظ التلاوة
      والدروس في كاش بنفسه (tilawa.js وlessons.js)، وكاشين بيتخانقوا
      أسوأ من مفيش كاش.

   ٥) صفحة مش محفوظة والنت مقطوع: offline.html صريحة. مش الصفحة الرئيسية
      بدل الصفحة المطلوبة، ولا صفحة 404 كدّابة.

   ٦) التحديث: بنستلم التحكّم على طول (skipWaiting ثم claim)، لأن التطبيق
      المثبَّت على الهاتف يفضل مفتوح في الخلفية أيام، ولو استنّينا لما
      يتقفل كل الصفحات ممكن التحديث ما يوصلش أبدًا.
   */
'use strict';

var VERSION = '11';
/* نواة الموقع بتتغيّر مع النسخة؛ أما اللي الزائر حفظه بنفسه فمش مربوط
   بالنسخة: ترقية العامل ما ينفعش تمسح كتبه المحفوظة. */
var CORE_CACHE = 'binyan-core-v' + VERSION;
var SEEN_CACHE = 'binyan-seen-v' + VERSION;
/* ذاكرة التنبيهات (مواعيد التذكير والدروس اللي الزائر شافها). كاش منفصل
   عشان ترقية العامل أو تنظيف كاش الصفحات ما يضيّعش مواعيده. */
var STATE_CACHE = 'binyan-state-v1';

var PAGE_WAIT = 5000;
var FILE_WAIT = 3500;
var SEEN_LIMIT = 80;
var FILE_MAX = 3 * 1024 * 1024;

/* نواة الموقع: كل اللي صفحة الأذكار وصفحة المصحف محتاجينه، عشان أول فتحة
   من غير نت تلاقي حاجة. نصّ المصحف (١.٣ م.ب) جزء من النواة لأن المصحف من
   غير نصّه مفيش، والخطوط كمان لأن نصّ عربي بخط النظام مش زي رسم المصحف. */
var CORE_ALL = [
  './',
  'offline.html',
  'offline.js',
  'boot-base.js',
  'styles.min.css',
  'intro.css',
  'data.js',
  'app.min.js',
  'i18n-data.js',
  'i18n.min.js',
  'nav.min.js',
  'player-bar.min.js',
  'reminders.min.js',
  'intro.js',
  'boot-route.js',
  'boot-intro.js',
  'quran-cache.js',
  'track.js',
  'insights.js',
  'he/daily.js',
  'quran.html',
  'quran.min.js',
  'ward.html',
  'ward.css',
  'ward.js',
  'tilawa.min.js',
  /* المنشاوي بقت الصفحة الرئيسية اللي المقدّمة بتودّي عليها، فلازم تفتح
     من غير نت زي صفحة الأذكار. الفهرس ١٤٢ ك.ب ومحسوب. */
  'minshawi.html',
  'minshawi.js',
  'minshawi.css',
  'minshawi-data.js',
  'mnsh-keep.js',
  'site.webmanifest'
];

/* نصّ المصحف ١.٣٥ م.ب: مش في التثبيت. كل زائر كان بينزّله قبل ما يفتح
   المصحف أصلًا، وده أكبر بند في أوّل زيارة (٢.٢ م.ب). بيتحفظ لمّا يفتح
   صفحة المصحف بنفسه (fetch الملف بيمرّ من هنا)، وبيتحفظ في كاش النواة
   مش كاش «شافه الزائر» عشان ما يتمسحش مع التنظيف الدوري. */
var QURAN_DATA = 'quran-data.js';
var CORE = CORE_ALL;

/* مش شرط: الأيقونات والخطوط. لو واحدة فشلت التثبيت بيكمّل، والصفحة بتشتغل
   بخط النظام بدل خط الموقع — أحسن من إن العامل كله ما يتثبّتش. */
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
  'fonts/plex-latin-400-normal.woff2',
  'fonts/plex-latin-600-normal.woff2'
];

/* بيانات الكتب والحديث بالميجابايت (he/ لوحده ١٣ م.ب)، فمش بتُنزَّل في
   التثبيت: بتتحفظ لما الزائر يفتحها بنفسه، وبحد أقصى SEEN_LIMIT ملف. */
/* صفحات الإدارة: ما بتتحفظش على جهاز الزائر أبدًا. */
var PRIVATE = [/\/admin(\.|$)/];

/* ---------- التثبيت ---------- */

self.addEventListener('install', function (event) {
  event.waitUntil((async function () {
    var cache = await caches.open(CORE_CACHE);
    var extras = EXTRA.slice();

    var results = await Promise.all(CORE.map(function (url) { return addOne(cache, url); }));
    await Promise.all(extras.map(function (url) { return addOne(cache, url); }));

    var missing = CORE.filter(function (url, i) { return !results[i]; });
    if (missing.length) {
      /* نواة ناقصة = تثبيت ناقص. بنرمي الخطأ فيفشل التثبيت ويتكرّر مع أول
         زيارة تانية، بدل ما نسيب الزائر بموقع «بلا إنترنت» ناقص. ولو
         غيّرت اسم ملف من قائمة CORE، حدّثها هنا وإلا العامل ما هيتثبّتش. */
      throw new Error('binyan sw: core precache incomplete: ' + missing.join(', '));
    }
    await self.skipWaiting();
  })());
});

function addOne(cache, url) {
  /* cache:'reload' يتجاوز كاش المتصفح، فالنسخة اللي بتتحفظ هي اللي على
     الشبكة فعلاً وقت التثبيت، مش نسخة قديمة من كاش HTTP.

     ولو المسار اتحوّل (Cloudflare Pages بيحوّل /quran.html إلى /quran)
     بنعيد بناء الرد بنفس محتواه ورؤوسه ونحفظه تحت المسار اللي طلبناه،
     عشان البحث وقت القطع يلاقيه. content-encoding وcontent-length
     بيتشالوا لأن المحتوى وصلنا مفكوك الضغط أصلًا. */
  return fetch(new Request(url, { cache: 'reload' }))
    .then(function (res) {
      if (!res || !res.ok) { throw new Error('precache ' + url + ': ' + (res ? res.status : 'no response')); }
      return clean(res).then(function (stored) { return cache.put(url, stored); });
    })
    .then(function () { return true; })
    .catch(function () { return false; });
}

/* ---------- التنشيط ---------- */

self.addEventListener('activate', function (event) {
  event.waitUntil((async function () {
    var names = await caches.keys();
    await Promise.all(names.map(function (name) {
      if (name.indexOf('binyan-') !== 0) { return null; }
      if (name === CORE_CACHE || name === SEEN_CACHE || name === STATE_CACHE) { return null; }
      /* كاش نسخة قديمة من العامل: بيتمسح عشان ما يفضلش محتلّ مساحة
         ومحتوى قديم مستحيل يتستخدم. */
      return caches.delete(name);
    }));

    /* نسخة قديمة من العامل كانت بتحفظ ردود /api في كاش «شافه الزائر»؛ بنمسحها
       مرة واحدة عند الترقية، وإلا صفحة الدروس تقدر تفتح من الكاش بعد الخروج. */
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
    } catch (e) { /* تجاهل */ }

    await self.clients.claim();
  })());
});

/* ---------- الطلبات ---------- */

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') { return; }

  var url;
  try { url = new URL(req.url); } catch (e) { return; }

  /* نطاق تاني: بره شغلنا بالكامل. */
  if (url.origin !== self.location.origin) { return; }
  if (req.cache === 'only-if-cached' && req.mode !== 'same-origin') { return; }
  /* طلبات النطاق (Range) للصوت: كاش الردود الجزئية بيفسد التشغيل. */
  if (req.headers.has('range')) { return; }

  /* مسارات الـ API: شبكة بس، ولا كاش خالص. رد الـ API بيعتمد على كوكي
     الجلسة، وتخزينه معناه إن الدروس تفضل متاحة بعد الخروج، أو نسخة قديمة
     تتفضّل على الجلسة الجديدة. */
  if (url.pathname === '/api' || url.pathname.indexOf('/api/') === 0) { return; }

  /* فيديوهات الخلفيات (media/): شبكة بس، من غير كاش العامل. حجمها أكبر من
     حد الملف اللي العامل بيحفظه، وبتتبدّل مع كل تحسين، وكاش HTTP كفاية. */
  if (url.pathname.indexOf('/media/') === 0) { return; }

  if (isPrivate(url.pathname)) {
    /* صفحة إدارة: مش بتتحفظ، وملفاتها بتروح للشبكة على طول. لكن لو الزائر
       فتحها والنت مقطوع، بنقول له الحقيقة بدل صفحة خطأ المتصفح. */
    if (req.mode === 'navigate' || req.destination === 'document') {
      event.respondWith(fetch(req).catch(function () { return offlinePage(); }));
    }
    return;
  }

  /* أي خطأ غير متوقّع في المعالجة ما يسيبش الطلب معلّق: بنرجع للشبكة
     مباشرة (أو لصفحة «لا يوجد اتصال» لو كان تنقّلًا). */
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

/* صفحة: الشبكة الأول، وبعدها المحفوظ، وبعدها offline.html. */
async function pageResponse(req, url) {
  var net = fetch(req);
  net.catch(function () { }); /* من غير كده يبقى rejection غير مُعالَج */

  var first = await Promise.race([
    net.then(function (res) { return { res: res }; }, function (err) { return { err: err }; }),
    wait(PAGE_WAIT).then(function () { return null; })
  ]);

  if (first && first.res) {
    var res = first.res;
    if (res.ok) {
      /* صفحات HTML ما بتتحفظش في كاش «شافه قبل كده»: القشرة بتتغيّر مع كل
         نشر، ولو رجّعناها من الكاش المستخدم بيشوف ناڤ قديم. */
      if (req.mode !== 'navigate') { await keep(SEEN_CACHE, req, res.clone()); }
      return res;
    }
    /* 404 من الخادم: صفحة 404 الحقيقية للموقع، مش صفحتنا. */
    if (res.status === 404) { return res; }
    var savedOnError = await savedPage(url);
    return savedOnError || res;
  }

  var hit = await savedPage(url);
  if (hit) { return hit; }

  if (first && first.err) { return offlinePage(); }

  /* مهلة خلصت والشبكة لسه بتحاول (نت بطيء مش مقطوع): بنستنّى الشبكة بدل
     ما نقول للزائر «لا يوجد اتصال» وهو متّصل. */
  try {
    var late = await net;
    if (late && late.ok) {
      if (req.mode !== 'navigate') { await keep(SEEN_CACHE, req, late.clone()); }
      return late;
    }
    if (late) { return late; }
  } catch (e) { /* الشبكة سقطت فعلاً */ }
  return offlinePage();
}

/* ملف ثابت: الشبكة الأول بمهلة أقصر، وبعدها المحفوظ. */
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

/* ---------- القراءة من المحفوظ ---------- */

/* الصفحة ممكن تكون محفوظة بأكثر من صورة للمسار نفسه:
   /quran و/quran.html (Pages يحوّل الثاني للأول)، و/ و/index.html. */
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

/* ---------- الحفظ ---------- */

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

/* نصّ المصحف بيتحفظ في كاش النواة، من غير trim: هو مش من ملفات «شافه
   الزائر» اللي بتتمسح لما تزيد عن الحد. */
async function keepQuranData(req, res) {
  try {
    var cache = await caches.open(CORE_CACHE);
    await cache.put(req, await clean(res));
  } catch (e) { /* الحفظ مش حرج */ }
}

async function keep(name, req, res) {
  try {
    var cache = await caches.open(name);
    await cache.put(req, await clean(res));
    await trim(cache);
  } catch (e) { /* الحفظ مش حرج: الصفحة تشتغل عادي من غير كاش */ }
}

/* الرد بعد تحويل (Cloudflare Pages بيحوّل /x.html إلى /x) بنعيد بناءه بنفس
   محتواه ورؤوسه قبل الحفظ. content-encoding وcontent-length بيتشالوا لأن
   المحتوى وصلنا مفكوك الضغط أصلًا، وسيبانهم يخلي المتصفح يحاول يفكّه تاني. */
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

/* سقف بالعدد مش بالبايت: أبسط وحده كفاية عشان الكاش ما يكبرش بلا نهاية
   مع الاستخدام الطويل. الأقدم بيتشال الأول. */
async function trim(cache) {
  try {
    var keys = await cache.keys();
    if (keys.length <= SEEN_LIMIT) { return; }
    var extra = keys.length - SEEN_LIMIT;
    for (var i = 0; i < extra; i++) { await cache.delete(keys[i]); }
  } catch (e) { }
}

/* ---------- صفحة «لا يوجد اتصال» ---------- */

async function offlinePage() {
  try {
    var cache = await caches.open(CORE_CACHE);
    var hit = await cache.match(new URL('offline.html', self.registration.scope).href, { ignoreSearch: true });
    if (hit) { return hit; }
  } catch (e) { }

  /* احتياطي أخير: لو الصفحة نفسها مش محفوظة، رد صغير مقروء بالعربي. */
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

/* ---------- التنبيهات: تذكير الأذكار والدرس الجديد ----------

   الحقيقة اللي الحل ده مبني عليها: المتصفح مفيش فيه مؤقّت بيصحّي الصفحة
   وهي مقفولة. فاللي بيحصل إن العامل بيتنادى في أقرب لحظة يقدر يشتغل فيها:

     ١) مع كل فتحة للموقع — الصفحة بتطلب فحص، والعامل بيقارن ويقرّر.
     ٢) لو كروم سمح بفحص في الخلفية (بعد تثبيت الموقع على الشاشة)، بينادي
        العامل من وقت للتاني لوحده.
     ٣) والصفحة اللي فاتحة عنده مؤقّت بيطلب فحص في نفس الميعاد.

   يعني التذكير بيوصل، بس مش مضمون والتطبيق مقفول من غير خادم إرسال.
   الكلام ده مكتوب للمستخدم في صفحة الأذكار نفسها، مش مخبّى هنا. */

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
  } catch (e) { /* الحفظ مش حرج */ }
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

/* «06:30» ← نفس اليوم بالساعة والدقيقة */
function timeToday(at, now) {
  var m = /^(\d{1,2}):(\d{2})$/.exec(String(at || ''));
  if (!m) { return null; }
  var d = new Date(now.getTime());
  d.setHours(Number(m[1]), Number(m[2]), 0, 0);
  return d;
}

/* التذكير: بيتبعت مرة واحدة في اليوم لكل موعد، ولو عدّى عليه أكتر من ست
   ساعات بنسيبه — تنبيه «أذكار الصباح» الساعة تسعة بالليل مش تنبيه، ده إزعاج. */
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
    } catch (e) { /* المتصفح رفض العرض: نسيبها للمرة الجاية */ }
  }

  if (changed) { await statePut(KEY_REMINDERS, state); }
}

/* الدرس الجديد: بنقارن قائمة /api/lessons باللي شفناه قبل كده. أول مرة
   بنسجّل اللي موجود من غير تنبيه، عشان ما نزعّجش حد بكل الدروس القديمة. */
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
    } catch (e) { /* تجاهل */ }
  }

  await statePut(KEY_LESSONS, { ids: ids, at: Date.now() });
}

/* فحص واحد بيجمع الاتنين، وبحد أدنى بين الفحوصات عشان كل تنقّل في الموقع
   ما يبقاش طلب شبكة. */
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
    try { await client.focus(); } catch (e) { /* تجاهل */ }
    if (client.navigate) { try { await client.navigate(target); } catch (e) { /* تجاهل */ } }
    return;
  }
  try { await self.clients.openWindow(target); } catch (e) { /* تجاهل */ }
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
