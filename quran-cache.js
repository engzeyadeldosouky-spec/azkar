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
    inject: function (text) {
      var el = document.createElement('script');
      el.textContent = text;
      document.head.appendChild(el);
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
