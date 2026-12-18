/* مواقيت الصلاة: كلّ الحساب داخل الصفحة من موضع الجهاز، بلا شبكة ولا إرسال للموضع.
   الشمس تُحسب بمعادلاتها المعروفة، والوقت المعروض بتوقيت الجهاز نفسه، فيتبع التوقيت الصيفي والفروق النصفية. */
(function () {
  'use strict';

  var I18N = window.I18N;
  if (!I18N) { return; }

  function T(key, params) { return I18N.t(key, params); }
  function num(v) { return I18N.num(v); }

  var PLACE_KEY = 'salah.place.v1';
  var OPTS_KEY = 'salah.opts.v1';

  /* ٢٧ عاصمة محافظة مصرية والمدن المطلوبة، بإحداثياتها */
  var CITIES = [
    { id: 'cairo', ar: 'القاهرة', lat: 30.0444, lon: 31.2357 },
    { id: 'giza', ar: 'الجيزة', lat: 30.0131, lon: 31.2089 },
    { id: 'alexandria', ar: 'الإسكندرية', lat: 31.2001, lon: 29.9187 },
    { id: 'mansoura', ar: 'المنصورة', lat: 31.0409, lon: 31.3785 },
    { id: 'zagazig', ar: 'الزقازيق', lat: 30.5877, lon: 31.5020 },
    { id: 'tanta', ar: 'طنطا', lat: 30.7865, lon: 31.0004 },
    { id: 'damanhour', ar: 'دمنهور', lat: 31.0341, lon: 30.4682 },
    { id: 'shebin', ar: 'شبين الكوم', lat: 30.5556, lon: 31.0090 },
    { id: 'banha', ar: 'بنها', lat: 30.4660, lon: 31.1848 },
    { id: 'kafrelsheikh', ar: 'كفر الشيخ', lat: 31.1107, lon: 30.9388 },
    { id: 'damietta', ar: 'دمياط', lat: 31.4165, lon: 31.8133 },
    { id: 'portsaid', ar: 'بورسعيد', lat: 31.2653, lon: 32.3019 },
    { id: 'ismailia', ar: 'الإسماعيلية', lat: 30.5965, lon: 32.2715 },
    { id: 'suez', ar: 'السويس', lat: 29.9668, lon: 32.5498 },
    { id: 'arish', ar: 'العريش', lat: 31.1316, lon: 33.7984 },
    { id: 'eltor', ar: 'الطور', lat: 28.2410, lon: 33.6222 },
    { id: 'hurghada', ar: 'الغردقة', lat: 27.2579, lon: 33.8116 },
    { id: 'suhag', ar: 'سوهاج', lat: 26.5591, lon: 31.6957 },
    { id: 'qena', ar: 'قنا', lat: 26.1551, lon: 32.7160 },
    { id: 'luxor', ar: 'الأقصر', lat: 25.6872, lon: 32.6396 },
    { id: 'aswan', ar: 'أسوان', lat: 24.0889, lon: 32.8998 },
    { id: 'minya', ar: 'المنيا', lat: 28.1099, lon: 30.7503 },
    { id: 'assiut', ar: 'أسيوط', lat: 27.1809, lon: 31.1837 },
    { id: 'benisuef', ar: 'بني سويف', lat: 29.0744, lon: 31.0979 },
    { id: 'fayoum', ar: 'الفيوم', lat: 29.3084, lon: 30.8428 },
    { id: 'kharga', ar: 'الخارجة', lat: 25.4514, lon: 30.5464 },
    { id: 'matrouh', ar: 'مرسى مطروح', lat: 31.3543, lon: 27.2373 },
    { id: 'mecca', ar: 'مكة المكرمة', lat: 21.3891, lon: 39.8579 },
    { id: 'medina', ar: 'المدينة المنورة', lat: 24.4672, lon: 39.6111 },
    { id: 'riyadh', ar: 'الرياض', lat: 24.7136, lon: 46.6753 },
    { id: 'jeddah', ar: 'جدة', lat: 21.4858, lon: 39.1925 },
    { id: 'dubai', ar: 'دبي', lat: 25.2048, lon: 55.2708 },
    { id: 'amman', ar: 'عمّان', lat: 31.9539, lon: 35.9106 },
    { id: 'beirut', ar: 'بيروت', lat: 33.8938, lon: 35.5018 },
    { id: 'baghdad', ar: 'بغداد', lat: 33.3152, lon: 44.3661 },
    { id: 'khartoum', ar: 'الخرطوم', lat: 15.5007, lon: 32.5599 },
    { id: 'tunis', ar: 'تونس', lat: 36.8065, lon: 10.1815 },
    { id: 'algiers', ar: 'الجزائر', lat: 36.7538, lon: 3.0588 },
    { id: 'rabat', ar: 'الرباط', lat: 34.0209, lon: -6.8416 },
    { id: 'istanbul', ar: 'إستانبول', lat: 41.0082, lon: 28.9784 },
    { id: 'london', ar: 'لندن', lat: 51.5074, lon: -0.1278 },
    { id: 'paris', ar: 'باريس', lat: 48.8566, lon: 2.3522 },
    { id: 'berlin', ar: 'برلين', lat: 52.5200, lon: 13.4050 },
    { id: 'newyork', ar: 'نيويورك', lat: 40.7128, lon: -74.0060 },
    { id: 'toronto', ar: 'تورونتو', lat: 43.6532, lon: -79.3832 }
  ];

  /* طرائق الحساب: زاوية الفجر، وزاوية العشاء أو دقائق بعد المغرب.
     الزوايا كما تعتمدها كلّ جهة، وهي المستعملة في الحساب الفلكي المتعارف عليه. */
  var METHODS = [
    { id: 'egypt', ar: 'الهيئة المصرية العامة للمساحة', fajr: 19.5, isha: 17.5 },
    { id: 'mwl', ar: 'رابطة العالم الإسلامي', fajr: 18, isha: 17 },
    { id: 'ummalqura', ar: 'أم القرى، مكة المكرمة', fajr: 18.5, ishaMin: 90 },
    { id: 'karachi', ar: 'جامعة العلوم الإسلامية بكراتشي', fajr: 18, isha: 18 },
    { id: 'isna', ar: 'الجمعية الإسلامية لأمريكا الشمالية', fajr: 15, isha: 15 },
    { id: 'dubai', ar: 'دبي، منطقة الخليج', fajr: 19.5, ishaMin: 90 },
    { id: 'kuwait', ar: 'الكويت', fajr: 18, isha: 17.5 },
    { id: 'qatar', ar: 'قطر', fajr: 18, ishaMin: 90 },
    { id: 'singapore', ar: 'سنغافورة', fajr: 20, isha: 18 },
    { id: 'tehran', ar: 'طهران', fajr: 17.7, isha: 14, maghrib: 4.5 }
  ];

  var PRAYERS = [
    { id: 'fajr', ar: 'الفجر' },
    { id: 'sunrise', ar: 'الشروق', sun: true },
    { id: 'dhuhr', ar: 'الظهر' },
    { id: 'asr', ar: 'العصر' },
    { id: 'maghrib', ar: 'المغرب' },
    { id: 'isha', ar: 'العشاء' }
  ];

  /* ---------- حساب الشمس ---------- */

  var D2R = Math.PI / 180, R2D = 180 / Math.PI;

  function sin(d) { return Math.sin(d * D2R); }
  function cos(d) { return Math.cos(d * D2R); }
  function tan(d) { return Math.tan(d * D2R); }
  function asin(x) { return Math.asin(x) * R2D; }
  function atan2(y, x) { return Math.atan2(y, x) * R2D; }
  function arccot(x) { return Math.atan(1 / x) * R2D; }
  function fix(a, b) { a = a - b * Math.floor(a / b); return a < 0 ? a + b : a; }
  function fixAngle(a) { return fix(a, 360); }
  function fixHour(a) { return fix(a, 24); }

  /* اليوم اليولياني عند منتصف ليل اليوم المدني */
  function julian(y, m, d) {
    if (m <= 2) { y -= 1; m += 12; }
    var A = Math.floor(y / 100);
    var B = 2 - A + Math.floor(A / 4);
    return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
  }

  /* ميل الشمس ومعادلة الزمن عند يوم يولياني */
  function sunPosition(jd) {
    var D = jd - 2451545.0;
    var g = fixAngle(357.529 + 0.98560028 * D);
    var q = fixAngle(280.459 + 0.98564736 * D);
    var L = fixAngle(q + 1.915 * sin(g) + 0.020 * sin(2 * g));
    var e = 23.439 - 0.00000036 * D;
    var RA = fixHour(atan2(cos(e) * sin(L), cos(L)) / 15);
    return { decl: asin(sin(e) * sin(L)), eqt: q / 15 - RA };
  }

  /* المواقيت بالساعات العالمية (UT) ليوم مدني معيّن عند خط عرض وخط طول */
  function utcTimes(y, m, d, lat, lon, method, asrFactor) {
    var jDate = julian(y, m, d) - lon / 360;

    function sunPos(t) { return sunPosition(jDate + t); }
    function midDay(t) { return fixHour(12 - sunPos(t).eqt); }

    /* وقت بلوغ الشمس زاوية معيّنة تحت الأفق، قبل الظهر أو بعده */
    function angleTime(angle, t, beforeNoon) {
      var decl = sunPos(t).decl;
      var noon = midDay(t);
      var c = (-sin(angle) - sin(decl) * sin(lat)) / (cos(decl) * cos(lat));
      if (!(c > -1 && c < 1)) { return NaN; }
      var T2 = Math.acos(c) * R2D / 15;
      return noon + (beforeNoon ? -T2 : T2);
    }

    /* العصر: حين يصير ظلّ الشيء مثله (الشافعي) أو مثليه (الحنفي) */
    function asrTime(t) {
      var decl = sunPos(t).decl;
      return angleTime(-arccot(asrFactor + tan(Math.abs(lat - decl))), t, false);
    }

    var t = {};
    t.fajr = angleTime(method.fajr, 5 / 24, true);
    t.sunrise = angleTime(0.833, 6 / 24, true);
    t.dhuhr = midDay(12 / 24);
    t.asr = asrTime(13 / 24);
    t.sunset = angleTime(0.833, 18 / 24, false);
    t.maghrib = method.maghrib ? angleTime(method.maghrib, 18 / 24, false) : t.sunset;
    t.isha = (method.ishaMin != null) ? t.maghrib + method.ishaMin / 60 : angleTime(method.isha, 18 / 24, false);

    /* خطوط العرض العالية: حيث لا تبلغ الشمس زاوية الفجر أو العشاء،
       تُقدَّر الصلاة بنسبة من الليل بحسب الزاوية، فلا يضيع الوقت كلّه. */
    var night = fixHour(t.sunrise - t.sunset);
    t.fajr = highLat(t.fajr, t.sunrise, night, method.fajr, true);
    if (method.isha != null) { t.isha = highLat(t.isha, t.sunset, night, method.isha, false); }
    if (method.maghrib) { t.maghrib = highLat(t.maghrib, t.sunset, night, method.maghrib, false); }

    /* الحساب جرى بتوقيت خط الطول المحلّي، فيُردّ إلى التوقيت العالمي بمقدار خط الطول */
    for (var k in t) {
      if (Object.prototype.hasOwnProperty.call(t, k) && isFinite(t[k])) { t[k] -= lon / 15; }
    }
    return t;
  }

  function highLat(time, base, night, angle, beforeBase) {
    var portion = night * angle / 60;
    var far = isNaN(time) ? Infinity : (beforeBase ? fixHour(base - time) : fixHour(time - base));
    if (far > portion) { return base + (beforeBase ? -portion : portion); }
    return time;
  }

  /* لحظة الصلاة بتوقيت الجهاز: اليوم المدني هو يوم الجهاز، فالتوقيت الصيفي والفروق النصفية تتبع الجهاز */
  function instantOf(y, m, d, hours) {
    var ms = Date.UTC(y, m - 1, d) + Math.round(hours * 3600000);
    var dt = new Date(ms);
    var want = Date.UTC(y, m - 1, d);
    var got = Date.UTC(dt.getFullYear(), dt.getMonth(), dt.getDate());
    /* يُقرَّب الوقت إلى الدقيقة، كما تُعرض المواقيت في الجداول */
    return new Date(Math.round((ms + (want - got)) / 60000) * 60000);
  }

  function dayTimes(date, place, method, asrFactor) {
    var y = date.getFullYear(), m = date.getMonth() + 1, d = date.getDate();
    var raw = utcTimes(y, m, d, place.lat, place.lon, method, asrFactor);
    var out = {};
    for (var i = 0; i < PRAYERS.length; i++) {
      var k = PRAYERS[i].id;
      out[k] = isNaN(raw[k]) ? null : instantOf(y, m, d, raw[k]);
    }
    return out;
  }

  /* ---------- التخزين ---------- */

  function read(key) {
    try {
      var raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  function save(key, val) {
    try { window.localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* التخزين غير متاح */ }
  }

  function cityById(id) {
    for (var i = 0; i < CITIES.length; i++) { if (CITIES[i].id === id) { return CITIES[i]; } }
    return null;
  }

  function methodById(id) {
    for (var i = 0; i < METHODS.length; i++) { if (METHODS[i].id === id) { return METHODS[i]; } }
    return METHODS[0];
  }

  function placeLabel(p) {
    if (p.kind === 'city') {
      var c = cityById(p.city);
      return c ? c.ar : '';
    }
    return T(p.kind === 'geo' ? 'موضعك الحالي' : 'إحداثيات يدوية');
  }

  /* ---------- عناصر الصفحة ---------- */

  var sel = document.getElementById('salah-city');
  var geoBtn = document.getElementById('salah-geo');
  var statusEl = document.getElementById('salah-status');
  var listEl = document.getElementById('salah-list');
  var nextNameEl = document.getElementById('salah-next-name');
  var nextTimeEl = document.getElementById('salah-next-time');
  var nextLeftEl = document.getElementById('salah-next-left');
  var dateEl = document.getElementById('salah-date');
  var anglesEl = document.getElementById('salah-angles');
  var methodSel = document.getElementById('salah-method');
  var asrSel = document.getElementById('salah-asr');
  var latIn = document.getElementById('salah-lat');
  var lonIn = document.getElementById('salah-lon');
  var applyBtn = document.getElementById('salah-apply');
  var hour12Sel = document.getElementById('salah-hour12');

  var state = {
    place: { kind: 'city', city: 'cairo', lat: 30.0444, lon: 31.2357 },
    opts: { method: 'egypt', asr: 1, hour12: true },
    today: null,
    tomorrow: null,
    next: null,
    day: ''
  };

  var statusKey = null;

  function setStatus(key) {
    statusKey = key || null;
    if (statusEl) { statusEl.textContent = statusKey ? T(statusKey) : ''; }
  }

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  /* الوقت المعروض: ١٢ ساعة بعلامة ص/م افتراضيًا، أو ٢٤ ساعة إن اختارها القارئ.
     الحساب والتخزين على ٢٤ ساعة كما هي، وهذا عرض فقط. */
  function meridiem(h) {
    if (I18N.isAr()) { return h < 12 ? '\u0635' : '\u0645'; }
    return h < 12 ? 'AM' : 'PM';
  }

  function clock(dt) {
    var h = dt.getHours();
    var m = num(pad2(dt.getMinutes()));
    if (state.opts.hour12 === false) { return num(h) + ':' + m; }
    var h12 = h % 12;
    if (h12 === 0) { h12 = 12; }
    return num(h12) + ':' + m + ' ' + meridiem(h);
  }

  function dateLine() {
    var now = new Date();
    var txt;
    try {
      txt = new Intl.DateTimeFormat('ar-EG', {
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
      }).format(now);
    } catch (e) {
      txt = num(now.getDate()) + '/' + num(now.getMonth() + 1) + '/' + num(now.getFullYear());
    }
    return txt;
  }

  function angleText(m) {
    var parts = [T('الفجر {a}°', { a: num(String(m.fajr).replace('.', '\u066B')) })];
    if (m.ishaMin != null) {
      parts.push(T('العشاء بعد المغرب بـ {n} دقيقة', { n: num(m.ishaMin) }));
    } else {
      parts.push(T('العشاء {a}°', { a: num(String(m.isha).replace('.', '\u066B')) }));
    }
    if (m.maghrib) { parts.push(T('المغرب {a}°', { a: num(String(m.maghrib).replace('.', '\u066B')) })); }
    return T('طريقة الحساب: {m}', { m: m.ar }) + ' \u00B7 ' + parts.join(' \u00B7 ');
  }

  function countdown(ms) {
    var s = Math.max(0, Math.round(ms / 1000));
    var h = Math.floor(s / 3600);
    var m = Math.floor((s % 3600) / 60);
    var sec = s % 60;
    if (h > 0) { return T('بعد {h} س {m} د', { h: num(h), m: num(m) }); }
    if (m > 0) { return T('بعد {m} د {s} ث', { m: num(m), s: num(pad2(sec)) }); }
    return T('بعد {s} ث', { s: num(sec) });
  }

  /* ---------- الحساب والرسم ---------- */

  function recompute() {
    var m = methodById(state.opts.method);
    var asrFactor = state.opts.asr === 2 ? 2 : 1;
    var now = new Date();
    var key = now.getFullYear() + '-' + now.getMonth() + '-' + now.getDate();
    if (key !== state.day) {
      var tmr = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      state.today = dayTimes(now, state.place, m, asrFactor);
      state.tomorrow = dayTimes(tmr, state.place, m, asrFactor);
      state.day = key;
    } else {
      state.today = dayTimes(now, state.place, m, asrFactor);
      state.tomorrow = dayTimes(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1), state.place, m, asrFactor);
    }
    state.next = nextOf(now);
    paint();
  }

  /* الصلاة القادمة: أقرب وقت لم يمضِ، ويشمل فجر الغد حين تنقضي العشاء */
  function nextOf(now) {
    var i, k, t;
    for (i = 0; i < PRAYERS.length; i++) {
      k = PRAYERS[i].id;
      if (PRAYERS[i].sun) { continue; }
      t = state.today[k];
      if (t && t.getTime() > now.getTime()) { return { id: k, ar: PRAYERS[i].ar, at: t, tomorrow: false }; }
    }
    for (i = 0; i < PRAYERS.length; i++) {
      k = PRAYERS[i].id;
      if (PRAYERS[i].sun) { continue; }
      t = state.tomorrow[k];
      if (t) { return { id: k, ar: PRAYERS[i].ar, at: t, tomorrow: true }; }
    }
    return null;
  }

  function buildList() {
    if (!listEl || listEl.childNodes.length) { return; }
    for (var i = 0; i < PRAYERS.length; i++) {
      var li = document.createElement('li');
      li.className = 'salah__row' + (PRAYERS[i].sun ? ' salah__row--sun' : '');
      li.setAttribute('data-prayer', PRAYERS[i].id);
      var name = document.createElement('span');
      name.className = 'salah__row-name';
      name.textContent = PRAYERS[i].ar;
      var time = document.createElement('span');
      time.className = 'salah__row-time';
      time.textContent = '—';
      li.appendChild(name);
      li.appendChild(time);
      listEl.appendChild(li);
    }
  }

  function paint() {
    var now = new Date();
    var m = methodById(state.opts.method);

    if (anglesEl) { anglesEl.textContent = angleText(m); }
    if (dateEl) { dateEl.textContent = dateLine() + ' \u00B7 ' + placeLabel(state.place); }

    var rows = listEl ? listEl.querySelectorAll('.salah__row') : [];
    for (var i = 0; i < rows.length; i++) {
      var k = rows[i].getAttribute('data-prayer');
      var t = state.today ? state.today[k] : null;
      var timeEl = rows[i].querySelector('.salah__row-time');
      if (timeEl) { timeEl.textContent = t ? clock(t) : '—'; }
      var past = t ? t.getTime() <= now.getTime() : false;
      rows[i].classList.toggle('is-past', past);
      rows[i].classList.toggle('is-next', !!(state.next && state.next.id === k && !state.next.tomorrow));
    }

    if (nextNameEl) {
      nextNameEl.textContent = state.next
        ? (state.next.tomorrow ? T('{p} غدًا', { p: state.next.ar }) : state.next.ar)
        : '—';
    }
    if (nextTimeEl) { nextTimeEl.textContent = state.next ? clock(state.next.at) : '—'; }
    tickCountdown();

    if (latIn && document.activeElement !== latIn) { latIn.value = state.place.lat.toFixed(4); }
    if (lonIn && document.activeElement !== lonIn) { lonIn.value = state.place.lon.toFixed(4); }
    if (sel) { sel.value = state.place.kind === 'city' ? state.place.city : ''; }
    if (methodSel) { methodSel.value = state.opts.method; }
    if (asrSel) { asrSel.value = String(state.opts.asr); }
    if (hour12Sel) { hour12Sel.value = state.opts.hour12 === false ? '24' : '12'; }
  }

  var ticking = false;

  function tickCountdown() {
    if (!nextLeftEl) { return; }
    if (!state.next) { nextLeftEl.textContent = ''; return; }
    var left = state.next.at.getTime() - Date.now();
    /* انقضى وقت الصلاة القادمة: يُعاد الحساب مرة واحدة، فلا يتكرّر النداء على نفسه */
    if (left <= 0 && !ticking) {
      ticking = true;
      try { recompute(); } finally { ticking = false; }
      return;
    }
    if (left > 0) { nextLeftEl.textContent = countdown(left); }
  }

  /* ---------- الاختيار والحفظ ---------- */

  function setPlace(p, quiet) {
    state.place = p;
    save(PLACE_KEY, p);
    if (!quiet) { setStatus(''); }
    state.day = '';
    recompute();
  }

  function chooseCity(id, quiet) {
    var c = cityById(id);
    if (!c) { return; }
    setPlace({ kind: 'city', city: c.id, lat: c.lat, lon: c.lon }, quiet);
  }

  function paintCityOptions() {
    if (!sel) { return; }
    var keep = sel.value;
    sel.textContent = '';
    var custom = document.createElement('option');
    custom.value = '';
    custom.textContent = T('موضع مخصّص');
    sel.appendChild(custom);
    for (var i = 0; i < CITIES.length; i++) {
      var o = document.createElement('option');
      o.value = CITIES[i].id;
      o.textContent = CITIES[i].ar;
      sel.appendChild(o);
    }
    if (keep) { sel.value = keep; }
  }

  function paintMethodOptions() {
    if (!methodSel) { return; }
    var keep = methodSel.value || state.opts.method;
    methodSel.textContent = '';
    for (var i = 0; i < METHODS.length; i++) {
      var o = document.createElement('option');
      o.value = METHODS[i].id;
      o.textContent = METHODS[i].ar;
      methodSel.appendChild(o);
    }
    methodSel.value = keep;
  }

  /* ---------- الموضع من المتصفح ---------- */

  var geoBusy = false;

  function useGeo(auto) {
    if (geoBusy) { return; }
    if (!navigator.geolocation || !window.isSecureContext) {
      if (!auto) { setStatus('المتصفح لا يمنح الموضع إلا على اتصال آمن (https). اختر مدينتك أو أدخل إحداثياتك.'); }
      return;
    }
    geoBusy = true;
    setStatus('جارٍ تحديد موضعك…');
    var settled = false;
    var timer = setTimeout(function () {
      if (settled) { return; }
      settled = true; geoBusy = false;
      setStatus('لم يصل موضعك في الوقت المتوقع. اختر مدينتك أو أدخل إحداثياتك.');
    }, 9000);
    navigator.geolocation.getCurrentPosition(function (pos) {
      if (settled) { return; }
      settled = true; clearTimeout(timer); geoBusy = false;
      setPlace({ kind: 'geo', city: '', lat: pos.coords.latitude, lon: pos.coords.longitude });
      setStatus('حُسبت المواقيت من موضعك الحالي.');
    }, function () {
      if (settled) { return; }
      settled = true; clearTimeout(timer); geoBusy = false;
      setStatus('تعذّر الحصول على موضعك. اختر مدينتك أو أدخل إحداثياتك.');
    }, { enableHighAccuracy: false, timeout: 8000, maximumAge: 600000 });
  }

  /* ---------- التشغيل ---------- */

  function start() {
    I18N.start(function () {
      paintCityOptions();
      paintMethodOptions();
      setStatus(statusKey);
      recompute();
    });

    buildList();
    paintCityOptions();
    paintMethodOptions();

    var savedPlace = read(PLACE_KEY);
    if (savedPlace && typeof savedPlace.lat === 'number' && typeof savedPlace.lon === 'number') {
      state.place = savedPlace;
    }
    var hadSaved = !!(savedPlace && typeof savedPlace.lat === 'number');
    var savedOpts = read(OPTS_KEY);
    if (savedOpts && savedOpts.method && methodById(savedOpts.method).id === savedOpts.method) {
      state.opts.method = savedOpts.method;
    }
    if (savedOpts && (savedOpts.asr === 1 || savedOpts.asr === 2)) {
      state.opts.asr = savedOpts.asr;
    }
    if (savedOpts && typeof savedOpts.hour12 === 'boolean') {
      state.opts.hour12 = savedOpts.hour12;
    }
    recompute();

    if (sel) {
      sel.addEventListener('change', function () {
        if (sel.value) { chooseCity(sel.value); }
      });
    }

    if (methodSel) {
      methodSel.addEventListener('change', function () {
        state.opts.method = methodById(methodSel.value).id;
        save(OPTS_KEY, state.opts);
        state.day = '';
        recompute();
      });
    }

    if (asrSel) {
      asrSel.addEventListener('change', function () {
        state.opts.asr = asrSel.value === '2' ? 2 : 1;
        save(OPTS_KEY, state.opts);
        state.day = '';
        recompute();
      });
    }

    if (hour12Sel) {
      hour12Sel.addEventListener('change', function () {
        state.opts.hour12 = hour12Sel.value !== '24';
        save(OPTS_KEY, state.opts);
        paint();
      });
    }

    if (geoBtn) { geoBtn.addEventListener('click', function () { useGeo(false); }); }

    if (applyBtn) {
      applyBtn.addEventListener('click', function () {
        var la = parseFloat((latIn.value || '').replace(',', '.'));
        var lo = parseFloat((lonIn.value || '').replace(',', '.'));
        if (!isFinite(la) || !isFinite(lo) || la < -90 || la > 90 || lo < -180 || lo > 180) {
          setStatus('أدخل خط عرض بين -٩٠ و٩٠ وخط طول بين -١٨٠ و١٨٠.');
          return;
        }
        setPlace({ kind: 'manual', city: '', lat: la, lon: lo });
        setStatus('حُسبت المواقيت من الإحداثيات التي أدخلتها.');
      });
    }

    /* لا يُطلب الموضع تلقائيًا إن كان المتصفح لا يمنحه هنا، فلا نترك القارئ أمام رسالة خطأ عند كل فتح */
    var canGeo = !!navigator.geolocation && window.isSecureContext && location.protocol !== 'file:';
    if (!canGeo) {
      setStatus('المتصفح لا يمنح الموضع إلا على اتصال آمن (https). اختر مدينتك أو أدخل إحداثياتك.');
    } else if (!hadSaved) {
      /* الموضع يُطلب وحده في أول زيارة فقط؛ فإن اختار القارئ مدينته بقي عليها */
      useGeo(true);
    }

    /* العدّ التنازلي كلّ ثانية، وإعادة الحساب عند تغيّر اليوم */
    setInterval(tickCountdown, 1000);
    setInterval(function () {
      var now = new Date();
      var key = now.getFullYear() + '-' + now.getMonth() + '-' + now.getDate();
      if (key !== state.day) { recompute(); }
    }, 30000);
  }

  start();
})();
