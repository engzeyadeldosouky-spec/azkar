/* مكتبة الحديث: ٣٥٨٢ حديثًا من Hadeethenc.
   الفهرس وحده يُحمَّل مع الصفحة، ونصّ كل حديث يُحمَّل في ملفّ صغير عند فتحه. */
(function () {
  'use strict';

  var I18N = window.I18N;
  var META = window.HE_META;
  var LIST = window.HE_LIST;
  if (!I18N || !META || !LIST) { return; }

  function T(k, p) { return I18N.t(k, p); }
  function fmt(n) { return I18N.num(n); }

  /* ---------- تحميل ملفّات الأحاديث عند الطلب ---------- */
  var CHUNKS = {}, waiting = {};
  window.HE_CHUNK = function (name, arr) { CHUNKS[name] = arr; };
  function chunkName(i) { return 'c' + ('000' + i).slice(-3); }
  function loadChunk(i, cb) {
    var n = chunkName(i);
    if (CHUNKS[n]) { cb(CHUNKS[n]); return; }
    if (waiting[n]) { waiting[n].push(cb); return; }
    waiting[n] = [cb];
    var s = document.createElement('script');
    s.src = 'he/chunk/' + n + '.js';
    s.async = true;
    s.onload = function () {
      var arr = CHUNKS[n] || [], q = waiting[n]; delete waiting[n];
      for (var i = 0; i < q.length; i++) { q[i](arr); }
    };
    s.onerror = function () {
      var q = waiting[n]; delete waiting[n];
      for (var i = 0; i < q.length; i++) { q[i](null); }
    };
    document.head.appendChild(s);
  }

  /* ---------- فهرس البحث في المتون، يُحمَّل عند أول بحث ---------- */
  var SMAP = null, sLoading = false, sWaiters = [];
  function loadSearch(cb) {
    if (SMAP) { cb(SMAP); return; }
    sWaiters.push(cb);
    if (sLoading) { return; }
    sLoading = true;
    var s = document.createElement('script');
    s.src = 'he/search.js';
    s.async = true;
    function done() {
      var q = sWaiters; sWaiters = [];
      for (var i = 0; i < q.length; i++) { q[i](SMAP); }
    }
    s.onload = function () { buildSMap(); done(); };
    s.onerror = function () { SMAP = SMAP || {}; done(); };
    document.head.appendChild(s);
  }
  function buildSMap() {
    var arr = window.HE_SEARCH || [], m = {};
    for (var i = 0; i < arr.length; i++) { m[arr[i][0]] = arr[i][1]; }
    SMAP = m;
    window.HE_SEARCH = null;
  }

  /* ---------- الأقسام ---------- */
  var CAT = {}, KIDS = {}, TOPS = [];
  (function () {
    for (var i = 0; i < META.cats.length; i++) {
      var c = META.cats[i];
      CAT[c[0]] = { id: c[0], t: c[1], p: c[2], n: c[3] };
      if (!c[2]) { TOPS.push(c[0]); } else { (KIDS[c[2]] = KIDS[c[2]] || []).push(c[0]); }
    }
  })();
  var SUB = {};
  function subtree(id) {
    if (SUB[id]) { return SUB[id]; }
    var out = {}, st = [id];
    while (st.length) {
      var cur = st.pop();
      if (out[cur]) { continue; }
      out[cur] = 1;
      var k = KIDS[cur] || [];
      for (var i = 0; i < k.length; i++) { st.push(k[i]); }
    }
    SUB[id] = out;
    return out;
  }

  /* ---------- تطبيع للبحث ---------- */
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
  var TNORM = [], ROWN = [];
  (function () {
    for (var i = 0; i < LIST.length; i++) {
      TNORM.push(normalize(LIST[i][1]));
      ROWN.push(LIST[i][3] ? LIST[i][3].split(',') : []);
    }
  })();

  /* ---------- الدرجات ----------
     نصوص الدرجة في المصدر ٥٠ صيغة خام، أطولها ١٨٨ حرفًا وفيها نقول وأحكام
     مركّبة. الفلتر بيصنّفها في خمس خانات، والنصّ الكامل بيفضل ظاهر على الحديث
     نفسه، فما فيش حكم بيتغيّر ولا نصّ بيتقصّ. */
  var GRADE_CATS = ['صحيح', 'حسن', 'ضعيف', 'مختلف فيه', 'غير ذلك'];
  function bare(s) {
    return String(s || '')
      .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '');
  }
  function gradeCat(g) {
    var s = bare(g);
    if (!s) { return 'غير ذلك'; }
    if (s.indexOf('مختلف') >= 0 || s.indexOf('اختلاف') >= 0) { return 'مختلف فيه'; }
    if (/ليس\s*بصحيح|غير\s*صحيح|لا\s*يصح|لم\s*يصح/.test(s)) { return 'ضعيف'; }
    if (/حسن\s*صحيح/.test(s)) { return 'صحيح'; }
    /* «صححه الحافظ» و«تصحيحه» ما فيهمش لفظ «صحيح»، ومعناها تصحيح. */
    if (/صحح|صحيح/.test(s) && !/ضعي?ف|منكر|شاذ|موضوع/.test(s)) { return 'صحيح'; }
    var words = ['صحيح', 'حسن', 'ضعيف'], at = -1, hit = '';
    for (var i = 0; i < words.length; i++) {
      var p = s.indexOf(words[i]);
      if (p >= 0 && (at < 0 || p < at)) { at = p; hit = words[i]; }
    }
    return hit || 'غير ذلك';
  }
  var GRADE_OF = [], GRADE_COUNT = {};
  (function () {
    for (var i = 0; i < LIST.length; i++) {
      var c = gradeCat(LIST[i][2]);
      GRADE_OF.push(c);
      GRADE_COUNT[c] = (GRADE_COUNT[c] || 0) + 1;
    }
  })();

  var PAGE = 30;
  var state = { q: '', cat: '', sub: '', grade: '', shown: PAGE, results: [] };

  var qEl = document.getElementById('lib-q');
  var catEl = document.getElementById('lib-cat');
  var subEl = document.getElementById('lib-sub');
  var subWrap = document.getElementById('lib-subwrap');
  var gradeEl = document.getElementById('lib-grade');
  var countEl = document.getElementById('lib-count');
  var listEl = document.getElementById('lib-list');
  var moreEl = document.getElementById('lib-more');
  var hintEl = document.getElementById('lib-dorar-hint');
  var formEl = document.getElementById('lib-form');

  function matches(i) {
    var row = LIST[i];
    if (state.grade && GRADE_OF[i] !== state.grade) { return false; }
    var set = state.sub ? subtree(state.sub) : (state.cat ? subtree(state.cat) : null);
    if (set) {
      var rc = ROWN[i], hit = false;
      for (var j = 0; j < rc.length; j++) { if (set[rc[j]]) { hit = true; break; } }
      if (!hit) { return false; }
    }
    if (state.q) {
      var inTitle = TNORM[i].indexOf(state.q) >= 0;
      var inText = SMAP && SMAP[row[0]] ? SMAP[row[0]].indexOf(state.q) >= 0 : false;
      if (!inTitle && !inText) { return false; }
    }
    return true;
  }

  /* ---------- بطاقة حديث ---------- */
  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) { e.className = cls; }
    if (txt != null) { e.textContent = txt; }
    return e;
  }

  function para(text) {
    var p = el('p', 'he__para');
    p.dir = 'rtl'; p.lang = 'ar';
    p.textContent = text;
    return p;
  }

  function fill(row, body) {
    body.textContent = '';
    body.appendChild(el('p', 'he__loading', T('جارٍ التحميل…')));
    loadChunk(row[4], function (arr) {
      body.textContent = '';
      if (!arr) { body.appendChild(el('p', 'he__loading', T('تعذّر تحميل الحديث.'))); return; }
      var rec = null;
      for (var i = 0; i < arr.length; i++) { if (String(arr[i][0]) === String(row[0])) { rec = arr[i]; break; } }
      if (!rec) { body.appendChild(el('p', 'he__loading', T('تعذّر تحميل الحديث.'))); return; }
      renderRecord(rec, body);
    });
  }

  function renderRecord(rec, body) {
    var text = rec[2], expl = rec[3], wm = rec[4], ben = rec[5], grade = rec[6], takhrij = rec[7], link = rec[8], sch = rec[9];

    var p = el('p', 'hcard__text');
    p.dir = 'rtl'; p.lang = 'ar';
    p.textContent = text;
    body.appendChild(p);

    var meta = el('div', 'hcard__meta');
    var g = el('span', 'hcard__grade', T(grade));
    g.title = T('حكم المحدث');
    meta.appendChild(g);
    if (takhrij) {
      var sep = el('span', 'hcard__sep');
      sep.setAttribute('aria-hidden', 'true');
      meta.appendChild(sep);
      var tk = el('span', 'he__takhrij', T('التخريج') + ': ' + takhrij);
      meta.appendChild(tk);
    }
    body.appendChild(meta);

    if (sch && sch.length) {
      var box = el('div', 'he__scholars');
      box.appendChild(el('p', 'he__scholars-h', T('درجات العلماء في مكتبتنا السابقة') + (sch.length > 1 ? ' (' + sch.length + ')' : '')));
      for (var i = 0; i < sch.length; i++) {
        var s = sch[i];
        var line = el('p', 'he__scholar');
        line.dir = 'rtl'; line.lang = 'ar';
        var who = el('b', null, bookName(s.k) + ' — ' + T(s.g));
        line.appendChild(who);
        if (s.d && s.d.length) {
          var parts = [];
          for (var j = 0; j < s.d.length; j++) { parts.push(s.d[j][0] + ': ' + s.d[j][1]); }
          line.appendChild(document.createTextNode(' \u00b7 ' + parts.join(' \u00b7 ')));
        }
        box.appendChild(line);
      }
      body.appendChild(box);
    }

    function det(label, value) {
      if (!value || value === '....') { return; }
      var d = document.createElement('details');
      d.className = 'hcard__sharh';
      var sm = el('summary', 'hcard__sharh-sum', T(label));
      d.appendChild(sm);
      var q = el('p', 'hcard__sharh-text');
      q.dir = 'rtl'; q.lang = 'ar';
      q.textContent = value;
      d.appendChild(q);
      body.appendChild(d);
    }
    det('الشرح', expl);
    det('الفوائد', ben);
    det('معاني الكلمات', wm);

    var a = el('a', 'he__link', T('صفحة الحديث في Hadeethenc'));
    a.href = link;
    a.target = '_blank';
    a.rel = 'noopener';
    body.appendChild(a);
    body.appendChild(el('p', 'he__credit', T('المصدر: Hadeethenc.com، منقولة كما هي دون تغيير.')));
  }

  var BOOKAR = {
    bukhari: 'صحيح البخاري', muslim: 'صحيح مسلم', abudawud: 'سنن أبي داود',
    tirmidhi: 'سنن الترمذي', nasai: 'سنن النسائي', ibnmajah: 'سنن ابن ماجه', malik: 'موطأ مالك'
  };
  function bookName(key) {
    var b = String(key || '').split(':')[0];
    return BOOKAR[b] || b;
  }

  function card(i) {
    var row = LIST[i];
    var art = el('article', 'hcard he__card');
    var btn = el('button', 'he__head');
    btn.type = 'button';
    btn.setAttribute('aria-expanded', 'false');
    var tt = el('span', 'he__title', row[1]);
    tt.dir = 'rtl'; tt.lang = 'ar';
    btn.appendChild(tt);
    if (row[2]) {
      var chip = el('span', 'hcard__grade', T(row[2]));
      /* الدرجة الطويلة كانت بتختفي من البطاقة؛ بقت تظهر كسطر كامل تحتها. */
      if (bare(row[2]).length > 20) { chip.className = 'hcard__grade is-long'; }
      btn.appendChild(chip);
    }
    var body = el('div', 'he__body');
    body.hidden = true;
    art.appendChild(btn);
    art.appendChild(body);
    btn.addEventListener('click', function () {
      var open = body.hidden;
      body.hidden = !open;
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      art.classList.toggle('is-open', open);
      if (open && !body.getAttribute('data-filled')) {
        body.setAttribute('data-filled', '1');
        fill(row, body);
      }
    });
    return art;
  }

  function render(reset) {
    if (reset) { state.shown = PAGE; listEl.textContent = ''; }
    var start = reset ? 0 : listEl.childNodes.length;
    var frag = document.createDocumentFragment();
    for (var i = start; i < state.shown && i < state.results.length; i++) { frag.appendChild(card(state.results[i])); }
    listEl.appendChild(frag);
    moreEl.hidden = state.results.length <= state.shown;
  }

  function apply() {
    state.results = [];
    for (var i = 0; i < LIST.length; i++) { if (matches(i)) { state.results.push(i); } }
    var msg = T('{n} حديثًا', { n: fmt(state.results.length) });
    if (state.q && !SMAP) { msg = T('جارٍ التحميل…'); }
    countEl.textContent = msg;
    /* صفر نتيجة: نظهر تلميح الدرر بدل ما نسيب مكان فاضي من غير تفسير */
    if (hintEl) { hintEl.hidden = !(state.results.length === 0 && !(state.q && !SMAP)); }
    listEl.textContent = '';
    state.shown = PAGE;
    render(true);
  }

  function paintCats() {
    var keepC = catEl.value, keepS = subEl.value;
    catEl.textContent = '';
    var all = el('option', null, T('كل الأقسام'));
    all.value = '';
    catEl.appendChild(all);
    for (var i = 0; i < TOPS.length; i++) {
      var o = el('option', null, CAT[TOPS[i]].t);
      o.value = TOPS[i];
      catEl.appendChild(o);
    }
    catEl.value = keepC || '';
    paintSubs(keepS);
  }

  function paintSubs(keep) {
    subEl.textContent = '';
    var kids = KIDS[state.cat] || [];
    if (!kids.length) { subWrap.hidden = true; subEl.value = ''; state.sub = ''; return; }
    subWrap.hidden = false;
    var all = el('option', null, T('كل الأقسام الفرعية'));
    all.value = '';
    subEl.appendChild(all);
    for (var i = 0; i < kids.length; i++) {
      var o = el('option', null, CAT[kids[i]].t);
      o.value = kids[i];
      subEl.appendChild(o);
    }
    subEl.value = keep || '';
    state.sub = subEl.value;
  }

  function paintGrades() {
    var keep = gradeEl.value;
    gradeEl.textContent = '';
    var all = el('option', null, T('كل الدرجات'));
    all.value = '';
    gradeEl.appendChild(all);
    /* الخانة اللي مفيش فيها ولا حديث ما تظهرش، عشان مايبقاش فيه اختيار بيرجّع صفر. */
    for (var i = 0; i < GRADE_CATS.length; i++) {
      if (!GRADE_COUNT[GRADE_CATS[i]]) { continue; }
      var o = el('option', null, T(GRADE_CATS[i]));
      o.value = GRADE_CATS[i];
      gradeEl.appendChild(o);
    }
    gradeEl.value = keep || '';
  }

  qEl.addEventListener('input', function () {
    state.q = normalize(qEl.value);
    if (state.q.length >= 2 && !SMAP) {
      loadSearch(function () { apply(); });
    }
    apply();
  });
  if (formEl) { formEl.addEventListener('submit', function (e) { e.preventDefault(); }); }
  catEl.addEventListener('change', function () {
    state.cat = catEl.value;
    paintSubs('');
    apply();
  });
  subEl.addEventListener('change', function () { state.sub = subEl.value; apply(); });
  gradeEl.addEventListener('change', function () { state.grade = gradeEl.value; apply(); });
  moreEl.addEventListener('click', function () { state.shown += PAGE; render(false); });

  var verEl = document.getElementById('he-ver');
  if (verEl && META.v) { verEl.textContent = T('نسخة {v}', { v: META.v }); }

  function onLang() { paintCats(); paintGrades(); apply(); }

  I18N.start(onLang);
  paintCats();
  paintGrades();
  apply();
})();
