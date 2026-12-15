/* تسجيل عامل الخدمة (sw.js).
   في ملف منفصل لأن سياسة المحتوى تمنع السكربت المضمَّن في أي صفحة.
   المسار نسبي، فيشتغل على الجذر وعلى /azkar/ في نسخة جيت هب. */
(function () {
  'use strict';

  if (!('serviceWorker' in navigator) || !window.isSecureContext) { return; }

  function register() {
    navigator.serviceWorker.register('sw.js', { scope: './', updateViaCache: 'none' })
      .catch(function () {
        /* متصفح قديم أو سياق غير آمن: الموقع بيكمّل عادي بلا عمل بلا إنترنت. */
      });
  }

  if (document.readyState === 'complete') { register(); }
  else { window.addEventListener('load', register); }
})();
