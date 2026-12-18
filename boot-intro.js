
/* المقدّمة تُعرض مرة واحدة في المتصفّح. الصنف يُضاف قبل الرسم فلا تظهر ثم تختفي.
   ?intro=0 يمنعها، و?intro=1 يعيدها. */
(function () {
  var want = null;
  try { want = new URLSearchParams(window.location.search).get('intro'); } catch (e) { }


  if (window.location.hash && want !== '1') { return; }

  var seen = false;
  try { seen = !!window.localStorage.getItem('bunyan.intro.v1'); } catch (e) { seen = false; }
  if (want !== '1' && (seen || want === '0')) {

    window.__introRedirect = 1;
    window.location.replace('minshawi');
    return;
  }
  var root = document.documentElement;
  root.className += ' intro-on';
  /* إن لم يصل intro.js لأي سبب، لا نترك الصفحة محجوبة */
  window.setTimeout(function () {
    if (!window.__bunyanIntro) {
      root.className = root.className.replace(/\s*intro-on\b/, '');
    }
  }, 6000);
})();
