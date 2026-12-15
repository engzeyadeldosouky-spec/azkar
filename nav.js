/* شريط الأقسام: صفّ واحد يمرّ أفقيًا على الهاتف، مع تمركز القسم المفتوح */
(function () {
  'use strict';

  /* التلاشي على الطرف اللي فيه محتوى مستخبي بس، فالعنصر المفتوح ما يتقصّش */
  function updateFade(nav) {
    var max = nav.scrollWidth - nav.clientWidth;
    var pos = Math.abs(nav.scrollLeft);
    nav.classList.toggle('is-start', pos < 1);
    nav.classList.toggle('is-end', pos >= max - 1);
  }

  function inView(nav, el) {
    var nr = nav.getBoundingClientRect();
    var ar = el.getBoundingClientRect();
    return ar.left >= nr.left - 1 && ar.right <= nr.right + 1;
  }

  function centerActive() {
    var nav = document.querySelector('.switch');
    if (!nav) { return; }
    /* .is-scroll هي اللي تشغّل تلاشي الطرفين في CSS، وتخلّي الصفّ يبدأ من
       أوّل عنصر بدل ما يتوسّط فيقصّ الطرفين. */
    var overflows = nav.scrollWidth > nav.clientWidth + 1;
    nav.classList.toggle('is-scroll', overflows);
    if (!overflows) { return; }
    updateFade(nav);
    var active = nav.querySelector('[aria-current="page"], [aria-selected="true"]');
    if (!active) { return; }
    if (inView(nav, active)) { return; }
    var nr = nav.getBoundingClientRect();
    var ar = active.getBoundingClientRect();
    var delta = (ar.left - nr.left) - (nr.width - ar.width) / 2;
    var before = nav.scrollLeft;
    nav.scrollLeft = before + delta;
    /* في RTL تختلف إشارة scrollLeft بين المتصفحات؛ لو ما وصلش، جرّب العكس */
    if (!inView(nav, active)) {
      nav.scrollLeft = before - delta;
    }
  }

  var timer = null;
  function later() {
    clearTimeout(timer);
    timer = setTimeout(centerActive, 80);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', centerActive);
  } else {
    centerActive();
  }
  window.addEventListener('load', centerActive);
  /* بعد وصول الخطوط تتغيّر عروض التبويبات، فنعيد التمركز */
  if (document.fonts && document.fonts.ready && document.fonts.ready.then) {
    document.fonts.ready.then(function () { centerActive(); });
  }
  window.addEventListener('resize', later);
  document.addEventListener('scroll', function (e) {
    var el = e.target;
    if (el && el.classList && el.classList.contains('switch')) { updateFade(el); }
  }, true);
  document.addEventListener('click', function (e) {
    var el = e.target;
    while (el && el !== document) {
      if (el.classList && el.classList.contains('lang__btn')) { later(); return; }
      el = el.parentNode;
    }
  }, true);
})();
