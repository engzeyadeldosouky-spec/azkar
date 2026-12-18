/* عدّاد بنيان — يسجّل فتح الصفحات وتشغيل الدروس.
   لا يعمل إلا على نسخة Cloudflare (binyan.pages.dev)، فلا يجمع شيئًا من نسخة GitHub ولا من التطبيق. */
(function () {
  'use strict';

  /* الموقع وحده: binyan.pages.dev أو نطاق معاينة تحته. نسخة GitHub Pages تخرج
     من هنا قبل أي طلب، فما بتبعتش ولا بتطلّع خطأ في وحدة التحكم. */
  var host = location.hostname || '';
  if (!/(^|\.)binyan\.pages\.dev$/i.test(host)) { return; }

  var EP = 'https://binyan-analytics.engzeyadeldosouky-f17.workers.dev/e';
  /* توكن مشترك مع العامل. مكتوب في الملف ده، فهو مش سرّ: الغرض منه إن العامل
     يرفض أي طلب ما جاش من track.js نفسه (سكانر أو سطر أوامر)، فوق شرط الأصل
     اللي العامل بيتحقّق منه. */
  var TOKEN = '7bf2e86f24993156b547f18324edd19c';
  var vid = '';
  try {
    vid = localStorage.getItem('bn_vid') || '';
    if (!vid) {
      vid = Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
      localStorage.setItem('bn_vid', vid);
    }
  } catch (e) { vid = ''; }
  if (!vid) { return; }

  function pageName() {
    var p = location.pathname || '/';
    p = p.replace(/index\.html?$/i, '');
    p = p.replace(/\.html?$/i, '');
    if (p.length > 1) { p = p.replace(/\/+$/, ''); }
    return p || '/';
  }

  function refHost() {
    try { return document.referrer ? (new URL(document.referrer).hostname || '') : ''; } catch (e) { return ''; }
  }

  function txt(sel) {
    try {
      var el = document.querySelector(sel);
      return el && el.textContent ? el.textContent.trim().slice(0, 160) : '';
    } catch (e) { return ''; }
  }

  /* مواصفات ثابتة للجهاز (مش بصمة): عائلة نظام التشغيل، مقاس الشاشة
     الفيزيائي مرتب (فالدوران ما يغيّرش حاجة)، والمنطقة الزمنية. الخادم
     بيهاشها مع العنوان، فمتصفحين على نفس الجهاز = نفس الرقم. */
  function osFamily() {
    var p = '';
    try { p = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || ''; } catch (e) { p = ''; }
    var v = String(p).toLowerCase();
    if (v.indexOf('android') >= 0) { return 'android'; }
    if (v.indexOf('iphone') >= 0 || v.indexOf('ipad') >= 0 || v.indexOf('ipod') >= 0) { return 'ios'; }
    if (v.indexOf('win') >= 0) { return 'win'; }
    if (v.indexOf('mac') >= 0) { return 'mac'; }
    if (v.indexOf('linux') >= 0 || v.indexOf('x11') >= 0) { return 'linux'; }
    return v.slice(0, 12);
  }
  function screenKey() {
    try {
      var w = Math.round(window.screen.width), h = Math.round(window.screen.height);
      return Math.min(w, h) + 'x' + Math.max(w, h);
    } catch (e) { return ''; }
  }
  function tzKey() {
    try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { return ''; }
  }
  var DEV = { o: osFamily(), s: screenKey(), z: tzKey() };

  /* الموضع اللي الزائر إداه بنفسه لمواقيت الصلاة أو القبلة (لو إداه). ما
     بنسألش حد عن موقعه عشان الإحصاءات؛ بنقرا اللي محفوظ أصلًا، وبنقرّبه
     لكيلومتر (رقمين عشريين) قبل ما يتبعت. */
  function placeFix() {
    var keys = ['salah.place.v1', 'qibla.place.v1'];
    for (var i = 0; i < keys.length; i++) {
      try {
        var raw = window.localStorage.getItem(keys[i]);
        if (!raw) { continue; }
        var p = JSON.parse(raw);
        if (!p || typeof p.lat !== 'number' || typeof p.lon !== 'number') { continue; }
        if (p.kind !== 'geo' && p.kind !== 'manual') { continue; }
        return { la: p.lat.toFixed(2), lo: p.lon.toFixed(2) };
      } catch (e) { /* تجاهل */ }
    }
    return null;
  }
  var FIX = placeFix();

  function send(payload) {
    try {
      payload.o = DEV.o; payload.s = DEV.s; payload.z = DEV.z;
      if (FIX) { payload.la = FIX.la; payload.lo = FIX.lo; }
    } catch (e) { /* تجاهل */ }
    try {
      var body = JSON.stringify(payload);
      if (navigator.sendBeacon && navigator.sendBeacon(EP, body)) { return; }
      if (window.fetch) {
        fetch(EP, { method: 'POST', body: body, keepalive: true, mode: 'cors', headers: { 'Content-Type': 'text/plain;charset=UTF-8' } });
      }
    } catch (e) { /* لا نعطّل الصفحة بسبب العدّاد */ }
  }

  /* فتح الصفحة */
  send({ t: 'page', p: pageName(), r: refHost(), v: vid, k: TOKEN });

  /* تشغيل الصوت */
  var lastTitle = '';
  var lastAt = 0;

  function labelFor(el) {
    var title = txt('#lp-title') || txt('.lp__title') || txt('#np-title');
    var course = txt('#lp-course') || txt('.lp__course') || txt('#np-tag');
    if (!title) {
      var q = txt('#tl-name');
      if (q) { title = 'تلاوة: ' + q; }
    }
    if (!title) {
      var src = '';
      try { src = el.currentSrc || el.src || ''; } catch (e) { src = ''; }
      if (src && src.indexOf('data:') !== 0 && src.indexOf('blob:') !== 0) {
        try {
          var name = decodeURIComponent(src.split('?')[0].split('#')[0].split('/').pop() || '');
          if (name) { title = name.slice(0, 120); }
        } catch (e) { /* تجاهل */ }
      }
    }
    return { title: title, course: course };
  }

  function reportPlay(el) {
    if (!el || !el.tagName) { return; }
    var tag = el.tagName.toUpperCase();
    if (tag !== 'AUDIO' && tag !== 'VIDEO') { return; }
    /* ننتظر لحظة صغيرة حتى يكون عنوان الدرس قد ظهر في المشغّل، ونتأكد أن التشغيل بدأ فعلًا */
    setTimeout(function () {
      try {
        if (el.paused && !el.ended) { return; }
        var info = labelFor(el);
        if (!info.title) { return; }
        var now = Date.now();
        if (info.title === lastTitle && now - lastAt < 5000) { return; }
        lastTitle = info.title;
        lastAt = now;
        send({ t: 'play', p: pageName(), l: info.title, c: info.course, v: vid, k: TOKEN });
      } catch (e) { /* تجاهل */ }
    }, 400);
  }

  try {
    var proto = window.HTMLMediaElement && window.HTMLMediaElement.prototype;
    if (proto && typeof proto.play === 'function') {
      var orig = proto.play;
      proto.play = function () {
        try { reportPlay(this); } catch (e) { /* تجاهل */ }
        return orig.apply(this, arguments);
      };
    }
  } catch (e) { /* تجاهل */ }

  document.addEventListener('play', function (ev) {
    try { reportPlay(ev.target); } catch (e) { /* تجاهل */ }
  }, true);

  /* نبضة كل ٤٥ ثانية والصفحة ظاهرة، فلوحة الإدارة تعرف الجهاز نشط ولا لأ.
     لما التاب يتقفل أو يتخبّى النبض بيقف، والخادم بيعتبر الجهاز مش نشط بعد
     دقيقتين سكون من غير ما حد يعمل حاجة. */
  var beat = null;
  function ping() { send({ t: 'ping', p: pageName(), v: vid, k: TOKEN }); }
  function startBeat() {
    if (beat) { return; }
    beat = setInterval(function () {
      if (document.visibilityState === 'visible') { ping(); }
    }, 45000);
  }
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') { ping(); startBeat(); }
    else if (beat) { clearInterval(beat); beat = null; }
  });
  startBeat();
})();
