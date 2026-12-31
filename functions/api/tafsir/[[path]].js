/* وسيط التفاسير: /api/tafsir/{slug}/{surah}/{ayah}

   ليه موجود: نصوص التفاسير في مستودع spa5k/tafsir_api على GitHub، والطلب
   المباشر من المتصفح لـjsDelivr أو raw.githubusercontent بيفشل على شبكات
   كثيرة (مصر منها) لأن الدومينات دي محجوبة على مستوى الشبكة. الصفحة بتطلب
   من نفس أصلها (/api/tafsir/...)، والدالة دي هي اللي بتجيب النص من فوق
   وبترجّعه، فالطلب من المتصفح ما بيخرجش من binyan.pages.dev خالص.

   المصدر: https://github.com/spa5k/tafsir_api (رخصة MIT)
   الشكل:  tafsir/{slug}/{surah}/{ayah}.json  →  {"text": "..."}

   الاستجابة: نفس JSON المصدر زي ما هو، مع كاش طويل عند الحافة (النصوص
   ثابتة، ما بتتغيّرش). */

var UPSTREAM = [
  'https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main',
  'https://raw.githubusercontent.com/spa5k/tafsir_api/main'
];

var SLUG_RE = /^ar-[a-z0-9-]{3,60}$/;

function json(body, status, cacheSeconds) {
  return new Response(JSON.stringify(body), {
    status: status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': cacheSeconds
        ? 'public, max-age=604800, s-maxage=2592000'
        : 'no-store',
      'X-Content-Type-Options': 'nosniff'
    }
  });
}

export async function onRequestGet(context) {
  var parts = context.params.path || [];
  if (typeof parts === 'string') { parts = parts.split('/'); }

  if (!Array.isArray(parts) || parts.length !== 3) {
    return json({ error: 'bad_path' }, 400, 0);
  }

  var slug = String(parts[0] || '');
  var surah = Number(parts[1]);
  var ayah = Number(parts[2]);

  if (!SLUG_RE.test(slug) ||
      !Number.isInteger(surah) || surah < 1 || surah > 114 ||
      !Number.isInteger(ayah) || ayah < 1 || ayah > 286) {
    return json({ error: 'bad_request' }, 400, 0);
  }

  var path = '/tafsir/' + slug + '/' + surah + '/' + ayah + '.json';

  for (var i = 0; i < UPSTREAM.length; i++) {
    try {
      var res = await fetch(UPSTREAM[i] + path, {
        headers: { 'Accept': 'application/json' },
        cf: { cacheTtl: 2592000, cacheEverything: true }
      });
      if (res.status === 404) {
        /* الملف مش موجود في المصدر نفسه: ما نجرّبش مرآة تانية. */
        return json({ error: 'not_found' }, 404, 86400);
      }
      if (!res.ok) { continue; }
      var text = await res.text();
      var data;
      try { data = JSON.parse(text); } catch (e) { continue; }
      if (!data || typeof data.text !== 'string' || !data.text.trim()) { continue; }
      return new Response(JSON.stringify({ text: data.text }), {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'public, max-age=604800, s-maxage=2592000',
          'X-Content-Type-Options': 'nosniff'
        }
      });
    } catch (e) {
      /* جرّب المرآة اللي بعدها */
    }
  }

  return json({ error: 'upstream_unavailable' }, 502, 60);
}
