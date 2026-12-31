


 
(function () {
  'use strict';

  var DATA = window.MINSHAWI || { sections: [], items: [], sync: {} };
  var BASE = 'https://www.alminshawi.com/';
  var SECTIONS = DATA.sections || [];
  var ITEMS = DATA.items || [];
  var SYNC = DATA.sync || {};

   
  /* أوصاف الأقسام: نصّ الموقع الرسمي نفسه — سطر مختصر + تفصيل مخفي وراء «اقرأ المزيد» */
  var SITE_DESC = {
    murattal: {
      short: 'الختمة الكاملة بصوت الشيخ، نسخة الإذاعة المصرية.',
      long: 'الختمة الكاملة لصوت الشيخ محمد صدِّيق المنشاوي رحمه الله، برواية حفص عن عاصم. سجَّلها الشيخ سنة ١٩٦٥م. تُعدُّ من أشهر المصاحف المرتَّلة وأوسعها انتشارًا في العالم الإسلامي، ومرجعًا للحفَّاظ والمعلِّمين على مدى أكثر من نصف قرن.'
    },
    jadid: {
      short: 'فقرات من المصحف سجلها الشيخ بأداء جديد متميز.',
      long: 'نسخةٌ محسَّنة في اثنين وثلاثين شريطًا من المصحف المرتَّل، طلب الشيخُ إعادة تسجيلها بنفسه ودون أجرٍ سنة ١٩٦٦م سعيًا للكمال، فأُجيزت سنة ١٩٦٧م، لكنها ظلَّت حبيسة الأرشيف عقودًا طويلة.'
    },
    mujawwad: {
      short: 'الختمة المجوَّدة تُظهر براعة الأداء وإحكام التجويد.',
      long: 'ختمةٌ قرآنية مجوَّدة سجَّلها الشيخ بالإذاعة المصرية، تُظهر براعته في تلوين الصوت وتنويع القراءات وإحكام الوقف والابتداء. سجَّلها كاملةً تقريبًا، ولم ينقص منها إلا قدرٌ يسير، أكمل مواضعها الناقصة بأصوات قراء آخرين قريبين من صوته.'
    },
    studio: {
      short: 'تسجيلات في إذاعات مصر وسوريا وليبيا والعراق.',
      long: 'ما يزيد على مائتي تسجيلٍ إذاعي للشيخ في محطات إسلامية مختلفة، من مصر وسوريا وليبيا والعراق إلى إذاعة بي بي سي بلندن، توثِّق رحلته الطويلة مع الأثير منذ التحاقه بالإذاعة المصرية سنة ١٩٥٣م.'
    },
    hafalat: {
      short: 'تسجيلات من المساجد واللقاءات والمناسبات داخل مصر وخارجها.',
      long: 'ما يربو على ثلاثمائة تسجيلٍ من محافله ومساجده الحيَّة، داخل مصر وخارجها، في فلسطين وسوريا وليبيا والكويت والعراق وغيرها، توثِّق أثر صوته في قلوب الجماهير التي التفَّت حوله من إسنا إلى القدس، ومن طرابلس إلى بغداد.'
    },
    mukhtara: {
      short: 'نخبةٌ من أجود تلاواته التي اختارها الشيخ الحويني وداوم على سماعها.',
      long: 'نخبةٌ من أجود تلاوات الشيخ المنشاوي رحمه الله، اختارها المحدِّث الشيخ أبو إسحاق الحويني رحمه الله، الذي كان من أعرف الناس بتلاواته وأشدِّهم تعلُّقًا بها، وكان يحبُّ أن يستمع إليها دون أن يملَّ من تكرارها، حتى بقي أثرُ سماعها ظاهرًا في صوته هو نفسه.'
    }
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
    secsCount: document.getElementById('mnsh-secs-count'),
    hero: document.getElementById('mnsh-hero'),
    imgCap: document.getElementById('mnsh-img-cap'),
    stats: document.getElementById('mnsh-stats'),
    title: document.getElementById('mnsh-list-title'),
    count: document.getElementById('mnsh-count'),
    desc: document.getElementById('mnsh-desc'),
    introImg: document.getElementById('mnsh-intro-img'),
    name: document.getElementById('mnsh-name'),
    bio: document.getElementById('mnsh-bio'),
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

   

  function chips() {
    var html = '';
    SECTIONS.forEach(function (s) {
      html += '<button class="mnsh-chip" type="button" data-sec="' + s.id + '" aria-current="' +
        (s.id === state.section ? 'true' : 'false') + '">' +
        '<span class="mnsh-chip__t">' + s.title + '</span>' +
        '<span class="mnsh-chip__n">' + ar(s.count) + '</span></button>';
    });
    el.links.innerHTML = html;
    if (el.secsCount) {
      el.secsCount.textContent = ar(SECTIONS.length) + ' مجموعات · ' + ar(ITEMS.length) + ' تسجيلًا';
    }

    if (el.stats) {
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
          '</svg><b>—</b> إجمالي الزيارات</span>';
      el.stats.appendChild(row);
      return row;
    }

    function paint(d) {
      if (!d || !d.ok) { return false; }
      
 
      try {
        var mk = 'bn_visits_max';
        var mx = Number(window.localStorage.getItem(mk) || 0);
        if (typeof d.visits === 'number') {
          if (d.visits < mx) { d.visits = mx; } else { window.localStorage.setItem(mk, String(d.visits)); }
        }
      } catch (e) {   }
      ensureRow();
      var nowEl = document.getElementById('mnsh-stat-now');
      var visEl = document.getElementById('mnsh-stat-visits');
      if (nowEl && typeof d.now === 'number' && d.now >= 0) {
        nowEl.querySelector('b').textContent = ar(d.now);
      }
      if (visEl && typeof d.visits === 'number' && d.visits >= 0) {
        visEl.querySelector('b').textContent = ar(d.visits);
      }
      return true;
    }

    function pull() {
      fetch('/api/public-stats', { headers: { 'Accept': 'application/json' }, cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(paint)
        .catch(function () {   });
    }

    pull();
    
 
    setTimeout(pull, 8000);
    setInterval(function () {
      if (document.visibilityState === 'visible') { pull(); }
    }, 60000);
  }

   

  function meta(a) {
    var bits = [];
    if (a.v) { bits.push(a.v); }
    if (a.y) { bits.push(ar(a.y)); }
    return bits.join(' · ');
  }


  function durText(a) {
    return a.d ? ar(String(a.d)) : '';
  }

  function savedKey() {
    try {
      var st = JSON.parse(window.localStorage.getItem('mnsh-now') || 'null');
      return (st && st.k) ? st.k : '';
    } catch (e) { return ''; }
  }

  if (el.desc) {
    el.desc.addEventListener('click', function (ev) {
      var btn = ev.target.closest ? ev.target.closest('.mnsh-desc__toggle') : null;
      if (!btn) { return; }
      var box = document.getElementById('mnsh-desc-more');
      if (!box) { return; }
      var open = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', open ? 'false' : 'true');
      box.setAttribute('data-open', open ? 'false' : 'true');
      btn.textContent = open ? 'اقرأ المزيد' : 'إظهار أقل';
    });
  }

  /* v99: بنحفظ نص هيرو المنشاوي الأصلي مرة واحدة عشان نرجّعه لما نخرج من «تلاوات مختارة» */
  var MNS_NAME = el.name ? el.name.textContent : '';
  var MNS_BIO = el.bio ? el.bio.innerHTML : '';

  function render() {
    var q = state.q.trim();
    var sec = sectionById(state.section);
    var rows = ITEMS.filter(function (a) {
      if (a.s !== state.section) { return false; }
      if (!q) { return true; }
      return (a.t + ' ' + a.v + ' ' + a.y).indexOf(q) !== -1;
    });

    if (el.title) { el.title.textContent = sec ? sec.title : 'أحدث التلاوات'; }
    el.count.textContent = ar(rows.length) + ' تسجيلًا';

    var info = SITE_DESC[state.section];
    /* v99: في «تلاوات مختارة» الاسم والوصف طلعوا للهيرو تحت الصورة، فالرأس بيفضل العنوان والعدد بس */
    var secMukhtara = state.section === 'mukhtara' && !q;
    var desc = '';
    if (secMukhtara) {
      desc = '';
    } else if (info) {
      /* v96: الوصف كامل ظاهر على طول — مفيش سطر مختصر مكرر ولا «اقرأ المزيد» */
      desc = '<p class="mnsh-desc__long">' + info.long + '</p>';
    } else if (sec && sec.desc) {
      desc = '<p>' + sec.desc + '</p>';
    }
    el.desc.innerHTML = q ? '' : desc;

    /* صورة الشيخ ثابتة في كل الأقسام — القسم بيتغيّر مش صاحب الصفحة */
    /* v98: الصورة بتتبع القسم — المنشاوي في الصفحة، وأبو إسحاق أول ما «تلاوات مختارة» تفتح */
    if (el.introImg) {
      el.introImg.src = secMukhtara ? 'mnsh-huwayni-720.webp' : 'mnsh-portrait-studio.webp';
      el.introImg.alt = secMukhtara ? 'الشيخ أبو إسحاق الحويني رحمه الله' : 'الشيخ محمد صديق المنشاوي';
    }
    /* v99: السطر اللي كان تحت الصورة اتشال — الاسم بقى تحتها في نص الهيرو نفسه، مفيش تكرار */
    if (el.imgCap) {
      el.imgCap.textContent = '';
      el.imgCap.hidden = true;
    }
    if (el.hero) { el.hero.classList.toggle('is-huwayni', secMukhtara); }
    /* v99: نص الهيرو كمان بيتبع القسم — اسم أبو إسحاق ووصف «تلاوات مختارة» مكان اسم المنشاوي وسيرته */
    if (el.name) { el.name.textContent = secMukhtara ? 'الشيخ أبو إسحاق الحويني' : MNS_NAME; }
    if (el.bio) {
      el.bio.innerHTML = secMukhtara
        ? '<p class="mnsh-bio__text">' + SITE_DESC.mukhtara.long + '</p>'
        : MNS_BIO;
    }
    if (secMukhtara && !state.huwayniPre) {
      state.huwayniPre = true;
      var pre = new Image(); pre.src = 'mnsh-huwayni-720.webp';
    }

    var limit = rows.length;
    var key = savedKey();
    if (key) {
      for (var k = 0; k < rows.length; k++) {
        if (rows[k].k === key && k >= limit) { limit = k + 1; }
      }
    }
    var shown = rows.slice(0, limit);

    var html = '';
    shown.forEach(function (a) {
      var num = /^\d+$/.test(String(a.n)) ? ar(a.n) : '·';
      var m = meta(a) || (sec ? sec.title : '');
      html += '<div class="mnsh-row' + (a.id === state.playing ? ' is-on' : '') + '" data-key="' + a.k + '" data-id="' + a.id + '" data-title="' + a.t + '" role="button" tabindex="0">' +
        '<span class="mnsh-row__art"><span class="mnsh-row__n">' + num + '</span></span>' +
        '<span class="mnsh-row__body"><span class="mnsh-row__name">' + a.t + '</span>' +
        '<span class="mnsh-row__meta">' + m + '</span></span>' +
        '<span class="mnsh-row__dur">' + durText(a) + '</span>' +
        '<a class="mnsh-row__dl" href="' + BASE + 'media/index.php?k=' + a.k + '&dl=1" target="_blank" rel="noopener noreferrer" aria-label="تحميل: ' + a.t + '" title="تحميل">⤓</a>' +
        '</div>';
    });
    el.list.innerHTML = html;
    el.empty.hidden = rows.length > 0;
  }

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
     
    if (!sync || !sync.rec || !sync.surah) {
      state.timed = false;
      state.offset = 0;
      el.quranNote.textContent = 'التظليل غير متاح لهذا التسجيل، والنص معروض للقراءة';
      announceAyah(0);
      return;
    }
     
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
    document.body.classList.add('has-player');
    if (el.audio.getAttribute('data-key') !== asset.k) {
      el.audio.setAttribute('data-key', asset.k);
      el.audio.src = BASE + 'media/index.php?k=' + asset.k;
      buildWave(asset.k);
    }
    var p = el.audio.play();
    if (p && p.catch) { p.catch(function () { el.pPlay.classList.remove('is-playing'); }); }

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
    el.pMute.classList.toggle('is-muted', el.audio.muted);
    el.pMute.setAttribute('aria-label', el.audio.muted ? 'إلغاء كتم الصوت' : 'كتم الصوت');
  });
  
 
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
    document.body.classList.remove('has-player');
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
    el.pPlay.classList.add('is-playing');
    el.pPlay.setAttribute('aria-label', 'إيقاف مؤقت');
    

 
    if (state.timed && !state.stamps.length) { announceAyah(1); }
    markVerse();
  });
  el.audio.addEventListener('pause', function () { el.pPlay.classList.remove('is-playing'); el.pPlay.setAttribute('aria-label', 'تشغيل'); announceAyah(0); });
  el.audio.addEventListener('loadedmetadata', function () { el.pDur.textContent = mmss(el.audio.duration); });
  el.audio.addEventListener('timeupdate', function () {
    el.pCur.textContent = mmss(el.audio.currentTime);
    paintWave();
    markVerse();
  });

  
 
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

  
 
  function firstPlayable() {
    for (var i = 0; i < ITEMS.length; i++) {
      if (ITEMS[i].s === state.section) { return ITEMS[i]; }
    }
    return ITEMS[0] || null;
  }

  function say(text) {
    if (!el.live) { return; }
    el.live.textContent = '';
    window.setTimeout(function () { el.live.textContent = text; }, 30);
  }

  function wire() {
    var toggle = document.getElementById('mnsh-search-toggle');
    var wrap = document.getElementById('mnsh-search-wrap');
    if (toggle && wrap && el.q) {
      toggle.addEventListener('click', function () {
        var open = wrap.hidden;
        wrap.hidden = !open;
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (open) { el.q.focus(); }
      });
    }

    var menu = document.getElementById('mnsh-menu');
    if (menu) {
      menu.addEventListener('click', function () {
        var tab = document.getElementById('tab-more');
        if (tab) { tab.click(); }
      });
    }

    var listen = document.getElementById('mnsh-listen');
    if (listen) {
      listen.addEventListener('click', function () {
        var a = firstPlayable();
        if (a) { play(a); }
      });
    }


    var share = document.getElementById('mnsh-share');
    if (share) {
      share.addEventListener('click', function () {
        var url = location.href;
        if (navigator.share) {
          navigator.share({ title: document.title, text: 'تلاوات الشيخ محمد صديق المنشاوي — بنيان', url: url })
            .catch(function () { });
          return;
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).then(function () { say('نُسخ رابط الصفحة'); })
            .catch(function () { say('انسخ الرابط من شريط العنوان'); });
        } else {
          say('انسخ الرابط من شريط العنوان');
        }
      });
    }

    var theme = document.getElementById('mnsh-theme');
    var themeLbl = document.getElementById('mnsh-theme-lbl');
    function isLight() { return document.documentElement.getAttribute('data-theme') === 'light'; }
    function paintTheme() {
      var light = isLight();
      if (theme) { theme.setAttribute('aria-checked', light ? 'false' : 'true'); }
      if (themeLbl) { themeLbl.textContent = light ? 'نهاري' : 'ليلي'; }
      var m = document.querySelector('meta[name="theme-color"]');
      if (m) { m.setAttribute('content', light ? '#F5F0E6' : '#18232D'); }
      var cs = document.querySelector('meta[name="color-scheme"]');
      if (cs) { cs.setAttribute('content', light ? 'light' : 'dark'); }
    }
    if (theme) {
      theme.addEventListener('click', function () {
        var light = !isLight();
        if (light) { document.documentElement.setAttribute('data-theme', 'light'); }
        else { document.documentElement.removeAttribute('data-theme'); }
        try { window.localStorage.setItem('binyan.theme.v1', light ? 'light' : 'dark'); } catch (e) { }
        paintTheme();
      });
    }
    paintTheme();
  }

  chips();
  render();
  wire();
  previewVerses();
})();



 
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
