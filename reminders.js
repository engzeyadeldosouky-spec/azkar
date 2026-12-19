










 
(function () {
  'use strict';

  var box = document.getElementById('reminders');
  if (!box) { return; }

  var Native = null;
  try {
    if (window.AzkarAudio && window.AzkarAudio.reminders && window.AzkarAudio.setReminders) {
      Native = window.AzkarAudio;
    }
  } catch (e) { Native = null; }

  var mAt = document.getElementById('rm-morning-at');
  var mOn = document.getElementById('rm-morning-on');
  var eAt = document.getElementById('rm-evening-at');
  var eOn = document.getElementById('rm-evening-on');
  var stateEl = document.getElementById('rm-state');
  var actions = document.getElementById('rm-actions');
  var enableBtn = document.getElementById('rm-enable');
  var testBtn = document.getElementById('rm-test');

  var STATE_CACHE = 'binyan-state-v1';
  var KEY = 'https://binyan-state.invalid/reminders';

  var settings = {
    morning: { on: true, at: '06:00', last: '' },
    evening: { on: true, at: '18:00', last: '' }
  };
  var timer = 0;

   

  function normalize(raw) {
    var out = {
      morning: { on: true, at: '06:00', last: '' },
      evening: { on: true, at: '18:00', last: '' }
    };
    var slots = ['morning', 'evening'];
    for (var i = 0; i < slots.length; i++) {
      var name = slots[i];
      var s = raw && raw[name];
      if (!s) { continue; }
      if (s.on === false) { out[name].on = false; }
      if (/^\d{1,2}:\d{2}$/.test(String(s.at || ''))) { out[name].at = String(s.at); }
      out[name].last = String(s.last || '');
    }
    return out;
  }

  function store() {
    if (Native) {
      try { Native.setReminders(JSON.stringify(settings)); } catch (e) {   }
    }
    if (!window.caches) { return Promise.resolve(); }
    return window.caches.open(STATE_CACHE).then(function (cache) {
      return cache.put(KEY, new Response(JSON.stringify(settings), {
        headers: { 'Content-Type': 'application/json' }
      }));
    }).catch(function () {   });
  }

  function load() {
    if (Native) {
      var raw = null;
      try { raw = JSON.parse(Native.reminders() || '{}'); } catch (e) { raw = null; }
      return Promise.resolve(normalize(raw));
    }
    if (!window.caches) { return Promise.resolve(normalize(null)); }
    return window.caches.open(STATE_CACHE).then(function (cache) {
      return cache.match(KEY);
    }).then(function (hit) {
      if (!hit) { return normalize(null); }
      return hit.json().then(normalize).catch(function () { return normalize(null); });
    }).catch(function () { return normalize(null); });
  }

  function paint() {
    mAt.value = settings.morning.at;
    mOn.checked = settings.morning.on;
    eAt.value = settings.evening.at;
    eOn.checked = settings.evening.on;
  }

   

  function permission() {
    try { return ('Notification' in window) ? Notification.permission : 'unsupported'; }
    catch (e) { return 'unsupported'; }
  }

  function timesLabel() {
    var list = [];
    if (settings.morning.on) { list.push(settings.morning.at); }
    if (settings.evening.on) { list.push(settings.evening.at); }
    return list.join(' و ');
  }

  function paintStatus() {
    if (Native) {
      if (stateEl) { stateEl.hidden = true; }
      if (actions) { actions.hidden = true; }
      return;
    }

    var perm = permission();
    var text = '';
    var showEnable = false;
    var showTest = false;

    if (perm === 'granted') {
      var when = timesLabel();
      text = when ? ('التنبيه شغّال على ' + when + '.') : 'التنبيه مقفول من فوق.';
      showTest = !!when;
    } else if (perm === 'denied') {
      text = 'المتصفح رافض إشعارات الموقع ده. تفتحها من إعدادات الموقع في المتصفح.';
    } else if (perm === 'unsupported') {
      text = 'المتصفح ده مش بيدعم الإشعارات. على الآيفون لازم تضيف الموقع للشاشة الرئيسية الأول.';
    } else {
      text = 'الإشعارات مقفولة. فعّلها عشان التنبيه يوصل.';
      showEnable = true;
    }

    if (stateEl) { stateEl.textContent = text; stateEl.hidden = !text; }
    if (enableBtn) { enableBtn.hidden = !showEnable; }
    if (testBtn) { testBtn.hidden = !showTest; }
    if (actions) { actions.hidden = !(showEnable || showTest); }
  }

   

  function check(force) {
    if (!('serviceWorker' in navigator)) { return; }
    navigator.serviceWorker.ready.then(function (reg) {
      if (reg.active) { reg.active.postMessage({ type: 'binyan-check', force: !!force }); }
    }).catch(function () {   });
  }

  function askBackground() {
    if (!('serviceWorker' in navigator)) { return; }
    navigator.serviceWorker.ready.then(function (reg) {
      if (!('periodicSync' in reg)) { return; }
      reg.periodicSync.register('binyan-check', { minInterval: 6 * 60 * 60 * 1000 })
        .catch(function () {   });
    }).catch(function () {   });
  }

  
 
  function schedule() {
    if (timer) { clearTimeout(timer); timer = 0; }
    if (Native || permission() !== 'granted') { return; }

    var now = new Date();
    var best = 0;
    var slots = ['morning', 'evening'];
    for (var i = 0; i < slots.length; i++) {
      var s = settings[slots[i]];
      if (!s.on) { continue; }
      var m = /^(\d{1,2}):(\d{2})$/.exec(s.at);
      if (!m) { continue; }
      var due = new Date(now.getTime());
      due.setHours(Number(m[1]), Number(m[2]), 0, 0);
      if (due <= now) { due.setDate(due.getDate() + 1); }
      if (!best || due < best) { best = due; }
    }
    if (!best) { return; }

    var wait = best.getTime() - now.getTime() + 1000;
    if (wait < 1000) { wait = 1000; }
    if (wait > 6 * 60 * 60 * 1000) { wait = 6 * 60 * 60 * 1000; }

    timer = setTimeout(function () {
      timer = 0;
      check(true);
      schedule();
    }, wait);
  }

  function testNow() {
    if (!('serviceWorker' in navigator)) { return; }
    var when = timesLabel();
    navigator.serviceWorker.ready.then(function (reg) {
      return reg.showNotification('بنيان', {
        body: when ? ('كده شكل التنبيه. الجاي ' + when + '.') : 'كده شكل التنبيه.',
        tag: 'binyan-adhkar-test',
        icon: 'icon-192.png',
        dir: 'rtl',
        lang: 'ar',
        data: { url: './#morning' }
      });
    }).catch(function () {
      if (stateEl) { stateEl.textContent = 'تعذّر عرض التنبيه.'; stateEl.hidden = false; }
    });
  }

  function requestPermission(done) {
    var settled = false;
    function finish(result) {
      if (settled) { return; }
      settled = true;
      done(result);
    }
    try {
      var maybe = Notification.requestPermission(function (r) { finish(r); });
      if (maybe && maybe.then) {
        maybe.then(finish).catch(function () { finish(permission()); });
      }
    } catch (e) { finish(permission()); }
  }

  function enable() {
    if (permission() === 'unsupported') { paintStatus(); return; }
    requestPermission(function (result) {
      paintStatus();
      if (result === 'granted') {
        askBackground();
        check(true);
        schedule();
      }
    });
  }

   

  function save() {
    settings.morning.at = mAt.value || '06:00';
    settings.morning.on = !!mOn.checked;
    settings.evening.at = eAt.value || '18:00';
    settings.evening.on = !!eOn.checked;
    
 
    load().then(function (current) {
      settings.morning.last = current.morning.last;
      settings.evening.last = current.evening.last;
      return store();
    }).then(function () {
      paintStatus();
      schedule();
      check(true);
    });
  }

  function toggled(on) {
    if (on && !Native && permission() === 'default') { enable(); return; }
    save();
  }

  mAt.addEventListener('change', save);
  eAt.addEventListener('change', save);
  mOn.addEventListener('change', function () { toggled(!!mOn.checked); });
  eOn.addEventListener('change', function () { toggled(!!eOn.checked); });
  if (enableBtn) { enableBtn.addEventListener('click', enable); }
  if (testBtn) { testBtn.addEventListener('click', testNow); }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { return; }
    paintStatus();
    schedule();
    if (!Native) { check(false); }
  });

   

  load().then(function (saved) {
    settings = saved;
    paint();
    box.hidden = false;
    paintStatus();
    schedule();
    if (Native) { return; }
    
 
    store().then(function () { check(false); });
  });

   
  try {
    var d = window.ADHKAR_DATA;
    if (Native && d && Native.syncAdhkar) {
      var m = (d.morning && d.morning[0] && d.morning[0].text) || '';
      var ev = (d.evening && d.evening[0] && d.evening[0].text) || '';
      if (m || ev) { Native.syncAdhkar(JSON.stringify({ morning: m, evening: ev })); }
    }
  } catch (e) {   }
})();
