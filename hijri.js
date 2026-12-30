/* التاريخ الهجري لموقع بنيان — بيستخدم تقويم أم القرى من Intl
   (islamic-umalqura)، مش تاريخ ميلادي مكتوب بالإيد.
   الهدف الحالي: يوم عرفة = ٩ ذي الحجة. */
(function () {
  'use strict';

  var FMT = null;
  try {
    FMT = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      day: 'numeric', month: 'numeric', year: 'numeric'
    });
  } catch (e) { FMT = null; }

  /* بيرجّع {day, month, year} بالهجري، أو null لو المتصفح ما بيدعمش التقويم. */
  function hijriOf(date) {
    if (!FMT) { return null; }
    try {
      var parts = FMT.formatToParts(date || new Date());
      var out = {};
      for (var i = 0; i < parts.length; i++) {
        if (parts[i].type === 'day' || parts[i].type === 'month' || parts[i].type === 'year') {
          out[parts[i].type] = parseInt(parts[i].value, 10);
        }
      }
      if (!out.day || !out.month || !out.year) { return null; }
      return out;
    } catch (e) { return null; }
  }

  function isArafah(date) {
    var h = hijriOf(date || new Date());
    return !!h && h.month === 12 && h.day === 9;
  }

  window.BunyanHijri = { hijriOf: hijriOf, isArafah: isArafah };
})();
