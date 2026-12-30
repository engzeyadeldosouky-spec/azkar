#!/usr/bin/env node
/* اختبار جلسة الإدارة: الكوكي لازم تحمل توكن عشوائي مش الكود، والتوكن الملفّق
   أو المنتهي ما يفتحش الإدارة، والخروج يمسح الجلسة من KV.
   العامل (upstream) متزيّف هنا: بيقبل كود واحد بس. */

import { onRequest } from '../../functions/api/[[path]].js';

const GOOD = 'TESTCODE-123';
const kv = new Map();
let upstreamCalls = [];

globalThis.fetch = async (url, init = {}) => {
  const u = String(url);
  upstreamCalls.push({ url: u, code: (init.headers || {})['X-Admin-Code'] });
  if (u.endsWith('/admin/ping')) {
    const code = (init.headers || {})['X-Admin-Code'];
    return new Response(JSON.stringify({ ok: code === GOOD }), { status: code === GOOD ? 200 : 401 });
  }
  if (u.includes('/admin/lessons')) {
    return new Response(JSON.stringify({ ok: true, lessons: [] }), { status: 200 });
  }
  return new Response(JSON.stringify({ ok: true }), { status: 200 });
};

const env = {
  RATE: {
    get: async (k) => (kv.has(k) ? kv.get(k) : null),
    put: async (k, v, opts) => { kv.set(k, v); if (opts && opts.expirationTtl) kv.set('ttl:' + k, opts.expirationTtl); },
    delete: async (k) => { kv.delete(k); }
  }
};

function ctx(path, { method = 'GET', cookie = '', body = null, ip = '1.2.3.4' } = {}) {
  const headers = { 'CF-Connecting-IP': ip, 'Origin': 'https://binyan.pages.dev', 'Sec-Fetch-Site': 'same-origin' };
  if (cookie) { headers.Cookie = cookie; }
  const init = { method, headers };
  if (body !== null) { headers['Content-Type'] = 'application/json'; init.body = JSON.stringify(body); }
  const request = new Request('https://binyan.pages.dev' + path, init);
  return { request, env, next: async () => new Response('', { status: 404 }) };
}

let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; console.log('ok    ' + name); }
  else { fail++; console.log('FAIL  ' + name + (extra ? ' — ' + extra : '')); }
}
function cookieOf(res) {
  const raw = res.headers.get('Set-Cookie') || '';
  const m = /bn_admin=([^;]*)/.exec(raw);
  return m ? m[1] : null;
}

// 1) wrong code rejected
let res = await onRequest(ctx('/api/admin/session', { method: 'POST', body: { code: 'wrong-code' } }));
check('wrong code → 401', res.status === 401, 'got ' + res.status);
check('wrong code sets no session cookie', !cookieOf(res));

// 2) correct code → random token
res = await onRequest(ctx('/api/admin/session', { method: 'POST', body: { code: GOOD } }));
const token = cookieOf(res);
check('correct code → 200', res.status === 200, 'got ' + res.status);
check('cookie is a 64-hex random token', /^[a-f0-9]{64}$/.test(token || ''), String(token));
check('cookie does not contain the code', !String(token || '').includes(GOOD));
check('token stored in KV with expiry ttl', kv.has('sess:' + token) && kv.get('ttl:sess:' + token) === 12 * 60 * 60);
const stored = JSON.parse(kv.get('sess:' + token) || '{}');
check('KV record holds code + exp, cookie holds neither', stored.code === GOOD && stored.exp > Date.now());

// 3) session works with the token
res = await onRequest(ctx('/api/admin/session', { cookie: 'bn_admin=' + token }));
check('GET session with token → 200', res.status === 200, 'got ' + res.status);

// 4) admin endpoint resolves the code server-side
upstreamCalls = [];
res = await onRequest(ctx('/api/admin/lessons', { cookie: 'bn_admin=' + token }));
const call = upstreamCalls.find((c) => c.url.includes('/admin/lessons'));
check('lessons endpoint → 200 with token', res.status === 200, 'got ' + res.status);
check('upstream receives the real code from KV, not from the cookie', !!call && call.code === GOOD);

// 5) forged token rejected
res = await onRequest(ctx('/api/admin/session', { cookie: 'bn_admin=' + 'f'.repeat(64) }));
check('forged token → 401', res.status === 401, 'got ' + res.status);

// 6) old-style cookie (the code itself) rejected
res = await onRequest(ctx('/api/admin/session', { cookie: 'bn_admin=' + encodeURIComponent(GOOD) }));
check('legacy code-in-cookie → 401', res.status === 401, 'got ' + res.status);

// 7) expired token rejected
const expired = 'a'.repeat(64);
kv.set('sess:' + expired, JSON.stringify({ code: GOOD, exp: Date.now() - 1000 }));
res = await onRequest(ctx('/api/admin/session', { cookie: 'bn_admin=' + expired }));
check('expired token → 401', res.status === 401, 'got ' + res.status);
check('expired token removed from KV', !kv.has('sess:' + expired));

// 8) logout clears both cookie and KV
res = await onRequest(ctx('/api/admin/session', { method: 'DELETE', cookie: 'bn_admin=' + token }));
check('logout → 200', res.status === 200);
check('logout clears the cookie', (res.headers.get('Set-Cookie') || '').includes('Max-Age=0'));
check('logout deletes the KV session', !kv.has('sess:' + token));
res = await onRequest(ctx('/api/admin/session', { cookie: 'bn_admin=' + token }));
check('after logout the token no longer works', res.status === 401, 'got ' + res.status);

// 9) rate limiting still on
let limited = false;
for (let i = 0; i < 12; i++) {
  const r = await onRequest(ctx('/api/admin/session', { method: 'POST', body: { code: 'nope' }, ip: '9.9.9.9' }));
  if (r.status === 429) { limited = true; break; }
}
check('rate limiting still returns 429', limited);

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
