/* تلاوة القرآن للشيخ محمد صديق المنشاوي — مشغّل داخل صفحة المصحف.
   الصوت يُبثّ من mp3quran.net (لا شيء منه داخل التطبيق)، وكل سورة
   يحمّلها المستخدم تُخزَّن في المتصفح فتُشغَّل بلا إنترنت. */
(function () {
  'use strict';

  var I18N = window.I18N;
  var QURAN = window.QURAN_DATA;
  if (!I18N || !QURAN) { return; }

  var BASE = 'https://cdn.mp3quran.net/audio/muhammad-minshawi/';
  var CACHE_NAME = 'tilawa-v1';
  var S_KEY = 'quran.tilawa.v1';
  var D_KEY = 'quran.tilawa.dl.v1';

  var VERSIONS = [
    { id: 'r1', name: 'مرتّل' },
    { id: 'r2', name: 'مجوّد' },
    { id: 'r3', name: 'المصحف المعلّم' },
    { id: 'r4', name: 'تسجيل ١٣٨٧هـ' }
  ];

  function T(k, p) { return I18N.t(k, p); }
  function fmtPlain(n) { return I18N.numPlain(n); }

  function read(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      if (!raw) { return fallback; }
      var val = JSON.parse(raw);
      return val === null || typeof val === 'undefined' ? fallback : val;
    } catch (e) { return fallback; }
  }
  function write(key, value) {
    try { window.localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* التخزين غير متاح */ }
  }

  function pad3(n) { return ('00' + n).slice(-3); }
  function audioUrl(ver, n) { return BASE + ver + '/' + pad3(n) + '.mp3'; }
  function versionOf(id) {
    for (var i = 0; i < VERSIONS.length; i++) {
      if (VERSIONS[i].id === id) { return VERSIONS[i]; }
    }
    return VERSIONS[0];
  }
  function surahName(n) {
    var s = QURAN.surahs[n - 1];
    if (!s) { return ''; }
    return I18N.isAr() ? s.name : (I18N.surahLatin(n) || s.name);
  }
  function timeText(sec) {
    sec = Math.max(0, Math.floor(sec || 0));
    var m = Math.floor(sec / 60);
    var s = sec % 60;
    return fmtPlain(m) + ':' + fmtPlain(('0' + s).slice(-2));
  }
  function sizeText(bytes) {
    if (!bytes) { return '—'; }
    var mb = bytes / (1024 * 1024);
    if (mb >= 1) { return fmtPlain(mb.toFixed(1)) + ' ' + T('م.ب'); }
    return fmtPlain(Math.max(1, Math.round(bytes / 1024))) + ' ' + T('ك.ب');
  }

  /* ---------- الحالة ---------- */

  var state = read(S_KEY, null) || { ver: 'r1', surah: 0, pos: 0, playing: false };
  if (!state.ver) { state.ver = 'r1'; }
  if (typeof state.surah !== 'number' || state.surah < 0 || state.surah > 114) { state.surah = 0; }
  if (typeof state.pos !== 'number' || state.pos < 0) { state.pos = 0; }
  var downloads = read(D_KEY, null) || {};

  function saveState() {
    write(S_KEY, {
      ver: state.ver,
      surah: state.surah,
      pos: Math.round(state.pos || 0),
      playing: !!state.playing,
      at: Date.now()
    });
  }
  function saveDownloads() { write(D_KEY, downloads); }
  function dlKey(ver, n) { return ver + ':' + n; }

  /* ---------- العنصر الصوتي ---------- */

  var audio = new Audio();
  audio.preload = 'metadata';
  var blobUrl = null;
  var currentSrc = '';
  var pendingSeek = 0;
  var downloading = {};

  function releaseBlob() {
    if (blobUrl) {
      try { URL.revokeObjectURL(blobUrl); } catch (e) { /* تجاهل */ }
      blobUrl = null;
    }
  }

  function resolveSource(ver, n) {
    return new Promise(function (done) {
      var remote = audioUrl(ver, n);
      if (!window.caches || !downloads[dlKey(ver, n)]) { done(remote); return; }
      window.caches.open(CACHE_NAME).then(function (cache) {
        return cache.match(remote);
      }).then(function (hit) {
        if (!hit) { done(remote); return; }
        return hit.blob().then(function (blob) {
          releaseBlob();
          blobUrl = URL.createObjectURL(blob);
          done(blobUrl);
        });
      }).catch(function () { done(remote); });
    });
  }

  /* ---------- الواجهة ---------- */

  var bar = document.createElement('div');
  bar.className = 'tl';
  bar.id = 'tl';
  bar.hidden = true;
  bar.setAttribute('dir', 'rtl');
  bar.innerHTML = [
    '<div class="tl__sheet" id="tl-sheet" hidden>',
    '  <p class="tl__label">' + T('النسخة') + '</p>',
    '  <div class="tl__vers" id="tl-vers"></div>',
    '  <p class="tl__label">' + T('المحمّل') + ' <span class="tl__total" id="tl-total"></span></p>',
    '  <ul class="tl__dls" id="tl-dls"></ul>',
    '</div>',
    '<div class="tl__row1">',
    '  <button class="tl__icon" type="button" id="tl-opts" aria-label="' + T('النسخ والتحميل') + '">⋯</button>',
    '  <p class="tl__name"><b id="tl-name"></b><span class="tl__ver" id="tl-ver"></span></p>',
    '  <button class="tl__icon" type="button" id="tl-close" aria-label="' + T('إغلاق المشغّل') + '">✕</button>',
    '</div>',
    '<div class="tl__seek">',
    '  <span class="tl__t" id="tl-cur">٠:٠٠</span>',
    '  <input class="tl__range" id="tl-range" type="range" min="0" max="1000" value="0" step="1" aria-label="' + T('موضع التلاوة') + '">',
    '  <span class="tl__t" id="tl-dur">٠:٠٠</span>',
    '</div>',
    '<div class="tl__row3">',
    '  <button class="tl__btn" type="button" id="tl-prev">' + T('السابقة') + '</button>',
    '  <button class="tl__play" type="button" id="tl-play" aria-label="' + T('تشغيل') + '">▶</button>',
    '  <button class="tl__btn" type="button" id="tl-next">' + T('التالية') + '</button>',
    '  <button class="tl__btn" type="button" id="tl-dl">' + T('تحميل') + '</button>',
    '</div>'
  ].join('');
  document.body.appendChild(bar);

  var elSheet = document.getElementById('tl-sheet');
  var elVers = document.getElementById('tl-vers');
  var elDls = document.getElementById('tl-dls');
  var elTotal = document.getElementById('tl-total');
  var elName = document.getElementById('tl-name');
  var elVer = document.getElementById('tl-ver');
  var elCur = document.getElementById('tl-cur');
  var elDur = document.getElementById('tl-dur');
  var elRange = document.getElementById('tl-range');
  var elPlay = document.getElementById('tl-play');
  var elDl = document.getElementById('tl-dl');
  var elPrev = document.getElementById('tl-prev');
  var elNext = document.getElementById('tl-next');
  var elOpts = document.getElementById('tl-opts');
  var elClose = document.getElementById('tl-close');
  var toastEl = document.getElementById('toast');

  var toastTimer = null;
  function toast(msg) {
    if (!toastEl) { return; }
    toastEl.textContent = msg;
    toastEl.classList.add('is-shown');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-shown'); }, 2800);
  }

  function paintVersions() {
    elVers.textContent = '';
    for (var i = 0; i < VERSIONS.length; i++) {
      (function (v) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'tl__chip' + (v.id === state.ver ? ' is-on' : '');
        b.textContent = T(v.name);
        b.addEventListener('click', function () { setVersion(v.id); });
        elVers.appendChild(b);
      })(VERSIONS[i]);
    }
  }

  function paintDownloads() {
    elDls.textContent = '';
    var keys = Object.keys(downloads);
    var total = 0;
    keys.sort(function (a, b) {
      var A = downloads[a], B = downloads[b];
      if (A.surah !== B.surah) { return A.surah - B.surah; }
      return A.ver < B.ver ? -1 : 1;
    });
    for (var i = 0; i < keys.length; i++) {
      var d = downloads[keys[i]];
      if (!d) { continue; }
      total += d.size || 0;
      var li = document.createElement('li');
      li.className = 'tl__dl';

      var nm = document.createElement('span');
      nm.className = 'tl__dl-name';
      nm.textContent = surahName(d.surah) + ' · ' + T(versionOf(d.ver).name);

      var sz = document.createElement('span');
      sz.className = 'tl__dl-size';
      sz.textContent = sizeText(d.size);

      var del = document.createElement('button');
      del.type = 'button';
      del.className = 'tl__del';
      del.textContent = T('حذف');
      del.setAttribute('aria-label', T('حذف {surah}', { surah: surahName(d.surah) }));
      (function (key, ver, n) {
        del.addEventListener('click', function () { removeDownload(key, ver, n); });
      })(keys[i], d.ver, d.surah);

      li.appendChild(nm);
      li.appendChild(sz);
      li.appendChild(del);
      elDls.appendChild(li);
    }
    if (!keys.length) {
      var empty = document.createElement('li');
      empty.className = 'tl__dl tl__dl--empty';
      empty.textContent = T('لا يوجد شيء محمّل بعد.');
      elDls.appendChild(empty);
    }
    elTotal.textContent = keys.length ? '· ' + T('{size} في {n} سورة', { size: sizeText(total), n: fmtPlain(keys.length) }) : '';
    paintDownloadButton();
  }

  function paintDownloadButton() {
    if (!state.surah) { elDl.textContent = T('تحميل'); elDl.disabled = true; return; }
    var key = dlKey(state.ver, state.surah);
    var progress = downloading[key];
    if (progress != null) {
      elDl.disabled = true;
      elDl.textContent = T('{p}٪', { p: fmtPlain(Math.round(progress * 100)) });
      return;
    }
    if (downloads[key]) {
      elDl.disabled = true;
      elDl.textContent = T('محمّلة ✓');
      return;
    }
    elDl.disabled = false;
    elDl.textContent = T('تحميل');
  }

  function paintBar() {
    if (!state.surah) { return; }
    elName.textContent = surahName(state.surah);
    elVer.textContent = T(versionOf(state.ver).name);
    elPrev.disabled = state.surah <= 1;
    elNext.disabled = state.surah >= 114;
    paintDownloadButton();
  }

  function showBar() {
    if (bar.hidden) {
      bar.hidden = false;
      document.body.classList.add('has-tl');
    }
    paintBar();
  }
  function hideBar() {
    bar.hidden = true;
    elSheet.hidden = true;
    document.body.classList.remove('has-tl');
  }

  /* ---------- التشغيل ---------- */

  function updateMediaSession() {
    if (!('mediaSession' in navigator)) { return; }
    try {
      navigator.mediaSession.metadata = new window.MediaMetadata({
        title: surahName(state.surah),
        artist: T('محمد صديق المنشاوي'),
        album: T(versionOf(state.ver).name)
      });
      navigator.mediaSession.setActionHandler('play', function () { play(); });
      navigator.mediaSession.setActionHandler('pause', function () { pause(); });
      navigator.mediaSession.setActionHandler('previoustrack', function () { step(-1); });
      navigator.mediaSession.setActionHandler('nexttrack', function () { step(1); });
    } catch (e) { /* غير مدعوم */ }
  }

  function resetTimes() {
    elCur.textContent = '٠:٠٠';
    elDur.textContent = '٠:٠٠';
    elRange.value = '0';
  }

  function load(ver, n, startAt, autoplay) {
    state.ver = ver;
    state.surah = n;
    state.pos = startAt || 0;
    pendingSeek = state.pos;
    resetTimes();
    elPlay.classList.remove('is-playing');
    showBar();
    paintBar();
    resolveSource(ver, n).then(function (src) {
      if (src === currentSrc && audio.src) {
        if (autoplay) { play(); }
        return;
      }
      currentSrc = src;
      audio.src = src;
      audio.load();
      if (autoplay) { play(); }
    });
  }

  function play() {
    if (!state.surah) { return; }
    if (!currentSrc) { load(state.ver, state.surah, state.pos, true); return; }
    var p = audio.play();
    if (p && p.catch) {
      p.catch(function () {
        state.playing = false;
        saveState();
        resetTimes();
        paintPlayButton();
        toast(T('تعذّر التشغيل. تأكّد من الاتصال أو حمّل السورة.'));
      });
    }
  }
  function pause() {
    audio.pause();
  }
  function paintPlayButton() {
    var playing = !audio.paused && !audio.ended && !audio.error;
    elPlay.textContent = playing ? '❚❚' : '▶';
    elPlay.setAttribute('aria-label', playing ? T('إيقاف مؤقت') : T('تشغيل'));
    elPlay.classList.toggle('is-playing', playing);
  }
  function step(delta) {
    var n = state.surah + delta;
    if (n < 1 || n > 114) { return; }
    load(state.ver, n, 0, true);
  }
  function setVersion(ver) {
    if (ver === state.ver) { elSheet.hidden = true; return; }
    var wasPlaying = !audio.paused;
    var n = state.surah || 1;
    state.ver = ver;
    saveState();
    paintVersions();
    elSheet.hidden = true;
    if (state.surah) {
      load(ver, n, 0, wasPlaying);
    } else {
      paintBar();
    }
    toast(T('النسخة: {v}', { v: T(versionOf(ver).name) }));
  }

  /* ---------- التحميل ---------- */

  function setProgress(key, value) {
    downloading[key] = value;
    paintDownloadButton();
  }

  function store(key, ver, n, blob) {
    return window.caches.open(CACHE_NAME).then(function (cache) {
      var res = new Response(blob, {
        headers: { 'Content-Type': 'audio/mpeg', 'Content-Length': String(blob.size) }
      });
      return cache.put(audioUrl(ver, n), res);
    }).then(function () {
      downloads[key] = { ver: ver, surah: n, size: blob.size, at: Date.now() };
      saveDownloads();
      delete downloading[key];
      paintDownloads();
      if (blobUrl) { /* الملف الجديد يُقرأ من الكاش في المرة القادمة */ }
      toast(T('حُمّلت {surah}', { surah: surahName(n) }));
    });
  }

  function download() {
    if (!state.surah) { return; }
    var ver = state.ver;
    var n = state.surah;
    var key = dlKey(ver, n);
    if (downloads[key] || downloading[key] != null) { return; }
    if (!window.caches) {
      toast(T('التحميل غير مدعوم في هذا المتصفح.'));
      return;
    }
    setProgress(key, 0);
    fetch(audioUrl(ver, n)).then(function (res) {
      if (!res.ok) { throw new Error('HTTP ' + res.status); }
      var total = Number(res.headers.get('content-length')) || 0;
      if (!res.body || !res.body.getReader) {
        return res.blob().then(function (blob) { return store(key, ver, n, blob); });
      }
      var reader = res.body.getReader();
      var chunks = [];
      var got = 0;
      var pump = function () {
        return reader.read().then(function (r) {
          if (r.done) {
            var blob = new Blob(chunks, { type: 'audio/mpeg' });
            return store(key, ver, n, blob);
          }
          chunks.push(r.value);
          got += r.value.length;
          if (total) { setProgress(key, Math.min(0.99, got / total)); }
          return pump();
        });
      };
      return pump();
    }).catch(function () {
      delete downloading[key];
      paintDownloadButton();
      toast(T('تعذّر التحميل. تحقّق من الاتصال.'));
    });
  }

  function removeDownload(key, ver, n) {
    var remote = audioUrl(ver, n);
    var done = function () {
      delete downloads[key];
      saveDownloads();
      paintDownloads();
      if (currentSrc === remote || (blobUrl && audio.src === blobUrl && state.surah === n && state.ver === ver)) {
        /* المشغّل يعمل الآن من هذا الملف: نُبقيه حتى ينتهي */
      }
      toast(T('حُذفت {surah}', { surah: surahName(n) }));
    };
    if (!window.caches) { done(); return; }
    window.caches.open(CACHE_NAME).then(function (cache) {
      return cache.delete(remote);
    }).then(done).catch(done);
  }

  /* ---------- الأحداث ---------- */

  elPlay.addEventListener('click', function () {
    if (audio.paused) { play(); } else { pause(); }
  });
  elPrev.addEventListener('click', function () { step(-1); });
  elNext.addEventListener('click', function () { step(1); });
  elDl.addEventListener('click', download);
  elOpts.addEventListener('click', function () {
    elSheet.hidden = !elSheet.hidden;
    if (!elSheet.hidden) { paintVersions(); paintDownloads(); }
  });
  elClose.addEventListener('click', function () {
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    currentSrc = '';
    releaseBlob();
    state.surah = 0;
    state.pos = 0;
    state.playing = false;
    saveState();
    hideBar();
    paintPlayButton();
  });

  audio.addEventListener('play', function () {
    state.playing = true;
    saveState();
    paintPlayButton();
    updateMediaSession();
  });
  audio.addEventListener('pause', function () {
    state.playing = false;
    saveState();
    paintPlayButton();
  });
  audio.addEventListener('loadedmetadata', function () {
    if (pendingSeek && isFinite(audio.duration)) {
      audio.currentTime = Math.min(pendingSeek, Math.max(0, audio.duration - 1));
      pendingSeek = 0;
    }
    elDur.textContent = timeText(audio.duration);
  });
  audio.addEventListener('playing', paintPlayButton);
  audio.addEventListener('canplay', paintPlayButton);
  audio.addEventListener('timeupdate', function () {
    var nowPlaying = !audio.paused && !audio.ended && !audio.error;
    if (elPlay.classList.contains('is-playing') !== nowPlaying) { paintPlayButton(); }
    if (!isFinite(audio.duration) || !audio.duration) { return; }
    var ratio = audio.currentTime / audio.duration;
    if (document.activeElement !== elRange) {
      elRange.value = String(Math.round(ratio * 1000));
    }
    elCur.textContent = timeText(audio.currentTime);
    state.pos = audio.currentTime;
    if (!audio.paused) { saveState(); }
  });
  audio.addEventListener('ended', function () {
    if (state.surah < 114) { step(1); } else { paintPlayButton(); }
  });
  audio.addEventListener('error', function () {
    if (!state.surah) { return; }
    state.playing = false;
    saveState();
    resetTimes();
    elPlay.classList.remove('is-playing');
    elPlay.textContent = '▶';
    elPlay.setAttribute('aria-label', T('تشغيل'));
    toast(T('تعذّر تشغيل التلاوة. تحقّق من الاتصال أو حمّل السورة.'));
  });
  elRange.addEventListener('input', function () {
    if (!isFinite(audio.duration) || !audio.duration) { return; }
    elCur.textContent = timeText((Number(elRange.value) / 1000) * audio.duration);
  });
  elRange.addEventListener('change', function () {
    if (!isFinite(audio.duration) || !audio.duration) { return; }
    audio.currentTime = (Number(elRange.value) / 1000) * audio.duration;
    state.pos = audio.currentTime;
    saveState();
  });

  /* زرّ «تلاوة السورة» في رأس القارئ */
  var startBtn = document.getElementById('tilawa-start');
  function openSurahNumber() {
    var m = (location.hash || '').match(/^#s(\d{1,3})/);
    return m ? Number(m[1]) : 0;
  }
  if (startBtn) {
    startBtn.addEventListener('click', function () {
      var n = openSurahNumber() || state.surah || 1;
      if (state.surah === n && !audio.paused) { pause(); return; }
      if (state.surah === n && audio.paused && currentSrc) { play(); return; }
      load(state.ver, n, 0, true);
    });
  }

  window.addEventListener('pagehide', function () {
    state.pos = audio.currentTime || state.pos;
    state.playing = !audio.paused;
    saveState();
  });
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') {
      state.pos = audio.currentTime || state.pos;
      state.playing = !audio.paused;
      saveState();
    }
  });

  /* تبديل اللغة: نعيد نصوص المشغّل */
  var langBtns = document.querySelectorAll('.lang__btn');
  for (var i = 0; i < langBtns.length; i++) {
    langBtns[i].addEventListener('click', function () {
      setTimeout(function () {
        if (state.surah) { paintBar(); }
        paintPlayButton();
        paintVersions();
        paintDownloads();
      }, 60);
    });
  }

  /* ---------- البداية ---------- */

  paintPlayButton();
  if (state.surah >= 1 && state.surah <= 114) {
    var recent = state.at && (Date.now() - state.at) < 5 * 60 * 1000;
    var resume = !!state.playing && !!recent;
    showBar();
    paintBar();
    resolveSource(state.ver, state.surah).then(function (src) {
      currentSrc = src;
      audio.src = src;
      pendingSeek = state.pos || 0;
      if (resume) { play(); }
    });
  }
})();
