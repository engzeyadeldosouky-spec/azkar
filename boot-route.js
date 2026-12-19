

 
(function () {

  if (window.__introRedirect) { return; }
  if (window.location.hash) { return; }
  var url = window.location.pathname + window.location.search + '#morning';
  try { history.replaceState(null, '', url); } catch (e) { window.location.hash = 'morning'; }
})();
