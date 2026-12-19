/* تلاوة القرآن — ثلاثة قرّاء: محمد صديق المنشاوي، مصطفى إسماعيل (مجوّد)،
   عبد الباسط عبد الصمد. الصوت يُبثّ من mp3quran.net (لا شيء منه داخل التطبيق)،
   وكل سورة يحمّلها المستخدم تُخزَّن في المتصفح فتُشغَّل بلا إنترنت. */
(function () {
  'use strict';

  var I18N = window.I18N;
  var QURAN = window.QURAN_DATA;
  if (!I18N || !QURAN) { return; }

  var CACHE_NAME = 'tilawa-v1';
  var S_KEY = 'quran.tilawa.v1';
  var D_KEY = 'quran.tilawa.dl.v1';

  /* المصادر من واجهة mp3quran.net/api/v3/reciters: لكل قارئ مجلد، ولكل نسخة مجلد فرعي،
     والملف اسمه رقم السورة بثلاث خانات. النسخ تختلف من قارئ لآخر، فلا تُفترض مشتركة. */
  var RECITERS = [
    {
      id: 'minshawi',
      name: 'المنشاوي',
      full: 'محمد صديق المنشاوي',
      base: 'https://cdn.mp3quran.net/audio/muhammad-minshawi/',
      versions: [
        { id: 'r1', name: 'مرتّل' },
        { id: 'r2', name: 'مجوّد' },
        { id: 'r3', name: 'المصحف المعلّم' },
        { id: 'r4', name: 'تسجيل ١٣٨٧هـ' }
      ]
    },
    {
      id: 'mustafa-ismail',
      name: 'مصطفى إسماعيل',
      full: 'مصطفى إسماعيل',
      base: 'https://cdn.mp3quran.net/audio/mustafa-ismail/',
      versions: [
        { id: 'r2', name: 'مجوّد' },
        { id: 'r1', name: 'مرتّل' }
      ]
    },
    {
      id: 'abdulbasit',
      name: 'عبد الباسط',
      full: 'عبد الباسط عبد الصمد',
      base: 'https://cdn.mp3quran.net/audio/abdulbasit-abdulsamad/',
      versions: [
        { id: 'r1', name: 'مجوّد' },
        { id: 'r3', name: 'مرتّل' }
      ]
    }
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

  function reciterOf(id) {
    for (var i = 0; i < RECITERS.length; i++) {
      if (RECITERS[i].id === id) { return RECITERS[i]; }
    }
    return RECITERS[0];
  }
  function versionOf(rec, id) {
    for (var i = 0; i < rec.versions.length; i++) {
      if (rec.versions[i].id === id) { return rec.versions[i]; }
    }
    return null;
  }
  function defaultVersion(rec) { return rec.versions[0].id; }
  function audioUrl(recId, ver, n) {
    return reciterOf(recId).base + ver + '/' + pad3(n) + '.mp3';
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

  var state = read(S_KEY, null) || {};
  if (!state.vers || typeof state.vers !== 'object' || Object.prototype.toString.call(state.vers) === '[object Array]') {
    state.vers = {};
  }
  if (!reciterOf(state.reciter) || !state.reciter) { state.reciter = RECITERS[0].id; }
  (function normalise() {
    var rec = reciterOf(state.reciter);
    var want = state.vers[rec.id] || state.ver;
    if (!versionOf(rec, want)) { want = defaultVersion(rec); }
    state.ver = want;
    state.vers[rec.id] = want;
    if (typeof state.surah !== 'number' || state.surah < 0 || state.surah > 114) { state.surah = 0; }
    if (typeof state.pos !== 'number' || state.pos < 0) { state.pos = 0; }
  })();

  var downloads = read(D_KEY, null) || {};

  function saveState() {
    var rec = reciterOf(state.reciter);
    var ver = versionOf(rec, state.ver);
    write(S_KEY, {
      reciter: state.reciter,
      ver: state.ver,
      vers: state.vers,
      surah: state.surah,
      pos: Math.round(state.pos || 0),
      playing: !!state.playing,
      at: Date.now(),
      url: state.surah ? audioUrl(state.reciter, state.ver, state.surah) : '',
      title: state.surah ? surahName(state.surah) : '',
      sub: state.surah ? (T(rec.name) + (ver ? ' · ' + T(ver.name) : '')) : ''
    });
  }
  function saveDownloads() { write(D_KEY, downloads); }
  function dlKey(recId, ver, n) { return recId + '|' + ver + ':' + n; }
  function dlReciter(d) { return (d && d.reciter) ? d.reciter : RECITERS[0].id; }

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

  function resolveSource(recId, ver, n) {
    return new Promise(function (done) {
      var remote = audioUrl(recId, ver, n);
      if (!window.caches || !downloads[dlKey(recId, ver, n)]) { done(remote); return; }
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
    '  <p class="tl__label">' + T('القارئ') + '</p>',
    '  <div class="tl__vers" id="tl-recs"></div>',
    '  <p class="tl__label">' + T('النسخة') + '</p>',
    '  <div class="tl__vers" id="tl-vers"></div>',
    '  <p class="tl__label">' + T('المحمّل') + ' <span class="tl__total" id="tl-total"></span></p>',
    '  <ul class="tl__dls" id="tl-dls"></ul>',
    '</div>',
    '<div class="tl__row1">',
    '  <button class="tl__icon" type="button" id="tl-opts" aria-label="' + T('القرّاء والنسخ والتحميل') + '">⋯</button>',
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
  var elRecs = document.getElementById('tl-recs');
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

  /* مبدّل القارئ في رأس القارئ: ظاهر قبل التشغيل حتى يختار المستخدم من يسمع */
  var pickerEl = null;
  (function buildPicker() {
    var reader = document.getElementById('reader');
    if (!reader) { return; }
    var head = reader.querySelector('.reader__head');
    if (!head || !head.parentNode) { return; }
    pickerEl = document.createElement('div');
    pickerEl.className = 'tl-pick';
    pickerEl.id = 'tl-pick';
    pickerEl.setAttribute('role', 'group');
    pickerEl.setAttribute('aria-label', T('القارئ'));
    var lab = document.createElement('span');
    lab.className = 'tl-pick__label';
    lab.textContent = T('القارئ');
    pickerEl.appendChild(lab);
    for (var i = 0; i < RECITERS.length; i++) {
      (function (rec) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'tl-pick__btn';
        b.setAttribute('data-reciter', rec.id);
        b.textContent = T(rec.name);
        b.addEventListener('click', function () { setReciter(rec.id); });
        pickerEl.appendChild(b);
      })(RECITERS[i]);
    }
    head.parentNode.insertBefore(pickerEl, head.nextSibling);
  })();

  function paintPickers() {
    var groups = [pickerEl, elRecs];
    for (var g = 0; g < groups.length; g++) {
      var el = groups[g];
      if (!el) { continue; }
      var btns = el.querySelectorAll('[data-reciter]');
      for (var i = 0; i < btns.length; i++) {
        var on = btns[i].getAttribute('data-reciter') === state.reciter;
        btns[i].classList.toggle('is-on', on);
        btns[i].setAttribute('aria-pressed', on ? 'true' : 'false');
      }
    }
  }

  function paintReciters() {
    elRecs.textContent = '';
    for (var i = 0; i < RECITERS.length; i++) {
      (function (rec) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'tl__chip' + (rec.id === state.reciter ? ' is-on' : '');
        b.setAttribute('data-reciter', rec.id);
        b.setAttribute('aria-pressed', rec.id === state.reciter ? 'true' : 'false');
        b.textContent = T(rec.name);
        b.addEventListener('click', function () { setReciter(rec.id); });
        elRecs.appendChild(b);
      })(RECITERS[i]);
    }
    paintPickers();
  }

  var toastTimer = null;
  function toast(msg) {
    if (!toastEl) { return; }
    toastEl.textContent = msg;
    toastEl.classList.add('is-shown');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-shown'); }, 2800);
  }

  function paintVersions() {
    var rec = reciterOf(state.reciter);
    elVers.textContent = '';
    for (var i = 0; i < rec.versions.length; i++) {
      (function (v) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'tl__chip' + (v.id === state.ver ? ' is-on' : '');
        b.textContent = T(v.name);
        b.addEventListener('click', function () { setVersion(v.id); });
        elVers.appendChild(b);
      })(rec.versions[i]);
    }
  }

  function paintDownloads() {
    elDls.textContent = '';
    var keys = Object.keys(downloads);
    var total = 0;
    keys.sort(function (a, b) {
      var A = downloads[a], B = downloads[b];
      if (A.surah !== B.surah) { return A.surah - B.surah; }
      if (A.ver !== B.ver) { return A.ver < B.ver ? -1 : 1; }
      return dlReciter(A) < dlReciter(B) ? -1 : 1;
    });
    for (var i = 0; i < keys.length; i++) {
      var d = downloads[keys[i]];
      if (!d) { continue; }
      total += d.size || 0;
      var rec = reciterOf(dlReciter(d));
      var ver = versionOf(rec, d.ver);
      var li = document.createElement('li');
      li.className = 'tl__dl';

      var nm = document.createElement('span');
      nm.className = 'tl__dl-name';
      nm.textContent = surahName(d.surah) + ' · ' + T(rec.name) + ' · ' + T(ver ? ver.name : d.ver);

      var sz = document.createElement('span');
      sz.className = 'tl__dl-size';
      sz.textContent = sizeText(d.size);

      var del = document.createElement('button');
      del.type = 'button';
      del.className = 'tl__del';
      del.textContent = T('حذف');
      del.setAttribute('aria-label', T('حذف {surah}', { surah: surahName(d.surah) }));
      (function (key, recId, ver2, n) {
        del.addEventListener('click', function () { removeDownload(key, recId, ver2, n); });
      })(keys[i], dlReciter(d), d.ver, d.surah);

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
    var key = dlKey(state.reciter, state.ver, state.surah);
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
    var rec = reciterOf(state.reciter);
    var ver = versionOf(rec, state.ver);
    elName.textContent = surahName(state.surah);
    elVer.textContent = T(ver ? ver.name : state.ver) + ' · ' + T(rec.name);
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
        artist: T(reciterOf(state.reciter).full),
        album: T((versionOf(reciterOf(state.reciter), state.ver) || { name: state.ver }).name)
      });
      navigator.mediaSession.setActionHandler('play', function () { play(); });
      navigator.mediaSession.setActionHandler('pause', function () { pause(); });
      navigator.mediaSession.setActionHandler('previoustrack', function () { step(-1); });
      navigator.mediaSession.setActionHandler('nexttrack', function () { step(1); });
    } catch (e) { /* غير مدعوم */ }
  }

  /* ---------- المدة والموضع ----------
     على بعض الهواتف يرجع duration أو currentTime قيمة غير صالحة (NaN أو Infinity)
     أثناء البثّ، وكان الشريط يتوقّف عند الصفر لأن كل تحديث مشروط بالمدة.
     فنتذكّر آخر مدة صالحة، ونرسم الوقت دائمًا، ونشغّل مؤقّتًا أثناء التشغيل
     حتى لا يعتمد الشريط على حدث timeupdate وحده. */
  var lastDur = 0;
  var ticker = 0;
  var rescuedSrc = '';
  var dragging = false;

  function knownDuration() {
    var d = audio.duration;
    if (isFinite(d) && d > 0) { lastDur = d; return d; }
    if (isFinite(lastDur) && lastDur > 0) { return lastDur; }
    return 0;
  }
  function currentSec() {
    var t = audio.currentTime;
    if (isFinite(t) && t >= 0) { return t; }
    return (isFinite(state.pos) && state.pos > 0) ? state.pos : 0;
  }
  function paintDuration() {
    var d = knownDuration();
    if (d > 0) { elDur.textContent = timeText(d); }
  }
  function paintTime() {
    var d = knownDuration();
    var t = currentSec();
    if (d > 0 && !dragging) {
      var v = Math.round((t / d) * 1000);
      elRange.value = String(Math.max(0, Math.min(1000, v)));
    }
    elCur.textContent = timeText(t);
  }
  function tick() {
    ticker = 0;
    if (audio.paused || audio.ended || audio.error) { return; }
    paintTime();
    ticker = window.setTimeout(tick, 250);
  }
  function startTicker() { if (!ticker) { tick(); } }
  function stopTicker() { if (ticker) { window.clearTimeout(ticker); ticker = 0; } }

  /* duration = Infinity: المتصفح لا يحسب المدة حتى يُطلب موضع بعيد. نطلبه مرة ثم نرجع. */
  function rescueDuration() {
    if (audio.duration !== Infinity || !currentSrc || rescuedSrc === currentSrc) { return; }
    rescuedSrc = currentSrc;
    var back = currentSec();
    try { audio.currentTime = 1e101; } catch (e) { return; }
    var undo = function () {
      audio.removeEventListener('durationchange', undo);
      audio.removeEventListener('timeupdate', undo);
      try { audio.currentTime = back; } catch (e) { /* تجاهل */ }
    };
    audio.addEventListener('durationchange', undo);
    audio.addEventListener('timeupdate', undo);
  }

  /* currentTime = NaN: نُعيد المؤشّر إلى موضعه المحفوظ بدل أن يتوقّف الشريط */
  function rescueTimeline() {
    if (isFinite(audio.currentTime)) { return; }
    var d = knownDuration();
    var back = currentSec();
    try { audio.currentTime = d > 0 ? Math.min(back, d - 1) : back; } catch (e) { /* تجاهل */ }
  }

  function resetTimes() {
    lastDur = 0;
    elCur.textContent = '٠:٠٠';
    elDur.textContent = '٠:٠٠';
    elRange.value = '0';
  }

  /* نيّة التشغيل: هل يريد المستخدم أن يعمل الصوت الآن؟ تُغيّر عند التشغيل والإيقاف
     وعند كل تبديل مصدر، فتُقرأ عند لحظة الجاهزية بدل الاعتماد على اللحظة الحالية. */
  var wantPlay = false;
  /* رقم كل تحميل: تبديلٌ جديد يرفع الرقم، فلا يُشغّل طلبٌ قديم مصدرًا استُبدل. */
  var loadSeq = 0;
  /* هل المصدر الجديد ما زال يُحمَّل ولم يصبح جاهزًا بعد؟ */
  var loadingSrc = false;

  function load(recId, ver, n, startAt, autoplay) {
    state.reciter = reciterOf(recId).id;
    state.ver = versionOf(reciterOf(recId), ver) ? ver : defaultVersion(reciterOf(recId));
    state.vers[state.reciter] = state.ver;
    state.surah = n;
    state.pos = startAt || 0;
    pendingSeek = state.pos;
    wantPlay = !!autoplay;
    var seq = ++loadSeq;
    stopTicker();
    resetTimes();
    elPlay.classList.remove('is-playing');
    showBar();
    paintBar();
    paintPickers();
    resolveSource(state.reciter, state.ver, n).then(function (src) {
      if (seq !== loadSeq) { return; }
      if (src === currentSrc && audio.src) {
        loadingSrc = false;
        if (wantPlay) { startPlayback(); }
        return;
      }
      currentSrc = src;
      loadingSrc = true;
      audio.src = src;
      audio.load();
      if (wantPlay) { playWhenReady(seq); }
    });
  }

  /* التشغيل لا يُطلب في نفس اللحظة التي يُستبدل فيها المصدر (audio.load)،
     لأن المتصفح يرفض الطلب القديم بـ AbortError ويبقى الشريط عند الصفر.
     فننتظر جاهزية المصدر الجديد ثم نُشغّل، ولا نُشغّل إن جاء تحميل أحدث. */
  function playWhenReady(seq) {
    if (audio.readyState >= 2 && !audio.error) { loadingSrc = false; startPlayback(); return; }
    var done = false;
    var timer = 0;
    var cleanup = function () {
      audio.removeEventListener('canplay', finish);
      audio.removeEventListener('loadeddata', finish);
      audio.removeEventListener('loadedmetadata', finish);
      audio.removeEventListener('error', onError);
      if (timer) { window.clearTimeout(timer); timer = 0; }
    };
    var finish = function () {
      if (done) { return; }
      done = true;
      cleanup();
      loadingSrc = false;
      if (seq !== loadSeq || !wantPlay) { return; }
      startPlayback();
    };
    var onError = function () {
      if (done) { return; }
      done = true;
      cleanup();
      loadingSrc = false;
    };
    audio.addEventListener('canplay', finish);
    audio.addEventListener('loadeddata', finish);
    audio.addEventListener('loadedmetadata', finish);
    audio.addEventListener('error', onError);
    timer = window.setTimeout(finish, 10000); /* شبكة بطيئة: نجرّب التشغيل على أي حال */
  }

  function startPlayback() {
    var p = audio.play();
    if (p && p.catch) {
      p.catch(function (err) {
        var name = err && err.name;
        /* AbortError يعني أن طلبًا أحدث تجاوز هذا الطلب، لا أن التشغيل فشل:
           المصدر الجديد هو الذي سيُشغّل، فلا نُظهر خطأً ولا نصفّر الشريط. */
        if (name === 'AbortError') { return; }
        if (name === 'NotAllowedError') {
          wantPlay = false;
          loadingSrc = false;
          paintPlayButton();
          paintTime();
          toast('استكمل من ' + timeText(state.pos));
          return;
        }
        wantPlay = false;
        loadingSrc = false;
        state.playing = false;
        saveState();
        resetTimes();
        paintPlayButton();
        toast(T('تعذّر التشغيل. تأكّد من الاتصال أو حمّل السورة.'));
      });
    }
  }

  function play() {
    if (!state.surah) { return; }
    wantPlay = true;
    if (!currentSrc) { load(state.reciter, state.ver, state.surah, state.pos, true); return; }
    if (loadingSrc) { return; } /* المصدر الجديد في الطريق وسيُشغّل نفسه عند جاهزيته */
    startPlayback();
  }
  function pause() {
    wantPlay = false;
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
    load(state.reciter, state.ver, n, 0, true);
  }

  function setReciter(recId) {
    var rec = reciterOf(recId);
    if (!rec || rec.id === state.reciter) { elSheet.hidden = true; return; }
    /* نيّة التشغيل أهمّ من audio.paused: أثناء تحميل المصدر يكون العنصر موقوفًا
       رغم أن المستخدم طلب التشغيل، فكان التبديل يظنّ أنه موقوف ولا يُشغّل الجديد. */
    var wasPlaying = wantPlay || (!audio.paused && !audio.ended);
    state.vers[state.reciter] = state.ver;
    state.reciter = rec.id;
    var want = state.vers[rec.id];
    if (!versionOf(rec, want)) { want = defaultVersion(rec); }
    state.ver = want;
    state.vers[rec.id] = want;
    saveState();
    paintPickers();
    paintVersions();
    paintDownloads();
    elSheet.hidden = true;
    if (state.surah) {
      load(state.reciter, state.ver, state.surah, 0, wasPlaying);
    } else {
      paintBar();
    }
    toast(T('القارئ: {v}', { v: T(rec.name) }));
  }

  function setVersion(ver) {
    var rec = reciterOf(state.reciter);
    if (ver === state.ver) { elSheet.hidden = true; return; }
    if (!versionOf(rec, ver)) { elSheet.hidden = true; return; }
    var wasPlaying = wantPlay || !audio.paused;
    var n = state.surah || 1;
    state.ver = ver;
    state.vers[state.reciter] = ver;
    saveState();
    paintVersions();
    elSheet.hidden = true;
    if (state.surah) {
      load(state.reciter, ver, n, 0, wasPlaying);
    } else {
      paintBar();
    }
    toast(T('النسخة: {v}', { v: T(versionOf(rec, ver).name) }));
  }

  /* ---------- التحميل ---------- */

  function setProgress(key, value) {
    downloading[key] = value;
    paintDownloadButton();
  }

  function store(key, recId, ver, n, blob) {
    return window.caches.open(CACHE_NAME).then(function (cache) {
      var res = new Response(blob, {
        headers: { 'Content-Type': 'audio/mpeg', 'Content-Length': String(blob.size) }
      });
      return cache.put(audioUrl(recId, ver, n), res);
    }).then(function () {
      downloads[key] = { reciter: recId, ver: ver, surah: n, size: blob.size, at: Date.now() };
      saveDownloads();
      delete downloading[key];
      paintDownloads();
      toast(T('حُمّلت {surah}', { surah: surahName(n) }));
    });
  }

  function download() {
    if (!state.surah) { return; }
    var recId = state.reciter;
    var ver = state.ver;
    var n = state.surah;
    var key = dlKey(recId, ver, n);
    if (downloads[key] || downloading[key] != null) { return; }
    if (!window.caches) {
      toast(T('التحميل غير مدعوم في هذا المتصفح.'));
      return;
    }
    setProgress(key, 0);
    fetch(audioUrl(recId, ver, n)).then(function (res) {
      if (!res.ok) { throw new Error('HTTP ' + res.status); }
      var total = Number(res.headers.get('content-length')) || 0;
      if (!res.body || !res.body.getReader) {
        return res.blob().then(function (blob) { return store(key, recId, ver, n, blob); });
      }
      var reader = res.body.getReader();
      var chunks = [];
      var got = 0;
      var pump = function () {
        return reader.read().then(function (r) {
          if (r.done) {
            var blob = new Blob(chunks, { type: 'audio/mpeg' });
            return store(key, recId, ver, n, blob);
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

  function removeDownload(key, recId, ver, n) {
    var remote = audioUrl(recId, ver, n);
    var done = function () {
      delete downloads[key];
      saveDownloads();
      paintDownloads();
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
    if (!elSheet.hidden) { paintReciters(); paintVersions(); paintDownloads(); }
  });
  elClose.addEventListener('click', function () {
    stopTicker();
    wantPlay = false;
    loadSeq++;
    loadingSrc = false;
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
    startTicker();
    try { document.dispatchEvent(new Event('binyan-audio-playing')); } catch (e) {}
    try {
      document.dispatchEvent(new CustomEvent('binyan:tilawa', {
        detail: { playing: true, surah: state.surah, name: surahName(state.surah) }
      }));
    } catch (e) {}
  });
  document.addEventListener('binyan-pause-audio', function () { pause(); });
  audio.addEventListener('pause', function () {
    state.playing = false;
    saveState();
    paintPlayButton();
    stopTicker();
    paintTime();
    try { document.dispatchEvent(new CustomEvent('binyan:tilawa', { detail: { playing: false } })); } catch (e) {}
  });
  function onMetadata() {
    if (pendingSeek && isFinite(audio.duration)) {
      audio.currentTime = Math.min(pendingSeek, Math.max(0, audio.duration - 1));
      pendingSeek = 0;
    }
    paintDuration();
    rescueDuration();
  }
  audio.addEventListener('loadedmetadata', onMetadata);
  audio.addEventListener('durationchange', function () {
    if (isFinite(audio.duration) && audio.duration > 0) { lastDur = audio.duration; paintDuration(); }
    rescueDuration();
    rescueTimeline();
  });
  audio.addEventListener('playing', function () {
    paintPlayButton();
    rescueTimeline();
    paintTime();
    startTicker();
  });
  audio.addEventListener('canplay', paintPlayButton);
  audio.addEventListener('timeupdate', function () {
    var nowPlaying = !audio.paused && !audio.ended && !audio.error;
    if (elPlay.classList.contains('is-playing') !== nowPlaying) { paintPlayButton(); }
    paintTime();
    if (!audio.paused) { state.pos = currentSec(); saveState(); }
  });
  audio.addEventListener('seeking', paintTime);
  audio.addEventListener('seeked', paintTime);
  audio.addEventListener('ended', function () {
    stopTicker();
    if (state.surah < 114) { step(1); } else { paintPlayButton(); }
  });
  audio.addEventListener('error', function () {
    if (!state.surah) { return; }
    stopTicker();
    wantPlay = false;
    loadingSrc = false;
    state.playing = false;
    saveState();
    resetTimes();
    elPlay.classList.remove('is-playing');
    elPlay.textContent = '▶';
    elPlay.setAttribute('aria-label', T('تشغيل'));
    toast(T('تعذّر تشغيل التلاوة. تحقّق من الاتصال أو حمّل السورة.'));
  });
  elRange.addEventListener('pointerdown', function () { dragging = true; });
  elRange.addEventListener('pointerup', function () { dragging = false; });
  elRange.addEventListener('blur', function () { dragging = false; });
  elRange.addEventListener('input', function () {
    var d = knownDuration();
    if (!d) { return; }
    elCur.textContent = timeText((Number(elRange.value) / 1000) * d);
  });
  elRange.addEventListener('change', function () {
    var d = knownDuration();
    if (!d) { return; }
    var t = (Number(elRange.value) / 1000) * d;
    if (!isFinite(t)) { return; }
    audio.currentTime = Math.min(t, Math.max(0, d - 0.25));
    state.pos = currentSec();
    saveState();
    dragging = false;
    paintTime();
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
      load(state.reciter, state.ver, n, 0, true);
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
      return;
    }
    /* العودة إلى الصفحة: نُحدّث المدة والموضع فورًا ثم نُكمل المؤقّت */
    paintDuration();
    paintTime();
    if (!audio.paused) { startTicker(); }
  });
  window.addEventListener('pageshow', function () {
    paintDuration();
    paintTime();
    if (!audio.paused) { startTicker(); }
  });

  /* تبديل اللغة: نعيد نصوص المشغّل */
  var langBtns = document.querySelectorAll('.lang__btn');
  for (var i = 0; i < langBtns.length; i++) {
    langBtns[i].addEventListener('click', function () {
      setTimeout(function () {
        if (state.surah) { paintBar(); }
        paintPlayButton();
        paintReciters();
        paintVersions();
        paintDownloads();
      }, 60);
    });
  }

  /* ---------- البداية ---------- */

  paintPlayButton();
  paintReciters();
  paintPickers();
  if (state.surah >= 1 && state.surah <= 114) {
    var recent = state.at && (Date.now() - state.at) < 5 * 60 * 1000;
    var resume = !!state.playing && !!recent;
    showBar();
    paintBar();
    wantPlay = resume;
    var seq = ++loadSeq;
    resolveSource(state.reciter, state.ver, state.surah).then(function (src) {
      if (seq !== loadSeq) { return; }
      currentSrc = src;
      loadingSrc = true;
      pendingSeek = state.pos || 0;
      audio.src = src;
      audio.load();
      if (wantPlay) { playWhenReady(seq); }
    });
  }
})();
