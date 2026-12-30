/* المشغل العايم — شريط رفيع فوق الشريط السفلي.
   بيظهر لكل زائر (مش مربوط بالتشغيل)، بيبدّل صورة/مقطع كل ٣ دقايق،
   بيتسحب، وبيعرف مقاسه ومكانه وهل مخفي من غير ما يحتاج تسجيل. */
(function () {
  'use strict';

  var BASE = 'media/scenes/';
  var ITEMS = [
    { id: 'rain-01', type: 'img' },
    { id: 'rain-02', type: 'img' },
    { id: 'rain-03', type: 'img' },
    { id: 'rain-04', type: 'img' },
    { id: 'rain-05', type: 'img' },
    { id: 'water-01', type: 'img' },
    { id: 'water-02', type: 'img' },
    { id: 'water-03', type: 'img' },
    { id: 'water-04', type: 'img' },
    { id: 'water-05', type: 'img' },
    { id: 'khaer-01', type: 'vid' },
    { id: 'leaf-01', type: 'vid' }
  ];
  var ROTATE = 180000;           /* كل ٣ دقايق */
  var KEY = 'binyan.fv';
  var SIZES = ['sm', 'md', 'lg'];
  var reduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false;

  function read() {
    try {
      var raw = window.localStorage.getItem(KEY);
      var v = raw ? JSON.parse(raw) : null;
      return (v && typeof v === 'object') ? v : {};
    } catch (e) { return {}; }
  }
  function write() {
    try { window.localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { }
  }

  var state = read();
  if (SIZES.indexOf(state.size) < 0) { state.size = 'md'; }
  state.hidden = !!state.hidden;
  if (typeof state.idx !== 'number' || state.idx < 0 || state.idx >= ITEMS.length) { state.idx = 0; }
  if (typeof state.x !== 'number') { state.x = null; }
  if (typeof state.y !== 'number') { state.y = null; }

  var root, thumb, media, title, count, handle, btnMinus, btnPlus, btnFull, btnHide;
  var rotateTimer = 0, tickTimer = 0, nextAt = 0, drag = null, moved = false;

  var AR = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  function ar(n) {
    return String(n).replace(/[0-9]/g, function (d) { return AR[+d]; });
  }
  function fmt(ms) {
    var s = Math.max(0, Math.round(ms / 1000));
    var m = Math.floor(s / 60);
    var r = s % 60;
    return ar(m) + ':' + ar(r < 10 ? '0' + r : r);
  }

  function label() {
    var it = ITEMS[state.idx];
    return (it.type === 'vid' ? 'مقطع ' : 'صورة ') + ar(state.idx + 1) + ' من ' + ar(ITEMS.length);
  }

  function paintCount() {
    if (!count) { return; }
    count.textContent = label() + ' · بعد ' + fmt(nextAt - Date.now());
  }

  function renderMedia() {
    var it = ITEMS[state.idx];
    while (thumb.firstChild) { thumb.removeChild(thumb.firstChild); }
    if (it.type === 'vid') {
      var v = document.createElement('video');
      v.muted = true; v.loop = true; v.playsInline = true;
      v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
      v.setAttribute('poster', BASE + it.id + '.jpg');
      var s1 = document.createElement('source'); s1.src = BASE + it.id + '.webm'; s1.type = 'video/webm';
      var s2 = document.createElement('source'); s2.src = BASE + it.id + '.mp4'; s2.type = 'video/mp4';
      v.appendChild(s1); v.appendChild(s2);
      thumb.appendChild(v);
      media = v;
      var p = v.play(); if (p && p.catch) { p.catch(function () { }); }
    } else {
      var img = document.createElement('img');
      img.src = BASE + it.id + '.webp';
      img.alt = '';
      thumb.appendChild(img);
      media = img;
    }
  }

  function next(step) {
    state.idx = (state.idx + (step || 1)) % ITEMS.length;
    write();
    renderMedia();
    nextAt = Date.now() + ROTATE;
    paintCount();
  }

  function applySize() {
    root.setAttribute('data-size', state.size);
    btnMinus.disabled = state.size === 'sm';
    btnPlus.disabled = state.size === 'lg';
  }

  function place() {
    if (state.x == null || state.y == null) { return; }
    var r = root.getBoundingClientRect();
    var x = Math.min(Math.max(6, state.x), Math.max(6, window.innerWidth - r.width - 6));
    var y = Math.min(Math.max(6, state.y), Math.max(6, window.innerHeight - r.height - 6));
    root.style.insetInlineStart = 'auto';
    root.style.insetInlineEnd = 'auto';
    root.style.left = x + 'px';
    root.style.top = y + 'px';
    root.style.bottom = 'auto';
    root.style.right = 'auto';
  }

  function applyVisibility() {
    root.classList.toggle('is-gone', !!state.hidden);
    handle.classList.toggle('is-on', !!state.hidden);
    if (state.hidden) { stopClips(); }
  }

  function stopClips() {
    var v = thumb.querySelector('video');
    if (v && !v.paused) { try { v.pause(); } catch (e) { } }
  }

  function setHidden(h) {
    state.hidden = !!h;
    write();
    applyVisibility();
  }

  function isFull() { return document.fullscreenElement === root || document.webkitFullscreenElement === root; }
  function exitFull() {
    var fn = document.exitFullscreen || document.webkitExitFullscreen;
    if (fn) { try { fn.call(document).catch(function () { }); } catch (e) { } }
  }
  function toggleFull() {
    if (isFull()) { exitFull(); return; }
    var fn = root.requestFullscreen || root.webkitRequestFullscreen;
    if (fn) { try { var r = fn.call(root); if (r && r.catch) { r.catch(function () { }); } } catch (e) { } }
  }

  function onDown(ev) {
    if (ev.target.closest && ev.target.closest('.fvb__btn')) { return; }
    if (isFull()) { return; }
    var r = root.getBoundingClientRect();
    drag = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, left: r.left, top: r.top };
    moved = false;
    root.classList.add('is-dragging');
    if (root.setPointerCapture) { try { root.setPointerCapture(ev.pointerId); } catch (e) { } }
  }

  function onMove(ev) {
    if (!drag || ev.pointerId !== drag.id) { return; }
    var dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) { moved = true; }
    var r = root.getBoundingClientRect();
    var x = Math.min(Math.max(6, drag.left + dx), Math.max(6, window.innerWidth - r.width - 6));
    var y = Math.min(Math.max(6, drag.top + dy), Math.max(6, window.innerHeight - r.height - 6));
    root.style.insetInlineStart = 'auto';
    root.style.insetInlineEnd = 'auto';
    root.style.left = x + 'px';
    root.style.top = y + 'px';
    root.style.bottom = 'auto';
    root.style.right = 'auto';
    ev.preventDefault();
  }

  function onUp(ev) {
    if (!drag || ev.pointerId !== drag.id) { return; }
    var r = root.getBoundingClientRect();
    state.x = Math.round(r.left);
    state.y = Math.round(r.top);
    write();
    drag = null;
    root.classList.remove('is-dragging');
    if (!moved) { toggleFull(); }
  }

  function mount() {
    root = document.createElement('div');
    root.className = 'fvb';
    root.setAttribute('role', 'complementary');
    root.setAttribute('aria-label', 'مشغل بنيان العايم');

    thumb = document.createElement('div');
    thumb.className = 'fvb__thumb';

    var meta = document.createElement('div');
    meta.className = 'fvb__meta';
    title = document.createElement('span');
    title.className = 'fvb__title';
    title.textContent = 'ورقة بنيان';
    count = document.createElement('span');
    count.className = 'fvb__count';
    meta.appendChild(title);
    meta.appendChild(count);

    var ctl = document.createElement('div');
    ctl.className = 'fvb__ctl';
    btnMinus = mkBtn('−', 'تصغير', function () { step(-1); });
    btnPlus = mkBtn('+', 'تكبير', function () { step(1); });
    btnFull = mkBtn('⤢', 'ملء الشاشة', toggleFull);
    btnHide = mkBtn('✕', 'إخفاء', function () { setHidden(true); });
    ctl.appendChild(btnMinus);
    ctl.appendChild(btnPlus);
    ctl.appendChild(btnFull);
    ctl.appendChild(btnHide);

    root.appendChild(thumb);
    root.appendChild(meta);
    root.appendChild(ctl);

    handle = document.createElement('button');
    handle.type = 'button';
    handle.className = 'fvb-handle';
    handle.setAttribute('aria-label', 'إظهار المشغل');
    handle.innerHTML = '<span aria-hidden="true">▣</span>';
    handle.addEventListener('click', function () { setHidden(false); });

    document.body.appendChild(root);
    document.body.appendChild(handle);

    root.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    /* احتياطي للماوس لو المتصفح ما بعتش pointer events */
    root.addEventListener('mousedown', function (ev) {
      if (ev.pointerType !== undefined) { return; }
      onDown({ target: ev.target, pointerId: 'm', clientX: ev.clientX, clientY: ev.clientY, preventDefault: function () { ev.preventDefault(); } });
    });
    window.addEventListener('mousemove', function (ev) {
      if (!drag || drag.id !== 'm') { return; }
      onMove({ pointerId: 'm', clientX: ev.clientX, clientY: ev.clientY, preventDefault: function () { ev.preventDefault(); } });
    });
    window.addEventListener('mouseup', function (ev) {
      if (!drag || drag.id !== 'm') { return; }
      onUp({ pointerId: 'm' });
    });
    window.addEventListener('resize', function () { if (state.x != null) { place(); } });

    function step(dir) {
      var i = SIZES.indexOf(state.size) + dir;
      if (i < 0 || i >= SIZES.length) { return; }
      state.size = SIZES[i];
      write();
      applySize();
      if (state.x != null) { place(); }
    }
  }

  function mkBtn(txt, label, fn) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'fvb__btn';
    b.textContent = txt;
    b.setAttribute('aria-label', label);
    b.addEventListener('click', function (ev) { ev.stopPropagation(); fn(); });
    return b;
  }

  function start() {
    mount();
    applySize();
    renderMedia();
    if (state.x != null) { place(); }
    applyVisibility();
    nextAt = Date.now() + ROTATE;
    paintCount();
    rotateTimer = window.setInterval(function () { if (!state.hidden) { next(1); } }, ROTATE);
    tickTimer = window.setInterval(function () {
      if (state.hidden) { return; }
      if (nextAt - Date.now() <= 0) { next(1); return; }
      paintCount();
    }, 1000);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { stopClips(); }
      else if (!state.hidden) { var v = thumb.querySelector('video'); if (v) { var p = v.play(); if (p && p.catch) { p.catch(function () { }); } } }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
