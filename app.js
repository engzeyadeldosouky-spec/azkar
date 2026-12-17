(function () {
  'use strict';

  var DATA = window.ADHKAR_DATA;
  var QURAN = window.QURAN_DATA;
  var HADITH = window.HADITH_DATA;
  var I18N = window.I18N;
  if (!DATA) { return; }

  /* كل نصّ واجهة يمرّ من هنا؛ والمفتاح هو النصّ العربي نفسه */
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

  /* day: اليوم المحلي اللي العدّادات بتاعته محفوظة (YYYY-MM-DD) */
  var state = { view: 'morning', section: 'morning', counts: {}, day: null };

  var panel = document.getElementById('panel');
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.switch__btn[data-view]'));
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

  /* ---------- معاينة مؤقّتة: شكل عمود العدّ ----------
     عشرون شكلاً، ويُختار واحد عشوائيًا مرّة واحدة عند تحميل الصفحة، فيثبت
     للصفحة كلها (مافيش تغيير في منتصف الجلسة). ما بنحفظوش في المتصفح لأنها
     معاينة، والاختيار النهائي هيحلّ محلّها. */
  var PREVIEW_STYLE = 1 + Math.floor(Math.random() * 20);

  /* الشريط ده جوّا index.html، بس لو الزائر جاله قشرة قديمة من كاش عامل
     الخدمة (صفحة محفوظة قبل ما الشريط يتضاف) كان الزرّ يختفي تمامًا.
     فبنضمنه من الجافاسكريبت كمان: لو مش موجود، بنبنيه ونربطه. */
  function previewSvg() {
    var NS = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    var a = document.createElementNS(NS, 'path');
    a.setAttribute('d', 'M20.5 12a8.5 8.5 0 1 1-2.5-6');
    var b = document.createElementNS(NS, 'path');
    b.setAttribute('d', 'M20.5 3.5v5h-5');
    svg.appendChild(a);
    svg.appendChild(b);
    return svg;
  }

  function ensurePreviewBar() {
    var bar = document.getElementById('preview-bar');
    if (bar) { return; }
    var mast = document.querySelector('.masthead');
    if (!mast) { return; }
    bar = document.createElement('div');
    bar.className = 'preview';
    bar.id = 'preview-bar';
    var chip = document.createElement('span');
    chip.className = 'preview__chip';
    chip.id = 'preview-chip';
    chip.textContent = 'شكل ' + fmt(PREVIEW_STYLE);
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'preview__reload';
    btn.id = 'preview-reload';
    btn.setAttribute('aria-label', T('إعادة تحميل الصفحة لتجربة شكل آخر للعدّاد'));
    btn.title = T('إعادة تحميل لتجربة شكل آخر');
    btn.appendChild(previewSvg());
    btn.addEventListener('click', function () { window.location.reload(); });
    bar.appendChild(chip);
    bar.appendChild(btn);
    mast.insertBefore(bar, mast.firstChild);
  }

  function wirePreviewBar() {
    ensurePreviewBar();
    var chip = document.getElementById('preview-chip');
    var btn = document.getElementById('preview-reload');
    if (chip) { chip.textContent = 'شكل ' + fmt(PREVIEW_STYLE); }
    if (btn && !btn._wired) {
      btn._wired = true;
      btn.addEventListener('click', function () { window.location.reload(); });
    }
  }
  wirePreviewBar();

  /* الأقسام الممكنة هي التبويبات اللي في الصفحة نفسها، مفيش قايمة تانية.
     «النهاردة» مش تبويب، فمينفعش يبقى حالة توصلها — لا بالكيبورد ولا بالهاش
     ولا من قيمة قديمة محفوظة في المتصفح. */
  function tabViews() {
    var views = [];
    for (var i = 0; i < tabs.length; i++) { views.push(tabs[i].getAttribute('data-view')); }
    return views;
  }

  /* قوايم الأقسام: قسم لكل مصدر، ومجموعة «أذكار أخرى» لكل موقف،
     ومجموعة «فضائل». المفاتيح هي الحالات اللي بتتحفظ وبتوصل من الهاش. */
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
  /* «today» مش عرض: لوحة «النهاردة» مش مدخل، والوصول ليها بهاش قديم كان
     بيخفي الأذكار. الهاش القديم بقى يتجاهَل زي أي هاش مش معروف. */
  function isView(v) { return !!HUBS[v] || hasSection(v); }

  /* ---------- الحفظ ---------- */

  function read(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      if (!raw) { return fallback; }
      var val = JSON.parse(raw);
      return val === null || typeof val === 'undefined' ? fallback : val;
    } catch (e) { return fallback; }
  }

  function write(key, value) {
    try { window.localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* التخزين غير متاح */ }
  }

  /* العدّاد مربوط باليوم المحلي: كل يوم يبدأ كل ذكر من عدّه كامل.
     الحفظ القديم اللي مالوش تاريخ بيتعامل معاه إنه من يوم سابق (عدّادات
     جديدة)، والقسم المحفوظ بيفضل زي ما هو. */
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

  /* تغيّر اليوم المحلي (نصّ الليل): العدّادات بتبدأ من جديد، والتبويب
     المفتوح بيفضل مفتوح. بترجع true لو حصل تغيير فعلي. */
  function ensureDay() {
    var today = todayKey();
    if (state.day === today) { return false; }
    state.day = today;
    state.counts = {};
    save();
    return true;
  }

  /* ---------- الأذكار: الحساب ---------- */

  function entries() { return DATA[state.section] || []; }

  /* كل قسم عدّاداته لوحده؛ بننشئ الوعاء أول ما نحتاجه */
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

  /* النصّ كما هو؛ فقط يُعرض المرجع [..] في سطر أخفّ */
  function fillText(el, str) {
    var m = str.match(/^(.*?)\s*(\[[^\[\]]*\]\.?)\s*$/);
    if (!m) {
      el.textContent = str;
      return;
    }
    el.appendChild(document.createTextNode(m[1] + ' '));
    var ref = document.createElement('span');
    ref.className = 'card__ref';
    ref.textContent = m[2];
    el.appendChild(ref);
  }

  /* ---------- الأذكار: البناء ---------- */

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
    if (src || grade) {
      var meta = document.createElement('p');
      meta.className = 'card__fadl-src';
      meta.dir = 'rtl';
      if (src) { meta.appendChild(document.createTextNode(src)); }
      if (grade) {
        if (src) { meta.appendChild(document.createTextNode(' ')); }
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

  /* المصدر والتخريج: نصّ المصدر كما هو، بلا تصرّف */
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

  function buildCard(entry, index) {
    var card = document.createElement('article');
    card.className = 'card';
    card.setAttribute('data-n', String(entry.n));
    card.setAttribute('data-cstyle', String(PREVIEW_STYLE));

    var hit = document.createElement('button');
    hit.type = 'button';
    hit.className = 'card__hit';

    var body = document.createElement('div');
    body.className = 'card__body';

    /* عنوان الذكر جوّا الموقف (أذكار أخرى): بيظهر لما الموقف فيه أكتر من ذكر */
    if (entry.label) {
      var label = document.createElement('p');
      label.className = 'card__label';
      label.dir = 'rtl';
      label.textContent = entry.label;
      body.appendChild(label);
    }

    /* سطر التسمية اللي في المصدر (subtitle): في «أذكار متفرقة» و«فضل السور»
       المصدر بيعرض أوّل سطر عنوانًا للذكر، فبنعرضه عنوانًا مش نصًّا. النصّ
       الأصلي في data.js ما اتغيّرش؛ بنفصل السطر وقت العرض بس. */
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
    /* النصّ اللي في المصدر على أكتر من سطر يفضل على أسطره، ما يتلحمش في فقرة واحدة */
    if (bodyText.indexOf('\n') !== -1) { text.className += ' card__text--lines'; }
    fillText(text, bodyText);

    /* عمود العدّ: زخرفة فقط، بلا طبقة لمس خاصة. اللمس يمرّ لطبقة الكارت
       (.card__hit) زي ما كان، والرقم معلن أصلًا في الفوتر وفي aria-label. */
    var side = document.createElement('div');
    side.className = 'card__side';
    side.setAttribute('aria-hidden', 'true');
    var col = document.createElement('span');
    col.className = 'side__col';
    var sideFill = document.createElement('span');
    sideFill.className = 'side__fill';
    var sideNum = document.createElement('b');
    sideNum.className = 'side__n';
    var sideTot = document.createElement('b');
    sideTot.className = 'side__tot';
    sideTot.textContent = fmt(entry.count);
    col.appendChild(sideFill);
    col.appendChild(sideNum);
    col.appendChild(sideTot);
    side.appendChild(col);

    /* لوحة العدّاد: صندوق صغير مستدير جوّا الكارت نفسه، على حرفه الأيمن.
       الشكل اللي جوّاه هو نفسه الـ٢٠ شكل (side__col)، والزرار التلاتة فوقه. */
    var panel = document.createElement('div');
    panel.className = 'card__counter';

    var phead = document.createElement('div');
    phead.className = 'card__counter-head';

    var pDone = document.createElement('button');
    pDone.type = 'button';
    pDone.className = 'card__cbtn card__cbtn--done';
    pDone.textContent = '✓';
    pDone.setAttribute('aria-label', T('تمّ الذكر'));
    pDone.title = T('تمّ الذكر');
    pDone.addEventListener('click', function () {
      setCount(entry.n, entry.count);
      live.textContent = T('تمّ الذكر رقم {n}', { n: fmt(entry.n) });
    });

    var pReset = document.createElement('button');
    pReset.type = 'button';
    pReset.className = 'card__cbtn';
    pReset.textContent = '↺';
    pReset.setAttribute('aria-label', T('تصفير عدّاد الذكر'));
    pReset.title = T('تصفير العدّاد');
    pReset.addEventListener('click', function () {
      setCount(entry.n, 0);
      live.textContent = T('أُعيد عدّاد الذكر رقم {n}', { n: fmt(entry.n) });
    });

    var pMenuBtn = document.createElement('button');
    pMenuBtn.type = 'button';
    pMenuBtn.className = 'card__cbtn';
    pMenuBtn.textContent = '⋮';
    pMenuBtn.setAttribute('aria-label', T('خيارات العدّاد'));
    pMenuBtn.setAttribute('aria-expanded', 'false');
    pMenuBtn.title = T('خيارات');

    var pMenu = document.createElement('div');
    pMenu.className = 'card__counter-menu';
    pMenu.hidden = true;

    var mReset = document.createElement('button');
    mReset.type = 'button';
    mReset.className = 'card__counter-item';
    mReset.textContent = T('تصفير العدّاد');
    mReset.addEventListener('click', function () {
      setCount(entry.n, 0);
      live.textContent = T('أُعيد عدّاد الذكر رقم {n}', { n: fmt(entry.n) });
      closeMenu();
    });

    var mCopy = document.createElement('button');
    mCopy.type = 'button';
    mCopy.className = 'card__counter-item';
    mCopy.textContent = T('نسخ الذكر');
    mCopy.addEventListener('click', function () {
      var txt = text.textContent || '';
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(txt);
          live.textContent = T('نُسخ الذكر');
        }
      } catch (e) { /* المتصفح منع النسخ: بنسكت، ما فيش ضرر */ }
      closeMenu();
    });

    function closeMenu() {
      pMenu.hidden = true;
      pMenuBtn.setAttribute('aria-expanded', 'false');
      panel.classList.remove('is-menu');
    }

    pMenuBtn.addEventListener('click', function (ev) {
      ev.stopPropagation();
      var open = pMenu.hidden;
      pMenu.hidden = !open;
      pMenuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      panel.classList.toggle('is-menu', open);
    });

    pMenu.appendChild(mReset);
    pMenu.appendChild(mCopy);

    phead.appendChild(pDone);
    phead.appendChild(pReset);
    phead.appendChild(pMenuBtn);

    panel.appendChild(phead);
    panel.appendChild(side);
    panel.appendChild(pMenu);

    var row = document.createElement('div');
    row.className = 'card__row';
    row.appendChild(panel);
    row.appendChild(text);

    var foot = document.createElement('div');
    foot.className = 'card__foot';

    var repeat = document.createElement('span');
    repeat.className = 'card__repeat';
    repeat.textContent = fmt(entry.count);

    var remain = document.createElement('span');
    remain.className = 'card__remain';
    var word = document.createElement('span');
    word.textContent = T('بقي');
    var num = document.createElement('span');
    num.className = 'card__num';
    remain.appendChild(word);
    remain.appendChild(num);

    var done = document.createElement('span');
    done.className = 'card__done';
    done.textContent = T('تم');
    done.hidden = true;

    var reset = document.createElement('button');
    reset.type = 'button';
    reset.className = 'card__reset';
    reset.textContent = T('تصفير');
    reset.hidden = true;
    reset.addEventListener('click', function () {
      setCount(entry.n, 0);
      live.textContent = T('أُعيد عدّاد الذكر رقم {n}', { n: fmt(entry.n) });
    });

    foot.appendChild(repeat);
    foot.appendChild(remain);
    foot.appendChild(done);
    foot.appendChild(reset);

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
    /* الفضل بعد صفّ العدّاد حتى لا يتحرك العدّاد ولا زرّ التصفير عند فتحه */
    var fadl = buildFadl(entry, state.section) || buildRefs(entry);
    if (fadl) { body.appendChild(fadl); }
    card.appendChild(hit);
    card.appendChild(body);

    hit.addEventListener('click', function () { bump(entry, card); });

    card._refs = { hit: hit, num: num, remain: remain, done: done, reset: reset,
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
    r.num.textContent = fmt(left);
    /* العمود بيعرض نفس الرقم، والتعبئة نسبة ما تمّ (٠ إلى ١) */
    if (r.sideNum) { r.sideNum.textContent = fmt(left); }
    card.style.setProperty('--p', entry.count ? String(d / entry.count) : '0');
    card.style.setProperty('--cells', String(Math.min(entry.count, 10)));
    r.remain.hidden = finished;
    r.done.hidden = !finished;
    r.reset.hidden = d === 0;

    r.hit.setAttribute('aria-label', T(
      finished ? 'الذكر {n} من {total}، يُكرَّر {count} مرة، تمّ'
               : 'الذكر {n} من {total}، يُكرَّر {count} مرة، بقي {left}',
      { n: fmt(entry.n), total: fmt(entries().length), count: fmt(entry.count), left: fmt(left) }));
  }

  /* ---------- نغمة العدّ: نقرة قصيرة تُولَّد محليًا، لا ملف ولا شبكة ---------- */

  var audioCtx = null;

  function tick() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) { return; }
      if (!audioCtx) { audioCtx = new AC(); }
      if (audioCtx.state === 'suspended' && audioCtx.resume) { audioCtx.resume(); }
      var t0 = audioCtx.currentTime;
      var osc = audioCtx.createOscillator();
      var gain = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1180, t0);
      osc.frequency.exponentialRampToValueAtTime(760, t0 + 0.05);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(0.085, t0 + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.06);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.075);
    } catch (e) { /* الصوت غير متاح */ }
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
    /* إتمام الذكر بلمسة الزائر: ننقله بلطف للذكر اللي بعده */
    if (left === 0) { advanceFrom(card); }
  }

  /* ---------- الانتقال للذكر التالي بعد الإتمام ----------
     بينتقل بس لما الإتمام يحصل بلمسة على الكارت نفسه (bump)، وبعد مهلة قصيرة
     عشان الزائر يشوف «تم». وما بينتقلش لو الكارت خرج من الشاشة، ولا لو كان
     آخر ذكر في القسم، ولا مع التصفير (التصفير مش بيمرّ من هنا أصلًا). */

  var arriveTimer = null;
  var advanceTimer = null;

  /* ارتفاع أي شريط لاصق أو ثابت في أعلى الصفحة، عشان الكارت ما ينزلش تحته */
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

  function advanceFrom(card) {
    var refs = card._refs;
    if (!refs) { return; }
    var next = cards[refs.index + 1];
    if (!next) { return; }
    if (document.hidden) { return; }
    clearTimeout(advanceTimer);
    advanceTimer = setTimeout(function () {
      if (!stillThere(card) || document.hidden) { return; }
      var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      var top = next.getBoundingClientRect().top + (window.pageYOffset || document.documentElement.scrollTop)
                - stickyTop() - 10;
      window.scrollTo({ top: Math.max(0, top), behavior: reduce ? 'auto' : 'smooth' });
      next.classList.remove('card--arrive');
      void next.offsetWidth;
      next.classList.add('card--arrive');
      clearTimeout(arriveTimer);
      arriveTimer = setTimeout(function () { next.classList.remove('card--arrive'); }, 1700);
    }, 220);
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

  function render() {
    panel.textContent = '';
    cards = [];
    var list = entries();
    var frag = document.createDocumentFragment();
    for (var i = 0; i < list.length; i++) {
      var card = buildCard(list[i], i);
      cards.push(card);
      frag.appendChild(card);
    }
    panel.appendChild(frag);
    panel.setAttribute('aria-labelledby', document.getElementById('tab-' + state.section) ? 'tab-' + state.section : 'tab-sections');
    paintAll();
  }

  /* ---------- القرآن: فهرس مسطّح ---------- */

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

  /* نصف صفحة مصحف: من موضع الوقوف حتى نبلغ نصف حروف الصفحة التي يبدأ منها */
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
    if (!p) { return null; }        /* نصّ القرآن لسه ما وصلش */
    w = { date: todayKey(), s0: p.s0, a0: p.a0, s1: p.s1, a1: p.a1,
          start: p.start, end: p.end, done: false };
    write(WARD_KEY, w);
    return w;
  }

  /* نصّ القرآن ملف كبير (١.٤ م.ب) مش محتاجينه عشان الصفحة تظهر:
     بنجيبه بعد أول رسم، وبنعيد رسم كارت الورد لما يوصل.
     والترجمة كمان بتيجي وقت الحاجة بس. */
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

  /* في EN/FR يُعرض الاسم اللاتيني في أسطر الواجهة، والعربي يبقى في النصّ */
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

  /* ---------- النهاردة ---------- */

  function renderDate() {
    var el = document.getElementById('today-date');
    if (!el) { return; }
    var d = new Date();
    el.textContent = T(DAYS[d.getDay()]) + ' ' + fmt(d.getDate()) + ' ' +
      T(MONTHS[d.getMonth()]) + ' ' + I18N.numPlain(d.getFullYear());
  }

  /* حديثا اليوم من Hadeethenc: يُختار رقمهما هنا، ونصّهما يُحمَّل عند العرض */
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

  /* ---------- قوايم الأقسام ---------- */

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
    for (var i = 0; i < list.length; i++) {
      /* مواقف «أذكار أخرى»: اللي طلبه زياد الأول، وبعدين الباقي تحت فاصل */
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
      /* البوابات تظهر لما يكون جوّاها حاجة فعلًا */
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

  /* مكان الرجوع: الفضائل والأذكار الأخرى لكل واحد منها قايمته */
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

  /* ---------- التنقّل ---------- */

  function setView(view) {
    if (ensureDay()) { paintAll(); }
    wirePreviewBar();
    if (!isView(view)) { return; }
    state.view = view;
    var section = hasSection(view);
    if (section) { state.section = view; }
    save();

    /* التبويب المعلَّم: القسم اللي له تبويب بيعلّم تبويبه، وأي حاجة تانية
       بتتفتح من «الأقسام» فبتعلّم «الأقسام». */
    var mark = (view === 'morning' || view === 'evening') ? view
             : (section || HUBS[view] ? 'sections' : null);
    for (var i = 0; i < tabs.length; i++) {
      var t = tabs[i];
      var on = mark !== null && t.getAttribute('data-view') === mark;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.setAttribute('tabindex', on ? '0' : '-1');
    }
    if (mark === null && tabs.length) { tabs[0].setAttribute('tabindex', '0'); }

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

  /* ---------- إعادة الضبط ---------- */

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

  /* ---------- البدء ---------- */

  function fromHash() {
    var h = (location.hash || '').replace(/^#/, '');
    if (isView(h)) { setView(h); }
  }

  /* تبديل اللغة: يعيد بناء ما هو معروض الآن باللغة الجديدة */
  function applyLang() {
    disarm();
    if (state.view === 'today') { renderToday(); }
    else if (HUBS[state.view]) { setView(state.view); }
    else { render(); }
    paintProgress();
  }

  /* رجوع الزائر للتبويب بعد ما اليوم يتغيّر: العدّادات تتجدّد على طول،
     من غير إعادة تحميل ومن غير أي سؤال. */
  function dayRollover() {
    if (ensureDay()) { paintAll(); }
  }
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) { dayRollover(); }
  });
  window.addEventListener('focus', dayRollover);

  load();
  /* قيمة محفوظة قديمة (view: 'today') ما تسيبش الصفحة فاضية: بترجع للأذكار */
  if (!isView(state.view)) { state.view = 'morning'; state.section = 'morning'; }
  buildIndex();
  /* نصّ المصحف ١.٣٥ م.ب مش بينزل مع فتح الصفحة: صفحة الأذكار ما بتحتاجوش،
     ولوحة «النهاردة» وحدها هي اللي بتعرض ورد القرآن. بينزل أول مرة تُفتح
     اللوحة، وبعدها بيفضل محفوظ. */
  if (state.view === 'today') {
    ensureQuran(function () { renderToday(); });
  } else if (!HUBS[state.view]) {
    render();
  }
  I18N.start(applyLang);
  var startHash = (location.hash || '').replace(/^#/, '');
  if (isView(startHash)) { state.view = startHash; }
  setView(state.view);
  window.addEventListener('hashchange', fromHash);
})();
