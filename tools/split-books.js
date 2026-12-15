#!/usr/bin/env node
/* تقسيم نصّ كتب الفقه إلى أجزاء تُحمَّل عند الطلب.

   الاستخدام:
     node tools/split-books.js            يقسّم كلّ الكتب المذكورة في BOOKS
     node tools/split-books.js --dry      يطبع الجدول فقط بلا كتابة ملفّات

   لماذا: صفحة الكتاب كانت تحمّل ملفّ البيانات كاملًا (٢ م.ب لكتاب العبادات)
   قبل أن يظهر أوّل حرف. صارت تُحمَّل أوّلًا بطاقة الكتاب (index.js: العنوان
   والأجزاء وأرقام صفحات الطبعة، بلا نصّ)، ثم يُطلب نصّ الكتاب المفتوح وحده.

   حدّ القطع: نهاية باب (كتاب/فصل). والكتاب الذي يتجاوز MAX_PART بايتًا يُقسَّم
   عند أوّل فقرة تبدأ صفحةً جديدة من الطبعة، فلا يقع حدّ الجزء في وسط صفحة.

   صيغة الملفّات، على غرار he/chunk في مكتبة الحديث:
     books/<id>/index.js   →  window.BOOK_SOURCE = {...}
     books/<id>/c<باب>-<جزء>.js →  window.BOOK_CHUNK("<id>","<باب>-<جزء>",[فقرات]) */

'use strict';

var fs = require('fs');
var path = require('path');
var zlib = require('zlib');

var ROOT = path.join(__dirname, '..');

/* حدّ الجزء: ١٨٠ ك.ب من النصّ الخام، أي نحو ٣٠ ك.ب بعد ضغط بروتلي.
   رقم اختير لأنّه يبقي أوّل رسم للصفحة تحت ثانية على شبكة ضعيفة، ولا
   يكثر الملفّات بلا داعٍ (أكبر كتاب في الموقع ٥٦٣ ك.ب = ثلاثة أجزاء). */
var MAX_PART = 180 * 1024;

/* الكتب: الملفّ المصدر، ومعرّف المجلّد على الموقع. */
var BOOKS = [
  { id: 'fiqh-ibadat', src: 'fiqh-ibadat-data.js' },
  { id: 'fiqh-muamalat', src: 'fiqh-muamalat-data.js' },
  { id: 'fiqh-nawazil', src: 'fiqh-nawazil-data.js' },
  { id: 'fiqh-usra', src: 'fiqh-usra-data.js' }
];

var dry = process.argv.indexOf('--dry') !== -1;

function br(buf) {
  return zlib.brotliCompressSync(buf, {
    params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11 }
  }).length;
}

/* الفقرات التي تبدأ صفحةً جديدة من الطبعة: هي مواضع القطع المرشّحة. */
function startsPage(b, prev) {
  return b && b.p && (!prev || prev.p !== b.p);
}

function splitChapter(ch, maxPart) {
  var blocks = ch.blocks;
  var parts = [];
  var start = 0;
  var i = 0;

  while (start < blocks.length) {
    /* نمدّ الجزء حتى نتجاوز الحدّ */
    var size = 0;
    i = start;
    while (i < blocks.length && size < maxPart) {
      size += Buffer.byteLength(JSON.stringify(blocks[i]));
      i++;
    }
    var end = i;
    /* لو بقي بعدنا فقرات، نرجع للخلف إلى أقرب فقرة تبدأ صفحةً جديدة،
       بشرط ألّا يقلّ الجزء عن نصف الحدّ (وإلّا قبلنا القطع كما هو). */
    if (end < blocks.length) {
      var back = end;
      var floor = start + Math.max(1, Math.floor((end - start) * 0.6));
      while (back > floor && !startsPage(blocks[back], blocks[back - 1])) {
        back--;
      }
      if (back > floor) { end = back; }
    }
    var slice = blocks.slice(start, end);
    var from = ch.from;
    var to = ch.to;
    for (var k = 0; k < slice.length; k++) {
      if (slice[k].p) { from = slice[k].p; break; }
    }
    for (var m = slice.length - 1; m >= 0; m--) {
      if (slice[m].p) { to = slice[m].p; break; }
    }
    parts.push({ blocks: slice, from: from, to: to });
    start = end;
  }

  /* جزء أخير صغير جدًّا (أقلّ من ربع الحدّ) يُضمّ إلى ما قبله: طلبٌ إضافي
     لصفحة أو صفحتين لا يستحقّ ملفًّا خاصًّا. */
  if (parts.length > 1) {
    var last = parts[parts.length - 1];
    var prev = parts[parts.length - 2];
    if (Buffer.byteLength(JSON.stringify(last.blocks)) < MAX_PART / 4) {
      prev.blocks = prev.blocks.concat(last.blocks);
      prev.to = last.to;
      parts.pop();
    }
  }

  if (!parts.length) { parts.push({ blocks: [], from: ch.from, to: ch.to }); }
  return parts;
}

function quote(s) { return JSON.stringify(s); }

function buildBook(book) {
  var srcPath = path.join(ROOT, book.src);
  var src = fs.readFileSync(srcPath, 'utf8');
  /* الملفّ المصدر على صيغة: window.FIQH_IBADAT_DATA = {...}; */
  var eq = src.indexOf('=');
  var json = src.slice(eq + 1).trim().replace(/;\s*$/, '');
  var D = JSON.parse(json);

  var outDir = path.join(ROOT, 'books', book.id);
  if (!dry) { fs.mkdirSync(outDir, { recursive: true }); }

  var index = {
    id: book.id,
    v: '1',
    book: D.book,
    sub: D.sub,
    author: D.author,
    publisher: D.publisher,
    edition: D.edition,
    pages: D.pages,
    pagesCount: D.pagesCount,
    sourceName: D.sourceName,
    sourceUrl: D.sourceUrl,
    copiedOn: D.copiedOn,
    base: 'books/' + book.id + '/',
    chapters: []
  };

  var rows = [];
  var totalBytes = 0;
  var totalBr = 0;

  D.chapters.forEach(function (ch, ci) {
    var parts = splitChapter(ch, MAX_PART);
    var entry = {
      n: ch.n,
      title: ch.title,
      vol: ch.vol,
      from: ch.from,
      to: ch.to,
      blocks: ch.blocks.length,
      parts: []
    };
    parts.forEach(function (p, pi) {
      var key = ci + '-' + pi;
      var name = 'c' + key + '.js';
      var body = 'window.BOOK_CHUNK(' + quote(book.id) + ',' + quote(key) + ',' +
        JSON.stringify(p.blocks) + ');\n';
      var buf = Buffer.from(body, 'utf8');
      var compressed = br(buf);
      totalBytes += buf.length;
      totalBr += compressed;
      entry.parts.push({
        u: name,
        from: p.from,
        to: p.to,
        blocks: p.blocks.length,
        bytes: buf.length
      });
      if (!dry) { fs.writeFileSync(path.join(outDir, name), body); }
      rows.push([book.id, name, p.blocks.length, p.from + '–' + p.to, buf.length, compressed]);
    });
    index.chapters.push(entry);
  });

  var indexBody = 'window.BOOK_SOURCE=' + JSON.stringify(index) + ';\n';
  if (!dry) { fs.writeFileSync(path.join(outDir, 'index.js'), indexBody); }

  return {
    id: book.id,
    chapters: D.chapters.length,
    parts: rows.length,
    indexBytes: Buffer.byteLength(indexBody),
    totalBytes: totalBytes,
    totalBr: totalBr,
    rows: rows
  };
}

var results = BOOKS.map(buildBook);

var w = [14, 14, 8, 12, 12, 12];
function line(cells) {
  return cells.map(function (c, i) {
    var s = String(c);
    while (s.length < w[i]) { s += ' '; }
    return s;
  }).join('  ');
}
console.log(line(['book', 'part', 'blocks', 'printed', 'bytes', 'brotli']));
results.forEach(function (r) {
  r.rows.forEach(function (row) { console.log(line(row)); });
  console.log(line(['', 'TOTAL ' + r.parts + ' parts', '', '',
    r.totalBytes, r.totalBr]) + '   index.js ' + r.indexBytes + ' B');
  console.log('');
});

var sumRaw = results.reduce(function (a, r) { return a + r.totalBytes; }, 0);
var sumBr = results.reduce(function (a, r) { return a + r.totalBr; }, 0);
console.log('المجموع: ' + results.length + ' كتب، ' +
  results.reduce(function (a, r) { return a + r.parts; }, 0) + ' جزءًا، ' +
  sumRaw + ' بايت خام، ' + sumBr + ' بايت بروتلي (تقدير ضغط محلّي).');
if (dry) { console.log('(--dry: لم تُكتب ملفّات)'); }
