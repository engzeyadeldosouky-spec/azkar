/* القبلة: الحساب داخل الصفحة، لا شبكة ولا إرسال للموضع. والبوصلة إن وُجدت في الجهاز تدير القرص. */
(function () {
  'use strict';

  var I18N = window.I18N;
  if (!I18N) { return; }

  function T(key, params) { return I18N.t(key, params); }
  function fmt(n) { return I18N.num(n); }

  var KAA = { lat: 21.4225, lon: 39.8262 };
  var PLACE_KEY = 'qibla.place.v1';

  /* 27 عاصمة محافظة مصرية + المدن التي يطلبها القارئ، بإحداثياتها */
  var CITIES = [
    { id: 'cairo', ar: 'القاهرة', en: 'Cairo', lat: 30.0444, lon: 31.2357 },
    { id: 'giza', ar: 'الجيزة', en: 'Giza', lat: 30.0131, lon: 31.2089 },
    { id: 'alexandria', ar: 'الإسكندرية', en: 'Alexandria', lat: 31.2001, lon: 29.9187 },
    { id: 'mansoura', ar: 'المنصورة', en: 'Mansoura', lat: 31.0409, lon: 31.3785 },
    { id: 'zagazig', ar: 'الزقازيق', en: 'Zagazig', lat: 30.5877, lon: 31.5020 },
    { id: 'tanta', ar: 'طنطا', en: 'Tanta', lat: 30.7865, lon: 31.0004 },
    { id: 'damanhour', ar: 'دمنهور', en: 'Damanhur', lat: 31.0341, lon: 30.4682 },
    { id: 'shebin', ar: 'شبين الكوم', en: 'Shebin El-Kom', lat: 30.5556, lon: 31.0090 },
    { id: 'banha', ar: 'بنها', en: 'Banha', lat: 30.4660, lon: 31.1848 },
    { id: 'kafrelsheikh', ar: 'كفر الشيخ', en: 'Kafr El-Sheikh', lat: 31.1107, lon: 30.9388 },
    { id: 'damietta', ar: 'دمياط', en: 'Damietta', lat: 31.4165, lon: 31.8133 },
    { id: 'portsaid', ar: 'بورسعيد', en: 'Port Said', lat: 31.2653, lon: 32.3019 },
    { id: 'ismailia', ar: 'الإسماعيلية', en: 'Ismailia', lat: 30.5965, lon: 32.2715 },
    { id: 'suez', ar: 'السويس', en: 'Suez', lat: 29.9668, lon: 32.5498 },
    { id: 'arish', ar: 'العريش', en: 'Arish', lat: 31.1316, lon: 33.7984 },
    { id: 'eltor', ar: 'الطور', en: 'El Tor', lat: 28.2410, lon: 33.6222 },
    { id: 'hurghada', ar: 'الغردقة', en: 'Hurghada', lat: 27.2579, lon: 33.8116 },
    { id: 'suhag', ar: 'سوهاج', en: 'Sohag', lat: 26.5591, lon: 31.6957 },
    { id: 'qena', ar: 'قنا', en: 'Qena', lat: 26.1551, lon: 32.7160 },
    { id: 'luxor', ar: 'الأقصر', en: 'Luxor', lat: 25.6872, lon: 32.6396 },
    { id: 'aswan', ar: 'أسوان', en: 'Aswan', lat: 24.0889, lon: 32.8998 },
    { id: 'minya', ar: 'المنيا', en: 'Minya', lat: 28.1099, lon: 30.7503 },
    { id: 'assiut', ar: 'أسيوط', en: 'Assiut', lat: 27.1809, lon: 31.1837 },
    { id: 'benisuef', ar: 'بني سويف', en: 'Beni Suef', lat: 29.0744, lon: 31.0979 },
    { id: 'fayoum', ar: 'الفيوم', en: 'Fayoum', lat: 29.3084, lon: 30.8428 },
    { id: 'kharga', ar: 'الخارجة', en: 'Kharga', lat: 25.4514, lon: 30.5464 },
    { id: 'matrouh', ar: 'مرسى مطروح', en: 'Marsa Matrouh', lat: 31.3543, lon: 27.2373 },
    { id: 'mecca', ar: 'مكة المكرمة', en: 'Mecca', lat: 21.3891, lon: 39.8579 },
    { id: 'medina', ar: 'المدينة المنورة', en: 'Medina', lat: 24.4672, lon: 39.6111 },
    { id: 'riyadh', ar: 'الرياض', en: 'Riyadh', lat: 24.7136, lon: 46.6753 },
    { id: 'jeddah', ar: 'جدة', en: 'Jeddah', lat: 21.4858, lon: 39.1925 },
    { id: 'dubai', ar: 'دبي', en: 'Dubai', lat: 25.2048, lon: 55.2708 },
    { id: 'amman', ar: 'عمّان', en: 'Amman', lat: 31.9539, lon: 35.9106 },
    { id: 'beirut', ar: 'بيروت', en: 'Beirut', lat: 33.8938, lon: 35.5018 },
    { id: 'baghdad', ar: 'بغداد', en: 'Baghdad', lat: 33.3152, lon: 44.3661 },
    { id: 'khartoum', ar: 'الخرطوم', en: 'Khartoum', lat: 15.5007, lon: 32.5599 },
    { id: 'tunis', ar: 'تونس', en: 'Tunis', lat: 36.8065, lon: 10.1815 },
    { id: 'algiers', ar: 'الجزائر', en: 'Algiers', lat: 36.7538, lon: 3.0588 },
    { id: 'rabat', ar: 'الرباط', en: 'Rabat', lat: 34.0209, lon: -6.8416 },
    { id: 'istanbul', ar: 'إستانبول', en: 'Istanbul', lat: 41.0082, lon: 28.9784 },
    { id: 'london', ar: 'لندن', en: 'London', lat: 51.5074, lon: -0.1278 },
    { id: 'paris', ar: 'باريس', en: 'Paris', lat: 48.8566, lon: 2.3522 },
    { id: 'berlin', ar: 'برلين', en: 'Berlin', lat: 52.5200, lon: 13.4050 },
    { id: 'newyork', ar: 'نيويورك', en: 'New York', lat: 40.7128, lon: -74.0060 },
    { id: 'toronto', ar: 'تورونتو', en: 'Toronto', lat: 43.6532, lon: -79.3832 }
  ];

  var DIRS = ['شمال', 'شمال شرق', 'شرق', 'جنوب شرق', 'جنوب', 'جنوب غرب', 'غرب', 'شمال غرب'];

  var sel = document.getElementById('qibla-city');
  var geoBtn = document.getElementById('qibla-geo');
  var statusEl = document.getElementById('qibla-status');
  var degEl = document.getElementById('qibla-deg');
  var dirEl = document.getElementById('qibla-dir');
  var kmEl = document.getElementById('qibla-km');
  var placeEl = document.getElementById('qibla-place');
  var needle = document.getElementById('qibla-needle');
  var latIn = document.getElementById('qibla-lat');
  var lonIn = document.getElementById('qibla-lon');
  var applyBtn = document.getElementById('qibla-apply');
  var ticksEl = document.getElementById('qibla-ticks');
  var dialEl = document.querySelector('.dial');
  var hintEl = document.getElementById('qibla-hint');
  var compBtn = document.getElementById('qibla-compass');

  function rad(d) { return d * Math.PI / 180; }

  /* زاوية القبلة من الشمال الحقيقي، مع عقارب الساعة */
  function bearing(lat, lon) {
    var p1 = rad(lat), p2 = rad(KAA.lat), dl = rad(KAA.lon - lon);
    var y = Math.sin(dl) * Math.cos(p2);
    var x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl);
    return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
  }

  /* المسافة الكروية بالكيلومترات */
  function distance(lat, lon) {
    var R = 6371;
    var dLat = rad(KAA.lat - lat), dLon = rad(KAA.lon - lon);
    var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(rad(lat)) * Math.cos(rad(KAA.lat)) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
  }

  function dirName(deg) { return T(DIRS[Math.round(deg / 45) % 8]); }

  function read() {
    try {
      var raw = window.localStorage.getItem(PLACE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  function save(p) {
    try { window.localStorage.setItem(PLACE_KEY, JSON.stringify(p)); } catch (e) { /* التخزين غير متاح */ }
  }

  function cityById(id) {
    for (var i = 0; i < CITIES.length; i++) {
      if (CITIES[i].id === id) { return CITIES[i]; }
    }
    return null;
  }

  function cityLabel(c) { return I18N.isAr() ? c.ar : c.en; }

  function placeLabel(p) {
    if (p.kind === 'city') {
      var c = cityById(p.city);
      return c ? cityLabel(c) : '';
    }
    return T(p.kind === 'geo' ? 'موضعك الحالي' : 'إحداثيات يدوية');
  }

  var statusKey = null;

  /* الرسالة محفوظة كمفتاح، فتُعاد باللغة الجديدة عند التبديل */
  function setStatus(key) {
    statusKey = key || null;
    renderStatus();
  }

  function renderStatus() {
    if (statusEl) { statusEl.textContent = statusKey ? T(statusKey) : ''; }
  }

  function paint(p) {
    var b = bearing(p.lat, p.lon);
    var km = distance(p.lat, p.lon);
    degEl.textContent = fmt(Math.round(b)) + '\u00b0';
    dirEl.textContent = dirName(b);
    kmEl.textContent = T('{km} كم', { km: fmt(Math.round(km)) });
    if (placeEl) { placeEl.textContent = placeLabel(p); }
    if (needle) { needle.setAttribute('transform', 'rotate(' + b.toFixed(2) + ' 120 120)'); }
    if (latIn && document.activeElement !== latIn) { latIn.value = p.lat.toFixed(4); }
    if (lonIn && document.activeElement !== lonIn) { lonIn.value = p.lon.toFixed(4); }
    if (sel) { sel.value = p.kind === 'city' ? p.city : ''; }
  }

  function chooseCity(id, quiet) {
    var c = cityById(id);
    if (!c) { return; }
    var p = { kind: 'city', city: c.id, lat: c.lat, lon: c.lon };
    save(p);
    if (!quiet) { setStatus(''); }
    paint(p);
  }

  function paintCityOptions() {
    var keep = sel.value;
    sel.textContent = '';
    var custom = document.createElement('option');
    custom.value = '';
    custom.textContent = T('موضع مخصّص');
    sel.appendChild(custom);
    for (var i = 0; i < CITIES.length; i++) {
      var o = document.createElement('option');
      o.value = CITIES[i].id;
      o.textContent = cityLabel(CITIES[i]);
      sel.appendChild(o);
    }
    if (keep) { sel.value = keep; }
  }

  function buildTicks() {
    if (!ticksEl || ticksEl.childNodes.length) { return; }
    for (var i = 0; i < 72; i++) {
      var a = rad(i * 5);
      var major = (i % 9 === 0);
      var r1 = major ? 84 : 88;
      var ln = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      ln.setAttribute('x1', (120 + r1 * Math.sin(a)).toFixed(2));
      ln.setAttribute('y1', (120 - r1 * Math.cos(a)).toFixed(2));
      ln.setAttribute('x2', (120 + 96 * Math.sin(a)).toFixed(2));
      ln.setAttribute('y2', (120 - 96 * Math.cos(a)).toFixed(2));
      ln.setAttribute('class', 'dial__tick' + (major ? ' dial__tick--major' : ''));
      ticksEl.appendChild(ln);
    }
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
      var p = { kind: 'geo', city: '', lat: pos.coords.latitude, lon: pos.coords.longitude };
      save(p);
      setStatus('حُسب الاتجاه من موضعك الحالي.');
      paint(p);
    }, function () {
      if (settled) { return; }
      settled = true; clearTimeout(timer); geoBusy = false;
      setStatus('تعذّر الحصول على موضعك. اختر مدينتك أو أدخل إحداثياتك.');
    }, { enableHighAccuracy: false, timeout: 8000, maximumAge: 600000 });
  }

  /* ---------- البوصلة الحيّة ---------- */

  /* القرص يدور عكس اتجاه الجهاز بمقدار الزاوية التي يشير إليها أعلاه، فيبقى السهم على القبلة */
  var COMPASS = { state: 'idle', heading: null, smooth: null, raf: 0, listening: false, saw: false, timer: 0 };

  var HINT = {
    idle: 'القرص ثابت ويُدار باليد: وجّه أعلاه نحو الشمال ببوصلة حقيقية أو بالشمس، ثم اتّبع السهم الذهبي.',
    pending: 'جارٍ تشغيل البوصلة…',
    live: 'بوصلة الهاتف تعمل: القرص يدور مع جهازك، والسهم الذهبي يشير إلى القبلة.',
    unsupported: 'لا بوصلة في هذا الجهاز. القرص ثابت: وجّه أعلاه نحو الشمال ببوصلة حقيقية أو بالشمس، ثم اتّبع السهم الذهبي.',
    denied: 'لم يُسمح بالبوصلة. القرص ثابت: وجّه أعلاه نحو الشمال ببوصلة حقيقية أو بالشمس.'
  };

  function setCompassState(st) {
    COMPASS.state = st;
    if (hintEl) { hintEl.textContent = T(HINT[st] || HINT.idle); }
    if (compBtn) { compBtn.hidden = !(st === 'idle' || st === 'denied'); }
  }

  /* الاتجاه من الشمال الحقيقي: webkitCompassHeading إن وُجد، وإلا alpha مع علامة absolute */
  function headingOf(e) {
    if (e && typeof e.webkitCompassHeading === 'number' && isFinite(e.webkitCompassHeading) && e.webkitCompassHeading >= 0) {
      return e.webkitCompassHeading;
    }
    if (e && e.absolute === true && typeof e.alpha === 'number' && isFinite(e.alpha)) {
      return (360 - e.alpha) % 360;
    }
    return null;
  }

  function applyDial() {
    if (dialEl && COMPASS.smooth !== null) {
      dialEl.style.transform = 'rotate(' + (-COMPASS.smooth).toFixed(2) + 'deg)';
    }
  }

  function onOrient(e) {
    var h = headingOf(e);
    if (h === null) { return; }
    COMPASS.saw = true;
    COMPASS.heading = h;
    if (COMPASS.state !== 'live') { setCompassState('live'); }
    /* أول قراءة تُطبَّق فورًا، ثم يتولّى التنعيم بقية الحركة */
    if (COMPASS.smooth === null) { COMPASS.smooth = h; applyDial(); }
    if (!COMPASS.raf) { COMPASS.raf = requestAnimationFrame(tick); }
  }

  /* تنعيم دائري: أقصر مسار بين الزاويتين، فلا يقفز القرص عند عبور ٠/٣٦٠ */
  function tick() {
    COMPASS.raf = 0;
    if (COMPASS.heading === null) { return; }
    if (COMPASS.smooth === null) { COMPASS.smooth = COMPASS.heading; }
    var d = ((COMPASS.heading - COMPASS.smooth + 540) % 360) - 180;
    if (Math.abs(d) < 0.12) {
      COMPASS.smooth = COMPASS.heading;
    } else {
      COMPASS.smooth = (COMPASS.smooth + d * 0.22 + 360) % 360;
    }
    applyDial();
    if (Math.abs(d) >= 0.12) { COMPASS.raf = requestAnimationFrame(tick); }
  }

  function listenOrient() {
    if (COMPASS.listening) { return; }
    COMPASS.listening = true;
    if ('ondeviceorientationabsolute' in window) {
      window.addEventListener('deviceorientationabsolute', onOrient, true);
    }
    window.addEventListener('deviceorientation', onOrient, true);
  }

  /* iOS ١٣+ لا يمنح البوصلة إلا من لمسة المستخدم، فلا تُطلب إلا من زر */
  function startCompass() {
    if (COMPASS.state === 'live' || COMPASS.state === 'pending') { return; }
    setCompassState('pending');
    /* نُصغي أولًا: على iOS لا تصل الأحداث قبل الإذن، وعلى غيره تصل فورًا */
    listenOrient();
    var ask;
    try {
      if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
        ask = DeviceOrientationEvent.requestPermission();
      } else {
        ask = 'granted';
      }
    } catch (err) { ask = 'granted'; }

    Promise.resolve(ask).then(function (res) {
      if (res !== 'granted') { setCompassState('denied'); return; }
      COMPASS.saw = false;
      clearTimeout(COMPASS.timer);
      COMPASS.timer = setTimeout(function () {
        if (!COMPASS.saw && COMPASS.state !== 'live') { setCompassState('unsupported'); }
      }, 1500);
    }).catch(function () { setCompassState('denied'); });
  }

  /* ---------- التشغيل ---------- */

  function onLang() {
    paintCityOptions();
    renderStatus();
    setCompassState(COMPASS.state);
    var p = read();
    if (p) { paint(p); }
  }

  function start() {
    I18N.start(onLang);
    buildTicks();
    paintCityOptions();

    var saved = read();
    if (saved && typeof saved.lat === 'number' && typeof saved.lon === 'number') {
      paint(saved);
    } else {
      chooseCity('cairo', true);
    }

    sel.addEventListener('change', function () {
      if (sel.value) { chooseCity(sel.value); }
    });

    if (geoBtn) { geoBtn.addEventListener('click', function () { startCompass(); useGeo(false); }); }
    if (compBtn) { compBtn.addEventListener('click', function () { startCompass(); }); }

    if (applyBtn) {
      applyBtn.addEventListener('click', function () {
        var la = parseFloat((latIn.value || '').replace(',', '.'));
        var lo = parseFloat((lonIn.value || '').replace(',', '.'));
        if (!isFinite(la) || !isFinite(lo) || la < -90 || la > 90 || lo < -180 || lo > 180) {
          setStatus('أدخل خط عرض بين -٩٠ و٩٠ وخط طول بين -١٨٠ و١٨٠.');
          return;
        }
        var p = { kind: 'manual', city: '', lat: la, lon: lo };
        save(p);
        setStatus('حُسب الاتجاه من الإحداثيات التي أدخلتها.');
        paint(p);
      });
    }

    /* لا يُطلب الموضع تلقائيًا إن كان المتصفح لا يمنحه هنا، فلا نترك القارئ أمام رسالة خطأ عند كل فتح */
    var canGeo = !!navigator.geolocation && window.isSecureContext && location.protocol !== 'file:';
    if (!canGeo) {
      setStatus('المتصفح لا يمنح الموضع إلا على اتصال آمن (https). اختر مدينتك أو أدخل إحداثياتك.');
    } else {
      useGeo(true);
    }

    /* القرص يبدأ ثابتًا ويُدار باليد حتى يصل اتجاه من البوصلة */
    setCompassState('idle');
  }

  start();
})();
