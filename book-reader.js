/* قارئ الكتاب على StPageFlip (نسخة محفوظة داخل الموقع): ورقة تنقلب بانحناء وظلّ عند الثنية،
   في الوضع الطولي صفحة واحدة، وفي العرضي صفحتان متقابلتان.
   لا يولّد نصًّا ولا يختصر: يوزّع فقرات الكتاب كما هي على الصفحات. */
(function () {
  'use strict';

  var listEl = document.getElementById('hl-list') || document.getElementById('rd-list');
  if (!listEl) { return; }
  var I18N = window.I18N;
  var BOOK = listEl.id === 'hl-list' ? 'halia' : 'riyad';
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
  (function flatten() {
    function walk(parent, sec) {
      Array.prototype.forEach.call(parent.children, function (n) {
        var cls = n.className || '';
        if (n.tagName === 'SECTION' || /(^|\s)(hl__sec|rd__chap|lib__chap)(\s|$)/.test(cls)) {
          flow.push({ node: n, kind: 'sec', sec: n });
          walk(n, n);
        } else if (n.tagName === 'H2' || /hl__h|hl__range|rd__title|rd__range|lib__head/.test(cls)) {
          flow.push({ node: n, kind: 'head', sec: sec });
        } else if (n.tagName === 'H3' || /hl__sub/.test(cls)) {
          flow.push({ node: n, kind: 'sub', sec: sec });
        } else {
          flow.push({ node: n, kind: 'block', sec: sec });
        }
      });
    }
    walk(listEl, null);
  })();
  if (!flow.length) { return; }

  /* ---------- ٢) الهيكل ---------- */
  var wrap = document.createElement('div');
  wrap.className = 'bk';
  wrap.innerHTML =
    '<div class="bk__bar">' +
      '<button class="bk__btn" type="button" id="bk-prev">‹ السابق</button>' +
      '<span class="bk__pos" id="bk-pos" role="status" aria-live="polite"></span>' +
      '<button class="bk__btn" type="button" id="bk-next">التالي ›</button>' +
    '</div>' +
    '<div class="bk__flip" id="bk-flip"></div>' +
    '<p class="bk__hint">اسحب الورقة بإصبعك، أو اضغط على طرف الصفحة</p>';
  listEl.parentNode.insertBefore(wrap, listEl.nextSibling);
  listEl.classList.add('bk__src');

  var host = document.getElementById('bk-flip');
  var posEl = document.getElementById('bk-pos');
  var prevBtn = document.getElementById('bk-prev');
  var nextBtn = document.getElementById('bk-next');

  var pf = null;
  var pages = [];
  var cur = 0;

  function visible(f) {
    if (f.node.hidden) { return false; }
    if (f.sec && f.sec.hidden) { return false; }
    return true;
  }

  /* ---------- ٣) التوزيع على الصفحات ---------- */
  function paginate(pageW, pageH) {
    Array.prototype.forEach.call(flow, function (f) {
      if (!f.node.__home) { f.node.__home = f.node.parentNode; }
      else if (f.kind !== 'sec' && f.node.parentNode !== f.node.__home) { f.node.__home.appendChild(f.node); }
    });

    var pad = 30;
    var probe = document.createElement('div');
    probe.className = 'bk__body bk__probe';
    probe.style.width = (pageW - pad * 2) + 'px';
    document.body.appendChild(probe);

    pages = [];
    var nodes = [], count = 0;
    var budget = pageH - pad * 2 - 22;

    function closePage() {
      if (count) { pages.push(nodes); }
      probe.textContent = '';
      nodes = []; count = 0;
    }

    for (var i = 0; i < flow.length; i++) {
      var f = flow[i];
      if (f.kind === 'sec' || !visible(f)) { continue; }
      probe.appendChild(f.node);
      count++;
      if (probe.scrollHeight > budget && count > 1) {
        probe.removeChild(f.node);
        count--;
        closePage();
        probe.appendChild(f.node);
        count = 1;
      }
      nodes.push(f.node);
    }
    closePage();
    document.body.removeChild(probe);
    return pages.length ? pages : [[]];
  }

  /* ---------- ٤) بناء الكتاب ---------- */
  function pageEl(list, idx) {
    var p = document.createElement('div');
    p.className = 'bk__page';
    var b = document.createElement('div');
    b.className = 'bk__body';
    list.forEach(function (n) { b.appendChild(n); });
    var num = document.createElement('span');
    num.className = 'bk__num';
    num.textContent = fmt(idx + 1);
    p.appendChild(b);
    p.appendChild(num);
    return p;
  }

  function build() {
    if (pf) { try { pf.destroy(); } catch (e) { } pf = null; }
    host.textContent = '';

    var W = Math.max(280, wrap.clientWidth || host.clientWidth || 360);
    var portrait = window.innerWidth < 700;      /* طولي: صفحة واحدة، عرضي: صفحتان */
    var pageW = portrait ? Math.min(W, window.innerWidth - 24) : Math.floor((Math.min(W, 980) - 10) / 2);
    var pageH = Math.min(Math.round(window.innerHeight * 0.66), Math.round(pageW * 1.5));

    var lists = paginate(pageW, pageH);
    var els = lists.map(function (l, i) { return pageEl(l, i); });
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
    pf.on('flip', function () { cur = bookOfSt(pf.getCurrentPageIndex(), M, pf); updatePos(); });
    pf.on('changeOrientation', function () { updatePos(); });
    updatePos();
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

  function updatePos() {
    var total = pages.length;
    var M = pf ? pf.getPageCount() : total;
    var s = pf ? pf.getCurrentPageIndex() : 0;
    var spread = pf ? pf.getOrientation() === 'landscape' : false;
    var right = spread ? (M - 2 - s) : (M - 1 - s);      /* صفحة الكتاب على اليمين */
    var left = spread ? (M - 1 - s) : right;
    var first = Math.max(0, Math.min(total - 1, right));
    var last = Math.max(0, Math.min(total - 1, left));
    posEl.textContent = (first === last)
      ? 'صفحة ' + fmt(first + 1) + ' من ' + fmt(total)
      : 'صفحة ' + fmt(first + 1) + '–' + fmt(last + 1) + ' من ' + fmt(total);
    if (pf) {
      prevBtn.disabled = cur <= 0;
      nextBtn.disabled = cur >= total - 1;
    }
    try { localStorage.setItem(POS_KEY, String(cur)); } catch (e) { }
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

  function pageOf(node) {
    for (var i = 0; i < pages.length; i++) {
      if (pages[i].indexOf(node) !== -1) { return i; }
    }
    return -1;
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
            var pg = pageOf(flow[i].node);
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
          for (var j = 0; j < pages[i].length; j++) {
            var n = pages[i][j];
            if (norm(n.textContent).indexOf(q) !== -1) {
              if (pf) { pf.turnToPage(stOfBook(i, pages.length)); }
              n.classList.add('bk__hit');
              setTimeout(function () { n.classList.remove('bk__hit'); }, 2200);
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
})();
