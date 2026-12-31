/* اختبارات عامل الخدمة: أول زيارة، فتح صفحة محفوظة، إعادة تحميل بلا نت،
   صفحة لم تُفتح، ترقية العامل، API بلا نت، وامتلاء الكاش. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeSw, ORIGIN, SCOPE } from './sw-harness.mjs';

async function boot(sw) {
  const i = sw.install();
  await i.done();
  const a = sw.activate();
  await a.done();
  return sw;
}

test('التثبيت بيحفظ النواة في كاش النسخة', async () => {
  const sw = makeSw();
  await boot(sw);
  const core = sw.cacheContent('binyan-core-v72');
  assert.ok(core.has(SCOPE), 'الصفحة الرئيسية لازم تكون في النواة');
  assert.ok(core.has(SCOPE + 'offline.html'));
  assert.ok(core.has(SCOPE + 'quran.html'));
});

test('أول زيارة لصفحة: بتتحفظ بعد ما تفتح', async () => {
  const sw = makeSw();
  await boot(sw);
  const ev = sw.navigate('ward.html');
  const res = await ev.response();
  await ev.done();
  assert.equal(res.status, 200);
  assert.ok(sw.cacheContent('binyan-seen-v1').has(SCOPE + 'ward.html'),
    'صفحة فتحها الزائر لازم تتخزّن (كانت مش بتتخزّن قبل الإصلاح)');
});

test('إعادة تحميل صفحة محفوظة بلا نت بتشتغل', async () => {
  const sw = makeSw();
  await boot(sw);
  sw.net.files.set(SCOPE + 'hadith.html', '<html>hadith v1</html>');
  const first = sw.navigate('hadith.html');
  await (await first.response()).text();
  await first.done();

  sw.net.online = false;
  const again = sw.navigate('hadith.html');
  const res = await again.response();
  const body = await res.text();
  assert.equal(res.status, 200);
  assert.match(body, /hadith v1/);
});

test('صفحة لم يفتحها الزائر بلا نت → صفحة offline', async () => {
  const sw = makeSw();
  sw.net.files.set(SCOPE + 'offline.html', '<html>صفحة الأوفلاين</html>');
  await boot(sw);
  sw.net.online = false;
  const ev = sw.navigate('seerah.html');
  const res = await ev.response();
  assert.match(await res.text(), /صفحة الأوفلاين/);
});

test('طلبات API ما بتعديش على الكاش خالص', async () => {
  const sw = makeSw();
  await boot(sw);
  sw.net.online = false;
  const ev = sw.get('api/lessons');
  const res = await ev.response();
  assert.equal(res, null, 'ما فيش respondWith لطلبات API');
});

test('صفحات الإدارة ما بتتحفظش (admin.html وadmin-geo.html)', async () => {
  const sw = makeSw();
  await boot(sw);
  for (const p of ['admin.html', 'admin-geo.html']) {
    const ev = sw.navigate(p);
    await (await ev.response()).text();
    await ev.done();
  }
  const seen = sw.cacheContent('binyan-seen-v1');
  assert.equal(seen.has(SCOPE + 'admin.html'), false, 'admin.html اتخزنت');
  assert.equal(seen.has(SCOPE + 'admin-geo.html'), false, 'admin-geo.html اتخزنت');
});

test('ملف ثابت بيتحفظ ويتخدم بلا نت', async () => {
  const sw = makeSw();
  await boot(sw);
  sw.net.files.set(SCOPE + 'extra.js', 'console.log(1)');
  const ev = sw.get('extra.js');
  await (await ev.response()).text();
  await ev.done();
  assert.ok(sw.cacheContent('binyan-seen-v1').has(SCOPE + 'extra.js'));

  sw.net.online = false;
  const again = sw.get('extra.js');
  const res = await again.response();
  assert.match(await res.text(), /console\.log/);
});

test('ترقية العامل بتمسح النسخة القديمة وبتحافظ على المحفوظ بالاستخدام', async () => {
  const v72 = makeSw();
  await boot(v72);
  const ev = v72.navigate('ward.html');
  await (await ev.response()).text();
  await ev.done();
  assert.ok(v72.cacheContent('binyan-seen-v1').has(SCOPE + 'ward.html'));

  /* نسخة جديدة من نفس الملف: بنغيّر رقم النسخة زي ما بيحصل في نشر جديد */
  const fs = await import('node:fs');
  const path = await import('node:path');
  const src = fs.readFileSync(path.resolve(import.meta.dirname, '..', 'sw.js'), 'utf8')
    .replace("var VERSION = '72';", "var VERSION = '73';");
  assert.ok(src.includes("'73'"), 'النسخة اتغيّرت في مصدر الاختبار');

  const v73 = makeSw(src);
  /* بننقل نفس الـcache storage للنسخة الجديدة، وبنشغّل install + activate */
  v73.stores.set('binyan-core-v72', v72.stores.get('binyan-core-v72'));
  v73.stores.set('binyan-seen-v1', v72.stores.get('binyan-seen-v1'));
  await boot(v73);

  const names = [...v73.stores.keys()];
  assert.ok(names.includes('binyan-core-v73'), 'لازم كاش نواة جديد');
  assert.equal(names.includes('binyan-core-v72'), false, 'النواة القديمة لازم تتمسح');
  assert.ok(v73.cacheContent('binyan-seen-v1').has(SCOPE + 'ward.html'),
    'الصفحات اللي حفظها الزائر لازم تفضل بعد الترقية');
});

test('الكاش المحفوظ بيتقصّر عند الحد', async () => {
  const sw = makeSw();
  await boot(sw);
  sw.net.files.set(SCOPE + 'quran-data.js', 'x'.repeat(10));
  for (let i = 0; i < 130; i++) {
    const ev = sw.get('f' + i + '.js');
    await (await ev.response()).text();
    await ev.done();
  }
  const seen = sw.cacheContent('binyan-seen-v1');
  assert.ok(seen.size <= 120, 'عدد الملفات المحفوظة ' + seen.size + ' أكبر من الحد');
});

test('فشل تحميل ملف في التثبيت بيتجرّب تاني', async () => {
  const sw = makeSw();
  const target = SCOPE + 'app.min.js';
  sw.net.failOnce.add(target);
  await boot(sw);
  assert.ok(sw.cacheContent('binyan-core-v72').has(target), 'المحاولة التانية لازم تنجح');
});

test('ملف ناقص من النواة بيفشل التثبيت برسالة تسمّيه', async () => {
  const sw = makeSw();
  sw.net.missing.add(SCOPE + 'app.min.js');
  const i = sw.install();
  await assert.rejects(i.done(), /app\.min\.js/);
});
