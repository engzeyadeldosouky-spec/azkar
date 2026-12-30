

 
(function () {

   
  try { if ('scrollRestoration' in history) { history.scrollRestoration = 'manual'; } } catch (e) { }

  if (window.__introRedirect) { return; }
  if (window.location.hash) { return; }
  /* الهاش الافتراضي بيمنع شاشة الإنترو من الظهور في كل فتحة.
     app.js بيعرف إنه افتراضي (مش اختيار المستخدم) وبيختار قسم الأذكار حسب الوقت. */
  window.__bootDefaultHash = true;
  var url = window.location.pathname + window.location.search + '#morning';
  try { history.replaceState(null, '', url); } catch (e) { window.location.hash = 'morning'; }
})();
