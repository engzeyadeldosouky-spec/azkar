

 
(function () {

   
  try { if ('scrollRestoration' in history) { history.scrollRestoration = 'manual'; } } catch (e) { }

  if (window.__introRedirect) { return; }
  if (window.location.hash) { return; }
  var url = window.location.pathname + window.location.search + '#morning';
  try { history.replaceState(null, '', url); } catch (e) { window.location.hash = 'morning'; }
})();
