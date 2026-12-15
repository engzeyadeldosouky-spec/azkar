/* قارئ الكتاب على StPageFlip (نسخة محفوظة داخل الموقع): ورقة تنقلب بانحناء وظلّ عند الثنية،
   في الوضع الطولي صفحة واحدة، وفي العرضي صفحتان متقابلتان.
   لا يولّد نصًّا ولا يختصر: يوزّع فقرات الكتاب كما هي على الصفحات. */
(function () {
  'use strict';

  var listEl = document.getElementById('hl-list') || document.getElementById('rd-list');
  if (!listEl) { return; }
  var I18N = window.I18N;
  /* مفتاح موضع القراءة لكلّ كتاب على حدة: اسم الصفحة، فلا تتزاحم الكتب على مفتاح واحد */
  var PAGE_ID = (location.pathname.split('/').pop() || '').replace(/\.html?$/i, '');
  var BOOK = PAGE_ID || (listEl.id === 'hl-list' ? 'halia' : 'riyad');
  var POS_KEY = 'book.pos.' + BOOK;

  function fmt(n) { return I18N && I18N.num ? I18N.num(n) : String(n); }
  function norm(s) {
    return String(s).replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u200e\u200f]/g, '')
      .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627').replace(/\u0649/g, '\u064A')
      .replace(/[\u0629]/g, '\u0647').replace(/[\u0624\u0626\u0621]/g, '')
      .replace(/[^\u0621-\u064A0-9a-zA-Z ]/g, ' ').replace(/\s+/g, ' ').trim();
  }

  /* ---------- ١) تدفّق واحد: عناوين وفقرات وبطاقات ---------- */
  var flow = [];
  function flatten() {
    flow = [];
    function walk(parent, sec) {
      Array.prototype.forEach.call(parent.children, function (n) {
        var cls = n.className || '';
        if (n.tagName === 'SECTION' || /(^|\s)(hl__sec|rd__chap|lib__chap)(\s|$)/.test(cls)) {
          flow.push({ node: n, kind: 'sec', sec: n });
          walk(n, n);
        } else if (n.tagName === 'H2' || /hl__h|hl__range|rd__title|rd__range|lib__head/.test(cls)) {
          flow.push({ node: n, kind: 'head', sec: sec });
        } else if (n.tagName === 'H3' || /hl__sub/.test(cls)) {
          flow.push({ node: n, kind: 'sub', sec: sec, page: n.getAttribute('data-page') });
        } else {
          flow.push({ node: n, kind: 'block', sec: sec, page: n.getAttribute('data-page') });
        }
      });
    }
    walk(listEl, null);
  }
  flatten();
  if (!flow.length) { return; }

  /* ---------- ٢) الهيكل ---------- */
  var wrap = document.createElement('div');
  wrap.className = 'bk';
  wrap.innerHTML =
    '<div class="bk__bar">' +
      '<button class="bk__btn bk__nav" type="button" id="bk-prev">' +
        '<span class="bk__ico" aria-hidden="true">‹</span>' +
        '<span class="bk__nav-txt">السابق</span>' +
      '</button>' +
      '<span class="bk__pos" id="bk-pos" role="status" aria-live="polite"></span>' +
      '<button class="bk__btn bk__nav" type="button" id="bk-next">' +
        '<span class="bk__nav-txt">التالي</span>' +
        '<span class="bk__ico" aria-hidden="true">›</span>' +
      '</button>' +
      '<button class="bk__btn bk__fs" type="button" id="bk-fs" aria-pressed="false" aria-label="ملء الشاشة">' +
        '<svg class="bk__fs-ico bk__fs-ico--open" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
          '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
        '</svg>' +
        '<svg class="bk__fs-ico bk__fs-ico--close" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
          '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
        '</svg>' +
        '<span class="bk__fs-txt">ملء الشاشة</span>' +
      '</button>' +
    '</div>' +
    '<div class="bk__jump" id="bk-nav">' +
      '<div class="bk__hd">' +
        '<button class="bk__ix" type="button" id="bk-ix" aria-expanded="false" aria-controls="bk-ix-pop" aria-label="فهرس الكتاب">' +
          '<svg class="bk__ix-ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
            '<path d="M4 6h16M4 12h16M4 18h10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' +
          '</svg>' +
          '<span class="bk__ix-txt">الفهرس</span>' +
          '<span class="bk__ix-caret" aria-hidden="true">▾</span>' +
        '</button>' +
        '<span class="bk__now" id="bk-now"></span>' +
      '</div>' +
      '<div class="bk__track" id="bk-track" role="slider" tabindex="0" aria-label="موضع القراءة في الكتاب" aria-valuemin="1" aria-valuemax="1" aria-valuenow="1">' +
        '<span class="bk__rail" aria-hidden="true"></span>' +
        '<span class="bk__fill" id="bk-fill" aria-hidden="true"></span>' +
        '<span class="bk__ticks" id="bk-ticks" aria-hidden="true"></span>' +
        '<span class="bk__thumb" id="bk-thumb" aria-hidden="true"></span>' +
      '</div>' +
      '<div class="bk__pop" id="bk-ix-pop" role="dialog" aria-label="فهرس الكتاب" hidden></div>' +
    '</div>' +
    '<div class="bk__flip" id="bk-flip"></div>' +
    '<p class="bk__hint">اسحب الورقة بإصبعك، أو اضغط على طرف الصفحة، أو اسحب شريط التنقّل إلى أيّ موضع</p>';
  listEl.parentNode.insertBefore(wrap, listEl.nextSibling);
  listEl.classList.add('bk__src');

  var host = document.getElementById('bk-flip');
  var posEl = document.getElementById('bk-pos');
  var prevBtn = document.getElementById('bk-prev');
  var nextBtn = document.getElementById('bk-next');

  var pf = null;
  var pages = [];
  var cur = 0;
  var hasPrinted = false;

  function visible(f) {
    if (f.node.hidden) { return false; }
    if (f.sec && f.sec.hidden) { return false; }
    return true;
  }

  /* ---------- ٣) التوزيع على الصفحات ---------- */
  function paginate(pageW, pageH) {
    /* الأصل يبقى مكانه (مخفيًا) وكل صفحة تأخذ نسخة منه: إعادة البناء لا تُفقد شيئًا */
    var pad = 30;
    var probe = document.createElement('div');
    probe.className = 'bk__body bk__probe';
    probe.style.width = (pageW - pad * 2) + 'px';
    document.body.appendChild(probe);

    /* العنوان أو السطر اللي مالهوش رقم صفحة يلحق بأول فقرة بعده */
    (function inheritPages() {
      var next = null;
      for (var i = flow.length - 1; i >= 0; i--) {
        if (flow[i].page) { next = flow[i].page; }
        else if (flow[i].kind !== 'sec' && next) { flow[i].page = next; }
      }
    })();

    /* ارتفاع مقدّمة كلّ باب: العنوان وما قبله من سطور أوّل باب، وأوّل حديث/فقرة كاملة.
       تُستعمل لتقرير: هل يبدأ الباب في ورقة جديدة أم يتبع ما قبله. */
    var secPrefix = {};
    (function measurePrefixes() {
      for (var si = 0; si < flow.length; si++) {
        if (flow[si].kind !== 'sec') { continue; }
        probe.textContent = '';
        var tmp = [];
        for (var j = si + 1; j < flow.length && flow[j].kind !== 'sec'; j++) {
          if (!visible(flow[j])) { continue; }
          var c = flow[j].node.cloneNode(true);
          probe.appendChild(c);
          tmp.push(c);
          if (/hl__hadith|hcard/.test(flow[j].node.className || '')) { break; }
        }
        var h = probe.scrollHeight;
        for (var k = 0; k < tmp.length; k++) { probe.removeChild(tmp[k]); }
        probe.textContent = '';
        secPrefix[si] = h;
      }
    })();

    pages = [];
    var nodes = [], count = 0;
    var budget = pageH - pad * 2 - 22;
    var pageFrom = null;       /* أوّل صفحة طبعة تبدأ في هذه الورقة */
    var pageTo = null;         /* آخر صفحة طبعة تنتهي فيها */
    var curPrinted = null;     /* رقم صفحة الطبعة لآخر فقرة أُضيفت */

    function closePage() {
      if (count) { pages.push({ nodes: nodes, from: pageFrom, to: pageTo }); }
      probe.textContent = '';
      nodes = []; count = 0; pageFrom = null; pageTo = null;
    }
    /* تسجيل الفقرة في الورقة الحالية مع صفحة طبعتها */
    function addNode(node, pageNum) {
      node.__page = pageNum || null;
      if (pageNum) {
        if (!pageFrom) { pageFrom = pageNum; }
        pageTo = pageNum;
      }
      nodes.push(node);
    }

    /* تقسيم فقرة أطول من الصفحة عند نهايات الجمل، بلا حذف حرف */
    function textTarget(node) {
      if (!node.querySelector) { return node; }
      return node.querySelector('.hcard__text') || node.querySelector('p') || node;
    }
    function sentences(t) {
      var out = [], buf = '', enders = '.!?:;؟،…';
      for (var i = 0; i < t.length; i++) {
        var ch = t.charAt(i); buf += ch;
        if (enders.indexOf(ch) >= 0 && (i + 1 >= t.length || /\s/.test(t.charAt(i + 1)))) {
          if (buf.trim()) { out.push(buf.trim()); }
          buf = '';
        }
      }
      if (buf.trim()) { out.push(buf.trim()); }
      return out.length ? out : [t];
    }
    function splitLong(node, budget) {
      var target = textTarget(node);
      var full = target.textContent;
      var parts = sentences(full), chunks = [], cur = '';
      for (var i = 0; i < parts.length; i++) {
        var trial = cur ? cur + ' ' + parts[i] : parts[i];
        target.textContent = trial;
        if (cur && probe.scrollHeight > budget) {
          chunks.push(cur); cur = parts[i]; target.textContent = cur;
        } else { cur = trial; }
      }
      if (cur) { chunks.push(cur); }
      target.textContent = full;
      return chunks.length > 1 ? chunks : null;
    }
    function continuation(node, txt) {
      var c = node.cloneNode(true);
      c.removeAttribute('id');
      var meta = c.querySelector('.hcard__meta'); if (meta) { meta.parentNode.removeChild(meta); }
      var num = c.querySelector('.rd__num'); if (num) { num.parentNode.removeChild(num); }
      var t = textTarget(c); t.textContent = txt;
      c.className = c.className + ' bk__cont';
      return c;
    }

    var newSec = -1;
    for (var i = 0; i < flow.length; i++) {
      var f = flow[i];
      if (f.kind === 'sec') { newSec = i; continue; }
      if (!visible(f)) { continue; }
      /* بداية باب: لا نقطع الورقة إلا إذا لم يبقَ فيها مكان لعنوان الباب وأوّل حديث فيه */
      if (newSec >= 0) {
        if (count > 0 && secPrefix[newSec] && probe.scrollHeight + secPrefix[newSec] > budget) {
          closePage();
        }
        newSec = -1;
      }
      /* التدفّق متّصل: صفحة الطبعة الجديدة لا تقطع الورقة، تُعلَّم عند أوّل فقرة فيها */
      if (f.page) { curPrinted = f.page; }
      var node = f.node.cloneNode(true);
      node.__flowIdx = i;
      var room = budget - probe.scrollHeight;
      probe.appendChild(node);
      count++;
      if (probe.scrollHeight > budget) {
        /* الورقة فيها نصّ سابق: نقسم الفقرة عند نهاية جملة لتملأ ما بقي منها،
           والباقي يكمل في الورقة التالية بدل ما نترك نصف الورقة فاضيًا */
        var fillChunks = (count > 1 && room > 56) ? splitLong(node, budget) : null;
        if (fillChunks && fillChunks.length > 1) {
          textTarget(node).textContent = fillChunks[0];
          if (probe.scrollHeight <= budget) {
            addNode(node, f.page);
            closePage(); count = 0;
            for (var fc = 1; fc < fillChunks.length; fc++) {
              var cont = continuation(node, fillChunks[fc]);
              cont.__flowIdx = i;
              probe.appendChild(cont);
              addNode(cont, f.page);
              closePage(); count = 0;
            }
            continue;
          }
          textTarget(node).textContent = node.__fullText || textTarget(node).textContent;
        }
        if (count > 1) {
          probe.removeChild(node);
          count--;
          closePage();
          probe.appendChild(node);
          count = 1;
        } else {
          /* فقرة واحدة أطول من الورقة: تُكمَّل في ورقة تالية بنفس رقم صفحة الطبعة */
          var chunks = splitLong(node, budget);
          probe.removeChild(node); count--;
          if (chunks) {
            textTarget(node).textContent = chunks[0];
            var parts = [node];
            for (var k = 1; k < chunks.length; k++) { parts.push(continuation(node, chunks[k])); }
            for (var q = 0; q < parts.length; q++) {
              probe.appendChild(parts[q]);
              count = 1;
              parts[q].__flowIdx = i;
              addNode(parts[q], f.page);
              closePage(); count = 0;
            }
            continue;
          }
          probe.appendChild(node); count = 1;
        }
      }
      addNode(node, f.page);
    }
    closePage();
    document.body.removeChild(probe);

    /* ورقة تبدأ بعنوان بلا صفحة: تأخذ صفحة الطبعة من الورقة التالية (أو السابقة) */
    for (var bI = 0; bI < pages.length; bI++) {
      if (pages[bI].from) { continue; }
      for (var nI2 = bI + 1; nI2 < pages.length; nI2++) {
        if (pages[nI2].from) { pages[bI].from = pages[nI2].from; pages[bI].to = pages[nI2].from; break; }
      }
      if (!pages[bI].from && bI > 0) { pages[bI].from = pages[bI - 1].to; pages[bI].to = pages[bI - 1].to; }
    }

    /* علامة صفحة الطبعة داخل النصّ: تظهر عند أوّل فقرة تبدأ فيها الصفحة */
    function markAt(node, pageNum) {
      var t = textTarget(node);
      var m = document.createElement('span');
      m.className = 'bk__mark';
      m.setAttribute('data-page', String(pageNum));
      m.textContent = 'ص ' + fmt(pageNum);
      t.insertBefore(m, t.firstChild);
      t.insertBefore(document.createTextNode('\u00a0'), m.nextSibling);
    }
    for (var pI = 0; pI < pages.length; pI++) {
      var lastP = null;
      for (var nI = 0; nI < pages[pI].nodes.length; nI++) {
        var nd = pages[pI].nodes[nI];
        if (nd.__page && nd.__page !== lastP) {
          if (nI > 0) { markAt(nd, nd.__page); }
          lastP = nd.__page;
        }
      }
    }

    return pages.length ? pages : [{ nodes: [], from: null, to: null }];
  }

  /* ---------- ٤) بناء الكتاب ---------- */
  function pageEl(list, idx, pg) {
    var p = document.createElement('div');
    p.className = 'bk__page';
    var b = document.createElement('div');
    b.className = 'bk__body';
    list.forEach(function (n) { b.appendChild(n); });
    var num = document.createElement('span');
    num.className = 'bk__num';
    var from = pg && pg.from, to = pg && pg.to;
    num.textContent = from ? (to && to !== from ? fmt(from) + '–' + fmt(to) : fmt(from)) : fmt(idx + 1);
    p.appendChild(b);
    p.appendChild(num);
    return p;
  }

  function build() {
    /* مضيف جديد في كل بناء: المحرّك لا يعيد الرسم على مضيف أُفرغ */
    var oldHost = host;
    var fresh = document.createElement('div');
    fresh.className = 'bk__flip';
    fresh.id = 'bk-flip';
    if (oldHost && oldHost.parentNode) { oldHost.parentNode.replaceChild(fresh, oldHost); }
    host = fresh;
    if (pf) { try { pf.destroy(); } catch (e) { } pf = null; }

    var W = Math.max(280, wrap.clientWidth || host.clientWidth || 360);
    var portrait = window.innerWidth < 700;      /* طولي: صفحة واحدة، عرضي: صفحتان */
    var maxW = full ? Math.min(W, window.innerWidth - 8, 1600) : Math.min(W, 980);
    var pageW = portrait ? Math.min(maxW, window.innerWidth - 24) : Math.floor((maxW - 10) / 2);
    var avail = full ? (window.innerHeight - 104) : Math.round(window.innerHeight * 0.66);
    var pageH = Math.max(220, Math.min(Math.round(avail), Math.round(pageW * 1.5)));


    var lists = paginate(pageW, pageH);
    var els = lists.map(function (l, i) { return pageEl(l.nodes, i, l); });
    /* نحفظ نصّ كل ورقة مرّة واحدة، ثم نُبقي في الـDOM نصّ الأوراق القريبة فقط */
    winKey = -1;
    leafHTML = els.map(function (e) {
      var b = e.querySelector('.bk__body');
      return { body: b, html: b ? b.innerHTML : '' };
    });
    hasPrinted = lists.some(function (l) { return !!l.from; });
    /* الكتاب العربي: أول صفحة على اليمين. نعكس ترتيب العناصر حتى يضعها المحرّك
       بالترتيب الصحيح من اليمين لليسار، وبنقلب اتجاه التقليب معه. */
    var N = els.length;
    els.reverse();
    if (N % 2) {                       /* عدد فردي: صفحة بيضاء في آخر الكتاب ليضبط الزوج */
      var blank = document.createElement('div');
      blank.className = 'bk__page bk__page--blank';
      els.unshift(blank);
    }
    var M = els.length;                /* عدد العناصر عند المحرّك (زوجي دائمًا) */

    host.style.height = pageH + 'px';
    host.style.width = (portrait ? pageW : pageW * 2) + 'px';

    pf = new window.St.PageFlip(host, {
      width: pageW,
      height: pageH,
      size: 'fixed',
      showCover: false,
      usePortrait: true,
      mobileScrollSupport: true,
      drawShadow: true,
      maxShadowOpacity: 0.45,
      flippingTime: 700,
      swipeDistance: 20,
      startPage: stOfBook(cur, M)
    });
    pf.loadFromHTML(els);
    pf.on('flip', function () {
      cur = bookOfSt(pf.getCurrentPageIndex(), M, pf);
      windowLeaves(cur);
      updatePos();
      /* تحديث واحد بعد استقرار الورقة، بدل قياسات متكرّرة أثناء الحركة */
      clearTimeout(posTimer);
      posTimer = setTimeout(updatePos, 260);
    });
    pf.on('changeOrientation', function () { updatePos(); });
    windowLeaves(cur);
    setTimeout(updatePos, 80);
    updatePos();
    /* شريط التنقّل بعرض الكتاب نفسه كما رُسم فعلًا: ورقة في الوضع الطولي،
       وورقتان في العرضي، فيصير جزءًا من الصفحة لا سطرًا غريبًا عنها. */
    if (navEl) {
      var bookW = portrait ? (host.clientWidth || pageW) : pageW * 2;
      navEl.style.width = bookW + 'px';
      navEl.style.marginInline = 'auto';
    }
    buildNav();
  }

  /* المحرّك يعرض العناصر من اليسار؛ والكتاب معكوس فالعنصر j = صفحة M-1-j.
     في العرضي: اليسار j، واليمين j+1 (أي صفحة M-2-j). */
  function stOfBook(bookIdx, M) {
    var portrait = window.innerWidth < 700;
    var j = portrait ? (M - 1 - bookIdx) : (M - 2 - bookIdx);
    return Math.max(0, Math.min(M - 1, j));
  }
  function bookOfSt(j, M, inst) {
    var portrait = inst ? inst.getOrientation() === 'portrait' : (window.innerWidth < 700);
    return Math.max(0, Math.min(M - 1, portrait ? (M - 1 - j) : (M - 2 - j)));
  }

  /* ---------- نافذة الأوراق: نصّ الأوراق القريبة فقط يبقى في الـDOM ---------- */
  var leafHTML = null;
  var WIN = 5;
  var winKey = -1;
  function windowLeaves(idx) {
    if (!leafHTML || !leafHTML.length) { return; }
    var n = leafHTML.length;
    var c = Math.max(0, Math.min(n - 1, idx));
    if (c === winKey) { return; }
    winKey = c;
    var m = n - 1 - c;                     /* الترتيب معكوس للعربية */
    for (var i = 0; i < n; i++) {
      var L = leafHTML[i];
      if (!L || !L.body) { continue; }
      var near = (i >= c - WIN && i <= c + WIN) || (i >= m - WIN && i <= m + WIN);
      if (near) {
        if (L.body.hasAttribute('data-stub')) {
          L.body.innerHTML = L.html;
          L.body.removeAttribute('data-stub');
        }
      } else if (!L.body.hasAttribute('data-stub')) {
        L.body.innerHTML = '';
        L.body.setAttribute('data-stub', '1');
      }
    }
  }

  var posTimer = 0;
  var posSave = -1;

  /* العدّاد: عدّ القارئ يبدأ من ١، ورقم الطبعة بجانبه صغيرًا. لا قياس عناصر هنا. */
  function updatePos() {
    var total = pages.length;
    if (!total) { return; }
    var spread = pf ? pf.getOrientation() === 'landscape' : false;
    var a = Math.max(0, Math.min(total - 1, cur));
    var b = spread ? Math.min(total - 1, a + 1) : a;
    var na = pages[a] && pages[a].from ? fmt(pages[a].from) : '';
    var nb = pages[b] && pages[b].to ? fmt(pages[b].to) : '';
    var own = (a === b) ? fmt(a + 1) : (fmt(a + 1) + '\u2013' + fmt(b + 1));
    var prt = '';
    if (na) { prt = (a === b || nb === na) ? ('\u0635 ' + na) : ('\u0635 ' + na + '\u2013' + nb); }
    var html = '<span class="bk__pos-n">' + own + '</span>' +
      (prt ? '<span class="bk__pos-p">' + prt + '</span>' : '<span class="bk__pos-p">\u0645\u0646 ' + fmt(total) + '</span>');
    if (posEl.__last !== html) { posEl.innerHTML = html; posEl.__last = html; }
    if (pf) {
      prevBtn.disabled = cur <= 0;
      nextBtn.disabled = cur >= total - 1;
    }
    if (posSave !== cur) {
      posSave = cur;
      try { localStorage.setItem(POS_KEY, String(cur)); } catch (e) { }
    }
    syncNav();
  }

  /* ---------- ٤ب) ملء الشاشة ---------- */
  var fsBtn = document.getElementById('bk-fs');
  var full = false;

  function setFull(on) {
    full = !!on;
    document.documentElement.classList.toggle('bk-full', full);
    if (fsBtn) {
      fsBtn.setAttribute('aria-pressed', full ? 'true' : 'false');
      fsBtn.setAttribute('aria-label', full ? 'إغلاق ملء الشاشة' : 'ملء الشاشة');
      fsBtn.classList.toggle('is-on', full);
      var t = fsBtn.querySelector('.bk__fs-txt');
      if (t) { t.textContent = full ? 'إغلاق' : 'ملء الشاشة'; }
    }
    build();                       /* يقيس المساحة الجديدة ويعيد التوزيع */
    setTimeout(build, 320);        /* بعد اكتمال انتقال المتصفّح */
  }

  if (fsBtn) {
    fsBtn.addEventListener('click', function () {
      var want = !full;
      setFull(want);
      try {
        if (want && document.documentElement.requestFullscreen) {
          var pr = document.documentElement.requestFullscreen();
          if (pr && pr.catch) { pr.catch(function () { }); }
        } else if (!want && document.fullscreenElement && document.exitFullscreen) {
          var pr2 = document.exitFullscreen();
          if (pr2 && pr2.catch) { pr2.catch(function () { }); }
        }
      } catch (e) { }
    });
    document.addEventListener('fullscreenchange', function () {
      var on = !!document.fullscreenElement;
      if (on !== full) { setFull(on); }
    });
  }

  /* ---------- ٥) التحكّم ---------- */
  function goNext() { if (pf) { pf.turnToPrevPage(); } }     /* للأمام في الكتاب */
  function goPrev() { if (pf) { pf.turnToNextPage(); } }
  prevBtn.addEventListener('click', goPrev);
  nextBtn.addEventListener('click', goNext);
  document.addEventListener('keydown', function (e) {
    if (e.target && /input|select|textarea/i.test(e.target.tagName) || !pf) { return; }
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { goNext(); e.preventDefault(); }
    if (e.key === 'ArrowLeft' || e.key === 'PageUp') { goPrev(); e.preventDefault(); }
  });

  /* الفصل والبحث ينقلانك إلى أول صفحة فيه */
  var chapEl = document.getElementById('hl-chap') || document.getElementById('rd-chap');
  var qEl = document.getElementById('hl-q') || document.getElementById('rd-q');

  function pageOfIdx(idx) {
    for (var i = 0; i < pages.length; i++) {
      for (var j = 0; j < pages[i].nodes.length; j++) {
        if (pages[i].nodes[j].__flowIdx === idx) { return i; }
      }
    }
    return -1;
  }

  /* ---------- ٤ج) شريط التنقّل: أين أنت في الكتاب، وإلى أين تقفز ---------- */
  var navEl = document.getElementById('bk-nav');
  var ixBtn = document.getElementById('bk-ix');
  var nowEl = document.getElementById('bk-now');
  var popEl = document.getElementById('bk-ix-pop');
  var trackEl = document.getElementById('bk-track');
  var fillEl = document.getElementById('bk-fill');
  var ticksEl = document.getElementById('bk-ticks');
  var thumbEl = document.getElementById('bk-thumb');

  var parts = [];        /* أجزاء الكتاب: عنوانٌ وأوّل صفحةٍ فيه، بالترتيب */
  var marks = [];        /* علامات الشريط: جزء واحد لكلّ صفحة تبدأ فيها الأجزاء */
  var curTickEl = null;  /* علامة الجزء الذي أنت فيه */
  var navDrag = false;
  var navPrev = false;   /* السطر يعرض معاينة سحب الآن */

  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function headText(node) {
    var h = node && node.querySelector ? node.querySelector('h2, .hl__h, .rd__title, .lib__head') : null;
    var el = h || node;
    return clean(el && el.textContent);
  }
  function printedOf(i) { return pages[i] && pages[i].from ? pages[i].from : null; }
  function pctOf(i) {
    var total = pages.length;
    return total > 1 ? ((1 - i / (total - 1)) * 100) : 0;   /* الكتاب يبدأ من اليمين */
  }

  /* المِقبض لا يخرج عن طرفي المسار: نصف قطره (٨ بكسل) مسافة أمان عند الطرفين */
  var PAD = 8;
  function placeThumb(pct) {
    var w = trackEl.clientWidth || 0;
    if (!w) { return; }
    var inner = Math.max(0, w - PAD * 2);
    var d = PAD + ((100 - pct) / 100) * inner;   /* بُعد مركز المِقبض عن الحافة اليمنى */
    thumbEl.style.left = (w - d) + 'px';
    fillEl.style.width = Math.max(0, d - PAD) + 'px';
  }

  /* أوّل ورقة فيها شيء من هذا القسم: القسم نفسه ليس في الأوراق، بل ما بعده */
  /* خريطة: موضع الفقرة في التدفّق ← الورقة التي وقعت فيها. مسحة واحدة على الأوراق،
     فلا نمرّ على الكتاب كلّه مرّةً لكلّ باب (٣٥٠ بابًا في بعض الكتب). */
  function pageMap() {
    var map = {};
    for (var i = 0; i < pages.length; i++) {
      for (var j = 0; j < pages[i].nodes.length; j++) {
        var fi = pages[i].nodes[j].__flowIdx;
        if (fi != null && map[fi] === undefined) { map[fi] = i; }
      }
    }
    return map;
  }

  function firstPageOfSection(idx, map) {
    for (var i = idx + 1; i < flow.length; i++) {
      if (flow[i].kind === 'sec') { return -1; }
      if (!visible(flow[i])) { continue; }
      var p = map[i];
      if (p !== undefined && p >= 0) { return p; }
    }
    return -1;
  }

  function buildParts() {
    parts = [];
    var map = pageMap();
    var secs = 0, i, p;
    for (i = 0; i < flow.length; i++) {
      if (flow[i].kind !== 'sec' || !visible(flow[i])) { continue; }
      p = firstPageOfSection(i, map);
      if (p < 0) { continue; }
      secs++;
      parts.push({ page: p, label: headText(flow[i].node), lvl: 0 });
    }
    if (secs < 2) {
      /* قسم واحد ظاهر (كتب الفقه: كتابٌ واحد في المرّة): الأبواب داخله هي أجزاء الكتاب */
      for (i = 0; i < flow.length; i++) {
        if (flow[i].kind !== 'sub' || !visible(flow[i])) { continue; }
        p = map[i];
        if (p === undefined || p < 0) { continue; }
        parts.push({ page: p, label: clean(flow[i].node.textContent), lvl: 1 });
      }
      parts.sort(function (a, b) { return a.page - b.page; });
    }
  }

  /* علامات الشريط: علامة لكلّ جزء، وتُكتَم كثافتها على الشاشات الضيّقة */
  function buildMarks() {
    ticksEl.textContent = '';
    curTickEl = null;
    marks = [];
    if (pages.length < 2) { return; }
    var last = -1, i;
    for (i = 0; i < parts.length; i++) {
      if (parts[i].page === last) { continue; }
      last = parts[i].page;
      marks.push(parts[i]);
    }
    var w = trackEl.clientWidth || 0;
    var room = w ? Math.max(3, Math.floor(w / 11)) : marks.length;
    var stride = Math.max(1, Math.ceil(marks.length / room));
    for (i = 0; i < marks.length; i += stride) {
      var t = document.createElement('span');
      t.className = 'bk__tick';
      t.style.left = pctOf(marks[i].page) + '%';
      ticksEl.appendChild(t);
    }
    curTickEl = document.createElement('span');
    curTickEl.className = 'bk__tick bk__tick--cur';
    ticksEl.appendChild(curTickEl);
  }

  function partAt(i) {
    var best = null;
    for (var k = 0; k < parts.length; k++) {
      if (parts[k].page <= i) { best = parts[k]; } else { break; }
    }
    return best;
  }

  /* السطر الصغير: اسم الجزء، ويتحول إلى معاينة أثناء السحب */
  function shortLabel(label) {
    if (!label || label.length <= 46) { return label; }
    var cut = label.slice(0, 46);
    var sp = cut.lastIndexOf(' ');
    if (sp > 24) { cut = cut.slice(0, sp); }
    return cut + '…';
  }

  function setCaption(label, extra, hot) {
    nowEl.textContent = '';
    if (label) {
      var b = document.createElement('b');
      b.className = 'bk__now-l' + (hot ? ' is-hot' : '');
      b.textContent = shortLabel(label);
      nowEl.appendChild(b);
    }
    if (extra) {
      var s = document.createElement('span');
      s.className = 'bk__now-x';
      s.textContent = extra;
      nowEl.appendChild(s);
    }
    nowEl.title = label ? (label + (extra ? extra : '')) : '';
  }

  /* الشريط يتبع موضع القراءة: المِقبض، وما قُرئ من الطريق، واسم الجزء */
  function syncNav() {
    if (!navEl || !thumbEl) { return; }
    var total = pages.length;
    if (total < 2) { navEl.hidden = true; return; }
    navEl.hidden = false;
    var at = Math.max(0, Math.min(total - 1, cur));
    var pct = pctOf(at);
    placeThumb(pct);
    var part = partAt(at);
    if (curTickEl) { curTickEl.style.left = pctOf(part ? part.page : at) + '%'; }
    if (!navPrev) { setCaption(part ? part.label : '', '', false); }
    trackEl.setAttribute('aria-valuemax', String(total));
    trackEl.setAttribute('aria-valuenow', String(at + 1));
    trackEl.setAttribute('aria-valuetext',
      'صفحة ' + fmt(at + 1) + ' من ' + fmt(total) + (part && part.label ? ' · ' + part.label : ''));
    if (!popEl.hidden) { markIndexCur(at); }
  }

  /* معاينة أثناء السحب: الجزء ورقم الصفحة في السطر نفسه، بلا طبقة فوق الكتاب */
  function preview(i, moveThumb) {
    var total = pages.length;
    if (total < 2) { return; }
    var at = Math.max(0, Math.min(total - 1, i));
    var pct = pctOf(at);
    if (moveThumb) { placeThumb(pct); }
    var part = partAt(at);
    var pr = printedOf(at);
    navPrev = true;
    setCaption(part ? part.label : '',
      ' · ' + fmt(at + 1) + '/' + fmt(total) + (pr ? ' · ص ' + fmt(pr) : ''), true);
  }

  function endPreview() {
    if (!navPrev) { return; }
    navPrev = false;
    syncNav();
  }

  function pageAt(clientX) {
    var r = trackEl.getBoundingClientRect();
    if (!r.width || pages.length < 2) { return cur; }
    var inner = Math.max(1, r.width - PAD * 2);
    var p = (r.right - PAD - clientX) / inner;     /* من اليمين إلى اليسار */
    p = Math.max(0, Math.min(1, p));
    return Math.round(p * (pages.length - 1));
  }

  trackEl.addEventListener('pointerdown', function (e) {
    if (pages.length < 2 || (e.button != null && e.button > 0)) { return; }
    navDrag = true;
    trackEl.classList.add('is-drag');
    try { trackEl.setPointerCapture(e.pointerId); } catch (err) { }
    preview(pageAt(e.clientX), true);
    e.preventDefault();
  });
  trackEl.addEventListener('pointermove', function (e) {
    if (pages.length < 2) { return; }
    if (!navDrag) {
      if (e.pointerType === 'mouse') { preview(pageAt(e.clientX), false); }
      return;
    }
    preview(pageAt(e.clientX), true);
  });
  trackEl.addEventListener('pointerup', function (e) {
    if (!navDrag) { return; }
    navDrag = false;
    trackEl.classList.remove('is-drag');
    var at = pageAt(e.clientX);
    if (pf && at !== cur) {
      pf.turnToPage(stOfBook(at, pages.length));
      cur = at;
    }
    endPreview();
  });
  trackEl.addEventListener('pointercancel', function () {
    navDrag = false;
    trackEl.classList.remove('is-drag');
    endPreview();
  });
  trackEl.addEventListener('pointerleave', function () {
    if (!navDrag) { endPreview(); }
  });

  /* لوحة المفاتيح على الشريط: الأسهم كأسهم الصفحات نفسها */
  trackEl.addEventListener('keydown', function (e) {
    if (!pf || pages.length < 2) { return; }
    var step = 0;
    if (e.key === 'ArrowRight') { step = 1; }
    else if (e.key === 'ArrowLeft') { step = -1; }
    else if (e.key === 'PageDown') { step = 10; }
    else if (e.key === 'PageUp') { step = -10; }
    else if (e.key === 'Home') { step = -cur; }
    else if (e.key === 'End') { step = pages.length - 1 - cur; }
    else { return; }
    e.preventDefault();
    e.stopPropagation();
    var at = Math.max(0, Math.min(pages.length - 1, cur + step));
    if (at !== cur) { pf.turnToPage(stOfBook(at, pages.length)); }
  });

  /* الفهرس: أقسام الكتاب وأبوابه بأرقام صفحاتها */
  function buildIndex() {
    popEl.textContent = '';
    var hd = document.createElement('div');
    hd.className = 'bk__pop-hd';
    var ht = document.createElement('span');
    ht.className = 'bk__pop-title';
    ht.textContent = 'الفهرس';
    var hs = document.createElement('span');
    hs.className = 'bk__pop-sub';
    hs.textContent = fmt(pages.length) + ' صفحة';
    hd.appendChild(ht);
    hd.appendChild(hs);
    popEl.appendChild(hd);

    /* أقسام الكتاب: نفس قائمة «الكتاب» في الأعلى، لكن من هنا مباشرة */
    if (chapEl && chapEl.options && chapEl.options.length > 1) {
      var chips = document.createElement('div');
      chips.className = 'bk__pop-chips';
      for (var o = 0; o < chapEl.options.length; o++) {
        var opt = chapEl.options[o];
        var chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'bk__pop-chip' + (opt.value === chapEl.value ? ' is-cur' : '');
        chip.textContent = clean(opt.textContent).split('·')[0].trim();
        chip.title = clean(opt.textContent);
        chip.setAttribute('data-val', opt.value);
        chip.addEventListener('click', function () {
          var v = this.getAttribute('data-val');
          if (v === chapEl.value) { closeIndex(); return; }
          chapEl.value = v;
          closeIndex();
          chapEl.dispatchEvent(new Event('change', { bubbles: true }));
        });
        chips.appendChild(chip);
      }
      popEl.appendChild(chips);
    }

    var list = document.createElement('div');
    list.className = 'bk__pop-list';
    for (var i = 0; i < parts.length; i++) {
      (function (P) {
        var it = document.createElement('button');
        it.type = 'button';
        it.className = 'bk__pop-item' + (P.lvl === 0 ? ' bk__pop-item--grp' : '');
        it.setAttribute('data-page', String(P.page));
        it.setAttribute('data-i', String(i));
        var t = document.createElement('span');
        t.className = 'bk__pop-t';
        t.textContent = P.label || '—';
        var n = document.createElement('span');
        n.className = 'bk__pop-n';
        var pr = printedOf(P.page);
        n.textContent = pr ? ('ص ' + fmt(pr)) : (fmt(P.page + 1));
        it.appendChild(t);
        it.appendChild(n);
        it.addEventListener('click', function () {
          closeIndex();
          try { ixBtn.focus({ preventScroll: true }); } catch (err) { }
          if (!pf) { return; }
          pf.turnToPage(stOfBook(P.page, pages.length));
          cur = P.page;
          syncNav();
        });
        list.appendChild(it);
      })(parts[i]);
    }
    popEl.appendChild(list);
    markIndexCur(cur);
  }

  function markIndexCur(i) {
    var part = partAt(i);
    var at = part ? parts.indexOf(part) : -1;
    var items = popEl.querySelectorAll('.bk__pop-item');
    for (var k = 0; k < items.length; k++) {
      items[k].classList.toggle('is-cur', at >= 0 && Number(items[k].getAttribute('data-i')) === at);
    }
  }

  function openIndex() {
    buildIndex();
    popEl.hidden = false;
    ixBtn.setAttribute('aria-expanded', 'true');
    var curItem = popEl.querySelector('.bk__pop-item.is-cur') || popEl.querySelector('.bk__pop-item');
    var list = popEl.querySelector('.bk__pop-list');
    if (curItem && list) {
      var lr = list.getBoundingClientRect(), ir = curItem.getBoundingClientRect();
      list.scrollTop += (ir.top - lr.top) - (lr.height - ir.height) / 2;
    }
    if (curItem && curItem.focus) { try { curItem.focus({ preventScroll: true }); } catch (err) { } }
  }
  function closeIndex() {
    if (popEl.hidden) { return; }
    popEl.hidden = true;
    ixBtn.setAttribute('aria-expanded', 'false');
  }
  ixBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    if (popEl.hidden) { openIndex(); } else { closeIndex(); }
  });
  document.addEventListener('click', function (e) {
    if (!popEl.hidden && !navEl.contains(e.target)) { closeIndex(); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !popEl.hidden) { closeIndex(); ixBtn.focus(); }
  });

  function buildNav() {
    if (!navEl) { return; }
    buildParts();
    buildMarks();
    syncNav();
    if (!popEl.hidden) { buildIndex(); }
  }

  if (chapEl) {
    chapEl.addEventListener('change', function () {
      setTimeout(function () {
        build();
        if (chapEl.value === '') { if (pf) { pf.turnToPage(stOfBook(0, pages.length)); } return; }
        var secs = flow.filter(function (f) { return f.kind === 'sec'; });
        var target = secs[Number(chapEl.value)];
        if (!target) { return; }
        for (var i = 0; i < flow.length; i++) {
          if (flow[i].sec === target.node && flow[i].kind !== 'sec' && visible(flow[i])) {
            var pg = pageOfIdx(i);
            if (pg >= 0 && pf) { pf.turnToPage(stOfBook(pg, pages.length)); }
            return;
          }
        }
      }, 30);
    });
  }

  if (qEl) {
    qEl.addEventListener('input', function () {
      setTimeout(function () {
        build();
        var q = norm(qEl.value || '');
        if (!q) { return; }
        for (var i = 0; i < pages.length; i++) {
          for (var j = 0; j < pages[i].nodes.length; j++) {
            var n = pages[i].nodes[j];
            if (norm(n.textContent).indexOf(q) !== -1) {
              if (pf) { pf.turnToPage(stOfBook(i, pages.length)); }
              var L = leafHTML[i];
              if (L && L.body) {
                L.body.innerHTML = L.html;
                L.body.removeAttribute('data-stub');
                var hit = null, kids = L.body.querySelectorAll('*');
                for (var k = 0; k < kids.length; k++) {
                  if (norm(kids[k].textContent).indexOf(q) !== -1) { hit = kids[k]; }
                }
                if (!hit) { hit = L.body; }
                hit.classList.add('bk__hit');
                setTimeout(function () { if (hit) { hit.classList.remove('bk__hit'); } }, 2200);
              }
              return;
            }
          }
        }
      }, 30);
    });
  }

  var rt = null;
  window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(build, 260);
  });

  try {
    var saved = Number(localStorage.getItem(POS_KEY));
    if (!isNaN(saved) && saved > 0) { cur = saved; }
  } catch (e) { }
  build();

  /* ---------- ٧) خطّاف التحميل على أجزاء ----------
     صفحة الكتاب تفتح بنصّ باب واحد، وتُكمل بقيّة أجزائه في الخلفية. هذه
     الواجهة تسمح لها بإعادة توزيع الأوراق بعد كلّ جزء يصل، وبالقفز إلى
     صفحة من الطبعة. لا تغيّر أيّ سلوك في القارئ نفسه: كلّها تستدعي ما كان
     موجودًا (flatten وbuild وpageOfIdx). */
  function pageOfPrinted(p) {
    for (var i = 0; i < pages.length; i++) {
      var a = pages[i].from;
      var b = pages[i].to || a;
      if (a && p >= a && p <= b) { return i; }
      if (a && p < a) { return i; }
    }
    return pages.length ? pages.length - 1 : -1;
  }

  window.BOOK_READER = {
    reload: function (reset) {
      if (reset) { cur = 0; }
      winKey = -1;
      flatten();
      build();
    },
    pages: function () { return pages.length; },
    current: function () { return cur; },
    pageOfPrinted: pageOfPrinted,
    gotoPrinted: function (p) {
      var i = pageOfPrinted(p);
      if (i >= 0 && pf) { pf.turnToPage(stOfBook(i, pages.length)); }
      return i;
    }
  };
})();
