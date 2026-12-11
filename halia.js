/* حلية طالب العلم: نصّ الكتاب كما هو في الطبعة.
   لا يُولَّد نصّ ولا يُختصر: كلّ فقرة منقولة من ملفّ البيانات حرفيًا. */
(function () {
  'use strict';

  var D = window.HALIA_DATA;
  var SH = window.HALIA_SHARH_DATA;
  var I18N = window.I18N;
  if (!D || !D.chapters) { return; }

  function T(k, p) { return I18N ? I18N.t(k, p) : k; }
  function fmt(n) { return I18N ? I18N.num(n) : String(n); }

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

  var qEl = document.getElementById('hl-q');
  var chapEl = document.getElementById('hl-chap');
  var countEl = document.getElementById('hl-count');
  var listEl = document.getElementById('hl-list');
  var formEl = document.getElementById('hl-form');
  var metaEl = document.getElementById('hl-meta');
  var emptyEl = document.getElementById('hl-empty');

  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) { e.className = cls; }
    if (txt != null) { e.textContent = txt; }
    return e;
  }

  /* ---------- بطاقة الكتاب ---------- */
  (function paintMeta() {
    var rows = [
      ['المؤلف', D.author],
      ['الناشر', D.publisher],
      ['الطبعة', D.edition],
      ['الصفحات', D.pages]
    ];
    for (var i = 0; i < rows.length; i++) {
      metaEl.appendChild(el('dt', null, rows[i][0]));
      metaEl.appendChild(el('dd', null, rows[i][1]));
    }
  })();

  /* ---------- اختيار الفصل ---------- */
  (function paintChapters() {
    var all = el('option', null, 'كل الفصول');
    all.value = '';
    chapEl.appendChild(all);
    for (var i = 0; i < D.chapters.length; i++) {
      var o = el('option', null, D.chapters[i].title);
      o.value = String(i);
      chapEl.appendChild(o);
    }
  })();

  /* ---------- بناء الفصول ---------- */
  var SECTIONS = [];

  function build() {
    for (var c = 0; c < D.chapters.length; c++) {
      var ch = D.chapters[c];
      var sec = el('section', 'hl__sec');
      sec.id = 'hl-c' + (c + 1);

      var h = el('h2', 'hl__h', ch.title);
      sec.appendChild(h);
      sec.appendChild(el('p', 'hl__range', 'ص ' + fmt(ch.from) + ' – ' + fmt(ch.to)));

      var items = [];
      for (var i = 0; i < ch.blocks.length; i++) {
        var b = ch.blocks[i];
        var node = b.h ? el('h3', 'hl__sub', b.h) : el('p', 'hl__p', b.t);
        if (b.p) { node.setAttribute('data-page', String(b.p)); }   /* صفحة الطبعة */

        /* تعليق الشيخ ابن عثيمين على هذه الفقرة، إن كان لها تعليق في الشرح */
        var cm = SH && SH.blocks ? SH.blocks[c + ':' + i] : null;
        var key = normalize(b.h || b.t);
        if (!cm) {
          sec.appendChild(node);
          items.push({ node: node, key: key });
          continue;
        }
        var box = el('div', 'hl__sharh');
        box.setAttribute('data-page', String(cm.p));
        box.appendChild(el('p', 'hl__sharh-h', 'شرح الشيخ ابن عثيمين · ص ' + fmt(cm.p)));
        var paras = String(cm.t).split('\n');
        for (var j = 0; j < paras.length; j++) {
          if (paras[j].trim()) { box.appendChild(el('p', 'hl__sharh-p', paras[j].trim())); }
        }
        sec.appendChild(node);
        sec.appendChild(box);
        items.push({ node: node, key: key + ' ' + normalize(cm.t) });
        items.push({ node: box, key: key + ' ' + normalize(cm.t) });
      }

      var cite = el('p', 'hl__cite',
        'حلية طالب العلم · ' + ch.title + ' · ص ' + fmt(ch.from) + '–' + fmt(ch.to) +
        ' · دار العاصمة، الطبعة الأولى ١٤١٦ هـ');
      sec.appendChild(cite);

      listEl.appendChild(sec);
      SECTIONS.push({ ch: ch, sec: sec, items: items });
    }
  }

  function totalBlocks() {
    var n = 0;
    for (var i = 0; i < D.chapters.length; i++) { n += D.chapters[i].blocks.length; }
    return n;
  }

  function setCount(shown, q) {
    if (!q) {
      countEl.textContent = fmt(D.chapters.length) + ' فصول · ' + fmt(totalBlocks()) +
        ' فقرة وعنوانًا · ص ' + fmt(D.from) + '–' + fmt(D.to) +
        (SH && SH.blocks ? ' · ومعه تعليق الشيخ ابن عثيمين في ' + fmt(Object.keys(SH.blocks).length) + ' موضعًا' : '');
    } else {
      countEl.textContent = shown === 0 ? 'لا موضع فيه هذه الكلمة' : fmt(shown) + ' موضعًا';
    }
  }

  /* ---------- العرض والتصفية ---------- */
  function paint() {
    var q = normalize(qEl.value || '');
    var want = chapEl.value === '' ? -1 : Number(chapEl.value);
    var shown = 0;

    for (var s = 0; s < SECTIONS.length; s++) {
      var S = SECTIONS[s];
      var chapOK = want < 0 || want === s;
      var hits = 0;
      for (var i = 0; i < S.items.length; i++) {
        var it = S.items[i];
        var ok = chapOK && (!q || it.key.indexOf(q) !== -1);
        it.node.hidden = !ok;
        if (ok) { hits++; }
      }
      S.sec.hidden = hits === 0;
      shown += hits;
    }

    emptyEl.hidden = shown !== 0;
    setCount(shown, q);
  }

  build();
  paint();

  var togEl = document.getElementById('hl-sharh');
  if (togEl) {
    togEl.addEventListener('click', function () {
      var off = listEl.classList.toggle('no-sharh');
      togEl.setAttribute('aria-pressed', off ? 'false' : 'true');
      togEl.textContent = off ? 'الشرح: مخفي' : 'الشرح: ظاهر';
    });
  }

  qEl.addEventListener('input', paint);
  chapEl.addEventListener('change', paint);
  formEl.addEventListener('submit', function (e) { e.preventDefault(); paint(); });
})();
