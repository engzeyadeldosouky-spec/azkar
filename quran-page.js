/* أدوات صفحة المصحف: تكبير/تصغير الخط + مشاركة السورة.
   الشكل في quran-page.css، والنصّ نفسه في quran-data.js ومش بنلمسه. */
(function () {
  'use strict';

  var KEY = 'binyan.quran.fs';
  var MIN = 1.2, MAX = 2.3, STEP = 0.1;
  var root = document.documentElement;

  function stored() {
    var v = 0;
    try { v = parseFloat(localStorage.getItem(KEY)); } catch (e) { v = 0; }
    return isFinite(v) && v > 0 ? v : 0;
  }

  function current() {
    var v = stored();
    if (v) { return v; }
    return window.matchMedia && window.matchMedia('(min-width:62rem)').matches ? 1.9 : 1.6;
  }

  function paint() {
    var v = current();
    var minus = document.getElementById('qfs-minus');
    var plus = document.getElementById('qfs-plus');
    if (minus) { minus.disabled = v <= MIN + 0.001; }
    if (plus) { plus.disabled = v >= MAX - 0.001; }
  }

  function set(v) {
    v = Math.min(MAX, Math.max(MIN, Math.round(v * 100) / 100));
    try { localStorage.setItem(KEY, String(v)); } catch (e) {}
    root.style.setProperty('--quran-fs', v.toFixed(2) + 'rem');
    paint();
  }

  function toast(message) {
    var el = document.getElementById('toast');
    if (!el) { return; }
    el.textContent = message;
    el.classList.add('is-shown');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.classList.remove('is-shown'); }, 2400);
  }

  var v0 = stored();
  if (v0) { root.style.setProperty('--quran-fs', v0.toFixed(2) + 'rem'); }

  document.addEventListener('click', function (ev) {
    var t = ev.target;
    if (!t || !t.closest) { return; }

    if (t.closest('#qfs-plus')) { set(current() + STEP); return; }
    if (t.closest('#qfs-minus')) { set(current() - STEP); return; }

    if (t.closest('#quran-share')) {
      var titleEl = document.getElementById('reader-title');
      var name = titleEl ? titleEl.textContent.trim() : 'القرآن الكريم';
      var url = location.href;
      var text = 'سورة ' + name + ' — بنيان';
      if (navigator.share) {
        navigator.share({ title: text, url: url }).catch(function () {});
        return;
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(function () {
          toast('تم نسخ رابط السورة');
        }, function () { toast('مش قادر أنسخ الرابط'); });
        return;
      }
      toast(url);
    }
  });

  if (window.matchMedia) {
    var mq = window.matchMedia('(min-width:62rem)');
    var onChange = function () { if (!stored()) { root.style.removeProperty('--quran-fs'); } paint(); };
    if (mq.addEventListener) { mq.addEventListener('change', onChange); }
    else if (mq.addListener) { mq.addListener(onChange); }
  }

  paint();
})();
