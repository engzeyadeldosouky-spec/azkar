/* مكان الآيات: يعرض سورة البقرة من النصّ المحفوظ كما ورد، آية آية،
   بعلامة وردة مصحفية ورقم عربي-هندي، ويتحقّق من الترقيم قبل العرض. */
(function () {
  'use strict';

  var AR = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  function ar(n) { return String(n).replace(/[0-9]/g, function (d) { return AR[+d]; }); }

  var versesEl = document.getElementById('verses');
  var errEl = document.getElementById('ay-err');
  var countEl = document.getElementById('ay-count');
  var jumpForm = document.getElementById('ay-jump');
  var jumpInput = document.getElementById('ay-jump-n');
  var listEl = document.getElementById('surahs');

  /* النصّ كما ورد: التقسيم على علامة الآية (۝) والأرقام اللي بعدها،
     من غير أي تغيير في حروف الآية نفسها. */
  function splitVerses(raw) {
    var parts = String(raw || '').split(/\u06dd([\u0660-\u0669]+)/);
    var out = [];
    for (var i = 1; i < parts.length; i += 2) {
      var digits = parts[i].replace(/[\u0660-\u0669]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); });
      out.push({ n: parseInt(digits, 10), text: parts[i - 1] || '' });
    }
    return out;
  }

  function verify(verses, expected) {
    var problems = [];
    if (verses.length !== expected) { problems.push('عدد الآيات ' + verses.length + ' بدل ' + expected); }
    for (var i = 0; i < verses.length; i++) {
      if (verses[i].n !== i + 1) { problems.push('الآية رقم ' + (i + 1) + ' جايه ' + verses[i].n); break; }
    }
    return problems;
  }

  function marker(n) {
    var s = document.createElement('span');
    s.className = 'ayah';
    s.setAttribute('role', 'img');
    s.setAttribute('aria-label', 'الآية ' + ar(n));
    var inner = document.createElement('span');
    inner.className = 'ayah__n';
    inner.textContent = ar(n);
    s.appendChild(inner);
    return s;
  }

  function render(verses) {
    var frag = document.createDocumentFragment();
    for (var i = 0; i < verses.length; i++) {
      var li = document.createElement('li');
      li.className = 'verse';
      li.id = 'ay-' + verses[i].n;
      li.setAttribute('data-ayah', String(verses[i].n));
      var p = document.createElement('p');
      p.className = 'verse__text';
      p.appendChild(document.createTextNode(verses[i].text.replace(/\s+$/, '') + ' '));
      p.appendChild(marker(verses[i].n));
      li.appendChild(p);
      frag.appendChild(li);
    }
    versesEl.textContent = '';
    versesEl.appendChild(frag);
  }

  var raw = (window.QURAN_AYAT || {}).baqarah || '';
  var verses = splitVerses(raw);
  var problems = verify(verses, 286);

  if (!raw) { problems = ['ملف النصّ مش محمّل']; }

  if (problems.length) {
    versesEl.hidden = true;
    errEl.hidden = false;
    errEl.textContent = 'النصّ مش هيتعرض لحد ما الترقيم يتظبط: ' + problems.join(' — ');
  } else {
    render(verses);
    if (countEl) { countEl.textContent = ar(verses.length) + ' آية · كل آية مرقّمة بعلامتها'; }
    var m = /^#ay-(\d+)$/.exec(location.hash || '');
    if (m) {
      var t = document.getElementById('ay-' + m[1]);
      if (t) { setTimeout(function () { t.scrollIntoView({ block: 'center' }); }, 60); }
    }
  }

  if (jumpForm) {
    jumpForm.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var n = parseInt(String(jumpInput.value || '').replace(/[\u0660-\u0669]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); }), 10);
      if (!n || n < 1 || n > 286) { jumpInput.value = ''; jumpInput.focus(); return; }
      var el = document.getElementById('ay-' + n);
      if (el) {
        el.scrollIntoView({ block: 'center', behavior: 'smooth' });
        history.replaceState(null, '', '#ay-' + n);
      }
      jumpInput.value = '';
    });
  }

  /* فهرس السور: المتاح للقراءة الآن هو البقرة، والباقي بيبان باهت. */
  if (listEl && window.AYAT_SURAHS) {
    var frag2 = document.createDocumentFragment();
    for (var j = 0; j < window.AYAT_SURAHS.length; j++) {
      var s = window.AYAT_SURAHS[j];
      var live = s.n === 2;
      var node = document.createElement(live ? 'a' : 'span');
      node.className = 'surah' + (live ? ' is-current' : ' surah--soon');
      if (live) { node.href = '#ay-1'; } else { node.setAttribute('aria-disabled', 'true'); }

      var num = document.createElement('span');
      num.className = 'surah__n';
      num.textContent = ar(s.n);

      var body = document.createElement('span');
      body.className = 'surah__body';
      var name = document.createElement('span');
      name.className = 'surah__name';
      name.textContent = s.name;
      var meta = document.createElement('span');
      meta.className = 'surah__meta';
      meta.textContent = (s.type === 'Meccan' ? 'مكية' : 'مدنية') + ' · ' + ar(s.count) + ' آية' + (live ? ' · متاحة' : ' · قريبًا');
      body.appendChild(name);
      body.appendChild(meta);

      node.appendChild(num);
      node.appendChild(body);
      frag2.appendChild(node);
    }
    listEl.textContent = '';
    listEl.appendChild(frag2);
  }
})();
