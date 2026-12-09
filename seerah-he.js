/* أحاديث السيرة والتاريخ من Hadeethenc داخل صفحة السيرة.
   لوحة تُفتح من الشريط العلوي، فلا تُغيّر الخط الزمني ولا الخريطة. */
(function () {
  'use strict';
  var I18N = window.I18N, META = window.HE_META, LIST = window.HE_SLIST;
  if (!I18N || !META || !LIST) { return; }
  function T(k, p) { return I18N.t(k, p); }
  function fmt(n) { return I18N.num(n); }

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

  var panel = document.getElementById('she');
  var openBtn = document.getElementById('she-open');
  var closeBtn = document.getElementById('she-close');
  var qEl = document.getElementById('she-q');
  var listEl = document.getElementById('she-list');
  var countEl = document.getElementById('she-count');
  var moreEl = document.getElementById('she-more');
  if (!panel || !openBtn) { return; }

  function norm(s) {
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
  var TNORM = [];
  for (var i = 0; i < LIST.length; i++) { TNORM.push(norm(LIST[i][1])); }

  var PAGE = 25;
  var state = { q: '', shown: PAGE, results: [] };

  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) { e.className = cls; }
    if (txt != null) { e.textContent = txt; }
    return e;
  }

  function det(label, value, body) {
    if (!value || value === '....') { return; }
    var d = document.createElement('details');
    d.className = 'hcard__sharh';
    d.appendChild(el('summary', 'hcard__sharh-sum', T(label)));
    var q = el('p', 'hcard__sharh-text', value);
    q.dir = 'rtl'; q.lang = 'ar';
    d.appendChild(q);
    body.appendChild(d);
  }

  var BOOKAR = {
    bukhari: 'صحيح البخاري', muslim: 'صحيح مسلم', abudawud: 'سنن أبي داود',
    tirmidhi: 'سنن الترمذي', nasai: 'سنن النسائي', ibnmajah: 'سنن ابن ماجه', malik: 'موطأ مالك'
  };

  function renderRecord(rec, body) {
    var p = el('p', 'hcard__text', rec[2]);
    p.dir = 'rtl'; p.lang = 'ar';
    body.appendChild(p);

    var meta = el('div', 'hcard__meta');
    meta.appendChild(el('span', 'hcard__grade', T(rec[6])));
    if (rec[7]) {
      var sep = el('span', 'hcard__sep');
      sep.setAttribute('aria-hidden', 'true');
      meta.appendChild(sep);
      meta.appendChild(el('span', 'he__takhrij', T('التخريج') + ': ' + rec[7]));
    }
    body.appendChild(meta);

    var sch = rec[9];
    if (sch && sch.length) {
      var box = el('div', 'he__scholars');
      box.appendChild(el('p', 'he__scholars-h', T('درجات العلماء في مكتبتنا السابقة') + (sch.length > 1 ? ' (' + sch.length + ')' : '')));
      for (var i = 0; i < sch.length; i++) {
        var s = sch[i];
        var line = el('p', 'he__scholar');
        line.dir = 'rtl'; line.lang = 'ar';
        var b = String(s.k || '').split(':')[0];
        line.appendChild(el('b', null, (BOOKAR[b] || b) + ' \u2014 ' + T(s.g)));
        if (s.d && s.d.length) {
          var parts = [];
          for (var j = 0; j < s.d.length; j++) { parts.push(s.d[j][0] + ': ' + s.d[j][1]); }
          line.appendChild(document.createTextNode(' \u00b7 ' + parts.join(' \u00b7 ')));
        }
        box.appendChild(line);
      }
      body.appendChild(box);
    }

    det('الشرح', rec[3], body);
    det('الفوائد', rec[5], body);
    det('معاني الكلمات', rec[4], body);

    var a = el('a', 'he__link', T('صفحة الحديث في Hadeethenc'));
    a.href = rec[8]; a.target = '_blank'; a.rel = 'noopener';
    body.appendChild(a);
    body.appendChild(el('p', 'he__credit', T('المصدر: Hadeethenc.com، منقولة كما هي دون تغيير.')));
  }

  function fill(row, body) {
    body.textContent = '';
    body.appendChild(el('p', 'he__loading', T('جارٍ التحميل…')));
    loadChunk(row[3], function (arr) {
      body.textContent = '';
      if (!arr) { body.appendChild(el('p', 'he__loading', T('تعذّر تحميل الحديث.'))); return; }
      var rec = null;
      for (var i = 0; i < arr.length; i++) { if (String(arr[i][0]) === String(row[0])) { rec = arr[i]; break; } }
      if (!rec) { body.appendChild(el('p', 'he__loading', T('تعذّر تحميل الحديث.'))); return; }
      renderRecord(rec, body);
    });
  }

  function card(row) {
    var art = el('article', 'hcard he__card');
    var btn = el('button', 'he__head');
    btn.type = 'button';
    btn.setAttribute('aria-expanded', 'false');
    var tt = el('span', 'he__title', row[1]);
    tt.dir = 'rtl'; tt.lang = 'ar';
    btn.appendChild(tt);
    if (row[2] && row[2].length <= 20) { btn.appendChild(el('span', 'hcard__grade', T(row[2]))); }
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
    for (var i = start; i < state.shown && i < state.results.length; i++) { frag.appendChild(card(LIST[state.results[i]])); }
    listEl.appendChild(frag);
    moreEl.hidden = state.results.length <= state.shown;
  }

  function apply() {
    state.results = [];
    for (var i = 0; i < LIST.length; i++) {
      if (!state.q || TNORM[i].indexOf(state.q) >= 0) { state.results.push(i); }
    }
    countEl.textContent = T('{n} حديثًا', { n: fmt(state.results.length) });
    render(true);
  }

  function open() {
    panel.hidden = false;
    panel.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    if (!listEl.childNodes.length) { apply(); }
    closeBtn.focus();
  }
  function close() {
    panel.hidden = true;
    panel.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    openBtn.focus();
  }

  openBtn.addEventListener('click', open);
  closeBtn.addEventListener('click', close);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) { close(); } });
  qEl.addEventListener('input', function () { state.q = norm(qEl.value); apply(); });
  moreEl.addEventListener('click', function () { state.shown += PAGE; render(false); });

  apply();
})();
