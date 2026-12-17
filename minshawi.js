/* المنشاوي — تبويب التلاوات.
   الفهرس والتوقيتات من minshawi-data.js (من موقع الشيخ)، والصوت بيتشبّك من
   نفس الموقع بالبثّ. نصّ الآيات من quran-data.js بتاع الموقع، وبيتحمّل أول
   مرة بس لما حد يشغّل تلاوة. ما فيش صوت مستضاف عندنا. */
(function () {
  'use strict';

  var DATA = window.MINSHAWI || { sections: [], items: [], sync: {} };
  var BASE = 'https://www.alminshawi.com/';
  var SECTIONS = DATA.sections || [];
  var ITEMS = DATA.items || [];
  var SYNC = DATA.sync || {};

  /* نصّ القسم الطويل: نفس كلام موقع الشيخ في صفحة «تلاوات مختارة» */
  var LONGDESC = {
    mukhtara: '<p>نخبةٌ من أجود تلاوات الشيخ المنشاوي رحمه الله، اختارها المحدِّث الشيخ أبو إسحاق الحويني رحمه الله، الذي كان من أعرف الناس بتلاواته وأشدِّهم تعلُّقًا بها، وكان يحبُّ أن يستمع إليها دون أن يملَّ من تكرارها، حتى بقي أثرُ سماعها ظاهرًا في صوته هو نفسه.</p>' +
      '<p>وللشيخ المنشاوي بابٌ خاص ضمن سيرة الشيخ أبي إسحاق الحويني رحمه الله، على <a href="https://www.alhuwayni.com" target="_blank" rel="noopener noreferrer">alhuwayni.com</a>.</p>'
  };

  var AR = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  function ar(n) { return String(n).replace(/[0-9]/g, function (d) { return AR[+d]; }); }
  function mmss(sec) {
    if (!isFinite(sec) || sec < 0) { return '٠:٠٠'; }
    var m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    return ar(m) + ':' + (s < 10 ? '٠' : '') + ar(s);
  }

  var el = {
    links: document.getElementById('mnsh-links'),
    stats: document.getElementById('mnsh-stats'),
    title: document.getElementById('mnsh-title'),
    count: document.getElementById('mnsh-count'),
    desc: document.getElementById('mnsh-desc'),
    introImg: document.getElementById('mnsh-intro-img'),
    list: document.getElementById('mnsh-list'),
    empty: document.getElementById('mnsh-empty'),
    q: document.getElementById('mnsh-q'),
    quran: document.getElementById('mnsh-quran'),
    quranTab: document.getElementById('mnsh-quran-tab'),
    quranBody: document.getElementById('mnsh-quran-body'),
    quranNote: document.getElementById('mnsh-quran-note'),
    player: document.getElementById('mnsh-player'),
    wave: document.getElementById('mnsh-wave'),
    audio: document.getElementById('mnsh-audio'),
    pTitle: document.getElementById('mnsh-p-title'),
    pSub: document.getElementById('mnsh-p-sub'),
    pPlay: document.getElementById('mnsh-p-play'),
    pBack: document.getElementById('mnsh-p-back'),
    pFwd: document.getElementById('mnsh-p-fwd'),
    pMute: document.getElementById('mnsh-p-mute'),
    pDl: document.getElementById('mnsh-p-dl'),
    pClose: document.getElementById('mnsh-p-close'),
    pCur: document.getElementById('mnsh-p-cur'),
    pDur: document.getElementById('mnsh-p-dur'),
    live: document.getElementById('live')
  };
  if (!el.list) { return; }

  var forcedSec = (/[?&]sec=([a-z0-9-]+)/.exec(location.search) || [])[1];
  var state = { section: (forcedSec && SECTIONS.some(function (x) { return x.id === forcedSec; }) ? forcedSec : (SECTIONS[0] && SECTIONS[0].id) || ''), q: '', playing: null, stamps: [], offset: 0, verses: [], liveVerse: -1, quranLoading: false, timed: false };

  function sectionById(id) {
    for (var i = 0; i < SECTIONS.length; i++) { if (SECTIONS[i].id === id) { return SECTIONS[i]; } }
    return null;
  }
  function itemById(id) {
    for (var i = 0; i < ITEMS.length; i++) { if (ITEMS[i].id === id) { return ITEMS[i]; } }
    return null;
  }
  function surahName(n) {
    var Q = window.QURAN_DATA;
    if (!Q || !Q.surahs || !Q.surahs[n - 1]) { return 'سورة ' + n; }
    return Q.surahs[n - 1].name;
  }

  /* ---------- القائمة الجانبية ---------- */

  function sidebar() {
    var html = '<p class="mnsh-links__title">الأقسام</p>';
    SECTIONS.forEach(function (s) {
      html += '<button class="mnsh-link" type="button" data-sec="' + s.id + '" aria-current="' +
        (s.id === state.section ? 'true' : 'false') + '">' +
        '<span class="mnsh-link__t">' + s.title + '</span>' +
        '<b>' + ar(s.count) + '</b>' +
        (s.desc ? '<span class="mnsh-link__d">' + s.desc + '</span>' : '') + '</button>';
    });
    html += '<a class="mnsh-link mnsh-link--out" href="https://www.alminshawi.com/%D8%A7%D9%84%D8%B3%D9%8A%D8%B1%D8%A9" target="_blank" rel="noopener noreferrer">اقرأ السيرة</a>';
    el.links.innerHTML = html;
    /* صف أرقام تحت البحث. الرقم الوحيد اللي بنعرضه دلوقتي هو عدد التسجيلات،
       ومحسوب من البيانات نفسها (ITEMS) مش مكتوب بالإيد. الزيارات والمتصفحون
       محتاجين عدّاد عام من العامل، ولسه مش مفعّل، فمش بنحطّ مكانهم رقم وهمي. */
    el.stats.innerHTML =
      '<span class="mnsh-stat">' +
        '<svg class="mnsh-stat__ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
          '<circle cx="12" cy="12" r="8.4" fill="none" stroke="currentColor" stroke-width="1.6"/>' +
          '<circle cx="12" cy="12" r="2.6" fill="currentColor"/>' +
        '</svg>' +
        '<b>' + ar(ITEMS.length) + '</b> تسجيلًا' +
      '</span>' +
      '<span class="mnsh-stat mnsh-stat--soft">في ' + ar(SECTIONS.length) + ' أقسام</span>' +
      '<span class="mnsh-stat mnsh-stat--soft">الفهرس من موقع الشيخ</span>';
    paintLiveStats();
  }


  /* ---------- أرقام العدّاد الحقيقية ----------
     بتتجاب من /api/public-stats (دالة على نفس النطاق بتكلّم عامل العدّاد على
     الخادم). لو المسار مقفول أو فشل، الصف بيفضل بعدد التسجيلات وبس — مفيش
     رقم وهمي ولا خانة فاضية. */
  /* أسماء المدن بالعربي زي ما كلاودفلير بترجّعها بالإنجليزي، واللي مش في
     القايمة بيتعرض زي ما هو. المدينة تقدير من مزوّد الإنترنت، مش عنوان. */
  var CITY_AR = {
    'Alexandria': 'الإسكندرية', 'Cairo': 'القاهرة', 'Giza': 'الجيزة', 'Nubaria': 'النوبارية',
    'Al Khuşūş': 'الخصوص', 'Al Khusus': 'الخصوص', 'Idkū': 'إدكو', 'Idku': 'إدكو',
    'Al Maḩallah al Kubrá': 'المحلة الكبرى', 'Al Mahallah al Kubra': 'المحلة الكبرى',
    'Ţanţā': 'طنطا', 'Tanta': 'طنطا', 'Damanhūr': 'دمنهور', 'Al Manşūrah': 'المنصورة',
    'Kafr ad Dawwār': 'كفر الدوار', 'Kafr ad Dawwar': 'كفر الدوار', 'Rashīd': 'رشيد', 'Rashid': 'رشيد',
    'Al ‘Āshir min Ramaḑān': 'العاشر من رمضان', 'Bilbays': 'بلبيس', 'Banhā': 'بنها',
    'Ad Dilinjāt': 'الدلنجات', 'Ad Dilinjat': 'الدلنجات', 'Ismailia': 'الإسماعيلية',
    'Al Ismā‘īlīyah': 'الإسماعيلية', 'Zagāzīq': 'الزقازيق', 'Al Qāhirah': 'القاهرة',
    'San Jose': 'سان خوسيه', 'San Francisco': 'سان فرانسيسكو', 'New York': 'نيويورك',
    'Ashburn': 'أشبورن', 'Des Moines': 'دي موين', 'Frankfurt am Main': 'فرانكفورت', 'London': 'لندن', 'Paris': 'باريس',
    'Amsterdam': 'أمستردام', 'Singapore': 'سنغافورة', 'Mumbai': 'مومباي', 'Istanbul': 'إسطنبول',
    'Nubariyah': 'النوبارية', 'Tanta': 'طنطا', 'Al Mansurah': 'المنصورة', 'Mansoura': 'المنصورة',
    'Damanhur': 'دمنهور', 'Kafr el-Sheikh': 'كفر الشيخ', 'Zagazig': 'الزقازيق', 'Banha': 'بنها',
    'Shubra El Kheima': 'شبرا الخيمة', 'Port Said': 'بورسعيد', 'Suez': 'السويس', 'Ismailia': 'الإسماعيلية',
    'Luxor': 'الأقصر', 'Aswan': 'أسوان', 'Hurghada': 'الغردقة', 'Asyut': 'أسيوط', 'Sohag': 'سوهاج',
    'Al Minya': 'المنيا', 'Riyadh': 'الرياض', 'Jeddah': 'جدة', 'Mecca': 'مكة', 'Medina': 'المدينة',
    'Dubai': 'دبي', 'Doha': 'الدوحة', 'Kuwait City': 'الكويت', 'Amman': 'عمّان', 'Baghdad': 'بغداد',
    'Casablanca': 'الدار البيضاء', 'Tunis': 'تونس', 'Algiers': 'الجزائر', 'Khartoum': 'الخرطوم'
  };
  function cityName(c) {
    if (!c) { return ''; }
    return CITY_AR[c] || c;
  }
  var COUNTRY_AR = {
    EG: 'مصر', SA: 'السعودية', AE: 'الإمارات', KW: 'الكويت', QA: 'قطر', BH: 'البحرين', OM: 'عمان',
    JO: 'الأردن', LB: 'لبنان', SY: 'سوريا', PS: 'فلسطين', IQ: 'العراق', YE: 'اليمن', SD: 'السودان',
    LY: 'ليبيا', TN: 'تونس', DZ: 'الجزائر', MA: 'المغرب', MR: 'موريتانيا', SO: 'الصومال',
    TR: 'تركيا', US: 'أمريكا', GB: 'بريطانيا', DE: 'ألمانيا', FR: 'فرنسا', CA: 'كندا',
    NL: 'هولندا', SE: 'السويد', AU: 'أستراليا', MY: 'ماليزيا', ID: 'إندونيسيا', PK: 'باكستان',
    IN: 'الهند', NG: 'نيجيريا', ZA: 'جنوب أفريقيا', BR: 'البرازيل', RU: 'روسيا', CN: 'الصين'
  };
  function countryName(k) {
    if (!k) { return ''; }
    return COUNTRY_AR[String(k).toUpperCase()] || String(k).toUpperCase();
  }
  /* «المدينة، البلد» — ولو المدينة مش معروفة يبقى البلد لوحده. */
  function placeName(c, k) {
    var city = cityName(c);
    var country = countryName(k);
    if (city && country) { return city + '، ' + country; }
    return city || country || '';
  }

  var liveStatsStarted = false;
  function paintLiveStats() {
    if (liveStatsStarted || !el.stats || !window.fetch) { return; }
    liveStatsStarted = true;

    function item(cls, inner) {
      var span = document.createElement('span');
      span.className = 'mnsh-stat ' + cls;
      span.innerHTML = inner;
      return span;
    }

    function ensureRow() {
      var row = document.getElementById('mnsh-live');
      if (row) { return row; }
      row = document.createElement('span');
      row.id = 'mnsh-live';
      row.className = 'mnsh-live';
      row.innerHTML =
        '<span class="mnsh-stat mnsh-stat--live" id="mnsh-stat-now">' +
          '<span class="mnsh-stat__dot" aria-hidden="true"></span><b>—</b> يتصفحون الآن</span>' +
        '<span class="mnsh-stat" id="mnsh-stat-visits">' +
          '<svg class="mnsh-stat__ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
            '<path d="M3.6 17.4 9 11.7l3.4 3.2 7.9-8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>' +
            '<path d="M15.6 6.9h4.8v4.7" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>' +
          '</svg><b>—</b> إجمالي الزيارات</span>' +
        '<span class="mnsh-stat mnsh-stat--cities" id="mnsh-stat-cities" hidden></span>';
      el.stats.appendChild(row);
      return row;
    }

    function paint(d) {
      if (!d || !d.ok) { return false; }
      /* العدّاد ما ينقصش قدام الزائر: بنحفظ أعلى رقم شفناه في المتصفح، ولو
         السيرفر رجّع أقل (توزيع KV) بنعرض الأعلى. */
      try {
        var mk = 'bn_visits_max';
        var mx = Number(window.localStorage.getItem(mk) || 0);
        if (typeof d.visits === 'number') {
          if (d.visits < mx) { d.visits = mx; } else { window.localStorage.setItem(mk, String(d.visits)); }
        }
      } catch (e) { /* التخزين مقفول: نعرض اللي جاي */ }
      ensureRow();
      var nowEl = document.getElementById('mnsh-stat-now');
      var visEl = document.getElementById('mnsh-stat-visits');
      if (nowEl && typeof d.now === 'number' && d.now >= 0) {
        nowEl.querySelector('b').textContent = ar(d.now);
      }
      if (visEl && typeof d.visits === 'number' && d.visits >= 0) {
        visEl.querySelector('b').textContent = ar(d.visits);
      }
      var cityEl = document.getElementById('mnsh-stat-cities');
      if (cityEl) {
        var list = (d.cities || []).filter(function (x) { return x && (x.c || x.k) && x.n > 0; });
        if (list.length) {
          var parts = list.map(function (x) { return ar(x.n) + ' ' + placeName(x.c, x.k); });
          cityEl.innerHTML = '<b class="mnsh-stat__citylbl">' + parts.join(' · ') + '</b>' +
            '<span class="mnsh-stat__caveat">تقدير تقريبي من مزوّد الإنترنت</span>';
          cityEl.hidden = false;
        } else {
          cityEl.hidden = true;
        }
      }
      return true;
    }

    function pull() {
      fetch('/api/public-stats', { headers: { 'Accept': 'application/json' }, cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(paint)
        .catch(function () { /* العدّاد مش متاح: الصف بيفضل بعدد التسجيلات */ });
    }

    pull();
    /* زيارة الواحد بتتحسب بعد ثواني من فتح الصفحة، فبنعيد السؤال مرة بعد 8 ثواني،
       وبعد كده كل دقيقة وهي الصفحة ظاهرة قدامه. */
    setTimeout(pull, 8000);
    setInterval(function () {
      if (document.visibilityState === 'visible') { pull(); }
    }, 60000);
  }

  /* ---------- القائمة الرئيسية ---------- */

  function meta(a) {
    var bits = [];
    if (a.v) { bits.push(a.v); }
    if (a.y) { bits.push(a.y); }
    return bits.join(' · ');
  }

  function render() {
    var q = state.q.trim();
    var rows = ITEMS.filter(function (a) {
      if (a.s !== state.section) { return false; }
      if (!q) { return true; }
      return (a.t + ' ' + a.v + ' ' + a.y).indexOf(q) !== -1;
    });

    var sec = sectionById(state.section);
    el.title.textContent = sec ? sec.title : '';
    el.count.textContent = ar(rows.length) + ' تسجيلًا';
    el.desc.innerHTML = LONGDESC[state.section] || (sec && sec.desc ? '<p>' + sec.desc + '</p>' : '');

    var huw = state.section === 'mukhtara';
    el.introImg.src = huw ? 'mnsh-huwayni.jpg' : 'mnsh-portrait.jpg';
    el.introImg.alt = huw ? 'الشيخ أبو إسحاق الحويني' : 'الشيخ محمد صديق المنشاوي';
    el.introImg.width = huw ? 720 : 541;
    el.introImg.height = huw ? 540 : 567;
    el.introImg.classList.toggle('mnsh-intro__img--wide', huw);
    var bio = document.getElementById('mnsh-bio');
    var intro = document.querySelector('.mnsh-intro');
    var media = document.querySelector('.mnsh-intro__media');
    if (bio && intro && media) {
      /* في «تلاوات مختارة» الصورة (الحويني) بتطلع فوق الكارت جوّه .mnsh-intro
         نفسه، عشان كلام القسم يلفّ حواليها زي سيرة المنشاوي، مش يسيب فراغ. */
      if (huw) {
        if (media.parentNode !== intro) { intro.insertBefore(media, intro.firstChild); }
      } else if (media.parentNode !== bio) {
        var bt = bio.querySelector('.mnsh-bio__text');
        bio.insertBefore(media, bt || null);
      }
      intro.classList.toggle('is-huwayni', huw);
      bio.hidden = false;
      bio.classList.toggle('is-huwayni', huw);
    }

    var html = '';
    rows.forEach(function (a) {
      var num = /^\d+$/.test(String(a.n)) ? ar(a.n) : '·';
      html += '<div class="mnsh-row' + (a.id === state.playing ? ' is-on' : '') + '" data-key="' + a.k + '" data-id="' + a.id + '" data-title="' + a.t + '" role="button" tabindex="0">' +
        '<span class="mnsh-row__num">' + num + '</span>' +
        '<span class="mnsh-row__body"><span class="mnsh-row__name">' + a.t + '</span>' +
        '<span class="mnsh-row__meta">' + meta(a) + '</span></span>' +
        '<span class="mnsh-row__dur">' + (a.d || '') + '</span>' +
        '<a class="mnsh-row__dl" href="' + BASE + 'media/index.php?k=' + a.k + '&dl=1" target="_blank" rel="noopener noreferrer" aria-label="تحميل: ' + a.t + '" title="تحميل">⤓</a>' +
        '</div>';
    });
    el.list.innerHTML = html;
    el.empty.hidden = rows.length > 0;
  }

  /* ---------- نصّ الآيات والتتبّع ---------- */

  function loadQuran(cb) {
    if (window.QURAN_DATA) { cb(); return; }
    if (state.quranLoading) { return; }
    state.quranLoading = true;
    var s = document.createElement('script');
    s.src = 'quran-data.js';
    s.onload = function () { state.quranLoading = false; cb(); };
    s.onerror = function () { state.quranLoading = false; };
    document.body.appendChild(s);
  }

  function renderVerses(surah, from, to) {
    var Q = window.QURAN_DATA;
    if (!Q || !Q.surahs || !Q.surahs[surah - 1]) { return; }
    var ayahs = Q.surahs[surah - 1].ayahs;
    var html = '';
    for (var i = 1; i <= ayahs.length; i++) {
      if (from && (i < from || i > to)) { continue; }
      html += '<span class="v" data-n="' + i + '">' + ayahs[i - 1] +
        '<span class="ayah" role="img" aria-label="الآية ' + ar(i) + '">' +
        '<span class="ayah__n">' + ar(i) + '</span></span></span> ';
    }
    el.quranBody.innerHTML = html;
    el.quranTab.textContent = Q.surahs[surah - 1].name;
    el.quran.hidden = false;
    state.verses = Array.prototype.slice.call(el.quranBody.querySelectorAll('.v'));
    state.liveVerse = -1;
    announceAyah(0);
  }

  function syncFor(assetId, surah) {
    var s = SYNC[assetId];
    if (!s || !s.recitation || !s.surah) { return null; }
    return { rec: s.recitation, surah: s.surah, offset: s.offsetMs || 0 };
  }

  function loadStamps(sync, asset) {
    state.stamps = [];
    /* مش كل تسجيل عنده توقيتات: sync ممكن يكون null، فمنقيسش offset قبل ما نتأكد. */
    if (!sync || !sync.rec || !sync.surah) {
      state.timed = false;
      state.offset = 0;
      el.quranNote.textContent = 'التظليل غير متاح لهذا التسجيل، والنص معروض للقراءة';
      announceAyah(0);
      return;
    }
    /* فيه توقيتات في السكة: الصندوق العائم يقدر يظهر من أول ضغطة تشغيل. */
    state.timed = true;
    state.offset = sync.offset || 0;
    el.quranNote.textContent = '…';
    fetch('/api/mnsh/timings?rec=' + sync.rec + '&surah=' + sync.surah)
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j || !j.ok || !j.data || !j.data.timestamps) { throw new Error('no'); }
        state.stamps = j.data.timestamps;
        el.quranNote.textContent = 'التظليل يعمل مع التلاوة';
        if (!el.audio.paused) { markVerse(); }
      })
      .catch(function () {
        state.timed = false;
        state.stamps = [];
        el.quranNote.textContent = 'التظليل غير متاح لهذا التسجيل، والنص معروض للقراءة';
        announceAyah(0);
      });
  }

  /* بنبلّغ الصندوق العائم بالآية اللي بتتلا دلوقتي — نفس الآية اللي عليها
     is-live. نصّها من نفس بيانات المصحف المرسومة في الصفحة. */
  function announceAyah(idx) {
    var text = '', name = '', i, v, clone, num;
    if (idx > 0) {
      for (i = 0; i < state.verses.length; i++) {
        if (parseInt(state.verses[i].getAttribute('data-n'), 10) === idx) {
          v = state.verses[i];
          clone = v.cloneNode(true);
          num = clone.querySelector('.ayah');
          if (num && num.parentNode) { num.parentNode.removeChild(num); }
          text = (clone.textContent || '').trim();
          break;
        }
      }
      name = el.quranTab ? (el.quranTab.textContent || '').trim() : '';
    }
    try {
      document.dispatchEvent(new CustomEvent('binyan:ayah', {
        detail: { verse: idx > 0 ? idx : 0, text: text, surahName: name }
      }));
    } catch (e) { }
  }

  function markVerse() {
    if (!state.stamps.length || !state.verses.length) { return; }
    var t = el.audio.currentTime * 1000 - state.offset;
    var idx = -1;
    for (var i = 0; i < state.stamps.length; i++) {
      var st = state.stamps[i];
      if (t >= st.from && t < st.to) { idx = st.key ? parseInt(String(st.key).split(':')[1], 10) : i + 1; break; }
    }
    /* أول ثانية أو ثانيتين من التلاوة بتكون قبل أول توقيت، فالصندوق العائم
       ما كانش يظهر غير بعدها. بنعتبر أول آية هي الحالية من أول لحظة تشغيل. */
    if (idx < 0 && !el.audio.paused && state.stamps.length) {
      var st0 = state.stamps[0];
      idx = st0 && st0.key ? parseInt(String(st0.key).split(':')[1], 10) : 1;
      if (!idx || idx < 1) { idx = 1; }
    }
    if (idx === state.liveVerse) { return; }
    state.liveVerse = idx;
    state.verses.forEach(function (v) {
      v.classList.toggle('is-live', parseInt(v.getAttribute('data-n'), 10) === idx);
    });
    announceAyah(idx);
    var live = el.quranBody.querySelector('.v.is-live');
    if (live && live.scrollIntoView) { live.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
  }

  /* ---------- المشغّل ---------- */

  var WAVE_BARS = 64;
  function buildWave(seed) {
    var html = '';
    var h = 0;
    for (var i = 0; i < String(seed).length; i++) { h = (h * 31 + String(seed).charCodeAt(i)) % 9973; }
    for (var k = 0; k < WAVE_BARS; k++) {
      h = (h * 1103515245 + 12345) % 2147483648;
      var v = 22 + (h % 78);
      html += '<i style="height:' + v + '%"></i>';
    }
    el.wave.innerHTML = html;
  }

  function paintWave() {
    var bars = el.wave.children;
    var d = el.audio.duration;
    var p = d && isFinite(d) ? el.audio.currentTime / d : 0;
    var on = Math.round(p * bars.length);
    for (var i = 0; i < bars.length; i++) { bars[i].classList.toggle('on', i < on); }
    el.wave.setAttribute('aria-valuenow', String(Math.round(p * 100)));
  }

  function play(asset) {
    state.playing = asset.id;
    el.pTitle.textContent = asset.t;
    var sec = sectionById(asset.s);
    el.pSub.textContent = sec ? sec.title : '';
    el.player.hidden = false;
    if (el.audio.getAttribute('data-key') !== asset.k) {
      el.audio.setAttribute('data-key', asset.k);
      el.audio.src = BASE + 'media/index.php?k=' + asset.k;
      buildWave(asset.k);
    }
    var p = el.audio.play();
    if (p && p.catch) { p.catch(function () { el.pPlay.textContent = '▶'; }); }

    Array.prototype.forEach.call(el.list.querySelectorAll('.mnsh-row'), function (row) {
      row.classList.toggle('is-on', row.getAttribute('data-id') === asset.id);
    });

    var sync = syncFor(asset.id, asset.n);
    var surah = parseInt(asset.n, 10);
    if (!surah) { el.quran.hidden = true; return; }
    loadQuran(function () {
      renderVerses(surah);
      loadStamps(sync, asset);
    });
  }

  el.list.addEventListener('click', function (ev) {
    if (ev.target.closest('.mnsh-row__dl')) { return; }
    var row = ev.target.closest('.mnsh-row');
    if (!row) { return; }
    var a = itemById(row.getAttribute('data-id'));
    if (a) { play(a); }
  });
  el.list.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Enter' && ev.key !== ' ') { return; }
    var row = ev.target.closest('.mnsh-row');
    if (!row) { return; }
    ev.preventDefault();
    var a = itemById(row.getAttribute('data-id'));
    if (a) { play(a); }
  });

  el.links.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-sec]');
    if (!b) { return; }
    state.section = b.getAttribute('data-sec');
    previewVerses();
    Array.prototype.forEach.call(el.links.querySelectorAll('[data-sec]'), function (c) {
      c.setAttribute('aria-current', c === b ? 'true' : 'false');
    });
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  el.q.addEventListener('input', function () { state.q = el.q.value; render(); });

  el.pPlay.addEventListener('click', function () {
    if (el.audio.paused) { el.audio.play(); } else { el.audio.pause(); }
  });
  el.pBack.addEventListener('click', function () { el.audio.currentTime = Math.max(0, el.audio.currentTime - 10); });
  el.pFwd.addEventListener('click', function () { el.audio.currentTime = Math.min(el.audio.duration || 0, el.audio.currentTime + 10); });
  el.pMute.addEventListener('click', function () {
    el.audio.muted = !el.audio.muted;
    el.pMute.textContent = el.audio.muted ? '🔇' : '🔊';
  });
  /* تحميل التلاوة اللي بتشتغل دلوقتي: بنمرّر على دالة على نفس النطاق، لأن الصوت
     على موقع الشيخ (نطاق تاني) والمتصفح ما بيحترمش download عبر النطاقات. */
  if (el.pDl) {
    el.pDl.addEventListener('click', function () {
      var asset = itemById(state.playing);
      if (!asset || !asset.k) { return; }
      var sec = sectionById(asset.s);
      var name = asset.t || 'تلاوة';
      if (sec && sec.title) { name = name + ' - ' + sec.title; }
      name = name.replace(/[\\/:*?"<>|]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 90);
      location.href = '/api/tilawa-download?k=' + encodeURIComponent(asset.k) +
        '&n=' + encodeURIComponent(name + '.mp3');
    });
  }

  el.pClose.addEventListener('click', function () {
    el.audio.pause();
    el.audio.removeAttribute('src');
    el.audio.setAttribute('data-key', '');
    el.player.hidden = true;
    el.quran.hidden = true;
    state.playing = null;
    Array.prototype.forEach.call(el.list.querySelectorAll('.mnsh-row.is-on'), function (r) { r.classList.remove('is-on'); });
  });

  el.wave.addEventListener('click', function (ev) {
    var d = el.audio.duration;
    if (!d || !isFinite(d)) { return; }
    var box = el.wave.getBoundingClientRect();
    var x = ev.clientX - box.left;
    el.audio.currentTime = Math.max(0, Math.min(d, (x / box.width) * d));
    paintWave();
  });

  el.audio.addEventListener('play', function () {
    el.pPlay.textContent = '❚❚';
    el.pPlay.setAttribute('aria-label', 'إيقاف مؤقت');
    /* أول ضغطة تشغيل: الصندوق العائم يظهر فورًا بالآية الأولى، حتى قبل ما
       توقيتات الآيات توصل من الشبكة (البقرة مثلًا بتتأخر). markVerse بيصحّح
       الآية بعدين لو التلاوة ماشية في مكان تاني. */
    if (state.timed && !state.stamps.length) { announceAyah(1); }
    markVerse();
  });
  el.audio.addEventListener('pause', function () { el.pPlay.textContent = '▶'; el.pPlay.setAttribute('aria-label', 'تشغيل'); announceAyah(0); });
  el.audio.addEventListener('loadedmetadata', function () { el.pDur.textContent = mmss(el.audio.duration); });
  el.audio.addEventListener('timeupdate', function () {
    el.pCur.textContent = mmss(el.audio.currentTime);
    paintWave();
    markVerse();
  });

  /* اللوحة بتظهر من أول ما الصفحة تفتح على السورة اللي في أول التلاوات،
     من غير تشغيل؛ التتبّع بيبدأ لما حد يشغّل. */
  function previewVerses() {
    var first = null;
    for (var i = 0; i < ITEMS.length; i++) {
      if (ITEMS[i].s === state.section && parseInt(ITEMS[i].n, 10)) { first = ITEMS[i]; break; }
    }
    if (!first) { el.quran.hidden = true; return; }
    loadQuran(function () {
      renderVerses(parseInt(first.n, 10));
      el.quranNote.textContent = 'النص معروض للقراءة، ويبدأ التظليل عند تشغيل التلاوة';
    });
  }

  /* الأقسام في الموبايل بتيجي بعد كتلة صورة الشيخ ووصفه؛ وعلى الشاشات الكبيرة
     تفضل في العمود الجانبي زي ما هي. */
  var narrow = window.matchMedia('(max-width: 61.99rem)');
  function placeLinks() {
    if (!el.links || !el.stats) { return; }
    var intro = document.querySelector('.mnsh-intro');
    var side = document.querySelector('.mnsh-side');
    if (!intro || !side || !intro.parentNode) { return; }
    if (narrow.matches) {
      /* الكروت وسطر الإحصاء بينزلوا مع بعض تحت كتلة الصورة والسيرة. */
      intro.parentNode.insertBefore(el.links, intro.nextSibling);
      el.links.parentNode.insertBefore(el.stats, el.links.nextSibling);
      el.links.classList.add('mnsh-links--inflow');
      el.stats.classList.add('mnsh-stats--inflow');
    } else {
      side.appendChild(el.links);
      side.appendChild(el.stats);
      el.links.classList.remove('mnsh-links--inflow');
      el.stats.classList.remove('mnsh-stats--inflow');
    }
  }

  sidebar();
  placeLinks();
  if (narrow.addEventListener) { narrow.addEventListener('change', placeLinks); }
  else if (narrow.addListener) { narrow.addListener(placeLinks); }
  render();
  previewVerses();
})();

/* ---------- حالة «بيتشغّل» على المشغّل ----------
   الكانفس القديم (الجمرات الذهبية) اتشال خلاص. اللي فاضل هنا علامة التشغيل
   اللي المشغّل بيلقط منها الضوء بس. */
(function () {
  var panel = document.getElementById('mnsh-quran');
  var audio = document.getElementById('mnsh-audio');
  var player = document.getElementById('mnsh-player');
  if (!panel || !audio) { return; }
  function mark(on) {
    panel.classList.toggle('is-playing', on);
    if (player) { player.classList.toggle('is-playing', on); }
  }
  audio.addEventListener('play', function () { mark(true); });
  audio.addEventListener('playing', function () { mark(true); });
  audio.addEventListener('pause', function () { mark(false); });
  audio.addEventListener('ended', function () { mark(false); });
})();
