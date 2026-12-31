/* فضل السورة: الأحاديث اللي ذكرت السورة بنصّها، من المجموعات المفتوحة.
   نصّ الحديث منقول زي ما هو، والتخريج والحكم منسوبين لأصحابهم زي ما المصدر
   ذكرهم. مفيش أي تصنيف أو تعليق من عندنا — اللي بيحكم هو المحدّث. */
(function () {
  'use strict';

  var cache = {};

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) { n.className = cls; }
    if (text != null) { n.textContent = text; }
    return n;
  }

  function fmt(n) {
    return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.charAt(Number(d)); });
  }

  function load(surah) {
    if (cache[surah]) { return Promise.resolve(cache[surah]); }
    return fetch('data/fadl/' + surah + '.json', { credentials: 'omit' })
      .then(function (r) {
        if (r.status === 404) { return { h: [] }; }
        if (!r.ok) { throw new Error('HTTP ' + r.status); }
        return r.json();
      })
      .then(function (d) {
        cache[surah] = d;
        return d;
      });
  }

  function render(box, surah) {
    box.textContent = '';
    box.appendChild(el('p', 'tj-state', 'بيحمّل الأحاديث…'));

    return load(surah).then(function (d) {
      box.textContent = '';
      var list = (d && d.h) || [];

      if (!list.length) {
        box.appendChild(el('p', 'mt-intro',
          'مفيش في المجموعة المتاحة (البخاري، مسلم، السنن، الموطأ) حديث فيه ذكر صريح للسورة دي. ده حدّ المصدر المتاح، مش حكم على الفضل — ومفيش حاجة اتلفّقت هنا.'));
        box.appendChild(note());
        return;
      }

      box.appendChild(el('p', 'mt-intro',
        'الأحاديث اللي جت فيها السورة دي، بنصّها وتخريجها. الحكم على كل حديث منسوب لصاحبه زي ما المصدر ذكره.'));

      var wrap = el('div', 'fd-list');
      list.forEach(function (h) {
        var card = el('div', 'fd-card');
        var txt = el('p', 'fd-text', h.t);
        card.appendChild(txt);
        if (h.t.length > 420) {
          txt.classList.add('is-clip');
          var more = el('button', 'fd-more', 'اقرأ الحديث كامل');
          more.type = 'button';
          more.addEventListener('click', function () {
            var clipped = txt.classList.toggle('is-clip');
            more.textContent = clipped ? 'اقرأ الحديث كامل' : 'اختصر';
          });
          card.appendChild(more);
        }
        var foot = el('div', 'fd-foot');
        foot.appendChild(el('span', 'fd-ref', h.c + ' · حديث ' + fmt(h.n)));
        if (h.g && h.g.length) {
          var gs = el('span', 'fd-grades');
          h.g.forEach(function (g) {
            var chip = el('span', 'fd-grade', g.n + ': ' + g.g);
            gs.appendChild(chip);
          });
          foot.appendChild(gs);
        }
        card.appendChild(foot);
        wrap.appendChild(card);
      });
      box.appendChild(wrap);
      box.appendChild(note());
    }).catch(function (err) {
      box.textContent = '';
      box.appendChild(el('p', 'tj-state tj-state--err',
        'تعذّر تحميل الأحاديث' + (err && err.message ? ' · ' + err.message : '')));
    });
  }

  function note() {
    var p = el('p', 'tj-src');
    p.appendChild(document.createTextNode('المصدر: '));
    var a = el('a', null, 'fawazahmed0/hadith-api');
    a.href = 'https://github.com/fawazahmed0/hadith-api';
    a.target = '_blank';
    a.rel = 'noopener';
    p.appendChild(a);
    p.appendChild(document.createTextNode(' (رخصة Unlicense) — نصوص البخاري ومسلم والسنن والموطأ، والأحكام كما ذكرها المصدر باسم صاحبها.'));
    return p;
  }

  window.BayanFadl = { render: render, load: load };
})();
