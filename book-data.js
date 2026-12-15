/* تحميل نصّ الكتاب على أجزاء، على طريقة he/chunk في مكتبة الحديث.
   ---------------------------------------------------------------------
   كانت صفحة الكتاب تحمّل ملفّ بيانات كاملًا (٢ م.ب لكتاب العبادات) قبل أن
   يظهر أوّل حرف. الآن تُحمَّل أوّلًا بطاقة الكتاب (books/<id>/index.js: العناوين
   وأرقام صفحات الطبعة وحجم كلّ جزء، بلا نصّ)، ثم يُطلب نصّ الباب المفتوح وحده.

   الصفحة تقول ما تريد بهذه الواجهة:
     BOOK.data                 بطاقة الكتاب وأبوابه (بلا نصّ)
     BOOK.load(i, cb)          يحمّل الباب i جزءًا جزءًا، وينادي cb(فقرات، آخرُ جزء؟)
     BOOK.prefetch(i)          تحميل صامت في الخلفية (الباب التالي)
     BOOK.warm(except)         تحميل بقية الكتاب في الخلفية بعد أوّل رسم
     BOOK.isLoaded(i)          هل الباب كامل؟
   ولا تُرمى أخطاء الشبكة في وجه القارئ: كلّ تحميل يُرجع وعدًا يفشل، والصفحة
   تقرّر ما تعرض. */
(function () {
  'use strict';

  var S = window.BOOK_SOURCE;
  if (!S || !S.chapters) { return; }

  var BASE = S.base || ('books/' + S.id + '/');
  var got = {};                 /* "باب-جزء" ← الفقرات، تملؤها ملفّات الأجزاء */
  var state = [];               /* لكلّ باب: {blocks, parts, done, promise, failed} */

  /* ملفّ الجزء ينادي هذه الدالّة عند وصوله */
  window.BOOK_CHUNK = function (id, key, blocks) {
    if (id !== S.id) { return; }
    got[key] = blocks;
  };

  function chapter(i) { return S.chapters[i]; }

  function fresh(i) {
    return state[i] || (state[i] = { blocks: [], parts: 0, done: false, promise: null, failed: false, cbs: [] });
  }

  /* إدخال ملفّ جزء كوسم سكربت: يعمل على file:// داخل تطبيق أندرويد، بخلاف
     fetch الذي يحتاج أصلًا من نوع http. وهو نفس ما تفعله he/chunk. */
  function inject(url) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      var settled = false;
      s.src = url;
      s.async = true;
      s.onload = function () { if (!settled) { settled = true; resolve(); } };
      s.onerror = function () { if (!settled) { settled = true; reject(new Error('chunk-failed')); } };
      document.head.appendChild(s);
    });
  }

  function load(i, onProgress) {
    var ch = chapter(i);
    if (!ch) { return Promise.reject(new Error('no-chapter')); }
    var st = fresh(i);

    if (st.done) {
      if (onProgress) { onProgress(st.blocks, true); }
      return Promise.resolve(st.blocks);
    }
    if (onProgress) { st.cbs.push(onProgress); }
    if (st.promise) { return st.promise; }

    st.failed = false;
    st.promise = (async function () {
      for (var p = st.parts; p < ch.parts.length; p++) {
        var part = ch.parts[p];
        if (!got[i + '-' + p]) {
          try {
            await inject(BASE + part.u);
          } catch (e) {
            st.failed = true;
            st.promise = null;
            throw e;
          }
        }
        var blocks = got[i + '-' + p];
        if (!blocks) {
          st.failed = true;
          st.promise = null;
          throw new Error('chunk-empty');
        }
        st.blocks = st.blocks.concat(blocks);
        st.parts = p + 1;
        var final = st.parts >= ch.parts.length;
        st.done = final;
        var cbs = st.cbs.slice();
        for (var c = 0; c < cbs.length; c++) {
          try { cbs[c](st.blocks, final); } catch (e) { }
        }
      }
      st.cbs = [];
      return st.blocks;
    })();

    return st.promise;
  }

  function prefetch(i) {
    var st = state[i];
    if (st && (st.done || st.promise)) { return st.promise || Promise.resolve(); }
    return load(i).catch(function () { });
  }

  /* تدفئة بقية الكتاب: أوّل رسم لا ينتظرها، لكنها تُكمل ما كان الملفّ الواحد
     يوفّره من قبل (الكتاب كله محفوظ للعمل بلا إنترنت). تُحترم «توفير
     البيانات» والشبكات البطيئة جدًّا. */
  function warm(except, done) {
    var conn = navigator.connection;
    if (conn && (conn.saveData || /^(slow-)?2g$/.test(conn.effectiveType || ''))) { return; }
    var i = 0;
    function step() {
      while (i < S.chapters.length && (i === except || (state[i] && state[i].done))) { i++; }
      if (i >= S.chapters.length) { if (done) { done(); } return; }
      var n = i++;
      load(n).catch(function () { }).then(function () { setTimeout(step, 120); });
    }
    step();
  }

  function isLoaded(i) { return !!(state[i] && state[i].done); }

  window.BOOK = {
    id: S.id,
    data: S,
    chapter: chapter,
    count: S.chapters.length,
    load: load,
    prefetch: prefetch,
    warm: warm,
    isLoaded: isLoaded,
    isBusy: function (i) { return !!(state[i] && state[i].promise); }
  };
})();
