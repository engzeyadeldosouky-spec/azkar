















 
(function () {
  'use strict';

  var host = location.hostname || '';
  if (!/(^|\.)binyan\.pages\.dev$/i.test(host)) { return; }

  var SENTRY_LOADER = 'https://js-de.sentry-cdn.com/cb8c8cd96bbb3acf3685bd37f541acb5.min.js';


  function addScript(src, attrs, onload) {
    try {
      var s = document.createElement('script');
      s.src = src;
      s.async = true;
      if (attrs) {
        for (var k in attrs) {
          if (Object.prototype.hasOwnProperty.call(attrs, k)) { s.setAttribute(k, attrs[k]); }
        }
      }
      if (onload) { s.onload = onload; }
      (document.head || document.documentElement).appendChild(s);
    } catch (e) {   }
  }

  addScript(SENTRY_LOADER, { crossorigin: 'anonymous' });

})();
