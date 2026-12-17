/* المنشاوي — تبويب التلاوات.
   الفهرس والتوقيتات من minshawi-data.js (من موقع الشيخ)، والصوت بيتشبّك من
   نفس الموقع بالبثّ. نصّ الآيات من quran-data.js بتاع الموقع، وبيتحمّل أول
   مرة بس لما حد يشغّل تلاوة. ما فيش صوت مستضاف عندنا. */
(function () {
  'use strict';

  var DATA = window.MINSHAWI || { sections: [], items: [], sync: {} };
  var BASE = 'https://www.alminshawi.com/';
  var SECTIONS = DATA.sections || [];
  var ITEMS = DATA.items || [];
  var SYNC = DATA.sync || {};

  /* نصّ القسم الطويل: نفس كلام موقع الشيخ في صفحة «تلاوات مختارة» */
  var LONGDESC = {
    mukhtara: '<p>نخبةٌ من أجود تلاوات الشيخ المنشاوي رحمه الله، اختارها المحدِّث الشيخ أبو إسحاق الحويني رحمه الله، الذي كان من أعرف الناس بتلاواته وأشدِّهم تعلُّقًا بها، وكان يحبُّ أن يستمع إليها دون أن يملَّ من تكرارها، حتى بقي أثرُ سماعها ظاهرًا في صوته هو نفسه.</p>' +
      '<p>وللشيخ المنشاوي بابٌ خاص ضمن سيرة الشيخ أبي إسحاق الحويني رحمه الله، على <a href="https://www.alhuwayni.com" target="_blank" rel="noopener noreferrer">alhuwayni.com</a>.</p>'
  };

  var AR = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  function ar(n) { return String(n).replace(/[0-9]/g, function (d) { return AR[+d]; }); }
  function mmss(sec) {
    if (!isFinite(sec) || sec < 0) { return '٠:٠٠'; }
    var m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    return ar(m) + ':' + (s < 10 ? '٠' : '') + ar(s);
  }

  var el = {
    links: document.getElementById('mnsh-links'),
    stats: document.getElementById('mnsh-stats'),
    title: document.getElementById('mnsh-title'),
    count: document.getElementById('mnsh-count'),
    desc: document.getElementById('mnsh-desc'),
    introImg: document.getElementById('mnsh-intro-img'),
    list: document.getElementById('mnsh-list'),
    empty: document.getElementById('mnsh-empty'),
    q: document.getElementById('mnsh-q'),
    quran: document.getElementById('mnsh-quran'),
    quranTab: document.getElementById('mnsh-quran-tab'),
    quranBody: document.getElementById('mnsh-quran-body'),
    quranNote: document.getElementById('mnsh-quran-note'),
    player: document.getElementById('mnsh-player'),
    wave: document.getElementById('mnsh-wave'),
    audio: document.getElementById('mnsh-audio'),
    pTitle: document.getElementById('mnsh-p-title'),
    pSub: document.getElementById('mnsh-p-sub'),
    pPlay: document.getElementById('mnsh-p-play'),
    pBack: document.getElementById('mnsh-p-back'),
    pFwd: document.getElementById('mnsh-p-fwd'),
    pMute: document.getElementById('mnsh-p-mute'),
    pClose: document.getElementById('mnsh-p-close'),
    pCur: document.getElementById('mnsh-p-cur'),
    pDur: document.getElementById('mnsh-p-dur'),
    live: document.getElementById('live')
  };
  if (!el.list) { return; }

  var forcedSec = (/[?&]sec=([a-z0-9-]+)/.exec(location.search) || [])[1];
  var state = { section: (forcedSec && SECTIONS.some(function (x) { return x.id === forcedSec; }) ? forcedSec : (SECTIONS[0] && SECTIONS[0].id) || ''), q: '', playing: null, stamps: [], offset: 0, verses: [], liveVerse: -1, quranLoading: false };

  function sectionById(id) {
    for (var i = 0; i < SECTIONS.length; i++) { if (SECTIONS[i].id === id) { return SECTIONS[i]; } }
    return null;
  }
  function itemById(id) {
    for (var i = 0; i < ITEMS.length; i++) { if (ITEMS[i].id === id) { return ITEMS[i]; } }
    return null;
  }
  function surahName(n) {
    var Q = window.QURAN_DATA;
    if (!Q || !Q.surahs || !Q.surahs[n - 1]) { return 'سورة ' + n; }
    return Q.surahs[n - 1].name;
  }

  /* ---------- القائمة الجانبية ---------- */

  function sidebar() {
    var html = '<p class="mnsh-links__title">الأقسام</p>';
    SECTIONS.forEach(function (s) {
      html += '<button class="mnsh-link" type="button" data-sec="' + s.id + '" aria-current="' +
        (s.id === state.section ? 'true' : 'false') + '">' +
        '<span class="mnsh-link__t">' + s.title + '</span>' +
        '<b>' + ar(s.count) + '</b>' +
        (s.desc ? '<span class="mnsh-link__d">' + s.desc + '</span>' : '') + '</button>';
    });
    html += '<a class="mnsh-link mnsh-link--out" href="https://www.alminshawi.com/%D8%A7%D9%84%D8%B3%D9%8A%D8%B1%D8%A9" target="_blank" rel="noopener noreferrer">اقرأ السيرة</a>';
    el.links.innerHTML = html;
    el.stats.innerHTML = ar(ITEMS.length) + ' تسجيلًا في ' + ar(SECTIONS.length) + ' أقسام<br>الفهرس من موقع الشيخ';
  }

  /* ---------- القائمة الرئيسية ---------- */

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
    el.title.textContent = sec ? sec.title : '';
    el.count.textContent = ar(rows.length) + ' تسجيلًا';
    el.desc.innerHTML = LONGDESC[state.section] || (sec && sec.desc ? '<p>' + sec.desc + '</p>' : '');

    var huw = state.section === 'mukhtara';
    el.introImg.src = huw ? 'mnsh-huwayni.jpg' : 'mnsh-portrait.jpg';
    el.introImg.alt = huw ? 'الشيخ أبو إسحاق الحويني' : 'الشيخ محمد صديق المنشاوي';
    el.introImg.width = huw ? 720 : 541;
    el.introImg.height = huw ? 540 : 567;
    el.introImg.classList.toggle('mnsh-intro__img--wide', huw);
    var bio = document.getElementById('mnsh-bio');
    if (bio) {
      /* في «تلاوات مختارة» بنسيب الصورة (صورة الشيخ الحويني) ظاهرة، وبنخفي
         كلام سيرة المنشاوي بس. */
      bio.hidden = false;
      bio.classList.toggle('is-huwayni', huw);
    }

    var html = '';
    rows.forEach(function (a) {
      var num = /^\d+$/.test(String(a.n)) ? ar(a.n) : '·';
      html += '<div class="mnsh-row' + (a.id === state.playing ? ' is-on' : '') + '" data-key="' + a.k + '" data-id="' + a.id + '" data-title="' + a.t + '" role="button" tabindex="0">' +
        '<span class="mnsh-row__num">' + num + '</span>' +
        '<span class="mnsh-row__body"><span class="mnsh-row__name">' + a.t + '</span>' +
        '<span class="mnsh-row__meta">' + meta(a) + '</span></span>' +
        '<span class="mnsh-row__dur">' + (a.d || '') + '</span>' +
        '<a class="mnsh-row__dl" href="' + BASE + 'media/index.php?k=' + a.k + '&dl=1" target="_blank" rel="noopener noreferrer" aria-label="تحميل: ' + a.t + '" title="تحميل">⤓</a>' +
        '</div>';
    });
    el.list.innerHTML = html;
    el.empty.hidden = rows.length > 0;
  }

  /* ---------- نصّ الآيات والتتبّع ---------- */

  function loadQuran(cb) {
    if (window.QURAN_DATA) { cb(); return; }
    if (state.quranLoading) { return; }
    state.quranLoading = true;
    var s = document.createElement('script');
    s.src = 'quran-data.js';
    s.onload = function () { state.quranLoading = false; cb(); };
    s.onerror = function () { state.quranLoading = false; };
    document.body.appendChild(s);
  }

  function renderVerses(surah, from, to) {
    var Q = window.QURAN_DATA;
    if (!Q || !Q.surahs || !Q.surahs[surah - 1]) { return; }
    var ayahs = Q.surahs[surah - 1].ayahs;
    var html = '';
    for (var i = 1; i <= ayahs.length; i++) {
      if (from && (i < from || i > to)) { continue; }
      html += '<span class="v" data-n="' + i + '">' + ayahs[i - 1] +
        '<span class="ayah" role="img" aria-label="الآية ' + ar(i) + '">' +
        '<span class="ayah__n">' + ar(i) + '</span></span></span> ';
    }
    el.quranBody.innerHTML = html;
    el.quranTab.textContent = Q.surahs[surah - 1].name;
    el.quran.hidden = false;
    state.verses = Array.prototype.slice.call(el.quranBody.querySelectorAll('.v'));
    state.liveVerse = -1;
  }

  function syncFor(assetId, surah) {
    var s = SYNC[assetId];
    if (!s || !s.recitation || !s.surah) { return null; }
    return { rec: s.recitation, surah: s.surah, offset: s.offsetMs || 0 };
  }

  function loadStamps(sync, asset) {
    state.stamps = [];
    state.offset = sync.offset || 0;
    if (!sync) {
      el.quranNote.textContent = 'التظليل غير متاح لهذا التسجيل، والنص معروض للقراءة';
      return;
    }
    el.quranNote.textContent = '…';
    fetch('/api/mnsh/timings?rec=' + sync.rec + '&surah=' + sync.surah)
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j || !j.ok || !j.data || !j.data.timestamps) { throw new Error('no'); }
        state.stamps = j.data.timestamps;
        el.quranNote.textContent = 'التظليل يعمل مع التلاوة';
      })
      .catch(function () {
        state.stamps = [];
        el.quranNote.textContent = 'التظليل غير متاح لهذا التسجيل، والنص معروض للقراءة';
      });
  }

  function markVerse() {
    if (!state.stamps.length || !state.verses.length) { return; }
    var t = el.audio.currentTime * 1000 - state.offset;
    var idx = -1;
    for (var i = 0; i < state.stamps.length; i++) {
      var st = state.stamps[i];
      if (t >= st.from && t < st.to) { idx = st.key ? parseInt(String(st.key).split(':')[1], 10) : i + 1; break; }
    }
    if (idx === state.liveVerse) { return; }
    state.liveVerse = idx;
    state.verses.forEach(function (v) {
      v.classList.toggle('is-live', parseInt(v.getAttribute('data-n'), 10) === idx);
    });
    var live = el.quranBody.querySelector('.v.is-live');
    if (live && live.scrollIntoView) { live.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
  }

  /* ---------- المشغّل ---------- */

  var WAVE_BARS = 64;
  function buildWave(seed) {
    var html = '';
    var h = 0;
    for (var i = 0; i < String(seed).length; i++) { h = (h * 31 + String(seed).charCodeAt(i)) % 9973; }
    for (var k = 0; k < WAVE_BARS; k++) {
      h = (h * 1103515245 + 12345) % 2147483648;
      var v = 22 + (h % 78);
      html += '<i style="height:' + v + '%"></i>';
    }
    el.wave.innerHTML = html;
  }

  function paintWave() {
    var bars = el.wave.children;
    var d = el.audio.duration;
    var p = d && isFinite(d) ? el.audio.currentTime / d : 0;
    var on = Math.round(p * bars.length);
    for (var i = 0; i < bars.length; i++) { bars[i].classList.toggle('on', i < on); }
    el.wave.setAttribute('aria-valuenow', String(Math.round(p * 100)));
  }

  function play(asset) {
    state.playing = asset.id;
    el.pTitle.textContent = asset.t;
    var sec = sectionById(asset.s);
    el.pSub.textContent = sec ? sec.title : '';
    el.player.hidden = false;
    if (el.audio.getAttribute('data-key') !== asset.k) {
      el.audio.setAttribute('data-key', asset.k);
      el.audio.src = BASE + 'media/index.php?k=' + asset.k;
      buildWave(asset.k);
    }
    var p = el.audio.play();
    if (p && p.catch) { p.catch(function () { el.pPlay.textContent = '▶'; }); }

    Array.prototype.forEach.call(el.list.querySelectorAll('.mnsh-row'), function (row) {
      row.classList.toggle('is-on', row.getAttribute('data-id') === asset.id);
    });

    var sync = syncFor(asset.id, asset.n);
    var surah = parseInt(asset.n, 10);
    if (!surah) { el.quran.hidden = true; return; }
    loadQuran(function () {
      renderVerses(surah);
      loadStamps(sync, asset);
    });
  }

  el.list.addEventListener('click', function (ev) {
    if (ev.target.closest('.mnsh-row__dl')) { return; }
    var row = ev.target.closest('.mnsh-row');
    if (!row) { return; }
    var a = itemById(row.getAttribute('data-id'));
    if (a) { play(a); }
  });
  el.list.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Enter' && ev.key !== ' ') { return; }
    var row = ev.target.closest('.mnsh-row');
    if (!row) { return; }
    ev.preventDefault();
    var a = itemById(row.getAttribute('data-id'));
    if (a) { play(a); }
  });

  el.links.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-sec]');
    if (!b) { return; }
    state.section = b.getAttribute('data-sec');
    previewVerses();
    Array.prototype.forEach.call(el.links.querySelectorAll('[data-sec]'), function (c) {
      c.setAttribute('aria-current', c === b ? 'true' : 'false');
    });
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  el.q.addEventListener('input', function () { state.q = el.q.value; render(); });

  el.pPlay.addEventListener('click', function () {
    if (el.audio.paused) { el.audio.play(); } else { el.audio.pause(); }
  });
  el.pBack.addEventListener('click', function () { el.audio.currentTime = Math.max(0, el.audio.currentTime - 10); });
  el.pFwd.addEventListener('click', function () { el.audio.currentTime = Math.min(el.audio.duration || 0, el.audio.currentTime + 10); });
  el.pMute.addEventListener('click', function () {
    el.audio.muted = !el.audio.muted;
    el.pMute.textContent = el.audio.muted ? '🔇' : '🔊';
  });
  el.pClose.addEventListener('click', function () {
    el.audio.pause();
    el.audio.removeAttribute('src');
    el.audio.setAttribute('data-key', '');
    el.player.hidden = true;
    el.quran.hidden = true;
    state.playing = null;
    Array.prototype.forEach.call(el.list.querySelectorAll('.mnsh-row.is-on'), function (r) { r.classList.remove('is-on'); });
  });

  el.wave.addEventListener('click', function (ev) {
    var d = el.audio.duration;
    if (!d || !isFinite(d)) { return; }
    var box = el.wave.getBoundingClientRect();
    var x = ev.clientX - box.left;
    el.audio.currentTime = Math.max(0, Math.min(d, (x / box.width) * d));
    paintWave();
  });

  el.audio.addEventListener('play', function () { el.pPlay.textContent = '❚❚'; el.pPlay.setAttribute('aria-label', 'إيقاف مؤقت'); });
  el.audio.addEventListener('pause', function () { el.pPlay.textContent = '▶'; el.pPlay.setAttribute('aria-label', 'تشغيل'); });
  el.audio.addEventListener('loadedmetadata', function () { el.pDur.textContent = mmss(el.audio.duration); });
  el.audio.addEventListener('timeupdate', function () {
    el.pCur.textContent = mmss(el.audio.currentTime);
    paintWave();
    markVerse();
  });

  /* اللوحة بتظهر من أول ما الصفحة تفتح على السورة اللي في أول التلاوات،
     من غير تشغيل؛ التتبّع بيبدأ لما حد يشغّل. */
  function previewVerses() {
    var first = null;
    for (var i = 0; i < ITEMS.length; i++) {
      if (ITEMS[i].s === state.section && parseInt(ITEMS[i].n, 10)) { first = ITEMS[i]; break; }
    }
    if (!first) { el.quran.hidden = true; return; }
    loadQuran(function () {
      renderVerses(parseInt(first.n, 10));
      el.quranNote.textContent = 'النص معروض للقراءة، ويبدأ التظليل عند تشغيل التلاوة';
    });
  }

  /* الأقسام في الموبايل بتيجي بعد كتلة صورة الشيخ ووصفه؛ وعلى الشاشات الكبيرة
     تفضل في العمود الجانبي زي ما هي. */
  var narrow = window.matchMedia('(max-width: 61.99rem)');
  function placeLinks() {
    if (!el.links || !el.stats) { return; }
    var intro = document.querySelector('.mnsh-intro');
    var side = document.querySelector('.mnsh-side');
    if (!intro || !side || !intro.parentNode) { return; }
    if (narrow.matches) {
      /* الكروت وسطر الإحصاء بينزلوا مع بعض تحت كتلة الصورة والسيرة. */
      intro.parentNode.insertBefore(el.links, intro.nextSibling);
      el.links.parentNode.insertBefore(el.stats, el.links.nextSibling);
      el.links.classList.add('mnsh-links--inflow');
      el.stats.classList.add('mnsh-stats--inflow');
    } else {
      side.appendChild(el.links);
      side.appendChild(el.stats);
      el.links.classList.remove('mnsh-links--inflow');
      el.stats.classList.remove('mnsh-stats--inflow');
    }
  }

  sidebar();
  placeLinks();
  if (narrow.addEventListener) { narrow.addEventListener('change', placeLinks); }
  else if (narrow.addListener) { narrow.addListener(placeLinks); }
  render();
  previewVerses();
})();

/* ---------- خلفية متحركة هادئة خلف لوحة الآيات وقت التشغيل ----------
   جمرات ذهبية بترتفع ببطء على أرضية كحلية. مش فيديو ولا صور: كانفس واحد،
   سبرايت واحد مرسوم مرة واحدة، والرسم على ٣٠ إطار/ثانية. بتقف خالص لما
   الصوت يقف أو التاب يختفي، وبتتحوّل لإطار ثابت لو المستخدم طالب تقليل الحركة. */
(function () {
  var panel = document.getElementById('mnsh-quran');
  var wrap = document.getElementById('mnsh-ambient');
  var canvas = document.getElementById('mnsh-ambient-c');
  var audio = document.getElementById('mnsh-audio');
  var player = document.getElementById('mnsh-player');
  if (!panel || !wrap || !canvas || !audio || !canvas.getContext) { return; }

  var ctx = canvas.getContext('2d', { alpha: true });
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var parts = [];
  var sprite = null;
  var raf = 0;
  var last = 0;
  var w = 0, h = 0, dpr = 1;
  var FRAME = 1000 / 30;

  function makeSprite() {
    var s = document.createElement('canvas');
    var size = 64;
    s.width = size; s.height = size;
    var c = s.getContext('2d');
    var g = c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, 'rgba(255, 224, 176, 1)');
    g.addColorStop(0.35, 'rgba(240, 178, 92, 0.55)');
    g.addColorStop(1, 'rgba(240, 178, 92, 0)');
    c.fillStyle = g;
    c.fillRect(0, 0, size, size);
    return s;
  }

  function seed() {
    var area = Math.max(1, w * h);
    var n = Math.max(22, Math.min(64, Math.round(area / 4200)));
    parts = [];
    for (var i = 0; i < n; i++) {
      parts.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 0.9 + Math.random() * 2.4,
        vy: 5 + Math.random() * 11,
        vx: (Math.random() - 0.5) * 5,
        a: 0.1 + Math.random() * 0.24,
        ph: Math.random() * Math.PI * 2,
        ps: 0.4 + Math.random() * 0.7
      });
    }
  }

  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    w = panel.clientWidth;
    h = panel.clientHeight;
    if (!w || !h) { return; }
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    seed();
    if (reduce.matches) { paint(0); }
  }

  function paint(dt) {
    if (!sprite) { sprite = makeSprite(); }
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      if (dt) {
        p.y -= p.vy * dt;
        p.x += p.vx * dt;
        p.ph += p.ps * dt;
        if (p.y < -12) { p.y = h + 10; p.x = Math.random() * w; }
        if (p.x < -12) { p.x = w + 10; }
        if (p.x > w + 12) { p.x = -10; }
      }
      var a = p.a * (0.72 + 0.28 * Math.sin(p.ph));
      var size = p.r * 12;
      ctx.globalAlpha = Math.max(0, Math.min(0.36, a));
      ctx.drawImage(sprite, p.x - size / 2, p.y - size / 2, size, size);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  function tick(ts) {
    raf = window.requestAnimationFrame(tick);
    if (!last) { last = ts; return; }
    if (ts - last < FRAME) { return; }
    var dt = Math.min(0.06, (ts - last) / 1000);
    last = ts;
    paint(dt);
  }

  function start() {
    panel.classList.add('is-playing');
    if (player) { player.classList.add('is-playing'); }
    if (w === 0 || h === 0) { resize(); }
    if (reduce.matches) { paint(0); return; }
    if (!raf) { last = 0; raf = window.requestAnimationFrame(tick); }
  }

  function stop() {
    panel.classList.remove('is-playing');
    if (player) { player.classList.remove('is-playing'); }
    if (raf) { window.cancelAnimationFrame(raf); raf = 0; }
  }

  audio.addEventListener('play', start);
  audio.addEventListener('playing', start);
  audio.addEventListener('pause', stop);
  audio.addEventListener('ended', stop);
  audio.addEventListener('emptied', stop);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      if (raf) { window.cancelAnimationFrame(raf); raf = 0; }
    } else if (!audio.paused) {
      start();
    }
  });

  if (window.ResizeObserver) {
    new ResizeObserver(function () { resize(); }).observe(panel);
  } else {
    window.addEventListener('resize', resize);
  }
  if (reduce.addEventListener) { reduce.addEventListener('change', function () { if (audio.paused) { paint(0); } }); }

  resize();

  /* مقبض صغير للاختبار والقياس. */
  window.__mnshAmbient = { start: start, stop: stop, paint: paint, parts: function () { return parts; }, size: function () { return { w: w, h: h, dpr: dpr }; } };
})();
