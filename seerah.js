/* السيرة النبوية: scrollytelling.
   المسرح (السنة + خريطة الموضع) يثبت أعلى الصفحة، والبطاقات تمرّ تحته،
   والخط الزمني الرأسي على جهة البداية يمتلئ مع التمرير.
   التمرير تمرير الصفحة نفسها، فيعمل على أي مقاس وأي تكبير.
   الحركة كلها CSS: مفيش GSAP ولا ScrollTrigger. الظهور مربوط بـ
   IntersectionObserver يضيف كلاس، والانتقالات في seerah-detail.css، فمفيش أي
   حساب في كل إطار تمرير. التمرير نفسه مقيّد بإطار واحد (rAF) وبيقرأ من
   قياسات محفوظة، مش من تخطيط حيّ. */
(function () {
  'use strict';

  var I18N = window.I18N;
  var SRC = window.SEERAH_DATA;
  var GEO = window.SEERAH_GEO;
  if (!I18N || !SRC || !GEO) { return; }

  var REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var ANIM = !REDUCED;

  function T(key, params) { return I18N.t(key, params); }
  function fmt(n) { return I18N.num(n); }
  function fmtPlain(n) { return I18N.numPlain(n); }

  var EVENTS = (SRC.events || SRC).slice();

  /* رمزان هندسيان: الكعبة لمكّة، والقبّة للمدينة، حين لا يوجد موضع موثّق */
  var GLYPH_CUBE = '<svg viewBox="0 0 24 24" aria-hidden="true">' +
    '<path d="M5.6 11.3 L5.6 20.4 L15 20.4 L15 11.3 Z"/>' +
    '<path d="M5.6 11.3 L9.3 7.6 L18.7 7.6 L15 11.3"/>' +
    '<path d="M15 20.4 L18.7 16.7 L18.7 7.6"/>' +
    '<path d="M5.6 15 L15 15"/></svg>';
  var GLYPH_DOME = '<svg viewBox="0 0 24 24" aria-hidden="true">' +
    '<path d="M5 20.4 L5 13.6 C5 9.2 8 6.2 12 6.2 C16 6.2 19 9.2 19 13.6 L19 20.4"/>' +
    '<path d="M3.4 20.4 L20.6 20.4"/>' +
    '<path d="M12 6.2 L12 3.4"/></svg>';

  var root = document.documentElement;
  var qEl = document.getElementById('seerah-q');
  var listEl = document.getElementById('sm-list');
  var railEl = document.getElementById('sm-rail');
  var posEl = document.getElementById('sm-pos');
  var prevBtn = document.getElementById('sm-prev');
  var nextBtn = document.getElementById('sm-next');
  var segBtns = document.querySelectorAll('.seg__btn');
  var stageEl = document.getElementById('sm-stage');
  var frameEl = document.getElementById('sm-frame');
  var mapEl = document.getElementById('sm-map');
  var landEl = document.getElementById('sm-land');
  var gratEl = document.getElementById('sm-grat');
  var refsEl = document.getElementById('sm-refs');
  var pinEl = document.getElementById('sm-pin');
  var glyphEl = document.getElementById('sm-glyph');
  var creditEl = document.getElementById('sm-credit');
  var yearEl = document.getElementById('sm-year');
  var yearB = yearEl.querySelector('b');
  var yearEm = yearEl.querySelector('em');
  var sweepEl = document.getElementById('sm-sweep');
  var indexEl = document.getElementById('sm-index');
  var indexBody = document.getElementById('sm-index-body');
  var saveBtn = document.getElementById('sm-save');
  var resumeEl = document.getElementById('sm-resume');
  var resumeTitle = document.getElementById('sm-resume-title');
  var resumeMeta = document.getElementById('sm-resume-meta');

  var state = {
    phase: 'all', q: '', events: [], nodes: [], ticks: [],
    tops: [], bottoms: [], listTop: 0, listBottom: 0,
    index: -1, railYear: null, railP: -1
  };

  function scrollPos() { return window.pageYOffset || root.scrollTop || 0; }
  function viewH() { return window.innerHeight || root.clientHeight || 600; }
  function stageH() { return stageEl && !stageEl.hidden ? stageEl.offsetHeight : 0; }

  function normalize(s) {
    return String(s)
      .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
      .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
      .replace(/\u0649/g, '\u064A')
      .replace(/\u0629/g, '\u0647')
      .replace(/\u0624/g, '\u0648')
      .replace(/\u0626/g, '\u064A')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function phaseOf(ev) { return ev.phase || (ev.yearH < 0 ? 'meccan' : 'medinan'); }
  /* مدخل من غير سنة (كارت النسب): بنكتب مكان السنة «النسب» بدل رقم كدّاب. */
  function yearText(ev) {
    if (ev.yearH === null || ev.yearH === undefined) { return T('النسب'); }
    return yearLabel(ev.yearH);
  }
  function yearLabel(y) {
    if (y < 0) { return T('قبل الهجرة {y}', { y: fmtPlain(-y) }); }
    return T('السنة {y} هـ', { y: fmtPlain(y) });
  }
  function ceLabel(y) { return '\u2248 ' + T('{y} م', { y: fmtPlain(y) }); }

  /* ---------- الخريطة ---------- */

  var NS = 'http://www.w3.org/2000/svg';
  function proj(lat, lon) {
    return {
      x: (lon - GEO.view.lon0) * GEO.view.sx,
      y: (GEO.view.lat0 - lat) * GEO.view.sy
    };
  }
  function svgEl(name, attrs) {
    var el = document.createElementNS(NS, name);
    for (var k in attrs) { if (Object.prototype.hasOwnProperty.call(attrs, k)) { el.setAttribute(k, attrs[k]); } }
    return el;
  }
  function initMap() {
    mapEl.setAttribute('viewBox', '0 0 ' + GEO.view.w + ' ' + GEO.view.h);
    landEl.setAttribute('d', GEO.land || '');
    var lon, lat, x, y, line;
    for (lon = 35; lon <= 45; lon += 5) {
      x = (lon - GEO.view.lon0) * GEO.view.sx;
      line = svgEl('line', { x1: x.toFixed(1), y1: 0, x2: x.toFixed(1), y2: GEO.view.h });
      gratEl.appendChild(line);
    }
    for (lat = 15; lat <= 30; lat += 5) {
      y = (GEO.view.lat0 - lat) * GEO.view.sy;
      line = svgEl('line', { x1: 0, y1: y.toFixed(1), x2: GEO.view.w, y2: y.toFixed(1) });
      gratEl.appendChild(line);
    }
    for (var i = 0; i < GEO.refs.length; i++) {
      var p = proj(GEO.refs[i].lat, GEO.refs[i].lon);
      refsEl.appendChild(svgEl('circle', { class: 'sm__ref-dot', cx: p.x.toFixed(1), cy: p.y.toFixed(1), r: 1.9 }));
      var t = svgEl('text', { class: 'sm__ref-label', x: p.x.toFixed(1), y: (p.y - 3.6).toFixed(1) });
      t.textContent = GEO.refs[i].n;
      refsEl.appendChild(t);
    }
  }

  function coordCredit(src) {
    return String(src || '').indexOf('wikipedia') > -1
      ? T('الإحداثيات من ويكيبيديا')
      : T('الإحداثيات من OpenStreetMap');
  }

  function placeOf(ev) {
    var name = (ev.place && ev.place.name) || '';
    return GEO.places[name] || null;
  }

  function movePin(p, animate) {
    var q = proj(p.lat, p.lon);
    var at = 'translate(' + q.x.toFixed(2) + 'px,' + q.y.toFixed(2) + 'px)';
    if (!ANIM) {
      pinEl.setAttribute('transform', 'translate(' + q.x.toFixed(2) + ',' + q.y.toFixed(2) + ')');
      return;
    }
    if (!animate) { pinEl.classList.add('is-jump'); }
    pinEl.style.transform = at;
    if (!animate) {
      void pinEl.getBoundingClientRect();
      pinEl.classList.remove('is-jump');
    }
  }

  /* ---------- المسرح ---------- */

  function showEvent(i) {
    var ev = state.events[i];
    if (!ev) { return; }
    var first = state.index === -1 || !state.shownOnce;
    var p = placeOf(ev);

    yearB.textContent = yearText(ev);
    yearEm.textContent = (ev.yearCE === null || ev.yearCE === undefined) ? '' : ceLabel(ev.yearCE);

    if (p) {
      frameEl.classList.remove('is-symbol');
      movePin(p, !first);
      creditEl.textContent = (p.tier === 'approx' ? T('موقع تقريبي') + ' · ' : '') + coordCredit(p.src);
    } else {
      frameEl.classList.add('is-symbol');
      glyphEl.innerHTML = phaseOf(ev) === 'meccan' ? GLYPH_CUBE : GLYPH_DOME;
      creditEl.textContent = T('الموقع غير محدَّد');
    }
    state.shownOnce = true;

    if (ANIM && !first) {
      /* إعادة تشغيل الحركة: شيل الكلاس، اقرأ التخطيط مرّة، رجّعه */
      yearEl.classList.remove('is-in');
      void yearEl.offsetWidth;
      yearEl.classList.add('is-in');
      if (p) {
        var ring = pinEl.querySelector('.sm__pin-ring');
        if (ring) {
          ring.classList.remove('is-pulse');
          void ring.getBoundingClientRect();
          ring.classList.add('is-pulse');
        }
      }
      sweepEl.classList.remove('is-sweep');
      void sweepEl.offsetWidth;
      sweepEl.classList.add('is-sweep');
    }
  }

  /* ---------- البناء ---------- */

  function northMark() {
    var wrap = document.createElement('span');
    wrap.className = 'tl__north';
    wrap.setAttribute('aria-hidden', 'true');
    wrap.innerHTML = '<svg viewBox="0 0 14 20"><path d="M7 1.5 L11.4 12 L7 9.9 L2.6 12 Z"/><path d="M7 18.5 L7 11" class="tl__north-stem"/></svg>';
    return wrap;
  }

  function labelNode(text) {
    var el = document.createElement('span');
    el.className = 'tl__label';
    el.textContent = text;
    return el;
  }

  function cardFor(ev) {
    var card = document.createElement('div');
    card.className = 'sm__card';

    var meta = document.createElement('p');
    meta.className = 'sm__meta';
    var ph = document.createElement('span');
    ph.className = 'sm__phase';
    ph.textContent = T(phaseOf(ev) === 'meccan' ? 'مكية' : 'مدنية');
    var my = document.createElement('span');
    my.className = 'sm__meta-year';
    my.textContent = yearText(ev);
    meta.appendChild(ph);
    meta.appendChild(my);
    /* مدخل من غير سنة ميلادية (كارت النسب) ما بيعرضش «≈ null م» */
    if (ev.yearCE !== null && ev.yearCE !== undefined) {
      var mc = document.createElement('span');
      mc.className = 'sm__meta-ce';
      mc.textContent = ceLabel(ev.yearCE);
      meta.appendChild(mc);
    }
    card.appendChild(meta);

    var h = document.createElement('h2');
    h.className = 'sm__title';
    h.textContent = ev.title;
    card.appendChild(h);

    var note = null;
    if (ev.dateNote) {
      note = document.createElement('p');
      note.className = 'tl__note sm__note';
      note.hidden = true;
      var nb = document.createElement('b');
      nb.textContent = T('ملاحظة التاريخ');
      note.appendChild(nb);
      note.appendChild(document.createTextNode(': ' + ev.dateNote));
    }

    if (ev.disputed) {
      var flag = document.createElement('button');
      flag.type = 'button';
      flag.className = 'tl__flag sm__flag';
      flag.setAttribute('aria-expanded', 'false');
      flag.textContent = T('تاريخ مختلف فيه');
      flag.addEventListener('click', function () {
        if (!note) { return; }
        var open = note.hidden;
        note.hidden = !open;
        this.setAttribute('aria-expanded', open ? 'true' : 'false');
        this.classList.toggle('is-on', open);
        measure();
      });
      card.appendChild(flag);
    }

    if (note) { card.appendChild(note); }

    if (ev.summary) {
      var sum = document.createElement('p');
      sum.className = 'sm__summary';
      sum.textContent = ev.summary;
      card.appendChild(sum);
    }

    if (ev.detail && ev.detail.length) {
      var det = document.createElement('div');
      det.className = 'sm__detail';
      var dh = document.createElement('p');
      dh.className = 'sm__detail-h';
      dh.textContent = T('نصّ من الطبعة');
      det.appendChild(dh);
      for (var d = 0; d < ev.detail.length; d++) {
        var fig = document.createElement('figure');
        fig.className = 'sm__quote';
        var bq = document.createElement('blockquote');
        bq.dir = 'rtl';
        bq.lang = 'ar';
        bq.textContent = ev.detail[d].t;
        fig.appendChild(bq);
        var cap = document.createElement('figcaption');
        cap.className = 'sm__qsrc';
        cap.textContent = ev.detail[d].s;
        fig.appendChild(cap);
        det.appendChild(fig);
      }
      card.appendChild(det);
    }

    if (ev.people && ev.people.length) {
      var chips = document.createElement('div');
      chips.className = 'tl__chips';
      chips.appendChild(labelNode(T('الأشخاص')));
      for (var p = 0; p < ev.people.length; p++) {
        var c = document.createElement('span');
        c.className = 'tl__chip';
        c.textContent = ev.people[p];
        chips.appendChild(c);
      }
      card.appendChild(chips);
    }

    if (ev.place && ev.place.name) {
      var place = document.createElement('p');
      place.className = 'tl__place';
      place.appendChild(labelNode(T('المكان')));
      var pname = document.createElement('span');
      pname.className = 'tl__place-name';
      pname.textContent = ev.place.name;
      place.appendChild(pname);
      place.appendChild(northMark());
      card.appendChild(place);
    }

    if (ev.sources && ev.sources.length) {
      var wrap = document.createElement('div');
      wrap.className = 'tl__sources-wrap';
      wrap.appendChild(labelNode(T('المصادر')));
      var ul = document.createElement('ul');
      ul.className = 'tl__sources';
      for (var s = 0; s < ev.sources.length; s++) {
        var li2 = document.createElement('li');
        li2.textContent = ev.sources[s];
        ul.appendChild(li2);
      }
      wrap.appendChild(ul);
      card.appendChild(wrap);
    }

    return card;
  }

  function nodeFor(ev) {
    var li = document.createElement('li');
    li.className = 'sm__node';
    li.appendChild(cardFor(ev));
    return li;
  }

  function emptyNode() {
    var li = document.createElement('li');
    li.className = 'sm__node';
    var p = document.createElement('p');
    p.className = 'seerah__empty';
    p.textContent = T('لا نتائج');
    li.appendChild(p);
    return li;
  }

  function buildRail(n) {
    railEl.textContent = '';
    state.ticks = [];
    state.railYear = null;
    railEl.hidden = n < 2;
    for (var i = 0; i < n; i++) {
      var t = document.createElement('span');
      t.className = 'sm__tick';
      railEl.appendChild(t);
      state.ticks.push(t);
    }
    if (n >= 2) {
      var lab = document.createElement('span');
      lab.className = 'sm__rail-year';
      railEl.appendChild(lab);
      state.railYear = lab;
    }
  }

  function measure() {
    var n = state.nodes.length;
    state.tops = [];
    state.bottoms = [];
    var sp = scrollPos();
    for (var i = 0; i < n; i++) {
      var r = state.nodes[i].getBoundingClientRect();
      state.tops.push(r.top + sp);
      state.bottoms.push(r.bottom + sp);
    }
    var lr = listEl.getBoundingClientRect();
    state.listTop = lr.top + sp;
    state.listBottom = lr.bottom + sp;
  }

  /* الخط الرأسي يمتلئ بنسبة التمرير داخل القائمة: حساب حسابي من الأرقام
     المحفوظة، بلا أي قراءة تخطيط في كل إطار. */
  function railProgress() {
    if (!railEl) { return; }
    var sp = scrollPos();
    var vh = viewH();
    var a = state.listTop - vh * 0.7;
    var b = state.listBottom - vh;
    var p = b > a ? (sp - a) / (b - a) : 1;
    p = p < 0 ? 0 : (p > 1 ? 1 : p);
    if (Math.abs(p - state.railP) < 0.002) { return; }
    state.railP = p;
    railEl.style.setProperty('--p', p.toFixed(4));
  }

  function setCurrent(i) {
    var n = state.nodes.length;
    if (!n) {
      posEl.textContent = '';
      prevBtn.disabled = true;
      nextBtn.disabled = true;
      return;
    }
    i = Math.max(0, Math.min(n - 1, i));
    if (state.index === i) { return; }
    var prev = state.nodes[state.index];
    if (prev) { prev.classList.remove('is-on'); prev.removeAttribute('aria-current'); }
    var pt = state.ticks[state.index];
    if (pt) { pt.classList.remove('is-on'); }
    state.index = i;
    state.nodes[i].classList.add('is-on');
    state.nodes[i].setAttribute('aria-current', 'true');
    if (state.ticks[i]) { state.ticks[i].classList.add('is-on'); }
    posEl.textContent = T('{i} من {n}', { i: fmt(i + 1), n: fmt(n) });
    prevBtn.disabled = i === 0;
    nextBtn.disabled = i === n - 1;
    if (state.railYear && state.ticks[i] && state.events[i]) {
      state.railYear.textContent = yearText(state.events[i]);
      state.railYear.style.top = (state.ticks[i].offsetTop + state.ticks[i].offsetHeight / 2) + 'px';
    }
    paintMark();
    showEvent(i);
  }

  /* أول بطاقة لا تزال ظاهرة تحت المسرح = الحدث الحالي.
     يُقاس من الصفحة مباشرة (لا من أرقام محفوظة) حتى لا تفسد أي إعادة تخطيط الترتيب */
  function activeIndex() {
    var n = state.nodes.length;
    if (!n) { return 0; }
    var sp = scrollPos();
    var top = stageH() + 1 + sp;   /* حدّ المسرح بإحداثيات الصفحة */
    var vh = viewH();
    var vBottom = vh + sp;
    /* أول بطاقة لم ينتهِ آخرها فوق المسرح: بحث ثنائي على أرقام مقاسة مسبقًا */
    var lo = 0, hi = n - 1, first = n - 1;
    while (lo <= hi) {
      var mid = (lo + hi) >> 1;
      if (state.bottoms[mid] > top) { first = mid; hi = mid - 1; } else { lo = mid + 1; }
    }
    /* ثم نختار الأكثر ظهورًا بينها وبين التالية، حتى لا تُحسب ذيل البطاقة السابقة */
    var next = Math.min(first + 1, n - 1);
    function overlap(i) {
      var b = Math.min(state.bottoms[i], vBottom);
      var t = Math.max(state.tops[i], top);
      return b - t;
    }
    return (next !== first && overlap(next) > overlap(first)) ? next : first;
  }

  function go(i) {
    var n = state.nodes.length;
    if (!n) { return; }
    i = Math.max(0, Math.min(n - 1, i));
    measure();
    var y = Math.max(0, state.tops[i] - stageH() - 14);
    if (window.scrollTo) {
      try { window.scrollTo({ top: y, behavior: ANIM ? 'smooth' : 'auto' }); }
      catch (e) { window.scrollTo(0, y); }
    }
    setCurrent(i);
  }

  /* التمرير: إطار واحد لكل دفعة، والقراءة من الأرقام المحفوظة */
  var ticking = false;
  var remeasure = null;
  function onScroll() {
    if (ticking) { return; }
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      railProgress();
      setCurrent(activeIndex());
      /* الأرقام المحفوظة تقديرية للبطاقات اللي لسه ما اترسمتش (content-visibility)،
         فبنعيد القياس مرة واحدة بعد ما التمرير يهدى */
      if (remeasure) { clearTimeout(remeasure); }
      remeasure = setTimeout(function () {
        remeasure = null;
        measure();
        setCurrent(activeIndex());
      }, 250);
    });
  }

  function shownEvents() {
    var out = [];
    for (var i = 0; i < EVENTS.length; i++) {
      var ev = EVENTS[i];
      if (state.phase !== 'all' && phaseOf(ev) !== state.phase) { continue; }
      if (state.q && normalize(ev.title).indexOf(state.q) < 0) { continue; }
      out.push(ev);
    }
    return out;
  }

  var revealIO = null;
  function buildAnimations() {
    if (revealIO) { revealIO.disconnect(); revealIO = null; }
    if (!ANIM || !('IntersectionObserver' in window)) { return; }
    /* البطاقات اللي لسه تحت الشاشة تبدأ مخفيّة (كلاس is-anim) وتظهر لمّا
       القارئ يوصلها (كلاس is-in). اللي فوق الشاشة أصلًا ما يتلمسش. */
    var vh = viewH();
    var pending = [];
    for (var i = 0; i < state.nodes.length; i++) {
      var node = state.nodes[i];
      if (node.getBoundingClientRect().top < vh * 0.98) { continue; }
      node.classList.add('is-anim');
      pending.push(node);
    }
    if (!pending.length) { return; }
    revealIO = new IntersectionObserver(function (entries) {
      for (var e = 0; e < entries.length; e++) {
        if (!entries[e].isIntersecting) { continue; }
        entries[e].target.classList.add('is-in');
        revealIO.unobserve(entries[e].target);
      }
    }, { rootMargin: '0px 0px -2% 0px', threshold: 0 });
    for (var j = 0; j < pending.length; j++) { revealIO.observe(pending[j]); }
  }

  /* ---------- علامة الحفظ ----------
     موضع واحد محفوظ على جهاز الزائر، في نفس أسلوب بقية الموقع (localStorage).
     بيتحفظ بالمعرّف، فلو تغيّر ترتيب الأحداث أو اتغيّرت البيانات يفضل مربوطًا
     بالحدث نفسه مش برقمه. */
  var MARK_KEY = 'seerah.mark.v1';
  var mark = readMark();

  function readMark() {
    try {
      var raw = window.localStorage.getItem(MARK_KEY);
      if (!raw) { return null; }
      var o = JSON.parse(raw);
      return (o && typeof o.id === 'string' && o.id) ? o : null;
    } catch (e) { return null; }
  }

  function eventById(id) {
    for (var i = 0; i < EVENTS.length; i++) { if (EVENTS[i].id === id) { return EVENTS[i]; } }
    return null;
  }

  function writeMark(ev) {
    mark = { id: ev.id, title: ev.title, yearH: ev.yearH, at: Date.now() };
    try { window.localStorage.setItem(MARK_KEY, JSON.stringify(mark)); } catch (e) { /* التخزين محجوب */ }
    paintMark();
  }

  function clearMark() {
    mark = null;
    try { window.localStorage.removeItem(MARK_KEY); } catch (e) { /* تجاهل */ }
    paintMark();
  }

  /* الزرّ بيقول حالته: «حفظ» أو «محفوظ». والضغط على حدث محفوظ بيرفع العلامة. */
  function paintMark() {
    var known = mark && eventById(mark.id);
    if (mark && !known) { mark = null; try { window.localStorage.removeItem(MARK_KEY); } catch (e) { } }
    var on = !!mark && !!state.events[state.index] && state.events[state.index].id === mark.id;
    if (saveBtn) {
      saveBtn.textContent = on ? T('محفوظ ✓') : T('حفظ');
      saveBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      saveBtn.classList.toggle('is-on', on);
    }
    if (resumeEl) {
      if (!mark) {
        resumeEl.hidden = true;
      } else {
        var ev = known || eventById(mark.id);
        resumeEl.hidden = false;
        if (resumeTitle) { resumeTitle.textContent = (ev && ev.title) || mark.title || ''; }
        if (resumeMeta) {
          resumeMeta.textContent = ev ? (yearText(ev) + ' · ' + T(phaseOf(ev) === 'meccan' ? 'مكية' : 'مدنية')) : '';
        }
      }
    }
  }

  if (saveBtn) {
    saveBtn.addEventListener('click', function () {
      var ev = state.events[state.index];
      if (!ev) { return; }
      if (mark && mark.id === ev.id) { clearMark(); } else { writeMark(ev); }
    });
  }

  if (resumeEl) {
    resumeEl.addEventListener('click', function () {
      if (!mark) { return; }
      var ev = eventById(mark.id);
      if (!ev) { clearMark(); return; }
      var at = -1;
      for (var i = 0; i < state.events.length; i++) { if (state.events[i].id === mark.id) { at = i; break; } }
      if (at < 0) {
        /* محفوظ لكنه مش في القائمة المعروضة (مرحلة أو بحث): نرجّع الفلتر */
        state.phase = 'all';
        state.q = '';
        if (qEl) { qEl.value = ''; }
        for (var b = 0; b < segBtns.length; b++) {
          var on = segBtns[b].getAttribute('data-phase') === 'all';
          segBtns[b].classList.toggle('is-on', on);
          segBtns[b].setAttribute('aria-pressed', on ? 'true' : 'false');
        }
        render('index');
        for (var j = 0; j < state.events.length; j++) { if (state.events[j].id === mark.id) { at = j; break; } }
      }
      if (at >= 0) { go(at); }
    });
  }

  /* فهرس الأحداث: زرّ لكل سنة، بعدّد أحداثها، بيتولّد من نفس القائمة المعروضة
     فالمرحلة والبحث بيتأثّروا فيه. الفهرس مقفول افتراضيًا، والضغط بيقفل
     اللوحة ويروح لأول حدث في السنة. */
  function buildIndex() {
    if (!indexEl || !indexBody) { return; }
    indexBody.textContent = '';
    var events = state.events || [];
    if (!events.length) { indexEl.hidden = true; return; }
    indexEl.hidden = false;
    var i = 0;
    while (i < events.length) {
      var y = events[i].yearH, j = i + 1;
      while (j < events.length && events[j].yearH === y) { j++; }
      var n = j - i;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sm__index-btn';
      btn.setAttribute('data-at', String(i));
      var lab = document.createElement('span');
      lab.className = 'sm__index-year';
      lab.textContent = yearText(events[i]);
      var cnt = document.createElement('span');
      cnt.className = 'sm__index-count';
      cnt.textContent = n === 1 ? T('حدث واحد') : T('{n} أحداث', { n: fmtPlain(n) });
      btn.appendChild(lab);
      btn.appendChild(cnt);
      /* الاسم المسموع للقارئ: السنة والعدّد مفصولين، مش ملزوقين. */
      btn.setAttribute('aria-label', lab.textContent + ' — ' + cnt.textContent);
      indexBody.appendChild(btn);
      i = j;
    }
  }

  if (indexBody) {
    indexBody.addEventListener('click', function (e) {
      var b = e.target;
      while (b && b !== indexBody && b.tagName !== 'BUTTON') { b = b.parentNode; }
      if (!b || b === indexBody) { return; }
      var at = parseInt(b.getAttribute('data-at'), 10);
      if (isNaN(at)) { return; }
      if (indexEl) { indexEl.open = false; }
      go(at);
    });
  }

  function render(mode) {
    var prevIndex = state.index;
    var events = shownEvents();

    listEl.textContent = '';
    state.nodes = [];
    state.index = -1;
    state.shownOnce = false;
    for (var i = 0; i < events.length; i++) {
      var node = nodeFor(events[i]);
      listEl.appendChild(node);
      state.nodes.push(node);
    }
    state.events = events;
    if (!events.length) { listEl.appendChild(emptyNode()); }
    stageEl.hidden = !events.length;
    buildIndex();
    paintMark();
    buildRail(state.nodes.length);
    measure();

    if (!state.nodes.length) {
      setCurrent(0);
      posEl.textContent = '';
      return;
    }

    var start = 0;
    if (mode === 'keep' && prevIndex >= 0 && prevIndex < state.nodes.length) { start = prevIndex; }
    setCurrent(start);
    if (mode === 'top') {
      window.scrollTo(0, 0);
    } else {
      window.scrollTo(0, Math.max(0, state.tops[start] - stageH() - 10));
    }
    measure();
    buildAnimations();
    setCurrent(activeIndex());
  }

  qEl.addEventListener('input', function () {
    state.q = normalize(qEl.value);
    render('index');
  });

  for (var b = 0; b < segBtns.length; b++) {
    segBtns[b].addEventListener('click', function () {
      for (var m = 0; m < segBtns.length; m++) {
        segBtns[m].classList.toggle('is-on', segBtns[m] === this);
        segBtns[m].setAttribute('aria-pressed', segBtns[m] === this ? 'true' : 'false');
      }
      state.phase = this.getAttribute('data-phase');
      render('index');
    });
  }

  prevBtn.addEventListener('click', function () { go(state.index - 1); });
  nextBtn.addEventListener('click', function () { go(state.index + 1); });
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () {
    measure();
    setCurrent(activeIndex());
  });
  window.addEventListener('orientationchange', function () {
    setTimeout(function () {
      measure();
        setCurrent(activeIndex());
    }, 250);
  });

  initMap();
  I18N.start(function () { render('keep'); });
  render('index');

  if (document.fonts && document.fonts.ready && document.fonts.ready.then) {
    document.fonts.ready.then(function () {
      measure();
        setCurrent(activeIndex());
    });
  }
  window.addEventListener('load', function () {
    measure();
    setCurrent(activeIndex());
  });
})();
