/* شريط الإذاعة أسفل الموقع — مطابق لشريط موقع مؤسسة الشيخ الحويني.
   البث من خوادم المؤسسة نفسها:
   - https://radio.alhuwayni.com/listen/<station>/radio.mp3
   - https://radio.alhuwayni.com/listen/<station>/status-json.xsl  (عنوان اللي يُبثّ الآن)
   المشغّل واحد مشترك، والشريط واحد في كل الصفحات. */
(function () {
  'use strict';

  var STATIONS = [
    { id: 'alhuwayni', name: 'إذاعة الشيخ الحويني', short: 'الحويني', reader: 'الشيخ أبو إسحاق الحويني' },
    { id: 'alminshawi', name: 'إذاعة الشيخ المنشاوي', short: 'المنشاوي', reader: 'الشيخ محمد صديق المنشاوي' }
  ];
  var BASE = 'https://radio.alhuwayni.com/listen/';
  var VOL_KEY = 'bunyan.radio.volume';
  var ST_KEY = 'bunyan.radio.station';

  var audio = null;
  var root = null;
  var state = { station: 'alhuwayni', playing: false, muted: false, volume: 0.8, meta: {}, error: null };

  function store(k, v) { try { window.localStorage.setItem(k, v); } catch (e) { } }
  function read(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }

  function byId(id) {
    for (var i = 0; i < STATIONS.length; i++) { if (STATIONS[i].id === id) { return STATIONS[i]; } }
    return STATIONS[0];
  }
  function streamUrl(st) { return BASE + st.id + '/radio.mp3'; }
  function metaUrl(st) { return BASE + st.id + '/status-json.xsl'; }

  var ICON_PLAY = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M9 6.4l9 5.6-9 5.6Z"/></svg>';
  var ICON_PAUSE = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="7.4" y="6" width="3.2" height="12" rx="1"/><rect x="13.4" y="6" width="3.2" height="12" rx="1"/></svg>';
  var ICON_VOL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.6 9.6h3.2L12 5.8v12.4l-4.2-3.8H4.6Z"/><path d="M15.4 9.4a3.8 3.8 0 0 1 0 5.2"/><path d="M17.8 7a7 7 0 0 1 0 10"/></svg>';
  var ICON_MUTE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.6 9.6h3.2L12 5.8v12.4l-4.2-3.8H4.6Z"/><path d="M16 9.6l4.4 4.4"/><path d="M20.4 9.6L16 14"/></svg>';

  /* حلقة الشرطات الذهبية حول زر التشغيل — نفس شكل rb-ring عندهم */
  function ringSvg() {
    var ticks = '';
    var n = 40;
    for (var i = 0; i < n; i++) {
      var a = (i / n) * Math.PI * 2;
      var r1 = 29.2, r2 = 26.4;
      var x1 = 32 + Math.cos(a) * r1, y1 = 32 + Math.sin(a) * r1;
      var x2 = 32 + Math.cos(a) * r2, y2 = 32 + Math.sin(a) * r2;
      ticks += '<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '"/>';
    }
    return '<svg class="radio-strip__ring" viewBox="0 0 64 64" aria-hidden="true"><g stroke="#D0AA4C" stroke-width="1.5" stroke-linecap="round">' + ticks + '</g></svg>';
  }

  function ensureAudio() {
    if (audio) { return audio; }
    audio = new Audio();
    audio.id = 'bunyan-radio-audio';
    audio.className = 'radio-sr';
    audio.preload = 'none';
    audio.crossOrigin = 'anonymous';
    audio.setAttribute('playsinline', '');
    audio.volume = state.muted ? 0 : state.volume;
    document.body.appendChild(audio);
    audio.addEventListener('playing', function () { state.playing = true; state.error = null; paint(); });
    audio.addEventListener('pause', function () { state.playing = false; paint(); });
    audio.addEventListener('error', function () { state.playing = false; state.error = 'تعذّر تشغيل البث'; paint(); });
    return audio;
  }

  function fetchMeta(st) {
    return fetch(metaUrl(st) + '?cb=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        var src = j && j.icestats && j.icestats.source;
        if (Array.isArray(src)) { src = src[0]; }
        state.meta[st.id] = src
          ? { title: src.title || '', online: (src.listeners || 0) > 0 || !!src.stream_start }
          : { title: '', online: false };
      })
      .catch(function () { if (!state.meta[st.id]) { state.meta[st.id] = { title: '', online: false }; } });
  }

  function refresh() {
    var jobs = [];
    for (var i = 0; i < STATIONS.length; i++) { jobs.push(fetchMeta(STATIONS[i])); }
    return Promise.all(jobs).then(paint);
  }

  function play(id) {
    var st = byId(id || state.station);
    state.station = st.id;
    store(ST_KEY, st.id);
    var a = ensureAudio();
    if (a.src !== streamUrl(st)) { a.src = streamUrl(st); a.load(); }
    var p = a.play();
    if (p && p.catch) {
      p.catch(function () { state.playing = false; state.error = 'اضغط التشغيل مرة أخرى'; paint(); });
    }
  }

  function pause() { if (audio) { audio.pause(); } state.playing = false; paint(); }
  function toggle() { if (state.playing) { pause(); } else { play(); } }

  function selectStation(id) {
    if (state.playing) { play(id); return; }
    state.station = id;
    store(ST_KEY, id);
    paint();
  }

  function setMuted(m) {
    state.muted = m;
    if (audio) { audio.volume = m ? 0 : state.volume; }
    store('bunyan.radio.muted', m ? '1' : '0');
  }

  /* شاشة القفل: اسم الإذاعة واسم اللي بيُبثّ */
  function syncMediaSession() {
    if (!('mediaSession' in navigator)) { return; }
    try {
      var st = byId(state.station);
      var m = state.meta[st.id] || {};
      if (window.MediaMetadata) {
        navigator.mediaSession.metadata = new window.MediaMetadata({
          title: m.title || st.name,
          artist: st.reader,
          album: 'بنيان — الإذاعة'
        });
      }
      navigator.mediaSession.playbackState = state.playing ? 'playing' : 'paused';
    } catch (e) { }
  }

  var SHARE_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5.6" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="18.4" r="2.6"/><path d="M8.4 10.8 15.6 7"/><path d="M8.4 13.2 15.6 17"/></svg>';

  function toast(msg) {
    if (!root) { return; }
    var t = root.querySelector('.radio-toast');
    if (!t) {
      t = document.createElement('div');
      t.className = 'radio-toast';
      t.setAttribute('role', 'status');
      t.setAttribute('aria-live', 'polite');
      root.appendChild(t);
    }
    t.textContent = msg;
    t.classList.add('is-shown');
    window.clearTimeout(toast._t);
    toast._t = window.setTimeout(function () { t.classList.remove('is-shown'); }, 2200);
  }

  function share() {
    var st = byId(state.station);
    var m = state.meta[st.id] || {};
    var data = {
      title: st.name + ' — بنيان',
      text: (m.title ? m.title + ' — ' : '') + st.name,
      url: window.location.origin + '/'
    };
    if (navigator.share) {
      navigator.share(data).catch(function () { });
      return;
    }
    var link = data.url;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(link).then(function () { toast('تم نسخ الرابط'); })
        .catch(function () { toast(link); });
      return;
    }
    toast(link);
  }

  function paint() {
    syncMediaSession();
    if (!root) { return; }
    var st = byId(state.station);
    var m = state.meta[st.id] || {};
    root.classList.toggle('is-off', m.online === false);

    var pills = root.querySelectorAll('.radio-station-btn');
    for (var i = 0; i < pills.length; i++) {
      var on = pills[i].getAttribute('data-station') === st.id;
      pills[i].classList.toggle('is-active', on);
      pills[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }

    var title = root.querySelector('.radio-strip__title');
    if (title) { title.textContent = (state.error && !state.playing) ? state.error : (m.title || st.name); }

    var badge = root.querySelector('.radio-badge');
    if (badge) {
      var label = m.online === false ? 'غير متاح' : 'بث مباشر';
      var txt = badge.querySelector('.radio-badge__text');
      if (txt) { txt.textContent = label; } else { badge.textContent = label; }
    }

    var btn = root.querySelector('.radio-strip__play');
    if (btn) {
      btn.innerHTML = state.playing ? ICON_PAUSE : ICON_PLAY;
      btn.setAttribute('aria-pressed', state.playing ? 'true' : 'false');
      btn.setAttribute('aria-label', (state.playing ? 'إيقاف مؤقت — ' : 'تشغيل — ') + st.name);
    }

    var vol = root.querySelector('.radio-strip__vol');
    if (vol) {
      vol.innerHTML = state.muted ? ICON_MUTE : ICON_VOL;
      vol.classList.toggle('is-muted', state.muted);
      vol.setAttribute('aria-label', state.muted ? 'إلغاء كتم الصوت' : 'كتم الصوت');
      vol.setAttribute('aria-pressed', state.muted ? 'true' : 'false');
    }
  }

  function mount() {
    root = document.querySelector('[data-radio="strip"]');
    if (!root) { return; }
    document.body.classList.add('has-radio');

    var wrap = root.querySelector('.radio-strip__play-wrap');
    if (wrap && !wrap.querySelector('.radio-strip__ring')) {
      wrap.insertAdjacentHTML('afterbegin', ringSvg());
    }

    var btn = root.querySelector('.radio-strip__play');
    if (btn) { btn.addEventListener('click', toggle); }

    var vol = root.querySelector('.radio-strip__vol');
    if (vol) { vol.addEventListener('click', function () { setMuted(!state.muted); }); }

    var sh = root.querySelector('.radio-strip__share');
    if (sh) { sh.innerHTML = SHARE_ICON; sh.addEventListener('click', share); }

    var pills = root.querySelectorAll('.radio-station-btn');
    for (var i = 0; i < pills.length; i++) {
      (function (el) {
        el.addEventListener('click', function () { selectStation(el.getAttribute('data-station')); });
      })(pills[i]);
    }

    paint();
    refresh();
    window.setInterval(refresh, 25000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) { refresh(); } });
  }

  function init() {
    var savedStation = read(ST_KEY);
    if (savedStation === 'alhuwayni' || savedStation === 'alminshawi') { state.station = savedStation; }
    if (read('bunyan.radio.muted') === '1') { state.muted = true; }
    var v = parseFloat(read(VOL_KEY));
    if (!isNaN(v)) { state.volume = Math.max(0, Math.min(1, v)); }
    mount();
  }

  if ('mediaSession' in navigator) {
    try {
      navigator.mediaSession.setActionHandler('play', function () { play(); });
      navigator.mediaSession.setActionHandler('pause', function () { pause(); });
    } catch (e) { }
  }

  window.BunyanRadio = { state: state, play: play, pause: pause, toggle: toggle, selectStation: selectStation };

  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', init); }
  else { init(); }
})();
