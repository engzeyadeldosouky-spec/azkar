
/* الصفحة تُقدَّم على أي مسار (/x أو /he/x)، وعلى نسخة جيت هب تحت /azkar/،
   فنثبُّ جذر الموقع قبل قراءة المسارات النسبية التي بعدها. */
(function () {
  var root = location.pathname.indexOf('/azkar/') === 0 ? '/azkar/' : '/';
  document.write('<base href="' + root + '">');
})();
