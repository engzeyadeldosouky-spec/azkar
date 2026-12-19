/* الدروس: قائمة الدورات ودروسها ومشغّل صوتي.
   البيانات تُقرأ من ملف على الموقع وتُحفظ على الجهاز، فتُقرأ بلا إنترنت.
   في التطبيق يعمل الصوت على مستوى النشاط فيبقى شغّالًا عند التنقّل بين الصفحات. */
(function () {
  'use strict';

  var I18N = window.I18N;
  if (!I18N) { return; }

  var CACHE = 'lessons-v3';
  var CODE_KEY = 'lessons.code.v1';
  var DEVICE_KEY = 'lessons.device.v1';
  var SESSION_KEY = 'lessons.session.v1';
  /* نفس القيم بنكتبها في كوكي كمان: بعض المتصفحات والتطبيقات بتفضّي
     localStorage، والكوكي بيفضل، فالدخول ما يضيعش. */
  var COOKIE_NAME = 'lessons_auth';
  var COOKIE_DAYS = 400;

  /* ================= مصدر الدروس — كل اللي يتغيّر مكانه هنا =================
     فيه وضعين، والفرق بينهم في مكان الكود:

       «api» — الموقع على binyan.pages.dev: الصفحة بتكلّم /api/lessons على
       نفس النطاق، ودالة على الخادم (functions/api) هي اللي بتحطّ الكوكي
       HttpOnly. الكود وتوكن الجلسة ما بيوصلوش لجافاسكريبت الصفحة، ولا
       بيتحفظوا في localStorage ولا في كوكي بتكتبها الصفحة.

       «legacy» — نسخة GitHub Pages والتطبيق اللي بيفتح الصفحات من ملفات
       محلية: مفيش خادم على نفس النطاق، فالكود بيتحفظ على الجهاز زي الأول.

     اللي بيتغيّر هنا وبس:
       endpoint  : لينك القائمة (الكود بيتحط في هيدر، مش في اللينك)
       audioOf   : رابط الصوت للدرس — بنستخدم اللي بيرجّعه المصدر زي ما هو،
                   ومش بنبنيه بأنفسنا (رابط موقّع بيخلص بعد ٣ ساعات).
       parseList : تفكيك استجابة القائمة.
     مفيش أي حاجة تانية في الملف بتعرف شكل المصدر. */

  /* وضع api للموقع الحقيقي بس: هو الوحيد اللي عنده /api. الصفحات اللي
     بتتفتح من ملفات محلية (التطبيق) أو من github.io نطاقها مختلف، فبترجع
     للوضع القديم. */
  function apiHost() {
    try {
      if (location.protocol !== 'https:') { return false; }
      return /(^|\.)binyan\.pages\.dev$/.test(location.hostname);
    } catch (e) { return false; }
  }
  var API = apiHost();
  var API_BASE = '/api/lessons';

  var LESSONS_SOURCE = {
    mode: API ? 'api' : 'legacy',
    endpoint: API
      ? (location.origin + API_BASE)
      : (window.LESSONS_API || 'https://azkar-lessons.engzeyadeldosouky-f17.workers.dev/list'),

    /* في وضع api مفيش كود في الصفحة، فالدوال دي بترجع فاضي وبنتجاهل الكتابة */
    code: function () { return API ? '' : String(savedValue(CODE_KEY, 'code') || '').trim(); },
    setCode: function (v) {
      if (API) { return; }
      var c = String(v || '');
      write(CODE_KEY, c);
      cookiePatch({ code: c });
    },

    /* الجلسة: توكن طويل الأجل بيرجّعه الخادم بعد أول دخول ناجح.
       بيفتح الدروس من غير كود، وحتى لو معرّف الجهاز اتغيّر.
       في وضع api التوكن في كوكي HttpOnly، فالصفحة ما بتشوفهوش. */
    session: function () { return API ? '' : String(savedValue(SESSION_KEY, 'session') || ''); },
    setSession: function (v) {
      if (API) { return; }
      var s = String(v || '');
      write(SESSION_KEY, s);
      cookiePatch({ session: s });
    },

    /* معرّف الجهاز: Settings.Secure.ANDROID_ID من التطبيق.
       في المتصفح (الموقع) مفيش جسر، فبنعمل معرّف عشوائي ثابت للمتصفح. */
    deviceId: function () {
      if (window.LESSONS_DEVICE_ID) { return String(window.LESSONS_DEVICE_ID); }
      try {
        if (window.AzkarAudio && window.AzkarAudio.deviceId) {
          var nid = String(window.AzkarAudio.deviceId() || '');
          if (nid) { return nid; }
          return '';            /* جسر موجود لكن رجّع فاضي: نبلّغ المستخدم */
        }
      } catch (e) { /* تجاهل */ }
      var saved = savedValue(DEVICE_KEY, 'deviceId') || '';
      if (!saved) {
        saved = 'web-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
        write(DEVICE_KEY, saved);
      }
      if (!API) { cookiePatch({ deviceId: saved }); }
      return saved;
    },

    listUrl: function () { return LESSONS_SOURCE.endpoint; },

    /* الكود ومعرّف الجهاز، في هيدرز، زي ما الـ Worker بيطلب.
       في وضع api مفيش هيدرز: الكوكي هي اللي بتمشي مع الطلب لوحدها. */
    headers: function () {
      if (API) { return {}; }
      var h = {
        'X-Lesson-Code': LESSONS_SOURCE.code(),
        'X-Device-ID': LESSONS_SOURCE.deviceId()
      };
      var sess = LESSONS_SOURCE.session();
      if (sess) { h['X-Lesson-Session'] = sess; }
      return h;
    },

    /* الدخول والخروج في وضع api: الخادم هو اللي بيتعامل مع الكود، والصفحة
       ما بتشوفش لا الكود بعد كده ولا توكن الجلسة. */
    login: function (code) {
      return fetch(LESSONS_SOURCE.endpoint + '/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: String(code || ''), device: LESSONS_SOURCE.deviceId() })
      }).then(function (res) {
        return res.json().catch(function () { return null; }).then(function (data) {
          if (res.ok && data && data.ok) { return data; }
          var err = new Error('HTTP ' + res.status);
          err.status = res.status;
          err.code = (data && data.error) || '';
          throw err;
        });
      });
    },

    /* بيرجّع true لو الخروج تم فعلًا. الكوكي HttpOnly، فمسحها مش في إيد
       الصفحة: لازم الطلب يوصل للخادم، وإلا الدخول هيفضل شغّال. */
    logout: function () {
      if (!API) { return Promise.resolve(true); }
      return fetch(LESSONS_SOURCE.endpoint + '/session', { method: 'DELETE' })
        .then(function (res) { return !!res.ok; })
        .catch(function () { return false; });
    },

    /* الصوت: الرابط الموقّع اللي جاي من المصدر، من غير أي تعديل */
    audioOf: function (entry) { return (entry && entry.audio) || ''; },

    parseList: function (data) {
      if (!data) { return []; }
      if (Object.prototype.toString.call(data) === '[object Array]') { return data; }
      if (Object.prototype.toString.call(data.lessons) === '[object Array]') { return data.lessons; }
      return [];
    }
  };

  /* الدورات وبادئة اسم الملف اللي تخصّها */
  var COURSES = [
    { id: 'fiqh', title: 'الفقه الميسر', teacher: 'الشيخ رجب العوضي', prefixes: ['fiqh'] },
    { id: 'aqeeda', title: 'العقيدة', teacher: 'الشيخ مصطفى بلال', prefixes: ['aqeeda', 'aqeedah'] }
  ];
  /* <بادئة>-<رقم>.mp3 */
  var FILE_RE = /^([a-z]+)-(\d{1,3})\.mp3$/i;
  var STATE_KEY = 'lessons.state.v1';
  var SPEED_KEY = 'lessons.speed.v1';
  var DL_KEY = 'lessons.dl.v1';
  var SPEEDS = [0.75, 1, 1.25, 1.5, 2];

  function T(k, p) { return I18N.t(k, p); }
  function fmt(n) { return I18N.num(n); }
  function np(n) { return I18N.numPlain(n); }

  function read(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      if (!raw) { return fallback; }
      var v = JSON.parse(raw);
      return v === null || typeof v === 'undefined' ? fallback : v;
    } catch (e) { return fallback; }
  }  function write(key, value) {
    try { window.localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* التخزين غير متاح */ }
  }

  /* كوكي واحد فيه الكود والجهاز والجلسة، كنسخة احتياطية للتخزين المحلي */
  function cookieGet() {
    try {
      var raw = String(document.cookie || '');
      var parts = raw.split(';');
      for (var i = 0; i < parts.length; i++) {
        var eq = parts[i].indexOf('=');
        if (eq < 0) { continue; }
        if (parts[i].slice(0, eq).trim() !== COOKIE_NAME) { continue; }
        var body = parts[i].slice(eq + 1).trim();
        if (!body) { return null; }
        return JSON.parse(decodeURIComponent(body));
      }
    } catch (e) { /* كوكي مش مقروء */ }
    return null;
  }
  function cookiePatch(patch) {
    try {
      var cur = cookieGet() || {};
      for (var k in patch) {
        if (Object.prototype.hasOwnProperty.call(patch, k)) { cur[k] = patch[k]; }
      }
      document.cookie = COOKIE_NAME + '=' + encodeURIComponent(JSON.stringify(cur)) +
        '; Max-Age=' + (COOKIE_DAYS * 86400) + '; Path=/; SameSite=Lax';
    } catch (e) { /* كوكي مش متاح */ }
  }
  /* القيمة من التخزين المحلي، ولو مش موجودة من الكوكي */
  function savedValue(key, cookieKey) {
    var v = read(key, null);
    if (v !== null && typeof v !== 'undefined' && v !== '') { return v; }
    var c = cookieGet();
    if (c && c[cookieKey]) { return c[cookieKey]; }
    return '';
  }

  /* ---------- انتقال من النسخة القديمة ----------
     النسخة اللي قبل وضع api كانت بتحفظ الكود والتوكن على الجهاز: localStorage
     وكوكي بيكتبها الجافاسكريبت. بناخد الكود مرة واحدة، بنفتح بيه جلسة على
     الخادم، وبعدين بنمسحه من الجهاز، فما يفضلش أي نسخة يقراها الجافاسكريبت. */
  function clearLegacy() {
    if (!API) { return; }
    try {
      window.localStorage.removeItem(CODE_KEY);
      window.localStorage.removeItem(SESSION_KEY);
    } catch (e) { /* التخزين غير متاح */ }
    try {
      document.cookie = COOKIE_NAME + '=; Max-Age=0; Path=/; SameSite=Lax';
      document.cookie = COOKIE_NAME + '=; Max-Age=0; Path=/api; SameSite=Lax';
    } catch (e) { /* كوكي مش متاح */ }
  }

  function migrateLegacy() {
    if (!API) { return Promise.resolve(); }
    var legacy = '';
    try { legacy = String(read(CODE_KEY, '') || '').trim(); } catch (e) { legacy = ''; }
    if (!legacy) {
      var saved = null;
      try { saved = cookieGet(); } catch (e) { saved = null; }
      if (saved && saved.code) { legacy = String(saved.code).trim(); }
    }
    clearLegacy();
    if (!legacy) { return Promise.resolve(); }
    /* فشل الانتقال مش مشكلة: شاشة الكود بتظهر زي أي زائر جديد */
    return LESSONS_SOURCE.login(legacy).then(function () { return null; }, function () { return null; });
  }

  /* ---------- نصوص مساعدة ---------- */

  function timeText(sec) {
    sec = Math.max(0, Math.floor(sec || 0));
    var h = Math.floor(sec / 3600);
    var m = Math.floor((sec % 3600) / 60);
    var s = sec % 60;
    var mm = h ? ('0' + m).slice(-2) : String(m);
    return (h ? np(h) + ':' : '') + np(mm) + ':' + np(('0' + s).slice(-2));
  }
  function parseDuration(str) {
    if (!str) { return 0; }
    var parts = String(str).split(':');
    var total = 0;
    for (var i = 0; i < parts.length; i++) { total = total * 60 + (Number(parts[i]) || 0); }
    return total;
  }
  function durText(str) {
    if (!str) { return ''; }
    var parts = String(str).split(':');
    for (var i = 0; i < parts.length; i++) {
      var n = Math.max(0, Math.floor(Number(parts[i]) || 0));
      /* الدروس بتعدّي ٩٩ دقيقة: ما نقصّش الرقم، نكمّل الصفر لو أقل من ١٠ */
      parts[i] = np(n < 10 ? '0' + n : String(n));
    }
    return parts.join(':');
  }
  function sizeText(bytes) {
    if (!bytes) { return ''; }
    var mb = bytes / (1024 * 1024);
    if (mb >= 1) { return np(mb.toFixed(1)) + ' ' + T('م.ب'); }
    return np(Math.max(1, Math.round(bytes / 1024))) + ' ' + T('ك.ب');
  }
  function dateText(iso) {
    if (!iso) { return ''; }
    try {
      var d = new Date(String(iso).length <= 10 ? iso + 'T00:00:00' : iso);
      if (isNaN(d.getTime())) { return String(iso); }
      var loc = I18N.isAr() ? 'ar-EG' : (I18N.lang() === 'fr' ? 'fr-FR' : 'en-GB');
      return new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'long', year: 'numeric' }).format(d);
    } catch (e) { return String(iso); }
  }

  /* ---------- الحالة المحفوظة ---------- */

  var positions = read(STATE_KEY, {}) || {};
  var dlMeta = read(DL_KEY, {}) || {};
  var speed = read(SPEED_KEY, 1);
  if (SPEEDS.indexOf(Number(speed)) < 0) { speed = 1; }

  function savePositions() { write(STATE_KEY, positions); }
  function saveDl() { write(DL_KEY, dlMeta); }

  function entryFor(url) {
    if (!positions[url]) { positions[url] = { pos: 0, dur: 0, finished: false, at: 0 }; }
    return positions[url];
  }
  function markFinished(url) {
    var e = entryFor(url);
    e.finished = true;
    e.pos = e.dur || e.pos;
    e.at = Date.now();
    savePositions();
  }

  /* ---------- طبقة الصوت: جسر التطبيق أو عنصر صوت في المتصفح ---------- */

  var handlers = {};
  function on(type, fn) { (handlers[type] = handlers[type] || []).push(fn); }
  function fire(type, data) {
    var list = handlers[type] || [];
    for (var i = 0; i < list.length; i++) { try { list[i](data); } catch (e) { /* تجاهل */ } }
  }

  var Native = null;
  try {
    if (window.AzkarAudio && window.AzkarAudio.available && window.AzkarAudio.available()) {
      Native = window.AzkarAudio;
    }
  } catch (e) { Native = null; }

  window.__azkarEvent = function (json) {
    var ev;
    try { ev = JSON.parse(json); } catch (e) { return; }
    if (!ev || !ev.type) { return; }
    if (ev.type === 'state') { fire('state', ev); }
    else if (ev.type === 'ended') { fire('ended', ev); }
    else if (ev.type === 'error') { fire('error', ev); }
    else if (ev.type === 'dlprogress') { fire('dlprogress', ev); }
    else if (ev.type === 'dl') { fire('dl', ev); }
  };

  /* --- مشغّل التطبيق (يبقى شغّالًا بين الصفحات) --- */
  var nativeAudio = {
    kind: 'native',
    state: function () { try { return JSON.parse(Native.state() || '{}'); } catch (e) { return null; } },
    load: function (url, key, title, course, startMs, autoplay) {
      try { Native.load(url, key, title, course, Math.max(0, Math.round(startMs || 0)), !!autoplay); } catch (e) { /* تجاهل */ }
    },
    play: function () { try { Native.play(); } catch (e) { /* تجاهل */ } },
    pause: function () { try { Native.pause(); } catch (e) { /* تجاهل */ } },
    seek: function (ms) { try { Native.seek(Math.max(0, Math.round(ms))); } catch (e) { /* تجاهل */ } },
    setSpeed: function (v) { try { Native.speed(v); } catch (e) { /* تجاهل */ } },
    downloads: function () { try { return JSON.parse(Native.downloads() || '{}'); } catch (e) { return {}; } },
    download: function (url, key) { try { Native.download(url, key); } catch (e) { /* تجاهل */ } },
    remove: function (url) { try { Native.removeDownload(url); } catch (e) { /* تجاهل */ } }
  };

  /* --- مشغّل المتصفح (صفحة الدروس وحدها) --- */
  var webEl = null;
  var webKey = '';
  var webSrc = '';
  var webBlob = null;

  function webAudioEl() {
    if (webEl) { return webEl; }
    webEl = new Audio();
    webEl.preload = 'metadata';
    webEl.addEventListener('play', pushWeb);
    webEl.addEventListener('pause', pushWeb);
    webEl.addEventListener('ended', function () {
      fire('ended', { url: webKey });
      pushWeb();
    });
    webEl.addEventListener('error', function () { fire('error', { url: webKey }); });
    webEl.addEventListener('timeupdate', function () {
      pushWeb();
      var e = entryFor(webKey);
      e.pos = webEl.currentTime * 1000;
      e.dur = (webEl.duration || 0) * 1000;
      if (!e.finished && e.dur > 0 && e.pos >= e.dur - 15000) { e.finished = true; }
      e.at = Date.now();
      savePositions();
      paintRowStates();
    });
    webEl.addEventListener('loadedmetadata', pushWeb);
    return webEl;
  }
  function pushWeb() {
    var playing = !!(webEl && !webEl.paused && !webEl.ended);
    fire('state', {
      type: 'state',
      url: webKey,
      playing: playing,
      pos: webEl ? Math.round((webEl.currentTime || 0) * 1000) : 0,
      dur: webEl ? Math.round((webEl.duration || 0) * 1000) : 0,
      speed: webEl ? webEl.playbackRate : 1,
      backend: 'web'
    });
    if (MS && webEl) {
      MS.playing(playing);
      MS.pos((webEl.currentTime || 0) * 1000, (webEl.duration || 0) * 1000, webEl.playbackRate);
    }
  }

  var CACHE_BASE = 'https://azkar-lessons.invalid/';
  function cachedKey(key) { return CACHE_BASE + encodeURIComponent(key); }

  var webAudio = {
    kind: 'web',
    state: function () {
      return {
        url: webKey,
        playing: !!(webEl && !webEl.paused && !webEl.ended),
        pos: webEl ? Math.round((webEl.currentTime || 0) * 1000) : 0,
        dur: webEl ? Math.round((webEl.duration || 0) * 1000) : 0,
        speed: webEl ? webEl.playbackRate : 1
      };
    },
    load: function (url, key, title, course, startMs, autoplay) {
      var el = webAudioEl();
      var start = Math.max(0, (startMs || 0) / 1000);
      function begin(src) {
        if (MS) { MS.meta(title, course); }
        if (webKey !== key || webSrc !== src) {
          webKey = key;
          webSrc = src;
          if (webBlob) { try { URL.revokeObjectURL(webBlob); } catch (e) { /* تجاهل */ } webBlob = null; }
          el.src = src;
          el.load();
        }
        el.playbackRate = speed;
        if (start > 0.5) {
          el.addEventListener('loadedmetadata', function once() {
            el.removeEventListener('loadedmetadata', once);
            try { el.currentTime = Math.min(start, Math.max(0, (el.duration || start) - 1)); } catch (e) { /* تجاهل */ }
          });
        }
        if (autoplay) {
          var p = el.play();
          if (p && p.catch) {
            p.catch(function () { fire('error', { url: key, message: 'play' }); });
          }
        }
      }
      if (window.caches && dlMeta[key]) {
        window.caches.open(CACHE).then(function (c) { return c.match(cachedKey(key)); }).then(function (hit) {
          if (!hit) { begin(url); return; }
          return hit.blob().then(function (blob) {
            webBlob = URL.createObjectURL(blob);
            begin(webBlob);
          });
        }).catch(function () { begin(url); });
      } else {
        begin(url);
      }
    },
    play: function () { if (webEl) { var p = webEl.play(); if (p && p.catch) { p.catch(function () { }); } } },
    pause: function () { if (webEl) { webEl.pause(); } },
    seek: function (ms) { if (webEl) { try { webEl.currentTime = ms / 1000; } catch (e) { /* تجاهل */ } pushWeb(); } },
    setSpeed: function (v) { if (webEl) { webEl.playbackRate = v; pushWeb(); } },
    downloads: function () { return dlMeta; },
    download: function (url, key) {
      if (!window.caches) { fire('dl', { url: key, failed: true }); return; }
      fetch(url).then(function (res) {
        if (!res.ok) { throw new Error('HTTP ' + res.status); }
        var total = Number(res.headers.get('content-length')) || 0;
        if (!res.body || !res.body.getReader) {
          return res.blob().then(function (bl) { return storeBlob(key, bl); });
        }
        var reader = res.body.getReader();
        var chunks = [];
        var got = 0;
        var pump = function () {
          return reader.read().then(function (r) {
            if (r.done) { return storeBlob(key, new Blob(chunks, { type: 'audio/mpeg' })); }
            chunks.push(r.value);
            got += r.value.length;
            if (total) { fire('dlprogress', { url: key, got: got, total: total }); }
            return pump();
          });
        };
        return pump();
      }).catch(function () { fire('dl', { url: key, failed: true }); });
    },
    remove: function (key) {
      function done() {
        delete dlMeta[key];
        saveDl();
        fire('dl', { url: key, removed: true });
      }
      if (!window.caches) { done(); return; }
      window.caches.open(CACHE).then(function (c) { return c.delete(cachedKey(key)); }).then(done).catch(done);
    }
  };

  function storeBlob(key, blob) {
    return window.caches.open(CACHE).then(function (c) {
      return c.put(cachedKey(key), new Response(blob, {
        headers: { 'Content-Type': 'audio/mpeg', 'Content-Length': String(blob.size) }
      }));
    }).then(function () {
      dlMeta[key] = { size: blob.size, at: Date.now() };
      saveDl();
      fire('dl', { url: key, size: blob.size, done: true });
    });
  }

  /* ---------- شاشة القفل (Media Session) ----------
     من غيرها كروم وسفاري ما بيعرفوش اسم الدرس ولا أزرار التشغيل على شاشة
     الهاتف المقفولة، فالصوت بيكمّل بس التحكّم بيبقى جوه الصفحة. */
  var MS = (function () {
    if (Native) { return null; }                 /* التطبيق بيحطّ إشعاره بنفسه */
    if (!('mediaSession' in navigator)) { return null; }
    var session = navigator.mediaSession;
    var lastPosAt = 0;

    function safe(fn) { try { fn(); } catch (e) { /* متصفح ما بيدعمش */ } }

    return {
      meta: function (title, course) {
        safe(function () {
          session.metadata = new MediaMetadata({
            title: String(title || ''),
            artist: String(course || 'بنيان'),
            album: 'بنيان',
            artwork: [
              { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
              { src: 'icon-512.png', sizes: '512x512', type: 'image/png' }
            ]
          });
        });
      },
      playing: function (on) {
        safe(function () { session.playbackState = on ? 'playing' : 'paused'; });
      },
      /* الموضع بيتحدّث مرة كل ثانية تقريبًا: setPositionState نداء غالي،
         وtimeupdate بينده كل ربع ثانية. */
      pos: function (posMs, durMs, rate) {
        var now = Date.now();
        if (now - lastPosAt < 900) { return; }
        lastPosAt = now;
        if (!(durMs > 0) || !(posMs >= 0)) { return; }
        safe(function () {
          session.setPositionState({
            duration: durMs / 1000,
            playbackRate: rate || 1,
            position: Math.min(posMs, durMs) / 1000
          });
        });
      },
      handlers: function (map) {
        Object.keys(map).forEach(function (name) {
          safe(function () { session.setActionHandler(name, map[name]); });
        });
      }
    };
  })();

  var Engine = Native ? nativeAudio : webAudio;

  /* ---------- قراءة البيانات مع الحفظ ---------- */

  function getJson(url, force, headers) {
    var p = window.caches
      ? window.caches.open(CACHE).then(function (c) { return c.match(url); })
      : Promise.resolve(null);
    return p.then(function (hit) {
      if (hit && !force) {
        return hit.json().then(function (data) {
          return { data: data, fromCache: true, at: hit.headers.get('x-cached-at') || '' };
        }).catch(function () { return null; });
      }
      return fetch(url, { cache: 'no-store', headers: headers || {} }).then(function (res) {
        if (!res.ok) {
          return res.text().then(function (body) {
            var err = new Error('HTTP ' + res.status + ' ' + String(body || '').slice(0, 200));
            err.status = res.status;
            try {
              var j = JSON.parse(body);
              if (j && j.error) { err.code = String(j.error); }
            } catch (e2) { /* رد مش JSON */ }
            throw err;
          }, function () {
            var err = new Error('HTTP ' + res.status);
            err.status = res.status;
            throw err;
          });
        }
        return res.text().then(function (text) {
          var data = JSON.parse(text);
          var at = new Date().toISOString();
          if (window.caches) {
            try {
              window.caches.open(CACHE).then(function (c) {
                return c.put(url, new Response(text, {
                  headers: { 'Content-Type': 'application/json', 'x-cached-at': at }
                }));
              });
            } catch (e) { /* تجاهل */ }
          }
          return { data: data, fromCache: false, at: at };
        });
      }).catch(function (err) {
        if (hit && !(err && err.status >= 400 && err.status < 500)) {
          return hit.json().then(function (data) {
            return { data: data, fromCache: true, failed: true, at: hit.headers.get('x-cached-at') || '' };
          }).catch(function () { throw err; });
        }
        throw err;
      });
    });
  }

  /* ---------- عناصر ---------- */

  var banner = document.getElementById('ls-banner');
  var secCourses = document.getElementById('ls-courses');
  var secCourse = document.getElementById('ls-course');
  var secLesson = document.getElementById('ls-lesson');
  var coursesList = document.getElementById('ls-courses-list');
  var lessonsList = document.getElementById('ls-lessons-list');
  var emptyBox = document.getElementById('ls-empty');
  var emptyTitle = document.getElementById('ls-empty-title');
  var emptyText = document.getElementById('ls-empty-text');
  var retryBtn = document.getElementById('ls-retry');
  var courseTitle = document.getElementById('ls-course-title');
  var courseMeta = document.getElementById('ls-course-meta');
  var noLessons = document.getElementById('ls-no-lessons');
  var cachedBadge = document.getElementById('ls-cached');
  var resumeEl = document.getElementById('ls-resume');
  var resumeTitle = document.getElementById('ls-resume-title');
  var resumeMeta = document.getElementById('ls-resume-meta');
  var toastEl = document.getElementById('toast');

  var lpCourse = document.getElementById('lp-course');
  var lpTitle = document.getElementById('lp-title');
  var lpMeta = document.getElementById('lp-meta');
  var lpCur = document.getElementById('lp-cur');
  var lpDur = document.getElementById('lp-dur');
  var lpRange = document.getElementById('lp-range');
  var lpPlay = document.getElementById('lp-play');
  var lpBack = document.getElementById('lp-back15');
  var lpFwd = document.getElementById('lp-fwd15');
  var lpSpeeds = document.getElementById('lp-speeds');
  var lpDl = document.getElementById('lp-dl');
  var lpSummary = document.getElementById('lp-summary');
  var lpPrev = document.getElementById('lp-prev');
  var lpNext = document.getElementById('lp-next');
  var lpPos = document.getElementById('lp-pos');
  var backLink = document.getElementById('ls-back');

  var toastTimer = null;
  function toast(msg) {
    if (!toastEl) { return; }
    toastEl.textContent = msg;
    toastEl.classList.add('is-shown');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-shown'); }, 2600);
  }

  var indexData = null;
  var courseCache = {};
  var current = { courseId: '', lesson: null, fromCache: false };
  /* آخر حالة شبكة معروفة، عشان شريط «نسخة محفوظة» يفضل ظاهر مع كل تنقّل */
  var lastNet = { fromCache: false, failed: false, at: '' };
  var downloading = {};

  function show(section) {
    secCourses.hidden = section !== 'courses';
    secCourse.hidden = section !== 'course';
    secLesson.hidden = section !== 'lesson';
  }

  var netOffline = false;

  function setBanner(text) {
    if (!banner) { return; }
    if (!text) {
      /* لا نمحو شريط «نسخة محفوظة» إلا لمّا ينجح الاتصال من جديد */
      if (netOffline) { return; }
      banner.hidden = true;
      banner.textContent = '';
      return;
    }
    netOffline = true;
    banner.hidden = false;
    banner.textContent = text;
  }

  function clearOffline() {
    netOffline = false;
    if (!banner) { return; }
    banner.hidden = true;
    banner.textContent = '';
  }

  function offlineBanner(at) {
    var when = '';
    if (at) {
      try { when = ' · ' + T('آخر تحديث {when}', { when: dateText(String(at).slice(0, 10)) }); } catch (e) { when = ''; }
    }
    setBanner(T('لا يوجد اتصال. تُعرض نسخة محفوظة على الجهاز') + when + '.');
  }

  function errorState(kind) {
    emptyBox.hidden = false;
    if (kind === 'server') {
      emptyTitle.textContent = T('تعذّر تحميل الدروس');
      emptyText.textContent = T('الخادم ردّ برد غير متوقّع. جرّب تاني بعد شوية.');
    } else {
      emptyTitle.textContent = T('لا يوجد اتصال');
      emptyText.textContent = T('لم تُحفظ نسخة من الدروس على هذا الجهاز بعد. اتصل بالإنترنت مرة واحدة، وسيُحمَّل المحتوى ويبقى محفوظًا بعد ذلك.');
    }
    coursesList.textContent = '';
  }

  /* ---------- بناء قائمة الدروس من أسماء الملفات ---------- */

  function courseFor(prefix) {
    var p = String(prefix || '').toLowerCase();
    for (var i = 0; i < COURSES.length; i++) {
      if (COURSES[i].prefixes.indexOf(p) >= 0) { return COURSES[i]; }
    }
    return null;
  }

  function buildCatalog(raw) {
    var i;
    var entries = LESSONS_SOURCE.parseList(raw);
    var byCourse = {};
    for (i = 0; i < COURSES.length; i++) { byCourse[COURSES[i].id] = []; }
    for (i = 0; i < entries.length; i++) {
      var e = entries[i];
      if (!e) { continue; }
      var m = String(e.filename || e.id || '').match(FILE_RE);
      var course = courseFor(e.course || (m ? m[1] : ''));
      if (!course) { continue; }                    /* دورة مش معروفة: نتجاهلها بهدوء */
      var n = Number(e.number) || (m ? Number(m[2]) : 0);
      if (!n) { continue; }
      var audio = LESSONS_SOURCE.audioOf(e);
      if (!audio) { continue; }                     /* من غير رابط صوت مفيش درس */
      /* المفتاح بيبدأ بمعرّف الدورة، فأرقام الدروس المتكرّرة بين الدورتين
         ما تتصادمش لا في التحميل ولا في موضع التوقّف */
      byCourse[course.id].push({
        key: course.id + ':' + String(e.id || e.filename || n),
        n: n,
        title: e.title || '',
        audio: audio,
        duration: e.duration || '',
        size: Number(e.size) || 0,
        expiresAt: Number(e.expiresAt) || 0
      });
    }
    var out = [];
    for (i = 0; i < COURSES.length; i++) {
      var c = COURSES[i];
      var list = byCourse[c.id];
      if (!list.length) { continue; }
      list.sort(function (x, y) { return y.n - x.n; });   /* الأحدث فوق */
      out.push({ id: c.id, title: c.title, teacher: c.teacher || '', lessons: list });
    }
    return { courses: out };
  }

  /* يحوّل رد المصدر لكتالوج ويحفظه في الذاكرة */
  function applyCatalog(data) {
    var cat = buildCatalog(data);
    courseCache = {};
    for (var i = 0; i < cat.courses.length; i++) {
      courseCache[cat.courses[i].id] = cat.courses[i];
    }
    indexData = cat;
    publishToBackground(cat);
    return cat;
  }

  /* الوضع العام: الزائر اللي معندوش كود مش مسجّل دخول أصلًا. فزرّ «خروج»
     مالوش معنى، و«تغيير الكود» بيبقى «عندك كود؟» عشان ما يبانش كأن الصفحة
     بتطلب كود. ولو فتح شاشة الكود، لازم يلاقي طريق رجوع للدروس. */
  var publicMode = false;
  function setPublicMode(on) {
    publicMode = !!on;
    var out = document.getElementById('ls-logout');
    if (out) { out.style.display = on ? 'none' : ''; }
    var change = document.getElementById('ls-code-change');
    if (change) {
      var label = on ? 'الإدارة' : 'تغيير الكود';
      change.textContent = T(label);
      change.setAttribute('data-i18n', label);
      if (on) {
        change.style.display = 'none';
        fetch('/api/admin/session', { credentials: 'same-origin' }).then(function (r) {
          if (r.ok) { change.style.display = ''; }
        }).catch(function () { });
      } else {
        change.style.display = '';
      }
    }
    /* دخول كود الدروس بيفضل موجود كزرّ لوحده، عشان اللي معاه كود لدروس
       لسه مقفولة يلاقي طريقه. «الإدارة» بقت للوحة التحكم. */
    var entry = document.getElementById('ls-code-entry');
    if (on) {
      if (!entry) {
        entry = document.createElement('button');
        entry.type = 'button';
        entry.id = 'ls-code-entry';
        entry.className = 'ghost';
        entry.setAttribute('data-i18n', 'كود الدروس');
        entry.textContent = T('كود الدروس');
        entry.addEventListener('click', function () { showCode(false); });
        if (change && change.parentNode) { change.parentNode.insertBefore(entry, change); }
      }
      entry.hidden = false;
    } else if (entry) { entry.hidden = true; }
    var back = document.getElementById('ls-code-back');
    if (on) {
      if (!back) {
        back = document.createElement('button');
        back.type = 'button';
        back.id = 'ls-code-back';
        back.className = 'ghost';
        back.setAttribute('data-i18n', 'رجوع للدروس');
        back.textContent = T('رجوع للدروس');
        back.addEventListener('click', function () {
          var sec = document.getElementById('ls-code');
          if (sec) { sec.hidden = true; }
          show('courses');
        });
        var sec = document.getElementById('ls-code');
        if (sec) { sec.appendChild(back); }
      }
      back.hidden = false;
    } else if (back) { back.hidden = true; }
  }

  /* يترجم خطأ الشبكة لحالة دخول معروفة، أو يرميه لو مش مشكلة دخول */
  function authError(err) {
    var msg = String(err && err.message);
    var code = (err && err.code) || '';
    var status = (err && err.status) || 0;
    var info = { status: status, code: code, msg: msg };
    if (/invalid_session/.test(code) || /invalid_session/.test(msg)) { info.auth = 'missing'; return info; }
    if (/code_bound/.test(code) || /code_bound/.test(msg)) { info.auth = 'bound'; return info; }
    if (/code_revoked/.test(code) || /code_revoked/.test(msg)) { info.auth = 'revoked'; return info; }
    if (/invalid_code/.test(code) || /invalid_code/.test(msg)) { info.auth = 'wrong'; return info; }
    if (/missing_credentials/.test(code) || /missing_credentials/.test(msg)) { info.auth = 'creds'; return info; }
    if (status === 401) { info.auth = 'wrong'; return info; }
    if (status === 400) { info.auth = 'creds'; return info; }
    throw err;
  }

  /* يجيب القائمة من المصدر. بيرجّع auth:'missing' أو 'wrong' لو الكود ناقص أو غلط. */
  function loadCatalog() {
    if (LESSONS_SOURCE.mode === 'api') {
      /* مفيش كود في الصفحة نسأل بيه: بنطلب القائمة، والخادم هو اللي يشوف
         الكوكي ويرد 401 لو مفيش جلسة. */
      return getJson(LESSONS_SOURCE.listUrl(), true, {}).then(function (res) {
        setPublicMode(!!(res.data && res.data.public));
        return { data: applyCatalog(res.data), fromCache: res.fromCache, failed: res.failed, at: res.at };
      }).catch(authError);
    }
    var hasSession = !!LESSONS_SOURCE.session();
    if (!hasSession && !LESSONS_SOURCE.code()) { return Promise.resolve({ auth: 'missing' }); }
    if (!hasSession && !LESSONS_SOURCE.deviceId()) { return Promise.resolve({ auth: 'nodevice' }); }
    return getJson(LESSONS_SOURCE.listUrl(), true, LESSONS_SOURCE.headers()).then(function (res) {
      if (res.data && res.data.session) { LESSONS_SOURCE.setSession(String(res.data.session)); }
      return { data: applyCatalog(res.data), fromCache: res.fromCache, failed: res.failed, at: res.at };
    }).catch(authError);
  }

  /* الشغل في الخلفية (فحص الدروس الجديدة) محتاج يعرف الكود والرابط
     وقائمة اللي اتشاف، فبنحفظهم في التطبيق مرة واحدة بعد كل تحديث للقائمة. */
  function publishToBackground(cat) {
    try {
      if (!window.AzkarAudio || !window.AzkarAudio.saveLessons) { return; }
      var items = [];
      for (var i = 0; i < cat.courses.length; i++) {
        for (var j = 0; j < cat.courses[i].lessons.length; j++) {
          items.push(cat.courses[i].lessons[j].key);
        }
      }
      window.AzkarAudio.saveLessons(JSON.stringify({
        code: LESSONS_SOURCE.code(),
        endpoint: LESSONS_SOURCE.endpoint,
        items: items
      }));
    } catch (e) { /* المتصفح: مفيش جسر */ }
  }

  /* الدرس محتاج رابط جديد؟ (الروابط الموقّعة بتخلص بعد ٣ ساعات) */
  function isStale(l) {
    if (!l) { return true; }
    if (!l.expiresAt) { return false; }
    return (l.expiresAt * 1000) < (Date.now() + 60000);
  }

  function lessonName(l) {
    return l.title || T('الدرس {n}', { n: fmt(l.n) });
  }

  /* حالة الدرس من الموضع المحفوظ: خلص / وقف في النص / لسه ما بدأش */
  function lessonState(l) {
    var e = l ? positions[l.key] : null;
    /* مدّة الدرس اللي في القائمة هي المرجع (المدة المقاسة من الملف ممكن تكون
       أقل لو الملف ناقص أو عيّنة)، والمقاسة بديل لو القائمة مفيهاش مدّة */
    var declared = l ? parseDuration(l.duration) * 1000 : 0;
    var measured = (e && e.dur) ? e.dur : 0;
    var dur = declared > 0 ? declared : measured;
    if (e && e.finished) { return { state: 'done', pos: dur, dur: dur, left: 0 }; }
    var pos = e ? (e.pos || 0) : 0;
    if (pos > 5000) { return { state: 'part', pos: pos, dur: dur, left: Math.max(0, dur - pos) }; }
    return { state: 'new', pos: 0, dur: dur, left: dur };
  }

  function stateText(st) {
    if (st.state === 'done') { return T('خلصت'); }
    if (st.state === 'part') {
      return st.left > 0
        ? T('وقفت عند {t} · باقي {r}', { t: timeText(st.pos / 1000), r: timeText(st.left / 1000) })
        : T('وقفت عند {t}', { t: timeText(st.pos / 1000) });
    }
    return T('لسه ما بدأتش');
  }

  function savePositionsAndPaint() {
    savePositions();
    paintRowStates();
    renderResume();
  }

  /* تعليم الدرس خلص أو إلغاء التعليم، بإيده */
  function toggleDone(key, lesson) {
    var e = entryFor(key);
    if (e.finished) {
      e.finished = false;
      e.pos = 0;
    } else {
      e.finished = true;
      e.dur = e.dur || parseDuration(lesson && lesson.duration) * 1000;
      e.pos = e.dur;
    }
    e.at = Date.now();
    savePositionsAndPaint();
    if (!secCourses.hidden) { renderCourses(lastNet.fromCache, lastNet.failed, lastNet.at); }
    toast(e.finished ? T('اتعلّم كمخلص') : T('اتشال التعليم'));
  }

  /* ---------- الشاشة الأولى ---------- */

  function findCourse(id) {
    if (!indexData || !indexData.courses) { return null; }
    for (var i = 0; i < indexData.courses.length; i++) {
      if (indexData.courses[i].id === id) { return indexData.courses[i]; }
    }
    return null;
  }

  function courseProgress(course) {
    var data = courseCache[course.id];
    var total = 0;
    var finished = 0;
    var started = 0;
    if (data && data.lessons) {
      total = data.lessons.length;
      for (var i = 0; i < data.lessons.length; i++) {
        var e = positions[data.lessons[i].key];
        if (!e) { continue; }
        if (e.finished) { finished++; }
        else if (e.pos > 5000) { started++; }
      }
    }
    return { total: total, finished: finished, started: started };
  }

  /* آخر درس اتفتح في القسم ده ولسه ما خلصش — نفس قاعدة «كمّل من هنا» */
  function lastTouchedInCourse(courseId) {
    var list = lessonsByNumber(courseId);
    var best = null;
    for (var i = 0; i < list.length; i++) {
      var e = positions[list[i].key];
      if (!e || e.finished || !(e.pos > 5000)) { continue; }
      if (!best || (e.at || 0) > (best.e.at || 0)) { best = { lesson: list[i], e: e }; }
    }
    return best ? best.lesson : null;
  }

  function renderCourses(fromCache, failed, at) {
    if (!indexData || !indexData.courses || !indexData.courses.length) {
      coursesList.textContent = '';
      emptyBox.hidden = false;
      emptyTitle.textContent = T('لا توجد دروس بعد');
      emptyText.textContent = T('لسه مفيش دروس مرفوعة على الموقع. ارجع تاني قريبًا.');
      return;
    }
    emptyBox.hidden = true;
    coursesList.textContent = '';
    if (failed) { offlineBanner(at); } else if (!fromCache) { clearOffline(); }

    for (var i = 0; i < indexData.courses.length; i++) {
      var c = indexData.courses[i];
      var a = document.createElement('a');
      a.className = 'course';
      a.href = '#c/' + encodeURIComponent(c.id);

      var body = document.createElement('span');
      body.className = 'course__body';

      var title = document.createElement('span');
      title.className = 'course__title';
      title.textContent = c.title || c.id;
      body.appendChild(title);

      if (c.teacher) {
        var teacher = document.createElement('span');
        teacher.className = 'course__teacher';
        teacher.textContent = c.teacher;
        body.appendChild(teacher);
      }

      var meta = document.createElement('span');
      meta.className = 'course__meta';
      var pr = courseProgress(c);
      var parts = [];
      if (pr.total) {
        parts.push(T('{n} درسًا', { n: fmt(pr.total) }));
        if (pr.finished) {
          parts.push(T('{a} من {b} خلصتهم', { a: fmt(pr.finished), b: fmt(pr.total) }));
        } else if (pr.started) {
          var cur = lastTouchedInCourse(c.id);
          parts.push(cur ? T('بدأت · واقف عند الدرس {n}', { n: fmt(cur.n) }) : T('بدأت'));
        } else {
          parts.push(T('لسه ما بدأتش'));
        }
      } else {
        parts.push(T('اضغط لعرض الدروس'));
      }
      meta.textContent = parts.join(' · ');
      body.appendChild(meta);

      a.appendChild(body);
      var chev = document.createElement('span');
      chev.className = 'course__chev';
      chev.setAttribute('aria-hidden', 'true');
      chev.textContent = '›';
      a.appendChild(chev);
      coursesList.appendChild(a);
    }
    renderResume();
  }

  /* ---------- الشاشة الثانية ---------- */

  function sortedLessons(data) {
    var list = (data.lessons || []).slice();
    list.sort(function (a, b) {
      var da = a.date || '';
      var db = b.date || '';
      if (da !== db) { return da < db ? 1 : -1; }
      return (b.n || 0) - (a.n || 0);
    });
    return list;
  }

  /* دروس القسم بترتيب أرقامها (١، ٢، ٣) — للعدّ وللموضع جوه القسم */
  function lessonsByNumber(courseId) {
    var data = courseCache[courseId] || { lessons: [] };
    return (data.lessons || []).slice().sort(function (a, b) {
      return (Number(a.n) || 0) - (Number(b.n) || 0);
    });
  }

  function paintRowStates() {
    var rows = lessonsList.querySelectorAll('.lrow');
    for (var i = 0; i < rows.length; i++) {
      var row = rows[i];
      var url = row.getAttribute('data-url');
      var bar = row.querySelector('.lrow__bar');
      var meta = row.querySelector('.lrow__meta');
      var chip = row.querySelector('.lrow__state');
      var btn = row.querySelector('.lrow__done');
      if (!bar || !meta) { continue; }
      var base = row.getAttribute('data-meta') || '';
      var st = lessonState({ key: url, duration: row.getAttribute('data-dur') || '' });
      function withBase(extra) { return base ? base + ' · ' + extra : extra; }
      if (st.state === 'done') {
        bar.style.width = '100%';
        bar.parentNode.hidden = false;
      } else if (st.state === 'part' && st.dur > 0) {
        bar.style.width = Math.min(100, Math.round((st.pos / st.dur) * 100)) + '%';
        bar.parentNode.hidden = false;
      } else {
        bar.parentNode.hidden = true;
      }
      var extra = '';
      if (st.state === 'part' && st.left > 0) { extra = T('باقي {r}', { r: timeText(st.left / 1000) }); }
      meta.textContent = extra ? withBase(extra) : base;
      if (chip) {
        chip.textContent = st.state === 'done' ? T('خلصت') : (st.state === 'part' ? T('في النص') : T('لسه'));
        chip.setAttribute('data-state', st.state);
        chip.hidden = false;
      }
      if (btn) {
        btn.setAttribute('aria-pressed', st.state === 'done' ? 'true' : 'false');
        btn.setAttribute('aria-label', st.state === 'done' ? T('إلغاء التعليم') : T('علّم كمخلص'));
        btn.classList.toggle('is-on', st.state === 'done');
      }
    }
  }

  /* «كمّل من هنا»: آخر درس سمع منه ولسه ما خلصوش */
  function lastTouched() {
    if (!indexData || !indexData.courses) { return null; }
    var best = null;
    for (var i = 0; i < indexData.courses.length; i++) {
      var c = indexData.courses[i];
      var data = courseCache[c.id];
      var list = data && data.lessons ? data.lessons : [];
      for (var j = 0; j < list.length; j++) {
        var l = list[j];
        var e = positions[l.key];
        if (!e || e.finished || !(e.pos > 5000)) { continue; }
        if (!best || (e.at || 0) > (best.e.at || 0)) {
          best = { lesson: l, course: c, e: e };
        }
      }
    }
    return best;
  }

  function renderResume() {
    if (!resumeEl) { return; }
    var hit = lastTouched();
    if (!hit || secCourses.hidden) {
      resumeEl.hidden = true;
      return;
    }
    var st = lessonState(hit.lesson);
    resumeEl.hidden = false;
    resumeEl.setAttribute('href', '#l/' + encodeURIComponent(hit.course.id) + '/' + hit.lesson.n);
    resumeTitle.textContent = lessonName(hit.lesson);
    resumeMeta.textContent = (hit.course.title || '') + ' · ' +
      T('باقي {r}', { r: timeText(st.left / 1000) }) + ' · ' +
      T('وقفت عند {t}', { t: timeText(st.pos / 1000) });
  }

  function renderCourse(id, fromCache, failed, at) {
    var course = findCourse(id);
    if (!course) { location.hash = ''; return; }
    var data = courseCache[id];
    courseTitle.textContent = course.title || id;
    var metaParts = [];
    if (course.teacher) { metaParts.push(course.teacher); }
    if (data && data.lessons) { metaParts.push(T('{n} درسًا', { n: fmt(data.lessons.length) })); }
    courseMeta.textContent = metaParts.join(' · ');
    if (failed) { offlineBanner(at); } else if (!fromCache) { clearOffline(); }

    lessonsList.textContent = '';
    if (!data || !data.lessons || !data.lessons.length) {
      noLessons.hidden = false;
      return;
    }
    noLessons.hidden = true;
    var list = sortedLessons(data);
    for (var i = 0; i < list.length; i++) {
      var l = list[i];
      var row = document.createElement('div');
      row.className = 'lrow';
      row.setAttribute('data-url', l.key || '');
      var base = [];
      if (l.size) { base.push(sizeText(l.size)); }
      if (l.date) { base.push(dateText(l.date)); }
      if (l.duration) { base.push(durText(l.duration)); }
      row.setAttribute('data-meta', base.join(' · '));
      row.setAttribute('data-dur', l.duration || '');

      var a = document.createElement('a');
      a.className = 'lrow__link';
      a.href = '#l/' + encodeURIComponent(id) + '/' + l.n;

      var num = document.createElement('span');
      num.className = 'lrow__n';
      num.textContent = fmt(l.n);

      var body = document.createElement('span');
      body.className = 'lrow__body';

      var title = document.createElement('span');
      title.className = 'lrow__title';
      title.textContent = lessonName(l);
      body.appendChild(title);

      var metaEl = document.createElement('span');
      metaEl.className = 'lrow__meta';
      metaEl.textContent = base.join(' · ');
      body.appendChild(metaEl);

      var chip = document.createElement('span');
      chip.className = 'lrow__state';
      chip.hidden = true;
      body.appendChild(chip);

      var track = document.createElement('span');
      track.className = 'lrow__track';
      track.hidden = true;
      var bar = document.createElement('span');
      bar.className = 'lrow__bar';
      track.appendChild(bar);
      body.appendChild(track);

      a.appendChild(num);
      a.appendChild(body);

      if (isDownloaded(l.key)) {
        var flag = document.createElement('span');
        flag.className = 'lrow__flag';
        flag.textContent = T('محمّل');
        a.appendChild(flag);
      }

      row.appendChild(a);

      var doneBtn = document.createElement('button');
      doneBtn.type = 'button';
      doneBtn.className = 'lrow__done';
      doneBtn.textContent = '✓';
      doneBtn.setAttribute('aria-pressed', 'false');
      (function (lesson) {
        doneBtn.addEventListener('click', function (ev) {
          ev.preventDefault();
          ev.stopPropagation();
          toggleDone(lesson.key, lesson);
        });
      })(l);
      row.appendChild(doneBtn);

      if (isDownloaded(l.key)) {
        var del = document.createElement('button');
        del.type = 'button';
        del.className = 'lrow__del';
        del.textContent = T('حذف');
        del.setAttribute('aria-label', T('حذف التحميل'));
        (function (url) {
          del.addEventListener('click', function () { Engine.remove(url); });
        })(l.key);
        row.appendChild(del);
      }
      lessonsList.appendChild(row);
    }
    paintRowStates();
  }

  /* ---------- الشاشة الثالثة ---------- */

  function findLesson(courseId, n) {
    var data = courseCache[courseId];
    if (!data || !data.lessons) { return null; }
    for (var i = 0; i < data.lessons.length; i++) {
      if (Number(data.lessons[i].n) === Number(n)) { return data.lessons[i]; }
    }
    return null;
  }

  /* الدرس اللي بعده / اللي قبله بالترتيب، حتى لو الأرقام فيها فجوة */
  function neighborUp(courseId, n) {
    var all = sortedLessons(courseCache[courseId] || { lessons: [] });
    var best = null;
    for (var i = 0; i < all.length; i++) {
      var x = Number(all[i].n);
      if (x > Number(n) && (!best || x < Number(best.n))) { best = all[i]; }
    }
    return best;
  }
  function neighborDown(courseId, n) {
    var all = sortedLessons(courseCache[courseId] || { lessons: [] });
    var best = null;
    for (var i = 0; i < all.length; i++) {
      var x = Number(all[i].n);
      if (x < Number(n) && (!best || x > Number(best.n))) { best = all[i]; }
    }
    return best;
  }

  function paintSpeeds() {
    lpSpeeds.textContent = '';
    for (var i = 0; i < SPEEDS.length; i++) {
      (function (v) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'lp__chip' + (Number(speed) === v ? ' is-on' : '');
        b.textContent = np(v) + '×';
        b.addEventListener('click', function () {
          speed = v;
          write(SPEED_KEY, v);
          Engine.setSpeed(v);
          paintSpeeds();
        });
        lpSpeeds.appendChild(b);
      })(SPEEDS[i]);
    }
  }

  function paintDownloadButton(url) {
    if (!url) { lpDl.hidden = true; return; }
    lpDl.hidden = false;
    var p = downloading[url];
    if (p != null) {
      lpDl.disabled = true;
      lpDl.textContent = T('{p}٪', { p: fmt(Math.round(p * 100)) });
      return;
    }
    if (isDownloaded(url)) {
      lpDl.disabled = true;
      lpDl.textContent = T('محمّل ✓');
      return;
    }
    lpDl.disabled = false;
    lpDl.textContent = T('تحميل');
  }

  /* لما «التالي» على شاشة القفل يتضغط، بنروح للدرس اللي بعده ونشغّله.
     العلم ده بيوصّل الطلب من الراوتر (تغيير الهاش) لحد التشغيل. */
  var autoplayNext = false;

  function renderLesson(courseId, n, fromCache, failed, at) {
    var course = findCourse(courseId);
    var lesson = findLesson(courseId, n);
    if (!course || !lesson) { location.hash = '#c/' + encodeURIComponent(courseId); return; }
    current.courseId = courseId;
    current.lesson = lesson;

    lpCourse.textContent = (course.title || '') + ' · ' + T('الدرس {n}', { n: fmt(lesson.n) });
    lpTitle.textContent = lessonName(lesson);
    var meta = [];
    if (lesson.date) { meta.push(dateText(lesson.date)); }
    if (lesson.duration) { meta.push(T('المدة {d}', { d: durText(lesson.duration) })); }
    lpMeta.textContent = meta.join(' · ');

    if (lesson.summary) { lpSummary.hidden = false; lpSummary.textContent = lesson.summary; }
    else { lpSummary.hidden = true; lpSummary.textContent = ''; }

    backLink.setAttribute('href', '#c/' + encodeURIComponent(courseId));

    /* الترتيب هنا لازم يكون بالرقم (١، ٢، ٣)، مش ترتيب العرض اللي بيبدأ
       بالأحدث — وإلا «الأول» يطلع «٣ من ٣». */
    var all = lessonsByNumber(courseId);
    var index = -1;
    for (var i = 0; i < all.length; i++) { if (Number(all[i].n) === Number(lesson.n)) { index = i; } }
    lpPos.textContent = T('الدرس {a} من {b}', { a: fmt(index >= 0 ? index + 1 : lesson.n), b: fmt((courseCache[courseId].lessons || []).length) });
    lpPrev.disabled = !neighborDown(courseId, lesson.n);
    lpNext.disabled = !neighborUp(courseId, lesson.n);

    if (failed) { offlineBanner(at); cachedBadge.hidden = false; }
    else if (!fromCache) { clearOffline(); cachedBadge.hidden = true; }

    paintSpeeds();
    paintDownloadButton(lesson.key);

    /* التشغيل: إن كان نفس الدرس يعمل الآن، نكمل من حالته */
    var st = Engine.state();
    var same = st && st.url === lesson.key;
    if (!same) {
      var e = entryFor(lesson.key);
      var start = (e.finished || !e.pos || (e.dur && e.pos >= e.dur - 5000)) ? 0 : e.pos;
      if (e.finished) { e.finished = false; e.pos = 0; savePositions(); }
      Engine.load(lesson.audio, lesson.key, lessonName(lesson), course.title || '', start, autoplayNext);
      Engine.setSpeed(Number(speed));
      updatePlayer({ pos: start, dur: parseDuration(lesson.duration) * 1000, playing: false });
    } else {
      updatePlayer(st);
      if (autoplayNext) { Engine.play(); }
    }
    autoplayNext = false;
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  var lastState = null;

  function updatePlayer(st) {
    if (!st) { return; }
    lastState = st;
    var dur = st.dur || 0;
    var pos = st.pos || 0;
    if (!dur && current.lesson) { dur = parseDuration(current.lesson.duration) * 1000; }
    lpCur.textContent = timeText(pos / 1000);
    lpDur.textContent = timeText(dur / 1000);
    if (document.activeElement !== lpRange && dur > 0) {
      lpRange.value = String(Math.min(1000, Math.round((pos / dur) * 1000)));
    }
    lpPlay.textContent = st.playing ? '❚❚' : '▶';
    lpPlay.classList.toggle('is-playing', !!st.playing);
    lpPlay.setAttribute('aria-label', st.playing ? T('إيقاف مؤقت') : T('تشغيل'));
  }

  function isDownloaded(url) {
    if (!url) { return false; }
    var map = Engine.downloads();
    return !!map[url];
  }

  /* ---------- الأحداث ---------- */

  on('state', function (st) {
    if (secLesson.hidden) { return; }
    updatePlayer(st);
    if (st && st.url) {
      var e = entryFor(st.url);
      e.pos = st.pos || e.pos;
      e.dur = st.dur || e.dur;
      if (!e.finished && e.dur > 0 && e.pos >= e.dur - 15000) { e.finished = true; }
      e.at = Date.now();
      savePositions();
    }
  });

  on('ended', function (ev) {
    if (!ev || !ev.url) { return; }
    markFinished(ev.url);
    if (secLesson.hidden) { return; }
    paintRowStates();
    var course = current.courseId;
    var lesson = current.lesson;
    var up = course && lesson ? neighborUp(course, lesson.n) : null;
    if (up) { location.hash = '#l/' + encodeURIComponent(course) + '/' + up.n; }
  });

  var retriedOnce = false;
  on('error', function () {
    var l = current.lesson;
    if (l && !retriedOnce) {
      retriedOnce = true;
      refresh(false).then(function (ok) {
        var fresh = ok ? findLesson(current.courseId, l.n) : null;
        if (fresh && fresh.audio && fresh.key === l.key && fresh.audio !== l.audio) {
          current.lesson = fresh;
          var pos = entryFor(fresh.key).pos || 0;
          Engine.load(fresh.audio, fresh.key, lessonName(fresh), courseTitleOf(current.courseId), pos, false);
        } else {
          toast(T('تعذّر تشغيل الدرس. تأكّد من الاتصال أو حمّل الدرس.'));
        }
      }).catch(function () {
        toast(T('تعذّر تشغيل الدرس. تأكّد من الاتصال أو حمّل الدرس.'));
      });
      return;
    }
    toast(T('تعذّر تشغيل الدرس. تأكّد من الاتصال أو حمّل الدرس.'));
  });

  on('dlprogress', function (ev) {
    if (!ev || !ev.url) { return; }
    var ratio = ev.total ? Math.min(0.99, ev.got / ev.total) : 0;
    downloading[ev.url] = ratio;
    if (current.lesson && current.lesson.key === ev.url) { paintDownloadButton(ev.url); }
  });

  on('dl', function (ev) {
    if (!ev || !ev.url) { return; }
    delete downloading[ev.url];
    if (ev.failed) { toast(T('تعذّر التحميل. تحقّق من الاتصال.')); }
    else if (ev.removed) { toast(T('حُذف التحميل')); }
    else { toast(T('حُمّل الدرس')); }
    if (current.lesson && current.lesson.key === ev.url) { paintDownloadButton(ev.url); }
    if (!secCourse.hidden && current.courseId) {
      renderCourse(current.courseId, lastNet.fromCache, lastNet.failed, lastNet.at);
    }
  });

  /* يشغّل الدرس، ويجيب رابط جديد لو الرابط الموقّع خلص */
  function playCurrent() {
    var l = current.lesson;
    if (!l) { return; }
    var st = Engine.state() || {};
    if (st && st.playing) { Engine.pause(); return; }
    retriedOnce = false;
    if (!isStale(l)) { Engine.play(); return; }
    refresh(false).then(function (ok) {
      if (!ok) { return; }
      var fresh = findLesson(current.courseId, l.n);
      if (!fresh || !fresh.audio) { toast(T('تعذّر تشغيل الدرس. تأكّد من الاتصال أو حمّل الدرس.')); return; }
      current.lesson = fresh;
      var pos = entryFor(fresh.key).pos || 0;
      Engine.load(fresh.audio, fresh.key, lessonName(fresh), courseTitleOf(current.courseId), pos, true);
      updatePlayer({ url: fresh.key, pos: pos, dur: parseDuration(fresh.duration) * 1000, playing: true });
    });
  }

  function courseTitleOf(id) {
    var c = findCourse(id);
    return c ? (c.title || '') : '';
  }

  lpPlay.addEventListener('click', function () { playCurrent(); });
  function seekBy(ms) {
    var st = Engine.state() || { pos: 0, dur: 0 };
    var target = Math.max(0, (st.pos || 0) + ms);
    if (st.dur && target > st.dur - 1000) { target = st.dur - 1000; }
    Engine.seek(target);
  }

  /* التنقّل بين الدروس من شاشة القفل */
  function stepLesson(dir) {
    if (!current.lesson) { return; }
    var t = dir > 0
      ? neighborUp(current.courseId, current.lesson.n)
      : neighborDown(current.courseId, current.lesson.n);
    if (!t) { return; }
    autoplayNext = true;
    location.hash = '#l/' + encodeURIComponent(current.courseId) + '/' + t.n;
  }

  if (MS) {
    MS.handlers({
      play: function () {
        var st = Engine.state() || {};
        if (!st.playing) { playCurrent(); }
      },
      pause: function () { Engine.pause(); },
      seekbackward: function (d) { seekBy(-((d && d.seekOffset) || 15) * 1000); },
      seekforward: function (d) { seekBy(((d && d.seekOffset) || 15) * 1000); },
      seekto: function (d) {
        if (d && typeof d.seekTime === 'number') { Engine.seek(d.seekTime * 1000); }
      },
      previoustrack: function () { stepLesson(-1); },
      nexttrack: function () { stepLesson(1); }
    });
  }

  lpBack.addEventListener('click', function () { seekBy(-15000); });
  lpFwd.addEventListener('click', function () { seekBy(15000); });
  lpRange.addEventListener('input', function () {
    var dur = (lastState && lastState.dur) || parseDuration(current.lesson && current.lesson.duration) * 1000;
    if (dur) { lpCur.textContent = timeText((Number(lpRange.value) / 1000) * dur / 1000); }
  });
  lpRange.addEventListener('change', function () {
    var dur = (lastState && lastState.dur) || parseDuration(current.lesson && current.lesson.duration) * 1000;
    if (dur) { Engine.seek((Number(lpRange.value) / 1000) * dur); }
  });
  lpDl.addEventListener('click', function () {
    var l = current.lesson;
    if (!l) { return; }
    function go(target) {
      downloading[target.key] = 0;
      paintDownloadButton(target.key);
      Engine.download(target.audio, target.key);
    }
    if (!isStale(l)) { go(l); return; }
    refresh(false).then(function (ok) {
      if (!ok) { return; }
      var fresh = findLesson(current.courseId, l.n);
      if (fresh && fresh.audio) { current.lesson = fresh; go(fresh); }
      else { toast(T('تعذّر التحميل. تحقّق من الاتصال.')); }
    });
  });
  lpPrev.addEventListener('click', function () {
    if (!current.lesson) { return; }
    var t = neighborDown(current.courseId, current.lesson.n);
    if (t) { location.hash = '#l/' + encodeURIComponent(current.courseId) + '/' + t.n; }
  });
  lpNext.addEventListener('click', function () {
    if (!current.lesson) { return; }
    var t = neighborUp(current.courseId, current.lesson.n);
    if (t) { location.hash = '#l/' + encodeURIComponent(current.courseId) + '/' + t.n; }
  });

  document.getElementById('ls-refresh').addEventListener('click', function () { refresh(true); });
  document.getElementById('ls-refresh-2').addEventListener('click', function () { refresh(true); });
  retryBtn.addEventListener('click', function () { refresh(true); });

  function refresh(force) {
    return loadCatalog().then(function (res) {
      if (res.auth) { showCode(res.auth, res); return false; }
      if (res.failed) {
        offlineBanner(res.at);
        toast(T('تعذّر التحديث. تحقّق من الاتصال.'));
        return false;
      }
      lastNet = { fromCache: false, failed: false, at: '' };
      clearOffline();
      route();
      if (force) { toast(T('حُدِّثت الدروس')); }
      return true;
    }).catch(function () {
      toast(T('تعذّر التحديث. تحقّق من الاتصال.'));
      return false;
    });
  }

  /* ---------- شاشة الكود ---------- */

  var secCode = document.getElementById('ls-code');
  var codeInput = document.getElementById('code-input');
  var codeSave = document.getElementById('code-save');
  var codeErr = document.getElementById('code-err');
  var codeChange = document.getElementById('ls-code-change');
  var diagEl = document.getElementById('code-diag');

  function showCode(wrong, info) {
    secCourses.hidden = true;
    secCourse.hidden = true;
    secLesson.hidden = true;
    secCode.hidden = false;
    codeErr.hidden = !(wrong === 'wrong' || wrong === 'bound' || wrong === 'revoked' || wrong === 'nodevice' || wrong === 'creds');
    codeErr.textContent = wrong === 'bound'
      ? T('الكود ده مربوط بجهاز تاني. اطلب من اللي بعتلك التطبيق كود جديد.')
      : (wrong === 'revoked'
        ? T('الكود ده اتلغى. اطلب كود جديد.')
        : (wrong === 'creds'
          ? T('الخادم رفض الطلب: بيانات الكود أو الجهاز ناقصة (400). خُد سكرين شوت للشاشة دي وابعتها.')
          : (wrong === 'nodevice'
            ? T('تعذّر قراءة معرّف الجهاز. اقفل التطبيق وافتحه تاني، ولو المشكلة فضلت كلّم اللي بعتلك التطبيق.')
            : (wrong === 'wrong' ? T('الكود غير صحيح. جرّب تاني.') : ''))));
    /* سطر التشخيص للفشل الحقيقي بس، مش لزائر لسه ما دخلش */
    var diagWorthy = wrong === 'wrong' || wrong === 'bound' || wrong === 'revoked' || wrong === 'creds' || wrong === 'nodevice';
    showDiag(diagWorthy ? info : null);
    if (!codeInput.value) { codeInput.value = LESSONS_SOURCE.code(); }
    /* زر الخروج في شاشة الكود يظهر بس لو داخل فعلًا (جاي من «تغيير الكود»)،
       مش لمّا الشاشة تظهر بسبب كود غلط أو جلسة خلصت. */
    if (codeOutBtn) { codeOutBtn.hidden = !!wrong || publicMode; }
    try { codeInput.focus(); } catch (e) { /* تجاهل */ }
  }

  /* تفاصيل الفشل: الشاشة تعرض الرسالة العربية وحدها، والتفاصيل الخام
     (HTTP 401 · invalid_code | device web-…) تروح لوحدة التحكم بس. الطالب ما
     يقدرش يعمل بيها حاجة، وكانت بتظهر له كأنها عطل في الموقع. اللي محتاج
     التفاصيل يفتح وحدة التحكم أو يبعت سكرين شوت. */
  function showDiag(info) {
    if (diagEl) { diagEl.textContent = ''; diagEl.hidden = true; }
    if (!info) { return; }
    var parts = [];
    if (info && info.status) { parts.push('HTTP ' + info.status + (info.code ? ' · ' + info.code : '')); }
    else if (info && info.net) { parts.push(info.net); }
    var dev = '';
    try { dev = String(LESSONS_SOURCE.deviceId() || ''); } catch (e) { dev = ''; }
    if (dev) { parts.push('device ' + dev.slice(0, 8) + '…'); }
    if (!parts.length) { return; }
    try { console.info('[lessons] ' + parts.join('   |   ')); } catch (e) { /* تجاهل */ }
  }

  /* الكود ممكن يتكتب بشرطات أو مسافات: لو الخادم رفضه بنحاول تاني من غيرهم */
  function stripCode(v) { return String(v || '').replace(/[\s\-_.]/g, ''); }

  function submitCode() {
    var typed = String(codeInput.value || '').trim();
    if (!typed) { codeErr.hidden = false; codeErr.textContent = T('اكتب الكود الأول.'); return; }
    var attempts = [typed];
    var bare = stripCode(typed);
    if (bare && bare !== typed) { attempts.push(bare); }
    codeSave.disabled = true;
    codeSave.textContent = T('جارٍ التحقق…');
    if (LESSONS_SOURCE.mode === 'api') { return submitCodeApi(attempts, 0); }
    function tryAt(i) {
      LESSONS_SOURCE.setCode(attempts[i]);
      return loadCatalog().then(function (res) {
        if (!res.auth) {
          codeSave.disabled = false;
          codeSave.textContent = T('دخول');
          secCode.hidden = true;
          codeErr.hidden = true;
          if (diagEl) { diagEl.hidden = true; }
          startScreens(res);
          return;
        }
        if (res.auth === 'wrong' && i + 1 < attempts.length) { return tryAt(i + 1); }
        codeSave.disabled = false;
        codeSave.textContent = T('دخول');
        if (res.auth === 'wrong') { LESSONS_SOURCE.setCode(''); LESSONS_SOURCE.setSession(''); }
        showCode(res.auth, res);
      });
    }
    tryAt(0).catch(function (err) {
      codeSave.disabled = false;
      codeSave.textContent = T('دخول');
      codeErr.hidden = false;
      codeErr.textContent = T('تعذّر الاتصال. تحقّق من الشبكة وجرّب تاني.');
      showDiag({ net: (err && err.status) ? ('HTTP ' + err.status) : 'network error' });
    });
  }

  /* دخول وضع api: الكود بيروح للخادم مرة واحدة، وهو اللي بيحطّ الكوكي.
     الصفحة ما بتحتفظش بالكود ولا بتقدر تقراه بعد كده. */
  function submitCodeApi(attempts, i) {
    return LESSONS_SOURCE.login(attempts[i]).then(function (res) {
      codeSave.disabled = false;
      codeSave.textContent = T('دخول');
      secCode.hidden = true;
      codeErr.hidden = true;
      if (diagEl) { diagEl.hidden = true; }
      codeInput.value = '';
      startScreens({
        data: applyCatalog({ lessons: res.lessons || [] }),
        fromCache: false,
        failed: false,
        at: ''
      });
    }).catch(function (err) {
      var info = null;
      try { info = authError(err); } catch (e) { info = null; }
      if (info && info.auth === 'wrong' && i + 1 < attempts.length) { return submitCodeApi(attempts, i + 1); }
      codeSave.disabled = false;
      codeSave.textContent = T('دخول');
      if (!info || !info.auth) {
        codeErr.hidden = false;
        codeErr.textContent = T('تعذّر الاتصال. تحقّق من الشبكة وجرّب تاني.');
        showDiag({ net: (err && err.status) ? ('HTTP ' + err.status) : 'network error' });
        return;
      }
      showCode(info.auth, info);
    });
  }

  /* خروج: بيمسح الجلسة من الخادم (الكوكي HttpOnly) ويرجّع شاشة الكود
     فاضية. الكتالوج المحفوظ بيتشال، والتحميلات اللي المستخدم عملها بتفضل. */
  function doLogout(btn) {
    if (btn) { btn.disabled = true; }
    function finish() {
      if (btn) { btn.disabled = false; }
      try {
        if (window.caches) {
          window.caches.open(CACHE).then(function (c) { return c.delete(LESSONS_SOURCE.listUrl()); }).catch(function () { });
        }
      } catch (e) { /* تجاهل */ }
      indexData = null;
      courseCache = {};
      lastNet = { fromCache: false, failed: false, at: '' };
      codeInput.value = '';
      /* بعد الخروج: الزائر اللي مالوش كود ما ينفعش يتساب على شاشة كود.
         بنسأل الخادم تاني؛ لو الدروس مفتوحة للزوار بنرجّعه للكتالوج،
         ولو مقفولة بنعرض شاشة الكود زي ما كانت بالظبط. */
      loadCatalog().then(function (res) {
        if (res.auth) { showCode(false); } else { startScreens(res); }
        toast(T('خرجت'));
      }).catch(function () {
        showCode(false);
        toast(T('خرجت'));
      });
    }
    if (LESSONS_SOURCE.mode === 'api') {
      LESSONS_SOURCE.logout().then(function (ok) {
        if (ok) { finish(); return; }
        /* من غير نت الخادم ما يقدرش يمسح الكوكي، فما نقولش للمستخدم إنه خرج */
        if (btn) { btn.disabled = false; }
        toast(T('تعذّر الاتصال. تحقّق من الشبكة وجرّب تاني.'));
      });
      return;
    }
    /* وضع قديم: الكود على الجهاز نفسه، فالخروج بيمسحه من التخزين والكوكي */
    LESSONS_SOURCE.setCode('');
    LESSONS_SOURCE.setSession('');
    try { document.cookie = COOKIE_NAME + '=; Max-Age=0; Path=/; SameSite=Lax'; } catch (e) { /* تجاهل */ }
    finish();
  }

  codeSave.addEventListener('click', submitCode);
  codeInput.addEventListener('keydown', function (ev) {
    if (ev.key === 'Enter') { ev.preventDefault(); submitCode(); }
  });
  if (codeChange) {
    codeChange.addEventListener('click', function () {
      /* في الوضع العام الزرّ بقى «الإدارة» وبيودّي للوحة التحكم.
         في الوضع المقفول بيرجّع شاشة الكود زي الأول. */
      if (publicMode) { window.location.href = 'admin'; return; }
      showCode(false);
    });
  }
  var logoutBtn = document.getElementById('ls-logout');
  var codeOutBtn = document.getElementById('code-out');
  if (logoutBtn) { logoutBtn.addEventListener('click', function () { doLogout(logoutBtn); }); }
  if (codeOutBtn) { codeOutBtn.addEventListener('click', function () { doLogout(codeOutBtn); }); }

  /* ---------- التوجيه ---------- */

  function route() {
    if (!secCode.hidden) { return; }
    var hash = (location.hash || '').replace(/^#/, '');
    var m = hash.match(/^c\/([^/]+)$/);
    var l = hash.match(/^l\/([^/]+)\/(\d+)$/);

    if (l) {
      var id = decodeURIComponent(l[1]);
      var n = Number(l[2]);
      show('lesson');
      ensureCourse(id, function () { renderLesson(id, n, lastNet.fromCache, lastNet.failed, lastNet.at); });
      return;
    }
    if (m) {
      var cid = decodeURIComponent(m[1]);
      show('course');
      ensureCourse(cid, function () { renderCourse(cid, lastNet.fromCache, lastNet.failed, lastNet.at); });
      return;
    }
    show('courses');
    if (indexData) { renderCourses(lastNet.fromCache, lastNet.failed, lastNet.at); }
  }

  function ensureCourse(id, done) {
    if (findCourse(id)) { done(); return; }
    show('courses');
  }

  window.addEventListener('hashchange', route);

  /* ---------- السحب للتحديث ---------- */

  var pullEl = document.getElementById('ls-pull');
  var pullStart = 0;
  var pulling = false;

  function setPull(text, on) {
    if (!pullEl) { return; }
    pullEl.textContent = text;
    pullEl.hidden = !on;
  }

  document.addEventListener('touchstart', function (ev) {
    if (secCode.hidden === false) { return; }
    if (window.scrollY > 4) { return; }
    if (!ev.touches || ev.touches.length !== 1) { return; }
    pullStart = ev.touches[0].clientY;
    pulling = true;
  }, { passive: true });

  document.addEventListener('touchmove', function (ev) {
    if (!pulling || !ev.touches || ev.touches.length !== 1) { return; }
    var dy = ev.touches[0].clientY - pullStart;
    if (dy > 24 && window.scrollY <= 4) {
      setPull(dy > 90 ? T('أفلت للتحديث') : T('اسحب للتحديث'), true);
    }
  }, { passive: true });

  document.addEventListener('touchend', function (ev) {
    if (!pulling) { return; }
    pulling = false;
    var y = ev.changedTouches && ev.changedTouches[0] ? ev.changedTouches[0].clientY : pullStart;
    var dy = y - pullStart;
    setPull('', false);
    if (dy > 90) {
      setPull(T('جارٍ التحديث…'), true);
      refresh(true).then(function () { setPull('', false); });
    }
  }, { passive: true });

  /* ---------- البداية ---------- */

  function startScreens(res) {
    lastNet = { fromCache: !!res.fromCache, failed: !!res.failed, at: res.at || '' };
    if (res.failed) { offlineBanner(res.at); }
    show('courses');
    renderCourses(res.fromCache, res.failed, res.at);
    route();
    if (res.failed) { return; }
    /* تحديث في الخلفية: الدروس الجديدة تظهر بلا تدخّل */
    loadCatalog().then(function (fresh) {
      if (fresh.auth || fresh.failed) { return; }
      clearOffline();
      if (JSON.stringify(fresh.data) !== JSON.stringify(indexData)) {
        route();
        toast(T('وصلت دروس جديدة'));
      }
    }).catch(function () { /* لا اتصال: نبقى على المحفوظ */ });
  }

  paintSpeeds();
  migrateLegacy().then(function () { return loadCatalog(); }).then(function (res) {
    if (res.auth) {
      /* كود اتلغى أو بقى غلط: ما ينفعش نفضل نجرّبه كل مرة */
      if (res.auth === 'wrong') { LESSONS_SOURCE.setCode(''); LESSONS_SOURCE.setSession(''); }
      showCode(res.auth, res);
      return;
    }
    startScreens(res);
  }).catch(function (err) {
    if (LESSONS_SOURCE.mode !== 'api' && !LESSONS_SOURCE.code()) { showCode(false); return; }
    show('courses');
    errorState(serverish(err) ? 'server' : 'network');
    clearOffline();
  });

  /* رد غير متوقّع من الخادم (٥٠٠ أو JSON مكسور) مش نفس «مفيش إنترنت» */
  function serverish(err) {
    var m = String(err && err.message);
    return /HTTP 5|JSON|Unexpected|undefined is not|parse/i.test(m);
  }

  /* تبديل اللغة: نعيد رسم الشاشة الحالية */
  var langBtns = document.querySelectorAll('.lang__btn');
  for (var i = 0; i < langBtns.length; i++) {
    langBtns[i].addEventListener('click', function () {
      setTimeout(function () { route(); paintSpeeds(); }, 60);
    });
  }
})();
