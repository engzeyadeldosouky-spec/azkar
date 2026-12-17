/* ---------- التلاوة مستمرة بين صفحات الموقع ----------
   الصفحات هنا صفحات HTML منفصلة، فالمتصفح بيوقف الصوت لما تتنقّل. السكربت ده
   بيحفظ التلاوة وموضعها لحظة بلحظة، وأول ما تفتح أي صفحة تانية بيطلّع شريط
   «التلاوة شغالة» بنفس السورة والموضع ويكمّل من المكان اللي وقف عنده.
   وكمان بيوصّل Media Session: العنوان والصورة وأزرار التشغيل من شاشة القفل. */
(function () {
  'use strict';

  var KEY = 'mnsh-now';
  var BASE = 'https://www.alminshawi.com/media/index.php?k=';
  var ART = 'mnsh-portrait.jpg';
  var ARTIST = 'الشيخ محمد صديق المنشاوي';
  var pageAudio = document.getElementById('mnsh-audio');
  var isMinshPage = !!pageAudio;

  function load() {
    try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; }
  }
  function save(st) {
    try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* تجاهل */ }
  }
  function clear() {
    try { localStorage.removeItem(KEY); } catch (e) { /* تجاهل */ }
  }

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
      if (st) { save(st); setSession(st.title, st.sub); }
    });
    pageAudio.addEventListener('pause', function () {
      var st = snapshot(false);
      if (st) { save(st); }
    });
    pageAudio.addEventListener('timeupdate', function () {
      var now = Date.now();
      if (now - lastSave < 2000) { return; }
      lastSave = now;
      var st = snapshot();
      if (st) { save(st); }
    });
    pageAudio.addEventListener('ended', function () {
      var st = snapshot(false);
      if (st) { save(st); }
    });
    var closeBtn = document.getElementById('mnsh-p-close');
    if (closeBtn) {
      closeBtn.addEventListener('click', function () { clear(); });
    }
    bindSession(pageAudio);
    var saved = load();
    if (saved && saved.k) { setSession(saved.title, saved.sub); }
    return;
  }

  /* ---------- في باقي الصفحات: شريط يكمّل التلاوة من موضعها ---------- */

  var saved = load();
  if (!saved || !saved.k) { return; }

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
    '<a class="np__title" id="mnsh-np-title" href="minshawi.html"></a>' +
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
    tagEl.textContent = saved.sub || '';
    toggle.textContent = audio.paused ? '▶' : '❚❚';
    toggle.setAttribute('aria-label', audio.paused ? 'تشغيل' : 'إيقاف مؤقت');
  }

  function persist() {
    saved.t = audio.currentTime || saved.t || 0;
    saved.playing = !audio.paused;
    save(saved);
  }

  audio.src = BASE + saved.k;
  audio.addEventListener('loadedmetadata', function () {
    if (saved.t && saved.t < audio.duration - 1) { audio.currentTime = saved.t; }
  });
  audio.addEventListener('timeupdate', function () { persist(); });
  audio.addEventListener('play', function () { persist(); paint(); setSession(saved.title, saved.sub); });
  audio.addEventListener('pause', function () { persist(); paint(); });
  audio.addEventListener('ended', function () { saved.playing = false; persist(); paint(); });
  bindSession(audio);

  toggle.addEventListener('click', function () {
    if (audio.paused) {
      var p = audio.play();
      if (p && p.catch) { p.catch(function () { paint(); }); }
    } else {
      audio.pause();
    }
  });
  closeEl.addEventListener('click', function () {
    audio.pause();
    clear();
    bar.hidden = true;
    document.body.classList.remove('has-np');
  });

  paint();
  setSession(saved.title, saved.sub);
  if (saved.playing) {
    var pr = audio.play();
    if (pr && pr.catch) { pr.catch(function () { paint(); }); }
  }
})();
