/* تسجيل عامل الخدمة (sw.js).
   في ملف منفصل لأن سياسة المحتوى تمنع السكربت المضمَّن في أي صفحة.
   المسار نسبي، فيشتغل على الجذر وعلى /azkar/ في نسخة جيت هب.

   وبعد التسجيل بنطلب من العامل فحصًا واحدًا: هل فيه درس جديد؟ وهل فات
   ميعاد تذكير؟ الفحص نفسه هو اللي بيقرّر، والعامل بيحدّد وتيرة الفحوصات
   عشان كل تنقّل في الموقع ما يبقاش طلب شبكة زيادة. */
(function () {
  'use strict';

  if (!('serviceWorker' in navigator) || !window.isSecureContext) { return; }

  function ping(reg) {
    try {
      if (reg && reg.active) { reg.active.postMessage({ type: 'binyan-check' }); }
    } catch (e) { /* تجاهل */ }
  }

  function register() {
    navigator.serviceWorker.register('sw.js', { scope: './', updateViaCache: 'none' })
      .then(function (reg) {
        ping(reg);
        /* عامل جديد استلم الصفحة: فرصة تانية للفحص */
        navigator.serviceWorker.addEventListener('controllerchange', function () { ping(reg); });
      })
      .catch(function () {
        /* متصفح قديم أو سياق غير آمن: الموقع بيكمّل عادي بلا عمل بلا إنترنت. */
      });
  }

  if (document.readyState === 'complete') { register(); }
  else { window.addEventListener('load', register); }
})();
