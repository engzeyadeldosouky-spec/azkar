


 
(function () {
  'use strict';

  var KEY = 'adhkar.quran.text.v1';
  var TKEY = 'adhkar.quran.time.v1';
  var TTL = 30 * 24 * 60 * 60 * 1000;  
  var MIN = 300000;  
  var CLOSE = '</scr' + 'ipt>';

  function valid(t) {
    return !!t && t.length > MIN && t.indexOf('window.QURAN_DATA') === 0 && t.indexOf(CLOSE) === -1;
  }

   
  function parseText(text) {
    try {
      var from = text.indexOf('{');
      var to = text.lastIndexOf('}');
      if (from < 0 || to <= from) { return null; }
      return JSON.parse(text.slice(from, to + 1));
    } catch (e) { return null; }
  }

   
  function fetchNow() {
    try {
      var x = new XMLHttpRequest();
      x.open('GET', 'quran-data.js', false);
      x.send(null);
      return (x.status === 200 || x.status === 0) ? parseText(x.responseText) : null;
    } catch (e) { return null; }
  }

  var cache = {
    get: function () {
      try {
        var raw = window.localStorage.getItem(KEY);
        if (!valid(raw)) { return null; }
        var t = Number(window.localStorage.getItem(TKEY) || 0);
        if (!t || (Date.now() - t) > TTL) { return null; }
        return raw;
      } catch (e) { return null; }
    },
    put: function (text) {
      if (!valid(text)) { return; }
      try {
        window.localStorage.setItem(KEY, text);
        window.localStorage.setItem(TKEY, String(Date.now()));
      } catch (e) {   }
    },
    

 
    inject: function (text) {
      var data = parseText(text);
      if (!data) { data = fetchNow(); }  
      if (data) { window.QURAN_DATA = data; }
    },
     
    prime: function () {
      if (!window.QURAN_DATA || cache.get()) { return; }
      try {
        fetch('quran-data.js', { cache: 'force-cache' })
          .then(function (r) { return r.text(); })
          .then(function (txt) { cache.put(txt); })
          .catch(function () { });
      } catch (e) { }
    }
  };

  window.QuranCache = cache;

   
  if (document.currentScript && document.currentScript.hasAttribute('data-boot')) {
    var raw = cache.get();
    if (raw) {
      cache.inject(raw);
    } else {
      document.write('<scr' + 'ipt defer src="quran-data.js">' + CLOSE);
      if (document.readyState === 'complete') { setTimeout(cache.prime, 800); }
      else { window.addEventListener('load', function () { setTimeout(cache.prime, 800); }); }
    }
  }
})();
