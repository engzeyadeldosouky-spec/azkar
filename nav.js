/* شريط الأقسام: صفّ واحد يمرّ أفقيًا على الهاتف، مع تمركز القسم المفتوح */
(function () {
  'use strict';

  function centerActive() {
    var nav = document.querySelector('.switch');
    if (!nav) { return; }
    if (nav.scrollWidth <= nav.clientWidth + 1) { return; }
    var active = nav.querySelector('[aria-current="page"], [aria-selected="true"]');
    if (!active) { return; }
    var nr = nav.getBoundingClientRect();
    var ar = active.getBoundingClientRect();
    var delta = (ar.left - nr.left) - (nr.width - ar.width) / 2;
    if (Math.abs(delta) > 2) { nav.scrollLeft += delta; }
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
  document.addEventListener('click', function (e) {
    var el = e.target;
    while (el && el !== document) {
      if (el.classList && el.classList.contains('lang__btn')) { later(); return; }
      el = el.parentNode;
    }
  }, true);
})();
