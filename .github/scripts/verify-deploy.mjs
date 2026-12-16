#!/usr/bin/env node
/*
  يتحقّق من نشر بنيان على Cloudflare Pages بعد النشر.

  يفشل بفشل واضح (exit 1) وقائمة بكل المشاكل لو:
    - رأس أمان ناقص أو CSP فقد أصلًا يحتاجه الموقع
    - ملف من ملفّات الموقع ضاع (نشر من مجلّد ناقص)
    - functions/ مش منشورة (مسارات /api ما بتردّش)
    - النشر الجديد مش هو اللي بيخدم على binyan.pages.dev

  ملاحظة عن مسارات /api: بتتفحص على binyan.pages.dev بس، لأن ده الطريق اللي
  المستخدم بيمشي فيه. رابط النشر نفسه (https://<hash>.binyan.pages.dev) مش
  بيسلّم Functions بشكل موثوق لنشر production: رجّع صفحة ٤٠٤ من Cloudflare على
  /api بينما نفس المسار على الدومين بيردّ صح. وجود functions/ في النشر بيتأكد
  من الـ API (uses_functions) ومن بوابة المرحلة قبل النشر، مش بتخمين HTTP.
  وكل طلب بيرجّع 404 أو 5xx بيتكرّر كام مرة قبل ما نعدّه فشل.
*/

import { createHash } from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const SITE = (process.env.SITE_URL || 'https://binyan.pages.dev').replace(/\/+$/, '');
const DEPLOY = (process.env.DEPLOYMENT_URL || '').replace(/\/+$/, '');
const ACCOUNT = process.env.CLOUDFLARE_ACCOUNT_ID || '';
const PROJECT = process.env.CF_PROJECT || 'binyan';
const TOKEN = process.env.CLOUDFLARE_API_TOKEN || '';
const DIST = process.env.DIST_DIR || 'dist';

const problems = [];
const ok = (m) => console.log('ok    ' + m);
const bad = (m) => { problems.push(m); console.log('FAIL  ' + m); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* الأصول اللي لازم تفضل في الـ CSP مهما اتغيّر _headers. */
const REQUIRED_CSP = [
  "default-src 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  'upgrade-insecure-requests',
  'https://static.cloudflareinsights.com',
  'https://azkar-lessons.engzeyadeldosouky-f17.workers.dev',
  'https://binyan-analytics.engzeyadeldosouky-f17.workers.dev',
  'https://dorar-hadith-proxy.engzeyadeldosouky-f17.workers.dev',
  'https://tarjama-llm.engzeyadeldosouky-f17.workers.dev',
  'https://cdn.mp3quran.net'
];

const REQUIRED_HEADERS = {
  'x-frame-options': 'DENY',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'strict-transport-security': 'max-age=31536000'
};

/* صفحات لازم تردّ 200 بمحتوى حقيقي. */
const PAGES = [
  '/', '/lessons', '/quran', '/salah', '/hadith', '/kutub', '/halia',
  '/seerah', '/fiqh-ibadat', '/tawasul', '/offline',
  /* صفحات موجودة على الإنتاج ومش في المستودع قبل النهاردة: لو النشر سابها
     برّه، الصفحة بترجع 404 والوظيفة تفشل. */
  '/admin', '/lingua', '/tarjama'
];

/* إفصاح العدّاد: لازم يبان مرة واحدة بالظبط في كل صفحة من دول. */
const COUNTER_NOTE = 'العدّاد يسجّل فتح الصفحات وتشغيل الدروس';
const NOTE_PAGES = [
  '/', '/fiqh-ibadat',
  '/hadith', '/halia', '/kutub', '/lessons', '/qibla', '/quran',
  '/salah', '/seerah', '/tawasul'
];

/* ملفّات ساكنة لازم تردّ 200. */
const ASSETS = [
  '/app.js', '/styles.css', '/data.js', '/sw.js', '/site.webmanifest',
  '/robots.txt', '/sitemap.xml', '/dorar-search.js', '/he/meta.js',
  '/vendor/gsap.min.js', '/fonts/amiri-arabic-400-normal.woff2',
  '/icon-192.png', '/lessons.js', '/quran-data.js',
  '/admin.js', '/lingua-app.js', '/lingua-theme.js', '/tarjama-app.js'
];

/* ملفّات نقارن بايتاتها ببايتات النسخة المنشورة نفسها. */
const BYTE_EXACT = [
  'app.js', 'styles.css', 'sw.js', 'sitemap.xml', 'robots.txt',
  'site.webmanifest', 'dorar-search.js', 'data.js'
];

const sha = (buf) => createHash('sha256').update(buf).digest('hex');
const bust = (u) => u + (u.includes('?') ? '&' : '?') + 'verify=' + Date.now();

/* طلب واحد، مع إعادة محاولة على 404 و5xx: نشر لسه بينتشر. */
async function get(url, init = {}) {
  let lastError = null;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const res = await fetch(url, {
        redirect: 'follow',
        signal: AbortSignal.timeout(30000),
        ...init,
        headers: {
          'cache-control': 'no-cache',
          'user-agent': 'binyan-deploy-verify',
          ...(init.headers || {})
        }
      });
      const body = await res.text().catch(() => '');
      if (res.status !== 404 && res.status < 500) return { res, body };
      lastError = null;
      if (attempt === 3) return { res, body };
    } catch (err) {
      lastError = err;
      if (attempt === 3) throw err;
    }
    await sleep(2500);
  }
  throw lastError || new Error('request failed');
}

/* ---------- 0. المدخلات ---------- */
if (!DEPLOY) {
  bad('DEPLOYMENT_URL is empty: the deploy step did not report a deployment URL');
}
if (!TOKEN || !ACCOUNT) {
  bad('CLOUDFLARE_API_TOKEN / CLOUDFLARE_ACCOUNT_ID are missing; cannot confirm the production deployment');
}

/* ---------- 1. استنى الإنتاج يبقى شغّال ---------- */
let root = null;
for (let i = 0; i < 20; i++) {
  try {
    root = await get(bust(SITE + '/'));
    if (root.res.status === 200 && root.body.length > 1000) break;
  } catch (err) {
    root = null;
  }
  await sleep(3000);
}
if (!root || root.res.status !== 200) {
  bad(`${SITE}/ did not return 200 (last status: ${root ? root.res.status : 'network error'})`);
}

/* ---------- 2. رؤوس الأمان على الموقع الحيّ ---------- */
if (root) {
  const h = root.res.headers;
  const csp = h.get('content-security-policy') || '';
  if (!csp) {
    bad('Content-Security-Policy is missing from the live response: _headers did not reach the deployment');
  } else {
    const missing = REQUIRED_CSP.filter((needle) => !csp.includes(needle));
    if (missing.length) bad('Content-Security-Policy lost required sources: ' + missing.join(', '));
    else ok('CSP present with every required origin (' + REQUIRED_CSP.length + ' checked)');
  }
  for (const [name, value] of Object.entries(REQUIRED_HEADERS)) {
    const got = h.get(name);
    if (!got) bad(`${name} header is missing from the live response`);
    else if (!got.toLowerCase().includes(value.toLowerCase())) bad(`${name} is "${got}", expected to contain "${value}"`);
    else ok(`${name}: ${got}`);
  }

  /* كل سطر في _headers (بلوك /*) لازم يبان على الموقع الحيّ. */
  const headersPath = join(DIST, '_headers');
  if (existsSync(headersPath)) {
    const lines = readFileSync(headersPath, 'utf8').split('\n');
    let inBlock = false;
    let checked = 0;
    for (const raw of lines) {
      const line = raw.trim();
      if (!line || line.startsWith('#')) continue;
      if (line === '/*') { inBlock = true; continue; }
      if (!raw.startsWith(' ') && !raw.startsWith('\t')) { inBlock = false; continue; }
      if (!inBlock) continue;
      const idx = line.indexOf(':');
      if (idx < 0) continue;
      const name = line.slice(0, idx).trim().toLowerCase();
      const value = line.slice(idx + 1).trim();
      checked++;
      const live = h.get(name);
      if (!live) { bad(`_headers declares ${name} but the live response does not send it`); continue; }
      if (name === 'content-security-policy') continue; /* اتفحص فوق */
      if (!live.toLowerCase().includes(value.toLowerCase().slice(0, 60))) {
        bad(`_headers declares ${name}: ${value.slice(0, 60)}... but the live value differs`);
      }
    }
    ok(`checked ${checked} header declarations from _headers against the live site`);
  } else {
    bad(`staged _headers not found at ${headersPath}; cannot cross-check the deployed headers`);
  }
}

/* ---------- 3. الصفحات والملفّات ---------- */
for (const path of PAGES) {
  try {
    const { res, body } = await get(bust(SITE + path));
    if (res.status !== 200) bad(`page ${path} returned ${res.status}`);
    else if (!/text\/html/.test(res.headers.get('content-type') || '')) bad(`page ${path} served ${res.headers.get('content-type')} instead of HTML`);
    else if (body.length < 500) bad(`page ${path} served only ${body.length} bytes`);
    else if (NOTE_PAGES.includes(path)) {
      const count = body.split(COUNTER_NOTE).length - 1;
      if (count !== 1) bad(`page ${path} carries the counter disclosure ${count} times, expected exactly 1`);
    }
  } catch (err) {
    bad(`page ${path} failed: ${err.message}`);
  }
}
if (!problems.some((p) => p.startsWith('page '))) ok(`${PAGES.length} pages served as HTML, counter disclosure exactly once on ${NOTE_PAGES.length} of them`);

for (const path of ASSETS) {
  try {
    const { res, body } = await get(bust(SITE + path));
    if (res.status !== 200) bad(`asset ${path} returned ${res.status}`);
    else if (!body.length) bad(`asset ${path} served an empty body`);
  } catch (err) {
    bad(`asset ${path} failed: ${err.message}`);
  }
}
if (!problems.some((p) => p.startsWith('asset '))) ok(`${ASSETS.length} assets served`);

/* ---------- 4. النشر الجديد بيحمل بايتات المستودع ---------- */
if (DEPLOY) {
  for (const name of BYTE_EXACT) {
    const local = join(DIST, name);
    if (!existsSync(local)) { bad(`staged file ${name} missing; cannot compare bytes`); continue; }
    try {
      const { res, body } = await get(bust(DEPLOY + '/' + name));
      if (res.status !== 200) { bad(`deployment ${name} returned ${res.status}`); continue; }
      const localHash = sha(readFileSync(local));
      const liveHash = sha(Buffer.from(body, 'utf8'));
      if (localHash !== liveHash) bad(`${name} on the deployment does not match the repo copy (repo ${localHash.slice(0, 12)}, live ${liveHash.slice(0, 12)})`);
    } catch (err) {
      bad(`deployment ${name} failed: ${err.message}`);
    }
  }
  if (!problems.some((p) => p.includes('does not match the repo copy'))) {
    ok(`${BYTE_EXACT.length} files on the deployment match the repo byte for byte`);
  }

  /* بصمة صفحة واحدة: الصفحة الرئيسية لازم تبقى فيها عناصر الأذكار. */
  try {
    const { res, body } = await get(bust(DEPLOY + '/'));
    if (res.status !== 200) bad(`deployment / returned ${res.status}`);
    /* الصفحة الرئيسية بقى فيها زرّ القائمة والدرج بدل صفّ التبويبات، فالبصمة
       بقت الزرّ + حاوية الأذكار بدل data-view="morning". */
    else if (!body.includes('id="menu-btn"') || !body.includes('id="adhkar-view"')) bad('deployment / does not carry the current index.html (menu button + adhkar view)');
    else ok('deployment / carries the current index.html');
  } catch (err) {
    bad('deployment / failed: ' + err.message);
  }
}

/* ---------- 5. functions/ منشورة ومسارات /api بتشتغل ---------- */
async function apiCheck(base, path, expect, init = {}) {
  try {
    const { res, body } = await get(bust(base + path), init);
    const type = res.headers.get('content-type') || '';
    if (res.status === 404) {
      bad(`${path} on ${base} returned 404: functions/ is not part of this deployment`);
      return;
    }
    if (!/application\/json/.test(type)) {
      bad(`${path} on ${base} returned ${res.status} with content-type ${type || '(none)'} instead of JSON`);
      return;
    }
    if (res.status !== expect) {
      bad(`${path} on ${base} returned ${res.status}, expected ${expect} (body: ${body.slice(0, 120)})`);
      return;
    }
    try { JSON.parse(body); } catch { bad(`${path} on ${base} did not return parseable JSON`); return; }
    ok(`${path} on ${base} -> ${res.status} JSON`);
  } catch (err) {
    bad(`${path} on ${base} failed: ${err.message}`);
  }
}

for (const base of [SITE]) {
  await apiCheck(base, '/api/admin/lessons', 401);
  await apiCheck(base, '/api/admin/session', 401);
  await apiCheck(base, '/api/admin/stats', 401);

  /* مسار الدروس: 200 لو الوضع العام مفتوح، 401 لو محتاج جلسة. أي حاجة تانية فشل. */
  try {
    const { res, body } = await get(bust(base + '/api/lessons'));
    if (res.status === 404) bad(`/api/lessons on ${base} returned 404: functions/ is not part of this deployment`);
    else if (![200, 401].includes(res.status)) bad(`/api/lessons on ${base} returned ${res.status} (body: ${body.slice(0, 120)})`);
    else {
      const data = JSON.parse(body);
      if (typeof data.ok !== 'boolean') bad(`/api/lessons on ${base} returned JSON without an "ok" field`);
      else if (res.status === 200 && !Array.isArray(data.lessons)) bad(`/api/lessons on ${base} returned 200 without a lessons array`);
      else ok(`/api/lessons on ${base} -> ${res.status} JSON`);
    }
  } catch (err) {
    bad(`/api/lessons on ${base} failed: ${err.message}`);
  }

  /* كود إداري غلط لازم يترفض، مش يعدّي. */
  try {
    const { res } = await get(bust(base + '/api/admin/session'), {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: base },
      body: JSON.stringify({ code: 'deploy-verify-wrong-code' })
    });
    if (res.status !== 401) bad(`POST /api/admin/session on ${base} with a wrong code returned ${res.status}, expected 401`);
    else ok(`POST /api/admin/session on ${base} with a wrong code -> 401`);
  } catch (err) {
    bad(`POST /api/admin/session on ${base} failed: ${err.message}`);
  }
}

/* ---------- 6. الإنتاج بيخدم النشر الجديد ---------- */
if (DEPLOY && TOKEN && ACCOUNT) {
  try {
    let data = null;
    let lastError = '';
    let confirmedId = null;
    for (let attempt = 0; attempt < 4; attempt++) {
      const res = await fetch(
        `https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/pages/projects/${PROJECT}/deployments?env=production&per_page=1`,
        { headers: { authorization: 'Bearer ' + TOKEN }, signal: AbortSignal.timeout(30000) }
      );
      data = await res.json();
      if (!res.ok || !data.success) { lastError = JSON.stringify(data.errors || data).slice(0, 200); data = null; await sleep(3000); continue; }
      const latest = (data.result || [])[0];
      const host = (latest && latest.url) || '';
      const want = DEPLOY.replace(/^https?:\/\//, '');
      if (latest && host.includes(want.split('.')[0])) { ok(`production binyan.pages.dev is served by ${host}`); confirmedId = latest.id; data = 'done'; break; }
      lastError = latest ? `production latest deployment is ${host}, not ${DEPLOY}` : 'Cloudflare reports no production deployment';
      await sleep(5000);
    }
    if (data !== 'done') bad(lastError || 'could not confirm the production deployment');

    /* functions/ لازم تكون جزء من النشر: من الـ API، مش من تخمين على رابط النشر. */
    if (confirmedId) {
      const dres = await fetch(
        `https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/pages/projects/${PROJECT}/deployments/${confirmedId}`,
        { headers: { authorization: 'Bearer ' + TOKEN }, signal: AbortSignal.timeout(30000) }
      );
      const ddata = await dres.json().catch(() => ({}));
      const dep = ddata && ddata.result;
      if (!dres.ok || !dep) bad('could not read the production deployment details from the Cloudflare API');
      else if (dep.uses_functions !== true) bad(`the production deployment reports uses_functions=${dep.uses_functions}: functions/ did not reach it`);
      else ok('the production deployment reports uses_functions: true');
    }
  } catch (err) {
    bad('Cloudflare API check failed: ' + err.message);
  }
}

/* ---------- الخلاصة ---------- */
console.log('');
if (problems.length) {
  console.error('::error::' + problems.length + ' deployment check(s) failed');
  for (const p of problems) console.error(' - ' + p);
  process.exit(1);
}
console.log('All deployment checks passed.');
