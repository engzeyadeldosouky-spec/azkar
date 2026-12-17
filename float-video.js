/* مشغّل الصور العائم
   ---------------------------------------------------------------------
   صندوق صور صغير فوق الموقع كله: بيتكبّر وبيتصغّر وبيتخبّى وبيتسحب،
   وبيفضل شغّال وانت بتتنقل بين الصفحات. صور طبيعية غامقة من media/scenes،
   بتتبدّل كل ٣ دقايق. مش خلفية ومش بيتسرّح مع الصفحة. */

(function () {
  'use strict';

  var POOL = [
    'rain-01', 'rain-02', 'rain-03', 'rain-04', 'rain-05',
    'water-01', 'water-02', 'water-03', 'water-04', 'water-05',
    'fire-01', 'fire-02', 'fire-03', 'fire-04', 'fire-05'
  ];
  var BASE = 'media/scenes/';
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

  var last = read(SESSION, { clip: null });

  /* على صفحة الآيات في الموبايل عمود القراءة بياخد الشاشة كلها، فأي صندوق
     فوقه بيغطّي آية. فالمشغّل هناك بيبدأ مقفول والمقبض بس هو اللي ظاهر. */
  var narrow = window.matchMedia ? window.matchMedia('(max-width: 560px)').matches : false;
  var readingPage = /ayat(\.html)?$/.test(location.pathname);
  /* أول زيارة على الموبايل: أصغر حجم، عشان ما يغطّيش نصّ الصفحة. */
  if (fresh && narrow) { state.size = 'sm'; }
  var startHidden = state.hidden || (readingPage && narrow && !state.seenReading);

  var root, stage, imgs = [], handle, bar, growBtn, shrinkBtn, hideBtn, fullBtn;
  var idleTimer = 0, rotateTimer = 0, preTimer = 0, dragging = null, current = null, awake = false, on = 0;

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
    var list = POOL.filter(function (id) { return id !== avoid; });
    return list[Math.floor(Math.random() * list.length)] || POOL[0];
  }

  function url(id) { return BASE + id + '.webp'; }

  /* صورة واحدة ظاهرة، والتانية بتتحمّل في الخفاء — اتنين بس في الذاكرة. */
  function show(id, instant) {
    var incoming = imgs[1 - on];
    var go = function () {
      incoming.classList.add('is-on');
      imgs[on].classList.remove('is-on');
      on = 1 - on;
      current = id;
      state.clip = id;
      write(KEY, state);
      write(SESSION, { clip: id }, window.sessionStorage);
      /* اللي خرج من الشاشة بيتفضّى بعد ما التلاشي يخلص. */
      window.setTimeout(function () {
        if (imgs[1 - on] !== incoming) { imgs[1 - on].removeAttribute('src'); }
      }, 900);
      scheduleRotate();
    };
    if (incoming.getAttribute('src') === url(id) && incoming.complete && incoming.naturalWidth) {
      if (instant) { incoming.style.transition = 'none'; }
      go();
      if (instant) { window.setTimeout(function () { incoming.style.transition = ''; }, 60); }
      return;
    }
    var done = false;
    var once = function () {
      if (done) { return; }
      done = true;
      incoming.removeEventListener('load', once);
      if (instant) { incoming.style.transition = 'none'; }
      go();
      if (instant) { window.setTimeout(function () { incoming.style.transition = ''; }, 60); }
    };
    incoming.addEventListener('load', once);
    incoming.src = url(id);
    window.setTimeout(function () { if (incoming.complete && incoming.naturalWidth) { once(); } }, 6000);
  }

  function preloadNext() {
    var idle = imgs[1 - on];
    if (idle.getAttribute('src')) { return; }
    idle.src = url(pick(current));
  }

  function scheduleRotate() {
    window.clearTimeout(rotateTimer);
    window.clearTimeout(preTimer);
    if (reduce.matches) { return; }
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

  function setHidden(h) {
    state.hidden = !!h;
    write(KEY, state);
    root.classList.toggle('is-hidden', state.hidden);
    handle.classList.toggle('is-on', state.hidden);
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
  function inBar(el) { return !!(el && el.closest && el.closest('.fv__bar')); }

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
      stage.appendChild(img);
      imgs.push(img);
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
      state.seenReading = true;
      setHidden(false);
      wake();
    });

    document.body.appendChild(root);
    document.body.appendChild(handle);

    applySize();

    var forced = (/[?&]scene=([a-z]+-\d+)/.exec(location.search) || [])[1];
    var start = forced && POOL.indexOf(forced) >= 0 ? forced
      : last.clip && POOL.indexOf(last.clip) >= 0 ? last.clip
      : (state.clip && POOL.indexOf(state.clip) >= 0 ? state.clip : pick(null));
    show(start, true);

    applyPlace();
    setHidden(startHidden);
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
