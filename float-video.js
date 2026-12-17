/* مشغّل الفيديو العائم
   ---------------------------------------------------------------------
   صندوق فيديو صغير فوق الموقع كله: بيتكبّر وبيتصغّر وبيتخبّى وبيتسحب،
   وبيفضل شغّال وانت بتتنقل بين الصفحات. مكتوم ولووب، من نفس مقاطع
   media/ambient اللي في الريبو. مش خلفية ومش بيتسرّح مع الصفحة. */

(function () {
  'use strict';

  var POOL = [
    'rain-01', 'rain-02', 'rain-03', 'rain-04', 'rain-05',
    'water-01', 'water-02', 'water-03', 'water-04', 'water-05', 'water-06',
    'fire-01', 'fire-02', 'fire-03', 'fire-04', 'fire-05'
  ];
  var BASE = 'media/ambient/';
  var KEY = 'binyan.fv';
  var SESSION = 'binyan.fv.session';
  var ROTATE = 180000;      /* كل ٣ دقايق */
  var IDLE = 2600;          /* شريط الأدوات يختفي بعدها */
  var SIZES = ['sm', 'md', 'lg'];

  var reduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var fresh = false;
  try { fresh = !window.localStorage.getItem(KEY); } catch (e) { }
  var state = read(KEY, { size: 'md', hidden: false, x: null, y: null, clip: null });
  if (SIZES.indexOf(state.size) < 0) { state.size = 'md'; }

  var last = read(SESSION, { clip: null, t: 0 });

  /* على صفحة الآيات في الموبايل عمود القراءة بياخد الشاشة كلها، فأي صندوق
     فوقه بيغطّي آية. فالمشغّل هناك بيبدأ مقفول والمقبض بس هو اللي ظاهر. */
  var narrow = window.matchMedia ? window.matchMedia('(max-width: 560px)').matches : false;
  var readingPage = /ayat(\.html)?$/.test(location.pathname);
  /* أول زيارة على الموبايل: أصغر حجم، عشان ما يغطّيش نصّ الصفحة. */
  if (fresh && narrow) { state.size = 'sm'; }
  var startHidden = state.hidden || (readingPage && narrow && !state.seenReading);

  var root, stage, video, poster, handle, bar, growBtn, shrinkBtn, hideBtn, fullBtn;
  var idleTimer = 0, rotateTimer = 0, dragging = null, current = null, awake = false;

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

  function setClip(id) {
    current = id;
    state.clip = id;
    write(KEY, state);
    poster.src = BASE + id + '.jpg';
    poster.classList.add('is-on');
    video.setAttribute('poster', BASE + id + '.jpg');
    while (video.firstChild) { video.removeChild(video.firstChild); }
    var webm = document.createElement('source');
    webm.src = BASE + id + '.webm';
    webm.type = 'video/webm';
    var mp4 = document.createElement('source');
    mp4.src = BASE + id + '.mp4';
    mp4.type = 'video/mp4';
    video.appendChild(webm);
    video.appendChild(mp4);
    video.load();
    if (reduce.matches) { return; }
    var p = video.play();
    if (p && p.catch) { p.catch(function () { }); }
  }

  function fadePosterOut() { poster.classList.remove('is-on'); }

  function scheduleRotate() {
    window.clearTimeout(rotateTimer);
    if (reduce.matches) { return; }
    rotateTimer = window.setTimeout(function () {
      var next = pick(current);
      setClip(next);
      scheduleRotate();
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
    if (state.hidden) {
      try { video.pause(); } catch (e) { }
    } else {
      var p = video.play();
      if (p && p.catch) { p.catch(function () { }); }
    }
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

  /* ملء الشاشة الحقيقي على صندوق المشغّل نفسه. على سفاري القديم مفيش
     Fullscreen API للعناصر، فبنستخدم ملء شاشة الفيديو نفسه. */
  function toggleFull() {
    if (isFull()) { exitFull(); return; }
    var fn = root.requestFullscreen || root.webkitRequestFullscreen;
    if (fn) {
      var r = fn.call(root);
      if (r && r.catch) { r.catch(function () { videoFullscreenFallback(); }); }
    } else {
      videoFullscreenFallback();
    }
    wake();
  }

  function videoFullscreenFallback() {
    var vf = video.webkitEnterFullscreen || video.enterFullscreen;
    if (vf) { try { vf.call(video); } catch (e) { } }
  }

  function onFsChange() {
    var on = isFull();
    root.classList.toggle('is-full', on);
    if (fullBtn) {
      fullBtn.textContent = on ? '⤡' : '⛶';
      fullBtn.title = on ? 'خروج من ملء الشاشة' : 'ملء الشاشة';
      fullBtn.setAttribute('aria-label', fullBtn.title);
    }
    if (on) { root.classList.add('is-awake'); }
    /* الفيديو بيكمل شغّال بعد التبديل. */
    if (!state.hidden) {
      var p = video.play();
      if (p && p.catch) { p.catch(function () { }); }
    }
  }

  document.addEventListener('fullscreenchange', onFsChange);
  document.addEventListener('webkitfullscreenchange', onFsChange);

  /* السحب: بيبدأ بس لما الإصبع ينزل على الفيديو نفسه، وبيقف أول ما يترفع.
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

  function build() {
    root = document.createElement('div');
    root.className = 'fv';
    root.setAttribute('data-size', state.size);
    root.setAttribute('role', 'region');
    root.setAttribute('aria-label', 'فيديو خلفية عائم');

    stage = document.createElement('div');
    stage.className = 'fv__stage';

    video = document.createElement('video');
    video.className = 'fv__v';
    video.muted = true;
    video.defaultMuted = true;
    video.setAttribute('muted', '');
    video.setAttribute('playsinline', '');
    video.setAttribute('webkit-playsinline', '');
    video.setAttribute('disablepictureinpicture', '');
    video.setAttribute('tabindex', '-1');
    video.setAttribute('aria-hidden', 'true');
    video.loop = true;
    video.preload = 'metadata';

    poster = document.createElement('img');
    poster.className = 'fv__poster is-on';
    poster.alt = '';
    poster.setAttribute('aria-hidden', 'true');
    poster.decoding = 'async';

    bar = document.createElement('div');
    bar.className = 'fv__bar';

    shrinkBtn = mkBtn('−', 'أصغر');
    growBtn = mkBtn('+', 'أكبر');
    hideBtn = mkBtn('✕', 'إخفاء الفيديو');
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

    stage.appendChild(video);
    stage.appendChild(poster);
    stage.appendChild(bar);
    root.appendChild(stage);

    stage.addEventListener('pointerdown', onDown);
    stage.addEventListener('pointermove', onMove);
    stage.addEventListener('pointerenter', wake);
    stage.addEventListener('pointermove', wake);

    handle = document.createElement('button');
    handle.type = 'button';
    handle.className = 'fv-handle';
    handle.setAttribute('aria-label', 'إظهار فيديو الخلفية');
    handle.innerHTML = '<span aria-hidden="true">▶</span>';
    handle.addEventListener('click', function () {
      state.seenReading = true;
      setHidden(false);
      wake();
    });

    video.addEventListener('canplay', fadePosterOut);
    video.addEventListener('playing', fadePosterOut);

    document.body.appendChild(root);
    document.body.appendChild(handle);

    applySize();
    setClip(last.clip && POOL.indexOf(last.clip) >= 0 ? last.clip : (state.clip && POOL.indexOf(state.clip) >= 0 ? state.clip : pick(null)));

    /* نكمّل من نفس اللقطة تقريبًا لو الصفحة اللي قبلها كانت شغّالة. */
    if (last.t > 0.5 && last.clip === current) {
      var seek = function () {
        try { if (video.duration && last.t < video.duration - 0.4) { video.currentTime = last.t; } } catch (e) { }
        video.removeEventListener('loadedmetadata', seek);
      };
      video.addEventListener('loadedmetadata', seek);
    }

    applyPlace();
    setHidden(startHidden);
    scheduleRotate();
    wake();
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

  function saveSession() {
    try {
      write(SESSION, { clip: current, t: video.currentTime || 0 }, window.sessionStorage);
    } catch (e) { }
  }

  document.addEventListener('visibilitychange', function () {
    if (!root) { return; }
    if (document.hidden) {
      try { video.pause(); } catch (e) { }
      saveSession();
    } else if (!state.hidden) {
      var p = video.play();
      if (p && p.catch) { p.catch(function () { }); }
    }
  });

  window.addEventListener('pagehide', saveSession);
  window.addEventListener('resize', function () { if (state.x != null) { applyPlace(); } });

  /* فحص داخلي مؤقت: ?fvselftest=1 يبعت أحداث المؤشّر الحقيقية ويقيس النتيجة. */
  function selfTest() {
    var res = { size0: state.size };
    function W() { return root.offsetWidth; }
    function L() { var r = root.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top)]; }
    function pev(el, type, x, y) {
      el.dispatchEvent(new PointerEvent(type, {
        bubbles: true, cancelable: true, clientX: x, clientY: y,
        pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0
      }));
    }
    function tap(el) {
      var r = el.getBoundingClientRect();
      var x = r.left + r.width / 2, y = r.top + r.height / 2;
      pev(el, 'pointerdown', x, y);
      pev(el, 'pointerup', x, y);
      el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: x, clientY: y }));
    }
    var steps = [];
    res.w0 = W();
    steps.push([function () { tap(growBtn); }, function () { res.w1 = W(); res.s1 = state.size; }]);
    steps.push([function () { tap(growBtn); }, function () { res.w2 = W(); res.s2 = state.size; }]);
    steps.push([function () { tap(shrinkBtn); }, function () {
      res.w3 = W(); res.s3 = state.size;
      res.attr3 = root.getAttribute('data-size');
      res.var3 = getComputedStyle(root).getPropertyValue('--fv-w').trim();
      res.inlineW = root.style.width || '(none)';
      res.computed = getComputedStyle(root).width;
    }]);
    steps.push([function () { }, function () { res.w3b = W(); res.attr3b = root.getAttribute('data-size'); }]);
    steps.push([function () {
      var sr = stage.getBoundingClientRect();
      res.before = L();
      pev(stage, 'pointermove', sr.left + 40, sr.top + 20);
      pev(stage, 'pointermove', sr.left + 120, sr.top + 80);
      res.hoverMoved = (L()[0] !== res.before[0] || L()[1] !== res.before[1]);
    }, function () { }]);
    steps.push([function () {
      var sr = stage.getBoundingClientRect();
      pev(stage, 'pointerdown', sr.left + 30, sr.top + 30);
      res.p1 = L();
      pev(window, 'pointermove', sr.left + 130, sr.top + 90);
      res.p2 = L();
      pev(window, 'pointerup', sr.left + 130, sr.top + 90);
      res.dragDx = res.p2[0] - res.p1[0];
      res.dragDy = res.p2[1] - res.p1[1];
    }, function () {
      var p3 = L();
      pev(window, 'pointermove', 40, 40);
      var p4 = L();
      res.movedAfterUp = (p3[0] !== p4[0] || p3[1] !== p4[1]);
      res.dragging = !!dragging;
      document.documentElement.setAttribute('data-fvtest', JSON.stringify(res));
    }]);

    var i = 0;
    function next() {
      if (i >= steps.length) { return; }
      var step = steps[i++];
      step[0]();
      window.setTimeout(function () { step[1](); next(); }, 1600);
    }
    next();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', build);
  } else {
    build();
  }
  if (/[?&]fvselftest=1/.test(location.search)) { window.setTimeout(selfTest, 600); }
})();
