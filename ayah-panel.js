/* لوحة الآية: نص الآية + تفاسير سبعة + تعريف كل كتاب + نسخ/مشاركة.
   نصوص التفاسير بتتجاب من مستودع spa5k/tafsir_api وقت الطلب (مش محمّلة
   مقدمًا)، وبتتحفظ في الكاش عشان فتحها تاني يبقى فوري. النص بيتعرض
   زي ما هو من المصدر بالحرف، من غير أي تعديل. */
(function () {
  'use strict';

  var CDN = [
    'https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main',
    'https://fastly.jsdelivr.net/gh/spa5k/tafsir_api@main',
    'https://raw.githubusercontent.com/spa5k/tafsir_api/main'
  ];

  var EDITIONS = [
    {
      id: 'muyassar',
      slug: 'ar-tafsir-muyassar',
      name: 'الميسر',
      title: 'تفسير الميسر',
      author: 'نخبة من العلماء — مجمع الملك فهد لطباعة المصحف الشريف',
      desc: 'تفسير مختصر سهل يعرض المعنى العام للآية بأسلوب ميسور، من غير إطالة في الخلافات أو الإسرائيليات، ويُستعمل كثيرًا في المصاحف المطبوعة.'
    },
    {
      id: 'mukhtasar',
      slug: 'ar-tafsir-al-mukhtasar',
      name: 'المختصر',
      title: 'المختصر في التفسير',
      author: 'مركز تفسير للدراسات القرآنية',
      desc: 'تفسير معاصر يجمع بين الاختصار والسهولة، يقتصر على المعنى الراجح ويبتعد عن الخلاف، صدر في مجلد واحد وانتشر في المصاحف الحديثة.'
    },
    {
      id: 'ibn-kathir',
      slug: 'ar-tafsir-ibn-kathir',
      name: 'ابن كثير',
      title: 'تفسير القرآن العظيم',
      author: 'الحافظ إسماعيل بن عمر بن كثير (ت ٧٧٤هـ)',
      desc: 'من أشهر التفاسير بالمأثور: يفسّر القرآن بالقرآن ثم بالحديث وأقوال السلف، ويرجّح بين الأقوال وينبّه على الروايات المنكرة.'
    },
    {
      id: 'saadi',
      slug: 'ar-tafsir-as-saadi',
      name: 'السعدي',
      title: 'تيسير الكريم الرحمن في تفسير كلام المنان',
      author: 'الشيخ عبد الرحمن بن ناصر السعدي (ت ١٣٧٦هـ)',
      desc: 'أسلوبه تعليمي مباشر: يبيّن معنى الآية والفوائد والأحكام المستخرجة منها بإيجاز واضح، من غير إسراف في اللغة أو الخلاف.'
    },
    {
      id: 'tabari',
      slug: 'ar-tafsir-al-tabari',
      name: 'الطبري',
      title: 'جامع البيان عن تأويل آي القرآن',
      author: 'الإمام محمد بن جرير الطبري (ت ٣١٠هـ)',
      desc: 'أقدم التفاسير الجامعة الكبرى وأصلها الذي بنى عليه من جاء بعده: يجمع أقوال السلف بأسانيدها ثم يرجّح بينها.'
    },
    {
      id: 'qurtubi',
      slug: 'ar-tafseer-al-qurtubi',
      name: 'القرطبي',
      title: 'الجامع لأحكام القرآن',
      author: 'الإمام محمد بن أحمد القرطبي (ت ٦٧١هـ)',
      desc: 'عناية خاصة بأحكام الفقه وأقوال الفقهاء، مع اللغة والقراءات وأسباب النزول، مرجع أساسي في آيات الأحكام.'
    },
    {
      id: 'baghawi',
      slug: 'ar-tafsir-al-baghawi',
      name: 'البغوي',
      title: 'معالم التنزيل',
      author: 'الإمام الحسين بن مسعود البغوي (ت ٥١٦هـ)',
      desc: 'تفسير بالمأثور مختصر، يجمع بين الرواية والدراية، ويقتصر على الأقوال المقبولة ويحذف الأسانيد غالبًا.'
    }
  ];

  var CACHE_KEY = 'bayan.tafsir.v1';
  var CACHE_MAX = 120;
  var mem = {};
  var disk = null;
  var current = null;      // {surah, ayah, text}
  var edition = EDITIONS[0];
  var reqId = 0;
  var bypass = false;

  function loadDisk() {
    if (disk) { return disk; }
    disk = {};
    try {
      var raw = localStorage.getItem(CACHE_KEY);
      if (raw) { disk = JSON.parse(raw) || {}; }
    } catch (e) { disk = {}; }
    return disk;
  }

  function saveDisk() {
    try {
      var keys = Object.keys(disk);
      if (keys.length > CACHE_MAX) {
        for (var i = 0; i < keys.length - CACHE_MAX; i++) { delete disk[keys[i]]; }
      }
      localStorage.setItem(CACHE_KEY, JSON.stringify(disk));
    } catch (e) {
      disk = {};
      try { localStorage.removeItem(CACHE_KEY); } catch (e2) {}
    }
  }

  function remember(id) {
    try { localStorage.setItem('bayan.tafsir.edition', id); } catch (e) {}
  }
  function rememberId() {
    try { return localStorage.getItem('bayan.tafsir.edition'); } catch (e) { return null; }
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) { n.className = cls; }
    if (text != null) { n.textContent = text; }
    return n;
  }

  /* ---------- بناء اللوحة ---------- */

  var root = el('div', 'ap');
  root.id = 'ap';
  root.hidden = true;
  root.setAttribute('dir', 'rtl');

  var backdrop = el('div', 'ap__backdrop');
  var sheet = el('section', 'ap__sheet');
  sheet.setAttribute('role', 'dialog');
  sheet.setAttribute('aria-modal', 'true');
  sheet.setAttribute('aria-label', 'لوحة الآية والتفسير');

  sheet.appendChild(el('div', 'ap__grip'));

  var head = el('div', 'ap__head');
  var eyebrow = el('p', 'ap__eyebrow');
  eyebrow.id = 'ap-title';
  var closeBtn = el('button', 'ap__close', '✕');
  closeBtn.type = 'button';
  closeBtn.setAttribute('aria-label', 'إغلاق');
  head.appendChild(eyebrow);
  head.appendChild(closeBtn);
  sheet.appendChild(head);

  var ayahEl = el('p', 'ap__ayah');
  ayahEl.dir = 'rtl';
  ayahEl.lang = 'ar';
  sheet.appendChild(ayahEl);

  var acts = el('div', 'ap__acts');
  var copyBtn = el('button', 'ap__act', 'نسخ الآية');
  var shareBtn = el('button', 'ap__act', 'مشاركة');
  var saveBtn = el('button', 'ap__act', 'احفظ الموضع');
  copyBtn.type = shareBtn.type = saveBtn.type = 'button';
  acts.appendChild(copyBtn);
  acts.appendChild(shareBtn);
  acts.appendChild(saveBtn);
  sheet.appendChild(acts);

  /* صفّ الأقسام: التجويد / المتشابهات — بيبدّل جسم اللوحة */
  var SECTIONS = [
    { id: 'tajweed', name: 'التجويد' },
    { id: 'mutashabih', name: 'المتشابهات' },
    { id: 'fadl', name: 'فضل السورة' },
    { id: 'irab', name: 'الإعراب' }
  ];

  var sect = el('div', 'ap__sect');
  sect.setAttribute('role', 'group');
  sect.setAttribute('aria-label', 'أقسام الآية');
  var sectBtns = {};
  SECTIONS.forEach(function (sc) {
    var b = el('button', 'ap__sectbtn', sc.name);
    b.type = 'button';
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', function () {
      setMode(mode === sc.id ? 'tafsir' : sc.id);
    });
    sect.appendChild(b);
    sectBtns[sc.id] = b;
  });
  sheet.appendChild(sect);

  var tabs = el('div', 'ap__tabs');
  tabs.setAttribute('role', 'tablist');
  sheet.appendChild(tabs);

  var body = el('div', 'ap__body');
  var about = el('div', 'ap__about');
  about.hidden = true;
  var textEl = el('p', 'ap__text');
  textEl.dir = 'rtl';
  textEl.lang = 'ar';
  var sectBody = el('div', 'ap__sectbody');
  sectBody.hidden = true;
  body.appendChild(about);
  body.appendChild(textEl);
  body.appendChild(sectBody);
  sheet.appendChild(body);

  var foot = el('p', 'ap__foot');
  foot.appendChild(document.createTextNode('نصوص التفاسير من مستودع '));
  var footLink = el('a', null, 'spa5k/tafsir_api');
  footLink.href = 'https://github.com/spa5k/tafsir_api';
  footLink.target = '_blank';
  footLink.rel = 'noopener';
  foot.appendChild(footLink);
  foot.appendChild(document.createTextNode(' (رخصة MIT) — منقولة كما هي.'));
  sheet.appendChild(foot);

  root.appendChild(backdrop);
  root.appendChild(sheet);
  document.body.appendChild(root);

  var tabBtns = {};
  EDITIONS.forEach(function (ed) {
    var b = el('button', 'ap__tab');
    b.type = 'button';
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-selected', 'false');
    b.appendChild(el('span', null, ed.name));
    var info = el('span', 'ap__info', '؟');
    info.setAttribute('aria-hidden', 'true');
    var infoBtn = el('span', 'ap__infobtn');
    infoBtn.setAttribute('role', 'button');
    infoBtn.setAttribute('tabindex', '0');
    infoBtn.setAttribute('aria-label', 'عن كتاب ' + ed.title);
    infoBtn.appendChild(info);
    b.appendChild(infoBtn);

    b.addEventListener('click', function (ev) {
      var onInfo = ev.target && ev.target.closest && ev.target.closest('.ap__infobtn');
      selectEdition(ed, !!onInfo);
    });
    b.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Enter' && ev.key !== ' ') { return; }
      ev.preventDefault();
      selectEdition(ed, false);
    });
    tabs.appendChild(b);
    tabBtns[ed.id] = b;
  });

  function paintTabs() {
    EDITIONS.forEach(function (ed) {
      var b = tabBtns[ed.id];
      var on = ed.id === edition.id;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
  }

  function paintAbout(show) {
    about.textContent = '';
    if (!show) { about.hidden = true; return; }
    about.hidden = false;
    about.appendChild(el('h3', null, edition.title));
    about.appendChild(el('p', 'ap__author', edition.author));
    about.appendChild(el('p', null, edition.desc));
  }

  var mode = 'tafsir';

  function paintSect() {
    SECTIONS.forEach(function (sc) {
      var on = mode === sc.id;
      sectBtns[sc.id].classList.toggle('is-on', on);
      sectBtns[sc.id].setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var on = mode !== 'tafsir';
    sectBody.hidden = !on;
    about.hidden = on ? true : about.hidden;
    textEl.hidden = on;
    foot.hidden = on;
    tabs.classList.toggle('ap__tabs--dim', on);
  }

  function setMode(next) {
    mode = next;
    reqId++;
    paintSect();
    if (mode === 'tafsir') { loadTafsir(); return; }
    body.scrollTop = 0;
    sectBody.textContent = '';
    if (!current) { return; }
    if (mode === 'tajweed' && window.BayanTajweed) {
      window.BayanTajweed.render(sectBody, current.text, current.surah, current.ayah);
    } else if (mode === 'mutashabih' && window.BayanMutashabih) {
      window.BayanMutashabih.render(sectBody, current.surah, current.ayah);
    } else if (mode === 'fadl' && window.BayanFadl) {
      window.BayanFadl.render(sectBody, current.surah);
    } else if (mode === 'irab' && window.BayanIrab) {
      window.BayanIrab.render(sectBody, current.text, current.surah, current.ayah);
    }
  }

  function selectEdition(ed, showAbout) {
    edition = ed;
    remember(ed.id);
    mode = 'tafsir';
    paintSect();
    paintTabs();
    paintAbout(!!showAbout);
    loadTafsir();
  }

  /* ---------- جلب النص ---------- */

  function setState(message, isErr) {
    textEl.textContent = '';
    var p = el('span', 'ap__state' + (isErr ? ' ap__state--err' : ''), message);
    textEl.appendChild(p);
    if (isErr) {
      var retry = el('button', 'ap__retry', 'إعادة المحاولة');
      retry.type = 'button';
      retry.addEventListener('click', function () { loadTafsir(); });
      textEl.appendChild(document.createTextNode(' '));
      textEl.appendChild(retry);
    }
  }

  function cacheKey(slug, s, a) { return slug + '|' + s + '|' + a; }

  function getJson(url) {
    var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 15000) : null;
    return fetch(url, { mode: 'cors', credentials: 'omit', signal: ctrl ? ctrl.signal : undefined })
      .then(function (res) {
        if (timer) { clearTimeout(timer); }
        if (!res.ok) {
          var e = new Error('HTTP ' + res.status);
          e.status = res.status;
          throw e;
        }
        return res.json();
      })
      .then(function (data) {
        if (!data || typeof data.text !== 'string' || !data.text.trim()) {
          var e2 = new Error('empty');
          e2.status = 0;
          throw e2;
        }
        return data.text;
      })
      .catch(function (err) {
        if (timer) { clearTimeout(timer); }
        throw err;
      });
  }

  function loadTafsir() {
    if (!current) { return; }
    var s = current.surah;
    var a = current.ayah;
    var key = cacheKey(edition.slug, s, a);
    var myId = ++reqId;

    if (mem[key]) { textEl.textContent = mem[key]; return; }
    var d = loadDisk();
    if (d[key]) { mem[key] = d[key]; textEl.textContent = d[key]; return; }

    setState('بيحمّل تفسير ' + edition.name + '…', false);

    var rel = edition.slug + '/' + s + '/' + a;

    function done(text) {
      if (myId !== reqId) { return; }
      mem[key] = text;
      var dd = loadDisk();
      dd[key] = text;
      saveDisk();
      textEl.textContent = text;
    }

    function viaCdn(i, lastErr) {
      if (i >= CDN.length) { return Promise.reject(lastErr || new Error('cdn')); }
      return getJson(CDN[i] + '/tafsir/' + rel + '.json')
        .then(done)
        .catch(function (err) { return viaCdn(i + 1, err); });
    }

    /* الطلب الأول من نفس الأصل (Cloudflare Pages Function). لو الوسيط مش
       موجود — زي نسخة GitHub Pages — بنجيب من المصدر مباشرة. */
    getJson('/api/tafsir/' + rel).then(done).catch(function (err) {
      /* أي فشل من الوسيط (مش موجود، أو المصدر واقع) → نجيب من المصدر مباشرة */
      return viaCdn(0, err);
    }).catch(function (err) {
      if (myId !== reqId) { return; }
      var why = err && err.message ? ' · ' + err.message : '';
      setState('تعذّر تحميل التفسير. تأكّد من الاتصال بالإنترنت' + why, true);
    });
  }

  /* ---------- فتح/غلق ---------- */

  function verseText(li) {
    var p = li.querySelector('.verse__text');
    if (!p) { return ''; }
    var clone = p.cloneNode(true);
    var badge = clone.querySelector('.ayah__num');
    if (badge) { badge.parentNode.removeChild(badge); }
    return clone.textContent.replace(/\s+/g, ' ').trim();
  }

  function openPanel(li) {
    var s = Number(li.getAttribute('data-surah'));
    var a = Number(li.getAttribute('data-ayah'));
    if (!s || !a) { return; }
    var titleEl = document.getElementById('reader-title');
    var surahName = titleEl ? titleEl.textContent.trim() : ('سورة ' + s);
    current = { surah: s, ayah: a, text: verseText(li) };

    eyebrow.textContent = surahName + ' · الآية ' + a;
    ayahEl.textContent = current.text;
    paintAbout(false);

    var saved = rememberId();
    edition = EDITIONS[0];
    for (var i = 0; i < EDITIONS.length; i++) {
      if (EDITIONS[i].id === saved) { edition = EDITIONS[i]; }
    }
    mode = 'tafsir';
    paintSect();
    paintTabs();
    body.scrollTop = 0;
    root.hidden = false;
    document.body.classList.add('ap-open');
    closeBtn.focus({ preventScroll: true });
    loadTafsir();
  }

  function closePanel() {
    root.hidden = true;
    document.body.classList.remove('ap-open');
    reqId++;
  }

  function toast(message) {
    var t = document.getElementById('toast');
    if (!t) { return; }
    t.textContent = message;
    t.classList.add('is-shown');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.classList.remove('is-shown'); }, 2400);
  }

  closeBtn.addEventListener('click', closePanel);
  backdrop.addEventListener('click', closePanel);
  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape' && !root.hidden) { closePanel(); }
  });

  copyBtn.addEventListener('click', function () {
    if (!current) { return; }
    var txt = '﴿' + current.text + '﴾\n' + eyebrow.textContent;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function () { toast('تم نسخ الآية'); },
        function () { toast('مش قادر أنسخ'); });
    } else {
      toast('النسخ غير مدعوم في المتصفح');
    }
  });

  shareBtn.addEventListener('click', function () {
    if (!current) { return; }
    var url = location.origin + location.pathname + '#s' + current.surah;
    var payload = { title: eyebrow.textContent, text: '﴿' + current.text + '﴾\n' + eyebrow.textContent, url: url };
    if (navigator.share) {
      navigator.share(payload).catch(function () {});
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(payload.text + '\n' + url).then(function () {
        toast('تم نسخ الآية والرابط');
      }, function () { toast('مش قادر أشارك'); });
      return;
    }
    toast(url);
  });

  saveBtn.addEventListener('click', function () {
    if (!current) { return; }
    var li = document.querySelector('.verse[data-surah="' + current.surah + '"][data-ayah="' + current.ayah + '"]');
    if (!li) { return; }
    closePanel();
    bypass = true;
    try { li.click(); } finally { bypass = false; }
  });

  /* ---------- ربط الضغط على الآية ---------- */

  document.addEventListener('click', function (ev) {
    if (bypass) { return; }
    var t = ev.target;
    if (!t || !t.closest) { return; }
    if (t.closest('.ash__btn')) { return; }
    var li = t.closest('.verse');
    if (!li) { return; }
    ev.stopPropagation();
    ev.preventDefault();
    openPanel(li);
  }, true);

  document.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Enter' && ev.key !== ' ') { return; }
    var t = ev.target;
    if (!t || !t.closest) { return; }
    var li = t.closest('.verse');
    if (!li) { return; }
    ev.stopPropagation();
    ev.preventDefault();
    openPanel(li);
  }, true);
})();
