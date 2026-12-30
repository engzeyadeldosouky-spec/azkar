/* حساب مواقيت الصلاة — نفس معادلات salah.js، مستخدم في اختيار أذكار الوقت
   وفي صفحة المواقيت. ملف مستقل عشان الصفحتين يستخدموه من غير تكرار. */
(function () {
  'use strict';
var PRAYERS = [
    { id: 'fajr', ar: 'الفجر' },
    { id: 'sunrise', ar: 'الشروق', sun: true },
    { id: 'dhuhr', ar: 'الظهر' },
    { id: 'asr', ar: 'العصر' },
    { id: 'maghrib', ar: 'المغرب' },
    { id: 'isha', ar: 'العشاء' }
  ];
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

   
  function julian(y, m, d) {
    if (m <= 2) { y -= 1; m += 12; }
    var A = Math.floor(y / 100);
    var B = 2 - A + Math.floor(A / 4);
    return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
  }

   
  function sunPosition(jd) {
    var D = jd - 2451545.0;
    var g = fixAngle(357.529 + 0.98560028 * D);
    var q = fixAngle(280.459 + 0.98564736 * D);
    var L = fixAngle(q + 1.915 * sin(g) + 0.020 * sin(2 * g));
    var e = 23.439 - 0.00000036 * D;
    var RA = fixHour(atan2(cos(e) * sin(L), cos(L)) / 15);
    return { decl: asin(sin(e) * sin(L)), eqt: q / 15 - RA };
  }

   
  function utcTimes(y, m, d, lat, lon, method, asrFactor) {
    var jDate = julian(y, m, d) - lon / 360;

    function sunPos(t) { return sunPosition(jDate + t); }
    function midDay(t) { return fixHour(12 - sunPos(t).eqt); }

     
    function angleTime(angle, t, beforeNoon) {
      var decl = sunPos(t).decl;
      var noon = midDay(t);
      var c = (-sin(angle) - sin(decl) * sin(lat)) / (cos(decl) * cos(lat));
      if (!(c > -1 && c < 1)) { return NaN; }
      var T2 = Math.acos(c) * R2D / 15;
      return noon + (beforeNoon ? -T2 : T2);
    }

     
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

    
 
    var night = fixHour(t.sunrise - t.sunset);
    t.fajr = highLat(t.fajr, t.sunrise, night, method.fajr, true);
    if (method.isha != null) { t.isha = highLat(t.isha, t.sunset, night, method.isha, false); }
    if (method.maghrib) { t.maghrib = highLat(t.maghrib, t.sunset, night, method.maghrib, false); }

     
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

   
  function instantOf(y, m, d, hours) {
    var ms = Date.UTC(y, m - 1, d) + Math.round(hours * 3600000);
    var dt = new Date(ms);
    var want = Date.UTC(y, m - 1, d);
    var got = Date.UTC(dt.getFullYear(), dt.getMonth(), dt.getDate());
     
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

   

  
  function methodById(id) {
    for (var i = 0; i < METHODS.length; i++) { if (METHODS[i].id === id) { return METHODS[i]; } }
    return METHODS[0];
  }

  window.SalahTimes = {
    dayTimes: dayTimes,
    methodById: methodById,
    methods: METHODS,
    prayers: PRAYERS
  };
})();
