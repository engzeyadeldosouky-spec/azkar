/* شريط التنقّل السفلي وورقة «المزيد».
   الشريط نفسه مكتوب في HTML كل صفحة (عشان يظهر من غير وميض)،
   والملف ده بيتولّى فتح الورقة وقفلها، وحفظ موضع التركيز. */
(function () {
  'use strict';

  var bar = document.querySelector('.tabbar');
  var sheet = document.getElementById('more-sheet');
  var more = document.getElementById('tab-more');
  if (!bar || !sheet || !more) { return; }

  var lastFocus = null;
  var hideTimer = null;

  function isOpen() { return sheet.classList.contains('is-open'); }

  function open() {
    if (isOpen()) { return; }
    clearTimeout(hideTimer);
    lastFocus = document.activeElement;
    sheet.hidden = false;
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        sheet.classList.add('is-open');
        document.body.classList.add('is-sheet-open');
        more.setAttribute('aria-expanded', 'true');
        var first = sheet.querySelector('.sheet__tile');
        if (first) { try { first.focus({ preventScroll: true }); } catch (e) { first.focus(); } }
      });
    });
  }

  function close(restoreFocus) {
    if (!isOpen()) { return; }
    sheet.classList.remove('is-open');
    document.body.classList.remove('is-sheet-open');
    more.setAttribute('aria-expanded', 'false');
    if (restoreFocus !== false && lastFocus && lastFocus.focus) {
      try { lastFocus.focus({ preventScroll: true }); } catch (e) { lastFocus.focus(); }
    }
    hideTimer = setTimeout(function () {
      if (!isOpen()) { sheet.hidden = true; }
    }, 300);
  }

  more.addEventListener('click', function () {
    if (isOpen()) { close(); } else { open(); }
  });

  sheet.addEventListener('click', function (ev) {
    var el = ev.target;
    if (!el || !el.closest) { return; }
    if (el.closest('[data-sheet-close]')) { close(); return; }
    var tile = el.closest('.sheet__tile');
    if (tile && tile.tagName === 'BUTTON') { close(false); }
  });

  document.addEventListener('keydown', function (ev) {
    if (!isOpen()) { return; }
    if (ev.key === 'Escape' || ev.key === 'Esc') { ev.preventDefault(); close(); return; }
    if (ev.key !== 'Tab') { return; }
    var items = sheet.querySelectorAll('.sheet__tile');
    if (!items.length) { return; }
    var first = items[0];
    var last = items[items.length - 1];
    if (ev.shiftKey && document.activeElement === first) { ev.preventDefault(); last.focus(); }
    else if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); first.focus(); }
  });

  /* لو الصفحة اتغيّرت بالتنقّل داخل نفس المستند، اقفل الورقة */
  window.addEventListener('hashchange', function () { close(false); });

  /* ---- تثبيت الشريط في آخر الشاشة ----
     الشريط position: fixed; bottom: 0 في styles.css، وده المفروض يخلّيه ملزوق
     في آخر الشاشة. على بعض المتصفحات (WebView جوّه تطبيق، أو صفحة معمول لها
     zoom) الشريط بيترسم في نصّ الشاشة. القياس ده بيقارن حافة الشريط السفلية
     بارتفاع الشاشة، ولو فيه فرق أكبر من ٢px بيزحزحه بالمقدار الناقص. في الحالة
     الطبيعية مفيش أي تغيير. */
  var pinPending = false;

  function pinBar() {
    pinPending = false;
    if (!bar || !bar.getBoundingClientRect) { return; }
    var cs = window.getComputedStyle(bar);
    if (cs.display === 'none' || cs.visibility === 'hidden' || cs.position !== 'fixed') { return; }
    var r = bar.getBoundingClientRect();
    if (r.height < 1) { return; }
    /* بنشيل أي transform حاطّينه إحنا قبل القياس، عشان ما نلفّش حول نفس النقطة */
    var ty = 0;
    if (cs.transform && cs.transform !== 'none') {
      var m = /matrix\(([^)]+)\)/.exec(cs.transform);
      if (m) { var v = m[1].split(','); ty = parseFloat(v.length > 6 ? v[13] : v[5]) || 0; }
    }
    var natural = r.bottom - ty;
    var delta = Math.round(natural - window.innerHeight);
    if (Math.abs(delta) > 2) { bar.style.transform = 'translateY(' + (-delta) + 'px)'; }
    else if (bar.style.transform) { bar.style.transform = ''; }
  }

  function queuePin() {
    if (pinPending) { return; }
    pinPending = true;
    requestAnimationFrame(pinBar);
  }

  window.addEventListener('resize', queuePin);
  window.addEventListener('orientationchange', queuePin);
  window.addEventListener('scroll', queuePin, { passive: true });
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', queuePin);
    window.visualViewport.addEventListener('scroll', queuePin);
  }
  queuePin();
  setTimeout(pinBar, 400);
  window.addEventListener('load', queuePin);
})();
