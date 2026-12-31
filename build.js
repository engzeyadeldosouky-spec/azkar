#!/usr/bin/env node
/* بناء ملفات .min.js التي تحمّلها الصفحات.

   الاستخدام:
     node build.js           يبني الملفات المصغّرة من مصادرها
     node build.js --check   يتحقّق فقط: يخرج بكود غير صفري لو أي ملف مرفوع لا يطابق مصدره

   التفاصيل: terser بضغط وتشويش أسماء، وبلا تعليقات. لا تُحرّر ملفات .min.js
   يدويًّا أبدًا؛ عدّل المصدر ثم شغّل البناء.

   ملاحظة: styles.min.css بيتبني هنا كمان من styles.css بـ lightningcss (تصغير
   فقط، بلا تحويل صيغ). المصدر الوحيد هو styles.css؛ ما تعدّلش styles.min.css
   بإيدك، وشغّل node build.js --check قبل الرفع. */

'use strict';

var fs = require('fs');
var path = require('path');
var terser = require('terser');
var lightningcss = require('lightningcss');

var ROOT = __dirname;

/* الملفات التي تحمّلها الصفحات بصيغة .min.js. المصدر ← الناتج.

   ملاحظة: اسم الناتج مش دايمًا <المصدر>.min.js. صفحة الدروس بتحمّل
   lessons.v2.min.js من lessons.js، ولو سبنا الاسم الافتراضي كان الفحص بيدوّر
   على lessons.min.js (مش موجود) فيفشل على main النضيف، وlessons.v2.min.js
   يفضل من غير أي فحص. الأسماء المختلفة بتتكتب في OUTPUT_NAME. */
var OUTPUT_NAME = {
  lessons: 'lessons.v2.min.js'
};

var FILES = [
  'app',
  'i18n',
  'kutub',
  'lessons',
  'nav',
  'player-bar',
  'qibla',
  'quran',
  'reminders',
  'seerah',
  'seerah-geo',
  'seerah-he',
  'tilawa',
  'hadith-lib'
];

/* CSS: المصدر ← الناتج. تصغير فقط، بلا targets، فما فيش تحويل صيغ. */
var CSS_FILES = [
  { src: 'styles.css', out: 'styles.min.css' }
];

/* نفس خيارات سطر الأوامر: -c -m --comments false */
var OPTIONS = {
  compress: true,
  mangle: true,
  format: { comments: false }
};

var checkOnly = process.argv.indexOf('--check') !== -1;

/* نتائج المرحلتين: JS ثم CSS. */
var failed = [];
var built = [];

function sourcePath(name) { return path.join(ROOT, name + '.js'); }
function targetPath(name) { return path.join(ROOT, OUTPUT_NAME[name] || (name + '.min.js')); }

async function build(name) {
  var source = fs.readFileSync(sourcePath(name), 'utf8');
  var result = await terser.minify(source, OPTIONS);
  if (!result || typeof result.code !== 'string') {
    throw new Error(name + '.js: terser لم يُخرج كودًا');
  }
  return result.code;
}

function buildCss(entry) {
  var result = lightningcss.transform({
    filename: entry.src,
    code: fs.readFileSync(path.join(ROOT, entry.src)),
    minify: true
  });
  return result.code.toString('utf8');
}

/* CSS بعد JS، بنفس منطق البناء والفحص. */
function stepCss(entry) {
  return new Promise(function (resolve) {
    var target = path.join(ROOT, entry.out);
    var output;
    try {
      output = buildCss(entry);
    } catch (err) {
      failed.push(entry.src + ': ' + (err && err.message ? err.message : String(err)));
      return resolve();
    }
    if (checkOnly) {
      var current = null;
      try { current = fs.readFileSync(target, 'utf8'); } catch (e) { current = null; }
      if (current === null) {
        failed.push(entry.out + ': الملف غير موجود');
      } else if (current !== output) {
        failed.push(entry.out + ': لا يطابق ' + entry.src);
      } else {
        built.push(entry.out);
      }
    } else {
      fs.writeFileSync(target, output);
      built.push(entry.out);
    }
    resolve();
  });
}

function runCss() {
  return CSS_FILES.reduce(function (chain, entry) {
    return chain.then(function () { return stepCss(entry); });
  }, Promise.resolve());
}

function main() {
  var names = FILES.slice();
  var index = 0;

  function next() {
    if (index >= names.length) { return runCss().then(finish); }
    var name = names[index++];
    var target = targetPath(name);
    return build(name).then(function (code) {
      var output = code;
      if (checkOnly) {
        var current = null;
        try { current = fs.readFileSync(target, 'utf8'); } catch (e) { current = null; }
        if (current === null) {
          failed.push(name + '.min.js: الملف غير موجود');
        } else if (current !== output) {
          failed.push(name + '.min.js: لا يطابق ' + name + '.js');
        } else {
          built.push(name);
        }
      } else {
        fs.writeFileSync(target, output);
        built.push(name);
      }
      return next();
    }).catch(function (err) {
      failed.push(name + ': ' + (err && err.message ? err.message : String(err)));
      return next();
    });
  }

  function finish() {
    if (checkOnly) {
      if (failed.length) {
        console.error('فحص الملفات المصغّرة: ' + failed.length + ' مشكلة');
        failed.forEach(function (line) { console.error('  ✗ ' + line); });
        console.error('لم يُعدَّل شيء. أصلح المصدر أو شغّل node build.js لإعادة البناء.');
        process.exit(1);
      }
      console.log('فحص الملفات المصغّرة: ' + built.length + ' ملفًا كلها تطابق مصادرها.');
      return;
    }

    if (failed.length) {
      console.error('البناء فشل في ' + failed.length + ' ملفًا:');
      failed.forEach(function (line) { console.error('  ✗ ' + line); });
      process.exit(1);
    }
    console.log('تم بناء ' + built.length + ' ملفًا مصغّرًا.');
  }

  next();
}

/* لما بيتطلب من اختبار أو سكربت، ما بنشغّلش البناء: بنسلّم القوائم بس. */
if (require.main === module) {
  main();
} else {
  module.exports = { FILES: FILES, OUTPUT_NAME: OUTPUT_NAME, CSS_FILES: CSS_FILES };
}
