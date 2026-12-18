/* ---------- التلاوة مستمرة بين صفحات الموقع ----------
   الصفحات هنا صفحات HTML منفصلة، فالمتصفح بيوقف الصوت لما تتنقّل. السكربت ده
   بيحفظ التلاوة وموضعها لحظة بلحظة، وأول ما تفتح أي صفحة تانية بيطلّع شريط
   «التلاوة شغالة» بنفس السورة والموضع ويكمّل من المكان اللي وقف عنده.
   وكمان بيوصّل Media Session: العنوان والصورة وأزرار التشغيل من شاشة القفل. */
(function () {
  'use strict';

  var KEY = 'mnsh-now';
  var TKEY = 'quran.tilawa.v1';
  var CACHE_NAME = 'tilawa-v1';
  var LIVE_MS = 60 * 60 * 1000;
  var BASE = 'https://www.alminshawi.com/media/index.php?k=';
  var ART = 'mnsh-portrait.jpg';
  var ARTIST = 'الشيخ محمد صديق المنشاوي';
  var pageAudio = document.getElementById('mnsh-audio');
  var isMinshPage = !!pageAudio;

  function load(k) {
    try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; }
  }
  function save(k, st) {
    try { localStorage.setItem(k, JSON.stringify(st)); } catch (e) { /* تجاهل */ }
  }
  function clear(k) {
    try { localStorage.removeItem(k); } catch (e) { /* تجاهل */ }
  }
  function clock(sec) {
    sec = Math.max(0, Math.floor(sec || 0));
    var m = Math.floor(sec / 60);
    var s = sec % 60;
    var ar = '٠١٢٣٤٥٦٧٨٩';
    return String(m).replace(/[0-9]/g, function (c) { return ar[+c]; }) + ':' +
      ('0' + s).slice(-2).replace(/[0-9]/g, function (c) { return ar[+c]; });
  }
  function resumeText(sec) { return 'استكمل من ' + clock(sec); }

  function setSession(title, sub) {
    if (!('mediaSession' in navigator) || !window.MediaMetadata) { return; }
    try {
      navigator.mediaSession.metadata = new window.MediaMetadata({
        title: title || 'تلاوة',
        artist: ARTIST,
        album: sub || '',
        artwork: [{ src: ART, sizes: '541x567', type: 'image/jpeg' }]
      });
    } catch (e) { /* تجاهل */ }
  }

  function bindSession(audio) {
    if (!('mediaSession' in navigator)) { return; }
    try {
      navigator.mediaSession.setActionHandler('play', function () { audio.play(); });
      navigator.mediaSession.setActionHandler('pause', function () { audio.pause(); });
      navigator.mediaSession.setActionHandler('stop', function () { audio.pause(); audio.currentTime = 0; });
      navigator.mediaSession.setActionHandler('seekbackward', function () { audio.currentTime = Math.max(0, audio.currentTime - 10); });
      navigator.mediaSession.setActionHandler('seekforward', function () { audio.currentTime = audio.currentTime + 10; });
    } catch (e) { /* تجاهل */ }
  }

  function freshest() {
    var m = load(KEY);
    var t = load(TKEY);
    var now = Date.now();
    var live = function (st) { return st && st.at && (now - st.at) < LIVE_MS; };
    var minsh = (m && m.k && live(m)) ? m : null;
    var tilawa = (t && t.surah && t.url && live(t)) ? t : null;
    if (minsh && tilawa) {
      return (minsh.at || 0) >= (tilawa.at || 0) ?
        { kind: 'mnsh', st: minsh } : { kind: 'tilawa', st: tilawa };
    }
    if (minsh) { return { kind: 'mnsh', st: minsh }; }
    if (tilawa) { return { kind: 'tilawa', st: tilawa }; }
    return null;
  }

  /* ---------- على صفحة المنشاوي: نحفظ حالتها ونوصّل شاشة القفل ---------- */

  if (isMinshPage) {
    var titleEl = document.getElementById('mnsh-p-title');
    var subEl = document.getElementById('mnsh-p-sub');
    var lastSave = 0;

    function snapshot(playing) {
      var key = pageAudio.getAttribute('data-key');
      if (!key) { return null; }
      return {
        k: key,
        title: titleEl ? titleEl.textContent : '',
        sub: subEl ? subEl.textContent : '',
        t: pageAudio.currentTime || 0,
        playing: playing === undefined ? !pageAudio.paused : playing,
        at: Date.now()
      };
    }

    pageAudio.addEventListener('play', function () {
      var st = snapshot(true);
      if (st) { save(KEY, st); setSession(st.title, st.sub); }
    });
    pageAudio.addEventListener('pause', function () {
      var st = snapshot(false);
      if (st) { save(KEY, st); }
    });
    pageAudio.addEventListener('timeupdate', function () {
      var now = Date.now();
      if (now - lastSave < 2000) { return; }
      lastSave = now;
      var st = snapshot();
      if (st) { save(KEY, st); }
    });
    pageAudio.addEventListener('ended', function () {
      var st = snapshot(false);
      if (st) { save(KEY, st); }
    });
    var closeBtn = document.getElementById('mnsh-p-close');
    if (closeBtn) {
      closeBtn.addEventListener('click', function () { clear(KEY); });
    }
    bindSession(pageAudio);

    var picked = freshest();
    if (picked && picked.kind === 'mnsh') {
      var restored = restorePage(picked.st);
      if (restored) { return; }
      startBar(picked.kind, picked.st, pageAudio);
      return;
    }
    if (picked) { startBar(picked.kind, picked.st, pageAudio); }
    return;
  }

  function restorePage(saved) {
    var row = document.querySelector('.mnsh-row[data-key="' + saved.k + '"]');
    if (!row) { return false; }
    var subEl = document.getElementById('mnsh-p-sub');
    row.click();
    var audio = document.getElementById('mnsh-audio');
    if (!audio) { return true; }
    audio.preload = 'metadata';
    try { audio.load(); } catch (e) {}
    var done = false;
    var seek = function () {
      if (done) { return; }
      var d = audio.duration;
      if (!d || !isFinite(d) || d <= 0) { return; }
      done = true;
      var secTitle = subEl ? subEl.textContent : '';
      var t = Math.max(0, Math.min(saved.t || 0, d - 1));
      if (t > 0) {
        try { audio.currentTime = t; } catch (e) {}
      }
      if (!saved.playing) { audio.pause(); }
      else { resumeHint(audio, subEl, secTitle, t); }
    };
    audio.addEventListener('loadedmetadata', seek);
    audio.addEventListener('durationchange', seek);
    seek();
    return true;
  }

  function resumeHint(audio, subEl, secTitle, t) {
    if (!subEl) { return; }
    var p = audio.play();
    if (!p || !p.catch) { return; }
    p.catch(function (err) {
      if (err && err.name === 'AbortError') { return; }
      subEl.textContent = resumeText(t);
      var back = function () {
        subEl.textContent = secTitle;
        audio.removeEventListener('play', back);
      };
      audio.addEventListener('play', back);
    });
  }

  /* ---------- في باقي الصفحات: شريط يكمّل التلاوة من موضعها ---------- */

  function startBar(kind, saved, pageAudioEl) {
    if (!saved.t && saved.pos) { saved.t = saved.pos; }
    var audio = document.createElement('audio');
    audio.preload = 'metadata';
    audio.id = 'mnsh-keep-audio';
    audio.hidden = true;
    document.body.appendChild(audio);

    var bar = document.createElement('div');
    bar.className = 'np mnsh-np';
    bar.hidden = true;
    bar.setAttribute('dir', 'rtl');
    bar.innerHTML =
      '<button class="np__btn" type="button" id="mnsh-np-toggle" aria-label="تشغيل">▶</button>' +
      '<a class="np__title" id="mnsh-np-title" href="' + (kind === 'mnsh' ? 'minshawi.html' : 'quran.html') + '"></a>' +
      '<span class="np__tag" id="mnsh-np-tag"></span>' +
      '<button class="np__btn" type="button" id="mnsh-np-close" aria-label="إغلاق">✕</button>';
    document.body.appendChild(bar);

    var toggle = bar.querySelector('#mnsh-np-toggle');
    var titleA = bar.querySelector('#mnsh-np-title');
    var tagEl = bar.querySelector('#mnsh-np-tag');
    var closeEl = bar.querySelector('#mnsh-np-close');

    function paint() {
      bar.hidden = false;
      document.body.classList.add('has-np');
      titleA.textContent = saved.title || 'تلاوة';
      if (audio.paused && saved.t > 1) {
        tagEl.textContent = resumeText(saved.t);
        toggle.setAttribute('aria-label', resumeText(saved.t));
      } else {
        tagEl.textContent = saved.sub || '';
        toggle.setAttribute('aria-label', audio.paused ? 'تشغيل' : 'إيقاف مؤقت');
      }
      toggle.textContent = audio.paused ? '▶' : '❚❚';
    }

    function persist() {
      saved.t = audio.currentTime || saved.t || 0;
      saved.playing = !audio.paused;
      saved.at = Date.now();
      if (kind === 'tilawa') { saved.pos = Math.round(saved.t); }
      save(kind === 'mnsh' ? KEY : TKEY, saved);
    }

    function source(done) {
      if (kind === 'mnsh') { done(BASE + saved.k); return; }
      if (!window.caches || !saved.url) { done(saved.url); return; }
      window.caches.open(CACHE_NAME).then(function (cache) {
        return cache.match(saved.url);
      }).then(function (hit) {
        if (!hit) { done(saved.url); return; }
        hit.blob().then(function (blob) {
          done(URL.createObjectURL(blob));
        }).catch(function () { done(saved.url); });
      }).catch(function () { done(saved.url); });
    }

    function playIt() {
      if (pageAudioEl && !pageAudioEl.paused) { pageAudioEl.pause(); }
      try { document.dispatchEvent(new Event('binyan-pause-audio')); } catch (e) {}
      var p = audio.play();
      if (p && p.catch) {
        p.catch(function (err) {
          if (err && err.name === 'AbortError') { return; }
          paint();
        });
      }
    }

    audio.addEventListener('loadedmetadata', function () {
      if (saved.t && saved.t < (audio.duration || 0) - 1) {
        try { audio.currentTime = saved.t; } catch (e) {}
      }
    });
    audio.addEventListener('timeupdate', function () { persist(); });
    audio.addEventListener('play', function () { persist(); paint(); setSession(saved.title, saved.sub); });
    audio.addEventListener('pause', function () { persist(); paint(); });
    audio.addEventListener('ended', function () { saved.playing = false; persist(); paint(); });
    bindSession(audio);

    toggle.addEventListener('click', function () {
      if (audio.paused) { playIt(); } else { audio.pause(); }
    });
    closeEl.addEventListener('click', function () {
      audio.pause();
      clear(kind === 'mnsh' ? KEY : TKEY);
      bar.hidden = true;
      document.body.classList.remove('has-np');
      audio.remove();
    });
    if (pageAudioEl) {
      pageAudioEl.addEventListener('play', function () {
        if (!audio.paused) { audio.pause(); }
        bar.hidden = true;
        document.body.classList.remove('has-np');
      });
    }

    paint();
    setSession(saved.title, saved.sub);
    source(function (src) {
      audio.src = src;
      try { audio.load(); } catch (e) {}
      if (saved.playing) { playIt(); } else { paint(); }
    });
  }

  document.addEventListener('binyan-audio-playing', function () {
    var mine = document.getElementById('mnsh-keep-audio');
    var el = document.querySelector('.mnsh-np');
    if (!mine || mine.paused) { return; }
    mine.pause();
    if (el) { el.hidden = true; }
    document.body.classList.remove('has-np');
  });

  var pick = freshest();
  if (!pick) { return; }
  if (pick.kind === 'tilawa' && document.getElementById('tilawa-start')) { return; }
  startBar(pick.kind, pick.st, null);
})();
