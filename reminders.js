/* تذكير الأذكار: بيقرأ ويحفظ إعدادات التنبيه من التطبيق (مفيش جسر في المتصفح). */
(function () {
  'use strict';

  var box = document.getElementById('reminders');
  var N = window.AzkarAudio;
  if (!box) { return; }
  if (!N || !N.reminders || !N.setReminders) { box.hidden = true; return; }

  var mAt = document.getElementById('rm-morning-at');
  var mOn = document.getElementById('rm-morning-on');
  var eAt = document.getElementById('rm-evening-at');
  var eOn = document.getElementById('rm-evening-on');
  var state = document.getElementById('rm-state');

  function say(text) {
    if (!state) { return; }
    state.textContent = text || '';
    state.hidden = !text;
  }

  function read() {
    var data = {};
    try { data = JSON.parse(N.reminders() || '{}'); } catch (e) { data = {}; }
    var m = data.morning || {};
    var e = data.evening || {};
    mAt.value = m.at || '06:00';
    mOn.checked = m.on !== false;
    eAt.value = e.at || '18:00';
    eOn.checked = e.on !== false;
    box.hidden = false;
  }

  function save() {
    try {
      N.setReminders(JSON.stringify({
        morning: { at: mAt.value || '06:00', on: !!mOn.checked },
        evening: { at: eAt.value || '18:00', on: !!eOn.checked }
      }));
      say('اتحفظ التوقيت.');
    } catch (e) {
      say('تعذّر الحفظ.');
    }
  }

  mAt.addEventListener('change', save);
  eAt.addEventListener('change', save);
  mOn.addEventListener('change', save);
  eOn.addEventListener('change', save);

  read();
  try { box.hidden = false; } catch (e) { /* تجاهل */ }

  /* نصّ أول ذكر من محتوى التطبيق نفسه، للتنبيه */
  try {
    var d = window.ADHKAR_DATA;
    if (d && N.syncAdhkar) {
      var m = (d.morning && d.morning[0] && d.morning[0].text) || '';
      var ev = (d.evening && d.evening[0] && d.evening[0].text) || '';
      if (m || ev) { N.syncAdhkar(JSON.stringify({ morning: m, evening: ev })); }
    }
  } catch (e) { /* تجاهل */ }
})();
