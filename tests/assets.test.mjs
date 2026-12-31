/* فحص الأصول: كل ملف بيحمّله أي HTML لازم يكون موجود فعلًا، وكل .min.js
   محمّل لازم يكون من نواتج build.js. الغرض منع تكرار حالة lessons.min.js. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const ROOT = path.resolve(import.meta.dirname, '..');
const require = createRequire(import.meta.url);
const build = require('../build.js');

function htmlFiles() {
  return fs.readdirSync(ROOT).filter((f) => f.endsWith('.html'));
}

function attrs(html, name) {
  const out = [];
  const re = new RegExp(name + '\\s*=\\s*"([^"]*)"', 'gi');
  let m;
  while ((m = re.exec(html))) { out.push(m[1]); }
  return out;
}

test('كل ملف .min.js بيحمّله الموقع موجود ومولّد من build.js', () => {
  const outputs = new Set();
  for (const name of build.FILES) {
    outputs.add(build.OUTPUT_NAME[name] || name + '.min.js');
  }
  for (const f of build.CSS_FILES) { outputs.add(f.out); }

  const missing = [];
  const unmapped = [];
  for (const page of htmlFiles()) {
    const html = fs.readFileSync(path.join(ROOT, page), 'utf8');
    for (const src of attrs(html, 'src').concat(attrs(html, 'href'))) {
      const clean = src.split('?')[0].split('#')[0];
      if (!/\.min\.(js|css)$/.test(clean)) { continue; }
      if (!fs.existsSync(path.join(ROOT, clean))) { missing.push(page + ' → ' + clean); continue; }
      if (!outputs.has(clean)) { unmapped.push(page + ' → ' + clean); }
    }
  }
  assert.deepEqual(missing, [], 'ملفات مصغّرة محمّلة وغير موجودة');
  assert.deepEqual(unmapped, [], 'ملفات مصغّرة محمّلة وليست من نواتج build.js');
});

test('كل مصدر في build.js ليه ناتج موجود', () => {
  const missing = [];
  for (const name of build.FILES) {
    const out = build.OUTPUT_NAME[name] || name + '.min.js';
    if (!fs.existsSync(path.join(ROOT, out))) { missing.push(out); }
    if (!fs.existsSync(path.join(ROOT, name + '.js'))) { missing.push(name + '.js'); }
  }
  for (const f of build.CSS_FILES) {
    if (!fs.existsSync(path.join(ROOT, f.src))) { missing.push(f.src); }
    if (!fs.existsSync(path.join(ROOT, f.out))) { missing.push(f.out); }
  }
  assert.deepEqual(missing, []);
});
