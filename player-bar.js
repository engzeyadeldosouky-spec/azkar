/* شريط «يُشغَّل الآن»: يظهر في صفحات التطبيق حين يكون درسٌ يعمل في الخلفية.
   لا يفعل شيئًا في المتصفح، لأن الصوت هناك لا يمتدّ بين الصفحات. */
(function () {
  'use strict';

  if (document.body && document.body.classList.contains('page-lessons')) { return; }

  var Native = null;
  try {
    if (window.AzkarAudio && window.AzkarAudio.available && window.AzkarAudio.available()) {
      Native = window.AzkarAudio;
    }
  } catch (e) { Native = null; }
  if (!Native) { return; }

  function state() {
    try { return JSON.parse(Native.state() || '{}'); } catch (e) { return {}; }
  }

  function T(k) {
    try { return (window.I18N && window.I18N.t) ? window.I18N.t(k) : k; } catch (e) { return k; }
  }

  var bar = document.createElement('div');
  bar.className = 'np';
  bar.hidden = true;
  bar.setAttribute('dir', 'rtl');
  bar.innerHTML = '<button class="np__btn" type="button" id="np-toggle" aria-label="تشغيل">▶</button>' +
    '<a class="np__title" id="np-title" href="lessons.html"></a>' +
    '<span class="np__tag" id="np-tag"></span>';
  document.body.appendChild(bar);

  var toggle = bar.querySelector('#np-toggle');
  var titleEl = bar.querySelector('#np-title');
  var tagEl = bar.querySelector('#np-tag');
  var visible = false;

  function paint(st) {
    if (!st || !st.url) {
      if (visible) { bar.hidden = true; document.body.classList.remove('has-np'); visible = false; }
      return;
    }
    if (!visible) { bar.hidden = false; document.body.classList.add('has-np'); visible = true; }
    titleEl.textContent = st.title || '';
    tagEl.textContent = st.course || '';
    toggle.textContent = st.playing ? '❚❚' : '▶';
    toggle.setAttribute('aria-label', st.playing ? T('إيقاف مؤقت') : T('تشغيل'));
  }

  window.__azkarEvent = function (json) {
    var ev;
    try { ev = JSON.parse(json); } catch (e) { return; }
    if (ev && ev.type === 'state') { paint(ev); }
  };

  toggle.addEventListener('click', function () {
    var st = state();
    if (st && st.playing) { try { Native.pause(); } catch (e) { /* تجاهل */ } }
    else { try { Native.play(); } catch (e) { /* تجاهل */ } }
  });

  paint(state());
  setInterval(function () { paint(state()); }, 2000);
})();
