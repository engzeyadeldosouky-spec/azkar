/* القائمة الجانبية: زرّ ☰ في الرأس بيفتح درج من اليمين فيه الأقسام.
   المحتوى بيتبني من بيانات الموقع نفسها (ADHKAR_DATA.sections)، والحالي
   بيتعلّم من data-view اللي app.js بيحطّه على body. القسم المفتوح بيتحفظ
   في نفس مكان حفظ الموقع (adhkar.view.v1) فآخر قسم يفضل هو اللي يفتح. */
(function () {
  'use strict';

  var btn = document.getElementById('menu-btn');
  if (!btn) { return; }

  var DATA = window.ADHKAR_DATA || {};
  var SEC = DATA.sections || { main: [], occasions: [] };
  var PAGES = [
    { href: 'quran.html', t: 'المصحف' },
    { href: 'hadith.html', t: 'مكتبة الحديث' },
    { href: 'kutub.html', t: 'كتب' },
    { href: 'seerah.html', t: 'السيرة' },
    { href: 'lessons.html', t: 'الدروس' },
    { href: 'qibla.html', t: 'القبلة' },
    { href: 'salah.html', t: 'مواقيت الصلاة' },
    { href: 'tawasul.html', t: 'تواصل' }
  ];

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) { e.className = cls; }
    if (text) { e.textContent = text; }
    return e;
  }

  /* ---------- بناء الدرج ---------- */
  var overlay = el('div', 'drawer-overlay');
  overlay.id = 'drawer-overlay';
  overlay.hidden = true;

  var drawer = el('aside', 'drawer');
  drawer.id = 'drawer';
  drawer.setAttribute('role', 'dialog');
  drawer.setAttribute('aria-modal', 'true');
  drawer.setAttribute('aria-labelledby', 'drawer-title');
  drawer.hidden = true;

  var head = el('div', 'drawer__head');
  var title = el('h2', 'drawer__title', 'القائمة');
  title.id = 'drawer-title';
  var closeBtn = el('button', 'drawer__close', '✕');
  closeBtn.type = 'button';
  closeBtn.setAttribute('aria-label', 'إغلاق القائمة');
  head.appendChild(title);
  head.appendChild(closeBtn);

  var body = el('div', 'drawer__body');
  body.id = 'drawer-body';

  function group(label, items) {
    var d = el('details', 'dgroup');
    d.open = true;
    var sum = el('summary', 'dgroup__sum');
    sum.appendChild(el('span', 'dgroup__label', label));
    sum.appendChild(el('span', 'dgroup__count', String(items.length)));
    d.appendChild(sum);
    var ul = el('ul', 'dgroup__list');
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var li = el('li', 'dgroup__item');
      var a = el('a', 'ditem');
      a.href = 'index.html#' + it.key;
      a.setAttribute('data-key', it.key);
      a.appendChild(el('span', 'ditem__t', it.title));
      var now = el('span', 'ditem__now', 'الحالي');
      now.hidden = true;
      a.appendChild(now);
      li.appendChild(a);
      ul.appendChild(li);
    }
    d.appendChild(ul);
    return d;
  }

  body.appendChild(group('أذكار أخرى', SEC.occasions || []));
  body.appendChild(group('الأقسام', SEC.main || []));

  var pages = el('div', 'dpages');
  pages.appendChild(el('p', 'dpages__h', 'صفحات الموقع'));
  var plist = el('ul', 'dpages__list');
  for (var p = 0; p < PAGES.length; p++) {
    var li2 = el('li');
    var a2 = el('a', 'ditem ditem--page', PAGES[p].t);
    a2.href = PAGES[p].href;
    if (location.pathname.indexOf(PAGES[p].href.replace('.html', '')) >= 0) {
      a2.setAttribute('aria-current', 'page');
      var nb = el('span', 'ditem__now', 'الحالي');
      a2.appendChild(nb);
    }
    li2.appendChild(a2);
    plist.appendChild(li2);
  }
  pages.appendChild(plist);
  body.appendChild(pages);

  drawer.appendChild(head);
  drawer.appendChild(body);
  document.body.appendChild(overlay);
  document.body.appendChild(drawer);

  /* ---------- الحالي ---------- */
  var nowLabel = document.getElementById('now-section');

  function currentKey() {
    var h = (location.hash || '').replace(/^#/, '');
    if (h) { return h; }
    return document.body.getAttribute('data-view') || '';
  }

  function paintNow() {
    var key = currentKey();
    var label = document.body.getAttribute('data-view-label') || '';
    var links = body.querySelectorAll('.ditem[data-key]');
    for (var i = 0; i < links.length; i++) {
      var on = links[i].getAttribute('data-key') === key;
      links[i].classList.toggle('is-now', on);
      if (on) { links[i].setAttribute('aria-current', 'true'); }
      else { links[i].removeAttribute('aria-current'); }
      var badge = links[i].querySelector('.ditem__now');
      if (badge) { badge.hidden = !on; }
      if (on && !label) { label = links[i].querySelector('.ditem__t').textContent; }
    }
    if (nowLabel && label) { nowLabel.textContent = label; }
  }

  /* app.js بيحدّث data-view على body مع كل تبديل قسم */
  if (window.MutationObserver) {
    new MutationObserver(paintNow).observe(document.body, {
      attributes: true, attributeFilter: ['data-view', 'data-view-label']
    });
  }
  window.addEventListener('hashchange', paintNow);
  paintNow();

  /* ---------- الفتح والغلق ---------- */
  var open = false;

  function focusables() {
    return Array.prototype.slice.call(
      drawer.querySelectorAll('a[href], button:not([disabled]), summary, [tabindex]:not([tabindex="-1"])')
    ).filter(function (e) { return e.offsetParent !== null; });
  }

  function openDrawer() {
    if (open) { return; }
    open = true;
    paintNow();
    overlay.hidden = false;
    drawer.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    document.documentElement.classList.add('drawer-on');
    /* إطار واحد قبل التركيز عشان الانتقال يبدأ من مكانه */
    requestAnimationFrame(function () { closeBtn.focus(); });
  }

  function closeDrawer(restore) {
    if (!open) { return; }
    open = false;
    overlay.hidden = true;
    drawer.hidden = true;
    btn.setAttribute('aria-expanded', 'false');
    document.documentElement.classList.remove('drawer-on');
    /* التركيز بيرجع لزرّ القائمة نفسه (مش لأي عنصر كان مركّز قبل الفتح) */
    if (restore !== false) {
      try { btn.focus(); } catch (e) { }
    }
  }

  btn.addEventListener('click', function () {
    if (open) { closeDrawer(); } else { openDrawer(); }
  });
  closeBtn.addEventListener('click', function () { closeDrawer(); });
  overlay.addEventListener('click', function () { closeDrawer(); });

  document.addEventListener('keydown', function (e) {
    if (!open) { return; }
    if (e.key === 'Escape' || e.key === 'Esc') {
      e.preventDefault();
      closeDrawer();
      return;
    }
    if (e.key !== 'Tab') { return; }
    var list = focusables();
    if (!list.length) { return; }
    var first = list[0];
    var last = list[list.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  });

  /* الضغط على قسم بيقفل الدرج؛ التمرير للقسم نفسه بيتولّاه app.js بالهاش */
  body.addEventListener('click', function (e) {
    var a = e.target;
    while (a && a !== body && a.tagName !== 'A') { a = a.parentNode; }
    if (a && a !== body) { closeDrawer(false); }
  });

  window.__drawer = { open: openDrawer, close: closeDrawer, isOpen: function () { return open; } };
})();
