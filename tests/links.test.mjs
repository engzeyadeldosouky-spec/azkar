/* فحص الروابط الداخلية: كل href/src في أي صفحة لازم يشاور على ملف موجود،
   وما يكونش None أو undefined أو فاضي. الروابط الخارجية بتتساب زي ما هي. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const BAD = new Set(['none', 'undefined', 'null', 'nan', 'false', 'true']);

function pages() {
  return fs.readdirSync(ROOT).filter((f) => f.endsWith('.html'));
}

function attrs(html, name) {
  const out = [];
  const re = new RegExp('(?<![\\w-])' + name + '\\s*=\\s*"([^"]*)"', 'gi');
  let m;
  while ((m = re.exec(html))) { out.push(m[1]); }
  return out;
}

function isExternal(u) {
  return /^(https?:)?\/\//i.test(u) || /^(mailto|tel|data|javascript|blob):/i.test(u);
}

/* بيرجّع true لو الهدف موجود على القرص، وبيقبل الامتدادات اللي Cloudflare
   Pages بيخدمها (foo → foo.html، مجلد → مجلد/index.html). */
function resolves(target) {
  const candidates = [target];
  if (target.endsWith('/')) { candidates.push(target + 'index.html'); }
  else {
    candidates.push(target + '.html');
    candidates.push(target + '/index.html');
  }
  return candidates.some((c) => fs.existsSync(path.join(ROOT, c)));
}

test('مفيش روابط داخلية مكسورة في أي صفحة', () => {
  const broken = [];
  for (const page of pages()) {
    const html = fs.readFileSync(path.join(ROOT, page), 'utf8');
    for (const attr of ['href', 'src']) {
      for (const raw of attrs(html, attr)) {
        const value = raw.trim();
        if (!value) { broken.push(page + ' → [' + attr + ' فاضي]'); continue; }
        if (value.startsWith('#')) { continue; }
        if (isExternal(value)) { continue; }
        const clean = value.split('#')[0].split('?')[0];
        if (!clean) { continue; }
        if (BAD.has(clean.toLowerCase())) { broken.push(page + ' → ' + value); continue; }
        if (clean.startsWith('/')) { broken.push(page + ' → ' + value + ' (مسار مطلق، بيكسر نسخة /azkar/)'); continue; }
        if (!resolves(clean)) { broken.push(page + ' → ' + value); }
      }
    }
  }
  assert.deepEqual(broken, [], 'روابط مكسورة');
});

test('مفيش تحويلات JS لمسارات داخلية مكسورة', () => {
  const broken = [];
  const files = fs.readdirSync(ROOT).filter((f) => f.endsWith('.js') && !f.endsWith('.min.js'));
  const re = /(?:location\.assign\(|location\.href\s*=\s*)['"]([^'"]+)['"]/g;
  for (const f of files) {
    const src = fs.readFileSync(path.join(ROOT, f), 'utf8');
    let m;
    while ((m = re.exec(src))) {
      const value = m[1];
      if (!value || value.startsWith('#') || isExternal(value) || value.startsWith('/') || value.startsWith('?')) { continue; }
      const clean = value.split('#')[0].split('?')[0];
      if (!clean) { continue; }
      if (BAD.has(clean.toLowerCase())) { broken.push(f + ' → ' + value); continue; }
      if (!resolves(clean)) { broken.push(f + ' → ' + value); }
    }
  }
  assert.deepEqual(broken, [], 'تحويلات مكسورة');
});

test('كل صفحة HTML مربوطة من شريط التنقل موجودة', () => {
  const nav = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const targets = attrs(nav, 'href').filter((u) => u.endsWith('.html'));
  assert.ok(targets.length > 5, 'شريط التنقل فيه روابط قليلة');
  for (const t of targets) {
    assert.ok(fs.existsSync(path.join(ROOT, t)), 'الصفحة ' + t + ' مش موجودة');
  }
});
