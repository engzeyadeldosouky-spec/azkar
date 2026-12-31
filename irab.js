/* الإعراب: تحليل نحوي آلي كلمة-كلمة من Quranic Arabic Corpus (Kais Dukes،
   جامعة ليدز — رخصة GPL-3.0). البيانات تحليل حاسوبي، مش إعراب كتاب معتمد،
   وده مكتوب تحت القسم. النصّ نفسه من quran-data.js وما بيتغيّرش. */
(function () {
  'use strict';

  var cache = {};

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) { n.className = cls; }
    if (text != null) { n.textContent = text; }
    return n;
  }

  function load(surah) {
    if (cache[surah]) { return Promise.resolve(cache[surah]); }
    return fetch('data/irab/' + surah + '.json', { credentials: 'omit' })
      .then(function (r) {
        if (r.status === 404) { return { w: [] }; }
        if (!r.ok) { throw new Error('HTTP ' + r.status); }
        return r.json();
      })
      .then(function (d) { cache[surah] = d; return d; });
  }

  function render(box, text, surah, ayah) {
    box.textContent = '';
    box.appendChild(el('p', 'tj-state', 'بيحمّل التحليل النحوي…'));

    return load(surah).then(function (d) {
      box.textContent = '';
      var row = (d.w && d.w[ayah - 1]) || [];
      var words = text.split(' ').filter(Boolean);

      if (!row.length) {
        box.appendChild(el('p', 'mt-intro',
          'التحليل النحوي الآلي مش متاح للآية دي — تقسيم الكلمات في المصدر النحوي مش مطابق لتقسيم نصّ المصحف عندنا، ومش هنعرض تحليل مزحوم على غير موضعه.'));
        box.appendChild(note());
        return;
      }

      box.appendChild(el('p', 'mt-intro',
        'كل كلمة ووصفها النحوي بالترتيب، من تحليل آلي. ده مش إعراب كتاب معتمد، ومش فتوى ولا حكم شرعي.'));

      var list = el('div', 'ir-list');
      words.forEach(function (w, i) {
        var item = el('div', 'ir-item');
        item.appendChild(el('span', 'ir-word', w));
        item.appendChild(el('span', 'ir-tag', row[i] || '—'));
        list.appendChild(item);
      });
      box.appendChild(list);
      box.appendChild(note());
    }).catch(function (err) {
      box.textContent = '';
      box.appendChild(el('p', 'tj-state tj-state--err',
        'تعذّر تحميل التحليل النحوي' + (err && err.message ? ' · ' + err.message : '')));
    });
  }

  function note() {
    var p = el('p', 'tj-src');
    p.appendChild(document.createTextNode('التحليل النحوي: '));
    var a = el('a', null, 'Quranic Arabic Corpus');
    a.href = 'http://corpus.quran.com';
    a.target = '_blank';
    a.rel = 'noopener';
    p.appendChild(a);
    p.appendChild(document.createTextNode(' — Kais Dukes، جامعة ليدز، رخصة GPL-3.0. تحليل حاسوبي آلي، مش إعراب كتاب معتمد.'));
    return p;
  }

  window.BayanIrab = { render: render, load: load };
})();
