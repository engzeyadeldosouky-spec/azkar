/* صفحة «لا يوجد اتصال»: زر المحاولة بيتفعّل لما الشبكة ترجع.
   ملاحظة: navigator.onLine بتقول «فيه شبكة» مش «الموقع بيرد»، فمش بنقول
   للزائر إن الاتصال رجع غير لما المتصفح نفسه يبلّغ بحدث online. */
(function () {
  'use strict';

  var retry = document.getElementById('retry');
  var note = document.getElementById('net-note');
  if (!retry) { return; }

  function setReady(ready) {
    if (ready) { retry.removeAttribute('aria-disabled'); }
    else { retry.setAttribute('aria-disabled', 'true'); }
  }

  retry.addEventListener('click', function (ev) {
    ev.preventDefault();
    if (retry.getAttribute('aria-disabled') === 'true') { return; }
    /* إعادة تحميل نفس المسار اللي فشل، مش الصفحة الرئيسية. */
    location.reload();
  });

  setReady(navigator.onLine !== false);

  window.addEventListener('online', function () {
    setReady(true);
    if (note) { note.hidden = false; }
  });
  window.addEventListener('offline', function () {
    setReady(false);
    if (note) { note.hidden = true; }
  });
})();
