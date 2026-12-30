/* تاب الأذكار في الشريط السفلي على الصفحات غير الرئيسية.
   في index.html الشريط من نوع button وapp.js هو اللي بيغيّر القسم والوقت؛
   هنا الشريط روابط، فالملف ده بيغيّر اسم الرابط وأيقونته والوجهة اللي بيوصلها
   حسب وقت اليوم: الفجر→العصر صباح، العصر→العشاء مساء، العشاء→الفجر نوم. */
(function () {
  'use strict';

  var FIXED = { fajr: 5, asr: 15, isha: 19 };
  var LABEL = { morning: 'أذكار الصباح', evening: 'أذكار المساء', sleep: 'أذكار النوم' };
  var VIEW = { morning: 'morning', evening: 'evening', sleep: 'cat11' };
  var ICON = {
    morning: '<path d="M3.4 18.4h17.2"/><path d="M7 18.4a5 5 0 0 1 10 0"/><path d="M12 4.4v2.4"/><path d="M5.6 7.9l1.6 1.6"/><path d="M18.4 7.9l-1.6 1.6"/>',
    evening: '<path d="M3.4 18.4h17.2"/><path d="M7 18.4a5 5 0 0 1 10 0"/><path d="M12 3.6v6.2"/><path d="M9.6 7.6 12 10l2.4-2.4"/>',
    sleep: '<path d="M19.9 14.3A8.3 8.3 0 0 1 9.7 4.1 8.5 8.5 0 1 0 19.9 14.3Z"/>'
  };

  function read(key) {
    try { return JSON.parse(window.localStorage.getItem(key) || 'null'); } catch (e) { return null; }
  }

  function phaseKey(date) {
    date = date || new Date();
    var place = read('salah.place.v1');
    var opts = read('salah.opts.v1') || {};
    if (place && typeof place.lat === 'number' && typeof place.lon === 'number' && window.SalahTimes) {
      try {
        var t = window.SalahTimes.dayTimes(date, place,
          window.SalahTimes.methodById(opts.method || 'egypt'), opts.asr === 2 ? 2 : 1);
        if (t && t.fajr && t.asr && t.isha) {
          var ts = date.getTime();
          if (ts < +t.fajr || ts >= +t.isha) { return 'sleep'; }
          return ts < +t.asr ? 'morning' : 'evening';
        }
      } catch (e) { }
    }
    var h = date.getHours() + date.getMinutes() / 60;
    if (h >= FIXED.fajr && h < FIXED.asr) { return 'morning'; }
    if (h >= FIXED.asr && h < FIXED.isha) { return 'evening'; }
    return 'sleep';
  }

  function paint() {
    var key = phaseKey();
    var links = document.querySelectorAll('.tabbar a.tabbar__tab');
    for (var i = 0; i < links.length; i++) {
      var a = links[i];
      var href = a.getAttribute('href') || '';
      if (!/^index\.html#(morning|evening|cat11)$/.test(href)) { continue; }
      a.setAttribute('href', 'index.html#' + VIEW[key]);
      a.setAttribute('aria-label', LABEL[key]);
      a.setAttribute('title', LABEL[key]);
      var icon = a.querySelector('.tabbar__icon');
      if (icon) { icon.innerHTML = ICON[key]; }
      var lbl = a.querySelector('.tabbar__label');
      if (lbl) { lbl.setAttribute('data-i18n', LABEL[key]); lbl.textContent = LABEL[key]; }
    }
    window.__tabPhase = key;
  }

  paint();
  window.setInterval(paint, 60000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { paint(); } });
})();
