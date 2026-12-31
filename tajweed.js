/* التجويد الملوّن + سماع الكلمة.
   الأحكام محسوبة بمحرّك quran-ws/quran-tajweed (كود MIT، بيانات القواعد
   CC BY 4.0) على نصّ المصحف نفسه اللي في quran-data.js — النصّ ما اتغيّرش
   ولا حرف، الإزاحات بس هي اللي بتتحسب. الألوان على سكيم «مصحف التجويد
   الملوّن — دار المعرفة». الصوت كلمة-كلمة من Quran.com.
   الملف ده ما بيلمسش النصّ؛ بيرسمه بمدى ألوان فوقه. */
(function () {
  'use strict';

  /* ترتيب الفئات زي ما اتولّدت في data/tajweed/*.json — ما تغيّرش الترتيب. */
  var CLASSES = [
    { id: 'madd-lazim', ar: 'مدّ لازم', color: '#9a1040',
      tip: 'حرف المدّ بعده سكون أصلي أو حرف مشدّد، يُمَدّ ٦ حركات.' },
    { id: 'madd-wajib', ar: 'مدّ واجب', color: '#ff1f3a',
      tip: 'حرف المدّ بعده همزة في نفس الكلمة (متصل) أو في أول الكلمة اللي بعدها (منفصل)، ٤ أو ٥ حركات.' },
    { id: 'madd-jaiz', ar: 'مدّ جائز', color: '#ff7a1a',
      tip: 'حرف المدّ بعده سكون عارض عند الوقف، يجوز مده ٢ أو ٤ أو ٦ حركات.' },
    { id: 'madd-2', ar: 'مدّ حركتان', color: '#e8b830',
      tip: 'المدّ الطبيعي: حركتان بس، لا يزيد ولا ينقص.' },
    { id: 'madd-2-ya', ar: 'مدّ حركتان', color: '#e8b830',
      tip: 'المدّ الطبيعي في الياء: حركتان.' },
    { id: 'silent-ya', ar: 'حرف لا يُلفظ', color: '#a5a3a4',
      tip: 'ياء زائدة تُكتب في الرسم ولا تُنطق.' },
    { id: 'madd-2-waw', ar: 'مدّ حركتان', color: '#e8b830',
      tip: 'المدّ الطبيعي في الواو: حركتان.' },
    { id: 'silent-al', ar: 'حرف لا يُلفظ', color: '#a5a3a4',
      tip: 'ألف زائدة تُكتب في الرسم ولا تُنطق.' },
    { id: 'silent', ar: 'حرف لا يُلفظ', color: '#a5a3a4',
      tip: 'حرف زائد في الرسم لا يُنطق (زي همزة الوصل في بداية الكلام).' },
    { id: 'idgham', ar: 'إدغام', color: '#a5a3a4',
      tip: 'الحرف الأول يدخل في اللي بعده فيصيران حرفًا واحدًا مشدّدًا.' },
    { id: 'idgham-tanween', ar: 'إدغام التنوين', color: '#a5a3a4',
      tip: 'التنوين يدخل في أول الكلمة اللي بعدها.' },
    { id: 'idgham-mutajanisain', ar: 'إدغام متجانسين', color: '#a5a3a4',
      tip: 'حرفان اتّحدا في المخرج واختلفا في الصفة، فيدخل أحدهما في الآخر.' },
    { id: 'idgham-mutaqaribain', ar: 'إدغام متقاربين', color: '#a5a3a4',
      tip: 'حرفان تقاربا في المخرج والصفة، فيدخل أحدهما في الآخر.' },
    { id: 'ghunnah', ar: 'غُنّة', color: '#5e996e',
      tip: 'صوت في الخيشوم بمقدار حركتين، في النون والميم المشدّدتين.' },
    { id: 'ghunnah-iqlab', ar: 'إقلاب بغُنّة', color: '#5e996e',
      tip: 'النون الساكنة قبل الباء تُقلب ميمًا وتُخفى مع غنّة حركتين.' },
    { id: 'iqlab', ar: 'إقلاب', color: '#a5a3a4',
      tip: 'النون الساكنة أو التنوين قبل الباء تُقلب ميمًا مخفاة بغنّة.' },
    { id: 'ghunnah-idgham', ar: 'إدغام بغُنّة', color: '#5e996e',
      tip: 'النون الساكنة أو التنوين تدخل في حرف من (ي ر م ل و ن) مع غنّة حركتين.' },
    { id: 'raa-tafkheem', ar: 'تفخيم الراء', color: '#264f86',
      tip: 'الراء تُنطق مفخّمة في مواضع التفخيم (فتح أو ضم قبلها مثلًا).' },
    { id: 'qalqalah', ar: 'قلقلة', color: '#12a8f0',
      tip: 'اضطراب الحرف عند سكونه في حروف (ق ط ب ج د).' },
    { id: 'ghunnah-tanween', ar: 'إخفاء التنوين', color: '#5e996e',
      tip: 'التنوين يُخفى مع غنّة حركتين عند حروف الإخفاء.' },
    { id: 'ghunnah-iqlab-tanween', ar: 'إقلاب التنوين بغُنّة', color: '#5e996e',
      tip: 'تنوين قبل الباء يُقلب ميمًا ويُخفى مع غنّة حركتين.' }
  ];

  var WBW = 'https://audio.qurancdn.com/wbw/';
  var cache = {};
  var audio = null;
  var playing = null;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) { n.className = cls; }
    if (text != null) { n.textContent = text; }
    return n;
  }

  function pad3(n) {
    n = String(n);
    while (n.length < 3) { n = '0' + n; }
    return n;
  }

  function load(surah) {
    if (cache[surah]) { return Promise.resolve(cache[surah]); }
    return fetch('data/tajweed/' + surah + '.json', { credentials: 'omit' })
      .then(function (r) {
        if (!r.ok) { throw new Error('HTTP ' + r.status); }
        return r.json();
      })
      .then(function (d) {
        cache[surah] = d;
        return d;
      });
  }

  /* نصّ الآية → عناصر: كل كلمة span مستقل، وجوّه الألوان. */
  function build(text, runs) {
    var owner = new Int8Array(text.length);
    for (var z = 0; z < owner.length; z++) { owner[z] = -1; }
    for (var r = 0; r < runs.length; r++) {
      var start = runs[r][0], len = runs[r][1], ci = runs[r][2];
      for (var k = start; k < start + len && k < text.length; k++) { owner[k] = ci; }
    }
    var frag = document.createDocumentFragment();
    var i = 0, w = 0;
    while (i < text.length) {
      if (text.charAt(i) === ' ') {
        frag.appendChild(document.createTextNode(' '));
        i++;
        continue;
      }
      var j = i;
      while (j < text.length && text.charAt(j) !== ' ') { j++; }
      w++;
      var word = el('span', 'tjw');
      word.setAttribute('data-w', String(w));
      word.setAttribute('role', 'button');
      word.setAttribute('tabindex', '0');
      var p = i;
      while (p < j) {
        var c = owner[p], q = p + 1;
        while (q < j && owner[q] === c) { q++; }
        if (c >= 0) {
          word.appendChild(el('span', 'tjc tj-c' + c, text.slice(p, q)));
        } else {
          word.appendChild(document.createTextNode(text.slice(p, q)));
        }
        p = q;
      }
      frag.appendChild(word);
      i = j;
    }
    return frag;
  }

  function toast(message) {
    var t = document.getElementById('toast');
    if (!t) { return; }
    t.textContent = message;
    t.classList.add('is-shown');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.classList.remove('is-shown'); }, 2600);
  }

  function play(surah, ayah, word) {
    var url = WBW + pad3(surah) + '_' + pad3(ayah) + '_' + pad3(word) + '.mp3';
    if (!audio) {
      audio = new Audio();
      audio.preload = 'auto';
      audio.addEventListener('error', function () {
        toast('صوت الكلمة دي مش راضي يشتغل — جرّب كلمة تانية');
      });
    }
    try { audio.pause(); } catch (e) {}
    audio.src = url;
    var p = audio.play();
    if (p && p.catch) {
      p.catch(function () {
        toast('صوت الكلمة دي مش راضي يشتغل — جرّب كلمة تانية');
      });
    }
    return url;
  }

  function highlight(container, word) {
    var prev = container.querySelector('.tjw.is-on');
    if (prev) { prev.classList.remove('is-on'); }
    if (!word) { return; }
    var n = container.querySelector('.tjw[data-w="' + word + '"]');
    if (n) { n.classList.add('is-on'); }
  }

  /* يبني قسم التجويد جوّه حاوية اللوحة. */
  function render(box, text, surah, ayah) {
    box.textContent = '';
    var state = el('p', 'tj-state', 'بيحسب أحكام التجويد…');
    box.appendChild(state);

    return load(surah).then(function (d) {
      var runs = (d.a && d.a[ayah - 1]) || [];
      box.textContent = '';

      var ayahBox = el('div', 'tj-ayah');
      ayahBox.setAttribute('dir', 'rtl');
      ayahBox.setAttribute('lang', 'ar');
      ayahBox.appendChild(build(text, runs));
      box.appendChild(ayahBox);

      var hint = el('p', 'tj-hint', 'اضغط على أي كلمة تسمعها لوحدها · ');
      var playAll = el('button', 'tj-playall', 'سمّع الآية كلمة كلمة');
      playAll.type = 'button';
      hint.appendChild(playAll);
      box.appendChild(hint);

      var words = ayahBox.querySelectorAll('.tjw').length;
      var n = 1;
      var isPlaying = false;

      function onEnd() {
        if (!isPlaying) { return; }
        n++;
        if (n > words) { stopAll(); return; }
        highlight(ayahBox, n);
        play(surah, ayah, n);
      }

      function stopAll() {
        isPlaying = false;
        playAll.classList.remove('is-on');
        playAll.textContent = 'سمّع الآية كلمة كلمة';
        highlight(ayahBox, 0);
        if (audio) {
          try { audio.pause(); } catch (e) {}
          audio.removeEventListener('ended', onEnd);
        }
      }

      playAll.addEventListener('click', function () {
        if (isPlaying) { stopAll(); return; }
        isPlaying = true;
        n = 1;
        playAll.classList.add('is-on');
        playAll.textContent = 'إيقاف';
        highlight(ayahBox, 1);
        play(surah, ayah, 1);
        if (audio) { audio.addEventListener('ended', onEnd); }
      });

      function tap(ev) {
        var w = ev.target && ev.target.closest ? ev.target.closest('.tjw') : null;
        if (!w) { return; }
        if (isPlaying) { stopAll(); }
        var idx = Number(w.getAttribute('data-w'));
        highlight(ayahBox, idx);
        play(surah, ayah, idx);
      }
      ayahBox.addEventListener('click', tap);
      ayahBox.addEventListener('keydown', function (ev) {
        if (ev.key !== 'Enter' && ev.key !== ' ') { return; }
        ev.preventDefault();
        tap(ev);
      });

      /* المفتاح: الفئات الموجودة في الآية دي بس */
      var present = [];
      var seen = {};
      for (var i = 0; i < runs.length; i++) {
        var ci = runs[i][2];
        if (!seen[ci]) { seen[ci] = 1; present.push(ci); }
      }
      present.sort(function (a, b) { return a - b; });

      if (!present.length) {
        box.appendChild(el('p', 'tj-empty', 'مفيش أحكام ملوّنة في الآية دي عند سكيم المصحف — النصّ نفسه هو المرجع.'));
        return;
      }

      var legend = el('div', 'tj-legend');
      present.forEach(function (ci) {
        var c = CLASSES[ci];
        var chip = el('span', 'tj-chip');
        var dot = el('i', 'tj-dot');
        dot.style.background = c.color;
        chip.appendChild(dot);
        chip.appendChild(document.createTextNode(c.ar));
        legend.appendChild(chip);
      });
      box.appendChild(legend);

      var rules = el('div', 'tj-rules');
      present.forEach(function (ci) {
        var c = CLASSES[ci];
        var row = el('div', 'tj-rule');
        var dot = el('i', 'tj-dot');
        dot.style.background = c.color;
        row.appendChild(dot);
        var body = el('div', 'tj-rule__body');
        body.appendChild(el('strong', null, c.ar));
        body.appendChild(el('span', null, c.tip));
        row.appendChild(body);
        rules.appendChild(row);
      });
      box.appendChild(rules);

      var src = el('p', 'tj-src');
      src.appendChild(document.createTextNode('الأحكام: محرّك '));
      var a1 = el('a', null, 'quran-ws/quran-tajweed');
      a1.href = 'https://github.com/quran-ws/quran-tajweed';
      a1.target = '_blank';
      a1.rel = 'noopener';
      src.appendChild(a1);
      src.appendChild(document.createTextNode(' (كود MIT · بيانات CC BY 4.0) على سكيم مصحف دار المعرفة · الصوت: Quran.com'));
      box.appendChild(src);
    }).catch(function (err) {
      box.textContent = '';
      box.appendChild(el('p', 'tj-state tj-state--err',
        'تعذّر تحميل أحكام التجويد للسورة دي' + (err && err.message ? ' · ' + err.message : '')));
    });
  }

  window.BayanTajweed = {
    classes: CLASSES,
    load: load,
    render: render,
    play: play
  };
})();
