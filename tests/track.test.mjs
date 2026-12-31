/* اختبارات العدّاد: إثبات إن مفيش مكان بيتبعت في أي طلب، وإن الاعتراض محترم.
   السكربت بيتشغّل في sandbox بمحاكاة للمتصفح، وما فيش أي طلب حقيقي. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(import.meta.dirname, '..');
const SRC = fs.readFileSync(path.join(ROOT, 'track.js'), 'utf8');

/* أي مفتاح فيه دلالة مكان في أي طلب عدّاد = فشل. */
const PLACE_KEYS = ['la', 'lo', 'lat', 'lon', 'lng', 'latitude', 'longitude', 'coords', 'geo', 'place', 'loc'];
const ALLOWED_KEYS = new Set(['t', 'p', 'r', 'v', 'k', 'o', 's', 'z', 'l', 'c']);

function run(opts = {}) {
  const beacons = [];
  const store = new Map(Object.entries(opts.storage || {}));
  const localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); },
    removeItem: (k) => { store.delete(k); }
  };

  const navigator = {
    doNotTrack: opts.doNotTrack || null,
    globalPrivacyControl: opts.gpc === undefined ? undefined : opts.gpc,
    platform: 'Linux x86_64',
    userAgentData: { platform: 'Linux' },
    sendBeacon: (url, body) => { beacons.push({ url, body }); return true; }
  };

  const document = {
    referrer: 'https://www.google.com/',
    visibilityState: 'visible',
    querySelector: () => null,
    addEventListener: () => {}
  };

  const sandbox = {
    window: {
      localStorage,
      doNotTrack: opts.doNotTrack || null,
      HTMLMediaElement: { prototype: { play() {} } },
      screen: { width: 390, height: 844 }
    },
    document,
    navigator,
    location: { hostname: opts.host || 'binyan.pages.dev', pathname: opts.path || '/ward.html' },
    localStorage,
    Intl,
    JSON,
    Math,
    Date,
    URL,
    String,
    Number,
    Object,
    Array,
    console,
    setTimeout: () => 0,
    clearTimeout: () => {},
    setInterval: () => 0,
    clearInterval: () => {},
    fetch: (url, init) => { beacons.push({ url, body: init && init.body }); return Promise.resolve({}); }
  };
  sandbox.window.window = sandbox.window;
  sandbox.globalThis = sandbox;

  vm.createContext(sandbox);
  vm.runInContext(SRC, sandbox);
  return { beacons, store };
}

function payloadOf(beacon) {
  return JSON.parse(beacon.body);
}

test('أول زيارة: بيتبعت حدث page من غير أي حقل مكان', () => {
  const { beacons } = run();
  assert.equal(beacons.length, 1, 'لازم يكون في نبضة واحدة');
  const payload = payloadOf(beacons[0]);
  assert.equal(payload.t, 'page');
  for (const key of PLACE_KEYS) {
    assert.equal(key in payload, false, 'الطلب فيه حقل مكان: ' + key);
  }
});

test('حتى لو الجهاز فيه مكان محفوظ، ما بيتبعتش', () => {
  const { beacons } = run({
    storage: {
      'bn_vid': 'v-123',
      'salah.place.v1': JSON.stringify({ kind: 'geo', lat: 30.55, lon: 31.01, city: 'Cairo' }),
      'qibla.place.v1': JSON.stringify({ kind: 'manual', lat: 24.47, lon: 39.61, city: 'Madinah' })
    }
  });
  assert.equal(beacons.length, 1);
  const payload = payloadOf(beacons[0]);
  for (const key of PLACE_KEYS) {
    assert.equal(key in payload, false, 'الطلب فيه حقل مكان: ' + key);
  }
  const raw = beacons[0].body;
  assert.equal(raw.includes('30.55'), false, 'خط العرض ظهر في الطلب');
  assert.equal(raw.includes('31.01'), false, 'خط الطول ظهر في الطلب');
  assert.equal('city' in payload, false, 'الطلب فيه اسم مدينة');
  /* ملاحظة: ما بنفحصش كلمة زي Cairo كنص، لأن المنطقة الزمنية نفسها ممكن
     تكون Africa/Cairo وهي معلومة مسموحة (z). اللي ممنوع هو الإحداثيات
     والمكان، والفحص فوق بيغطيهم بالمفتاح وبالرقم. */
});

test('مفاتيح الطلب محصورة في القائمة المعروفة', () => {
  const { beacons } = run({ storage: { 'bn_vid': 'v-123' } });
  const payload = payloadOf(beacons[0]);
  for (const key of Object.keys(payload)) {
    assert.ok(ALLOWED_KEYS.has(key), 'مفتاح غير متوقّع في طلب العدّاد: ' + key);
  }
});

test('Do Not Track بيوقف العدّاد خالص', () => {
  const { beacons } = run({ doNotTrack: '1' });
  assert.equal(beacons.length, 0, 'ما كانش المفروض يتبعت أي طلب');
});

test('Global Privacy Control بيوقف العدّاد خالص', () => {
  const { beacons } = run({ gpc: true });
  assert.equal(beacons.length, 0);
});

test('ما بيبعتش من نطاق تاني (نسخة جيت هب والتطبيق)', () => {
  const { beacons } = run({ host: 'engzeyadeldosouky-spec.github.io', path: '/azkar/index.html' });
  assert.equal(beacons.length, 0);
});

test('المصدر ما فيهوش قراءة لمكان محفوظ ولا حقول إحداثيات', () => {
  for (const needle of ['salah.place.v1', 'qibla.place.v1', 'payload.la', 'payload.lo', 'placeFix']) {
    assert.equal(SRC.includes(needle), false, 'track.js لسه فيه: ' + needle);
  }
});

test('دالة ‎/api/track بتمرّر الجسم زي ما هو من غير أي إضافة', async () => {
  const { loadApi, makeCtx, installFetch } = await import('./helpers.mjs');
  const api = await loadApi();
  const f = installFetch([{ match: () => true, reply: () => new Response(null, { status: 200 }) }]);
  try {
    const body = JSON.stringify({ t: 'page', p: '/ward', v: 'v-1', k: 'tok' });
    const ctx = makeCtx('https://binyan.pages.dev/api/track', {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8', Origin: 'https://binyan.pages.dev', 'CF-Connecting-IP': '1.2.3.4' },
      body
    });
    const res = await api.onRequest(ctx);
    assert.equal(res.status, 204);
    const forwarded = f.calls.filter((c) => c.url.includes('/e'));
    assert.equal(forwarded.length, 1);
    assert.equal(forwarded[0].init.body, body, 'الجسم لازم يعدّي زي ما هو');
  } finally { f.restore(); }
});
