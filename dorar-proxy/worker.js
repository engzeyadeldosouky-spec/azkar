/* وسيط بحث الموسوعة الحديثية (الدرر السنية) — Cloudflare Worker.

   لماذا وسيط؟ شروط استخدام واجهتهم (المادة ٦) تمنع وضع التوكن في تطبيق يعمل
   في المتصفح أو في كود مفتوح يمكن استخراج المفتاح منه، وتُلزم بأن يكون الاستدعاء
   من خادم. هذا الملف هو ذلك الخادم: يحمل التوكن سرًّا، ويستدعي dorar.net،
   ويردّ على الموقع بالنتائج فقط.

   ما يفعله:
   - يقبل GET فقط، ومن نطاق الموقع المسموح وحده.
   - ينظّف المعاملات ويحدّها بحدود الخدمة (q من ٢ إلى ٢٠٠، limit من ١ إلى ٢٠…).
   - يخزّن الاستجابة في حافة الشبكة ٢٤ ساعة كحد أقصى (الشروط تسمح من ٢٤ إلى ٤٨).
   - يحدّ الطلبات لكل زائر (٣٠ في الدقيقة) حتى لا تُستهلك حصة الحساب (٦٠ في الدقيقة).
   - لا يسجّل نصّ البحث ولا يخزّنه في أي مكان دائم.

   التشغيل:
     npx wrangler secret put DORAR_TOKEN      # الصق التوكن
     npx wrangler deploy
*/

const DORAR = 'https://dorar.net/api/v1/hadith/search';
const CACHE_TTL = 86400;      // ٢٤ ساعة، أقصى ما تسمح به الشروط
const BROWSER_TTL = 1800;     // ٣٠ دقيقة في متصفح الزائر
const PER_MINUTE = 30;        // لكل IP؛ سقف الحساب عندهم ٦٠

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const allowed = env.ALLOWED_ORIGIN || 'https://engzeyadeldosouky-spec.github.io';
    const origin = request.headers.get('Origin') || '';
    const sameSite = !origin || origin === allowed || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);

    const cors = {
      'access-control-allow-origin': sameSite && origin ? origin : allowed,
      'access-control-allow-methods': 'GET, OPTIONS',
      'access-control-allow-headers': 'content-type',
      'access-control-max-age': '86400',
      'vary': 'Origin'
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors });
    }
    if (request.method !== 'GET') {
      return json({ error: { code: 'method_not_allowed', message: 'GET only' } }, 405, cors);
    }
    if (origin && !sameSite) {
      return json({ error: { code: 'origin_not_allowed', message: 'Origin not allowed' } }, 403, cors);
    }
    if (url.pathname === '/health') {
      return json({ ok: true, token: !!env.DORAR_TOKEN, cache_ttl: CACHE_TTL }, 200, cors);
    }
    if (url.pathname !== '/hadith/search') {
      return json({ error: { code: 'not_found', message: 'Use /hadith/search' } }, 404, cors);
    }
    if (!env.DORAR_TOKEN) {
      return json({ error: { code: 'proxy_not_configured', message: 'DORAR_TOKEN is not set' } }, 503, cors);
    }

    /* ---- تنظيف المعاملات ---- */
    const q = (url.searchParams.get('q') || '').replace(/\s+/g, ' ').trim().slice(0, 200);
    if (q.length < 2) {
      return json({ error: { code: 'invalid_request', message: 'q must be 2-200 characters' } }, 422, cors);
    }
    const limit = clampInt(url.searchParams.get('limit'), 20, 1, 20);
    const degree = (url.searchParams.get('degree') || '')
      .split(',').map(function (d) { return d.trim(); })
      .filter(function (d) { return ['1', '2', '3', '4'].indexOf(d) >= 0; })
      .join(',');
    const where = url.searchParams.get('in') === 'sharh' ? 'sharh' : 'hadith';
    const match = ['any', 'all', 'phrase'].indexOf(url.searchParams.get('match')) >= 0
      ? url.searchParams.get('match') : 'all';
    const highlight = url.searchParams.get('highlight') === '1' ? '1' : '0';

    /* ---- حدّ الطلبات لكل زائر ---- */
    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    const minute = Math.floor(Date.now() / 60000);
    const rlKey = new Request('https://ratelimit.internal/' + encodeURIComponent(ip) + '/' + minute);
    const cache = caches.default;
    const rlRes = await cache.match(rlKey);
    const used = rlRes ? (parseInt(await rlRes.text(), 10) || 0) : 0;
    if (used >= PER_MINUTE) {
      return json({ error: { code: 'rate_limit_exceeded', message: 'Too many requests' } }, 429,
        Object.assign({ 'retry-after': '60' }, cors));
    }
    ctx.waitUntil(cache.put(rlKey, new Response(String(used + 1), {
      headers: { 'cache-control': 'max-age=120' }
    })));

    /* ---- الاستدعاء مع تخزين مؤقت ٢٤ ساعة ---- */
    const target = new URL(DORAR);
    target.searchParams.set('q', q);
    target.searchParams.set('limit', String(limit));
    target.searchParams.set('match', match);
    target.searchParams.set('in', where);
    target.searchParams.set('highlight', highlight);
    if (degree) { target.searchParams.set('degree', degree); }

    const cacheKey = new Request(target.toString(), { method: 'GET' });
    const hit = await cache.match(cacheKey);
    if (hit) {
      return new Response(hit.body, {
        status: 200,
        headers: Object.assign({}, cors, {
          'content-type': 'application/json; charset=utf-8',
          'cache-control': 'public, max-age=' + BROWSER_TTL,
          'x-proxy-cache': 'HIT'
        })
      });
    }

    let res;
    try {
      res = await fetch(target.toString(), {
        headers: {
          'Authorization': 'Bearer ' + env.DORAR_TOKEN,
          'Accept': 'application/json'
        },
        cf: { cacheTtl: 0 }
      });
    } catch (e) {
      return json({ error: { code: 'service_unavailable', message: 'Upstream unreachable' } }, 503, cors);
    }

    const body = await res.text();

    if (res.status === 200) {
      ctx.waitUntil(cache.put(cacheKey, new Response(body, {
        headers: {
          'content-type': 'application/json; charset=utf-8',
          'cache-control': 'max-age=' + CACHE_TTL
        }
      })));
    }

    const headers = Object.assign({}, cors, {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': res.status === 200 ? 'public, max-age=' + BROWSER_TTL : 'no-store',
      'x-proxy-cache': 'MISS'
    });
    if (res.status === 429 && res.headers.get('retry-after')) {
      headers['retry-after'] = res.headers.get('retry-after');
    }
    return new Response(body, { status: res.status, headers: headers });
  }
};

function clampInt(v, fallback, lo, hi) {
  const n = parseInt(v, 10);
  if (!isFinite(n)) { return fallback; }
  return Math.min(hi, Math.max(lo, n));
}

function json(obj, status, extra) {
  return new Response(JSON.stringify(obj), {
    status: status,
    headers: Object.assign({ 'content-type': 'application/json; charset=utf-8' }, extra || {})
  });
}
