

 
(function () {
  var want = null;
  try { want = new URLSearchParams(window.location.search).get('intro'); } catch (e) { }


  if (window.location.hash && want !== '1') { return; }

  /* الإنترو بيظهر في كل مرة، والعلامة المحفوظة ما بتتحوّلش لتحويل تلقائي */
  var root = document.documentElement;
  root.className += ' intro-on';
   
  window.setTimeout(function () {
    if (!window.__bunyanIntro) {
      root.className = root.className.replace(/\s*intro-on\b/, '');
    }
  }, 6000);
})();
