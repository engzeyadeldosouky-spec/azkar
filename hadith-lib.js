/* مكتبة الحديث: بحث في المتون، تصفية بالكتاب والدرجة، وشرح كل حديث */
(function () {
  'use strict';

  var I18N = window.I18N;
  var META = window.HADITH_META;
  var DATA = window.HADITH_DATA;
  var TRD = window.HADITH_I18N;
  if (!I18N || !META || !DATA) { return; }

  /* الترجمات: مفتاح كل حديث كما في hadith-data.js، والمداخل التي لا ترجمة لها تبقى عربية وحدها */
  var TR = (TRD && TRD.entries) ? TRD.entries : {};

  function T(key, params) { return I18N.t(key, params); }
  function fmt(n) { return I18N.num(n); }

  var PAGE = 25;
  var BOOKS = DATA.meta.books;

  var qEl = document.getElementById('lib-q');
  var bookEl = document.getElementById('lib-book');
  var gradeEl = document.getElementById('lib-grade');
  var refsEl = document.getElementById('lib-refs');
  var countEl = document.getElementById('lib-count');
  var listEl = document.getElementById('lib-list');
  var moreEl = document.getElementById('lib-more');
  var formEl = document.getElementById('lib-form');

  /* البحث لا يتأثر بالهمزات ولا بالحركات ولا بالألف المقصورة */
  function normalize(s) {
    return String(s)
      .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
      .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
      .replace(/\u0649/g, '\u064A')
      .replace(/\u0629/g, '\u0647')
      .replace(/\u0624/g, '\u0648')
      .replace(/\u0626/g, '\u064A')
      .replace(/[^\u0621-\u064A0-9a-zA-Z ]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  var bookIndex = {};
  for (var bi = 0; bi < BOOKS.length; bi++) { bookIndex[BOOKS[bi].key] = bi; }

  var items = [];
  (function build() {
    for (var i = 0; i < DATA.rotation.length; i++) {
      var h = DATA.rotation[i];
      var m = META.entries[h.b + ':' + h.num];
      if (!m) { continue; }
      items.push({
        key: h.b + ':' + h.num,
        b: h.b,
        bn: h.bn,
        num: h.num,
        text: h.text,
        meta: m,
        norm: normalize(h.text)
      });
    }
    items.sort(function (a, b) {
      var d = bookIndex[a.b] - bookIndex[b.b];
      return d !== 0 ? d : a.num - b.num;
    });
  })();

  /* الدرجات المعروضة تُبنى من الحكم الفعلي لكل حديث كما في بيانات العلماء */
  var GRADES = (function () {
    var seen = {}, out = [];
    for (var i = 0; i < items.length; i++) {
      var g = items[i].meta.grade;
      if (!g) { continue; }
      if (!seen[g]) { seen[g] = 0; out.push(g); }
      seen[g]++;
    }
    out.sort(function (a, b) { return seen[b] - seen[a]; });
    return out;
  })();

  var state = { q: '', book: '', grade: '', refs: false, shown: PAGE, results: [] };

  function matches(it) {
    var m = it.meta;
    if (!state.refs && m.refOnly) { return false; }
    if (state.book && it.b !== state.book) { return false; }
    if (state.grade && m.grade !== state.grade) { return false; }
    if (state.q && it.norm.indexOf(state.q) < 0) { return false; }
    return true;
  }

  function chip(text, cls) {
    var el = document.createElement('span');
    el.className = 'hcard__tag' + (cls ? ' ' + cls : '');
    el.textContent = text;
    return el;
  }

  function card(it) {
    var m = it.meta;
    var art = document.createElement('article');
    art.className = 'hcard' + (m.refOnly ? ' is-ref' : '');

    var p = document.createElement('p');
    p.className = 'hcard__text';
    p.dir = 'rtl';
    p.lang = 'ar';
    p.textContent = it.text;
    art.appendChild(p);

    var trEntry = TR[it.key];
    var trText = (!I18N.isAr() && trEntry) ? (trEntry[I18N.lang()] || '') : '';
    if (trText) {
      var trp = document.createElement('p');
      trp.className = 'hcard__tr';
      trp.lang = I18N.lang();
      trp.dir = 'ltr';
      trp.textContent = trText;
      art.appendChild(trp);
    }

    if (m.textNote) {
      var note = document.createElement('p');
      note.className = 'hcard__note';
      note.dir = 'rtl';
      note.lang = 'ar';
      note.textContent = m.textNote;
      art.appendChild(note);
    }

    var row = document.createElement('div');
    row.className = 'hcard__meta';

    var book = document.createElement('span');
    book.className = 'hcard__book';
    book.textContent = T(it.bn);
    row.appendChild(book);

    var sep = document.createElement('span');
    sep.className = 'hcard__sep';
    sep.setAttribute('aria-hidden', 'true');
    row.appendChild(sep);

    var num = document.createElement('span');
    num.className = 'hcard__num';
    num.textContent = T('حديث {num}', { num: fmt(it.num) });
    row.appendChild(num);

    if (m.grade) {
      var badge;
      var hasDetail = m.gradeDetail && m.gradeDetail.length;
      if (hasDetail) {
        badge = document.createElement('button');
        badge.type = 'button';
        badge.className = 'hcard__grade' + (m.gradeConflict ? ' is-conflict' : '');
        badge.setAttribute('aria-expanded', 'false');
        if (m.gradeConflict) { badge.title = T('اختلاف الحكم'); }
        badge.addEventListener('click', function () {
          var open = detail.hidden;
          detail.hidden = !open;
          this.setAttribute('aria-expanded', open ? 'true' : 'false');
          this.classList.toggle('is-open', open);
        });
      } else {
        badge = document.createElement('span');
        badge.className = 'hcard__grade';
        badge.title = T('حكم الكتاب نفسه');
      }
      badge.textContent = T(m.grade);
      if (m.gradeConflict) {
        var mark = document.createElement('span');
        mark.className = 'hcard__grade-mark';
        mark.setAttribute('aria-hidden', 'true');
        mark.textContent = '\u00b7';
        badge.appendChild(mark);
      }
      row.appendChild(badge);
    }

    var noteVal = (trEntry && trEntry.note) ? String(trEntry.note) : '';
    if (noteVal.indexOf('fragment') === 0) {
      row.appendChild(chip(T('النص مبتور'), 'hcard__tag--fragment'));
    }

    if (m.refOnly) { row.appendChild(chip(T('إحالة'), 'hcard__tag--ref')); }

    art.appendChild(row);

    var detail;
    if (m.gradeDetail && m.gradeDetail.length) {
      detail = document.createElement('p');
      detail.className = 'hcard__detail';
      detail.dir = 'rtl';
      detail.lang = 'ar';
      detail.hidden = true;
      var parts = [];
      for (var i = 0; i < m.gradeDetail.length; i++) {
        parts.push(m.gradeDetail[i].scholar + ': ' + m.gradeDetail[i].grade);
      }
      detail.textContent = parts.join(' \u00b7 ');
      art.appendChild(detail);
    }

    var det = document.createElement('details');
    det.className = 'hcard__sharh';
    var sum = document.createElement('summary');
    sum.className = 'hcard__sharh-sum';
    sum.textContent = T('الشرح');
    det.appendChild(sum);

    var body = document.createElement('p');
    body.className = 'hcard__sharh-text';
    body.dir = 'rtl';
    body.lang = 'ar';
    body.textContent = m.sharh;
    det.appendChild(body);

    if (m.gharib) {
      var gh = document.createElement('p');
      gh.className = 'hcard__gharib';
      gh.dir = 'rtl';
      gh.lang = 'ar';
      var lab = document.createElement('b');
      lab.textContent = T('غريب');
      gh.appendChild(lab);
      gh.appendChild(document.createTextNode(' \u2014 ' + m.gharib.word + ': ' + m.gharib.meaning));
      det.appendChild(gh);
    }

    art.appendChild(det);
    return art;
  }

  function render(reset) {
    if (reset) { state.shown = PAGE; listEl.textContent = ''; }
    var slice = state.results.slice(reset ? 0 : listEl.childNodes.length, state.shown);
    var frag = document.createDocumentFragment();
    for (var i = 0; i < slice.length; i++) { frag.appendChild(card(slice[i])); }
    listEl.appendChild(frag);
    moreEl.hidden = state.results.length <= state.shown;
  }

  function apply() {
    state.results = items.filter(matches);
    countEl.textContent = T('{n} نتيجة', { n: fmt(state.results.length) });
    listEl.textContent = '';
    state.shown = PAGE;
    render(true);
  }

  function paintFilters() {
    var keepB = bookEl.value, keepG = gradeEl.value;
    bookEl.textContent = '';
    var allB = document.createElement('option');
    allB.value = '';
    allB.textContent = T('كل الكتب');
    bookEl.appendChild(allB);
    for (var i = 0; i < BOOKS.length; i++) {
      var o = document.createElement('option');
      o.value = BOOKS[i].key;
      o.textContent = T(BOOKS[i].ar);
      bookEl.appendChild(o);
    }
    bookEl.value = keepB || '';

    gradeEl.textContent = '';
    var allG = document.createElement('option');
    allG.value = '';
    allG.textContent = T('كل الدرجات');
    gradeEl.appendChild(allG);
    for (var j = 0; j < GRADES.length; j++) {
      var g = document.createElement('option');
      g.value = GRADES[j];
      g.textContent = T(GRADES[j]);
      gradeEl.appendChild(g);
    }
    gradeEl.value = keepG || '';
  }

  qEl.addEventListener('input', function () {
    state.q = normalize(qEl.value);
    apply();
  });
  if (formEl) { formEl.addEventListener('submit', function (e) { e.preventDefault(); }); }
  bookEl.addEventListener('change', function () { state.book = bookEl.value; apply(); });
  gradeEl.addEventListener('change', function () { state.grade = gradeEl.value; apply(); });
  refsEl.addEventListener('change', function () { state.refs = refsEl.checked; apply(); });
  moreEl.addEventListener('click', function () {
    state.shown += PAGE;
    render(false);
  });

  function onLang() {
    paintFilters();
    apply();
  }

  I18N.start(onLang);
  paintFilters();
  apply();
})();
