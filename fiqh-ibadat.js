/* الفقه الميسر · قسم العبادات: نصّ القسم كما هو في الطبعة.
   لا يُولَّد نصّ ولا يُختصر: كلّ فقرة منقولة من ملفّ البيانات حرفيًا، ومعها صفحتها من الطبعة. */
(function () {
  'use strict';

  var D = window.FIQH_IBADAT_DATA;
  if (!D || !D.chapters) { return; }

  var START = 1;   /* يفتح على كتاب الطهارة: أوّل كتب القسم بعد المقدمة */
  var AR = '٠١٢٣٤٥٦٧٨٩';
  function fmt(n) { return String(n).replace(/[0-9]/g, function (d) { return AR[+d]; }); }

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

  var qEl = document.getElementById('rd-q');
  var chapEl = document.getElementById('rd-chap');
  var countEl = document.getElementById('rd-count');
  var listEl = document.getElementById('rd-list');
  var formEl = document.getElementById('rd-form');
  var metaEl = document.getElementById('rd-meta');
  var emptyEl = document.getElementById('rd-empty');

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
      ['الصفحات', D.pages],
      ['المصدر', D.sourceName]
    ];
    for (var i = 0; i < rows.length; i++) {
      if (!rows[i][1]) { continue; }
      metaEl.appendChild(el('dt', null, rows[i][0]));
      metaEl.appendChild(el('dd', null, rows[i][1]));
    }
  })();

  /* ---------- اختيار الكتاب ---------- */
  (function paintChapters() {
    for (var i = 0; i < D.chapters.length; i++) {
      var c = D.chapters[i];
      var o = el('option', null, c.title + ' · ج' + fmt(c.vol) + ' ص' + fmt(c.from) + '–' + fmt(c.to));
      o.value = String(i);
      chapEl.appendChild(o);
    }
    /* كتاب واحد ظاهر في المرّة: القارئ يصفّح ورقةً ورقة، وكلّ كتاب يُبنى وحده */
    chapEl.value = String(START);
  })();

  /* ---------- بناء الفصول ---------- */
  var SECTIONS = [];

  function build() {
    for (var c = 0; c < D.chapters.length; c++) {
      var ch = D.chapters[c];
      var sec = el('section', 'hl__sec');
      sec.id = 'rd-c' + (c + 1);

      sec.appendChild(el('h2', 'hl__h', ch.title));
      sec.appendChild(el('p', 'hl__range',
        'الجزء ' + fmt(ch.vol) + ' · ص ' + fmt(ch.from) + '–' + fmt(ch.to) +
        ' · ' + fmt(ch.blocks.length) + ' فقرة وعنوانًا'));

      var items = [];
      for (var i = 0; i < ch.blocks.length; i++) {
        var b = ch.blocks[i];
        var node;
        if (b.k === 'h' || b.k === 's') { node = el('h3', 'hl__sub', b.t); }
        else if (b.k === 'f') { node = el('p', 'hl__fn', b.t); }
        else { node = el('p', 'hl__p', b.t); }
        if (b.p) { node.setAttribute('data-page', String(b.p)); }   /* صفحة الطبعة */
        if (b.v) { node.setAttribute('data-vol', String(b.v)); }    /* الجزء */
        sec.appendChild(node);
        items.push({ node: node, key: normalize(b.t) });
      }

      sec.appendChild(el('p', 'hl__cite',
        'الفقه الميسر · ' + ch.title + ' · ج' + fmt(ch.vol) + ' ص ' + fmt(ch.from) + '–' + fmt(ch.to) +
        ' · مدار الوطن، الطبعة الثانية ١٤٣٣ هـ'));

      listEl.appendChild(sec);
      SECTIONS.push({ ch: ch, sec: sec, items: items });
    }
  }

  function totalBlocks() {
    var n = 0;
    for (var i = 0; i < D.chapters.length; i++) { n += D.chapters[i].blocks.length; }
    return n;
  }

  function setCount(shown, q, want) {
    var c = D.chapters[want] || D.chapters[0];
    if (!q) {
      countEl.textContent = c.title + ': ' + fmt(shown) + ' فقرة وعنوانًا · ' +
        'القسم كله ' + fmt(D.chapters.length) + ' ' + (D.unitLabel || 'كتب') + ' · ' + fmt(totalBlocks()) +
        ' فقرة · ' + fmt(D.pagesCount) + ' صفحة من الطبعة ' + (D.volNote || 'في أربعة أجزاء');
    } else {
      countEl.textContent = shown === 0 ? 'لا موضع فيه هذه الكلمة في ' + c.title
        : fmt(shown) + ' موضعًا في ' + c.title;
    }
  }

  /* ---------- العرض والتصفية ---------- */
  function paint() {
    var q = normalize(qEl.value || '');
    var want = Number(chapEl.value || 0);
    var shown = 0;

    for (var s = 0; s < SECTIONS.length; s++) {
      var S = SECTIONS[s];
      var chapOK = want === s;
      var hits = 0;
      for (var i = 0; i < S.items.length; i++) {
        var it = S.items[i];
        var ok = chapOK && (!q || it.key.indexOf(q) !== -1);
        it.node.hidden = !ok;
        if (ok) { hits++; }
      }
      S.sec.hidden = !chapOK || hits === 0;
      shown += hits;
    }

    emptyEl.hidden = shown !== 0;
    setCount(shown, q, want);
  }

  build();
  paint();

  qEl.addEventListener('input', paint);
  chapEl.addEventListener('change', paint);
  formEl.addEventListener('submit', function (e) { e.preventDefault(); paint(); });
})();
