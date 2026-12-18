
(function () {
  'use strict';

  /* لوحة التحكم بتكلّم نفس نطاق الموقع (/api/admin)، والخادم هو اللي بيعرف
     الكود ويحطه في كوكي HttpOnly. الصفحة ما بتحتفظش بالكود ولا بتقراه. */
  var API = '/api/admin';
  var days = 30;

  var PAGE_LABELS = {
    '/': 'الرئيسية',
    '/index': 'الرئيسية',
    '/lessons': 'الدروس',
    '/quran': 'المصحف',
    '/kutub': 'الكتب',
    '/halia': 'الحلية',
    '/hadith': 'الحديث',
    '/qibla': 'القبلة',
    '/salah': 'الصلاة',
    '/seerah': 'السيرة',
    '/tawasul': 'التوسل',
    '/fiqh-ibadat': 'فقه العبادات',
    '/lingua': 'LINGUA AI',
    '/tarjama': 'الترجمة',
    '/he': 'الحديث اليومي'
  };
  var COURSES = { fiqh: 'الفقه الميسر', aqeeda: 'العقيدة' };

  function $(id) { return document.getElementById(id); }
  function pageLabel(p) { return PAGE_LABELS[p] || p || '—'; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function n(v) { return Number(v || 0).toLocaleString('en-US'); }
  function mb(bytes) {
    var b = Number(bytes || 0);
    if (!b) return '—';
    if (b < 1048576) return Math.max(1, Math.round(b / 1024)) + ' KB';
    return (b / 1048576).toFixed(1) + ' MB';
  }
  var TIME = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { timeZone: 'Africa/Cairo', hour: '2-digit', minute: '2-digit' });
  var DAYTIME = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { timeZone: 'Africa/Cairo', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  function hhmm(ts) { try { return TIME.format(new Date(ts)); } catch (e) { return ''; } }
  function dayTime(ts) { try { return DAYTIME.format(new Date(ts)); } catch (e) { return ''; } }

  /* ---------- البوابة ---------- */
  function unlock() {
    $('gate').hidden = true;
    $('app').hidden = false;
    loadStats();
  }
  function closePanel() {
    $('app').hidden = true;
    $('gate').hidden = false;
    $('code').value = '';
    $('gate-err').textContent = '';
    $('code').focus();
  }

  function lock() {
    /* الخروج بيمسح كوكي الجلسة عند الخادم؛ الصفحة نفسها ما عندها كود تمسحه.
       ولو الطلب ما وصلش، ما نقولش للمستخدم إنه خرج: الكوكي لسه شغالة. */
    fetch(API + '/session', { method: 'DELETE' })
      .then(function (res) { if (!res.ok) { throw new Error('http ' + res.status); } closePanel(); })
      .catch(function () { alert('مش عارفين نخرج من غير نت. جرّب تاني والنت شغال.'); });
  }
  $('lock').addEventListener('click', lock);

  /* الدخول: الكود بيروح للخادم مرة واحدة، وهو اللي بيتأكد منه ويحطّ الكوكي */
  function checkCode(candidate) {
    return fetch(API + '/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: String(candidate || '') })
    }).then(function (res) { return res.ok; })
      .catch(function () { return false; });
  }

  $('gate-form').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var candidate = ($('code').value || '').trim();
    var err = $('gate-err');
    err.textContent = '';
    if (!candidate) { err.textContent = 'اكتب الكود الأول.'; return; }
    $('gate-btn').disabled = true;
    $('gate-btn').textContent = 'بنتأكد…';
    checkCode(candidate).then(function (ok) {
      $('gate-btn').disabled = false;
      $('gate-btn').textContent = 'دخول';
      if (!ok) { err.textContent = 'الكود غلط، جرّب تاني.'; return; }
      $('code').value = '';
      unlock();
    });
  });

  /* ---------- التبويبات ---------- */
  var tabs = $('tabs').querySelectorAll('button');
  Array.prototype.forEach.call(tabs, function (btn) {
    btn.addEventListener('click', function () {
      Array.prototype.forEach.call(tabs, function (b) { b.classList.toggle('on', b === btn); });
      ['stats', 'visitors', 'lessons'].forEach(function (name) {
        $('tab-' + name).hidden = name !== btn.dataset.tab;
      });
      if (btn.dataset.tab === 'stats' && !$('stats-body').dataset.loaded) loadStats();
      if (btn.dataset.tab === 'visitors') {
        if (!$('visitors-body').dataset.loaded) loadVisitors();
        if (!$('geo-body').dataset.loaded) loadGeo();
      }
      if (btn.dataset.tab === 'lessons' && !$('lessons-body').dataset.loaded) loadLessons();
    });
  });

  var periods = $('periods').querySelectorAll('button');
  Array.prototype.forEach.call(periods, function (btn) {
    btn.addEventListener('click', function () {
      Array.prototype.forEach.call(periods, function (b) { b.classList.toggle('on', b === btn); });
      days = Number(btn.dataset.days) || 30;
      loadStats(true);
      loadVisitors(true);
    });
  });

  /* ---------- الأرقام ---------- */
  function loadStats(force) {
    var box = $('stats-body');
    if (!force) box.innerHTML = '<div class="loading">بنجيب الأرقام…</div>';
    fetch(API + '/stats?days=' + days, { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
      .then(function (s) {
        box.dataset.loaded = '1';
        var rowsPages = s.pages.length ? s.pages.map(function (p) {
          return '<tr><td>' + esc(pageLabel(p.page)) + '</td><td>' + n(p.views) + '</td><td>' + n(p.visitors) + '</td></tr>';
        }).join('') : '<tr><td colspan="3" class="empty">لا زيارات مسجّلة بعد.</td></tr>';
        var rowsLessons = s.lessons.length ? s.lessons.map(function (l) {
          return '<tr><td>' + esc(l.lesson) + '</td><td>' + esc(COURSES[l.course] || l.course || '—') + '</td><td>' + n(l.plays) + '</td><td>' + n(l.visitors) + '</td></tr>';
        }).join('') : '<tr><td colspan="4" class="empty">لم يُشغَّل أي درس بعد.</td></tr>';
        var rowsDays = s.daily.length ? s.daily.map(function (d) {
          return '<tr><td class="ltr">' + esc(d.day) + '</td><td>' + n(d.page_views) + '</td><td>' + n(d.audio_plays) + '</td></tr>';
        }).join('') : '<tr><td colspan="3" class="empty">لا بيانات بعد.</td></tr>';
        box.innerHTML =
          '<div class="cards">' +
            '<div class="card"><b>' + n(s.totals.page_views) + '</b><span>فتح صفحة</span></div>' +
            '<div class="card"><b>' + n(s.totals.unique_visitors) + '</b><span>زائر مختلف</span></div>' +
            '<div class="card"><b>' + n(s.totals.audio_plays) + '</b><span>تشغيل درس</span></div>' +
          '</div>' +
          '<h2>الصفحات الأكثر فتحًا</h2>' +
          '<table><thead><tr><th>الصفحة</th><th>مشاهدات</th><th>زوّار</th></tr></thead><tbody>' + rowsPages + '</tbody></table>' +
          '<h2>الدروس الأكثر تشغيلًا</h2>' +
          '<table><thead><tr><th>الدرس</th><th>الدورة</th><th>تشغيلات</th><th>زوّار</th></tr></thead><tbody>' + rowsLessons + '</tbody></table>' +
          '<h2>يومًا بيوم</h2>' +
          '<table><thead><tr><th>اليوم</th><th>مشاهدات</th><th>تشغيلات</th></tr></thead><tbody>' + rowsDays + '</tbody></table>';
      })
      .catch(function () {
        box.innerHTML = '<div class="loading">مش عارفين نجيب الأرقام دلوقتي. جرّب تحديث الصفحة.</div>';
      });
  }

  /* ---------- الزوّار ---------- */
  function loadVisitors(force) {
    var box = $('visitors-body');
    if (!force) box.innerHTML = '<div class="loading">بنجيب الزوّار…</div>';
    fetch(API + '/visitors?days=' + days, { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
      .then(function (data) {
        box.dataset.loaded = '1';
        if (!data.visitors.length) {
          box.innerHTML = '<div class="loading">مفيش زوّار مسجّلين في المدة دي.</div>';
          return;
        }
        var html = '<p class="sub">' + n(data.count) + ' زائر في آخر ' + days + ' يوم.</p>';
        data.visitors.forEach(function (v, i) {
          var trail = v.trail.map(function (e) {
            var what = e.t === 'play'
              ? '<span class="play">شغّل: ' + esc(e.l || 'درس') + (e.c ? ' · ' + esc(COURSES[e.c] || e.c) : '') + '</span>'
              : esc(pageLabel(e.p)) + '<span class="tag">صفحة</span>';
            return '<li><span class="t">' + esc(hhmm(e.ts)) + '</span><span class="p">' + what + '</span></li>';
          }).join('');
          html += '<details class="visitor">' +
            '<summary><div class="row1"><span class="who">زائر ' + (i + 1) + '</span><span class="when">آخر زيارة ' + esc(dayTime(v.last)) + '</span></div>' +
            '<div class="meta">' + n(v.pages) + ' صفحة · ' + n(v.plays) + ' تشغيل · أول زيارة ' + esc(dayTime(v.first)) + '</div></summary>' +
            '<ul class="trail">' + trail + '</ul>' +
          '</details>';
        });
        box.innerHTML = html;
      })
      .catch(function () {
        box.innerHTML = '<div class="loading">مش عارفين نجيب الزوّار دلوقتي. جرّب تحديث الصفحة.</div>';
      });
  }

  /* ---------- الدروس ---------- */
  function loadLessons() {
    var box = $('lessons-body');
    box.innerHTML = '<div class="loading">بنجيب الدروس…</div>';
    fetch(API + '/lessons', { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
      .then(function (data) {
        box.dataset.loaded = '1';
        if (!data.lessons.length) { box.innerHTML = '<div class="loading">مفيش دروس.</div>'; return; }
        box.innerHTML = data.lessons.map(function (l) {
          var del = l.fixed ? '' : '<button class="del" data-id="' + esc(l.id) + '">حذف</button>';
          return '<div class="lesson"><div class="body">' +
            '<div class="title">' + esc(l.title) + '</div>' +
            '<div class="meta">' + esc(COURSES[l.course] || l.course) + ' · الدرس ' + esc(l.number) +
              (l.duration ? ' · ' + esc(l.duration) : '') + ' · <span dir="ltr">' + mb(l.size) + '</span></div>' +
            '<div class="badges"><span class="badge' + (l.fixed ? '' : ' new') + '">' + (l.fixed ? 'أساسي' : 'مضاف') + '</span>' +
              '<span class="badge" dir="ltr">' + esc(l.id) + '</span></div>' +
            '</div>' + del + '</div>';
        }).join('');
        Array.prototype.forEach.call(box.querySelectorAll('.del'), function (btn) {
          btn.addEventListener('click', function () { removeLesson(btn.dataset.id, btn); });
        });
      })
      .catch(function () {
        box.innerHTML = '<div class="loading">مش عارفين نجيب الدروس دلوقتي. جرّب تحديث الصفحة.</div>';
      });
  }

  function removeLesson(id, btn) {
    if (!confirm('تحذف الدرس ' + id + '؟ الصوت هيتشال خلاص.')) return;
    btn.disabled = true;
    fetch(API + '/lessons?id=' + encodeURIComponent(id), { method: 'DELETE' })
      .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
      .then(function (res) {
        if (!res.ok || !res.d.ok) { alert((res.d && res.d.message) || 'مش عارفين نحذف الدرس.'); btn.disabled = false; return; }
        loadLessons();
      })
      .catch(function () { alert('مش عارفين نحذف الدرس دلوقتي.'); btn.disabled = false; });
  }

  $('add-form').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var file = $('l-file').files[0];
    var title = ($('l-title').value || '').trim();
    var course = $('l-course').value;
    var number = ($('l-number').value || '').trim();
    var duration = ($('l-duration').value || '').trim();
    var status = $('add-status');
    var bar = $('bar');
    var fill = bar.querySelector('i');
    status.className = 'status';

    if (!title) { status.textContent = 'اكتب عنوان الدرس.'; status.className = 'status bad'; return; }
    if (!file) { status.textContent = 'اختار ملف الصوت.'; status.className = 'status bad'; return; }
    if (file.size > 25 * 1024 * 1024) { status.textContent = 'الملف أكبر من ٢٥ ميجابايت. اضغط الصوت شوية أو قسّمه.'; status.className = 'status bad'; return; }
    if (duration && !/^\d{1,3}:[0-5]\d$/.test(duration)) { status.textContent = 'المدة لازم تكون بالشكل ده: 59:45'; status.className = 'status bad'; return; }

    var xhr = new XMLHttpRequest();
    xhr.open('POST', API + '/lessons');
    xhr.setRequestHeader('X-Lesson-Title', encodeURIComponent(title));
    xhr.setRequestHeader('X-Lesson-Course', course);
    if (number) xhr.setRequestHeader('X-Lesson-Number', number);
    if (duration) xhr.setRequestHeader('X-Lesson-Duration', duration);
    xhr.setRequestHeader('Content-Type', 'audio/mpeg');

    $('add-btn').disabled = true;
    bar.style.display = 'block';
    fill.style.width = '0%';
    status.textContent = 'بنرفع الملف…';

    xhr.upload.onprogress = function (e) {
      if (e.lengthComputable) fill.style.width = Math.round((e.loaded / e.total) * 100) + '%';
    };
    xhr.onload = function () {
      $('add-btn').disabled = false;
      var data = {};
      try { data = JSON.parse(xhr.responseText || '{}'); } catch (e) { data = {}; }
      if (xhr.status === 200 && data.ok) {
        fill.style.width = '100%';
        status.className = 'status ok';
        status.textContent = 'اتضاف: ' + data.lesson.title + ' — ' + (COURSES[data.lesson.course] || data.lesson.course) + ' · الدرس ' + data.lesson.number;
        $('l-title').value = '';
        $('l-number').value = '';
        $('l-duration').value = '';
        $('l-file').value = '';
        loadLessons();
        setTimeout(function () { bar.style.display = 'none'; }, 1200);
      } else {
        bar.style.display = 'none';
        status.className = 'status bad';
        status.textContent = (data && data.message) || ('مش عارفين نضيف الدرس (كود ' + xhr.status + ').');
      }
    };
    xhr.onerror = function () {
      $('add-btn').disabled = false;
      bar.style.display = 'none';
      status.className = 'status bad';
      status.textContent = 'الاتصال قطع. جرّب تاني.';
    };
    xhr.send(file);
  });

  /* ---------- المدن والبلاد ----------
     نفس مصدر /admin-geo ونفس الحماية: كوكي جلسة HttpOnly على /api/admin/geo.
     الصفحة ما بتشوفش كلمة السر ولا الهاش؛ الخادم هو اللي بيتحقق. */
  var GEO = API + '/geo';
  var GEO_COUNTRY = { EG:'مصر', SA:'السعودية', AE:'الإمارات', KW:'الكويت', QA:'قطر', BH:'البحرين', OM:'عمان', JO:'الأردن', LB:'لبنان', SY:'سوريا', PS:'فلسطين', IQ:'العراق', YE:'اليمن', SD:'السودان', LY:'ليبيا', TN:'تونس', DZ:'الجزائر', MA:'المغرب', US:'أمريكا', GB:'بريطانيا', DE:'ألمانيا', FR:'فرنسا', CA:'كندا', NL:'هولندا', SE:'السويد', TR:'تركيا', IN:'الهند', PK:'باكستان', ID:'إندونيسيا', MY:'ماليزيا', AU:'أستراليا' };
  var GEO_CITY = { 'Cairo':'القاهرة','Alexandria':'الإسكندرية','Giza':'الجيزة','Ismailia':'الإسماعيلية','Idku':'إدكو','Idkū':'إدكو','Damanhur':'دمنهور','Damanhūr':'دمنهور','Ad Dilinjat':'الدلنجات','Ad Dilinjāt':'الدلنجات','Tanta':'طنطا','Al Khusus':'الخصوص','Al Khuşūş':'الخصوص','Chicago':'شيكاغو','Des Moines':'دي موين','San Jose':'سان خوسيه','Ashburn':'أشبورن','New York':'نيويورك','London':'لندن','Frankfurt am Main':'فرانكفورت','Amsterdam':'أمستردام','Singapore':'سنغافورة' };
  var AR_DIGITS = ['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
  function ar(v) { return String(v).replace(/[0-9]/g, function (d) { return AR_DIGITS[+d]; }); }
  function ago(ts) {
    if (!ts) { return '—'; }
    var s = Math.max(0, Math.round((Date.now() - ts) / 1000));
    if (s < 60) { return 'الآن'; }
    if (s < 3600) { return 'قبل ' + ar(Math.round(s / 60)) + ' دقيقة'; }
    if (s < 86400) { return 'قبل ' + ar(Math.round(s / 3600)) + ' ساعة'; }
    return 'قبل ' + ar(Math.round(s / 86400)) + ' يوم';
  }
  function geoMsg(text, bad) {
    var m = $('geo-msg');
    m.textContent = text || '';
    m.hidden = !text;
    m.className = 'err' + (bad ? '' : ' ok');
  }
  function loadGeo(force) {
    var box = $('geo-body');
    if (force) { box.dataset.loaded = ''; }
    fetch(GEO, { cache: 'no-store', headers: { 'Accept': 'application/json' } })
      .then(function (r) { return r.json().then(function (d) { return { s: r.status, d: d }; }); })
      .then(function (res) {
        if (res.s === 401) {
          $('geo-form').hidden = false;
          box.innerHTML = '<div class="loading">محتاجة كلمة سر الإحصاءات، تكتبها مرة واحدة وبعدها بتفضل داخلة.</div>';
          return;
        }
        if (!res.d || !res.d.ok) {
          box.innerHTML = '<div class="loading">مش عارفين نجيب المدن دلوقتي. جرّب تحديث.</div>';
          return;
        }
        $('geo-form').hidden = true;
        box.dataset.loaded = '1';
        var rows = (res.d.cities || []).map(function (x) {
          var city = GEO_CITY[x.c] || x.c || '—';
          var country = GEO_COUNTRY[x.k] || x.k || '—';
          return '<tr><td>' + esc(city) + '</td><td>' + esc(country) + '</td><td class="ltr">' + ar(x.n) + '</td><td>' + esc(ago(x.last)) + '</td></tr>';
        }).join('');
        if (!rows) { rows = '<tr><td colspan="4" class="empty">مفيش أجهزة في آخر دقيقتين.</td></tr>'; }
        /* الأجهزة: رقم ثابت لكل اتصال (هاش العنوان، مش المتصفح)، ومكانه،
           وآخر ظهور، ونشط دلوقتي ولا لأ. */
        var devs = (res.d.devices || []).map(function (x) {
          var city = GEO_CITY[x.c] || x.c || '—';
          var country = GEO_COUNTRY[x.k] || x.k || '—';
          /* لو الزائر إدا موقعه للصلاة/القبلة، بنعرض اسم المكان اللي اتحدّد
             من إحداثيات مقرّبة. غير كده مدينة العنوان. */
          if (x.pl) { city = x.pl; country = ''; }
          var seen = x.active ? '<span class="on-now">نشط الآن</span>' : esc(ago(x.l));
          return '<tr><td class="ltr">#' + ar(x.n) + '</td><td>' + esc(city) + '</td><td>' + esc(country) + '</td><td>' + seen + '</td><td class="ltr">' + ar(x.pv) + '</td></tr>';
        }).join('');
        if (!devs) { devs = '<tr><td colspan="5" class="empty">مفيش أجهزة مسجّلة بعد.</td></tr>'; }
        box.innerHTML =
          '<div class="geo__nums">' +
            '<div class="geo__num"><b>' + ar(res.d.now) + '</b><span>يتصفحون الآن</span></div>' +
            '<div class="geo__num"><b>' + ar(res.d.visits) + '</b><span>إجمالي الزيارات</span></div>' +
            '<div class="geo__num"><b>' + ar((res.d.devices || []).length) + '</b><span>الأجهزة</span></div>' +
          '</div>' +
          '<button class="ghost" type="button" id="geo-refresh">تحديث</button>' +
          '<h3 class="geo__h">الأجهزة</h3>' +
          '<table><thead><tr><th>#</th><th>المدينة</th><th>البلد</th><th>آخر ظهور</th><th>زيارات</th></tr></thead><tbody>' + devs + '</tbody></table>' +
          '<h3 class="geo__h">المدن</h3>' +
          '<table><thead><tr><th>المدينة</th><th>البلد</th><th>أجهزة</th><th>آخر ظهور</th></tr></thead><tbody>' + rows + '</tbody></table>' +
          '<p class="geo__foot">الرقم بيتحسب من عنوان الاتصال (هاش على الخادم، والعنوان نفسه ما بيتخزّنش)، فمتصفحين على نفس الاتصال ليهم نفس الرقم. «نشط الآن» = ظهر في آخر دقيقتين، والنبضة كل ٤٥ ثانية والصفحة مفتوحة. المدينة تقدير من مزوّد الإنترنت، فممكن تطلع مدينة تانية أو مدينة المزوّد.</p>';
        $('geo-refresh').addEventListener('click', function () { loadGeo(true); });
      })
      .catch(function () {
        box.innerHTML = '<div class="loading">الاتصال قطع. جرّب تحديث الصفحة.</div>';
      });
  }
  $('geo-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var code = $('geo-code').value.trim();
    if (!code) { return; }
    geoMsg('بنفحص…', false);
    fetch(GEO + '/session', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: code })
    }).then(function (r) { return r.json().then(function (d) { return { s: r.status, d: d }; }); })
      .then(function (res) {
        if (res.d && res.d.ok) {
          $('geo-code').value = '';
          geoMsg('', false);
          loadGeo(true);
        } else {
          geoMsg('كلمة السر غلط.', true);
        }
      })
      .catch(function () { geoMsg('مشكلة في الشبكة.', true); });
  });

  /* ---------- البداية ---------- */
  /* النسخة القديمة كانت بتحفظ الكود في localStorage؛ بنمسحه دلوقتي */
  try { localStorage.removeItem('bn_admin_code'); } catch (e) { /* تجاهل */ }

  /* لو الكوكي لسه شغالة الصفحة بتفتح على طول، والخادم هو اللي بيتأكد */
  fetch(API + '/session', { cache: 'no-store' })
    .then(function (res) { if (res.ok) { unlock(); } else { $('code').focus(); } })
    .catch(function () { $('code').focus(); });
})();
