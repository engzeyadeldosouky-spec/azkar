/* مشغّل الصور العائم
   ---------------------------------------------------------------------
   صندوق صور صغير فوق الموقع كله: بيتكبّر وبيتصغّر وبيتخبّى وبيتسحب،
   وبيفضل شغّال وانت بتتنقل بين الصفحات. صور طبيعية غامقة من media/scenes،
   بتتبدّل كل ٣ دقايق. مش خلفية ومش بيتسرّح مع الصفحة. */

(function () {
  'use strict';

  /* الصور اتشالت من الصندوق، ومفيش غير مقاطع «خير أمة».
     leaf-01 في media/scenes لسه موجود بس مش مستخدم: ده مقطع ستوك من Mixkit
     (droplet-falling-on-dewy-leaf-100896، رخصة Mixkit المجانية)، مش من
     فيديوهات المستخدم. سايبينه للرجوع بس، مفيش حاجة بتطلبه. */
  var POOL = [];
  var BASE = 'media/scenes/';
  var VIDS = { 'khaer-01': 1 };
  /* أول حاجة تظهر في الصندوق كل مرة تتفتح صفحة. */
  var FIRST = 'khaer-01';

  /* الآية المكتوبة تحت الصورة: بتتبع التلاوة اللي شغالة على الموقع نفسه.
     minshawi.js بيبعت حدث binyan:ayah مع كل آية بتتلا (نفس اللي بيحطّ
     is-live على الآية)، والنص هنا هو نصّ الآية من بيانات المصحف اللي في
     الصفحة — مش مكتوب بالإيد. */

  var ALL = POOL.concat(['khaer-01']);
  var KEY = 'binyan.fv';
  var SESSION = 'binyan.fv.session';
  var ROTATE = 180000;      /* كل ٣ دقايق */
  var PRELOAD = 12000;      /* الصورة الجاية تتحمّل قبل ميعادها */
  var IDLE = 2600;          /* شريط الأدوات يختفي بعدها */
  var SIZES = ['sm', 'md', 'lg'];

  var reduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var fresh = false;
  try { fresh = !window.localStorage.getItem(KEY); } catch (e) { }
  var state = read(KEY, { size: 'md', hidden: false, x: null, y: null, clip: null });
  if (SIZES.indexOf(state.size) < 0) { state.size = 'md'; }

  /* أول زيارة على الموبايل: أصغر حجم. */
  if (fresh && (window.matchMedia ? window.matchMedia('(max-width: 560px)').matches : false)) { state.size = 'sm'; }

  var root, stage, slots = [], handle, bar, growBtn, shrinkBtn, hideBtn, fullBtn, cap;
  var idleTimer = 0, rotateTimer = 0, preTimer = 0, dragging = null, current = null, awake = false, on = 0;
  /* الآية اللي بتتلا دلوقتي (تلاوة ليها توقيت لكل آية). من غيرها الصندوق
     مش موجود خالص — مفيش حاجة نكتبها تحت الصورة. */
  var liveAyah = null;
  var liveTilawa = false;

  function read(k, dflt) {
    try {
      var raw = window.localStorage.getItem(k);
      if (!raw) { return dflt; }
      var v = JSON.parse(raw);
      return (v && typeof v === 'object') ? v : dflt;
    } catch (e) { return dflt; }
  }

  function write(k, v, store) {
    try { (store || window.localStorage).setItem(k, JSON.stringify(v)); } catch (e) { }
  }

  function pick(avoid) {
    var list = ALL.filter(function (id) { return id !== avoid; });
    return list[Math.floor(Math.random() * list.length)] || ALL[0];
  }

  function url(id) { return BASE + id + '.webp'; }

  function fillSlot(slot, id) {
    if (VIDS[id]) {
      slot.img.removeAttribute('src');
      slot.img.classList.remove('is-on');
      if (slot.video.getAttribute('data-id') !== id) {
        while (slot.video.firstChild) { slot.video.removeChild(slot.video.firstChild); }
        var w = document.createElement('source');
        w.src = BASE + id + '.webm';
        w.type = 'video/webm';
        var m = document.createElement('source');
        m.src = BASE + id + '.mp4';
        m.type = 'video/mp4';
        slot.video.appendChild(w);
        slot.video.appendChild(m);
        slot.video.setAttribute('poster', BASE + id + '.jpg');
        slot.video.setAttribute('data-id', id);
        slot.video.load();
      }
      var p = slot.video.play();
      if (p && p.catch) { p.catch(function () { }); }
      return slot.video;
    }
    try { slot.video.pause(); } catch (e) { }
    slot.video.removeAttribute('data-id');
    while (slot.video.firstChild) { slot.video.removeChild(slot.video.firstChild); }
    slot.video.classList.remove('is-on');
    if (slot.img.getAttribute('src') !== url(id)) { slot.img.src = url(id); }
    return slot.img;
  }

  function unloadSlot(slot) {
    slot.img.removeAttribute('src');
    slot.img.classList.remove('is-on');
    try { slot.video.pause(); } catch (e) { }
    slot.video.removeAttribute('data-id');
    while (slot.video.firstChild) { slot.video.removeChild(slot.video.firstChild); }
    slot.video.classList.remove('is-on');
  }

  /* عنصر واحد ظاهر، والتاني بيتحمّل في الخفاء — اتنين بس في الذاكرة. */
  function show(id, instant) {
    var slot = slots[1 - on];
    var el = fillSlot(slot, id);
    var done = false;
    var go = function () {
      if (done) { return; }
      done = true;
      if (instant) {
        el.style.transition = 'none';
        window.setTimeout(function () { el.style.transition = ''; }, 60);
      }
      el.classList.add('is-on');
      var prev = slots[on];
      prev.img.classList.remove('is-on');
      prev.video.classList.remove('is-on');
      on = 1 - on;
      current = id;
      state.clip = id;
      write(KEY, state);
      write(SESSION, { clip: id }, window.sessionStorage);
      window.setTimeout(function () {
        if (slots[1 - on] !== slot) { unloadSlot(slots[1 - on]); }
      }, 900);
      scheduleRotate();
    };
    if (VIDS[id]) {
      if (slot.video.readyState >= 2) { go(); return; }
      slot.video.addEventListener('canplay', function once() {
        slot.video.removeEventListener('canplay', once);
        go();
      });
      window.setTimeout(function () { if (slot.video.readyState >= 2) { go(); } }, 6000);
      return;
    }
    if (slot.img.complete && slot.img.naturalWidth) { go(); return; }
    slot.img.addEventListener('load', function once() {
      slot.img.removeEventListener('load', once);
      go();
    });
    window.setTimeout(function () { if (slot.img.complete && slot.img.naturalWidth) { go(); } }, 6000);
  }

  function preloadNext() {
    if (ALL.length < 2) { return; }
    var idle = slots[1 - on];
    if (idle.img.getAttribute('src') || idle.video.getAttribute('data-id')) { return; }
    fillSlot(idle, pick(current));
  }

  function scheduleRotate() {
    window.clearTimeout(rotateTimer);
    window.clearTimeout(preTimer);
    /* عنصر واحد بس: مفيش دوران ولا إعادة تحميل كل ٣ دقايق، عشان المقطع
       ما يرجعش من أوله من غير سبب. */
    if (reduce.matches || ALL.length < 2) { return; }
    preTimer = window.setTimeout(preloadNext, Math.max(1000, ROTATE - PRELOAD));
    rotateTimer = window.setTimeout(function () {
      show(pick(current));
    }, ROTATE);
  }

  function applySize() {
    root.setAttribute('data-size', state.size);
    var i = SIZES.indexOf(state.size);
    shrinkBtn.disabled = i === 0;
    growBtn.disabled = i === SIZES.length - 1;
  }

  function applyPlace() {
    if (state.x == null || state.y == null) {
      root.style.removeProperty('left');
      root.style.removeProperty('top');
      root.style.removeProperty('inset-block-start');
      root.style.removeProperty('inset-block-end');
      return;
    }
    var r = root.getBoundingClientRect();
    var x = Math.min(Math.max(6, state.x), Math.max(6, window.innerWidth - r.width - 6));
    var y = Math.min(Math.max(6, state.y), Math.max(6, window.innerHeight - r.height - 6));
    root.style.insetInlineStart = 'auto';
    root.style.insetInlineEnd = 'auto';
    root.style.left = x + 'px';
    root.style.top = y + 'px';
    root.style.bottom = 'auto';
  }

  /* الصندوق بيظهر بس لما يكون فيه آية معروفة بتتلا، ولو المستخدم قفله
     بإيده يفضل مقفول لحد ما يفتحه من المقبض. */
  function applyVisibility() {
    var vis = !!(liveAyah || liveTilawa) && !state.hidden;
    root.classList.toggle('is-gone', !vis);
    handle.classList.toggle('is-on', !!(liveAyah || liveTilawa) && !!state.hidden);
    if (vis) {
      if (!current) { show(FIRST, true); } else { playClip(); }
    } else {
      pauseClip();
    }
  }

  function setHidden(h) {
    state.hidden = !!h;
    write(KEY, state);
    applyVisibility();
  }

  function onVid() { return slots[on] ? slots[on].video : null; }

  function playClip() {
    var v = onVid();
    if (!v || !v.getAttribute('data-id') || !v.paused) { return; }
    var p = v.play();
    if (p && p.catch) { p.catch(function () { }); }
  }

  function pauseClip() {
    var v = onVid();
    if (v && !v.paused) { try { v.pause(); } catch (e) { } }
  }

  function wake() {
    if (!awake) { root.classList.add('is-awake'); awake = true; }
    window.clearTimeout(idleTimer);
    idleTimer = window.setTimeout(function () {
      root.classList.remove('is-awake');
      awake = false;
    }, IDLE);
  }

  function step(dir) {
    var i = SIZES.indexOf(state.size) + dir;
    if (i < 0 || i >= SIZES.length) { return; }
    state.size = SIZES[i];
    write(KEY, state);
    applySize();
    if (state.x != null) { applyPlace(); }
    wake();
  }

  function fsEl() { return document.fullscreenElement || document.webkitFullscreenElement || null; }
  function isFull() { return !!fsEl(); }

  function exitFull() {
    var fn = document.exitFullscreen || document.webkitExitFullscreen;
    if (fn) { fn.call(document).catch(function () { }); }
  }

  /* ملء الشاشة الحقيقي على صندوق المشغّل نفسه. */
  function toggleFull() {
    if (isFull()) { exitFull(); return; }
    var fn = root.requestFullscreen || root.webkitRequestFullscreen;
    if (fn) {
      var r = fn.call(root);
      if (r && r.catch) { r.catch(function () { }); }
    }
    wake();
  }

  function onFsChange() {
    var full = isFull();
    root.classList.toggle('is-full', full);
    if (fullBtn) {
      fullBtn.textContent = full ? '⤡' : '⛶';
      fullBtn.title = full ? 'خروج من ملء الشاشة' : 'ملء الشاشة';
      fullBtn.setAttribute('aria-label', fullBtn.title);
    }
    if (full) { root.classList.add('is-awake'); }
  }

  document.addEventListener('fullscreenchange', onFsChange);
  document.addEventListener('webkitfullscreenchange', onFsChange);

  /* السحب: بيبدأ بس لما الإصبع ينزل على الصورة نفسها، وبيقف أول ما يترفع.
     أزرار الشريط مش بتبدأ سحب أبدًا. */
  function inBar(el) { return !!(el && el.closest && el.closest('.fv__bar, .fv__cap')); }

  function onDown(e) {
    if (e.button != null && e.button !== 0) { return; }
    if (inBar(e.target)) { return; }
    var r = root.getBoundingClientRect();
    dragging = { id: e.pointerId, dx: e.clientX - r.left, dy: e.clientY - r.top, moved: false };
    root.style.transition = 'none';
    wake();
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    if (e.cancelable) { e.preventDefault(); }
  }

  function onMove(e) {
    if (!dragging) { return; }
    if (dragging.id != null && e.pointerId != null && e.pointerId !== dragging.id) { return; }
    dragging.moved = true;
    var r = root.getBoundingClientRect();
    var x = e.clientX - dragging.dx;
    var y = e.clientY - dragging.dy;
    x = Math.min(Math.max(6, x), Math.max(6, window.innerWidth - r.width - 6));
    y = Math.min(Math.max(6, y), Math.max(6, window.innerHeight - r.height - 6));
    root.style.insetInlineStart = 'auto';
    root.style.insetInlineEnd = 'auto';
    root.style.left = x + 'px';
    root.style.top = y + 'px';
    root.style.bottom = 'auto';
  }

  function onUp() {
    if (!dragging) { return; }
    var wasDrag = dragging.moved;
    dragging = null;
    root.style.transition = '';
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
    if (wasDrag) {
      var r = root.getBoundingClientRect();
      state.x = r.left;
      state.y = r.top;
      write(KEY, state);
    }
  }

  function mkBtn(label, title) {
    var b = document.createElement('button');
    b.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    b.type = 'button';
    b.className = 'fv__btn';
    b.textContent = label;
    b.title = title;
    b.setAttribute('aria-label', title);
    return b;
  }

  function arNum(n) {
    return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.charAt(+d); });
  }

  /* الآية بتتكتب على الصورة وقت التلاوة بس. أول ما التلاوة تقف، أو تتغيّر
     لتلاوة مفيهاش توقيت، الصندوق كله يختفي. */
  function setAyah(d) {
    var ok = !!(d && d.verse > 0 && d.text);
    liveAyah = ok ? d : null;
    if (!cap) { return; }
    root.classList.toggle('has-ayah', ok);
    if (!ok) { cap.textContent = ''; cap.removeAttribute('data-key'); applyVisibility(); return; }
    var key = (d.surahName || '') + '|' + d.verse + '|' + d.text;
    if (cap.getAttribute('data-key') === key) { return; }
    cap.setAttribute('data-key', key);
    cap.textContent = '';
    var p = document.createElement('p');
    p.className = 'fv__cap-text';
    /* قوسين مصحف مزخرفين حوالين نصّ الآية، والنصّ نفسه زي ما هو من بيانات المصحف. */
    var open = document.createElement('span');
    open.className = 'fv__cap-br';
    open.setAttribute('aria-hidden', 'true');
    open.textContent = '\uFD3F';
    var close = document.createElement('span');
    close.className = 'fv__cap-br';
    close.setAttribute('aria-hidden', 'true');
    close.textContent = '\uFD3E';
    p.appendChild(open);
    p.appendChild(document.createTextNode(' ' + d.text + ' '));
    p.appendChild(close);
    var r = document.createElement('span');
    r.className = 'fv__cap-ref';
    r.textContent = (d.surahName ? d.surahName + ' · ' : '') + 'الآية ' + arNum(d.verse);
    cap.appendChild(p);
    cap.appendChild(r);
    applyVisibility();
  }

  document.addEventListener('binyan:ayah', function (e) { setAyah(e.detail); });

  function setTilawa(d) {
    liveTilawa = !!(d && d.playing);
    applyVisibility();
  }

  document.addEventListener('binyan:tilawa', function (e) { setTilawa(e.detail); });

  function build() {
    root = document.createElement('div');
    root.className = 'fv';
    root.setAttribute('data-size', state.size);
    root.setAttribute('role', 'region');
    root.setAttribute('aria-label', 'صور طبيعية عائمة');

    stage = document.createElement('div');
    stage.className = 'fv__stage';

    for (var i = 0; i < 2; i++) {
      var img = document.createElement('img');
      img.className = 'fv__img';
      img.alt = '';
      img.setAttribute('aria-hidden', 'true');
      img.decoding = 'async';
      img.draggable = false;
      var vid = document.createElement('video');
      vid.className = 'fv__video';
      vid.muted = true;
      vid.defaultMuted = true;
      vid.setAttribute('muted', '');
      vid.setAttribute('playsinline', '');
      vid.setAttribute('webkit-playsinline', '');
      vid.setAttribute('disablepictureinpicture', '');
      vid.setAttribute('tabindex', '-1');
      vid.setAttribute('aria-hidden', 'true');
      vid.loop = true;
      vid.preload = 'metadata';
      stage.appendChild(img);
      stage.appendChild(vid);
      slots.push({ img: img, video: vid });
    }

    bar = document.createElement('div');
    bar.className = 'fv__bar';

    shrinkBtn = mkBtn('−', 'أصغر');
    growBtn = mkBtn('+', 'أكبر');
    hideBtn = mkBtn('✕', 'إخفاء');
    fullBtn = mkBtn('⛶', 'ملء الشاشة');

    shrinkBtn.addEventListener('click', function () { step(-1); });
    growBtn.addEventListener('click', function () { step(1); });
    hideBtn.addEventListener('click', function () {
      if (isFull()) { exitFull(); return; }
      setHidden(true);
    });
    fullBtn.addEventListener('click', toggleFull);

    bar.appendChild(shrinkBtn);
    bar.appendChild(growBtn);
    bar.appendChild(hideBtn);
    bar.appendChild(fullBtn);

    stage.appendChild(bar);

    /* الآية فوق الصورة نفسها، جوه المشهد، مش شريط تحته. */
    cap = document.createElement('div');
    cap.className = 'fv__cap';
    cap.setAttribute('dir', 'rtl');
    stage.appendChild(cap);
    root.appendChild(stage);

    stage.addEventListener('pointerdown', onDown);
    stage.addEventListener('pointerenter', wake);
    stage.addEventListener('pointermove', wake);

    handle = document.createElement('button');
    handle.type = 'button';
    handle.className = 'fv-handle';
    handle.setAttribute('aria-label', 'إظهار الصور');
    handle.innerHTML = '<span aria-hidden="true">▣</span>';
    handle.addEventListener('click', function () {
      setHidden(false);
      wake();
    });

    document.body.appendChild(root);
    document.body.appendChild(handle);

    applySize();

    var forced = (/[?&]scene=([a-z]+-\d+)/.exec(location.search) || [])[1];
    var start = forced && ALL.indexOf(forced) >= 0 ? forced
      : (ALL.indexOf(FIRST) >= 0 ? FIRST : pick(null));

    /* المقطع بيتحمّل من دلوقتي عشان يظهر في لحظته، بس الصندوق نفسه مش
       بيبان غير لما تبدأ تلاوة ليها آية معروفة. */
    fillSlot(slots[0], start);
    applyPlace();
    applyVisibility();
    wake();
  }

  window.addEventListener('resize', function () { if (state.x != null) { applyPlace(); } });
  window.addEventListener('pagehide', function () {
    if (current) { write(SESSION, { clip: current }, window.sessionStorage); }
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', build);
  } else {
    build();
  }
})();
