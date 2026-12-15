/* ذاكرة نصّ القرآن (١.٣٥ م.ب) على جهاز المستخدم:
   أول زيارة تنزّله من الشبكة، والزيارات اللي بعدها تقرأه من الجهاز فورًا.
   على quran.html بيشتغل وقت التحليل (script عادي) عشان النصّ يكون جاهز قبل quran.js،
   وعلى index.html بيتحمّل defer وبيستعمله app.js وقت ما المستخدم يفتح المصحف. */
(function () {
  'use strict';

  var KEY = 'adhkar.quran.text.v1';
  var TKEY = 'adhkar.quran.time.v1';
  var TTL = 30 * 24 * 60 * 60 * 1000; /* بعد ٣٠ يوم بنحدّث النسخة */
  var MIN = 300000; /* النصّ ≈ ٧٥٣ ألف حرف */
  var CLOSE = '</scr' + 'ipt>';

  function valid(t) {
    return !!t && t.length > MIN && t.indexOf('window.QURAN_DATA') === 0 && t.indexOf(CLOSE) === -1;
  }

  /* يستخرج كائن البيانات من نصّ quran-data.js أو من نسخته المحفوظة. */
  function parseText(text) {
    try {
      var from = text.indexOf('{');
      var to = text.lastIndexOf('}');
      if (from < 0 || to <= from) { return null; }
      return JSON.parse(text.slice(from, to + 1));
    } catch (e) { return null; }
  }

  /* احتياطي نادر: قراءة متزامنة للملفّ لو تلف المحفوظ. */
  function fetchNow() {
    try {
      var x = new XMLHttpRequest();
      x.open('GET', 'quran-data.js', false);
      x.send(null);
      return (x.status === 200 || x.status === 0) ? parseText(x.responseText) : null;
    } catch (e) { return null; }
  }

  var cache = {
    get: function () {
      try {
        var raw = window.localStorage.getItem(KEY);
        if (!valid(raw)) { return null; }
        var t = Number(window.localStorage.getItem(TKEY) || 0);
        if (!t || (Date.now() - t) > TTL) { return null; }
        return raw;
      } catch (e) { return null; }
    },
    put: function (text) {
      if (!valid(text)) { return; }
      try {
        window.localStorage.setItem(KEY, text);
        window.localStorage.setItem(TKEY, String(Date.now()));
      } catch (e) { /* الذاكرة ممتلئة أو محجوبة: بنكمّل من الشبكة عادي */ }
    },
    /* النصّ المحفوظ بيانات لا كود: يُقرأ بـJSON.parse ويُسند إلى window.QURAN_DATA،
       فلا حاجة إلى سكربت مضمَّن (وسياسة المحتوى تمنعه). نفس التوقيت: الإسناد
       متزامن كما كان، فـquran.js وapp.js يجدا النصّ جاهزًا في اللحظة نفسها. */
    inject: function (text) {
      var data = parseText(text);
      if (!data) { data = fetchNow(); } /* نصّ محفوظ تالف: نقرأه من الشبكة فورًا */
      if (data) { window.QURAN_DATA = data; }
    },
    /* بعد التنزيل من الشبكة: ننسخ النصّ لجهاز المستخدم للمرة الجاية */
    prime: function () {
      if (!window.QURAN_DATA || cache.get()) { return; }
      try {
        fetch('quran-data.js', { cache: 'force-cache' })
          .then(function (r) { return r.text(); })
          .then(function (txt) { cache.put(txt); })
          .catch(function () { });
      } catch (e) { }
    }
  };

  window.QuranCache = cache;

  /* quran.html فقط: النصّ لازم يكون موجود قبل ما quran.js يشتغل */
  if (document.currentScript && document.currentScript.hasAttribute('data-boot')) {
    var raw = cache.get();
    if (raw) {
      cache.inject(raw);
    } else {
      document.write('<scr' + 'ipt defer src="quran-data.js">' + CLOSE);
      if (document.readyState === 'complete') { setTimeout(cache.prime, 800); }
      else { window.addEventListener('load', function () { setTimeout(cache.prime, 800); }); }
    }
  }
})();
