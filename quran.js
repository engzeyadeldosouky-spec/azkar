(function () {
  'use strict';

  var QURAN = window.QURAN_DATA;
  var I18N = window.I18N;
  if (!QURAN) { return; }

  /* كل نصّ واجهة يمرّ من هنا؛ والمفتاح هو النصّ العربي نفسه */
  function T(key, params) { return I18N.t(key, params); }

  var CURSOR_KEY = 'quran.cursor.v1';
  var TOTAL = QURAN.meta.ayahCount;

  function fmt(n) { return I18N.num(n); }

  function read(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      if (!raw) { return fallback; }
      var val = JSON.parse(raw);
      return val === null || typeof val === 'undefined' ? fallback : val;
    } catch (e) { return fallback; }
  }

  function write(key, value) {
    try { window.localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* التخزين غير متاح */ }
  }

  var surahStart = [];
  var flat = [];
  (function index() {
    for (var i = 0; i < QURAN.surahs.length; i++) {
      var s = QURAN.surahs[i];
      surahStart[s.n] = flat.length;
      for (var j = 0; j < s.ayahs.length; j++) {
        flat.push({ s: s.n, a: j + 1, p: s.pages[j], t: s.ayahs[j] });
      }
    }
  })();

  function indexOfAyah(s, a) {
    if (!surahStart[s]) { return -1; }
    var count = QURAN.surahs[s - 1].ayahs.length;
    if (a < 1 || a > count) { return -1; }
    return surahStart[s] + a - 1;
  }

  function cursor() {
    var c = read(CURSOR_KEY, null);
    if (c && typeof c.s === 'number' && typeof c.a === 'number' && indexOfAyah(c.s, c.a) >= 0) {
      return { s: c.s, a: c.a };
    }
    return { s: 1, a: 1 };
  }

  function setCursor(s, a) {
    write(CURSOR_KEY, { s: s, a: a });
    paintResume();
  }

  function surahName(n) { return QURAN.surahs[n - 1].name; }
  function surahLabel(n) {
    return I18N.isAr() ? surahName(n) : (I18N.surahLatin(n) || surahName(n));
  }
  function surahType(n) { return QURAN.surahs[n - 1].type === 'Meccan' ? T('مكية') : T('مدنية'); }

  var listEl = document.getElementById('surahs');
  var readerEl = document.getElementById('reader');
  var versesEl = document.getElementById('verses');
  var titleEl = document.getElementById('reader-title');
  var metaEl = document.getElementById('reader-meta');
  var posEl = document.getElementById('reader-pos');
  var resumeEl = document.getElementById('resume');
  var resumeLabel = document.getElementById('resume-label');
  var resumeBtn = document.getElementById('resume-btn');
  var toastEl = document.getElementById('toast');
  var live = document.getElementById('live');
  var prevBtn = document.getElementById('prev-surah');
  var nextBtn = document.getElementById('next-surah');
  var bookmarkHere = document.getElementById('bookmark-here');
  var basmalaEl = document.getElementById('basmala');
  var basmalaTrEl = document.getElementById('basmala-tr');
  var latinEl = document.getElementById('reader-latin');

  var toastTimer = null;
  function toast(message) {
    if (!toastEl) { return; }
    toastEl.textContent = message;
    toastEl.classList.add('is-shown');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-shown'); }, 2600);
  }

  /* ---------- قائمة السور ---------- */

  function buildList() {
    var frag = document.createDocumentFragment();
    var cur = cursor();
    for (var i = 0; i < QURAN.surahs.length; i++) {
      var s = QURAN.surahs[i];
      var a = document.createElement('a');
      a.className = 'surah' + (s.n === cur.s ? ' is-current' : '');
      a.href = '#s' + s.n;
      a.setAttribute('data-surah', String(s.n));

      var num = document.createElement('span');
      num.className = 'surah__n';
      num.textContent = fmt(s.n);

      var body = document.createElement('span');
      body.className = 'surah__body';

      var name = document.createElement('span');
      name.className = 'surah__name';
      name.dir = 'rtl';
      name.lang = 'ar';
      name.textContent = s.name;

      var latin = I18N.surahLatin(s.n);
      if (latin) {
        var ln = document.createElement('span');
        ln.className = 'surah__latin';
        ln.lang = I18N.lang();
        ln.textContent = latin;
        body.appendChild(name);
        body.appendChild(ln);
      } else {
        body.appendChild(name);
      }

      var meta = document.createElement('span');
      meta.className = 'surah__meta';
      meta.textContent = surahType(s.n) + ' · ' + T('{n} آية', { n: fmt(s.ayahs.length) });

      body.appendChild(meta);
      a.appendChild(num);
      a.appendChild(body);
      frag.appendChild(a);
    }
    listEl.textContent = '';
    listEl.appendChild(frag);
  }

  function paintResume() {
    if (!resumeEl) { return; }
    if (readerEl && !readerEl.hidden) { resumeEl.hidden = true; return; }
    var c = cursor();
    if (c.s === 1 && c.a === 1 && !read(CURSOR_KEY, null)) {
      resumeEl.hidden = true;
      return;
    }
    resumeEl.hidden = false;
    resumeLabel.textContent = '';
    resumeLabel.appendChild(document.createTextNode(T('الموضع المحفوظ: ')));
    var nm = document.createElement('span');
    nm.className = 'gold-name';
    nm.textContent = surahLabel(c.s);
    if (I18N.isAr()) { nm.dir = 'rtl'; nm.lang = 'ar'; }
    resumeLabel.appendChild(nm);
    resumeLabel.appendChild(document.createTextNode(' · ' + T('الآية {n}', { n: fmt(c.a) })));
    resumeBtn.setAttribute('href', '#s' + c.s + ':' + c.a);
  }

  /* ---------- قراءة سورة ---------- */

  var current = 0;

  function openSurah(n, focusAyah) {
    var s = QURAN.surahs[n - 1];
    if (!s) { return; }
    current = n;

    listEl.hidden = true;
    if (resumeEl) { resumeEl.hidden = true; }
    readerEl.hidden = false;

    titleEl.textContent = s.name;
    titleEl.dir = 'rtl';
    titleEl.lang = 'ar';
    if (latinEl) {
      var latinName = I18N.surahLatin(n);
      latinEl.textContent = latinName;
      latinEl.hidden = !latinName;
      if (latinName) { latinEl.lang = I18N.lang(); }
    }

    if (basmalaEl) {
      var showBasmala = n !== 1 && n !== 9;
      basmalaEl.textContent = showBasmala ? QURAN.meta.basmala : '';
      basmalaEl.dir = 'rtl';
      basmalaEl.lang = 'ar';
      basmalaEl.hidden = !showBasmala;
      if (basmalaTrEl) {
        var bTr = showBasmala ? I18N.basmalaTr() : '';
        basmalaTrEl.textContent = bTr;
        basmalaTrEl.hidden = !bTr;
        if (bTr) { basmalaTrEl.lang = I18N.lang(); }
      }
    }
    metaEl.textContent = surahType(n) + ' · ' + T('{n} آية', { n: fmt(s.ayahs.length) }) +
      T(' · صفحة {a} إلى {b}', { a: fmt(s.pages[0]), b: fmt(s.pages[s.pages.length - 1]) });

    var cur = cursor();
    var frag = document.createDocumentFragment();
    for (var i = 0; i < s.ayahs.length; i++) {
      var ayahNum = i + 1;
      var li = document.createElement('li');
      li.className = 'verse';
      li.setAttribute('data-surah', String(n));
      li.setAttribute('data-ayah', String(ayahNum));
      li.setAttribute('tabindex', '0');
      li.setAttribute('role', 'button');
      li.setAttribute('aria-label', T('الآية {n} — اضغط لحفظ الموضع', { n: fmt(ayahNum) }));

      var p = document.createElement('p');
      p.className = 'verse__text';
      p.dir = 'rtl';
      p.lang = 'ar';
      p.appendChild(document.createTextNode(s.ayahs[i] + ' '));
      var badge = document.createElement('span');
      badge.className = 'ayah__num';
      badge.textContent = fmt(ayahNum);
      p.appendChild(badge);

      li.appendChild(p);

      var vTr = I18N.ayahTr(n, ayahNum);
      if (vTr) {
        var tp = document.createElement('p');
        tp.className = 'verse__tr';
        tp.lang = I18N.lang();
        tp.dir = 'ltr';
        tp.textContent = vTr;
        li.appendChild(tp);
      }
      if (cur.s === n && cur.a === ayahNum) { li.classList.add('is-marked'); }
      frag.appendChild(li);
    }
    versesEl.textContent = '';
    versesEl.appendChild(frag);

    prevBtn.disabled = n === 1;
    nextBtn.disabled = n === QURAN.surahs.length;

    paintPos();

    if (focusAyah) {
      var target = versesEl.querySelector('.verse[data-ayah="' + focusAyah + '"]');
      if (target) {
        target.classList.add('is-marked');
        setTimeout(function () {
          target.scrollIntoView({ block: 'center', behavior: 'auto' });
        }, 0);
      }
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }

  function paintPos() {
    var c = cursor();
    var idx = indexOfAyah(c.s, c.a);
    var done = idx < 0 ? 0 : idx;
    posEl.textContent = T('الموضع المحفوظ: ') + surahLabel(c.s) +
      ' · ' + T('الآية {n}', { n: fmt(c.a) }) +
      T(' · أتممت {done} من {total} آية', { done: fmt(done), total: fmt(TOTAL) });
  }

  function markAyah(n, a) {
    setCursor(n, a);
    var marked = versesEl.querySelector('.verse.is-marked');
    if (marked) { marked.classList.remove('is-marked'); }
    var el = versesEl.querySelector('.verse[data-ayah="' + a + '"]');
    if (el) { el.classList.add('is-marked'); }
    paintPos();
    toast(T('حُفظ الموضع: {surah} · الآية {n}', { surah: surahLabel(n), n: fmt(a) }));
    if (live) { live.textContent = T('حُفظ موضع القراءة'); }
  }

  versesEl.addEventListener('click', function (ev) {
    var li = ev.target.closest ? ev.target.closest('.verse') : null;
    if (!li) { return; }
    markAyah(Number(li.getAttribute('data-surah')), Number(li.getAttribute('data-ayah')));
  });

  versesEl.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Enter' && ev.key !== ' ') { return; }
    var li = ev.target.closest ? ev.target.closest('.verse') : null;
    if (!li) { return; }
    ev.preventDefault();
    markAyah(Number(li.getAttribute('data-surah')), Number(li.getAttribute('data-ayah')));
  });

  bookmarkHere.addEventListener('click', function () {
    if (current) { markAyah(current, 1); }
  });

  prevBtn.addEventListener('click', function () {
    if (current > 1) { location.hash = '#s' + (current - 1); }
  });
  nextBtn.addEventListener('click', function () {
    if (current < QURAN.surahs.length) { location.hash = '#s' + (current + 1); }
  });

  /* ---------- التوجيه ---------- */

  function route() {
    var hash = (location.hash || '').replace(/^#/, '');
    var m = hash.match(/^s(\d{1,3})(?::(\d{1,3}))?$/);
    if (!m) {
      readerEl.hidden = true;
      listEl.hidden = false;
      paintResume();
      buildList();
      return;
    }
    var n = Number(m[1]);
    if (!(n >= 1 && n <= 114)) {
      location.hash = '';
      return;
    }
    openSurah(n, m[2] ? Number(m[2]) : 0);
  }

  window.addEventListener('hashchange', route);

  /* تبديل اللغة: يعيد بناء القائمة أو السورة المفتوحة */
  function applyLang() {
    buildList();
    if (!readerEl.hidden && current) {
      var c = cursor();
      openSurah(current, c.s === current ? c.a : 0);
    } else {
      paintResume();
    }
  }

  I18N.start(applyLang);

  buildList();
  paintResume();
  route();
})();
