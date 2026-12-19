















 
(function () {
  'use strict';

  var S = window.BOOK_SOURCE;
  if (!S || !S.chapters) { return; }

  var BASE = S.base || ('books/' + S.id + '/');
  var got = {};                  
  var state = [];                

   
  window.BOOK_CHUNK = function (id, key, blocks) {
    if (id !== S.id) { return; }
    got[key] = blocks;
  };

  function chapter(i) { return S.chapters[i]; }

  function fresh(i) {
    return state[i] || (state[i] = {
      blocks: [], parts: 0, done: false, promise: null, failed: false, cbs: []
    });
  }

  
 
  function inject(url) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      var settled = false;
      s.src = url;
      s.async = true;
      s.onload = function () { if (!settled) { settled = true; resolve(); } };
      s.onerror = function () { if (!settled) { settled = true; reject(new Error('chunk-failed')); } };
      document.head.appendChild(s);
    });
  }

  function load(i, onProgress) {
    var ch = chapter(i);
    if (!ch) { return Promise.reject(new Error('no-chapter')); }
    var st = fresh(i);

    if (onProgress) {
      st.cbs.push(onProgress);
       
      if (st.parts > 0) { try { onProgress(st.blocks.slice(), st.done); } catch (e) { } }
    }

    if (st.done) { return Promise.resolve(st.blocks); }
    if (st.promise) { return st.promise; }

    st.failed = false;
    st.promise = (async function () {
      for (var p = st.parts; p < ch.parts.length; p++) {
        var part = ch.parts[p];
        if (!got[i + '-' + p]) {
          try {
            await inject(BASE + part.u);
          } catch (e) {
            st.failed = true;
            st.promise = null;
            throw e;
          }
        }
        var blocks = got[i + '-' + p];
        if (!blocks) {
          st.failed = true;
          st.promise = null;
          throw new Error('chunk-empty');
        }
        st.blocks = st.blocks.concat(blocks);
        st.parts = p + 1;
        var final = st.parts >= ch.parts.length;
        st.done = final;
        var cbs = st.cbs.slice();
        for (var c = 0; c < cbs.length; c++) {
          try { cbs[c](st.blocks.slice(), final); } catch (e) { }
        }
        if (final) { st.cbs = []; }
      }
      return st.blocks;
    })();

    return st.promise;
  }

   
  function head(i) {
    var st = fresh(i);
    if (st.parts > 0) { return Promise.resolve(st.blocks.slice()); }
    var p = load(i);
    if (!st.headPromise) {
      st.headPromise = new Promise(function (resolve, reject) {
        var tries = 0;
        (function wait() {
          if (st.parts > 0) { st.headPromise = null; resolve(st.blocks.slice()); return; }
          if (st.failed) { st.headPromise = null; reject(new Error('chunk-failed')); return; }
          if (++tries > 1200) { st.headPromise = null; reject(new Error('chunk-timeout')); return; }
          setTimeout(wait, 15);
        })();
      });
    }
    p.catch(function () { });
    return st.headPromise;
  }

  function blocks(i) {
    var st = state[i];
    return st ? st.blocks.slice() : [];
  }

  function hasHead(i) { return !!(state[i] && state[i].parts > 0); }

  function prefetch(i) {
    var st = state[i];
    if (st && (st.done || st.promise)) { return st.promise || Promise.resolve(); }
    return load(i).catch(function () { });
  }

  

 
  function order(center) {
    var n = S.chapters.length;
    var out = [];
    if (center >= 0 && center < n) { out.push(center); }
    for (var d = 1; d < n; d++) {
      if (center + d < n) { out.push(center + d); }
      if (center - d >= 0) { out.push(center - d); }
    }
    for (var i = 0; i < n; i++) { if (out.indexOf(i) === -1) { out.push(i); } }
    return out;
  }

  function warm(center, done) {
    var conn = navigator.connection;
    if (conn && (conn.saveData || /^(slow-)?2g$/.test(conn.effectiveType || ''))) { return; }
    var list = order(center);
    var k = 0;
    function step() {
      while (k < list.length && (state[list[k]] && state[list[k]].done)) { k++; }
      if (k >= list.length) { if (done) { done(); } return; }
      var n = list[k++];
      load(n).catch(function () { }).then(function () { setTimeout(step, 120); });
    }
    step();
  }

  function isLoaded(i) { return !!(state[i] && state[i].done); }

  window.BOOK = {
    id: S.id,
    data: S,
    chapter: chapter,
    count: S.chapters.length,
    head: head,
    blocks: blocks,
    hasHead: hasHead,
    load: load,
    prefetch: prefetch,
    warm: warm,
    isLoaded: isLoaded,
    isBusy: function (i) { return !!(state[i] && state[i].promise); }
  };
})();
