(function () {
  'use strict';

  var QURAN = window.QURAN_DATA;
  var I18N = window.I18N;
  if (!QURAN) { return; }

   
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
    try { window.localStorage.setItem(key, JSON.stringify(value)); } catch (e) {   }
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
      li.setAttribute('aria-label', T('الآية {n} — اضغط لعرض التفسير', { n: fmt(ayahNum) }));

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

  if (bookmarkHere) {
    bookmarkHere.addEventListener('click', function () {
      if (current) { markAyah(current, 1); }
    });
  }

  prevBtn.addEventListener('click', function () {
    if (current > 1) { location.hash = '#s' + (current - 1); }
  });
  nextBtn.addEventListener('click', function () {
    if (current < QURAN.surahs.length) { location.hash = '#s' + (current + 1); }
  });

   

  var JUZ_STARTS = [[1, 1], [2, 142], [2, 253], [3, 93], [4, 24], [4, 148], [5, 82], [6, 111], [7, 88], [8, 41], [9, 93], [11, 6], [12, 53], [15, 1], [17, 1], [18, 75], [21, 1], [23, 1], [25, 21], [27, 56], [29, 46], [33, 31], [36, 28], [39, 32], [41, 47], [46, 1], [51, 31], [58, 1], [67, 1], [78, 1]];

  function normChar(ch) {
    var c = ch.charCodeAt(0);
    if (c >= 0x0610 && c <= 0x061A) { return ''; }
    if (c >= 0x064B && c <= 0x065F) { return ''; }
    if (c === 0x0670 || c === 0x0640) { return ''; }
    if (c >= 0x06D6 && c <= 0x06ED) { return ''; }
    if (c >= 0x08D3 && c <= 0x08FF) { return ''; }
    if (c >= 0x200B && c <= 0x200F) { return ''; }
    if (c === 0xFEFF || c === 0x00AD || c === 0x061C) { return ''; }
    if (c === 0x0624) { return '\u0648'; }
    if (c === 0x0626) { return '\u064A'; }
    if (c === 0x0621) { return ''; }
    if (c === 0x0622 || c === 0x0623 || c === 0x0625 || c === 0x0671) { return '\u0627'; }
    if (c === 0x0649) { return '\u0627'; }
    if (c === 0x0629) { return '\u0647'; }
    if (c >= 0x0621 && c <= 0x064A) { return ch; }
    return ' ';
  }

  function normMap(str) {
    var out = '';
    var map = [];
    var sk = '';
    var kmap = [];
    var space = true;
    for (var i = 0; i < str.length; i++) {
      var src = i;
      var ch0 = str.charAt(i);
      var nx = str.charAt(i + 1);
      var n;
      if ((ch0 === '\u0648' || ch0 === '\u0649') && nx === '\u0670') {
        n = '\u0627';
        i++;
      } else if (ch0 === '\u0670') {
        n = '';
      } else {
        n = normChar(ch0);
      }
      for (var k = 0; k < n.length; k++) {
        var ch = n.charAt(k);
        if (ch === ' ') {
          if (space) { continue; }
          space = true;
        } else {
          space = false;
        }
        out += ch;
        map.push(src);
        if (ch !== '\u0627') {
          sk += ch;
          kmap.push(src);
        }
      }
    }
    if (out.charAt(out.length - 1) === ' ') { out = out.slice(0, -1); map.pop(); }
    if (sk.charAt(sk.length - 1) === ' ') { sk = sk.slice(0, -1); kmap.pop(); }
    return { n: out, m: map, k: sk, km: kmap };
  }

  function normalize(str) { return normMap(str).n; }

  var SINDEX = null;
  function searchIndex() {
    if (SINDEX) { return SINDEX; }
    var starts = [];
    for (var k = 0; k < JUZ_STARTS.length; k++) { starts.push(indexOfAyah(JUZ_STARTS[k][0], JUZ_STARTS[k][1])); }
    var arr = [];
    for (var i = 0; i < flat.length; i++) {
      var jz = 1;
      for (var q = 0; q < starts.length; q++) {
        if (starts[q] >= 0 && starts[q] <= i) { jz = q + 1; }
      }
      arr.push({ s: flat[i].s, a: flat[i].a, j: jz, n: normalize(flat[i].t), k: normMap(flat[i].t).k });
    }
    SINDEX = arr;
    return arr;
  }

  function wordHit(norm, w, from) {
    var at = norm.indexOf(w, from);
    while (at >= 0) {
      var before = at === 0 || norm.charAt(at - 1) === ' ';
      var after = at + w.length >= norm.length || norm.charAt(at + w.length) === ' ';
      if (before && after) { return at; }
      at = norm.indexOf(w, at + 1);
    }
    return -1;
  }

  function findRanges(norm, terms, mode) {
    var out = [];
    var i;
    if (mode === 'word') {
      for (i = 0; i < terms.length; i++) {
        var at = -1;
        while ((at = wordHit(norm, terms[i], at + 1)) >= 0) { out.push({ s: at, e: at + terms[i].length }); }
      }
    } else {
      var q = terms.join(' ');
      var at2 = norm.indexOf(q);
      while (at2 >= 0) {
        out.push({ s: at2, e: at2 + q.length });
        at2 = norm.indexOf(q, at2 + 1);
      }
    }
    out.sort(function (x, y) { return x.s - y.s; });
    var merged = [];
    for (i = 0; i < out.length; i++) {
      var r = out[i];
      var last = merged[merged.length - 1];
      if (last && r.s <= last.e) { last.e = Math.max(last.e, r.e); } else { merged.push({ s: r.s, e: r.e }); }
    }
    return merged;
  }

  var QSTATE = { active: false, q: '', mode: 'phrase', surah: 0, juz: 0, count: 0 };
  var searchEl = document.getElementById('qsearch');
  var inputEl = document.getElementById('qinput');
  var resultsEl = document.getElementById('qresults');
  var statusEl = document.getElementById('qstatus');
  var advBtn = document.getElementById('qadvbtn');
  var advEl = document.getElementById('qadv');
  var formEl = document.getElementById('qform');

  function readFilters() {
    var s = document.getElementById('qsurah');
    var j = document.getElementById('qjuz');
    var m = document.querySelector('input[name="qmode"]:checked');
    QSTATE.surah = s && s.value ? Number(s.value) : 0;
    QSTATE.juz = j && j.value ? Number(j.value) : 0;
    QSTATE.mode = m ? m.value : 'phrase';
  }

  function paintHighlight(el, snippet, terms) {
    var nm = normMap(snippet);
    var ranges = findRanges(nm.k, terms, QSTATE.mode);
    var last = 0;
    for (var i = 0; i < ranges.length; i++) {
      var s = nm.km[ranges[i].s];
      var e = nm.km[ranges[i].e - 1] + 1;
      if (typeof s !== 'number' || typeof e !== 'number' || e <= s) { continue; }
      if (s > last) { el.appendChild(document.createTextNode(snippet.slice(last, s))); }
      var m = document.createElement('mark');
      m.className = 'qresult__hit';
      m.textContent = snippet.slice(s, e);
      el.appendChild(m);
      last = e;
    }
    if (last < snippet.length) { el.appendChild(document.createTextNode(snippet.slice(last))); }
  }

  function resultNode(e, terms) {
    var text = QURAN.surahs[e.s - 1].ayahs[e.a - 1];
    var nm = normMap(text);
    var ranges = findRanges(nm.k, terms, QSTATE.mode);
    var from = 0;
    var to = text.length;
    if (text.length > 260 && ranges.length) {
      var rs = nm.km[ranges[0].s];
      var re = nm.km[ranges[0].e - 1] + 1;
      from = Math.max(0, rs - 90);
      to = Math.min(text.length, re + 170);
      while (from > 0 && text.charAt(from - 1) !== ' ') { from--; }
      while (to < text.length && text.charAt(to) !== ' ') { to++; }
    }
    var snippet = (from > 0 ? '… ' : '') + text.slice(from, to) + (to < text.length ? ' …' : '');

    var li = document.createElement('li');
    li.className = 'qresult';
    var a = document.createElement('a');
    a.className = 'qresult__link';
    a.href = '#s' + e.s + ':' + e.a;

    var head = document.createElement('span');
    head.className = 'qresult__head';
    var ref = document.createElement('span');
    ref.className = 'qresult__ref';
    ref.dir = 'rtl';
    ref.lang = 'ar';
    ref.textContent = surahName(e.s) + ' · ' + fmt(e.a);
    head.appendChild(ref);
    var jz = document.createElement('span');
    jz.className = 'qresult__juz';
    jz.textContent = T('الجزء {n}', { n: fmt(e.j) });
    head.appendChild(jz);
    a.appendChild(head);

    var p = document.createElement('span');
    p.className = 'qresult__text';
    p.dir = 'rtl';
    p.lang = 'ar';
    paintHighlight(p, snippet, terms);
    a.appendChild(p);
    li.appendChild(a);
    return li;
  }

  function renderResults(hits, terms) {
    if (!resultsEl) { return; }
    var LIMIT = 120;
    var shown = hits.slice(0, LIMIT);
    resultsEl.textContent = '';
    var frag = document.createDocumentFragment();
    for (var i = 0; i < shown.length; i++) { frag.appendChild(resultNode(shown[i], terms)); }
    resultsEl.appendChild(frag);
    resultsEl.hidden = shown.length === 0;
    listEl.hidden = true;
    if (resumeEl) { resumeEl.hidden = true; }
    if (statusEl) {
      statusEl.hidden = false;
      if (!hits.length) {
        statusEl.textContent = T('لا نتيجة لـ «{q}»', { q: QSTATE.q.trim() });
      } else if (hits.length > LIMIT) {
        statusEl.textContent = T('{n} نتيجة — أول {m}', { n: fmt(hits.length), m: fmt(LIMIT) });
      } else {
        statusEl.textContent = hits.length === 1 ? T('نتيجة واحدة') : T('{n} نتيجة', { n: fmt(hits.length) });
      }
    }
  }

  function runSearch(query) {
    var raw = typeof query === 'string' ? query : (inputEl ? inputEl.value : '');
    var nmq = normMap(raw);
    var nq = nmq.n.trim();
    var kq = nmq.k.trim();
    if (!nq || !kq) { clearSearch(); return; }
    readFilters();
    var terms = kq.split(' ');
    var idx = searchIndex();
    var exact = [];
    var loose = [];
    for (var i = 0; i < idx.length; i++) {
      var e = idx[i];
      if (QSTATE.surah && e.s !== QSTATE.surah) { continue; }
      if (QSTATE.juz && e.j !== QSTATE.juz) { continue; }
      if (!findRanges(e.k, terms, QSTATE.mode).length) { continue; }
      if (e.n.indexOf(nq) >= 0) { exact.push(e); } else { loose.push(e); }
    }
    var hits = exact.concat(loose);
    QSTATE.active = true;
    QSTATE.q = raw;
    QSTATE.count = hits.length;
    renderResults(hits, terms);
  }

  function clearSearch() {
    QSTATE.active = false;
    QSTATE.count = 0;
    QSTATE.q = '';
    if (resultsEl) { resultsEl.textContent = ''; resultsEl.hidden = true; }
    if (statusEl) { statusEl.hidden = true; statusEl.textContent = ''; }
    listEl.hidden = !!(readerEl && !readerEl.hidden);
    paintResume();
  }

  function buildFilters() {
    var sel = document.getElementById('qsurah');
    if (sel && !sel.options.length) {
      var all = document.createElement('option');
      all.value = '';
      all.textContent = T('كل السور');
      sel.appendChild(all);
      for (var i = 0; i < QURAN.surahs.length; i++) {
        var op = document.createElement('option');
        op.value = String(QURAN.surahs[i].n);
        op.textContent = fmt(QURAN.surahs[i].n) + ' — ' + QURAN.surahs[i].name;
        sel.appendChild(op);
      }
    }
    var jsel = document.getElementById('qjuz');
    if (jsel && !jsel.options.length) {
      var allJ = document.createElement('option');
      allJ.value = '';
      allJ.textContent = T('كل الأجزاء');
      jsel.appendChild(allJ);
      for (var j = 1; j <= 30; j++) {
        var op2 = document.createElement('option');
        op2.value = String(j);
        op2.textContent = T('الجزء {n}', { n: fmt(j) });
        jsel.appendChild(op2);
      }
    }
  }

  buildFilters();

  if (formEl) {
    formEl.addEventListener('submit', function (ev) {
      ev.preventDefault();
      runSearch();
    });
  }

  if (inputEl) {
    var typeTimer = null;
    inputEl.addEventListener('input', function () {
      clearTimeout(typeTimer);
      typeTimer = setTimeout(function () {
        if (inputEl.value.trim().length >= 2) { runSearch(); }
        else if (!inputEl.value.trim()) { clearSearch(); }
      }, 260);
    });
  }

  if (advBtn && advEl) {
    advBtn.addEventListener('click', function () {
      var open = advEl.hidden;
      advEl.hidden = !open;
      advBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  if (advEl) {
    advEl.addEventListener('change', function () {
      if (inputEl && inputEl.value.trim()) { runSearch(); }
    });
  }

  function route() {
    var hash = (location.hash || '').replace(/^#/, '');
    var m = hash.match(/^s(\d{1,3})(?::(\d{1,3}))?$/);
    if (!m) {
      readerEl.hidden = true;
      if (searchEl) { searchEl.hidden = false; }
      if (QSTATE.active) {
        listEl.hidden = true;
        if (resultsEl) { resultsEl.hidden = QSTATE.count === 0; }
        if (statusEl) { statusEl.hidden = false; }
      } else {
        listEl.hidden = false;
        if (resultsEl) { resultsEl.hidden = true; }
        if (statusEl) { statusEl.hidden = true; }
      }
      paintResume();
      if (QSTATE.active && resumeEl) { resumeEl.hidden = true; }
      buildList();
      return;
    }
    var n = Number(m[1]);
    if (!(n >= 1 && n <= 114)) {
      location.hash = '';
      return;
    }
    if (searchEl) { searchEl.hidden = true; }
    if (resultsEl) { resultsEl.hidden = true; }
    if (statusEl) { statusEl.hidden = true; }
    openSurah(n, m[2] ? Number(m[2]) : 0);
  }

  window.addEventListener('hashchange', route);

   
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

  (function () {
    var q = '';
    try { q = new URLSearchParams(window.location.search).get('q') || ''; } catch (e) { q = ''; }
    if (!q) { return; }
    if (inputEl) { inputEl.value = q; }
    runSearch(q);
  })();
})();
