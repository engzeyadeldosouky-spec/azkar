/* واجهة صغيرة على نطاق الموقع نفسه: binyan.pages.dev/api/*

   الغرض: كود الدروس وكود لوحة التحكم ما يبقوش مقروءين لجافاسكريبت الصفحة.
   الصفحة بتكلّم نفس الأصل، والدالة دي هي اللي بتكلّم العامل على الخادم، وهي
   اللي بتحطّ الكوكي. الصفحة ما بتشوفش الكود ولا توكن الجلسة، ولا بتحتفظ
   بيهم في localStorage ولا في كوكي تكتبه بنفسها.

   ليه مش العامل نفسه هو اللي بيحطّ الكوكي؟ لأن العامل على نطاق تاني
   (workers.dev)، وأي كوكي منه يبقى كوكي طرف تالت بالنسبة للصفحة: سفاري
   بيقفلها، وكروم بيقفلها لكثير من الناس. ساعتها «الدخول يفضل شغّال» ما
   يتحقّقش. الدالة دي بتخلي الكوكي من نفس نطاق الصفحة، فالمتصفح بيبعتها لوحده.

   المسارات:
     GET    /api/lessons              قائمة الدروس (بكوكي الجلسة)
     POST   /api/lessons/session      {code, device} → يفتح جلسة ويحطّ الكوكي
     GET    /api/lessons/session      هل فيه كوكي جلسة؟
     DELETE /api/lessons/session      خروج: يمسح الكوكي
     POST   /api/admin/session        {code} → يفتح جلسة للوحة التحكم
     GET    /api/admin/session        هل الكوكي لسه مقبولة عند العامل؟
     DELETE /api/admin/session        خروج
     GET    /api/admin/lessons        قائمة الدروس (لوحة التحكم)
     POST   /api/admin/lessons        إضافة درس (الصوت في الجسم)
     DELETE /api/admin/lessons?id=    حذف درس
     GET    /api/admin/stats?days=    أرقام العدّاد
     GET    /api/admin/visitors?days= الزوّار

   ملاحظة أمنية: الكوكي HttpOnly، فالصفحة ما تقراهاش. لكن أي ثغرة XSS في
   الصفحة تقدر تستخدم الجلسة وهي شغالة (تكلّم /api بالكوكي اللي المتصفح
   بيبعتها لوحده)؛ اللي بتقدر عليه الكوكي إنها تمنع تسريب الكود نفسه، وتخلي
   التسريب ما ينفعش بعد الخروج. ده حد الكوكي، مش حد الكود. */

var LESSONS_WORKER = 'https://azkar-lessons.engzeyadeldosouky-f17.workers.dev';
var ANALYTICS_WORKER = 'https://binyan-analytics.engzeyadeldosouky-f17.workers.dev';

var LESSONS_COOKIE = 'bn_lessons';
/* لازم يطابق PUBLIC_IDS في عامل الدروس. الفلتر هنا حزام أمان زيادة:
   حتى لو العامل رجّع درس عام مش في القائمة دي، ما يوصلش للصفحة. */
var PUBLIC_LESSON_IDS = ['aqeeda-01', 'aqeeda-02', 'aqeeda-03', 'fiqh-01', 'fiqh-02'];
/* الدرس السادس: ملف واحد على مستودع GitHub، نشره صاحبه للجميع صراحةً.
   بيتضاف هنا بس في الوضع العام، وما بيتكررش لو العامل رجّعه بعدين. */
var PUBLIC_EXTRA = [{
  id: 'fiqh-03',
  filename: 'fiqh-03.mp3',
  course: 'fiqh',
  number: 3,
  title: 'الدرس الثالث',
  duration: '56:04',
  size: 20188485,
  public: true,
  audio: 'https://azkar-lessons.engzeyadeldosouky-f17.workers.dev/lesson?id=fiqh-03'
}];
var ADMIN_COOKIE = 'bn_admin';
var LESSONS_PATH = '/api/lessons';
var ADMIN_PATH = '/api/admin';
var MNSH_TIMINGS_PATH = '/api/mnsh/timings';
var SESSION_AGE = 365 * 24 * 60 * 60;
var ADMIN_AGE = 12 * 60 * 60;
var RATE_WINDOW = 15 * 60;
var ADMIN_RATE_MAX = 8;
var LESSONS_RATE_MAX = 20;

function json(body, status, extra) {
  var headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Vary': 'Cookie',
    'X-Content-Type-Options': 'nosniff'
  };
  if (extra) {
    for (var k in extra) {
      if (Object.prototype.hasOwnProperty.call(extra, k)) { headers[k] = extra[k]; }
    }
  }
  return new Response(JSON.stringify(body), { status: status || 200, headers: headers });
}

function cookieValue(request, name) {
  var raw = request.headers.get('Cookie') || '';
  var parts = raw.split(';');
  for (var i = 0; i < parts.length; i++) {
    var eq = parts[i].indexOf('=');
    if (eq < 0) { continue; }
    if (parts[i].slice(0, eq).trim() !== name) { continue; }
    return parts[i].slice(eq + 1).trim();
  }
  return '';
}

/* Max-Age = 0 بيمسح الكوكي. لازم نفس Path وإلا المسح ما يلمسهاش. */
function cookieLine(name, value, path, maxAge, sameSite) {
  return name + '=' + value + '; Path=' + path + '; Max-Age=' + maxAge +
    '; HttpOnly; Secure; SameSite=' + (sameSite || 'Lax');
}

function clearLine(name, path, sameSite) {
  return cookieLine(name, '', path, 0, sameSite);
}

function clean(value, max) {
  if (typeof value !== 'string') { return ''; }
  var s = value.trim();
  return s.length > max ? s.slice(0, max) : s;
}

/* ---------- جلسة الإدارة: توكن عشوائي بدل الكود ----------

   الكوكي بتحمل توكن عشوائي ٢٥٦ بت، والكود نفسه بيتخزّن في KV بمفتاح
   sess:<token> مع وقت انتهاء، والدالة هي اللي بتقراه عشان تحقنه في الطلب
   اللي رايح للعامل. يعني الكود مش في كوكي ولا في صفحة ولا في لوج. */
var SESSION_PREFIX = 'sess:';
var TOKEN_RE = /^[a-f0-9]{64}$/;

function newToken() {
  var bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  var out = '';
  for (var i = 0; i < bytes.length; i++) { out += ('0' + bytes[i].toString(16)).slice(-2); }
  return out;
}

function adminToken(request) {
  var raw = cookieValue(request, ADMIN_COOKIE);
  if (!raw) { return ''; }
  var value = raw;
  try { value = decodeURIComponent(raw); } catch (e) { value = raw; }
  value = value.trim();
  return TOKEN_RE.test(value) ? value : '';
}

function kvStore(context) {
  var env = (context && context.env) || {};
  return env.RATE || null;
}

/* بيرجّع كود الإدارة من الجلسة، أو '' لو التوكن مش موجود/منتهي/ملفّق. */
function sessionCode(context, token) {
  if (!token) { return Promise.resolve(''); }
  var kv = kvStore(context);
  if (!kv) { return Promise.resolve(''); }
  return kv.get(SESSION_PREFIX + token).then(function (raw) {
    if (!raw) { return ''; }
    var rec = null;
    try { rec = JSON.parse(raw); } catch (e) { rec = null; }
    if (!rec || !rec.code || !rec.exp || Number(rec.exp) < Date.now()) {
      return kv.delete(SESSION_PREFIX + token).then(function () { return ''; }, function () { return ''; });
    }
    return String(rec.code);
  }).catch(function () { return ''; });
}

function dropSession(context, token) {
  var kv = kvStore(context);
  if (!kv || !token) { return Promise.resolve(); }
  return kv.delete(SESSION_PREFIX + token).catch(function () { });
}

/* كود الإدارة للطلب الحالي، بيتحطّ قبل ما المسار يشتغل. */
var CODE_BY_REQUEST = new WeakMap();
function codeOf(request) { return CODE_BY_REQUEST.get(request) || ''; }

function withAdmin(context, request, run) {
  var token = adminToken(request);
  return sessionCode(context, token).then(function (code) {
    if (!code) {
      return json({ ok: false, error: 'admin_required' }, 401, { 'Set-Cookie': clearLine(ADMIN_COOKIE, ADMIN_PATH, 'Strict') });
    }
    CODE_BY_REQUEST.set(request, code);
    return run(code);
  });
}

function readJson(request) {
  return request.text().then(function (text) {
    if (!text) { return {}; }
    try { return JSON.parse(text) || {}; } catch (e) { return null; }
  });
}

/* طلبات التغيير (POST/DELETE) من نفس الموقع فقط. الكوكي نفسها SameSite
   بتمنع الإرسال من موقع تاني، وده حزام تاني. */
function sameOrigin(request, url) {
  var origin = request.headers.get('Origin') || '';
  if (origin) { return origin === url.origin; }
  return request.headers.get('Sec-Fetch-Site') === 'same-origin';
}

function upstream(path, headers, init) {
  var options = init || {};
  options.headers = headers || {};
  return fetch(LESSONS_WORKER + path, options);
}

function relay(res, contentType) {
  return new Response(res.body, {
    status: res.status,
    headers: {
      'Content-Type': contentType || 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff'
    }
  });
}

/* ---------- الدروس ---------- */

/* كل صوت الدرس بيتقدّم من نفس النطاق (/api/audio) عشان الشبكات اللي بتمنع
   workers.dev تشتغل عادي. البروكسي بيمرّر Range زي ما هو، فالـseek شغّال. */
function sameSiteAudio(list) {
  if (!list || !list.length) { return list; }
  var out = [];
  for (var i = 0; i < list.length; i++) {
    var one = list[i] || {};
    var copy = {};
    for (var k in one) { if (Object.prototype.hasOwnProperty.call(one, k)) { copy[k] = one[k]; } }
    if (copy.id) { copy.audio = '/api/audio?id=' + encodeURIComponent(String(copy.id)); }
    out.push(copy);
  }
  return out;
}

var DRIVE_FILE = /^[A-Za-z0-9_-]{20,60}$/;

function audioProxy(request, url) {
  var src = String(url.searchParams.get('src') || '').trim().toLowerCase();
  var id = String(url.searchParams.get('id') || '').trim();
  var target = '';
  if (src === 'drive') {
    /* ملف على درايف: بنجيب بايتاته من السيرفر، فالمتصفح بيتكلّم مع binyan.pages.dev بس. */
    if (!DRIVE_FILE.test(id)) { return Promise.resolve(json({ ok: false, error: 'bad_id' }, 400)); }
    target = 'https://drive.usercontent.google.com/download?id=' + encodeURIComponent(id) + '&export=download';
  } else if (src === '' || src === 'worker' || src === 'lessons') {
    if (!/^[a-z0-9._-]{2,60}$/i.test(id)) { return Promise.resolve(json({ ok: false, error: 'bad_id' }, 400)); }
    target = LESSONS_WORKER + '/lesson?id=' + encodeURIComponent(id);
  } else {
    return Promise.resolve(json({ ok: false, error: 'bad_src' }, 400));
  }
  var headers = {};
  var range = request.headers.get('Range');
  if (range) { headers['Range'] = range; }
  var ifRange = request.headers.get('If-Range');
  if (ifRange) { headers['If-Range'] = ifRange; }
  return fetch(target, {
    method: (request.method === 'HEAD') ? 'HEAD' : 'GET',
    headers: headers
  }).then(function (res) {
    var out = new Headers();
    var keep = ['content-type', 'content-length', 'content-range', 'accept-ranges', 'etag', 'last-modified'];
    for (var i = 0; i < keep.length; i++) {
      var v = res.headers.get(keep[i]);
      if (v) { out.set(keep[i], v); }
    }
    if (!out.get('content-type')) { out.set('content-type', 'audio/mpeg'); }
    if (!out.get('accept-ranges')) { out.set('accept-ranges', 'bytes'); }
    out.set('Cache-Control', 'private, max-age=3600');
    out.set('X-Content-Type-Options', 'nosniff');
    return new Response(res.body, { status: res.status, statusText: res.statusText, headers: out });
  }).catch(function () { return json({ ok: false, error: 'audio_unreachable' }, 502); });
}

/* نداء التحليلات بيمرّ من نفس النطاق كمان: أي نداء لـworkers.dev بيتوقّف
   على الشبكات اللي بتمنعه، وكان بيبطّأ كل صفحة. */
function trackProxy(request) {
  return request.text().then(function (body) {
    if (!body || body.length > 4096) { return json({ ok: false }, 204); }
    return fetch(ANALYTICS_WORKER + '/e', {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: body
    }).then(function () { return new Response(null, { status: 204 }); })
      .catch(function () { return new Response(null, { status: 204 }); });
  }).catch(function () { return new Response(null, { status: 204 }); });
}

function lessonsCatalog(request) {
  var token = cookieValue(request, LESSONS_COOKIE);
  if (!token) {
    /* مفيش جلسة: بنسأل العامل من غير أي بيانات. لو الدروس مفتوحة للزوار
       بيرجّع قائمة عامة، وبنمرّر منها الدروس الخمسة بس. أي رد تاني — 400،
       قائمة مش عامة، قائمة مفيهاش ولا درس من الخمسة، أو خطأ شبكة — بيرجّع
       نفس 401 اللي كان بيرجعه قبل كده. */
    return upstream('/list', {}).then(function (res) {
      return res.json().catch(function () { return null; }).then(function (data) {
        if (res.ok && data && data.public === true && data.lessons && data.lessons.length) {
          var allowed = [];
          for (var i = 0; i < data.lessons.length; i++) {
            var item = data.lessons[i];
            if (item && PUBLIC_LESSON_IDS.indexOf(String(item.id)) >= 0) { allowed.push(item); }
          }
          for (var x = 0; x < PUBLIC_EXTRA.length; x++) {
            var seen = false;
            for (var y = 0; y < allowed.length; y++) {
              if (allowed[y] && String(allowed[y].id) === PUBLIC_EXTRA[x].id) { seen = true; break; }
            }
            if (!seen) { allowed.push(PUBLIC_EXTRA[x]); }
          }
          if (allowed.length) { return json({ ok: true, lessons: sameSiteAudio(allowed), public: true }, 200); }
        }
        return json({ ok: false, error: 'invalid_session' }, 401);
      });
    }, function () {
      return json({ ok: false, error: 'invalid_session' }, 401);
    });
  }
  return upstream('/list', { 'X-Lesson-Session': token }).then(function (res) {
    return res.json().catch(function () { return null; }).then(function (data) {
      if (!res.ok || !data || !data.lessons) {
        var error = (data && data.error) || 'invalid_session';
        return json({ ok: false, error: error }, 401, { 'Set-Cookie': clearLine(LESSONS_COOKIE, LESSONS_PATH) });
      }
      var headers = {};
      if (data.session) {
        headers['Set-Cookie'] = cookieLine(LESSONS_COOKIE, data.session, LESSONS_PATH, SESSION_AGE);
      }
      /* التوكن ما يوصلش للصفحة أبدًا: بنرجّع الدروس بس */
      return json({ ok: true, lessons: sameSiteAudio(data.lessons) }, 200, headers);
    });
  });
}

function lessonsLogin(request) {
  return readJson(request).then(function (body) {
    if (body === null) { return json({ ok: false, error: 'bad_body' }, 400); }
    var code = clean(body.code, 64);
    var device = clean(body.device, 256);
    if (!code) { return json({ ok: false, error: 'missing_code' }, 400); }
    return upstream('/list', { 'X-Lesson-Code': code, 'X-Device-ID': device }).then(function (res) {
      return res.json().catch(function () { return null; }).then(function (data) {
        if (!res.ok || !data || !data.session) {
          return json(
            { ok: false, error: (data && data.error) || 'invalid_code' },
            res.ok ? 502 : res.status
          );
        }
        return json({ ok: true, lessons: data.lessons || [] }, 200, {
          'Set-Cookie': cookieLine(LESSONS_COOKIE, data.session, LESSONS_PATH, SESSION_AGE)
        });
      });
    });
  });
}

/* ---------- لوحة التحكم ---------- */

function adminPing(code) {
  return upstream('/admin/ping', { 'X-Admin-Code': code }).then(function (res) {
    return res.json().catch(function () { return null; }).then(function (data) {
      return { ok: res.ok && !!data && data.ok !== false, data: data };
    });
  });
}

/* ليه الكود نفسه هو قيمة الكوكي، مش علامة موقّعة؟ لأن العامل بيطلب الكود
   نفسه في كل طلب إداري، فالدالة لازم تعرفه عشان تحقنه. لو خزّنّاه سرًّا في
   إعدادات المشروع يبقى عندنا نسختين من السر لازم يتغيّروا مع بعض. الكوكي
   HttpOnly + SameSite=Strict + Path=/api/admin، فالصفحة ما تقراهاش. */
/* عدّاد المحاولات. القاعدة: الحماية ما تفشلش مفتوحة.

   قبل كده: لو KV مش مربوط، أو مفيش IP، أو KV رمى خطأ، كانت الدالة بتنفّذ
   العملية عادي. وكمان الـcatch كان بيلف حوالين run() نفسها، فلو العملية رمت
   خطأ (شبكة، مثلًا) كانت بتتنفّذ تاني مرة من غير ما تتحسب. يعني الحماية كانت
   بتتحوّل لصفر حماية في أسوأ اللحظات.

   دلوقتي:
     - أي حالة مش قادرين نعدّ فيها (مفيش KV، مفيش IP، فشل قراءة أو كتابة) →
       503 ورسالة واضحة، والطلب الحسّاس ما بيتنفّذش.
     - العدّاد بيتزوّد قبل التنفيذ، وبيتصفّر بس لما العملية ترجّع 200.
     - خطأ جوه run() بيطلع لفوق زي ما هو، وما بيعيدش التنفيذ.

   المفتاح فيه اسم العملية كمان (bucket) عشان حدود الدخول وتغيير كلمة السر
   ما يتحسبوش في بعض. وبيتخزّن IP في المفتاح بس، والـTTL ١٥ دقيقة، فما فيش
   احتفاظ أطول من اللازم. */
function rateUnavailable() {
  return json({ ok: false, error: 'rate_limit_unavailable' }, 503, { 'Retry-After': '30' });
}

function limited(context, bucket, max, run) {
  var env = (context && context.env) || {};
  var kv = env.RATE;
  var request = context.request;
  if (!kv || !request) { return rateUnavailable(); }
  var ip = String(request.headers.get('CF-Connecting-IP') || '').trim();
  if (!ip) { return rateUnavailable(); }
  var key = 'rl:' + bucket + ':' + ip;
  return kv.get(key).then(function (raw) {
    var n = Number(raw || 0);
    if (!isFinite(n) || n < 0) { n = 0; }
    if (n >= max) { return false; }
    return kv.put(key, String(n + 1), { expirationTtl: RATE_WINDOW }).then(function () { return true; });
  }).then(function (counted) {
    if (counted === false) {
      return json({ ok: false, error: 'too_many_attempts' }, 429, { 'Retry-After': String(RATE_WINDOW) });
    }
    return Promise.resolve(run()).then(function (res) {
      if (res && res.status === 200) {
        return kv.delete(key).then(function () { return res; }, function () { return res; });
      }
      return res;
    });
  }, function () { return rateUnavailable(); });
}

function adminLogin(context, request) {
  return readJson(request).then(function (body) {
    if (body === null) { return json({ ok: false, error: 'bad_body' }, 400); }
    var code = clean(body.code, 64);
    if (!code) { return json({ ok: false, error: 'missing_code' }, 400); }
    return adminPing(code).then(function (out) {
      if (!out.ok) { return json({ ok: false, error: 'invalid_code' }, 401); }
      var kv = kvStore(context);
      if (!kv) { return json({ ok: false, error: 'session_unavailable' }, 503); }
      var token = newToken();
      var rec = JSON.stringify({ code: code, exp: Date.now() + ADMIN_AGE * 1000 });
      return kv.put(SESSION_PREFIX + token, rec, { expirationTtl: ADMIN_AGE }).then(function () {
        return json({ ok: true }, 200, {
          'Set-Cookie': cookieLine(ADMIN_COOKIE, token, ADMIN_PATH, ADMIN_AGE, 'Strict')
        });
      });
    });
  });
}

function adminSession(context, request) {
  return withAdmin(context, request, function (code) {
    return adminPing(code).then(function (out) {
      if (!out.ok) {
        return json({ ok: false, error: 'admin_required' }, 401, { 'Set-Cookie': clearLine(ADMIN_COOKIE, ADMIN_PATH, 'Strict') });
      }
      return json({ ok: true }, 200);
    });
  });
}

/* الحد الأقصى للملف الصوتي عند العامل ٢٥ ميجا؛ بنرفض الأكبر قبل ما نقراه
   في الذاكرة بدل ما نستنّى العامل يرفضه بعد التحميل. */
var MAX_UPLOAD = 26 * 1024 * 1024;

function adminLessons(request, url) {
  var code = codeOf(request);
  if (!code) { return Promise.resolve(json({ ok: false, error: 'admin_required' }, 401)); }

  if (request.method === 'GET') {
    return upstream('/admin/lessons', { 'X-Admin-Code': code }).then(function (res) { return relay(res); });
  }

  if (request.method === 'DELETE') {
    var id = clean(url.searchParams.get('id') || '', 40);
    return upstream('/admin/lessons?id=' + encodeURIComponent(id), { 'X-Admin-Code': code }, { method: 'DELETE' })
      .then(function (res) { return relay(res); });
  }

  /* POST: الصوت في الجسم زي ما هو، والعناوين بتتعدّى للعامل */
  var declared = Number(request.headers.get('Content-Length') || 0);
  if (declared && declared > MAX_UPLOAD) {
    return Promise.resolve(json({ ok: false, error: 'too_large' }, 413));
  }
  return request.arrayBuffer().then(function (body) {
    if (body.byteLength > MAX_UPLOAD) { return json({ ok: false, error: 'too_large' }, 413); }
    var headers = {
      'X-Admin-Code': code,
      'Content-Type': request.headers.get('Content-Type') || 'audio/mpeg'
    };
    var forward = ['X-Lesson-Title', 'X-Lesson-Course', 'X-Lesson-Number', 'X-Lesson-Duration'];
    for (var i = 0; i < forward.length; i++) {
      var value = request.headers.get(forward[i]);
      if (value) { headers[forward[i]] = value; }
    }
    return upstream('/admin/lessons', headers, { method: 'POST', body: body }).then(function (res) { return relay(res); });
  });
}

/* الأرقام: العدّاد بياخد المفتاح في الـ URL، فبنحطه إحنا على الخادم بدل ما
   المتصفح يحطه (كان بيتسجّل في سجلات الطلبات). */
/* ---------- أرقام العدّاد العلنية — مقفولة دلوقتي ----------

   الهدف: صف الأرقام في /minshawi (إجمالي الزيارات + المتصفحون الآن) من غير
   كشف أي سرّ ولا أي كوكي. المسار ده بيرجّع رقمين مجرّدين وبس.

   **الحالة: مقفول.** ما بيرجّعش أرقام غير لما الحاجتين دول يتعملوا:
     1) عامل binyan-analytics ينشر مسار عام GET /api/public بيرجّع {visits, now}.
        كود العامل مش في الريبو ده، فلازم حد عنده وصول لحساب كلاودفلير يضيفه.
     2) في إعدادات مشروع الصفحات (Pages → Settings → Environment variables)
        يتضاف متغيّر PUBLIC_STATS = on.

   قبل كده المسار بيرجّع 503 {disabled:true}، والصفحة ما بتحاولش تجيب أرقام
   أصلاً، فما فيش خانة فاضية ولا رقم وهمي في الواجهة. */
/* ---------- تحميل التلاوة ----------

   الصوت بيتشغّل من موقع الشيخ (نطاق تاني)، والمتصفح ما بيحترمش خاصية download
   عبر النطاقات — بيفتحه في تاب جديد بدل ما ينزّله. فبنمرّره من هنا: نفس أصل
   الموقع، وترويسة Content-Disposition: attachment.

   الأمان: المدخل مفتاح تلاوة بس (حروف وأرقام وشرطة)، مش رابط. مفيش تمرير حرّ
   لأي عنوان، فالدالة دي مش بروكسي مفتوح. */
function tilawaDownload(url) {
  var k = String(url.searchParams.get('k') || '');
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(k)) {
    return Promise.resolve(json({ ok: false, error: 'bad_key' }, 400));
  }
  var name = String(url.searchParams.get('n') || 'tilawa.mp3').replace(/[\r\n"\\]/g, ' ').trim().slice(0, 110);
  if (!name) { name = 'tilawa.mp3'; }
  if (!/\.mp3$/i.test(name)) { name += '.mp3'; }
  var target = 'https://www.alminshawi.com/media/index.php?k=' + encodeURIComponent(k);
  return fetch(target).then(function (res) {
    if (!res || !res.ok) { return json({ ok: false, error: 'upstream_' + (res ? res.status : 'none') }, 502); }
    var h = new Headers();
    h.set('Content-Type', 'audio/mpeg');
    h.set('Content-Disposition', 'attachment; filename="tilawa.mp3"; filename*=UTF-8\'\'' + encodeURIComponent(name));
    h.set('Cache-Control', 'public, max-age=3600');
    return new Response(res.body, { status: 200, headers: h });
  });
}

function publicStats(context) {
  var env = (context && context.env) || {};
  if (String(env.PUBLIC_STATS || '') !== 'on') {
    return Promise.resolve(json({ ok: false, disabled: true, error: 'public_stats_off' }, 503));
  }
  return fetch(ANALYTICS_WORKER + '/api/public', {
    headers: { 'Accept': 'application/json' },
    cf: { cacheTtl: 20 }
  }).then(function (res) {
    if (!res || !res.ok) { return json({ ok: false, error: 'upstream_' + (res ? res.status : 'none') }, 502); }
    return res.json().then(function (d) {
      var visits = Number(d && d.visits), now = Number(d && d.now);
      if (!isFinite(visits) || !isFinite(now) || visits < 0 || now < 0) {
        return json({ ok: false, error: 'bad_upstream' }, 502);
      }
      /* العلني: رقمين وبس. جغرافيا الزوار مش بتخرج من هنا خالص. */
      return json({ ok: true, visits: Math.round(visits), now: Math.round(now) }, 200,
        { 'Cache-Control': 'public, max-age=20' });
    });
  });
}

/* ---------- جغرافيا الزوار: للإدارة بس ----------

   الصفحة /admin-geo بتسأل نفس النطاق، والدالة دي هي اللي بتحطّ الكوكي
   وتكلّم العامل على الخادم. الجغرافيا نفسها ما بترجعش من أي مسار علني.

   كلمة السر متخزّنة **هاش SHA-256** في KV (admin:pass)، والكوكي بيحمل نفس
   الهاش كتوكن جلسة HttpOnly، فالصفحة ما بتشوفش كلمة السر ولا الهاش. */

var GEO_COOKIE = 'bn_geo';
var GEO_PATH = '/api/admin/geo';
var GEO_PREFIX = 'geo:';
var GEO_AGE = 60 * 60 * 24 * 30;
var GEO_RATE_MAX = 10;
var GEO_PASS_RATE_MAX = 5;

function geoRelay(hash) {
  return fetch(ANALYTICS_WORKER + '/api/geo?t=' + encodeURIComponent(hash), {
    headers: { 'Accept': 'application/json' }
  }).then(function (res) {
    if (!res || !res.ok) { return json({ ok: false, error: 'bad_pass' }, res && res.status === 403 ? 403 : 502); }
    return res.json().then(function (d) {
      var cities = [];
      if (Array.isArray(d.cities)) {
        cities = d.cities.slice(0, 40).map(function (x) {
          return {
            c: String((x && x.c) || '').slice(0, 60),
            k: String((x && x.k) || '').slice(0, 4),
            n: Math.max(0, Math.round(Number(x && x.n) || 0)),
            last: Math.max(0, Math.round(Number(x && x.last) || 0))
          };
        }).filter(function (x) { return x.n > 0; });
      }

      var devices = [];
      if (Array.isArray(d.devices)) {
        devices = d.devices.slice(0, 500).map(function (x) {
          return {
            n: Math.max(0, Math.round(Number(x && x.n) || 0)),
            c: String((x && x.c) || '').slice(0, 60),
            k: String((x && x.k) || '').slice(0, 4),
            pl: String((x && x.pl) || '').slice(0, 80),
            f: Math.max(0, Math.round(Number(x && x.f) || 0)),
            l: Math.max(0, Math.round(Number(x && x.l) || 0)),
            pv: Math.max(0, Math.round(Number(x && x.pv) || 0)),
            active: !!(x && x.active)
          };
        }).filter(function (x) { return x.n > 0; });
      }
      return json({
        ok: true,
        visits: Math.round(Number(d.visits) || 0),
        now: Math.round(Number(d.now) || 0),
        cities: cities,
        devices: devices
      }, 200, { 'Cache-Control': 'no-store' });
    });
  });
}

async function sha256hex(s) {
  var buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(s)));
  var out = '';
  new Uint8Array(buf).forEach(function (b) { out += b.toString(16).padStart(2, '0'); });
  return out;
}

/* جلسة geo: توكن عشوائي في KV، والهاش ما يسيبش السيرفر.

   قبل كده الكوكي كانت هي نفسها SHA-256 كلمة السر. يعني قيمة واحدة قابلة
   لإعادة الاستخدام كرمز دخول، بلا انتهاء فعلي وبلا إبطال: اللي يشوفها مرة
   يدخل بيه للأبد، وتغيير كلمة السر ما بيلغيهاش. وكمان كلمة السر الجديدة
   نفسها كانت بتتبعت للعامل في الـURL.

   دلوقتي: الكوكي توكن عشوائي ٢٥٦ بت (نفس TOKEN_RE بتاع الإدارة)، وسجل
   الجلسة في KV فيه الهاش ووقت الانتهاء. الخروج بيمسح السجل من KV، وتغيير
   كلمة السر بيلغي كل الجلسات القديمة ويفتح واحدة جديدة. */

function geoToken(request) {
  var raw = cookieValue(request, GEO_COOKIE);
  if (!raw) { return ''; }
  var value = raw;
  try { value = decodeURIComponent(raw); } catch (e) { value = raw; }
  value = value.trim();
  return TOKEN_RE.test(value) ? value : '';
}

function geoSession(context, token) {
  if (!token) { return Promise.resolve(''); }
  var kv = kvStore(context);
  if (!kv) { return Promise.resolve(''); }
  return kv.get(GEO_PREFIX + token).then(function (raw) {
    if (!raw) { return ''; }
    var rec = null;
    try { rec = JSON.parse(raw); } catch (e) { rec = null; }
    if (!rec || !rec.h || !rec.exp || Number(rec.exp) < Date.now()) {
      return kv.delete(GEO_PREFIX + token).then(function () { return ''; }, function () { return ''; });
    }
    return String(rec.h);
  }).catch(function () { return ''; });
}

function geoNewSession(context, hash) {
  var kv = kvStore(context);
  if (!kv) { return Promise.resolve(''); }
  var token = newToken();
  var rec = JSON.stringify({ h: hash, exp: Date.now() + GEO_AGE * 1000 });
  return kv.put(GEO_PREFIX + token, rec, { expirationTtl: GEO_AGE }).then(function () { return token; }, function () { return ''; });
}

function dropGeo(context, token) {
  var kv = kvStore(context);
  if (!kv || !token) { return Promise.resolve(); }
  return kv.delete(GEO_PREFIX + token).catch(function () { });
}

/* إلغاء كل جلسات geo ما عدا التوكن اللي بنسلّمه دلوقتي. */
function geoDropAll(context, keep) {
  var kv = kvStore(context);
  if (!kv) { return Promise.resolve(); }
  return kv.list({ prefix: GEO_PREFIX }).then(function (out) {
    var keys = (out && out.keys) || [];
    return Promise.all(keys.map(function (one) {
      if (!one || one.name === GEO_PREFIX + keep) { return null; }
      return kv.delete(one.name).catch(function () { });
    }));
  }).catch(function () { });
}

function geoLogin(context, request) {
  return readJson(request).then(function (body) {
    if (body === null) { return json({ ok: false, error: 'bad_body' }, 400); }
    /* بنقبل code أو pass، عشان أي عميل خارجي يكتب اللي يريحه. */
    var code = String((body && (body.code || body.pass)) || '');
    if (!code) { return json({ ok: false, error: 'missing_code' }, 400); }
    if (code.length < 6 || code.length > 64) { return json({ ok: false, error: 'bad_code' }, 400); }
    return sha256hex(code).then(function (hash) {
      return fetch(ANALYTICS_WORKER + '/api/geo?t=' + encodeURIComponent(hash), { headers: { 'Accept': 'application/json' } })
        .then(function (res) {
          if (!res || !res.ok) { return json({ ok: false, error: 'bad_code' }, 403); }
          return geoNewSession(context, hash).then(function (token) {
            if (!token) { return json({ ok: false, error: 'session_unavailable' }, 503); }
            return json({ ok: true }, 200, {
              'Set-Cookie': cookieLine(GEO_COOKIE, token, GEO_PATH, GEO_AGE, 'Strict')
            });
          });
        }, function () { return json({ ok: false, error: 'upstream' }, 502); });
    });
  });
}

function geoPassChange(context, request) {
  var token = geoToken(request);
  if (!token) { return Promise.resolve(json({ ok: false, error: 'login_required' }, 401)); }
  return geoSession(context, token).then(function (hash) {
    if (!hash) {
      return json({ ok: false, error: 'login_required' }, 401,
        { 'Set-Cookie': clearLine(GEO_COOKIE, GEO_PATH, 'Strict') });
    }
    return readJson(request).then(function (body) {
      if (body === null) { return json({ ok: false, error: 'bad_body' }, 400); }
      var next = String((body && body.next) || '');
      if (next.length < 6 || next.length > 64) { return json({ ok: false, error: 'bad_next' }, 400); }
      /* الجزء الوحيد اللي لسه فيه سرّ في URL: عقد عامل التحليلات نفسه.
         الطلب ده بين السيرفر والعامل بس، مش من المتصفح، فما بيظهرش في
         تاريخ المتصفح ولا في التحليلات. إصلاحه محتاج تعديل العامل (هيدر أو
         جسم POST)، والعامل مش في المستودع ده. متوثّق كـBLOCKED في التقرير. */
      var target = ANALYTICS_WORKER + '/api/geo/pass?t=' + encodeURIComponent(hash) + '&next=' + encodeURIComponent(next);
      return fetch(target, { method: 'POST' }).then(function (res) {
        if (!res || !res.ok) { return json({ ok: false, error: 'bad_pass' }, 403); }
        return res.json().then(function (d) {
          if (!d || !d.ok) { return json({ ok: false, error: 'failed' }, 502); }
          var freshHash = String(d.t || '');
          if (!/^[a-f0-9]{64}$/.test(freshHash)) {
            /* العامل غيّر كلمة السر بس ما رجّعش هاش جديد: بنقفل كل الجلسات
               ونطلب دخول من جديد بدل ما نسيب جلسة قديمة شغالة. */
            return geoDropAll(context, '').then(function () {
              return json({ ok: true, reauth: true }, 200, { 'Set-Cookie': clearLine(GEO_COOKIE, GEO_PATH, 'Strict') });
            });
          }
          return geoNewSession(context, freshHash).then(function (fresh) {
            if (!fresh) { return json({ ok: false, error: 'session_unavailable' }, 503); }
            return geoDropAll(context, fresh).then(function () {
              return json({ ok: true }, 200, {
                'Set-Cookie': cookieLine(GEO_COOKIE, fresh, GEO_PATH, GEO_AGE, 'Strict')
              });
            });
          });
        }, function () { return json({ ok: false, error: 'bad_upstream' }, 502); });
      }, function () { return json({ ok: false, error: 'upstream' }, 502); });
    });
  });
}

/* ---------- تحميل التلاوة ----------

   الصوت بيتشغّل من موقع الشيخ (نطاق تاني)، والمتصفح ما بيحترمش خاصية download
   عبر النطاقات — بيفتحه في تاب جديد بدل ما ينزّله. فبنمرّره من هنا: نفس أصل
   الموقع، وترويسة Content-Disposition: attachment.

   الأمان: المدخل مفتاح تلاوة بس (حروف وأرقام وشرطة)، مش رابط. مفيش تمرير حرّ
   لأي عنوان، فالدالة دي مش بروكسي مفتوح. */

function analytics(request, url, endpoint) {
  var code = codeOf(request);
  if (!code) { return Promise.resolve(json({ ok: false, error: 'admin_required' }, 401)); }
  var days = url.searchParams.get('days') || '30';
  if (days !== '7' && days !== '30' && days !== '90') { days = '30'; }
  var target = ANALYTICS_WORKER + endpoint + '?days=' + days + '&k=' + encodeURIComponent(code);
  return fetch(target, { headers: { 'Accept': 'application/json' } }).then(function (res) { return relay(res); });
}

/* ---------- التوجيه ---------- */

/* توقيتات آيات التلاوة لتبويب المنشاوي.
   الصفحة ما تقدرش تجيبها من موقع الشيخ مباشرةً (ما فيش CORS هناك)، فبتتجاب
   هنا من نفس أصل الموقع. المدخلات أرقام بس (رقم التلاوة ورقم السورة)، فما فيش
   تمرير حرّ لأي رابط. */
function mnshTimings(url) {
  var rec = String(url.searchParams.get('rec') || '');
  var surah = String(url.searchParams.get('surah') || '');
  if (!/^[0-9]{1,2}$/.test(rec) || !/^[0-9]{1,3}$/.test(surah)) {
    return Promise.resolve(json({ ok: false, error: 'bad_params' }, 400));
  }
  var n = parseInt(surah, 10);
  if (n < 1 || n > 114) { return Promise.resolve(json({ ok: false, error: 'bad_surah' }, 400)); }
  var padded = ('00' + n).slice(-3);
  var target = 'https://www.alminshawi.com/data/timestamps/' + rec + '-' + padded + '.json';
  return fetch(target, { cf: { cacheTtl: 86400 } }).then(function (res) {
    if (!res || !res.ok) { return json({ ok: false, error: 'upstream_' + (res ? res.status : 'none') }, 502); }
    return res.text().then(function (body) {
      var data;
      try { data = JSON.parse(body); } catch (e) { return json({ ok: false, error: 'bad_json' }, 502); }
      return json({ ok: true, data: data }, 200, { 'Cache-Control': 'public, max-age=86400' });
    });
  });
}

export function onRequest(context) {
  var request = context.request;
  var url = new URL(request.url);
  var path = url.pathname.replace(/\/+$/, '');
  var method = request.method;
  var write = method === 'POST' || method === 'DELETE' || method === 'PUT' || method === 'PATCH';

  if (write && !sameOrigin(request, url)) {
    return json({ ok: false, error: 'bad_origin' }, 403);
  }

  var run;
  if (path === LESSONS_PATH && method === 'GET') { run = lessonsCatalog(request); }
  else if (path === LESSONS_PATH + '/session' && method === 'POST') { run = limited(context, 'lessons', LESSONS_RATE_MAX, function () { return lessonsLogin(request); }); }
  else if (path === LESSONS_PATH + '/session' && method === 'GET') {
    /* وجود الكوكي مش دليل صلاحية: التوكن ممكن يكون منتهي أو ملغي عند العامل.
       بنسأل العامل عن التوكن نفسه، وبنمسح الكوكي بس لما العامل يرفضه صراحةً
       (401/403). لو العامل واقع أو الشبكة اتقطعت، بنقول «مش عارفين» بدل ما
       نطرد المستخدم من غير سبب. */
    var lessonToken = cookieValue(request, LESSONS_COOKIE);
    if (!lessonToken) { return json({ ok: false }, 200); }
    run = upstream('/list', { 'X-Lesson-Session': lessonToken }).then(function (res) {
      if (res && res.ok) { return json({ ok: true }, 200); }
      if (res && (res.status === 401 || res.status === 403)) {
        return json({ ok: false }, 200, { 'Set-Cookie': clearLine(LESSONS_COOKIE, LESSONS_PATH) });
      }
      return json({ ok: false, unknown: true }, 200);
    }, function () {
      return json({ ok: false, unknown: true }, 200);
    });
  } else if (path === LESSONS_PATH + '/session' && method === 'DELETE') {
    return json({ ok: true }, 200, { 'Set-Cookie': clearLine(LESSONS_COOKIE, LESSONS_PATH) });
  } else if (path === ADMIN_PATH + '/session' && method === 'POST') { run = limited(context, 'admin', ADMIN_RATE_MAX, function () { return adminLogin(context, request); }); }
  else if (path === ADMIN_PATH + '/session' && method === 'GET') { run = adminSession(context, request); }
  else if (path === ADMIN_PATH + '/session' && method === 'DELETE') {
    /* الخروج بيمسح الجلسة من KV كمان، مش الكوكي بس */
    return dropSession(context, adminToken(request)).then(function () {
      return json({ ok: true }, 200, { 'Set-Cookie': clearLine(ADMIN_COOKIE, ADMIN_PATH, 'Strict') });
    });
  } else if (path === MNSH_TIMINGS_PATH && method === 'GET') { run = mnshTimings(url); }
  else if (path === ADMIN_PATH + '/lessons') { run = withAdmin(context, request, function () { return adminLessons(request, url); }); }
  else if (path === '/api/public-stats' && method === 'GET') { run = publicStats(context); }
  else if (path === GEO_PATH && method === 'GET') {
    var geoCookieToken = geoToken(request);
    if (!geoCookieToken) { return json({ ok: false, error: 'login_required' }, 401); }
    run = geoSession(context, geoCookieToken).then(function (geoHash) {
      if (!geoHash) {
        return json({ ok: false, error: 'login_required' }, 401,
          { 'Set-Cookie': clearLine(GEO_COOKIE, GEO_PATH, 'Strict') });
      }
      return geoRelay(geoHash);
    });
  }
  else if (path === GEO_PATH + '/session' && method === 'POST') {
    run = limited(context, 'geo-login', GEO_RATE_MAX, function () { return geoLogin(context, request); });
  }
  else if (path === GEO_PATH + '/session' && method === 'DELETE') {
    /* الخروج بيمسح سجل الجلسة من KV، مش الكوكي بس */
    return dropGeo(context, geoToken(request)).then(function () {
      return json({ ok: true }, 200, { 'Set-Cookie': clearLine(GEO_COOKIE, GEO_PATH, 'Strict') });
    });
  }
  else if (path === GEO_PATH + '/pass' && method === 'POST') {
    run = limited(context, 'geo-pass', GEO_PASS_RATE_MAX, function () { return geoPassChange(context, request); });
  }
  else if (path === '/api/audio' && (method === 'GET' || method === 'HEAD')) { run = audioProxy(request, url); }
  else if (path === '/api/track' && method === 'POST') { run = trackProxy(request); }
  else if (path === '/api/tilawa-download' && method === 'GET') { run = tilawaDownload(url); }
  else if (path === ADMIN_PATH + '/stats' && method === 'GET') { run = withAdmin(context, request, function () { return analytics(request, url, '/api/summary'); }); }
  else if (path === ADMIN_PATH + '/visitors' && method === 'GET') { run = withAdmin(context, request, function () { return analytics(request, url, '/api/visitors'); }); }
  else { return json({ ok: false, error: 'not_found' }, 404); }

  /* ما بنرجّعش نص الاستثناء للعميل: فيه مسارات وأسماء داخلية، والعميل مش
     محتاجها. التفصيل بيبقى في سجلات الدالة بس. */
  return Promise.resolve(run).catch(function () {
    return json({ ok: false, error: 'upstream' }, 502);
  });
}
