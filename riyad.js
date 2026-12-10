/* رياض الصالحين: الأبواب المختارة، ونصوصها كما هي في الطبعة.
   لا يُولَّد نصّ ولا يُختصر: كلّ حديث منقول من ملفّ البيانات حرفيًا. */
(function () {
  'use strict';

  var DATA = window.RIYAD_DATA;
  var I18N = window.I18N;
  if (!DATA || !DATA.chapters) { return; }

  function T(k, p) { return I18N ? I18N.t(k, p) : k; }
  function fmt(n) { return I18N ? I18N.num(n) : String(n); }

  /* تطبيع للبحث: إزالة التشكيل والألف الممدودة */
  function normalize(s) {
    return String(s)
      .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u200e\u200f]/g, '')
      .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
      .replace(/\u0649/g, '\u064A')
      .replace(/\u0629/g, '\u0647')
      .replace(/[\u0624\u0626\u0621]/g, '')
      .replace(/[^\u0621-\u064A0-9a-zA-Z ]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  var IDX = [];
  (function () {
    for (var c = 0; c < DATA.chapters.length; c++) {
      var ch = DATA.chapters[c];
      for (var i = 0; i < ch.hadiths.length; i++) {
        IDX.push({ c: c, h: ch.hadiths[i], n: normalize(ch.hadiths[i].text) });
      }
    }
  })();

  var qEl = document.getElementById('rd-q');
  var chapEl = document.getElementById('rd-chap');
  var countEl = document.getElementById('rd-count');
  var listEl = document.getElementById('rd-list');
  var formEl = document.getElementById('rd-form');

  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) { e.className = cls; }
    if (txt != null) { e.textContent = txt; }
    return e;
  }

  /* ---------- اختيار الباب ---------- */
  function paintChapters() {
    chapEl.textContent = '';
    var all = el('option', null, T('كل الأبواب'));
    all.value = '';
    chapEl.appendChild(all);
    for (var i = 0; i < DATA.chapters.length; i++) {
      var o = el('option', null, DATA.chapters[i].title);
      o.value = String(i);
      chapEl.appendChild(o);
    }
    chapEl.value = '';
  }

  /* ---------- بطاقة حديث ---------- */
  function citation(ch, h) {
    return DATA.book + ' — ' + ch.title + ' — ' + T('حديث') + ' ' + fmt(h.n) +
      ' (' + T('ص') + fmt(h.page) + ')';
  }

  function card(ch, h) {
    var art = el('article', 'hcard rd__card');
    art.id = 'h-' + h.n;
    if (h.page) { art.setAttribute('data-page', String(h.page)); }   /* صفحة الطبعة */
    art.appendChild(el('span', 'rd__num', fmt(h.n)));

    var p = el('p', 'hcard__text', h.text);
    p.dir = 'rtl';
    p.lang = 'ar';
    art.appendChild(p);

    var meta = el('div', 'hcard__meta');
    var book = el('span', 'hcard__book', DATA.book);
    meta.appendChild(book);
    meta.appendChild(el('span', 'hcard__sep'));
    meta.appendChild(el('span', null, T('حديث') + ' ' + fmt(h.n)));
    meta.appendChild(el('span', 'hcard__sep'));
    meta.appendChild(el('span', null, T('ص') + fmt(h.page)));
    art.appendChild(meta);

    var copy = el('button', 'ghost rd__copy', T('نسخ'));
    copy.type = 'button';
    copy.setAttribute('aria-label', T('نسخ الحديث مع مصدره'));
    copy.addEventListener('click', function () {
      var txt = h.text + '\n\n' + citation(ch, h);
      function done(ok) {
        copy.textContent = ok ? T('نُسخ') : T('تعذّر النسخ');
        copy.classList.toggle('is-done', !!ok);
        setTimeout(function () {
          copy.textContent = T('نسخ');
          copy.classList.remove('is-done');
        }, 1600);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(function () { done(true); }, function () { fallback(); });
      } else { fallback(); }
      function fallback() {
        var ta = document.createElement('textarea');
        ta.value = txt;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        var ok = false;
        try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
        document.body.removeChild(ta);
        done(ok);
      }
    });
    meta.appendChild(copy);

    return art;
  }

  /* ---------- الرسم ---------- */
  function render() {
    var q = normalize(qEl.value || '');
    var chapSel = chapEl.value;
    listEl.textContent = '';

    var total = 0;
    for (var c = 0; c < DATA.chapters.length; c++) {
      if (chapSel !== '' && String(c) !== chapSel) { continue; }
      var ch = DATA.chapters[c];
      var rows = [];
      for (var i = 0; i < ch.hadiths.length; i++) {
        var h = ch.hadiths[i];
        if (q && normalize(h.text).indexOf(q) < 0) { continue; }
        rows.push(h);
      }
      if (!rows.length) { continue; }
      total += rows.length;

      var sec = el('section', 'rd__chap-block');
      var head = el('h2', 'rd__h', ch.title);
      head.dir = 'rtl';
      head.lang = 'ar';
      sec.appendChild(head);
      if (ch.basmala && !q) {
        var b = el('p', 'rd__basmala', ch.basmala);
        b.dir = 'rtl';
        b.lang = 'ar';
        sec.appendChild(b);
      }
      if (ch.opening && ch.opening.length && !q) {
        var box = el('div', 'rd__open');
        for (var k = 0; k < ch.opening.length; k++) {
          var op = el('p', null, ch.opening[k]);
          op.dir = 'rtl';
          op.lang = 'ar';
          box.appendChild(op);
        }
        sec.appendChild(box);
      }
      for (var j = 0; j < rows.length; j++) {
        sec.appendChild(card(ch, rows[j]));
      }
      listEl.appendChild(sec);
    }

    if (!total) {
      countEl.textContent = T('لا شيء يطابق البحث.');
      return;
    }
    var chaptersShown = listEl.childNodes.length;
    countEl.textContent = T('{n} حديثًا', { n: fmt(total) }) + ' · ' +
      T('{c} بابًا', { c: fmt(chaptersShown) });
  }

  var timer = null;
  qEl.addEventListener('input', function () {
    clearTimeout(timer);
    timer = setTimeout(render, 120);
  });
  formEl.addEventListener('submit', function (e) { e.preventDefault(); render(); });
  chapEl.addEventListener('change', render);

  paintChapters();

  /* رابط مباشر لباب: riyad.html#bab-2 */
  (function () {
    var m = /^#bab-(\d+)$/.exec(location.hash || '');
    if (m && DATA.chapters[Number(m[1]) - 1]) {
      chapEl.value = String(Number(m[1]) - 1);
    }
  })();

  render();
})();
