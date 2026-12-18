
/* بلا هاش: الصفحة تفتح على أذكار الصباح، فـ«النهاردة» لم تعد في الشريط.
   لا انتقال إلى صفحة أخرى، فالمقدّمة تُعرض كما هي. */
(function () {
  /* المقدّمة بتحوّل الزائر على المنشاوي، فما نضيفش هاش لصفحة بنسيبها. */
  if (window.__introRedirect) { return; }
  if (window.location.hash) { return; }
  var url = window.location.pathname + window.location.search + '#morning';
  try { history.replaceState(null, '', url); } catch (e) { window.location.hash = 'morning'; }
})();
