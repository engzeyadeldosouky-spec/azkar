/* مقدّمة بنيان: تخرج بالنقرة أو بالتمرير أو بمفتاح Esc، وتمضي من نفسها بعد لحظات.
   تُحفظ في المتصفّح فلا تعود مع كل زيارة. إعادة عرضها: أضف ?intro=1 إلى الرابط. */
(function () {
  'use strict';

  var KEY = 'bunyan.intro.v1';
  var root = document.documentElement;
  var el = document.getElementById('intro');
  if (!el || !root.classList.contains('intro-on')) { return; }
  window.__bunyanIntro = 1;

  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  /* الزرّ يستقرّ عند ١٫٨ ثانية تقريبًا؛ نتركه بعده لحظة قصيرة قبل أن نمضي إلى الصفحة */
  var SETTLE = reduce ? 1100 : 2200;
  var DWELL = reduce ? 1300 : 1400;
  var FADE = reduce ? 0 : 520;

  var closing = false;
  var timer = null;

  function remember() {
    try { window.localStorage.setItem(KEY, '1'); } catch (e) { /* التخزين غير متاح */ }
  }

  function stop() {
    if (timer) { window.clearTimeout(timer); timer = null; }
  }

  function close() {
    if (closing) { return; }
    closing = true;
    stop();
    remember();
    unbind();
    el.classList.add('is-out');
    window.setTimeout(function () {
      root.classList.remove('intro-on');
      if (el.parentNode) { el.parentNode.removeChild(el); }
      /* المقدّمة بتودّي على المنشاوي، وهي الصفحة الرئيسية دلوقتي.
         اللي بيدوس على لينك جوّه المقدّمة بيروح بنفسه (onClick بيرجع قبل close). */
      window.location.assign('minshawi');
    }, FADE);
  }

  function schedule(ms) {
    stop();
    timer = window.setTimeout(close, ms);
  }

  function onKey(e) {
    if (e.key === 'Escape' || e.key === 'Esc') { close(); return; }
    if (e.key === 'Tab') { stop(); }
  }

  function onIntent() { close(); }

  function onClick(e) {
    var t = e.target;
    while (t && t !== el) {
      if (t.tagName === 'A' || t.tagName === 'BUTTON') { remember(); return; }
      t = t.parentNode;
    }
    close();
  }

  function hold() { stop(); }
  function resume() { if (!closing) { schedule(DWELL); } }

  function bind() {
    el.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    window.addEventListener('wheel', onIntent, { passive: true });
    window.addEventListener('touchmove', onIntent, { passive: true });
    el.addEventListener('mouseenter', hold);
    el.addEventListener('mouseleave', resume);
    el.addEventListener('focusin', hold);
    el.addEventListener('focusout', resume);
  }

  function unbind() {
    el.removeEventListener('click', onClick);
    document.removeEventListener('keydown', onKey);
    window.removeEventListener('wheel', onIntent);
    window.removeEventListener('touchmove', onIntent);
    el.removeEventListener('mouseenter', hold);
    el.removeEventListener('mouseleave', resume);
    el.removeEventListener('focusin', hold);
    el.removeEventListener('focusout', resume);
  }

  bind();
  schedule(SETTLE + DWELL);
})();
