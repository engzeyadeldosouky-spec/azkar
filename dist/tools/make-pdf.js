#!/usr/bin/env node
'use strict';

var fs = require('fs');
var path = require('path');
var execFileSync = require('child_process').execFileSync;

var ROOT = path.join(__dirname, '..');
var OUT = path.join(ROOT, 'pdf');
var CHROME = process.env.CHROME || 'google-chrome';
var FONT_R = path.join(ROOT, 'fonts', 'amiri-arabic-400-normal.woff2');
var FONT_B = path.join(ROOT, 'fonts', 'amiri-arabic-700-normal.woff2');

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function ar(n) {
  return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[Number(d)]; });
}

function fontData(p) {
  return fs.readFileSync(p).toString('base64');
}

function style() {
  return '@font-face{font-family:AmiriP;src:url(data:font/woff2;base64,' + fontData(FONT_R) + ') format("woff2");font-weight:400}' +
    '@font-face{font-family:AmiriP;src:url(data:font/woff2;base64,' + fontData(FONT_B) + ') format("woff2");font-weight:700}' +
    '@page{size:148mm 210mm;margin:15mm 13mm 16mm}' +
    'html,body{margin:0;padding:0;background:#fff;color:#111}' +
    'body{font-family:AmiriP,serif;font-size:10.5pt;line-height:1.95;text-align:justify}' +
    'h3{font-weight:700;font-size:11.5pt;margin:0.85em 0 0.35em;color:#1d2b38;page-break-after:avoid}' +
    'p{margin:0 0 0.45em;text-indent:1.2em}' +
    '.pgmark{font-size:8pt;color:#8a7a4f;text-align:center;margin:0.9em 0 0.5em;letter-spacing:0.05em;page-break-after:avoid}' +
    '.hdr{font-size:8pt;color:#6b7280;text-align:center;margin-bottom:0.8em;border-bottom:0.4pt solid #d8d2c2;padding-bottom:0.35em}' +
    '.title{page-break-after:always;text-align:center;padding-top:14mm}' +
    '.title h1{font-size:24pt;font-weight:700;margin:0 0 0.2em;color:#1d2b38}' +
    '.title .sub{font-size:11pt;color:#4b5563;margin:0 0 1.6em}' +
    '.title .rule{width:40mm;height:0.6pt;background:#c5a46d;margin:1.2em auto}' +
    '.title dl{display:grid;grid-template-columns:auto 1fr;gap:0.25em 0.8em;font-size:9pt;text-align:start;margin:0 12mm}' +
    '.title dt{color:#8a7a4f}' +
    '.title dd{margin:0;color:#111}' +
    '.title .foot{margin-top:2.2em;font-size:8pt;color:#6b7280}' +
    '.toc{page-break-after:always}' +
    '.toc h2{font-size:14pt;margin:0 0 0.8em;color:#1d2b38}' +
    '.toc ol{list-style:none;margin:0;padding:0;font-size:10pt}' +
    '.toc li{display:flex;justify-content:space-between;gap:0.6em;border-bottom:0.3pt dotted #d8d2c2;padding:0.3em 0}' +
    '.toc .r{color:#8a7a4f;white-space:nowrap}' +
    '.part{page-break-before:always;text-align:center;padding-top:22mm}' +
    '.part h2{font-size:17pt;margin:0 0 0.3em;color:#1d2b38}' +
    '.part p{font-size:9pt;color:#6b7280;text-indent:0}';
}

function shell(title, body) {
  return '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>' + esc(title) + '</title><style>' +
    style() + '</style></head><body>' + body + '</body></html>';
}

function titlePage(meta) {
  var rows = '';
  (meta.rows || []).forEach(function (r) {
    rows += '<dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd>';
  });
  return '<section class="title"><h1>' + esc(meta.title) + '</h1>' +
    '<p class="sub">' + esc(meta.sub) + '</p><div class="rule"></div>' +
    '<dl>' + rows + '</dl><div class="rule"></div>' +
    '<p class="foot">' + esc(meta.foot) + '</p></section>';
}

function toc(chapters) {
  var items = '';
  chapters.forEach(function (c) {
    var vol = c.vol ? 'ج' + ar(c.vol) + ' · ' : '';
    items += '<li><span>' + esc(c.title) + '</span><span class="r">' + vol + 'ص ' + ar(c.from) + ' – ' + ar(c.to) + '</span></li>';
  });
  return '<section class="toc"><h2>المحتويات</h2><ol>' + items + '</ol></section>';
}

function flow(blocks, header) {
  var out = '';
  var lastP = null;
  for (var i = 0; i < blocks.length; i++) {
    var b = blocks[i];
    if (b.p && b.p !== lastP) {
      out += '<div class="pgmark">ص ' + ar(b.p) + '</div>';
      lastP = b.p;
    }
    if (b.k === 's') { out += '<h3>' + esc(b.t) + '</h3>'; }
    else { out += '<p>' + esc(b.t) + '</p>'; }
  }
  return '<div class="hdr">' + esc(header) + '</div>' + out;
}

function render(name, html) {
  var hp = path.join('/tmp', 'binyan-' + name + '.html');
  var pp = path.join(OUT, name + '.pdf');
  fs.writeFileSync(hp, html);
  var t0 = Date.now();
  execFileSync(CHROME, ['--headless', '--no-sandbox', '--disable-gpu', '--no-pdf-header-footer',
    '--print-to-pdf=' + pp, '--virtual-time-budget=30000', 'file://' + hp], { stdio: 'ignore' });
  var ms = Date.now() - t0;
  var info = execFileSync('pdfinfo', [pp], { encoding: 'utf8' });
  var pages = (info.match(/Pages:\s+(\d+)/) || [])[1];
  console.log(name + ': ' + pages + ' pages, ' + (fs.statSync(pp).size / 1048576).toFixed(2) + ' MB, ' + ms + ' ms');
  return { pages: Number(pages), bytes: fs.statSync(pp).size };
}

function fiqh() {
  global.window = {};
  require(path.join(ROOT, 'books', 'fiqh-ibadat', 'index.js'));
  var S = global.window.BOOK_SOURCE;
  var got = {};
  var total = 0;
  global.window.BOOK_CHUNK = function (id, key, blocks) { got[key] = blocks; total += blocks.length; };
  S.chapters.forEach(function (ch) {
    ch.parts.forEach(function (pt) {
      require(path.join(ROOT, 'books', 'fiqh-ibadat', pt.u));
    });
  });
  var body = titlePage({
    title: S.book,
    sub: S.sub,
    rows: [
      ['المؤلف', S.author],
      ['الناشر', S.publisher],
      ['الطبعة', S.edition],
      ['الصفحات', S.pages],
      ['المصدر', S.sourceName + ' — ' + S.sourceUrl]
    ],
    foot: 'نسخة PDF مولّدة من نصّ كتاب بنيان — binyan.pages.dev'
  });
  body += toc(S.chapters);
  S.chapters.forEach(function (ch) {
    var blocks = [];
    ch.parts.forEach(function (pt) {
      var key = pt.u.replace(/^c/, '').replace(/\.js$/, '');
      if (got[key]) { blocks = blocks.concat(got[key]); }
    });
    var head = ch.title + (ch.vol ? ' — ج' + ar(ch.vol) : '');
    body += '<h3 style="font-size:14pt;margin-top:0">' + esc(head) + '</h3>';
    body += flow(blocks, S.book + ' — ' + head);
  });
  console.log('fiqh blocks loaded ' + total);
  return render('fiqh-ibadat', shell(S.book + ' — ' + S.sub, body));
}

function halia() {
  global.window = {};
  require(path.join(ROOT, 'halia-data.js'));
  require(path.join(ROOT, 'halia-sharh-data.js'));
  var H = global.window.HALIA_DATA;
  var SH = global.window.HALIA_SHARH_DATA;
  var body = titlePage({
    title: H.book,
    sub: H.sub,
    rows: [
      ['المؤلف', H.author],
      ['الناشر', H.publisher],
      ['الطبعة', H.edition],
      ['الصفحات', H.pages],
      ['المصدر', H.sourceName + ' — ' + H.sourceUrl]
    ],
    foot: 'نسخة PDF مولّدة من نصّ كتاب بنيان — binyan.pages.dev'
  });
  body += toc(H.chapters);
  H.chapters.forEach(function (ch) {
    body += '<h3 style="font-size:14pt;margin-top:0">' + esc(ch.title) + '</h3>';
    body += flow(ch.blocks, H.book + ' — ' + ch.title);
  });
  var byChap = {};
  Object.keys(SH.blocks).forEach(function (k) {
    var parts = k.split(':');
    var c = Number(parts[0]);
    var i = Number(parts[1]);
    if (!byChap[c]) { byChap[c] = []; }
    byChap[c].push({ i: i, t: SH.blocks[k].t, p: SH.blocks[k].p });
  });
  body += '<section class="part"><h2>' + esc(SH.book) + '</h2><p>' + esc(SH.sub) + '</p>' +
    '<p>' + esc(SH.author) + ' · ' + esc(SH.pages) + '</p></section>';
  H.chapters.forEach(function (ch, ci) {
    var list = (byChap[ci] || []).sort(function (a, b) { return a.i - b.i; });
    if (!list.length) { return; }
    body += '<h3 style="font-size:14pt;margin-top:0">' + esc(ch.title) + '</h3>';
    body += flow(list.map(function (x) { return { t: x.t, p: x.p }; }), SH.book + ' — ' + ch.title);
  });
  return render('halia', shell(H.book, body));
}

fs.mkdirSync(OUT, { recursive: true });
var a = fiqh();
var b = halia();
console.log(JSON.stringify({ fiqh: a, halia: b }));
