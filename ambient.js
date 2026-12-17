/* خلفيات طبيعية متحركة خلف صفحات القراءة (/minshawi و/ayat).
   ---------------------------------------------------------------------
   الفيديوهات نفسها مش من تصميمنا: مقطوعة من مقاطع مجانية على Mixkit
   (رخصة Free Stock Video: استخدام تجاري بلا شرط إسناد)، ومقصورة على
   لوب قصير ٧ ثوانٍ ومضغوطة، وموجودة في media/ambient/.

   القواعد اللي بنمشي عليها:
   ١) عنصرين <video> بس في الصفحة، واحد ظاهر وواحد بيتحمّل بعده.
      المقطع اللي خرج من الشاشة بيتشال مصدره خالص، فمفيش أكتر من مقطعين
      في الذاكرة مهما كبرت المجموعة.
   ٢) التبديل كل ٣ دقايق بتلاشي هادي (١.٩ ثانية)، والبداية عشوائية في كل
      زيارة، ومش بتكرّر نفس المقطع اللي كان في الصفحة اللي قبلها.
   ٣) الزائر يقدر يثبّت نوع: مطر / نار / شلال، والاختيار بيتحفظ وبيوقف
      التبديل. «تلقائي» بيرجّع التبديل.
   ٤) التاب المخفي بيوقف التشغيل. ولو المستخدم طالب تقليل الحركة، بنعرض
      صورة ثابتة (البوستر) ومش بنشغّل فيديو ولا بنبدّل لوحدنا.
   ٥) مفيش صوت خالص: muted + playsinline، والفيديوهات من غير مسار صوت
      أصلًا.

   أدوات الفحص: ?amb=rain|fire|water|auto|<id> يثبّت المشهد، و?rot=ثواني
   بيغيّر مدة التبديل — الاتنين للفحص والتصوير بس، ومش بيتحفظوا.
   */
(function () {
  'use strict';

  var BASE = 'media/ambient/';

  /* المجموعة: ٥ مطر، ٤ شلال، ٥ نار. الترتيب هنا هو ترتيب التبديل. */
  var POOL = [
    { id: 'rain-01', cat: 'rain' },
    { id: 'water-01', cat: 'water' },
    { id: 'fire-01', cat: 'fire' },
    { id: 'rain-02', cat: 'rain' },
    { id: 'water-02', cat: 'water' },
    { id: 'rain-03', cat: 'rain' },
    { id: 'fire-02', cat: 'fire' },
    { id: 'water-03', cat: 'water' },
    { id: 'rain-04', cat: 'rain' },
    { id: 'fire-03', cat: 'fire' },
    { id: 'water-04', cat: 'water' },
    { id: 'rain-05', cat: 'rain' },
    { id: 'fire-04', cat: 'fire' },
    { id: 'fire-05', cat: 'fire' }
  ];

  var CAT_KEY = 'binyan.ambient.cat';
  var LAST_KEY = 'binyan.ambient.last';
  var ROTATE_MS = 180000;
  var PRELOAD_MS = 15000;
  var FADE_MS = 1900;

  var CATS = { auto: 1, rain: 1, fire: 1, water: 1 };

  var params = {};
  (location.search || '').replace(/^\?/, '').split('&').forEach(function (pair) {
    if (!pair) { return; }
    var i = pair.indexOf('=');
    var k = decodeURIComponent(i < 0 ? pair : pair.slice(0, i));
    params[k] = i < 0 ? '' : decodeURIComponent(pair.slice(i + 1));
  });

  var forced = params.amb || '';
  var rotSec = parseInt(params.rot, 10);
  var ROTATE = rotSec > 0 ? rotSec * 1000 : ROTATE_MS;

  function byId(id) {
    for (var i = 0; i < POOL.length; i++) { if (POOL[i].id === id) { return POOL[i]; } }
    return null;
  }

  var cat = 'auto';
  if (forced && byId(forced)) { cat = byId(forced).cat; }
  else if (forced && CATS[forced]) { cat = forced; }
  else {
    try { var saved = localStorage.getItem(CAT_KEY); if (saved && CATS[saved]) { cat = saved; } } catch (e) { }
  }

  var reduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

  var layer = null;
  var vids = [];
  var still = null;
  var on = 0;           /* الـ video الظاهر دلوقتي */
  var current = null;   /* المقطع الظاهر */
  var nextClip = null;  /* المقطع الجاي، بيتحمّل قبل معاده */
  var rotateTimer = 0;
  var preloadTimer = 0;
  var pending = 0;      /* رقم التبديل الحالي، عشان نلغي اللي قبله */
  var started = false;

  function save(key, value, store) {
    try { (store || window.localStorage).setItem(key, value); } catch (e) { }
  }
  function load(key, store) {
    try { return (store || window.sessionStorage).getItem(key); } catch (e) { return null; }
  }

  function poolFor(kind) {
    if (kind === 'auto') { return POOL.slice(); }
    return POOL.filter(function (c) { return c.cat === kind; });
  }

  function pick(kind, avoid) {
    var list = poolFor(kind);
    if (!list.length) { list = POOL.slice(); }
    var candidates = list.filter(function (c) { return c.id !== avoid; });
    if (!candidates.length) { candidates = list; }
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  /* المقطع الأول: عشوائي، ومش نفس اللي كان في الصفحة اللي قبلها في نفس الجلسة. */
  function pickFirst(kind) {
    var last = load(LAST_KEY);
    if (forced && byId(forced)) { return byId(forced); }
    return pick(kind, last);
  }

  function makeVideo() {
    var v = document.createElement('video');
    v.className = 'ambient__v';
    v.muted = true;
    v.defaultMuted = true;
    v.setAttribute('muted', '');
    v.setAttribute('playsinline', '');
    v.setAttribute('webkit-playsinline', '');
    v.setAttribute('disablepictureinpicture', '');
    v.setAttribute('preload', 'none');
    v.setAttribute('tabindex', '-1');
    v.setAttribute('aria-hidden', 'true');
    v.loop = true;
    return v;
  }

  function setClip(v, clip) {
    while (v.firstChild) { v.removeChild(v.firstChild); }
    v.setAttribute('poster', BASE + clip.id + '.jpg');
    v.setAttribute('data-clip', clip.id);
    var webm = document.createElement('source');
    webm.src = BASE + clip.id + '.webm';
    webm.type = 'video/webm';
    var mp4 = document.createElement('source');
    mp4.src = BASE + clip.id + '.mp4';
    mp4.type = 'video/mp4';
    v.appendChild(webm);
    v.appendChild(mp4);
    v.load();
  }

  function unload(v) {
    while (v.firstChild) { v.removeChild(v.firstChild); }
    v.removeAttribute('poster');
    v.removeAttribute('data-clip');
    try { v.load(); } catch (e) { }
  }

  function play(v) {
    var p;
    try { p = v.play(); } catch (e) { return; }
    if (p && p.catch) {
      p.catch(function () {
        /* المنع بيدخل هنا: بنسيب البوستر ظاهر بدل شاشة سودا. */
        v.setAttribute('data-blocked', '1');
      });
    }
  }

  function show(index) {
    for (var i = 0; i < vids.length; i++) {
      vids[i].classList.toggle('is-on', i === index);
    }
    on = index;
  }

  function crossfadeTo(clip, token) {
    if (token !== pending) { return; }
    var incoming = vids[1 - on];
    if (incoming.getAttribute('data-clip') !== clip.id) { setClip(incoming, clip); }
    var go = function () {
      if (token !== pending) { return; }
      current = clip;
      save(LAST_KEY, clip.id);
      if (reduce.matches) {
        if (still) { still.src = BASE + clip.id + '.jpg'; still.classList.add('is-on'); }
        return;
      }
      play(incoming);
      show(1 - on);
      var outgoing = vids[1 - on];
      window.setTimeout(function () {
        if (token === pending && outgoing !== vids[on]) { unload(outgoing); }
      }, FADE_MS + 400);
      schedulePreload(token);
    };
    if (incoming.readyState >= 2) { go(); return; }
    var done = false;
    var once = function () { if (done) { return; } done = true; incoming.removeEventListener('canplay', once); go(); };
    incoming.addEventListener('canplay', once);
    window.setTimeout(function () { if (!done && incoming.readyState >= 2) { once(); } }, 6000);
  }

  /* المقطع الجاي بيتحمّل قبل ميعاده بـ١٥ ثانية، فمفيش انتظار وقت التبديل. */
  function schedulePreload(token) {
    window.clearTimeout(preloadTimer);
    if (reduce.matches || !ROTATE) { return; }
    preloadTimer = window.setTimeout(function () {
      if (token !== pending) { return; }
      nextClip = pick(cat, current ? current.id : '');
      var idle = vids[1 - on];
      if (idle.getAttribute('data-clip') !== nextClip.id) { setClip(idle, nextClip); }
    }, Math.max(2000, ROTATE - PRELOAD_MS));
  }

  function scheduleRotate(token) {
    window.clearTimeout(rotateTimer);
    if (reduce.matches || !ROTATE) { return; }
    rotateTimer = window.setTimeout(function () {
      if (token !== pending) { return; }
      rotate();
    }, ROTATE);
  }

  function rotate() {
    pending++;
    var token = pending;
    var clip = nextClip && nextClip.id !== (current && current.id) ? nextClip : pick(cat, current ? current.id : '');
    nextClip = null;
    crossfadeTo(clip, token);
    scheduleRotate(token);
  }

  function applyCat(kind, fromUser) {
    cat = CATS[kind] ? kind : 'auto';
    if (fromUser) { save(CAT_KEY, cat); }
    nextClip = null;
    pending++;
    var token = pending;
    var clip = pick(cat, current ? current.id : '');
    if (!current) {
      /* أول تشغيل: المقطع اللي اتختار عشوائي أصلًا. */
      clip = current || clip;
    }
    crossfadeTo(clip, token);
    scheduleRotate(token);
    syncSwitch();
  }

  function syncSwitch() {
    if (!switchEl) { return; }
    var btns = switchEl.querySelectorAll('[data-amb]');
    for (var i = 0; i < btns.length; i++) {
      var isOn = btns[i].getAttribute('data-amb') === cat;
      btns[i].setAttribute('aria-pressed', isOn ? 'true' : 'false');
      btns[i].classList.toggle('is-on', isOn);
    }
  }

  var switchEl = null;

  function buildSwitch() {
    var el = document.createElement('div');
    el.className = 'ambient-switch';
    el.setAttribute('role', 'group');
    el.setAttribute('aria-label', 'خلفية الصفحة');
    var items = [
      ['auto', 'تلقائي'],
      ['rain', 'مطر'],
      ['fire', 'نار'],
      ['water', 'شلال']
    ];
    items.forEach(function (item) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'ambient-switch__btn';
      b.setAttribute('data-amb', item[0]);
      b.textContent = item[1];
      b.addEventListener('click', function () { applyCat(item[0], true); });
      el.appendChild(b);
    });
    document.body.appendChild(el);
    switchEl = el;
    syncSwitch();
  }

  function build() {
    layer = document.createElement('div');
    layer.className = 'ambient';
    layer.setAttribute('aria-hidden', 'true');

    for (var i = 0; i < 2; i++) {
      var v = makeVideo();
      layer.appendChild(v);
      vids.push(v);
    }

    var veil = document.createElement('div');
    veil.className = 'ambient__veil';
    layer.appendChild(veil);

    if (reduce.matches) {
      still = document.createElement('img');
      still.className = 'ambient__still';
      still.alt = '';
      still.setAttribute('aria-hidden', 'true');
      layer.insertBefore(still, veil);
    }

    document.body.appendChild(layer);
    document.body.classList.add('has-ambient');
  }

  function start() {
    if (started) { return; }
    started = true;
    build();
    buildSwitch();
    var first = pickFirst(cat);
    current = first;
    save(LAST_KEY, first.id);
    if (reduce.matches) {
      still.src = BASE + first.id + '.jpg';
      still.classList.add('is-on');
      return;
    }
    setClip(vids[on], first);
    play(vids[on]);
    show(on);
    pending++;
    scheduleRotate(pending);
    schedulePreload(pending);
  }

  document.addEventListener('visibilitychange', function () {
    if (!started) { return; }
    if (document.hidden) {
      for (var i = 0; i < vids.length; i++) { try { vids[i].pause(); } catch (e) { } }
      window.clearTimeout(rotateTimer);
      window.clearTimeout(preloadTimer);
    } else if (!reduce.matches) {
      play(vids[on]);
      pending++;
      scheduleRotate(pending);
      schedulePreload(pending);
    }
  });

  if (reduce.addEventListener) {
    reduce.addEventListener('change', function () {
      if (!started) { return; }
      if (reduce.matches) {
        window.clearTimeout(rotateTimer);
        window.clearTimeout(preloadTimer);
        for (var i = 0; i < vids.length; i++) { try { vids[i].pause(); } catch (e) { } }
        if (!still) {
          still = document.createElement('img');
          still.className = 'ambient__still';
          still.alt = '';
          layer.insertBefore(still, layer.querySelector('.ambient__veil'));
        }
        if (current) { still.src = BASE + current.id + '.jpg'; still.classList.add('is-on'); }
      } else if (still) {
        still.classList.remove('is-on');
        play(vids[on]);
        pending++;
        scheduleRotate(pending);
        schedulePreload(pending);
      }
    });
  }

  if (document.body) { start(); }
  else { document.addEventListener('DOMContentLoaded', start); }

  /* مقبض الفحص: المشهد الحالي، والتبديل اليدوي، وتغيير النوع. */
  window.__ambient = {
    info: function () {
      return {
        cat: cat,
        clip: current ? current.id : null,
        playing: vids.map(function (v) { return { clip: v.getAttribute('data-clip'), on: v.classList.contains('is-on'), t: v.currentTime, paused: v.paused, ready: v.readyState, blocked: v.getAttribute('data-blocked') }; }),
        still: !!still && still.classList.contains('is-on'),
        rotateMs: ROTATE,
        pool: POOL.length
      };
    },
    rotate: rotate,
    set: function (kind) { applyCat(kind, true); }
  };
})();
