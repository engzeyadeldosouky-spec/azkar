(function () {
  'use strict';

  var DATA = window.ADHKAR_DATA;
  var QURAN = window.QURAN_DATA;
  var HADITH = window.HADITH_DATA;
  var I18N = window.I18N;
  if (!DATA) { return; }

   
  function T(key, params) { return I18N.t(key, params); }

  var KEY = 'adhkar.progress.v1';
  var VIEW_KEY = 'adhkar.view.v1';
  var CURSOR_KEY = 'quran.cursor.v1';
  var WARD_KEY = 'quran.ward.v1';
  var TOTAL_AYAHS = QURAN ? QURAN.meta.ayahCount : 6236;

  function fmt(n) { return I18N.num(n); }

  var MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
                'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  var DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

   
  var state = { view: 'morning', section: 'morning', counts: {}, day: null };

  var panel = document.getElementById('panel');
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.tabbar__tab[data-view], .sheet__tile[data-view]'));
  var todayPanel = document.getElementById('today-panel');
  var adhkarView = document.getElementById('adhkar-view');
  var sectionsView = document.getElementById('sections-view');
  var otherView = document.getElementById('other-view');
  var fadlView = document.getElementById('fadl-view');
  var sectionsList = document.getElementById('sections-list');
  var otherList = document.getElementById('other-list');
  var fadlList = document.getElementById('fadl-list');
  var viewhead = document.getElementById('viewhead');
  var viewheadTitle = document.getElementById('viewhead-title');
  var viewheadBack = document.getElementById('viewhead-back');
  var todayFooter = document.getElementById('today-footer');
  var fill = document.getElementById('progress-fill');
  var bar = document.getElementById('progressbar');
  var elEntries = document.getElementById('progress-entries');
  var elReps = document.getElementById('progress-reps');
  var elDone = document.getElementById('section-done');
  var resetBtn = document.getElementById('reset');
  var live = document.getElementById('live');
  var cards = [];

  


 
  var PREVIEW_STYLE = 1 + Math.floor(Math.random() * 20);


  

 
  function tabViews() {
    var views = [];
    for (var i = 0; i < tabs.length; i++) {
      /* التبويبات اللي جوه ورقة «المزيد» وهي مقفولة مش بتتنقّل بالسهم */
      if (!tabs[i].getClientRects().length) { continue; }
      views.push(tabs[i].getAttribute('data-view'));
    }
    return views;
  }

  
 
  var SECTIONS = DATA.sections || { main: [], fadl: [], occasions: [] };
  var HUBS = { sections: true, other: true, fadl: true };
  var SECTION_MAP = {};

  (function () {
    var groups = [SECTIONS.main || [], SECTIONS.fadl || [], SECTIONS.occasions || []];
    for (var g = 0; g < groups.length; g++) {
      for (var i = 0; i < groups[g].length; i++) { SECTION_MAP[groups[g][i].key] = groups[g][i]; }
    }
  })();

  function hasSection(v) { return Object.prototype.hasOwnProperty.call(SECTION_MAP, v); }
  
 
  function isView(v) { return !!HUBS[v] || hasSection(v); }

   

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

  

 
  function load() {
    var saved = read(KEY, null);
    if (saved && typeof saved === 'object') {
      if (saved.date === todayKey() && saved.counts && typeof saved.counts === 'object') {
        state.counts = saved.counts;
      }
      if (typeof saved.section === 'string' && hasSection(saved.section)) {
        state.section = saved.section;
      }
    }
    state.day = todayKey();
    var view = read(VIEW_KEY, null);
    if (typeof view === 'string' && isView(view)) { state.view = view; }
    if (view && typeof view === 'object' && isView(view.view) && view.date === todayKey()) {
      state.view = view.view;
    }
  }

  function save() {
    write(KEY, { section: state.section, counts: state.counts, date: state.day });
    write(VIEW_KEY, { view: state.view, date: todayKey() });
  }

  
 
  function ensureDay() {
    var today = todayKey();
    if (state.day === today) { return false; }
    state.day = today;
    state.counts = {};
    save();
    return true;
  }

   

  function entries() { return DATA[state.section] || []; }

   
  function bucket(key) {
    if (!state.counts[key] || typeof state.counts[key] !== 'object') { state.counts[key] = {}; }
    return state.counts[key];
  }

  function doneFor(n) {
    var c = bucket(state.section)[n];
    return typeof c === 'number' && c > 0 ? c : 0;
  }

  function totals() {
    var list = entries();
    var reps = 0;
    var completed = 0;
    var repsDone = 0;
    for (var i = 0; i < list.length; i++) {
      var e = list[i];
      var d = Math.min(doneFor(e.n), e.count);
      reps += e.count;
      repsDone += d;
      if (d >= e.count) { completed++; }
    }
    return { entries: list.length, completed: completed, reps: reps, repsDone: repsDone };
  }

   
  function ayahEndNode(digits) {
    var wrap = document.createElement('span');
    wrap.className = 'ayah-end';
    wrap.appendChild(document.createTextNode('\u06dd'));
    var num = document.createElement('b');
    num.textContent = digits;
    wrap.appendChild(num);
    return wrap;
  }

  function markerNodes(str) {
    var frag = document.createDocumentFragment();
    var re = /\u06dd\s*([\u0660-\u0669]+)/g;
    var last = 0;
    var m;
    while ((m = re.exec(str))) {
      if (m.index > last) { frag.appendChild(document.createTextNode(str.slice(last, m.index))); }
      frag.appendChild(ayahEndNode(m[1]));
      last = re.lastIndex;
    }
    if (last < str.length) { frag.appendChild(document.createTextNode(str.slice(last))); }
    return frag;
  }

  function fillText(el, str) {
    var m = str.match(/^(.*?)\s*(\[[^\[\]]*\]\.?)\s*$/);
    if (!m) {
      el.appendChild(markerNodes(str));
      return;
    }
    el.appendChild(markerNodes(m[1] + ' '));
    var ref = document.createElement('span');
    ref.className = 'card__ref';
    ref.textContent = m[2];
    el.appendChild(ref);
  }

   

  function buildFadl(entry, section) {
    var body = (entry.fadl || '').trim();
    if (!body) { return null; }

    var box = document.createElement('details');
    box.className = 'card__fadl';

    var sum = document.createElement('summary');
    sum.className = 'card__fadl-sum';
    sum.textContent = T('فضل الذكر');
    box.appendChild(sum);

    var p = document.createElement('p');
    p.className = 'card__fadl-text';
    var trFadl = I18N.fadlTr(section, entry.n);
    if (trFadl) {
      p.lang = I18N.lang();
      p.dir = 'ltr';
      p.textContent = trFadl;
    } else {
      p.dir = 'rtl';
      p.textContent = body;
    }
    box.appendChild(p);

    var src = (entry.fadlSource || '').trim();
    var grade = (entry.grading || '').trim();
    if (src) {
      var meta = document.createElement('p');
      meta.className = 'card__fadl-src';
      meta.dir = 'rtl';
      meta.textContent = src;
      box.appendChild(meta);
    }
    if (grade) {
      var meta = document.createElement('p');
      meta.className = 'card__fadl-grade';
      meta.dir = 'rtl';
      {
        var badge = document.createElement('span');
        badge.className = 'card__grade' + (grade === 'ضعيف' ? ' is-weak' : '');
        badge.textContent = grade;
        meta.appendChild(badge);
        var gnote = (entry.gradingNote || '').trim();
        if (gnote) {
          var note = document.createElement('span');
          note.className = 'card__grade-note';
          note.dir = 'rtl';
          note.textContent = gnote;
          meta.appendChild(document.createTextNode(' '));
          meta.appendChild(note);
        }
        var gradeTr = T(grade);
        if (gradeTr !== grade) {
          var badgeTr = document.createElement('span');
          badgeTr.className = 'card__grade card__grade--tr' + (grade === 'ضعيف' ? ' is-weak' : '');
          badgeTr.lang = I18N.lang();
          badgeTr.dir = 'ltr';
          badgeTr.textContent = gradeTr;
          meta.appendChild(document.createTextNode(' '));
          meta.appendChild(badgeTr);
        }
      }
      box.appendChild(meta);
    }
    return box;
  }

   
  function buildRefs(entry) {
    var refs = entry.refs || [];
    if (!refs.length) { return null; }

    var box = document.createElement('details');
    box.className = 'card__fadl';

    var sum = document.createElement('summary');
    sum.className = 'card__fadl-sum';
    sum.textContent = T('المصدر والتخريج');
    box.appendChild(sum);

    for (var i = 0; i < refs.length; i++) {
      var ref = refs[i] || {};
      if (ref.t) {
        var head = document.createElement('p');
        head.className = 'card__refs-title';
        head.dir = 'rtl';
        head.textContent = ref.t;
        box.appendChild(head);
      }
      var lines = ref.b || [];
      for (var j = 0; j < lines.length; j++) {
        var line = document.createElement('p');
        line.className = 'card__fadl-text';
        line.dir = 'rtl';
        line.textContent = lines[j];
        box.appendChild(line);
      }
    }
    return box;
  }

  function buildNamesCard(entry, index) {
    var card = document.createElement('article');
    card.className = 'card card--names';
    card.setAttribute('data-n', String(entry.n));

    var body = document.createElement('div');
    body.className = 'card__body';

    var lines = String(entry.text || '').split('\n');
    var list = document.createElement('div');
    list.className = 'names';

    for (var i = 0; i < entry.names.length; i++) {
      var row = document.createElement('details');
      row.className = 'name-row';

      var sum = document.createElement('summary');
      sum.className = 'name-row__sum';
      sum.dir = 'rtl';
      sum.lang = 'ar';
      sum.textContent = entry.names[i];
      row.appendChild(sum);

      var mean = document.createElement('p');
      mean.className = 'name-row__text';
      mean.dir = 'rtl';
      mean.lang = 'ar';
      mean.textContent = (lines[i * 2 + 1] || '').trim();
      row.appendChild(mean);

      row.addEventListener('toggle', function () {
        if (!this.open) { return; }
        var open = list.querySelectorAll('details[open]');
        for (var k = 0; k < open.length; k++) {
          if (open[k] !== this) { open[k].open = false; }
        }
      });

      list.appendChild(row);
    }

    body.appendChild(list);

    var fadl = buildFadl(entry, state.section) || buildRefs(entry);
    if (fadl) { body.appendChild(fadl); }

    card.appendChild(body);
    card._refs = { entry: entry, index: index, names: true };
    return card;
  }

  function buildCard(entry, index) {
    if (entry.names && entry.names.length) { return buildNamesCard(entry, index); }

    var card = document.createElement('article');
    card.className = 'card';
    card.setAttribute('data-n', String(entry.n));
    card.setAttribute('data-cstyle', String(PREVIEW_STYLE));

    var hit = document.createElement('button');
    hit.type = 'button';
    hit.className = 'card__hit';

    var body = document.createElement('div');
    body.className = 'card__body';

     
    if (entry.label) {
      var label = document.createElement('p');
      label.className = 'card__label';
      label.dir = 'rtl';
      label.textContent = entry.label;
      body.appendChild(label);
    }

    

 
    var bodyText = entry.text;
    if (entry.sub) {
      var heading = document.createElement('p');
      heading.className = 'card__heading';
      heading.dir = 'rtl';
      heading.lang = 'ar';
      heading.textContent = entry.sub;
      body.appendChild(heading);
      if (bodyText.indexOf(entry.sub) === 0) {
        bodyText = bodyText.slice(entry.sub.length).replace(/^\n+/, '');
      }
    }

    var text = document.createElement('p');
    text.className = 'card__text';
    text.dir = 'rtl';
    text.lang = 'ar';
     
    if (bodyText.indexOf('\n') !== -1) { text.className += ' card__text--lines'; }
    fillText(text, bodyText);

    
 
    /* رقم العدّ: شارة كبيرة في يمين الكارت، من غير شريط جانبي */
    var head = document.createElement('div');
    head.className = 'card__head';
    var sideNum = document.createElement('span');
    sideNum.className = 'card__count';
    sideNum.setAttribute('aria-hidden', 'true');
    head.appendChild(sideNum);

    var row = document.createElement('div');
    row.className = 'card__row';
    row.appendChild(text);

    var foot = document.createElement('div');
    foot.className = 'card__foot';

    /* «١ من ٣»: أنت في التكرار الأول من ثلاثة */
    var prog = document.createElement('span');
    prog.className = 'card__prog';

    var done = document.createElement('span');
    done.className = 'card__done';
    done.textContent = T('تم');
    done.hidden = true;

    /* قائمة ⋮: إعادة العدّ أو تخطّي الذكر */
    var menuWrap = document.createElement('div');
    menuWrap.className = 'card__menu';
    var menuBtn = document.createElement('button');
    menuBtn.type = 'button';
    menuBtn.className = 'card__menu-btn';
    menuBtn.setAttribute('aria-label', T('خيارات الذكر'));
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.textContent = '\u22EE';
    var menu = document.createElement('div');
    menu.className = 'card__menu-pop';
    menu.hidden = true;
    var mReset = document.createElement('button');
    mReset.type = 'button';
    mReset.className = 'card__menu-item';
    mReset.textContent = T('إعادة العدّ');
    var mSkip = document.createElement('button');
    mSkip.type = 'button';
    mSkip.className = 'card__menu-item';
    mSkip.textContent = T('تخطّي هذا الذكر');
    menu.appendChild(mReset);
    menu.appendChild(mSkip);
    menuWrap.appendChild(menuBtn);
    menuWrap.appendChild(menu);

    function closeMenu() {
      menu.hidden = true;
      menuBtn.setAttribute('aria-expanded', 'false');
    }
    menuBtn.addEventListener('click', function (ev) {
      ev.stopPropagation();
      var open = menu.hidden;
      menu.hidden = !open;
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) {
        setTimeout(function () {
          document.addEventListener('click', closeMenu, { once: true });
        }, 0);
      }
    });
    menu.addEventListener('click', function (ev) { ev.stopPropagation(); });
    mReset.addEventListener('click', function () {
      closeMenu();
      setCount(entry.n, 0);
      live.textContent = T('أُعيد عدّاد الذكر رقم {n}', { n: fmt(cards.indexOf(card) + 1) });
    });
    mSkip.addEventListener('click', function () {
      closeMenu();
      advanceFrom(card);
    });

    foot.appendChild(prog);
    foot.appendChild(done);
    foot.appendChild(menuWrap);

    body.appendChild(head);
    body.appendChild(row);
    var dhikrTr = I18N.adhkarTr(state.section, entry.n);
    if (dhikrTr) {
      var trEl = document.createElement('p');
      trEl.className = 'card__tr';
      trEl.lang = I18N.lang();
      trEl.dir = 'ltr';
      trEl.textContent = dhikrTr;
      body.appendChild(trEl);
    }
    body.appendChild(foot);
     
    var fadl = buildFadl(entry, state.section) || buildRefs(entry);
    if (fadl) { body.appendChild(fadl); }
    card.appendChild(hit);
    card.appendChild(body);

    hit.addEventListener('click', function () { bump(entry, card); });

    card._refs = { hit: hit, prog: prog, done: done, menu: menu, menuBtn: menuBtn,
                   sideNum: sideNum, entry: entry, index: index };
    return card;
  }

  function paintCard(card) {
    var r = card._refs;
    var entry = r.entry;
    var d = Math.min(doneFor(entry.n), entry.count);
    var left = entry.count - d;
    var finished = left === 0;

    card.classList.toggle('is-done', finished);
    r.prog.textContent = T('{n} من {total}',
      { n: fmt(Math.min(d + 1, entry.count)), total: fmt(entry.count) });
     
    if (r.sideNum) { r.sideNum.textContent = fmt(left); }
    card.style.setProperty('--p', entry.count ? String(d / entry.count) : '0');
    card.style.setProperty('--cells', String(Math.min(entry.count, 10)));
    r.done.hidden = !finished;

    r.hit.setAttribute('aria-label', T(
      finished ? 'الذكر {n} من {total}، يُكرَّر {count} مرة، تمّ'
               : 'الذكر {n} من {total}، يُكرَّر {count} مرة، بقي {left}',
      { n: fmt(r.index + 1), total: fmt(entries().length), count: fmt(entry.count), left: fmt(left) }));
  }

   

  var audioCtx = null;

  /* نقرة عدّ الذكر: قطرة ماء (اختيار زياد، ٣١ ديسمبر ٢٠٢٦).
     ساين صاعد ٥٢٠→١٥٠٠ هرتز في ٣٥ مللي، وبعده هبوط ناعم لحد ١٠٠ مللي،
     والمدة الكلية ١٢٠ مللي. المستوى ٠.١٢ — أعلى شوية من القديم (٠.٠٨٥)
     عشان القطرة أنعم من التكة، ومن غير ما تبقى عالية على الودن. */
  var DROP = {
    type: 'sine',
    f0: 520,
    f1: 1500,
    rise: 0.035,
    attack: 0.002,
    decay: 0.100,
    total: 0.120,
    level: 0.12
  };

  function tick() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) { return; }
      if (!audioCtx) { audioCtx = new AC(); }
      if (audioCtx.state === 'suspended' && audioCtx.resume) { audioCtx.resume(); }
      var t0 = audioCtx.currentTime;
      var osc = audioCtx.createOscillator();
      var gain = audioCtx.createGain();
      osc.type = DROP.type;
      osc.frequency.setValueAtTime(DROP.f0, t0);
      osc.frequency.exponentialRampToValueAtTime(DROP.f1, t0 + DROP.rise);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(DROP.level, t0 + DROP.attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + DROP.decay);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(t0);
      osc.stop(t0 + DROP.total);
    } catch (e) {   }
  }

  /* لما عدّ ذكر يخلص: الصفحة بتنقل لوحدها للذكر اللي بعده وبتوسّطه في الشاشة. */
  function centerCard(card) {
    if (!card || !card.getBoundingClientRect) { return; }
    var bar = document.querySelector('.tabbar');
    var barH = bar ? bar.getBoundingClientRect().height : 0;
    var free = window.innerHeight - barH;
    var r = card.getBoundingClientRect();
    var y = (window.pageYOffset || document.documentElement.scrollTop) + r.top - ((free - r.height) / 2);
    var maxY = Math.max(0, (document.documentElement.scrollHeight || 0) - window.innerHeight);
    y = Math.round(Math.max(0, Math.min(y, maxY)));
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    try { window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' }); }
    catch (e) { window.scrollTo(0, y); }
    card.classList.remove('card--arrive');
    void card.offsetWidth;
    card.classList.add('card--arrive');
    clearTimeout(arriveTimer);
    arriveTimer = setTimeout(function () { card.classList.remove('card--arrive'); }, 1700);
  }

  function advanceFrom(card) {
    var refs = card && card._refs;
    if (!refs || !cards) { return; }
    var next = cards[refs.index + 1];
    /* آخر ذكر في القسم: ما فيش وين نروح، فالصفحة تفضل مكانها */
    if (!next) { return; }
    centerCard(next);
  }

  function bump(entry, card) {
    if (ensureDay()) { paintAll(); }
    var d = doneFor(entry.n);
    if (d >= entry.count) {
      live.textContent = T('تمّ هذا الذكر');
      return;
    }
    setCount(entry.n, d + 1);
    tick();
    var left = entry.count - (d + 1);
    live.textContent = left === 0 ? T('تم') : T('بقي {left}', { left: fmt(left) });
    card.classList.remove('pulse');
    void card.offsetWidth;
    card.classList.add('pulse');
     
    if (left === 0) { advanceFrom(card); }
  }

  


 

  var arriveTimer = null;
  var advanceTimer = null;

   
  function stickyTop() {
    var h = 0;
    var nodes = document.querySelectorAll('header, .masthead, .switch, .pbar, .player-bar');
    for (var i = 0; i < nodes.length; i++) {
      var cs = window.getComputedStyle(nodes[i]);
      if (cs.position !== 'sticky' && cs.position !== 'fixed') { continue; }
      var r = nodes[i].getBoundingClientRect();
      if (r.height > 0 && r.top < window.innerHeight * 0.5 && r.bottom > 0) {
        h = Math.max(h, r.bottom);
      }
    }
    return Math.round(h);
  }

  function stillThere(card) {
    var r = card.getBoundingClientRect();
    var vh = window.innerHeight || document.documentElement.clientHeight;
    return r.bottom > 0 && r.top < vh;
  }

  function setCount(n, value) {
    if (value <= 0) {
      delete bucket(state.section)[n];
    } else {
      bucket(state.section)[n] = value;
    }
    save();
    paintAll();
  }

  function paintAll() {
    for (var i = 0; i < cards.length; i++) { paintCard(cards[i]); }
    paintProgress();
  }

  function paintProgress() {
    var t = totals();
    elEntries.textContent = T('{done} من {total} ذكرًا', { done: fmt(t.completed), total: fmt(t.entries) });
    elReps.textContent = T('{done} من {total} تكرارًا', { done: fmt(t.repsDone), total: fmt(t.reps) });
    var pct = t.entries ? Math.round((t.completed / t.entries) * 100) : 0;
    fill.style.width = pct + '%';
    bar.setAttribute('aria-valuenow', String(pct));
    bar.setAttribute('aria-valuetext', T('{done} من {total}', { done: fmt(t.completed), total: fmt(t.entries) }));
    elDone.hidden = !(t.entries > 0 && t.completed === t.entries);
  }

  function buildNote(note) {
    if (!note || !note.text) { return null; }
    var p = document.createElement('p');
    p.className = 'section-note';
    p.dir = 'rtl';
    p.lang = 'ar';
    p.appendChild(document.createTextNode(note.text + ' '));
    if (note.link) {
      var a = document.createElement('a');
      a.href = note.link;
      a.target = '_blank';
      a.rel = 'noopener';
      a.textContent = note.linkLabel || 'المصدر';
      p.appendChild(a);
    }
    return p;
  }

  function render() {
    panel.textContent = '';
    cards = [];
    var list = entries();
    var show = list.length;
    var meta = SECTION_MAP[state.section];
    var note = meta && meta.note;
    var countless = !!(meta && meta.countless);
    var prog = document.querySelector('.progress');
    if (prog) { prog.hidden = countless; }
    var frag = document.createDocumentFragment();
    for (var i = 0; i < show; i++) {
      var card = buildCard(list[i], i);
      if (!(list[i].names && list[i].names.length)) { cards.push(card); }
      frag.appendChild(card);
      if (note && note.after === list[i].n) {
        var noteEl = buildNote(note);
        if (noteEl) { frag.appendChild(noteEl); }
      }
    }
    panel.appendChild(frag);
    panel.setAttribute('aria-labelledby', document.getElementById('tab-' + state.section) ? 'tab-' + state.section : 'tab-sections');
    paintAll();
  }

   

  var flat = [];
  var surahStart = {};

  function buildIndex() {
    if (!QURAN) { return; }
    for (var i = 0; i < QURAN.surahs.length; i++) {
      var s = QURAN.surahs[i];
      surahStart[s.n] = flat.length;
      for (var j = 0; j < s.ayahs.length; j++) {
        flat.push({ s: s.n, a: j + 1, p: s.pages[j], t: s.ayahs[j] });
      }
    }
  }

  function indexOfAyah(s, a) {
    if (!surahStart.hasOwnProperty(s)) { return -1; }
    var start = surahStart[s];
    var count = QURAN.surahs[s - 1].ayahs.length;
    if (a < 1 || a > count) { return -1; }
    return start + a - 1;
  }

  function cursor() {
    var c = read(CURSOR_KEY, null);
    if (c && typeof c.s === 'number' && typeof c.a === 'number' && indexOfAyah(c.s, c.a) >= 0) {
      return { s: c.s, a: c.a };
    }
    return { s: 1, a: 1 };
  }

  function setCursor(s, a) { write(CURSOR_KEY, { s: s, a: a }); }

  function todayKey() {
    var d = new Date();
    var m = d.getMonth() + 1;
    var day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' + m : m) + '-' + (day < 10 ? '0' + day : day);
  }

  function dayNumber() {
    var d = new Date();
    return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
  }

   
  function portionFrom(s, a) {
    if (!flat.length) { return null; }
    var idx = indexOfAyah(s, a);
    if (idx < 0) { idx = 0; }
    var page = flat[idx].p;
    var chars = 0;
    var i;
    for (i = idx; i < flat.length && flat[i].p === page; i++) { chars += flat[i].t.length; }
    for (i = idx - 1; i >= 0 && flat[i].p === page; i--) { chars += flat[i].t.length; }
    var target = chars / 2;
    var acc = 0;
    var end = idx;
    while (end < flat.length && acc < target && (end - idx) < 12) {
      acc += flat[end].t.length;
      end++;
    }
    if (end === idx) { end = Math.min(idx + 1, flat.length); }
    var last = flat[end - 1];
    return { s0: flat[idx].s, a0: flat[idx].a, s1: last.s, a1: last.a, start: idx, end: end - 1 };
  }

  function ward() {
    var w = read(WARD_KEY, null);
    if (w && w.date === todayKey() && typeof w.start === 'number' && flat[w.start]) {
      return w;
    }
    var c = cursor();
    var p = portionFrom(c.s, c.a);
    if (!p) { return null; }         
    w = { date: todayKey(), s0: p.s0, a0: p.a0, s1: p.s1, a1: p.a1,
          start: p.start, end: p.end, done: false };
    write(WARD_KEY, w);
    return w;
  }

  

 
  function loadScript(src, done) {
    var el = document.createElement('script');
    el.src = src;
    el.async = true;
    el.onload = done;
    el.onerror = done;
    document.head.appendChild(el);
  }

  function needTranslation() {
    try { return !!(I18N && I18N.lang && I18N.lang() !== 'ar'); } catch (e) { return false; }
  }

  function afterQuranLoaded(after) {
    QURAN = window.QURAN_DATA;
    flat = [];
    surahStart = {};
    buildIndex();
    after();
  }

  function ensureQuran(after) {
    if (window.QURAN_DATA) { after(); return; }
    var cache = window.QuranCache;
    var cached = cache ? cache.get() : null;
    if (cached) {
      cache.inject(cached);
      afterQuranLoaded(after);
      return;
    }
    loadScript('quran-data.js', function () {
      if (cache) { cache.prime(); }
      afterQuranLoaded(after);
    });
  }

  function surahName(n) { return QURAN.surahs[n - 1].name; }

   
  function surahLabel(n) {
    return I18N.isAr() ? surahName(n) : (I18N.surahLatin(n) || surahName(n));
  }

  function basmalaNode() {
    var tr = I18N.basmalaTr();
    var el = document.createElement('span');
    el.className = 'basmala';
    el.style.display = 'block';
    el.dir = 'rtl';
    el.lang = 'ar';
    el.textContent = QURAN.meta.basmala;
    if (!tr) { return el; }
    var wrap = document.createElement('span');
    wrap.className = 'portion__basmala';
    wrap.style.display = 'block';
    wrap.appendChild(el);
    var tp = document.createElement('span');
    tp.className = 'basmala__tr';
    tp.style.display = 'block';
    tp.lang = I18N.lang();
    tp.dir = 'ltr';
    tp.textContent = tr;
    wrap.appendChild(tp);
    return wrap;
  }

  function ayahNode(text, num, s) {
    var tr = I18N.ayahTr(s, num);
    if (!tr) {
      var frag = document.createDocumentFragment();
      frag.appendChild(document.createTextNode(text + ' '));
      var badge = document.createElement('span');
      badge.className = 'ayah__num';
      badge.textContent = fmt(num);
      badge.setAttribute('aria-label', T('الآية {n}', { n: fmt(num) }));
      frag.appendChild(badge);
      return frag;
    }
    var wrap = document.createElement('span');
    wrap.className = 'portion__verse';
    var ar = document.createElement('span');
    ar.className = 'portion__ar';
    ar.dir = 'rtl';
    ar.lang = 'ar';
    ar.appendChild(document.createTextNode(text + ' '));
    var b = document.createElement('span');
    b.className = 'ayah__num';
    b.textContent = fmt(num);
    ar.appendChild(b);
    wrap.appendChild(ar);
    var tp = document.createElement('span');
    tp.className = 'portion__tr';
    tp.lang = I18N.lang();
    tp.dir = 'ltr';
    tp.textContent = tr;
    wrap.appendChild(tp);
    return wrap;
  }

   

  function renderDate() {
    var el = document.getElementById('today-date');
    if (!el) { return; }
    var d = new Date();
    el.textContent = T(DAYS[d.getDay()]) + ' ' + fmt(d.getDate()) + ' ' +
      T(MONTHS[d.getMonth()]) + ' ' + I18N.numPlain(d.getFullYear());
  }

   
  var HE_CHUNKS = {}, HE_WAIT = {};
  window.HE_CHUNK = function (name, arr) { HE_CHUNKS[name] = arr; };
  function heLoad(i, cb) {
    var n = 'c' + ('000' + i).slice(-3);
    if (HE_CHUNKS[n]) { cb(HE_CHUNKS[n]); return; }
    if (HE_WAIT[n]) { HE_WAIT[n].push(cb); return; }
    HE_WAIT[n] = [cb];
    var s = document.createElement('script');
    s.src = 'he/chunk/' + n + '.js';
    s.async = true;
    s.onload = function () {
      var a = HE_CHUNKS[n] || [], q = HE_WAIT[n]; delete HE_WAIT[n];
      for (var i = 0; i < q.length; i++) { q[i](a); }
    };
    s.onerror = function () {
      var q = HE_WAIT[n]; delete HE_WAIT[n];
      for (var i = 0; i < q.length; i++) { q[i](null); }
    };
    document.head.appendChild(s);
  }

  function hadithOfDay() {
    var L = window.HE_DAILY;
    if (!L || !L.length) { return []; }
    var n = L.length;
    var day = dayNumber();
    var i1 = ((day * 2) % n + n) % n;
    var i2 = ((day * 2 + 1) % n + n) % n;
    return [L[i1], L[i2]];
  }

  function hadithCard(row, index) {
    var card = document.createElement('article');
    card.className = 'card card--hadith';

    var body = document.createElement('div');
    body.className = 'card__body';

    var kicker = document.createElement('h3');
    kicker.className = 'kicker';
    kicker.textContent = index === 0 ? T('حديث اليوم') : T('الحديث الثاني');

    var text = document.createElement('p');
    text.className = 'card__text';
    text.dir = 'rtl';
    text.lang = 'ar';
    text.textContent = T('جارٍ التحميل…');

    var meta = document.createElement('div');
    meta.className = 'hadith__meta';

    body.appendChild(kicker);
    body.appendChild(text);
    body.appendChild(meta);
    card.appendChild(body);

    heLoad(row[1], function (arr) {
      var rec = null;
      if (arr) {
        for (var i = 0; i < arr.length; i++) {
          if (String(arr[i][0]) === String(row[0])) { rec = arr[i]; break; }
        }
      }
      if (!rec) { text.textContent = T('تعذّر تحميل الحديث.'); return; }
      text.textContent = rec[2];
      meta.textContent = '';

      var grade = document.createElement('span');
      grade.className = 'hadith__grade';
      grade.dir = 'rtl';
      grade.lang = 'ar';
      var label = document.createElement('b');
      label.textContent = T('الحكم: ');
      grade.appendChild(label);
      grade.appendChild(document.createTextNode(rec[6]));
      meta.appendChild(grade);

      if (rec[7]) {
        var sep = document.createElement('span');
        sep.className = 'hadith__sep';
        sep.setAttribute('aria-hidden', 'true');
        meta.appendChild(sep);
        var tk = document.createElement('span');
        tk.className = 'hadith__num';
        tk.dir = 'rtl';
        tk.lang = 'ar';
        tk.textContent = T('التخريج') + ': ' + rec[7];
        meta.appendChild(tk);
      }

      var a = document.createElement('a');
      a.className = 'hadith__src';
      a.href = rec[8];
      a.target = '_blank';
      a.rel = 'noopener';
      a.textContent = 'Hadeethenc.com';
      meta.appendChild(document.createTextNode(' '));
      meta.appendChild(a);
    });

    return card;
  }

  function renderToday() {
    renderDate();

    var list = document.getElementById('hadith-list');
    if (list) {
      list.textContent = '';
      var picks = hadithOfDay();
      for (var i = 0; i < picks.length; i++) {
        list.appendChild(hadithCard(picks[i], i));
      }
    }

    renderPortion();
  }

  function renderPortion() {
    var textEl = document.getElementById('portion-text');
    var whereEl = document.getElementById('portion-where');
    var statEl = document.getElementById('portion-stat');
    var doneBtn = document.getElementById('portion-done');
    var nextEl = document.getElementById('portion-next');
    var cardEl = document.getElementById('portion-card');
    if (!textEl || !QURAN || !flat.length) { return; }

    var w = ward();

    textEl.textContent = '';
    var currentSurah = 0;
    for (var i = w.start; i <= w.end; i++) {
      var ay = flat[i];
      if (ay.s !== currentSurah) {
        currentSurah = ay.s;
        if (i > w.start) {
          var br = document.createElement('span');
          br.className = 'portion__where';
          br.style.display = 'block';
          br.style.margin = '0.4rem 0 0';
          var nm = document.createElement('span');
          nm.className = 'gold-name';
          nm.textContent = surahName(ay.s);
          br.appendChild(nm);
          textEl.appendChild(br);
        }
        if (ay.a === 1 && ay.s !== 1 && ay.s !== 9) {
          textEl.appendChild(basmalaNode());
        }
      }
      textEl.appendChild(ayahNode(ay.t, ay.a, ay.s));
    }

    var range;
    if (w.s0 === w.s1) {
      range = (w.a0 === w.a1
        ? T('الآية {n}', { n: fmt(w.a0) })
        : T('الآيات {a}–{b}', { a: fmt(w.a0), b: fmt(w.a1) }));
    } else {
      range = T('الآية {a} — ثم {surah} · الآية {b}', { a: fmt(w.a0), surah: surahLabel(w.s1), b: fmt(w.a1) });
    }
    whereEl.textContent = '';
    var sName = document.createElement('span');
    sName.className = 'gold-name';
    sName.textContent = surahLabel(w.s0);
    whereEl.appendChild(sName);
    whereEl.appendChild(document.createTextNode(' · ' + range + T(' · صفحة {page}', { page: fmt(flat[w.start].p) })));

    var count = w.end - w.start + 1;
    var readBefore = w.start;
    statEl.textContent = T(count === 1
      ? 'ورد اليوم {count} آية · أتممت {done} من {total} آية'
      : 'ورد اليوم {count} آيات · أتممت {done} من {total} آية',
      { count: fmt(count), done: fmt(readBefore), total: fmt(TOTAL_AYAHS) });

    cardEl.classList.toggle('is-done', !!w.done);
    if (w.done) {
      doneBtn.textContent = T('تمّ ورد اليوم');
      doneBtn.disabled = true;
      var after = flat[w.end + 1];
      nextEl.hidden = false;
      nextEl.textContent = after
        ? T('غدًا: {surah} · الآية {n}', { surah: surahLabel(after.s), n: fmt(after.a) })
        : T('غدًا نبدأ من أول المصحف، تمّت الختمة.');
    } else {
      doneBtn.textContent = T('تمّت القراءة');
      doneBtn.disabled = false;
      nextEl.hidden = true;
    }
  }

  function finishPortion() {
    var w = ward();
    if (w.done) { return; }
    var after = flat[w.end + 1];
    if (after) {
      setCursor(after.s, after.a);
    } else {
      setCursor(1, 1);
    }
    w.done = true;
    write(WARD_KEY, w);
    renderPortion();
    live.textContent = T('حُفظ موضعك. غدًا يبدأ الورد من حيث انتهيت.');
  }

   

  function sectionDone(key) {
    var list = DATA[key] || [];
    var map = state.counts[key] || {};
    var done = 0;
    for (var i = 0; i < list.length; i++) {
      if ((map[list[i].n] || 0) >= list[i].count) { done++; }
    }
    return done;
  }

  function countLabel(n) {
    if (I18N.lang && I18N.lang() !== 'ar') { return T('{n} أذكار', { n: fmt(n) }); }
    if (n === 1) { return T('ذكر واحد'); }
    if (n === 2) { return T('ذكران'); }
    if (n >= 3 && n <= 10) { return T('{n} أذكار', { n: fmt(n) }); }
    return T('{n} ذكرًا', { n: fmt(n) });
  }

  function sectionCard(sec, hub, quietSingle) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'sections__card' + (hub ? ' sections__card--hub' : '');
    btn.setAttribute('data-view', sec.key);

    var title = document.createElement('span');
    title.className = 'sections__title';
    title.textContent = sec.title;
    btn.appendChild(title);

    var count = document.createElement('span');
    count.className = 'sections__count';
    if (hub) {
      count.textContent = sec.countText || '';
    } else {
      var total = (DATA[sec.key] || []).length;
      var done = sectionDone(sec.key);
      if (done > 0) {
        count.textContent = T('{done} من {total}', { done: fmt(done), total: fmt(total) });
      } else if (!(quietSingle && total <= 1)) {
        count.textContent = countLabel(total);
      }
    }
    btn.appendChild(count);

    btn.addEventListener('click', function () { setView(sec.key); });
    return btn;
  }

  function renderIndex(listEl, list, group) {
    if (!listEl) { return; }
    listEl.textContent = '';
    var frag = document.createDocumentFragment();
    var dividerAdded = false;
    /* يوم عرفة (٩ ذي الحجة) بيظهر قسمه في أول الفهرس، من غير ما يتغيّر
       مكانه في «أذكار أخرى» بقية السنة. */
    if (group === 'sections' && window.BunyanHijri && window.BunyanHijri.isArafah()) {
      for (var oi = 0; oi < (SECTIONS.occasions || []).length; oi++) {
        if (SECTIONS.occasions[oi].key === 'o1') { frag.appendChild(sectionCard(SECTIONS.occasions[oi], false, false)); break; }
      }
    }
    for (var i = 0; i < list.length; i++) {
       
      if (group === 'other' && !dividerAdded && i > 0 && !list[i].named && list[i - 1].named) {
        var sep = document.createElement('p');
        sep.className = 'sections__divider';
        sep.textContent = T('مواقف أخرى');
        frag.appendChild(sep);
        dividerAdded = true;
      }
      frag.appendChild(sectionCard(list[i], false, group === 'other'));
    }
    if (group === 'sections') {
       
      if ((SECTIONS.occasions || []).length) {
        frag.appendChild(sectionCard({
          key: 'other', title: T('أذكار أخرى'),
          countText: T('{n} موقفًا', { n: fmt((SECTIONS.occasions || []).length) })
        }, true));
      }
      if ((SECTIONS.fadl || []).length) {
        frag.appendChild(sectionCard({
          key: 'fadl', title: T('فضائل'),
          countText: T('{n} أقسام', { n: fmt((SECTIONS.fadl || []).length) })
        }, true));
      }
    }
    listEl.appendChild(frag);
  }

   
  function backTo(key) {
    var i;
    for (i = 0; i < (SECTIONS.fadl || []).length; i++) {
      if (SECTIONS.fadl[i].key === key) { return 'fadl'; }
    }
    for (i = 0; i < (SECTIONS.occasions || []).length; i++) {
      if (SECTIONS.occasions[i].key === key) { return 'other'; }
    }
    return 'sections';
  }

  function paintViewHead() {
    if (!viewhead) { return; }
    var key = state.section;
    var show = key !== 'morning' && key !== 'evening' && hasSection(key);
    viewhead.hidden = !show;
    if (!show) { return; }
    if (viewheadTitle) { viewheadTitle.textContent = (SECTION_MAP[key] && SECTION_MAP[key].title) || ''; }
    if (viewheadBack) {
      viewheadBack.setAttribute('data-back', backTo(key));
      viewheadBack.textContent = T('رجوع');
    }
  }

  if (viewheadBack) {
    viewheadBack.addEventListener('click', function () {
      var to = viewheadBack.getAttribute('data-back') || 'sections';
      setView(to);
    });
  }

   


  /* ---- أذكار الوقت: الصباح / المساء / النوم ----
     التاب في الشريط السفلي بيغيّر اسمه وأيقونته والقسم اللي بيفتحه حسب وقت اليوم:
     من الفجر للعصر «أذكار الصباح»، من العصر للعشاء «أذكار المساء»،
     من العشاء للفجر «أذكار النوم». المواقيت بتتحسب من مكان المستخدم لو محدّد
     في صفحة المواقيت (salah.place.v1)، وإلا ساعات ثابتة ٥ / ١٥ / ١٩. */
  var PHASE_FIXED = { fajr: 5, asr: 15, isha: 19 };
  var PHASE_ICON = {
    morning: '<path d="M3.4 18.4h17.2"/><path d="M7 18.4a5 5 0 0 1 10 0"/><path d="M12 4.4v2.4"/><path d="M5.6 7.9l1.6 1.6"/><path d="M18.4 7.9l-1.6 1.6"/>',
    evening: '<path d="M3.4 18.4h17.2"/><path d="M7 18.4a5 5 0 0 1 10 0"/><path d="M12 3.6v6.2"/><path d="M9.6 7.6 12 10l2.4-2.4"/>',
    sleep: '<path d="M19.9 14.3A8.3 8.3 0 0 1 9.7 4.1 8.5 8.5 0 1 0 19.9 14.3Z"/>'
  };
  var PHASE_LABEL = { morning: 'أذكار الصباح', evening: 'أذكار المساء', sleep: 'أذكار النوم' };
  var PHASE_VIEW = { morning: 'morning', evening: 'evening', sleep: 'cat11' };

  function readStore(key) {
    try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { return null; }
  }

  function phaseNow(date) {
    date = date || new Date();
    var forced = (location.search.match(/[?&]phase=(morning|evening|sleep)/) || [])[1];
    if (forced) { return { key: forced, view: PHASE_VIEW[forced], label: PHASE_LABEL[forced], src: 'forced' }; }
    var place = readStore('salah.place.v1');
    var opts = readStore('salah.opts.v1') || {};
    if (place && typeof place.lat === 'number' && typeof place.lon === 'number' && window.SalahTimes) {
      try {
        var t = window.SalahTimes.dayTimes(date, place,
          window.SalahTimes.methodById(opts.method || 'egypt'), opts.asr === 2 ? 2 : 1);
        if (t && t.fajr && t.asr && t.isha) {
          var ts = date.getTime(), key;
          if (ts < +t.fajr || ts >= +t.isha) { key = 'sleep'; }
          else if (ts < +t.asr) { key = 'morning'; }
          else { key = 'evening'; }
          return { key: key, view: PHASE_VIEW[key], label: PHASE_LABEL[key], src: 'prayer',
                   fajr: +t.fajr, asr: +t.asr, isha: +t.isha };
        }
      } catch (e) {}
    }
    var h = date.getHours() + date.getMinutes() / 60;
    var key2 = (h >= PHASE_FIXED.fajr && h < PHASE_FIXED.asr) ? 'morning'
             : (h >= PHASE_FIXED.asr && h < PHASE_FIXED.isha) ? 'evening' : 'sleep';
    return { key: key2, view: PHASE_VIEW[key2], label: PHASE_LABEL[key2], src: 'fixed' };
  }

  function paintTab(ph) {
    var tab = document.getElementById('tab-morning');
    if (!tab) { return; }
    tab.setAttribute('data-view', ph.view);
    tab.setAttribute('aria-label', ph.label);
    tab.setAttribute('title', ph.label);
    var icon = tab.querySelector('.tabbar__icon');
    if (icon) { icon.innerHTML = PHASE_ICON[ph.key]; }
    var lbl = tab.querySelector('.tabbar__label');
    if (lbl) { lbl.setAttribute('data-i18n', ph.label); lbl.textContent = ph.label; }
  }

  function applyPhase(ph) {
    paintTab(ph);
    state.phase = ph;
  }

  function setView(view) {
    if (ensureDay()) { paintAll(); }
    if (!isView(view)) { return; }
    var moved = state.view !== view;
    state.view = view;
    var section = hasSection(view);
    if (section) { state.section = view; }
    save();

    
 
    /* التبويب النشط في الشريط السفلي: قسم الأذكار (صباح/مساء) أو الأقسام.
       تبويب الأذكار في الشريط بيفضل مضيء في الصباح والمساء الاتنين،
       والورقة بتوضّح القسم اللي انت فيه. */
    var phaseView = (state.phase && state.phase.view) || 'morning';
    /* لو المستخدم فتح قسم أذكار معيّن بنفسه، التاب يتبع الصفحة اللي هو فيها
       (نفس قاعدة إن الشريط يطابق الصفحة)، والوقت بيحدّد الافتراضي بس. */
    if (view === 'morning' || view === 'evening') {
      paintTab({ key: view, view: view, label: PHASE_LABEL[view] });
      phaseView = view;
    }
    var adhkarOn = (view === phaseView);
    var mark = adhkarOn ? phaseView : (section || HUBS[view] ? 'sections' : null);
    for (var i = 0; i < tabs.length; i++) {
      var t = tabs[i];
      var on = mark !== null && t.getAttribute('data-view') === mark;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      if (t.getAttribute('data-view') === 'morning') { t.classList.toggle('is-on', adhkarOn); }
    }

    if (todayPanel) { todayPanel.hidden = view !== 'today'; }
    if (sectionsView) { sectionsView.hidden = view !== 'sections'; }
    if (otherView) { otherView.hidden = view !== 'other'; }
    if (fadlView) { fadlView.hidden = view !== 'fadl'; }
    if (adhkarView) { adhkarView.hidden = !section; }
    if (todayFooter) { todayFooter.hidden = view !== 'today'; }

    if (view === 'today') {
      ensureQuran(function () { renderToday(); });
    } else if (view === 'sections') {
      renderIndex(sectionsList, SECTIONS.main || [], 'sections');
    } else if (view === 'other') {
      renderIndex(otherList, SECTIONS.occasions || [], 'other');
    } else if (view === 'fadl') {
      renderIndex(fadlList, SECTIONS.fadl || [], 'fadl');
    } else {
      disarm();
      paintViewHead();
      render();
    }

     
    if (moved) { window.scrollTo(0, 0); }
  }

  for (var i = 0; i < tabs.length; i++) {
    (function (tab) {
      tab.addEventListener('click', function () {
        setView(tab.getAttribute('data-view'));
      });
      tab.addEventListener('keydown', function (ev) {
        if (ev.key !== 'ArrowLeft' && ev.key !== 'ArrowRight') { return; }
        var order = tabViews();
        if (order.length < 2) { return; }
        ev.preventDefault();
        var at = order.indexOf(state.view);
        var step = ev.key === 'ArrowLeft' ? 1 : -1;
        var next = order[(at + step + order.length) % order.length];
        setView(next);
        var target = document.getElementById('tab-' + next);
        if (target) { target.focus(); }
      });
    })(tabs[i]);
  }

   

  var armed = false;
  var armTimer = null;

  function disarm() {
    armed = false;
    clearTimeout(armTimer);
    if (!resetBtn) { return; }
    resetBtn.classList.remove('is-armed');
    resetBtn.textContent = T('إعادة ضبط هذا القسم');
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', function () {
      if (!armed) {
        armed = true;
        resetBtn.classList.add('is-armed');
        resetBtn.textContent = T('اضغط مرة أخرى للتأكيد');
        armTimer = setTimeout(disarm, 4000);
        return;
      }
      disarm();
      state.counts[state.section] = {};
      save();
      paintAll();
      live.textContent = T('أُعيد ضبط تقدّم هذا القسم');
    });
  }

  var doneBtn = document.getElementById('portion-done');
  if (doneBtn) { doneBtn.addEventListener('click', finishPortion); }

   

  function fromHash() {
    var h = (location.hash || '').replace(/^#/, '');
    if (isView(h)) { setView(h); }
  }

   
  function applyLang() {
    disarm();
    if (state.view === 'today') { renderToday(); }
    else if (HUBS[state.view]) { setView(state.view); }
    else { render(); }
    paintProgress();
  }

  
 
  function dayRollover() {
    if (ensureDay()) { paintAll(); }
  }
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) { dayRollover(); }
  });
  window.addEventListener('focus', dayRollover);

  load();
   
  if (!isView(state.view)) { state.view = 'morning'; state.section = 'morning'; }
  buildIndex();
  

 
  if (state.view === 'today') {
    ensureQuran(function () { renderToday(); });
  } else if (!HUBS[state.view]) {
    render();
  }
  I18N.start(applyLang);
  var startHash = (location.hash || '').replace(/^#/, '');
  var phase = phaseNow();
  applyPhase(phase);
  window.__adhkarPhase = phase;
  var forcedPhase = /[?&]phase=(morning|evening|sleep)/.test(location.search);
  var explicitHash = startHash && !forcedPhase && !(window.__bootDefaultHash && startHash === 'morning');
  if (isView(startHash) && explicitHash) { state.view = startHash; }
  else if (!explicitHash) { state.view = phase.view; }
  setView(state.view);

  /* لو الوقت اتغيّر والصفحة مفتوحة: نحدّث التاب، ولو المستخدم واقف على تاب الأذكار ننقله للقسم الجديد */
  function phaseTick() {
    var next = phaseNow();
    var prev = state.phase || {};
    if (next.key === prev.key && next.view === prev.view) { return; }
    var wasOnAdhkar = (state.view === prev.view || state.view === 'morning' || state.view === 'evening');
    applyPhase(next);
    window.__adhkarPhase = next;
    if (wasOnAdhkar) { setView(next.view); }
    else { setView(state.view); }
  }
  setInterval(phaseTick, 60000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { phaseTick(); } });
  window.addEventListener('hashchange', fromHash);
})();
