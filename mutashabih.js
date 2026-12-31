/* المتشابهات: الآيات اللي تتشابه أولها أو نصّها مع الآية المفتوحة.
   البيانات من Waqar144/Quran_Mutashabihat_Data (رخصة CC0) — إعداد حفّاظ،
   مش حصر لكل تشابه في القرآن. النصّ نفسه من quran-data.js وما بيتغيّرش. */
(function () {
  'use strict';

  var URL = 'data/mutashabih.json';
  var data = null;
  var pending = null;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) { n.className = cls; }
    if (text != null) { n.textContent = text; }
    return n;
  }

  function load() {
    if (data) { return Promise.resolve(data); }
    if (pending) { return pending; }
    pending = fetch(URL, { credentials: 'omit' })
      .then(function (r) {
        if (!r.ok) { throw new Error('HTTP ' + r.status); }
        return r.json();
      })
      .then(function (d) { data = d; return d; });
    return pending;
  }

  function surahName(n) {
    var D = window.QURAN_DATA;
    if (!D || !D.surahs || !D.surahs[n - 1]) { return 'سورة ' + n; }
    return D.surahs[n - 1].name.replace(/^سُورَةُ\s*/, '').trim();
  }

  function ayahText(s, a) {
    var D = window.QURAN_DATA;
    if (!D || !D.surahs || !D.surahs[s - 1]) { return ''; }
    return D.surahs[s - 1].ayahs[a - 1] || '';
  }

  function refLabel(refs) {
    var parts = refs.map(function (r) {
      return 'سورة ' + surahName(r[0]) + ' · آية ' + r[1];
    });
    return parts.join(' + ');
  }

  function render(box, surah, ayah) {
    box.textContent = '';
    box.appendChild(el('p', 'tj-state', 'بيحمّل المتشابهات…'));

    return load().then(function (d) {
      box.textContent = '';
      var idx = d.i && d.i[surah + ':' + ayah];
      var entry = idx != null ? d.e[idx] : null;

      if (!entry) {
        box.appendChild(el('p', 'mt-intro',
          'مفيش في قاعدة المتشابهات مدخل للآية دي. القاعدة دي جمعها حفّاظ لأكثر المواضع اللي بتلخبط في الحفظ، مش حصر لكل تشابه في القرآن.'));
        box.appendChild(srcNote());
        return;
      }

      var n = entry.muts.length;
      box.appendChild(el('p', 'mt-intro',
        n === 1 ? 'الآية دي (الظاهرة فوق) ليها موضع واحد متشابه معاها. قارنهم بالترتيب.'
                : 'الآية دي (الظاهرة فوق) بتتشابه مع ' + n + ' مواضع. قارنهم بالترتيب.'));

      var list = el('div', 'mt-list');
      entry.muts.forEach(function (group) {
        var refs = group;
        var item = el('div', 'mt-item');
        item.appendChild(el('span', 'mt-ref', refLabel(refs)));
        var txt = refs.map(function (r) { return ayahText(r[0], r[1]); }).join(' ');
        item.appendChild(el('p', 'mt-text', txt));
        list.appendChild(item);
      });
      box.appendChild(list);
      box.appendChild(srcNote());
    }).catch(function (err) {
      box.textContent = '';
      box.appendChild(el('p', 'tj-state tj-state--err',
        'تعذّر تحميل المتشابهات' + (err && err.message ? ' · ' + err.message : '')));
    });
  }

  function srcNote() {
    var p = el('p', 'tj-src');
    p.appendChild(document.createTextNode('البيانات: '));
    var a = el('a', null, 'Waqar144/Quran_Mutashabihat_Data');
    a.href = 'https://github.com/Waqar144/Quran_Mutashabihat_Data';
    a.target = '_blank';
    a.rel = 'noopener';
    p.appendChild(a);
    p.appendChild(document.createTextNode(' (رخصة CC0) — إعداد حفّاظ، مش حصر.'));
    return p;
  }

  window.BayanMutashabih = { render: render, load: load };
})();
