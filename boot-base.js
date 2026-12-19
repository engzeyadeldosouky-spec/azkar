

 
(function () {
  var root = location.pathname.indexOf('/azkar/') === 0 ? '/azkar/' : '/';
  document.write('<base href="' + root + '">');
})();
