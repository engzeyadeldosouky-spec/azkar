/* تنقّل داخل الموقع من غير إعادة تحميل الصفحة، عشان الصوت (الإذاعة والتلاوة)
   يفضل شغّال وانت بتتنقّل.

   الفكرة:
   - شريط الإذاعة وعنصر الصوت بتاعه بيتنقلوا لـ«صدفة» (shell) بره <body>،
     فاستبدال محتوى الصفحة ما بيلمسهمش.
   - عند التنقّل: بنوقّف أي صوت تابع للصفحة القديمة (عشان ما يشتغلش اتنين)،
     بنبدّل محتوى <body>، وبنعيد تشغيل سكربتات الصفحة الجديدة بالترتيب.
   - الهاش والرجوع/التقدّم والتمرير بيتحفظوا زي المتصفح العادي.
   - أي فشل في أي خطوة بيرجع لتنقّل عادي (location.assign)، فمفيش صفحة بتقع.
   - المفتاح: localStorage['bunyan.spa'] = 'off' بيقفل الميزة ويرجّع الموقع
     لطريقة التنقّل القديمة. */
(function () {
  'use strict';

  if (window.__bunyanSpa) { return; }
  window.__bunyanSpa = true;

  /* المفتاح: التنقّل من غير إعادة تحميل مقفول افتراضيًّا (٣٠ ديسمبر ٢٠٢٦).
     سببه إن بعض الصفحات (المنشاوي) بتتكسر لما تتزار بالتنقّل بعد صفحة تانية،
     فالأمان إن الموقع يفضل على التحميل العادي لحد ما كل صفحة تتنقل.
     للتجربة: localStorage['bunyan.spa']='on' في المتصفح. */
  var FLAG_KEY = 'bunyan.spa';
  function flagOff() {
    try { return window.localStorage.getItem(FLAG_KEY) !== 'on'; } catch (e) { return true; }
  }
  if (flagOff()) { return; }

  var SCROLL_KEY = 'bunyan.spa.scroll';
  var SHELL_ID = 'bunyan-audio-shell';
  var shell = null;
  var busy = false;
  var carriedAudio = null;   /* عنصر صوت الصفحة اللي بيكمّل شغله (التلاوة) */

  /* ---------- الصدفة: شريط الإذاعة + الصوت المشترك ---------- */
  function ensureShell() {
    if (shell) { return shell; }
    shell = document.getElementById(SHELL_ID);
    if (!shell) {
      shell = document.createElement('div');
      shell.id = SHELL_ID;
      document.documentElement.appendChild(shell);
    }
    var strip = document.querySelector('[data-radio="strip"]');
    if (strip && strip.parentNode !== shell) { shell.appendChild(strip); }
    return shell;
  }

  /* عناصر الصوت التابعة للصفحة (التلاوة مثلًا) بتتوقف قبل تبديل المحتوى.
     الصوت المشترك بتاع الإذاعة جوه الصدفة فمش بيتلمس. */
  function carryPageAudio() {
    var list = document.querySelectorAll('audio');
    for (var i = 0; i < list.length; i++) {
      var a = list[i];
      if (shell && shell.contains(a)) { continue; }
      try {
        if (!a.paused) {
          /* التلاوة الشغّالة بننقلها للصدفة، وبترجع لمكانها في الصفحة الجديدة */
          carriedAudio = a;
          shell.appendChild(a);
        }
      } catch (e) { }
    }
  }

  /* ---------- السكربتات ---------- */
  function runScript(src) {
    return new Promise(function (resolve) {
      var s = document.createElement('script');
      if (src.src) {
        s.src = src.src;
        if (src.defer) { s.defer = true; }
        if (src.type) { s.type = src.type; }
        s.onload = s.onerror = function () { resolve(); };
        document.body.appendChild(s);
      } else {
        s.textContent = src.text;
        document.body.appendChild(s);
        resolve();
      }
    });
  }

  /* سكربتات بتشتغل مرة واحدة في عمر الصفحة: لو أعدنا تشغيلها هتضاعف
     المستمعين أو تنشئ مشغّل صوت تاني. */
  var SKIP = {
    'spa.js': 1, 'radio.js': 1, 'tab-phase.js': 1, 'sw-register.js': 1,
    'insights.js': 1, 'boot-intro.js': 1, 'boot-route.js': 1
  };

  function scriptName(href) {
    var m = /\/([^/?#]+)$/.exec(href || '');
    return m ? m[1] : '';
  }

  /* الـ<head> بتاع الصفحة الجديدة: أوراق الأنماط اللي مش موجودة بتتضاف،
     واللي مش من الصفحة الجديدة (زي minshawi.css وانت رايح للرئيسية) بتتشال.
     من غير ده الصفحة بتظهر من غير تنسيق. */
  function syncHead(doc) {
    var keep = /(^|\/)radio\.css$/;
    var wanted = {};
    var links = doc.head.querySelectorAll('link[rel="stylesheet"]');
    for (var i = 0; i < links.length; i++) {
      var abs = new URL(links[i].getAttribute('href'), location.href).href;
      wanted[abs] = links[i];
    }
    var current = document.head.querySelectorAll('link[rel="stylesheet"]');
    for (var j = 0; j < current.length; j++) {
      var cur = new URL(current[j].getAttribute('href'), location.href).href;
      if (!wanted[cur] && !keep.test(cur)) { current[j].parentNode.removeChild(current[j]); }
    }
    var have = {};
    var now = document.head.querySelectorAll('link[rel="stylesheet"]');
    for (var k = 0; k < now.length; k++) { have[new URL(now[k].getAttribute('href'), location.href).href] = true; }
    for (var href in wanted) {
      if (!Object.prototype.hasOwnProperty.call(wanted, href)) { continue; }
      if (!have[href]) { document.head.appendChild(document.importNode(wanted[href], true)); }
    }
  }

  function collectScripts(doc) {
    var out = [];
    var list = doc.body.querySelectorAll('script');
    for (var i = 0; i < list.length; i++) {
      var s = list[i];
      var abs = s.getAttribute('src') ? new URL(s.getAttribute('src'), location.href).href : null;
      if (abs && SKIP[scriptName(abs)]) { s.parentNode.removeChild(s); continue; }
      out.push({ src: abs, defer: s.hasAttribute('defer'), type: s.getAttribute('type') || '', text: s.textContent });
      s.parentNode.removeChild(s);
    }
    return out;
  }

  function runAll(scripts) {
    return scripts.reduce(function (p, s) { return p.then(function () { return runScript(s); }); }, Promise.resolve());
  }

  /* ---------- التنقّل ---------- */
  function saveScroll() {
    try {
      var map = JSON.parse(sessionStorage.getItem(SCROLL_KEY) || '{}');
      map[location.pathname + location.search] = window.scrollY;
      sessionStorage.setItem(SCROLL_KEY, JSON.stringify(map));
    } catch (e) { }
  }

  function restoreScroll(url) {
    try {
      var map = JSON.parse(sessionStorage.getItem(SCROLL_KEY) || '{}');
      var y = map[url.pathname + url.search] || 0;
      window.scrollTo(0, y);
    } catch (e) { }
  }

  /* صفحات ما بتشتغلش بعد تبديل المحتوى: quran-cache.js بيحقن بيانات المصحف
     بـdocument.write، وده مستحيل بعد ما الصفحة تتحمّل. فبنروحلها بتحميل عادي. */
  var HARD = { '/quran.html': 1 };

  function navigate(url, push) {
    if (busy) { return; }
    if (HARD[url.pathname]) { window.location.assign(url.href); return; }
    busy = true;
    saveScroll();
    fetch(url.href, { credentials: 'same-origin' })
      .then(function (r) {
        if (!r.ok) { throw new Error('HTTP ' + r.status); }
        return r.text();
      })
      .then(function (html) {
        var doc = new DOMParser().parseFromString(html, 'text/html');
        if (!doc.body) { throw new Error('no body'); }
        syncHead(doc);
        /* شاشة الإنترو بتاعة الرئيسية بتظهر في التحميل البارد بس */
        var intro = doc.body.querySelector('#intro');
        if (intro) { intro.parentNode.removeChild(intro); }
        document.documentElement.classList.remove('intro-on');
        var scripts = collectScripts(doc);
        /* الشريط الحقيقي في الصدفة، فبنشيل النسخة اللي جوه الصفحة الجديدة */
        var dup = doc.body.querySelector('[data-radio="strip"]');
        if (dup) { dup.parentNode.removeChild(dup); }

        /* الصوت اللي بيكمّل شغله بيرجع لمكانه في الصفحة الجديدة (لو ليها مشغّل) */
        var slot = doc.body.querySelector('#mnsh-audio');
        if (slot) {
          if (carriedAudio) {
            slot.parentNode.replaceChild(document.importNode(carriedAudio, false), slot);
          }
        } else if (carriedAudio && carriedAudio.parentNode === shell) {
          /* صفحة مفيهاش مشغّل تلاوة: بنسيب الصوت شغّال في الصدفة */
        }

        document.dispatchEvent(new CustomEvent('bunyan:teardown'));
        carryPageAudio();

        if (push) { history.pushState({ spa: true }, '', url.href); }
        document.body.innerHTML = doc.body.innerHTML;
        document.body.className = doc.body.className;
        /* العنوان: بنستبدل عنصر <title> نفسه مش النص بس، لأن i18n بيرجع
           يكتب العنوان من data-i18n اللي على العنصر القديم. */
        var oldTitle = document.head.querySelector('title');
        var newTitle = doc.head.querySelector('title');
        if (newTitle) {
          if (oldTitle) { oldTitle.parentNode.replaceChild(document.importNode(newTitle, true), oldTitle); }
          else { document.head.appendChild(document.importNode(newTitle, true)); }
        } else if (oldTitle) {
          oldTitle.textContent = doc.title;
        }
        document.title = doc.title;
        document.documentElement.setAttribute('lang', doc.documentElement.getAttribute('lang') || 'ar');
        document.documentElement.setAttribute('dir', doc.documentElement.getAttribute('dir') || 'rtl');

        ensureShell();
        if (shell) { document.body.classList.add('has-radio'); }

        if (carriedAudio) {
          var liveSlot = document.body.querySelector('#mnsh-audio');
          if (liveSlot && liveSlot !== carriedAudio) {
            liveSlot.parentNode.replaceChild(carriedAudio, liveSlot);
            carriedAudio = null;      /* رجع لمكانه في الصفحة */
          }
          /* صفحة مفيهاش مشغّل: بيفضل شغّال في الصدفة لحد ما صفحة تطلبه */
        }

        return runAll(scripts).then(function () {
          var a = document.getElementById('mnsh-audio');
          if (a && !a.paused) {
            try {
              a.dispatchEvent(new Event('playing'));
              a.dispatchEvent(new Event('timeupdate'));
            } catch (e) { }
          }
          requestAnimationFrame(function () { restoreScroll(url); });
          busy = false;
        });
      })
      .catch(function () {
        busy = false;
        window.location.assign(url.href);
      });
  }

  function shouldHandle(ev, a) {
    if (!a || !a.getAttribute) { return false; }
    if (ev.defaultPrevented || ev.button !== 0) { return false; }
    if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) { return false; }
    if (a.target && a.target !== '_self') { return false; }
    if (a.hasAttribute('download')) { return false; }
    var href = a.getAttribute('href');
    if (!href || href.charAt(0) === '#' || /^(mailto|tel|javascript):/i.test(href)) { return false; }
    var url;
    try { url = new URL(href, location.href); } catch (e) { return false; }
    if (url.origin !== location.origin) { return false; }
    if (!/\.html?$/.test(url.pathname) && url.pathname !== '/' && url.pathname.indexOf('.') !== -1) { return false; }
    if (url.pathname === location.pathname && url.search === location.search) { return false; }
    return true;
  }

  document.addEventListener('click', function (ev) {
    var a = ev.target && ev.target.closest ? ev.target.closest('a') : null;
    if (!shouldHandle(ev, a)) { return; }
    ev.preventDefault();
    navigate(new URL(a.getAttribute('href'), location.href), true);
  });

  window.addEventListener('popstate', function () {
    navigate(new URL(location.href), false);
  });

  /* لما الصفحة تتحمّل لأول مرة: الصدفة تتحضّر */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', ensureShell);
  } else {
    ensureShell();
  }

  window.BunyanSpa = { navigate: navigate, shell: function () { return shell; } };
})();
