/* المنشاوي — تبويب التلاوات.
   الفهرس من minshawi-data.js (من موقع الشيخ)، والصوت بيتشبّك من نفس الموقع
   بالبثّ: https://www.alminshawi.com/media/index.php?k=<key>
   ما فيش صوت مستضاف عندنا، والصفحة ما بتنزّلش غير اللي الزائر بيشغّله. */
(function () {
  'use strict';

  var DATA = window.MINSHAWI || { sections: [], items: [] };
  var BASE = 'https://www.alminshawi.com/';
  var SECTIONS = DATA.sections || [];
  var ITEMS = DATA.items || [];

  var AR = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  function ar(n) { return String(n).replace(/[0-9]/g, function (d) { return AR[+d]; }); }

  var elSec = document.getElementById('mnsh-sections');
  var elDesc = document.getElementById('mnsh-sec-desc');
  var elList = document.getElementById('mnsh-list');
  var elCount = document.getElementById('mnsh-count');
  var elEmpty = document.getElementById('mnsh-empty');
  var elQ = document.getElementById('mnsh-q');
  var elPlayer = document.getElementById('mnsh-player');
  var elAudio = document.getElementById('mnsh-audio');
  var elTitle = document.getElementById('mnsh-p-title');
  var elSub = document.getElementById('mnsh-p-sub');
  var elPlay = document.getElementById('mnsh-p-play');
  var elClose = document.getElementById('mnsh-p-close');
  var elFill = document.getElementById('mnsh-p-fill');
  var live = document.getElementById('live');

  if (!elList) { return; }

  var state = { section: (SECTIONS[0] && SECTIONS[0].id) || '', q: '', playing: null };

  function sectionById(id) {
    for (var i = 0; i < SECTIONS.length; i++) { if (SECTIONS[i].id === id) { return SECTIONS[i]; } }
    return null;
  }

  function chips() {
    var html = '';
    SECTIONS.forEach(function (s) {
      html += '<button class="mnsh-chip" type="button" role="tab" data-sec="' + s.id + '" aria-selected="' +
        (s.id === state.section ? 'true' : 'false') + '">' + s.title +
        '<b>' + ar(s.count) + '</b></button>';
    });
    elSec.innerHTML = html;
  }

  function meta(a) {
    var bits = [];
    if (a.v) { bits.push(a.v); }
    if (a.y) { bits.push(a.y); }
    return bits.join(' · ');
  }

  function render() {
    var q = state.q.trim();
    var rows = ITEMS.filter(function (a) {
      if (a.s !== state.section) { return false; }
      if (!q) { return true; }
      return (a.t + ' ' + a.v + ' ' + a.y).indexOf(q) !== -1;
    });

    var sec = sectionById(state.section);
    elDesc.textContent = sec ? (sec.desc || '') : '';
    elCount.textContent = ar(rows.length) + ' تلاوة';

    var html = '';
    rows.forEach(function (a) {
      var num = /^\d+$/.test(String(a.n)) ? ar(a.n) : '·';
      html += '<div class="mnsh-row" data-key="' + a.k + '" data-id="' + a.id + '" data-title="' + a.t + '" role="button" tabindex="0">' +
        '<span class="mnsh-row__num">' + num + '</span>' +
        '<span class="mnsh-row__body"><span class="mnsh-row__name">' + a.t + '</span>' +
        '<span class="mnsh-row__meta">' + meta(a) + '</span></span>' +
        '<span class="mnsh-row__dur">' + (a.d || '') + '</span>' +
        '<a class="mnsh-row__dl" href="' + BASE + 'media/index.php?k=' + a.k + '&dl=1" target="_blank" rel="noopener noreferrer" aria-label="تحميل: ' + a.t + '" title="تحميل">⤓</a>' +
        '</div>';
    });
    elList.innerHTML = html;
    elEmpty.hidden = rows.length > 0;
  }

  function play(key, title, id) {
    state.playing = id;
    elTitle.textContent = title;
    elSub.textContent = 'الشيخ محمد صديق المنشاوي';
    elPlayer.hidden = false;
    if (elAudio.getAttribute('data-key') !== key) {
      elAudio.setAttribute('data-key', key);
      elAudio.src = BASE + 'media/index.php?k=' + key;
    }
    var p = elAudio.play();
    if (p && p.catch) { p.catch(function () { elPlay.textContent = '▶'; }); }
    Array.prototype.forEach.call(elList.querySelectorAll('.mnsh-row'), function (row) {
      row.classList.toggle('is-on', row.getAttribute('data-id') === id);
    });
  }

  elList.addEventListener('click', function (ev) {
    if (ev.target.closest('.mnsh-row__dl')) { return; }
    var row = ev.target.closest('.mnsh-row');
    if (!row) { return; }
    play(row.getAttribute('data-key'), row.getAttribute('data-title'), row.getAttribute('data-id'));
  });
  elList.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Enter' && ev.key !== ' ') { return; }
    var row = ev.target.closest('.mnsh-row');
    if (!row) { return; }
    ev.preventDefault();
    play(row.getAttribute('data-key'), row.getAttribute('data-title'), row.getAttribute('data-id'));
  });

  elSec.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-sec]');
    if (!b) { return; }
    state.section = b.getAttribute('data-sec');
    Array.prototype.forEach.call(elSec.querySelectorAll('[data-sec]'), function (c) {
      c.setAttribute('aria-selected', c === b ? 'true' : 'false');
    });
    render();
  });

  elQ.addEventListener('input', function () { state.q = elQ.value; render(); });

  elPlay.addEventListener('click', function () {
    if (elAudio.paused) { elAudio.play(); } else { elAudio.pause(); }
  });
  elAudio.addEventListener('play', function () { elPlay.textContent = '❚❚'; elPlay.setAttribute('aria-label', 'إيقاف مؤقت'); });
  elAudio.addEventListener('pause', function () { elPlay.textContent = '▶'; elPlay.setAttribute('aria-label', 'تشغيل'); });
  elAudio.addEventListener('timeupdate', function () {
    var d = elAudio.duration;
    elFill.style.width = (d && isFinite(d)) ? ((elAudio.currentTime / d) * 100).toFixed(1) + '%' : '0';
  });
  elClose.addEventListener('click', function () {
    elAudio.pause();
    elAudio.removeAttribute('src');
    elAudio.setAttribute('data-key', '');
    elPlayer.hidden = true;
    Array.prototype.forEach.call(elList.querySelectorAll('.mnsh-row.is-on'), function (r) { r.classList.remove('is-on'); });
  });

  chips();
  render();
})();
