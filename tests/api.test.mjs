/* اختبارات واجهة /api — تشغيل: node --test tests/
   كل اختبار بيحاكي العوامل الخارجية بـfetch بديل، فما فيش أي طلب حقيقي
   لأي خدمة إنتاجية. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  loadApi, makeKV, makeCtx, installFetch, jsonRes, sha256hex, cookieOf,
  LESSONS_WORKER, ANALYTICS_WORKER
} from './helpers.mjs';

const SITE = 'https://binyan.pages.dev';
const ADMIN_CODE = 'test-admin-code-1';
const GEO_PASS = 'geo-pass-123';

/* عامل الدروس: /admin/ping بيقبل الكود الصح، /list بيتعامل حسب الهيدر. */
function lessonsRoutes(state) {
  return [
    {
      match: (u) => u.startsWith(LESSONS_WORKER + '/admin/ping'),
      reply: (u, init) => {
        const code = (init.headers || {})['X-Admin-Code'];
        return code === ADMIN_CODE ? jsonRes({ ok: true }) : jsonRes({ ok: false }, 401);
      }
    },
    {
      match: (u) => u.startsWith(LESSONS_WORKER + '/list'),
      reply: (u, init) => {
        const h = init.headers || {};
        if (h['X-Lesson-Session'] === 'good-session') {
          return jsonRes({ ok: true, lessons: [{ id: 'fiqh-01', title: 'x' }] });
        }
        if (h['X-Lesson-Code'] === 'good-code') {
          return jsonRes({ ok: true, session: 'good-session', lessons: [{ id: 'fiqh-01' }] });
        }
        if (state.listStatus) { return jsonRes({ ok: false }, state.listStatus); }
        return jsonRes({ ok: false, error: 'invalid_session' }, 401);
      }
    }
  ];
}

function analyticsRoutes() {
  return [
    {
      match: (u) => u.startsWith(ANALYTICS_WORKER + '/api/geo/pass'),
      reply: (u) => {
        const next = new URL(u).searchParams.get('next') || '';
        return jsonRes({ ok: true, t: 'a'.repeat(64), _echo: next });
      }
    },
    {
      match: (u) => u.startsWith(ANALYTICS_WORKER + '/api/geo'),
      reply: async (u) => {
        const t = new URL(u).searchParams.get('t');
        const want = await sha256hex(GEO_PASS);
        return t === want ? jsonRes({ ok: true, visits: 5, now: 1, cities: [], devices: [] })
                          : jsonRes({ ok: false }, 403);
      }
    },
    { match: (u) => u.startsWith(ANALYTICS_WORKER), reply: () => jsonRes({ ok: true }) }
  ];
}

async function setup(state = {}, kvOpts = {}) {
  const api = await loadApi();
  const kv = makeKV(kvOpts);
  const f = installFetch([...lessonsRoutes(state), ...analyticsRoutes()]);
  return { api, kv, f, state };
}

function post(path, body, headers = {}) {
  return {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: SITE, 'CF-Connecting-IP': '1.2.3.4', ...headers },
    body: JSON.stringify(body)
  };
}

/* ---------------- الإدارة ---------------- */

test('الإدارة: كود صح يفتح جلسة وكوكي التوكن مش الكود', async () => {
  const { api, kv, f } = await setup();
  try {
    const ctx = makeCtx(SITE + '/api/admin/session', post('/x', { code: ADMIN_CODE }), kv);
    const res = await api.onRequest(ctx);
    assert.equal(res.status, 200);
    const token = cookieOf(res, 'bn_admin');
    assert.match(token, /^[a-f0-9]{64}$/, 'التوكن لازم ٦٤ حرف هيكس');
    assert.notEqual(token, ADMIN_CODE);
    assert.ok(kv._m.has('sess:' + token), 'الجلسة لازم تتحفظ في KV');
    const rec = JSON.parse(kv._m.get('sess:' + token));
    assert.equal(rec.code, ADMIN_CODE);
    assert.ok(rec.exp > Date.now());
  } finally { f.restore(); }
});

test('الإدارة: كود غلط 401 بدون كوكي', async () => {
  const { api, kv, f } = await setup();
  try {
    const ctx = makeCtx(SITE + '/api/admin/session', post('/x', { code: 'wrong-code' }), kv);
    const res = await api.onRequest(ctx);
    assert.equal(res.status, 401);
    assert.equal(cookieOf(res, 'bn_admin'), '');
  } finally { f.restore(); }
});

test('الإدارة: محاولات متكررة بتتحول 429', async () => {
  const { api, kv, f } = await setup();
  try {
    let last = 0;
    for (let i = 0; i < 10; i++) {
      const ctx = makeCtx(SITE + '/api/admin/session', post('/x', { code: 'wrong-code' }), kv);
      last = (await api.onRequest(ctx)).status;
      if (last === 429) { break; }
    }
    assert.equal(last, 429, 'لازم يتقفل بعد الحد');
  } finally { f.restore(); }
});

test('الإدارة: مفيش KV → 503 (ما بيفتحش من غير حماية)', async () => {
  const { api, f } = await setup();
  try {
    const ctx = makeCtx(SITE + '/api/admin/session', post('/x', { code: ADMIN_CODE }), null);
    const res = await api.onRequest(ctx);
    assert.equal(res.status, 503);
    assert.equal((await res.json()).error, 'rate_limit_unavailable');
  } finally { f.restore(); }
});

test('الإدارة: KV بيفشل في القراءة → 503', async () => {
  const { api, kv, f } = await setup({}, { getThrows: true });
  try {
    const ctx = makeCtx(SITE + '/api/admin/session', post('/x', { code: ADMIN_CODE }), kv);
    const res = await api.onRequest(ctx);
    assert.equal(res.status, 503);
  } finally { f.restore(); }
});

test('الإدارة: KV بيفشل في الكتابة → 503', async () => {
  const { api, kv, f } = await setup({}, { putThrows: true });
  try {
    const ctx = makeCtx(SITE + '/api/admin/session', post('/x', { code: ADMIN_CODE }), kv);
    const res = await api.onRequest(ctx);
    assert.equal(res.status, 503);
  } finally { f.restore(); }
});

test('الإدارة: طلب من أصل تاني 403', async () => {
  const { api, kv, f } = await setup();
  try {
    const init = post('/x', { code: ADMIN_CODE }, { Origin: 'https://evil.example' });
    const ctx = makeCtx(SITE + '/api/admin/session', init, kv);
    const res = await api.onRequest(ctx);
    assert.equal(res.status, 403);
    assert.equal((await res.json()).error, 'bad_origin');
  } finally { f.restore(); }
});

test('الإدارة: API إداري بلا جلسة 401', async () => {
  const { api, kv, f } = await setup();
  try {
    const ctx = makeCtx(SITE + '/api/admin/lessons', { headers: { 'CF-Connecting-IP': '1.2.3.4' } }, kv);
    const res = await api.onRequest(ctx);
    assert.equal(res.status, 401);
  } finally { f.restore(); }
});

test('الإدارة: توكن ملفّق 401', async () => {
  const { api, kv, f } = await setup();
  try {
    const ctx = makeCtx(SITE + '/api/admin/lessons', {
      headers: { Cookie: 'bn_admin=' + 'b'.repeat(64), 'CF-Connecting-IP': '1.2.3.4' }
    }, kv);
    const res = await api.onRequest(ctx);
    assert.equal(res.status, 401);
  } finally { f.restore(); }
});

test('الإدارة: جلسة منتهية بترجّع 401 وبتمسح السجل', async () => {
  const { api, kv, f } = await setup();
  try {
    const token = 'c'.repeat(64);
    kv._m.set('sess:' + token, JSON.stringify({ code: ADMIN_CODE, exp: Date.now() - 1000 }));
    const ctx = makeCtx(SITE + '/api/admin/lessons', {
      headers: { Cookie: 'bn_admin=' + token, 'CF-Connecting-IP': '1.2.3.4' }
    }, kv);
    const res = await api.onRequest(ctx);
    assert.equal(res.status, 401);
    assert.equal(kv._m.has('sess:' + token), false, 'السجل المنتهي لازم يتشال');
  } finally { f.restore(); }
});

test('الإدارة: الخروج بيمسح الجلسة من KV', async () => {
  const { api, kv, f } = await setup();
  try {
    const token = 'd'.repeat(64);
    kv._m.set('sess:' + token, JSON.stringify({ code: ADMIN_CODE, exp: Date.now() + 1e6 }));
    const ctx = makeCtx(SITE + '/api/admin/session', {
      method: 'DELETE',
      headers: { Cookie: 'bn_admin=' + token, Origin: SITE, 'CF-Connecting-IP': '1.2.3.4' }
    }, kv);
    const res = await api.onRequest(ctx);
    assert.equal(res.status, 200);
    assert.equal(kv._m.has('sess:' + token), false);
  } finally { f.restore(); }
});

/* ---------------- الدروس ---------------- */

test('الدروس: GET session بلا كوكي ok=false', async () => {
  const { api, kv, f } = await setup();
  try {
    const ctx = makeCtx(SITE + '/api/lessons/session', { headers: { 'CF-Connecting-IP': '1.2.3.4' } }, kv);
    const res = await api.onRequest(ctx);
    assert.equal((await res.json()).ok, false);
  } finally { f.restore(); }
});

test('الدروس: GET session بكوكي غير صالح ok=false وبيتمسح', async () => {
  const { api, kv, f } = await setup();
  try {
    const ctx = makeCtx(SITE + '/api/lessons/session', {
      headers: { Cookie: 'bn_lessons=bogus', 'CF-Connecting-IP': '1.2.3.4' }
    }, kv);
    const res = await api.onRequest(ctx);
    const body = await res.json();
    assert.equal(body.ok, false);
    assert.match(res.headers.get('Set-Cookie') || '', /Max-Age=0/);
  } finally { f.restore(); }
});

test('الدروس: GET session بكوكي سليم ok=true', async () => {
  const { api, kv, f } = await setup();
  try {
    const ctx = makeCtx(SITE + '/api/lessons/session', {
      headers: { Cookie: 'bn_lessons=good-session', 'CF-Connecting-IP': '1.2.3.4' }
    }, kv);
    const res = await api.onRequest(ctx);
    assert.equal((await res.json()).ok, true);
  } finally { f.restore(); }
});

test('الدروس: العامل واقع → ما بنطردش المستخدم (unknown)', async () => {
  const { api, kv, f } = await setup({ listStatus: 500 });
  try {
    const ctx = makeCtx(SITE + '/api/lessons/session', {
      headers: { Cookie: 'bn_lessons=whatever', 'CF-Connecting-IP': '1.2.3.4' }
    }, kv);
    const res = await api.onRequest(ctx);
    const body = await res.json();
    assert.equal(body.ok, false);
    assert.equal(body.unknown, true);
    assert.equal(res.headers.get('Set-Cookie'), null, 'ما نمسحش الكوكي لو العامل واقع');
  } finally { f.restore(); }
});

test('الدروس: تسجيل الدخول بكود صح بيحط كوكي', async () => {
  const { api, kv, f } = await setup();
  try {
    const ctx = makeCtx(SITE + '/api/lessons/session', post('/x', { code: 'good-code', device: 'dev' }), kv);
    const res = await api.onRequest(ctx);
    assert.equal(res.status, 200);
    assert.equal(cookieOf(res, 'bn_lessons'), 'good-session');
  } finally { f.restore(); }
});

/* ---------------- geo ---------------- */

test('geo: تسجيل الدخول بكلمة صح، والكوكي توكن عشوائي مش الهاش', async () => {
  const { api, kv, f } = await setup();
  try {
    const ctx = makeCtx(SITE + '/api/admin/geo/session', post('/x', { code: GEO_PASS }), kv);
    const res = await api.onRequest(ctx);
    assert.equal(res.status, 200);
    const token = cookieOf(res, 'bn_geo');
    assert.match(token, /^[a-f0-9]{64}$/);
    const hash = await sha256hex(GEO_PASS);
    assert.notEqual(token, hash, 'الكوكي ما تكونش الهاش نفسه');
    assert.ok(kv._m.has('geo:' + token), 'الجلسة لازم تكون في KV');
    assert.equal(JSON.parse(kv._m.get('geo:' + token)).h, hash);
    /* الهاش ما بيظهرش في أي رد للعميل */
    assert.equal(JSON.stringify(await res.clone().text()).includes(hash), false);
  } finally { f.restore(); }
});

test('geo: كلمة سر غلط 403', async () => {
  const { api, kv, f } = await setup();
  try {
    const ctx = makeCtx(SITE + '/api/admin/geo/session', post('/x', { code: 'wrong-pass' }), kv);
    const res = await api.onRequest(ctx);
    assert.equal(res.status, 403);
    assert.equal(cookieOf(res, 'bn_geo'), '');
  } finally { f.restore(); }
});

test('geo: قراءة البيانات بجلسة صالحة', async () => {
  const { api, kv, f } = await setup();
  try {
    const token = 'e'.repeat(64);
    kv._m.set('geo:' + token, JSON.stringify({ h: await sha256hex(GEO_PASS), exp: Date.now() + 1e6 }));
    const ctx = makeCtx(SITE + '/api/admin/geo', {
      headers: { Cookie: 'bn_geo=' + token, 'CF-Connecting-IP': '1.2.3.4' }
    }, kv);
    const res = await api.onRequest(ctx);
    assert.equal(res.status, 200);
    assert.equal((await res.json()).ok, true);
  } finally { f.restore(); }
});

test('geo: جلسة منتهية 401', async () => {
  const { api, kv, f } = await setup();
  try {
    const token = 'f'.repeat(64);
    kv._m.set('geo:' + token, JSON.stringify({ h: 'a'.repeat(64), exp: Date.now() - 1 }));
    const ctx = makeCtx(SITE + '/api/admin/geo', {
      headers: { Cookie: 'bn_geo=' + token, 'CF-Connecting-IP': '1.2.3.4' }
    }, kv);
    const res = await api.onRequest(ctx);
    assert.equal(res.status, 401);
  } finally { f.restore(); }
});

test('geo: تغيير كلمة السر بلا جلسة 401', async () => {
  const { api, kv, f } = await setup();
  try {
    const ctx = makeCtx(SITE + '/api/admin/geo/pass', post('/x', { next: 'newpass123' }), kv);
    const res = await api.onRequest(ctx);
    assert.equal(res.status, 401);
  } finally { f.restore(); }
});

test('geo: تغيير كلمة السر بيلغي الجلسات القديمة', async () => {
  const { api, kv, f } = await setup();
  try {
    const oldToken = '1'.repeat(64);
    kv._m.set('geo:' + oldToken, JSON.stringify({ h: await sha256hex(GEO_PASS), exp: Date.now() + 1e6 }));
    const ctx = makeCtx(SITE + '/api/admin/geo/pass', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: 'bn_geo=' + oldToken, Origin: SITE, 'CF-Connecting-IP': '1.2.3.4' },
      body: JSON.stringify({ next: 'newpass123' })
    }, kv);
    const res = await api.onRequest(ctx);
    assert.equal(res.status, 200);
    assert.equal(kv._m.has('geo:' + oldToken), false, 'الجلسة القديمة لازم تتلغي');
    const fresh = cookieOf(res, 'bn_geo');
    assert.match(fresh, /^[a-f0-9]{64}$/);
    assert.ok(kv._m.has('geo:' + fresh));
  } finally { f.restore(); }
});

test('geo: الخروج بيمسح السجل من KV', async () => {
  const { api, kv, f } = await setup();
  try {
    const token = '2'.repeat(64);
    kv._m.set('geo:' + token, JSON.stringify({ h: 'a'.repeat(64), exp: Date.now() + 1e6 }));
    const ctx = makeCtx(SITE + '/api/admin/geo/session', {
      method: 'DELETE',
      headers: { Cookie: 'bn_geo=' + token, Origin: SITE, 'CF-Connecting-IP': '1.2.3.4' }
    }, kv);
    const res = await api.onRequest(ctx);
    assert.equal(res.status, 200);
    assert.equal(kv._m.has('geo:' + token), false);
  } finally { f.restore(); }
});

test('geo: محاولات دخول متكررة بتتقفل', async () => {
  const { api, kv, f } = await setup();
  try {
    let status = 0;
    for (let i = 0; i < 20; i++) {
      const ctx = makeCtx(SITE + '/api/admin/geo/session', post('/x', { code: 'wrong-pass' }), kv);
      status = (await api.onRequest(ctx)).status;
      if (status === 429) { break; }
    }
    assert.equal(status, 429);
  } finally { f.restore(); }
});

test('geo: مفيش KV → 503 مش دخول', async () => {
  const { api, f } = await setup();
  try {
    const ctx = makeCtx(SITE + '/api/admin/geo/session', post('/x', { code: GEO_PASS }), null);
    const res = await api.onRequest(ctx);
    assert.equal(res.status, 503);
  } finally { f.restore(); }
});

/* ---------------- تسريب الأخطاء ---------------- */

test('الأخطاء الداخلية ما بتتسرّبش للعميل', async () => {
  const { api, kv, f } = await setup();
  try {
    f.restore();
    const bad = installFetch([{ match: () => true, reply: () => { throw new Error('secret-internal-detail'); } }]);
    try {
      const ctx = makeCtx(SITE + '/api/lessons', {
        headers: { Cookie: 'bn_lessons=x', 'CF-Connecting-IP': '1.2.3.4' }
      }, kv);
      const res = await api.onRequest(ctx);
      const text = await res.text();
      assert.equal(text.includes('secret-internal-detail'), false);
    } finally { bad.restore(); }
  } finally { /* restored above */ }
});

/* ---------------- الحدود بين العمليات ---------------- */

test('عدّاد الدخول الإداري وعدّاد geo منفصلين', async () => {
  const { api, kv, f } = await setup();
  try {
    for (let i = 0; i < 8; i++) {
      await api.onRequest(makeCtx(SITE + '/api/admin/session', post('/x', { code: 'wrong-code' }), kv));
    }
    const ctx = makeCtx(SITE + '/api/admin/geo/session', post('/x', { code: GEO_PASS }), kv);
    const res = await api.onRequest(ctx);
    assert.equal(res.status, 200, 'محاولات الإدارة ما تقفلش geo');
  } finally { f.restore(); }
});
