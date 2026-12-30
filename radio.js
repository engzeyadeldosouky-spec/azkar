/* شريط الإذاعة أسفل الموقع.
   البث من خوادم مؤسسة الشيخ الحويني:
   - https://radio.alhuwayni.com/listen/<station>/radio.mp3
   - https://radio.alhuwayni.com/listen/<station>/status-json.xsl  (عنوان اللي بيُبث الآن)
   المشغّل واحد مشترك، والشريط واحد في كل الصفحات. */
(function () {
  'use strict';

  var STATIONS = [
    { id: 'alhuwayni', name: 'إذاعة الشيخ الحويني', short: 'الحويني' },
    { id: 'alminshawi', name: 'إذاعة الشيخ المنشاوي', short: 'المنشاوي' }
  ];
  var BASE = 'https://radio.alhuwayni.com/listen/';
  var VOL_KEY = 'bunyan.radio.volume';
  var ST_KEY = 'bunyan.radio.station';

  var audio = null;
  var root = null;
  var state = { station: 'alhuwayni', playing: false, volume: 0.8, meta: {}, error: null };

  function store(k, v) { try { window.localStorage.setItem(k, v); } catch (e) { } }
  function read(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }

  function byId(id) {
    for (var i = 0; i < STATIONS.length; i++) { if (STATIONS[i].id === id) { return STATIONS[i]; } }
    return STATIONS[0];
  }
  function streamUrl(st) { return BASE + st.id + '/radio.mp3'; }
  function metaUrl(st) { return BASE + st.id + '/status-json.xsl'; }

  var ICON_PLAY = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8.6 5.6l9.8 6.4-9.8 6.4Z"/></svg>';
  var ICON_PAUSE = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="7" y="5.6" width="3.4" height="12.8" rx="1"/><rect x="13.6" y="5.6" width="3.4" height="12.8" rx="1"/></svg>';

  function ensureAudio() {
    if (audio) { return audio; }
    audio = new Audio();
    audio.id = 'bunyan-radio-audio';
    audio.className = 'radio-sr';
    audio.preload = 'none';
    audio.crossOrigin = 'anonymous';
    audio.setAttribute('playsinline', '');
    audio.volume = state.volume;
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
          ? { title: src.title || src.server_description || '', online: (src.listeners || 0) > 0 || !!src.stream_start }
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

  function switchStation() {
    var next = state.station === 'alhuwayni' ? 'alminshawi' : 'alhuwayni';
    if (state.playing) { play(next); } else { state.station = next; store(ST_KEY, next); paint(); }
  }

  function setVolume(v) {
    state.volume = Math.max(0, Math.min(1, v));
    if (audio) { audio.volume = state.volume; }
    store(VOL_KEY, String(state.volume));
  }

  /* شاشة القفل: اسم الإذاعة واسم اللي بيُبثّ، وأزرار التشغيل/الإيقاف.
     من غيرها iOS بيعرض أزرار عامة من غير اسم. */
  function syncMediaSession() {
    if (!('mediaSession' in navigator)) { return; }
    try {
      var st = byId(state.station);
      var m = state.meta[st.id] || {};
      if (window.MediaMetadata) {
        navigator.mediaSession.metadata = new window.MediaMetadata({
          title: m.title || st.name,
          artist: st.name,
          album: 'بنيان — الإذاعة'
        });
      }
      navigator.mediaSession.playbackState = state.playing ? 'playing' : 'paused';
    } catch (e) { }
  }

  function paint() {
    syncMediaSession();
    if (!root) { return; }
    var st = byId(state.station);
    var m = state.meta[st.id] || {};
    root.classList.toggle('is-off', m.online === false);
    var name = root.querySelector('.radio-strip__name');
    if (name) { name.textContent = st.name; }
    var now = root.querySelector('.radio-strip__now');
    if (now) { now.textContent = (state.error && !state.playing) ? state.error : (m.title || 'بث مباشر'); }
    var btn = root.querySelector('.radio-strip__play');
    if (btn) {
      btn.innerHTML = state.playing ? ICON_PAUSE : ICON_PLAY;
      btn.setAttribute('aria-pressed', state.playing ? 'true' : 'false');
      btn.setAttribute('aria-label', (state.playing ? 'إيقاف مؤقت — ' : 'تشغيل — ') + st.name);
    }
    var sw = root.querySelector('.radio-strip__switch');
    if (sw) {
      sw.textContent = 'إلى ' + byId(state.station === 'alhuwayni' ? 'alminshawi' : 'alhuwayni').short;
      sw.setAttribute('aria-label', 'تبديل الإذاعة إلى ' + byId(state.station === 'alhuwayni' ? 'alminshawi' : 'alhuwayni').name);
    }
    var vol = root.querySelector('.radio-strip__vol input');
    if (vol && Math.abs(parseFloat(vol.value) / 100 - state.volume) > 0.02) { vol.value = String(Math.round(state.volume * 100)); }
  }

  function mount() {
    root = document.querySelector('[data-radio="strip"]');
    if (!root) { return; }
    document.body.classList.add('has-radio');

    var btn = root.querySelector('.radio-strip__play');
    if (btn) { btn.addEventListener('click', toggle); }
    var sw = root.querySelector('.radio-strip__switch');
    if (sw) { sw.addEventListener('click', switchStation); }
    var vol = root.querySelector('.radio-strip__vol input');
    if (vol) {
      vol.value = String(Math.round(state.volume * 100));
      vol.addEventListener('input', function () { setVolume(parseFloat(vol.value) / 100); });
    }

    paint();
    refresh();
    window.setInterval(refresh, 25000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) { refresh(); } });
  }

  function init() {
    var savedStation = read(ST_KEY);
    if (savedStation === 'alhuwayni' || savedStation === 'alminshawi') { state.station = savedStation; }
    var v = parseFloat(read(VOL_KEY));
    if (!isNaN(v)) { state.volume = Math.max(0, Math.min(1, v)); }
    mount();
  }

  if ('mediaSession' in navigator) {
    try {
      navigator.mediaSession.setActionHandler('play', function () { play(); });
      navigator.mediaSession.setActionHandler('pause', function () { pause(); });
      navigator.mediaSession.setActionHandler('stop', function () { pause(); });
    } catch (e) { }
  }

  window.BunyanRadio = { state: state, play: play, pause: pause, toggle: toggle, switchStation: switchStation };

  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', init); }
  else { init(); }
})();
