







 
(function () {
  'use strict';

  var WARD_NAME = 'ورد';
  var STORE_KEY = 'binyan.ward.v1';
  var CAP_REVIEWS = 2;
  var MAX_GAP = 120;
  var MAX_EXTRA = 3;

  

 
  var AR_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

  var RAW = (window.WARD_ITEMS || []);
  var ITEMS = RAW.map(function (r) {
    return {
      id: 'nawawi-' + r[0],
      kind: 'الأربعون النووية',
      text: r[1],
      count: null,
      source: r[2],
      grade: r[3] || '',
      isnad: r[8] || '',
      matn: r[9] || '',
      takhrij: r[10] || '',
      takhrijSrc: r[11] || '',
      explain: {
        meaning: r[4] || '',
        words: r[5] || [],
        why: r[6] || '',
        srcLabel: r[7] ? 'الموسوعة الحديثية — حديث ' + ar(r[7]) : '',
        srcUrl: r[7] ? 'https://hadeethenc.com/ar/browse/hadith/' + r[7] : '',
        none: !r[7]
      }
    };
  });
  var BY_ID = {};
  ITEMS.forEach(function (it) { BY_ID[it.id] = it; });

   



  /* فصل الإسناد عن المتن: المتن يبدأ من ذكر النبي ﷺ في آخر السلسلة.
     لو ملقيناش علامة واضحة، النصّ كله يتحسب متن — مش بنقصّ من عندنا. */
  var MATN_MARKERS = [
    'قَالَ رَسُولُ اللَّهِ', 'قَالَ رَسُولُ اللَّه', 'أَنَّ رَسُولَ اللَّهِ', 'أَنَّ رَسُولَ اللَّه',
    'عَنِ النَّبِيِّ', 'عَنِ النَّبِيّ', 'أَنَّ النَّبِيَّ', 'أَنَّ النَّبِيّ', 'قَالَ النَّبِيُّ', 'قَالَ النَّبِيّ'
  ];
  function splitHadith(text) {
    var t = String(text || '');
    var best = -1;
    for (var i = 0; i < MATN_MARKERS.length; i++) {
      var idx = t.indexOf(MATN_MARKERS[i]);
      if (idx > 40 && (best === -1 || idx < best)) { best = idx; }
    }
    if (best === -1) { return { isnad: '', matn: t }; }
    return { isnad: t.slice(0, best), matn: t.slice(best) };
  }

  function textHtml(item, cls) {
    var open = '<p class="ward__text' + (cls ? ' ' + cls : '') + '">';
    var matn = item.matn || item.text;
    if (item.isnad) {
      return open + '<span class="ward__isnad">' + item.isnad + '</span>' +
        '<span class="ward__matn">' + matn + '</span></p>';
    }
    return open + '<span class="ward__matn">' + matn + '</span></p>';
  }

  /* ترتيب البطاقة: المتن ← الإسناد ← التخريج ← الشرح */
  function sectionsHtml(item) {
    var matn = item.matn || item.text;
    var h = '<div class="ward__sec"><p class="ward__seclabel">المتن</p>' +
      '<p class="ward__text"><span class="ward__matn">' + matn + '</span></p></div>';
    if (item.isnad) {
      h += '<div class="ward__sec ward__sec--isnad"><p class="ward__seclabel">الإسناد</p>' +
        '<p class="ward__isnad">' + item.isnad + '</p></div>';
    }
    return h;
  }

  function ar(n) {
    return String(n).replace(/[0-9]/g, function (d) { return AR_DIGITS[+d]; });
  }

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function todayKey() { return ymd(new Date()); }
  function parseYmd(s) {
    var p = String(s).split('-');
    return new Date(+p[0], +p[1] - 1, +p[2]);
  }
  function addDays(key, n) {
    var d = parseYmd(key);
    d.setDate(d.getDate() + n);
    return ymd(d);
  }
  function prettyDate(key) {
    var d = parseYmd(key);
    try {
      return new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long' }).format(d);
    } catch (e) {
      return ar(d.getDate()) + '/' + ar(d.getMonth() + 1);
    }
  }

  function load() {
    var raw = null;
    try { raw = window.localStorage.getItem(STORE_KEY); } catch (e) { raw = null; }
    var st = null;
    if (raw) { try { st = JSON.parse(raw); } catch (e) { st = null; } }
    if (!st || typeof st !== 'object' || st.v !== 1) {
      st = { v: 1, items: {}, streak: { last: null, count: 0 }, session: null };
    }
    if (!st.items || typeof st.items !== 'object') { st.items = {}; }
    if (!st.mem || typeof st.mem !== 'object') { st.mem = {}; }
    if (!st.streak || typeof st.streak !== 'object') { st.streak = { last: null, count: 0 }; }
    return st;
  }

  function save(st) {
    try { window.localStorage.setItem(STORE_KEY, JSON.stringify(st)); } catch (e) {   }
  }

  function byId(id) { return BY_ID[id] || null; }

   

  

 
  var EPOCH = new Date(2024, 0, 1);
  function dayNumber() {
    var d = new Date();
    var a = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    return Math.round((a.getTime() - EPOCH.getTime()) / 86400000);
  }
  function freshToday(st, skip) {
    var n = ITEMS.length;
    if (!n) { return null; }
    /* بالترتيب: أول حديث لسه مااتعملهوش، من أول السلسلة — ومن غير اللي داخل ورد اليوم خلاص */
    for (var k = 0; k < n; k++) {
      var it = ITEMS[k];
      if (skip && skip[it.id]) { continue; }
      if (!st.items[it.id]) { return it; }
    }
    return null;
  }

  
 
  function extraPick(st, session) {
    var n = ITEMS.length;
    if (!n) { return null; }
    var inQueue = {};
    session.queue.forEach(function (q) { inQueue[q.id] = true; });
    for (var k = 0; k < n; k++) {
      var it = ITEMS[k];
      if (st.items[it.id] || inQueue[it.id]) { continue; }
      return it;
    }
    return null;
  }

  function buildSession(st, today) {
    var due = [];
    var fresh = [];
    ITEMS.forEach(function (it) {
      var s = st.items[it.id];
      var mem = !!(st.mem && st.mem[it.id]);
      if (s && s.due) { if (s.due <= today) { due.push(it); } }
      else if (mem) { due.push(it); }   /* متعلَّم عليه → مراجعة، مش حفظ جديد */
      else { fresh.push(it); }
    });
    due.sort(function (a, b) {
      var da = (st.items[a.id] && st.items[a.id].due) || '', db = (st.items[b.id] && st.items[b.id].due) || '';
      return da < db ? -1 : (da > db ? 1 : 0);
    });

    var queue = [];
    var taken = {};
    due.slice(0, CAP_REVIEWS).forEach(function (it) { queue.push({ id: it.id, kind: 'review' }); taken[it.id] = true; });
    var freshPick = freshToday(st, taken);
    if (freshPick) { queue.push({ id: freshPick.id, kind: 'new' }); }

    return {
      date: today,
      extras: 0,
      queue: queue.map(function (q) { return { id: q.id, kind: q.kind, step: 0, done: false, grade: null, gap: null }; }),
      index: 0
    };
  }

  function ensureSession(st) {
    var today = todayKey();
    if (!st.session || st.session.date !== today || !Array.isArray(st.session.queue)) {
      st.session = buildSession(st, today);
      save(st);
    }
    return st.session;
  }

  function nextGap(prev, grade) {
    var prevGap = prev && prev.gap ? prev.gap : 0;
    if (grade === 'forgot') { return 1; }
    if (grade === 'hard') { return prevGap ? Math.min(MAX_GAP, Math.max(2, Math.round(prevGap * 1.3))) : 2; }
    return prevGap ? Math.min(MAX_GAP, Math.max(3, Math.round(prevGap * 2.5))) : 3;
  }

  function gradeItem(st, id, grade) {
    var today = todayKey();
    var prev = st.items[id] || null;
    var gap = nextGap(prev, grade);
    st.items[id] = {
      due: addDays(today, gap),
      gap: gap,
      reps: (prev && prev.reps ? prev.reps : 0) + 1,
      last: grade,
      seen: prev && prev.seen ? prev.seen : today
    };

     
    var s = st.streak;
    if (s.last !== today) {
      s.count = (s.last && s.last === addDays(today, -1)) ? (s.count || 0) + 1 : 1;
      s.last = today;
    }
    save(st);
    return gap;
  }

   

  var el = {};
  var ui = { toast: '', browse: null };

  function $(id) { return document.getElementById(id); }

  function words(text) {
    return String(text).split(/\s+/).filter(function (w) { return w.length; });
  }

  function explainHtml(item) {
    var ex = item.explain || {};
    var hasWords = ex.words && ex.words.length;
    var ibn = ibnRajabHtml(item);
    if (!ex.meaning && !hasWords && !ex.why) {
      if (ibn) {
        return '<details class="ward__explain"><summary>الشرح</summary><div class="ward__explain-body">' +
          ibn + '</div></details>';
      }
      return '<details class="ward__explain"><summary>الشرح</summary><div class="ward__explain-body">' +
        '<p>مفيش شرح للحديث ده في الموسوعة الحديثية ولا في شرح ابن رجب — بنعرض نصّه وتخريجه بس، ' +
        'ومنكتبش شرح من عندنا.</p></div></details>';
    }
    var html = '<details class="ward__explain"><summary>الشرح</summary><div class="ward__explain-body">';
    if (ex.meaning) {
      html += '<p class="ward__label">المعنى</p><p>' + ex.meaning + '</p>';
    }
    if (ex.meaning2) { html += '<p>' + ex.meaning2 + '</p>'; }
    if (hasWords) {
      html += '<p class="ward__label">الكلمات</p><dl class="ward__gloss">';
      ex.words.forEach(function (w) {
        html += '<div><dt>' + w[0] + '</dt><dd>' + w[1] + '</dd></div>';
      });
      html += '</dl>';
    }
    if (ex.why) {
      html += '<p class="ward__label">الفوائد</p><p>' + ex.why + '</p>';
    }
    if (ex.srcUrl) {
      html += '<p class="ward__explain-src">الشرح ومعاني الكلمات من <a href="' + ex.srcUrl +
              '" target="_blank" rel="noopener noreferrer">' + ex.srcLabel + '</a>.</p>';
    }
    if (ibn) { html += ibn; }
    html += '</div></details>';
    return html;
  }

  /* اقتباس قصير من شرح ابن رجب، منسوب للكتاب والصفحة ولينك الصفحة على ذهبي */
  var IBN_BOOK = { name: 'جامع العلوم والحكم', author: 'ابن رجب الحنبلي', tahqiq: 'تحقيق ماهر الفحل', bookUrl: 'https://thahabi.org/book/414' };
  function ibnRajabHtml(item) {
    var n = Number(String(item.id).replace('nawawi-', ''));
    var row = (window.IBN_RAJAB || {})[n];
    if (!row || !row.t) { return ''; }
    var url = 'https://thahabi.org/book/414/read/' + row.p;
    return '<div class="ward__ibn">' +
      '<p class="ward__label">من شرح ابن رجب</p>' +
      '<p class="ward__ibn-text">' + row.t + '</p>' +
      '<p class="ward__ibn-src">' + IBN_BOOK.name + ' — ' + IBN_BOOK.author + '، ' + IBN_BOOK.tahqiq +
      '، ص ' + ar(row.p) + ' · <a href="' + url + '" target="_blank" rel="noopener noreferrer">الصفحة على ذهبي</a></p>' +
      '</div>';
  }

  function sourceHtml(item) {
    var bits = (item.grade ? '<b>' + item.grade + '</b> · ' : '') + item.source;
    if (item.takhrij) { bits += '<span class="ward__takhrij">' + item.takhrij.replace(/^\.\s*/, '') + '</span>'; }
    if (item.takhrijSrc) {
      bits += '<span class="ward__takhrijsrc">التخريج من ' +
        '<a href="' + item.takhrijSrc + '" target="_blank" rel="noopener noreferrer">الموسوعة الحديثية — الدرر السنية</a></span>';
    }
    if (item.fadl) { bits += '<br>الفضل: ' + item.fadl; }
    return '<p class="ward__source"><span class="ward__seclabel">التخريج</span>' + bits + '</p>';
  }

  function stepLabel(step) {
    var names = ['اقرأ', 'أخفي الكلمات', 'من حفظك', 'قيّم'];
    return 'خطوة ' + ar(step + 1) + ' من ٤ · ' + names[step];
  }

  function render() {
    if (!ITEMS.length) {
      var box = document.getElementById('ward-stage') || document.body;
      box.innerHTML = '<div class="ward__card"><p class="ward__text">' +
        '<span class="ward__matn">تعذّر تحميل الأحاديث. جرّب تحديث الصفحة.</span></p></div>';
      return;
    }
    var st = load();
    var session = ensureSession(st);
    if (ui.browse) { renderBrowse(st); renderIndex(st); renderCheer(st); return; }
    renderHeader(st, session);
    renderStage(st, session);
    renderIndex(st);
    renderCheer(st);
  }

  function renderHeader(st, session) {
    if (el.title) { el.title.textContent = WARD_NAME; }
    document.title = WARD_NAME + ' — بنيان';

    var total = session.queue.length;
    var done = session.queue.filter(function (q) { return q.done; }).length;
    var pct = total ? Math.round((done / total) * 100) : 100;
    el.bar.style.width = pct + '%';

    var streak = st.streak.count || 0;
    el.streak.innerHTML = streak > 0
      ? '<i aria-hidden="true"></i>سلسلة <b>' + ar(streak) + '</b> ' + (streak === 1 ? 'يوم' : 'أيام')
      : '<i aria-hidden="true"></i>لسه مفيش سلسلة';

    if (total) {
      el.line.textContent = ar(Math.min(done + 1, total)) + ' من ' + ar(total) + ' في ورد اليوم';
    } else {
      el.line.textContent = 'مفيش ورد لليوم';
    }
  }

  function renderStage(st, session) {
    var stage = el.stage;
    stage.innerHTML = '';

    if (!session.queue.length) { stage.innerHTML = doneHtml(st) + moreHtml(st, session); bindDone(st); bindMore(st, session); return; }

    var current = session.queue[session.index];
    if (!current || current.done) {
      var pending = -1;
      for (var i = 0; i < session.queue.length; i++) {
        if (!session.queue[i].done) { pending = i; break; }
      }
      if (pending === -1) { stage.innerHTML = doneHtml(st) + moreHtml(st, session); bindDone(st); bindMore(st, session); return; }
      session.index = pending;
      save(st);
      current = session.queue[pending];
    }

    var item = byId(current.id);
    if (!item) { stage.innerHTML = doneHtml(st) + moreHtml(st, session); bindDone(st); bindMore(st, session); return; }

    var html = '<div class="ward__card">';
    html += '<p class="ward__tagrow"><span class="ward__tag">' + item.kind + '</span>';
    if (item.count) { html += '<span class="ward__count">تُقال ' + ar(item.count) + ' مرات</span>'; }
    if (current.kind === 'review') { html += '<span class="ward__count">· مراجعة</span>'; }
    html += '<span class="ward__step">' + stepLabel(current.step) + '</span>';
    html += memBtn(item); 
    html += '</p>';

    if (current.step === 0) {
      html += '<h2 class="ward__htitle">' + hadithTitle(item) + '</h2>';
      html += sectionsHtml(item);
      html += sourceHtml(item);
      html += explainHtml(item);
      html += '<div class="ward__actions"><button class="ward__btn ward__btn--main" type="button" data-act="to-words">تمام، أخفي الكلمات</button></div>';
    } else if (current.step === 1) {
      if (item.isnad) { html += '<p class="ward__isnad ward__isnad--static">' + item.isnad + '</p>'; }
      html += '<p class="ward__words" id="ward-words">';
      words(item.matn || item.text).forEach(function (w, k) {
        html += '<button class="ward__word' + (k === 0 ? '' : ' is-hidden') + '" type="button" data-w="' + k + '">' + w + '</button> ';
      });
      html += '</p>';
      html += '<button class="ward__nextword" type="button" data-act="next-word">الكلمة اللي بعدها ↓</button>';
      html += sourceHtml(item);
      html += explainHtml(item);
      html += '<div class="ward__actions">' +
        '<button class="ward__btn ward__btn--ghost" type="button" data-act="reveal-all">اكشف الكل</button>' +
        '<button class="ward__btn ward__btn--main" type="button" data-act="to-veil">أخفِ النص كله</button>' +
        '</div>';
    } else if (current.step === 2) {
      if (item.isnad) { html += '<p class="ward__isnad ward__isnad--static">' + item.isnad + '</p>'; }
      html += '<div id="ward-veil-slot">' + veilHtml() + '</div>';
      html += sourceHtml(item);
      html += explainHtml(item);
      html += '<div class="ward__actions"><button class="ward__btn ward__btn--main" type="button" data-act="reveal-veil">اكشف</button></div>';
    } else {
      html += textHtml(item, 'ward__text--sm');
      html += sourceHtml(item);
      html += explainHtml(item);
      html += '<div class="ward__grades">' +
        '<button class="ward__btn ward__btn--main" type="button" data-grade="easy">سهل<small>بعد فترة أطول</small></button>' +
        '<button class="ward__btn" type="button" data-grade="hard">صعب<small>قريب</small></button>' +
        '<button class="ward__btn ward__btn--ghost" type="button" data-grade="forgot">نسيت<small>بكرة</small></button>' +
        '</div>';
    }

    var pos = ITEMS.indexOf(item);
    var hasPrev = pos > 0;
    var hasNext = pos > -1 && pos < ITEMS.length - 1;
    html += '<div class="ward__navrow">' +
      '<button class="ward__navbtn" type="button" data-nav="prev" aria-label="الحديث السابق"' + (hasPrev ? '' : ' disabled') + '>‹ السابق</button>' +
      '<button class="ward__navbtn" type="button" data-nav="next" aria-label="الحديث التالي"' + (hasNext ? '' : ' disabled') + '>التالي ›</button>' +
      '</div>';
    html += '<p class="ward__toast" role="status">' + ui.toast + '</p>';
    html += '</div>';
    html += moreHtml(st, session);
    stage.innerHTML = html;
    bindStage(st, session, current, item);
  }

  function veilHtml() {
    return '<div class="ward__veil"><p>النص مخفي. اقرأه من حفظك بصوت مسموع،<br>ولمّا تخلص اضغط «اكشف».</p></div>';
  }

  function doneHtml(st) {
    var next = null;
    ITEMS.forEach(function (it) {
      var s = st.items[it.id];
      if (s && s.due) { if (!next || s.due < next) { next = s.due; } }
    });
    var html = '<div class="ward__done"><h2>خلصت ورد اليوم</h2>';
    html += '<p>مفيش جديد ولا مراجعة كمان. الباقي بكرة، من غير ما تحمل همّ حاجة.</p>';
    if (next && next > todayKey()) { html += '<p>أقرب مراجعة: ' + prettyDate(next) + '.</p>'; }
    html += '<button class="ward__btn ward__btn--ghost" type="button" data-act="review-today">راجع حديث النهاردة</button>';
    html += '</div>';
    return html;
  }

  
 
  function moreLeft(session) {
    var left = MAX_EXTRA - (session.extras || 0);
    return left > 0 && !!extraPick(load(), session) ? left : 0;
  }

  function moreHtml(st, session) {
    var left = MAX_EXTRA - (session.extras || 0);
    if (left <= 0) { return ''; }
    if (!extraPick(st, session)) { return ''; }
    return '<div class="ward__more"><button class="ward__btn ward__btn--ghost" type="button" data-act="more">' +
      'المزيد · باقي ' + ar(left) + (left === 1 ? ' حديث' : ' أحاديث') + '</button></div>';
  }

  function bindMore(st, session) {
    var btn = el.stage.querySelector('[data-act="more"]');
    if (!btn) { return; }
    btn.addEventListener('click', function () {
      if ((session.extras || 0) >= MAX_EXTRA) { return; }
      var extra = extraPick(st, session);
      if (!extra) { return; }
      session.extras = (session.extras || 0) + 1;
      session.queue.push({ id: extra.id, kind: 'new', step: 0, done: false, grade: null, gap: null });
      session.index = session.queue.length - 1;
      ui.toast = '';
      save(st);
      render();
    });
  }

  function bindDone(st) {
    var btn = el.stage.querySelector('[data-act="review-today"]');
    if (!btn) { return; }
    btn.addEventListener('click', function () {
      var s = load();
      var q = (s.session && s.session.queue) || [];
      var last = null;
      q.forEach(function (x) { if (x.done) { last = x.id; } });
      if (last && BY_ID[last]) {
        ui.browse = last;
        render();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  }

  function scrollStage() {
    if (!el.stage) { return; }
    var top = el.stage.getBoundingClientRect().top + window.scrollY - 8;
    window.scrollTo({ top: top < 0 ? 0 : top, behavior: 'smooth' });
  }

  function setStep(st, session, current, step) {
    current.step = step;
    save(st);
    renderStage(st, session);
    scrollStage();
  }


  function memBtn(item) {
    var on = !!(load().mem && load().mem[item.id]);
    return '<button class="ward__mem' + (on ? ' is-on' : '') + '" type="button" data-act="mem" data-id="' +
      item.id + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
      (on ? '✓ متحفظ' : 'اتحفظ') + '</button>';
  }

  function setMem(id, on) {
    var st = load();
    if (on) { st.mem[id] = todayKey(); } else { delete st.mem[id]; }
    /* اللي بيتعلّم عليه محفوظ بيتحوّل في ورد اليوم من «جديد» لـ«مراجعة» */
    var q = st.session && st.session.queue;
    if (Array.isArray(q)) {
      q.forEach(function (x) {
        if (x.id !== id) { return; }
        if (on && x.kind === 'new' && !x.done) { x.kind = 'review'; }
        if (!on && x.kind === 'review') { x.kind = 'new'; }
      });
    }
    save(st);
    return st;
  }

  function ordinal(n) {
    var names = ['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن', 'التاسع', 'العاشر'];
    return n <= 10 ? names[n - 1] : ar(n);
  }

  function hadithTitle(item) {
    var n = Number(String(item.id).replace('nawawi-', ''));
    return 'الحديث ' + ordinal(n);
  }

  function renderBrowse(st) {
    var item = BY_ID[ui.browse];
    if (!item) { ui.browse = null; render(); return; }
    if (el.title) { el.title.textContent = WARD_NAME; }
    if (el.bar) { el.bar.style.width = '100%'; }
    if (el.line) { el.line.textContent = hadithTitle(item) + ' · من الفهرس'; }

    var idx = ITEMS.indexOf(item);
    var html = '<div class="ward__card">';
    html += '<p class="ward__tagrow"><span class="ward__tag">الأربعون النووية</span>' + memBtn(item) + '</p>';
    html += '<h2 class="ward__htitle">' + hadithTitle(item) + '</h2>';
    html += sectionsHtml(item);
    html += sourceHtml(item);
    html += explainHtml(item);
    html += '<div class="ward__actions">' +
      (idx > 0 ? '<button class="ward__btn ward__btn--ghost" type="button" data-nav="prev">السابق</button>' : '') +
      (idx < ITEMS.length - 1 ? '<button class="ward__btn ward__btn--ghost" type="button" data-nav="next">التالي</button>' : '') +
      '<button class="ward__btn ward__btn--main" type="button" data-act="back-today">رجوع لورد اليوم</button>' +
      '</div></div>';
    el.stage.innerHTML = html;

    el.stage.querySelectorAll('[data-act]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var act = btn.getAttribute('data-act');
        if (act === 'back-today') { ui.browse = null; render(); return; }
        if (act === 'mem') {
          var on = btn.classList.contains('is-on');
          setMem(item.id, !on);
          renderBrowse(load());
        }
      });
    });
    el.stage.querySelectorAll('[data-nav]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var k = ITEMS.indexOf(item) + (btn.getAttribute('data-nav') === 'next' ? 1 : -1);
        if (k >= 0 && k < ITEMS.length) { ui.browse = ITEMS[k].id; renderBrowse(load()); }
      });
    });
  }

  function renderIndex(st) {
    var box = $('ward-index');
    if (!box) { return; }
    var done = 0;
    var html = '<details class="ward__idx"><summary>فهرس الأحاديث <span class="ward__idx-n">' +
      ar(Object.keys(st.mem).filter(function (k) { return BY_ID[k]; }).length) + ' من ' + ar(ITEMS.length) + ' محفوظ</span></summary>' +
      '<ol class="ward__idx-list">';
    ITEMS.forEach(function (it) {
      var on = !!(st.mem && st.mem[it.id]);
      if (on) { done++; }
      var n = Number(String(it.id).replace('nawawi-', ''));
      var head = (it.matn || it.text).split(/\s+/).slice(0, 5).join(' ');
      html += '<li><button class="ward__idx-item' + (on ? ' is-on' : '') + '" type="button" data-open="' + it.id + '">' +
        '<span class="ward__idx-num">' + ar(n) + '</span>' +
        '<span class="ward__idx-txt">' + head + '…</span>' +
        '<span class="ward__idx-mark" aria-hidden="true">' + (on ? '✓' : '') + '</span></button></li>';
    });
    html += '</ol></details>';
    box.innerHTML = html;
    box.querySelectorAll('[data-open]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        ui.browse = btn.getAttribute('data-open');
        render();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });
  }

  /* التشجيع: السلسلة + المحفوظ من ٤٣ + حديث في فضل الحفظ بنسبه */
  var CHEER_HADITH = {
    text: 'نَضَّرَ اللَّهُ امْرَأً سَمِعَ مِنَّا شَيْئًا فَبَلَّغَهُ كَمَا سَمِعَ، فَرُبَّ مُبَلَّغٍ أَوْعَى مِنْ سَامِعٍ',
    src: 'رواه الترمذي (٢٦٥٧) عن عبد الله بن مسعود، وقال: حديث حسن صحيح. وصححه الألباني.'
  };

  function renderCheer(st) {
    var box = $('ward-cheer');
    if (!box) { return; }
    var streak = (st.streak && st.streak.count) || 0;
    var mem = Object.keys(st.mem || {}).filter(function (k) { return BY_ID[k]; }).length;
    var pct = ITEMS.length ? Math.round((mem / ITEMS.length) * 100) : 0;
    var html = '<div class="ward__cheer">';
    html += '<p class="ward__cheer-h">التشجيع</p>';
    html += '<div class="ward__stats">' +
      '<div class="ward__stat"><b>' + ar(streak) + '</b><span>' + (streak === 0 ? 'يوم' : (streak === 1 ? 'يوم متتابع' : 'أيام متتابعة')) + '</span></div>' +
      '<div class="ward__stat"><b>' + ar(mem) + ' / ' + ar(ITEMS.length) + '</b><span>محفوظ</span></div>' +
      '</div>';
    html += '<div class="ward__cheer-bar" aria-hidden="true"><i style="width:' + pct + '%"></i></div>';
    html += '<blockquote class="ward__cheer-q"><p>' + CHEER_HADITH.text + '</p>' +
      '<cite>' + CHEER_HADITH.src + '</cite></blockquote>';
    html += '</div>';
    box.innerHTML = html;
  }

  function bindStage(st, session, current, item) {
    var stage = el.stage;
    bindMore(st, session);

    stage.querySelectorAll('[data-act]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var act = btn.getAttribute('data-act');
        if (act === 'mem') {
          var mid = btn.getAttribute('data-id');
          var on = btn.classList.contains('is-on');
          setMem(mid, !on);
          ui.toast = !on ? 'تمام، اتحفظ — هيفضل في المراجعة.' : 'رجّعناه للحفظ الجديد.';
          render();
          return;
        }
        if (act === 'to-words') { ui.toast = ''; setStep(st, session, current, 1); }
        else if (act === 'to-veil') { ui.toast = ''; setStep(st, session, current, 2); }
        else if (act === 'reveal-veil') {
          var slot = $('ward-veil-slot');
          if (slot) {
            slot.innerHTML = '<p class="ward__text"><span class="ward__matn">' + (item.matn || item.text) + '</span></p>';
            var actions = stage.querySelector('.ward__actions');
            if (actions) {
              actions.innerHTML = '<button class="ward__btn ward__btn--main" type="button" data-act="to-grade">قيّم نفسك</button>';
              actions.querySelector('[data-act="to-grade"]').addEventListener('click', function () {
                ui.toast = '';
                setStep(st, session, current, 3);
              });
            }
          }
        } else if (act === 'next-word') {
          var nxt = stage.querySelector('.ward__word.is-hidden');
          if (nxt) {
            nxt.classList.remove('is-hidden');
            nxt.scrollIntoView({ block: 'nearest' });
          }
          var left = stage.querySelectorAll('.ward__word.is-hidden').length;
          btn.textContent = left ? ('الكلمة اللي بعدها ↓ · فاضل ' + ar(left)) : 'أخفِ الكلمات تاني';
          if (!left) { btn.setAttribute('data-act', 'hide-all'); }
        } else if (act === 'hide-all') {
          stage.querySelectorAll('.ward__word').forEach(function (w, k) {
            w.classList.toggle('is-hidden', k !== 0);
          });
          btn.setAttribute('data-act', 'next-word');
          btn.textContent = 'الكلمة اللي بعدها ↓ · فاضل ' + ar(stage.querySelectorAll('.ward__word.is-hidden').length);
          window.scrollTo({ top: stage.getBoundingClientRect().top + window.scrollY - 8, behavior: 'smooth' });
        } else if (act === 'reveal-all') {
          var hidden = stage.querySelectorAll('.ward__word.is-hidden');
          var allHidden = stage.querySelectorAll('.ward__word').length === hidden.length;
          stage.querySelectorAll('.ward__word').forEach(function (w) {
            w.classList.toggle('is-hidden', allHidden);
          });
          btn.textContent = allHidden ? 'أخفِ الكل' : 'اكشف الكل';
        }
      });
    });

    stage.querySelectorAll('[data-w]').forEach(function (w) {
      w.addEventListener('click', function () {
        w.classList.toggle('is-hidden');
      });
    });

    stage.querySelectorAll('[data-nav]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var idx = ITEMS.indexOf(item) + (btn.getAttribute('data-nav') === 'next' ? 1 : -1);
        if (idx >= 0 && idx < ITEMS.length) {
          ui.browse = ITEMS[idx].id;
          render();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      });
    });

    stage.querySelectorAll('[data-grade]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var grade = btn.getAttribute('data-grade');
        var gap = gradeItem(st, current.id, grade);
        current.done = true;
        current.grade = grade;
        current.gap = gap;
        var nextIndex = session.index + 1;
        session.index = nextIndex;
        save(st);
        ui.toast = grade === 'forgot'
          ? 'تمام، نشوفها بكرة.'
          : 'تمام، المراجعة الجاية ' + prettyDate(addDays(todayKey(), gap)) + '.';
        render();
        scrollStage();
      });
    });
  }

   

  function start() {
    el.title = $('ward-title');
    el.streak = $('ward-streak');
    el.bar = $('ward-bar-fill');
    el.line = $('ward-line');
    el.stage = $('ward-stage');
    if (!el.stage) { return; }
    render();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
