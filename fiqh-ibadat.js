/* الفقه الميسر: نصّ القسم كما هو في الطبعة، يُحمَّل بابًا بابًا.
   لا يُولَّد نصّ ولا يُختصر: كلّ فقرة منقولة من ملفّات الأجزاء حرفيًا، ومعها
   صفحتها من الطبعة.

   التحميل: books/<الكتاب>/index.js فيه بطاقة الكتاب وأبوابه وأرقام صفحات
   الطبعة وحجم كلّ جزء، بلا نصّ. ونصّ الباب المفتوح وحده يُطلب من
   books/<الكتاب>/c<باب>-<جزء>.js، ثم تُطلب بقيّة أجزائه في الخلفية.

   تغيير الباب: لا نهدم الكتاب القديم قبل أن يصل نصّ الجديد. يبقى المعروض
   مكانه تحت طبقة صغيرة تقول ما يجري، ثم يُستبدل حين يصير النصّ جاهزًا. */
(function () {
  'use strict';

  var BOOK = window.BOOK;
  var S = BOOK && BOOK.data;
  if (!S || !S.chapters || !S.chapters.length) {
    /* بطاقة الكتاب لم تصل: نقولها بدل صفحة فارغة */
    var dead = document.getElementById('rd-note');
    if (dead) { dead.textContent = 'تعذّر تحميل بيانات الكتاب. أعد تحميل الصفحة.'; dead.hidden = false; }
    return;
  }

  var PAGE_ID = (location.pathname.split('/').pop() || '').replace(/\.html?$/i, '') || 'book';
  var CHAP_KEY = 'book.chap.' + PAGE_ID;

  var START = 1;   /* يفتح على كتاب الطهارة: أوّل كتب القسم بعد المقدمة */
  try {
    var savedChap = localStorage.getItem(CHAP_KEY);
    if (savedChap !== null) {
      savedChap = Number(savedChap);
      if (!isNaN(savedChap) && savedChap >= 0 && savedChap < S.chapters.length) { START = savedChap; }
    }
  } catch (e) { }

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
  var noteEl = document.getElementById('rd-note');
  var retryEl = document.getElementById('rd-retry');

  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) { e.className = cls; }
    if (txt != null) { e.textContent = txt; }
    return e;
  }

  /* ---------- بطاقة الكتاب ---------- */
  (function paintMeta() {
    var rows = [
      ['المؤلف', S.author],
      ['الناشر', S.publisher],
      ['الطبعة', S.edition],
      ['الصفحات', S.pages],
      ['المصدر', S.sourceName]
    ];
    for (var i = 0; i < rows.length; i++) {
      if (!rows[i][1]) { continue; }
      metaEl.appendChild(el('dt', null, rows[i][0]));
      metaEl.appendChild(el('dd', null, rows[i][1]));
    }
  })();

  /* ---------- اختيار الكتاب ---------- */
  (function paintChapters() {
    for (var i = 0; i < S.chapters.length; i++) {
      var c = S.chapters[i];
      var o = el('option', null, c.title + ' · ج' + fmt(c.vol) + ' ص' + fmt(c.from) + '–' + fmt(c.to));
      o.value = String(i);
      chapEl.appendChild(o);
    }
    /* كتاب واحد ظاهر في المرّة: القارئ يصفّح ورقةً ورقة، وكلّ كتاب يُبنى وحده */
    chapEl.value = String(START);
  })();

  /* ---------- بناء الأبواب ---------- */
  var SECTIONS = [];      /* لكلّ باب: {ch, sec, items, filled} */

  function head(sec, ch) {
    sec.appendChild(el('h2', 'hl__h', ch.title));
    sec.appendChild(el('p', 'hl__range',
      'الجزء ' + fmt(ch.vol) + ' · ص ' + fmt(ch.from) + '–' + fmt(ch.to) +
      ' · ' + fmt(ch.blocks) + ' فقرة وعنوانًا'));
  }

  /* هيكل فارغ لكلّ باب في أوّل الأمر: العنوان ومدى صفحات الطبعة فقط، بلا
     نصّ. وجوده من البداية يحفظ ترتيب الأبواب في قائمة الانتقال، فلا يتغيّر
     معنى «الباب الثالث» بعد وصول نصّه. */
  (function shells() {
    for (var c = 0; c < S.chapters.length; c++) {
      var ch = S.chapters[c];
      var sec = el('section', 'hl__sec');
      sec.id = 'rd-c' + (c + 1);
      head(sec, ch);
      listEl.appendChild(sec);
      SECTIONS.push({ ch: ch, sec: sec, items: [], filled: false });
    }
  })();

  /* نصّ الباب: يُعاد بناؤه من أوّل فقرة كلّما وصل جزء جديد. */
  function renderChapter(c, blocks) {
    var S2 = SECTIONS[c];
    var ch = S2.ch;
    var sec = S2.sec;
    var items = [];

    sec.textContent = '';
    head(sec, ch);

    for (var i = 0; i < blocks.length; i++) {
      var b = blocks[i];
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

    S2.items = items;
    S2.filled = true;
  }

  function totalBlocks() {
    var n = 0;
    for (var i = 0; i < S.chapters.length; i++) { n += S.chapters[i].blocks; }
    return n;
  }

  function setCount(shown, q, want) {
    var c = S.chapters[want] || S.chapters[0];
    if (!q) {
      /* باب لم يكتمل نصّه في الـDOM بعد: نعدّ فقراته من البطاقة، لا من الورق
         المرسوم، فلا يقرأ القارئ «٦٨٤ فقرة» وهو يظنّها كلّ الباب */
      if (SECTIONS[want] && SECTIONS[want].items.length !== c.blocks) { shown = c.blocks; }
      countEl.textContent = c.title + ': ' + fmt(shown) + ' فقرة وعنوانًا · ' +
        'القسم كله ' + fmt(S.chapters.length) + ' كتب · ' + fmt(totalBlocks()) +
        ' فقرة · ' + fmt(S.pagesCount) + ' صفحة من الطبعة';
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
      var S2 = SECTIONS[s];
      var chapOK = want === s;
      var hits = 0;
      for (var i = 0; i < S2.items.length; i++) {
        var it = S2.items[i];
        var ok = chapOK && (!q || it.key.indexOf(q) !== -1);
        it.node.hidden = !ok;
        if (ok) { hits++; }
      }
      S2.sec.hidden = !chapOK || hits === 0;
      shown += hits;
    }

    emptyEl.hidden = shown !== 0 || !SECTIONS[want] || !SECTIONS[want].filled;
    setCount(shown, q, want);
  }

  /* ---------- حالة التحميل ---------- */
  function note(txt) {
    if (!noteEl) { return; }
    noteEl.textContent = txt || '';
    noteEl.hidden = !txt;
  }

  var scrollTimer = 0;
  function toNote() {
    if (!noteEl || noteEl.hidden) { return; }
    try { noteEl.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { }
  }

  /* طبقة فوق الكتاب نفسه: تُبقى الورقة القديمة ظاهرة تحتها، فيرى القارئ أنّ
     شيئًا يجري بدل شاشة ميّتة. قبل وجود القارئ (أوّل فتح) يُستعمل سطر الحالة. */
  function busy(on, txt) {
    var bk = document.querySelector('.bk');
    if (!bk) { note(on ? txt : ''); return; }
    var box = document.getElementById('bk-busy');
    if (!box) {
      box = document.createElement('div');
      box.id = 'bk-busy';
      box.className = 'bk__busy';
      box.setAttribute('role', 'status');
      var label = document.createElement('b');
      label.className = 'bk__busy-t';
      box.appendChild(label);
      bk.appendChild(box);
    }
    var t = box.querySelector('.bk__busy-t');
    if (t) { t.textContent = on ? (txt || '') : ''; }
    box.hidden = !on;
    /* الطبقة تحلّ محلّ سطر الحالة، فلا يبقى نصّ قديم تحتها بعد انتهائها */
    note('');
  }

  /* إطاران قبل أيّ عمل ثقيل: بدونهما لا تُرسم الرسالة أصلًا، لأنّ توزيع
     الأوراق يحتجز الخيط الرئيسي كلّه. */
  function nextFrame(fn) {
    requestAnimationFrame(function () { requestAnimationFrame(fn); });
  }

  function waiting(on, txt) {
    document.body.classList.toggle('bk-wait', !!on);
    note(on ? txt : '');
    if (retryEl && on) { retryEl.hidden = true; }
    clearTimeout(scrollTimer);
    /* على شبكة بطيئة يبقى موضع الحالة أسفل الشاشة؛ ننزل إليه بعد لحظة بدل أن
       يظنّ القارئ أنّ اختياره لم يفعل شيئًا. على شبكة سريعة لا نتحرّك أصلًا. */
    if (on) { scrollTimer = setTimeout(toNote, 500); }
  }

  /* البحث يحتاج نصّ الباب كاملًا؛ يُعطَّل أثناء وصول الأجزاء بدل أن يعطي
     نتيجة ناقصة. */
  function searchReady(on) {
    if (!qEl) { return; }
    qEl.disabled = !on;
    qEl.setAttribute('aria-busy', on ? 'false' : 'true');
  }

  /* ---------- القارئ ---------- */
  /* book-reader.js يُحمَّل بعد وصول أوّل جزء، لا مع الصفحة: هو يقيس النصّ
     ويوزّعه على الأوراق لحظة تحميله، فلو جاء قبل النصّ لبنى كتابًا فارغًا. */
  var readerWait = [];
  var readerBuilt = false;

  function withReader(fn) {
    if (window.BOOK_READER) { fn(); return; }
    readerWait.push(fn);
    if (readerWait.length > 1) { return; }
    var s = document.createElement('script');
    s.src = 'book-reader.js';
    s.async = true;
    s.onload = function () {
      var cbs = readerWait.slice();
      readerWait.length = 0;
      for (var i = 0; i < cbs.length; i++) { try { cbs[i](); } catch (e) { } }
    };
    s.onerror = function () { note('تعذّر تحميل قارئ الكتاب. أعد تحميل الصفحة.'); };
    document.head.appendChild(s);
  }

  /* ---------- فتح باب ---------- */
  var opening = -1;
  var shownChap = -1;
  var drawnLen = 0;       /* عدد فقرات الباب المرسوم الآن */
  var held = null;        /* فقرات وصلت ولم تُرسم بعد */
  var tailTimer = 0;

  /* توزيع النصّ على الأوراق يُكلّف قراءة الباب كلّه من جديد: نحو ١.٧ ثانية
     لكتاب الطهارة و٢.٨ لكتاب الصلاة على معالج هاتف مقيَّد. لذلك لا نرسم جزءًا
     جديدًا إلّا حين يقترب القارئ من آخر ورقة مرسومة، أو حين يطلب البحث نصًّا
     كاملًا. غير ذلك يُنتظر الجزء في الذاكرة، بلا تجميد الصفحة تحت القارئ. */
  function nearTail() {
    if (!window.BOOK_READER) { return false; }
    return window.BOOK_READER.current() >= window.BOOK_READER.pages() - 3;
  }

  function draw(c, blocks, final, done) {
    var reset = (c !== shownChap);
    renderChapter(c, blocks);
    paint();
    drawnLen = blocks.length;
    shownChap = c;
    withReader(function () {
      /* أوّل مرّة: القارئ وزّع النصّ لحظة تحميله، فلا نعيد البناء فوقه مرّتين */
      if (readerBuilt) { window.BOOK_READER.reload(reset); }
      readerBuilt = true;
      if (done) { done(); }
    });
    if (final) { searchReady(true); }
  }

  function forceDraw() {
    if (!held) { return false; }
    var h = held;
    held = null;
    note('');
    draw(h.c, h.blocks, h.final, null);
    return true;
  }

  function tailTick() {
    if (!held) { clearInterval(tailTimer); tailTimer = 0; return; }
    if (held.c !== opening) { held = null; clearInterval(tailTimer); tailTimer = 0; return; }
    if (nearTail()) { forceDraw(); return; }
    /* على آخر ورقة والنصّ الباقي لم يُرسم بعد: نقول له لِمَ لا تُقلَب الورقة */
    if (window.BOOK_READER && window.BOOK_READER.current() >= window.BOOK_READER.pages() - 1) {
      note('جارٍ إضافة بقيّة «' + S.chapters[held.c].title + '»…');
    } else {
      note('');
    }
  }

  function onMore(c, blocks, final) {
    if (opening !== c) { return; }
    if (blocks.length === drawnLen) { if (final) { searchReady(true); } return; }
    if (nearTail()) { draw(c, blocks, final, null); return; }
    /* جزء إضافي والقارئ في وسط الباب: يُحفظ ولا يُرسم الآن */
    held = { c: c, blocks: blocks, final: final };
    if (final) { searchReady(true); }
    if (!tailTimer) { tailTimer = setInterval(tailTick, 700); }
  }

  function open(c) {
    opening = c;
    held = null;
    try { localStorage.setItem(CHAP_KEY, String(c)); } catch (e) { }

    var title = S.chapters[c].title;
    var ready = BOOK.hasHead(c);
    searchReady(false);
    busy(true, (ready ? 'جارٍ ترتيب أوراق «' : 'جارٍ تحضير «') + title + '»…');
    /* أوّل فتح فقط: لا كتاب قديم نُبقيه فنُخفي المساحة الفارغة. أمّا تغيير
       الباب فيُبقي الكتاب السابق ظاهرًا تحت الطبقة. */
    if (!readerBuilt) { document.body.classList.add('bk-wait'); }

    BOOK.head(c).then(function () {
      if (opening !== c) { return; }
      if (!ready) { busy(true, 'جارٍ ترتيب أوراق «' + title + '»…'); }
      nextFrame(function () {
        if (opening !== c) { return; }
        draw(c, BOOK.blocks(c), BOOK.isLoaded(c), function () {
          document.body.classList.remove('bk-wait');
          busy(false);
        });
        BOOK.load(c, function (b, fin) { onMore(c, b, fin); }).catch(function () { });
        if (!warmed) { warmed = true; idle(function () { BOOK.warm(c); }); }
      });
    }).catch(function () {
      if (opening !== c) { return; }
      held = null;
      busy(false);
      /* نُبقي الغلاف مخفيًّا: لا نعرض أوراق الباب السابق تحت عنوان الباب المطلوب */
      document.body.classList.add('bk-wait');
      note('تعذّر تحميل نصّ «' + title + '». ' +
        (navigator.onLine ? 'تحقّق من الاتصال ثم أعد المحاولة.'
          : 'لا يوجد اتصال، وهذا الكتاب لم يُحمّل على جهازك بعد.'));
      if (retryEl) { retryEl.hidden = false; }
      toNote();
    });
  }

  /* تغيير الباب لا يمرّ على قارئ الكتاب: هو كان يهدم الأوراق فور تغيير
     القائمة قبل أن يصل النصّ، فيبقى القارئ أمام شاشة فارغة. نحن نمسك
     التغيير، ونبقي الكتاب القديم حتى يصير الجديد جاهزًا. */
  chapEl.addEventListener('change', function (e) {
    if (e && e.stopImmediatePropagation) { e.stopImmediatePropagation(); }
    open(Number(chapEl.value || 0));
  });

  qEl.addEventListener('input', function () {
    /* البحث يحتاج نصّ الباب كاملًا في الـDOM */
    forceDraw();
    if (!BOOK.isLoaded(Number(chapEl.value || 0))) { return; }
    paint();
  });

  formEl.addEventListener('submit', function (e) { e.preventDefault(); paint(); });

  if (retryEl) {
    retryEl.addEventListener('click', function () {
      retryEl.hidden = true;
      open(Number(chapEl.value || 0));
    });
  }

  /* بعد أن يقرأ الزائر أوّل صفحة: بقية الكتاب في الخلفية، بدءًا من البابين
     المجاورين — بها يبقى الكتاب كله متاحًا بلا إنترنت كما كان، ويجد القارئ
     الباب التالي جاهزًا إن انتقل إليه. */
  var warmed = false;
  function idle(fn) {
    if (window.requestIdleCallback) { requestIdleCallback(fn, { timeout: 4000 }); }
    else { setTimeout(fn, 1500); }
  }

  paint();
  open(START);
})();
