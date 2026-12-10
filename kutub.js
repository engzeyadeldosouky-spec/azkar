/* كتب: بطاقات الكتب، ولكلّ كتابٍ غلافٌ مرسوم من داخل الموقع (SVG) فلا صورة تُحمَّل ولا رابط ينكسر.
   لإضافة كتاب: أضف عنصرًا في kutub-data.js فقط. */
(function () {
  'use strict';

  var D = window.KUTUB_DATA;
  var I18N = window.I18N;
  if (!D || !D.books) { return; }

  var grid = document.getElementById('kt-grid');
  var countEl = document.getElementById('kt-count');

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function ground(id, kind) {
    if (kind === 'arch') {
      return '<pattern id="' + id + '" width="46" height="46" patternUnits="userSpaceOnUse">' +
        '<path d="M8 40 V24 A15 15 0 0 1 38 24 V40" fill="none" stroke="#C5A46D" stroke-width="0.7" opacity="0.26"/>' +
        '<circle cx="23" cy="12" r="1.1" fill="#C5A46D" opacity="0.28"/>' +
        '</pattern>';
    }
    return '<pattern id="' + id + '" width="40" height="40" patternUnits="userSpaceOnUse">' +
      '<g fill="none" stroke="#C5A46D" stroke-width="0.7" opacity="0.24">' +
      '<rect x="9" y="9" width="22" height="22"/>' +
      '<rect x="9" y="9" width="22" height="22" transform="rotate(45 20 20)"/>' +
      '</g></pattern>';
  }

  function cover(b) {
    var pid = 'kt-' + b.id;
    var lines = b.coverLines || [b.title];
    var two = lines.length > 1;
    var y1 = two ? 176 : 190;
    var y2 = 218;
    var ruleY = two ? 246 : 232;
    var authY = two ? 272 : 262;
    var titleSize = two ? 27 : 26;
    var svg = '<svg class="kt__svg" viewBox="0 0 240 360" role="img" aria-label="غلاف ' + esc(b.title) + '">' +
      '<defs>' +
      '<linearGradient id="g-' + pid + '" x1="0" y1="0" x2="0.4" y2="1">' +
      '<stop offset="0" stop-color="#1d2b38"/><stop offset="0.55" stop-color="#18232D"/><stop offset="1" stop-color="#141d26"/>' +
      '</linearGradient>' +
      ground('p-' + pid, b.ground) +
      '</defs>' +
      '<rect width="240" height="360" fill="url(#g-' + pid + ')"/>' +
      '<rect width="240" height="360" fill="url(#p-' + pid + ')"/>' +
      '<rect x="9.5" y="9.5" width="221" height="341" fill="none" stroke="#C5A46D" stroke-opacity="0.42"/>' +
      '<rect x="15.5" y="15.5" width="209" height="329" fill="none" stroke="#C5A46D" stroke-opacity="0.16"/>' +
      '<g stroke="#C5A46D" stroke-opacity="0.5">' +
      '<path d="M120 34 l6 6 -6 6 -6 -6 z" fill="#C5A46D" fill-opacity="0.16"/>' +
      '<path d="M86 40 H104 M136 40 H154" stroke-opacity="0.6"/>' +
      '</g>' +
      '<text x="120" y="' + y1 + '" text-anchor="middle" direction="rtl" fill="#F5F0E6" ' +
      'font-family="Amiri, serif" font-size="' + titleSize + '">' + esc(lines[0]) + '</text>' +
      (two ? '<text x="120" y="' + y2 + '" text-anchor="middle" direction="rtl" fill="#F5F0E6" ' +
        'font-family="Amiri, serif" font-size="' + titleSize + '">' + esc(lines[1]) + '</text>' : '') +
      '<path d="M96 ' + ruleY + ' H144" stroke="#C5A46D" stroke-opacity="0.45"/>' +
      '<text x="120" y="' + authY + '" text-anchor="middle" direction="rtl" fill="#F5F0E6" fill-opacity="0.7" ' +
      'font-family="Plex Arabic, sans-serif" font-size="11">' + esc(b.coverAuthor || b.author) + '</text>' +
      '<g stroke="#C5A46D" stroke-opacity="0.34">' +
      '<path d="M120 300 l4 4 -4 4 -4 -4 z" fill="#C5A46D" fill-opacity="0.12"/>' +
      '<path d="M92 304 H112 M128 304 H148"/>' +
      '</g>' +
      '<text x="120" y="330" text-anchor="middle" fill="#C5A46D" fill-opacity="0.5" ' +
      'font-family="Plex Arabic, sans-serif" font-size="8.5" letter-spacing="3">بنيان</text>' +
      '</svg>';
    return svg;
  }

  function paint() {
    grid.textContent = '';
    for (var i = 0; i < D.books.length; i++) {
      var b = D.books[i];
      var a = document.createElement('a');
      a.className = 'kt__card';
      a.href = b.href;
      a.setAttribute('aria-label', b.title + ' — ' + b.author);

      var cov = document.createElement('span');
      cov.className = 'kt__cover';
      cov.innerHTML = cover(b);
      a.appendChild(cov);

      var body = document.createElement('span');
      body.className = 'kt__body';

      var t = document.createElement('span');
      t.className = 'kt__title';
      t.textContent = b.title;
      body.appendChild(t);

      var au = document.createElement('span');
      au.className = 'kt__author';
      au.textContent = b.author;
      body.appendChild(au);

      var ds = document.createElement('span');
      ds.className = 'kt__desc';
      ds.textContent = b.desc;
      body.appendChild(ds);

      if (b.tags && b.tags.length) {
        var tg = document.createElement('span');
        tg.className = 'kt__tags';
        for (var k = 0; k < b.tags.length; k++) {
          var s = document.createElement('span');
          s.className = 'kt__tag';
          s.textContent = b.tags[k];
          tg.appendChild(s);
        }
        body.appendChild(tg);
      }

      var go = document.createElement('span');
      go.className = 'kt__go';
      go.textContent = 'افتح الكتاب ←';
      body.appendChild(go);

      a.appendChild(body);
      grid.appendChild(a);
    }
    if (countEl) {
      countEl.textContent = (I18N ? I18N.num(D.books.length) : D.books.length) + ' كتب';
    }
  }

  paint();
})();
