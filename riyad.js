/* رياض الصالحين · مختارات من أوّل الكتاب: النصّ كما هو في الطبعة.
   لا يُولَّد نصّ ولا يُختصر: كلّ حديث منقول من ملفّ البيانات حرفيًا، ومعه سطر إسناده وصفحته. */
(function () {
  'use strict';

  var D = window.RIYAD_DATA;
  if (!D || !D.chapters) { return; }

  var AR = '٠١٢٣٤٥٦٧٨٩';
  function fmt(n) { return String(n).replace(/[0-9]/g, function (d) { return AR[+d]; }); }
  function normalize(s) {
    return String(s)
      .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u200e\u200f]/g, '')
      .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627').replace(/\u0649/g, '\u064A')
      .replace(/\u0629/g, '\u0647').replace(/[\u0624\u0626\u0621]/g, '')
      .replace(/[^\u0621-\u064A0-9a-zA-Z ]/g, ' ').replace(/\s+/g, ' ').trim();
  }

  var qEl = document.getElementById('rd-q');
  var chapEl = document.getElementById('rd-chap');
  var countEl = document.getElementById('rd-count');
  var listEl = document.getElementById('rd-list');
  var formEl = document.getElementById('rd-form');
  var metaEl = document.getElementById('rd-meta');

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
      ['الطبعة', D.edition],
      ['ما فيه', D.selection],
      ['الصفحات', 'ص ' + fmt(D.pageFrom) + '–' + fmt(D.pageTo) + ' من الطبعة'],
      ['المصدر', D.sourceName]
    ];
    for (var i = 0; i < rows.length; i++) {
      if (!rows[i][1]) { continue; }
      metaEl.appendChild(el('dt', null, rows[i][0]));
      metaEl.appendChild(el('dd', null, rows[i][1]));
    }
  })();

  /* ---------- اختيار الباب ---------- */
  (function paintChapters() {
    for (var i = 0; i < D.chapters.length; i++) {
      var c = D.chapters[i];
      var o = el('option', null, c.title + ' · ص' + fmt(c.from) + '–' + fmt(c.to));
      o.value = String(i);
      chapEl.appendChild(o);
    }
    chapEl.value = '0';
  })();

  var SECTIONS = [];
  function build() {
    for (var c = 0; c < D.chapters.length; c++) {
      var ch = D.chapters[c];
      var sec = el('section', 'hl__sec');
      sec.id = 'rd-c' + (c + 1);

      sec.appendChild(el('h2', 'hl__h', ch.title));
      sec.appendChild(el('p', 'hl__range',
        'ص ' + fmt(ch.from) + '–' + fmt(ch.to) + ' · ' + fmt(ch.hadiths.length) + ' حديثًا'));

      if (ch.basmala) { sec.appendChild(el('p', 'hl__basmala', ch.basmala)); }
      if (ch.opening && ch.opening.length) {
        for (var o = 0; o < ch.opening.length; o++) {
          var op = el('p', 'hl__p', ch.opening[o]);
          op.setAttribute('data-page', String(ch.from));
          sec.appendChild(op);
        }
      }

      var items = [];
      for (var h = 0; h < ch.hadiths.length; h++) {
        var H = ch.hadiths[h];
        var art = el('article', 'hl__hadith');
        art.setAttribute('data-page', String(H.page));
        art.setAttribute('data-n', String(H.n));
        var num = el('span', 'hl__num', fmt(H.n));
        var txt = el('p', 'hl__p', H.text);
        var cite = el('p', 'hl__cite-h', H.cite);
        art.appendChild(num);
        art.appendChild(txt);
        art.appendChild(cite);
        sec.appendChild(art);
        items.push({ node: art, key: normalize(H.text) });
      }

      listEl.appendChild(sec);
      SECTIONS.push({ ch: ch, sec: sec, items: items });
    }
  }

  /* المختارات تُقرأ متّصلة من أوّلها إلى آخرها: كلّ الأبواب ظاهرة في تدفّق واحد،
     وقائمة «الباب» تنقلك إلى أوّل الباب الذي تختاره. */
  function paint() {
    var q = normalize(qEl.value || '');
    var shown = 0;
    for (var s = 0; s < SECTIONS.length; s++) {
      var S = SECTIONS[s], hits = 0;
      for (var i = 0; i < S.items.length; i++) {
        var it = S.items[i];
        var ok = !q || it.key.indexOf(q) !== -1;
        it.node.hidden = !ok;
        if (ok) { hits++; }
      }
      S.sec.hidden = hits === 0;
      shown += hits;
    }
    if (!q) {
      countEl.textContent = 'مختارات من أوّل الكتاب: ' + fmt(D.chapters.length) + ' أبواب · ' +
        fmt(D.hadithCount) + ' حديثًا · ص' + fmt(D.pageFrom) + '–' + fmt(D.pageTo) + ' من الطبعة';
    } else {
      countEl.textContent = shown === 0 ? 'لا موضع فيه هذه الكلمة'
        : fmt(shown) + ' حديثًا فيه هذه الكلمة';
    }
  }

  build();
  paint();
  qEl.addEventListener('input', paint);
  chapEl.addEventListener('change', paint);
  formEl.addEventListener('submit', function (e) { e.preventDefault(); paint(); });
})();
