(function () {
  'use strict';
  var AR = ['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
  function ar(n) { return String(n).replace(/[0-9]/g, function (d) { return AR[+d]; }); }
  var COUNTRY = { EG:'مصر', SA:'السعودية', AE:'الإمارات', KW:'الكويت', QA:'قطر', BH:'البحرين', OM:'عمان', JO:'الأردن', LB:'لبنان', SY:'سوريا', PS:'فلسطين', IQ:'العراق', YE:'اليمن', SD:'السودان', LY:'ليبيا', TN:'تونس', DZ:'الجزائر', MA:'المغرب', US:'أمريكا', GB:'بريطانيا', DE:'ألمانيا', FR:'فرنسا', CA:'كندا', NL:'هولندا', SE:'السويد', TR:'تركيا', IN:'الهند', PK:'باكستان', ID:'إندونيسيا', MY:'ماليزيا', AU:'أستراليا' };
  var CITY = { 'Cairo':'القاهرة','Alexandria':'الإسكندرية','Giza':'الجيزة','Ismailia':'الإسماعيلية','Idku':'إدكو','Idkū':'إدكو','Damanhur':'دمنهور','Damanhūr':'دمنهور','Ad Dilinjat':'الدلنجات','Ad Dilinjāt':'الدلنجات','Tanta':'طنطا','Al Khusus':'الخصوص','Al Khuşūş':'الخصوص','Chicago':'شيكاغو','Des Moines':'دي موين','San Jose':'سان خوسيه','Ashburn':'أشبورن','New York':'نيويورك','London':'لندن','Frankfurt am Main':'فرانكفورت','Amsterdam':'أمستردام','Singapore':'سنغافورة' };

  var el = {
    login: document.getElementById('login'), loginForm: document.getElementById('login-form'),
    code: document.getElementById('code'), loginMsg: document.getElementById('login-msg'),
    dash: document.getElementById('dash'), now: document.getElementById('n-now'), visits: document.getElementById('n-visits'),
    body: document.getElementById('geo-body'), dashMsg: document.getElementById('dash-msg'),
    refresh: document.getElementById('refresh'), logout: document.getElementById('logout'),
    passForm: document.getElementById('pass-form'), next: document.getElementById('next'), passMsg: document.getElementById('pass-msg')
  };

  function say(node, text, ok) { node.textContent = text || ''; node.className = 'msg' + (ok ? ' ok' : ''); }
  function ago(ts) {
    if (!ts) { return '—'; }
    var s = Math.max(0, Math.round((Date.now() - ts) / 1000));
    if (s < 60) { return 'الآن'; }
    if (s < 3600) { return 'قبل ' + ar(Math.round(s / 60)) + ' دقيقة'; }
    if (s < 86400) { return 'قبل ' + ar(Math.round(s / 3600)) + ' ساعة'; }
    return 'قبل ' + ar(Math.round(s / 86400)) + ' يوم';
  }

  function load() {
    el.dashMsg.textContent = 'بنقرا…';
    return fetch('/api/admin/geo', { headers: { 'Accept': 'application/json' }, cache: 'no-store' })
      .then(function (r) { return r.json().then(function (d) { return { s: r.status, d: d }; }); })
      .then(function (res) {
        if (res.s === 401) { showLogin(); return; }
        if (!res.d || !res.d.ok) { say(el.dashMsg, 'تعذّر القراءة. جرّب تحديث.'); return; }
        el.login.hidden = true; el.dash.hidden = false;
        el.now.textContent = ar(res.d.now);
        el.visits.textContent = ar(res.d.visits);
        say(el.dashMsg, 'آخر تحديث: ' + new Date().toLocaleTimeString('ar-EG'), true);
        var rows = (res.d.cities || []).map(function (x) {
          var city = CITY[x.c] || x.c || '—';
          var country = COUNTRY[x.k] || x.k || '—';
          return '<tr><td>' + city + '</td><td>' + country + '</td><td class="n">' + ar(x.n) + '</td><td>' + ago(x.last) + '</td></tr>';
        });
        el.body.innerHTML = rows.length ? rows.join('') : '<tr><td colspan="4" style="color:#7d8ea0">مفيش زوار في آخر ٥ دقايق.</td></tr>';
      })
      .catch(function () { say(el.dashMsg, 'مشكلة في الشبكة.'); });
  }

  function showLogin() { el.login.hidden = false; el.dash.hidden = true; }

  el.loginForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var code = el.code.value.trim();
    if (!code) { return; }
    say(el.loginMsg, 'بنفحص…', true);
    fetch('/api/admin/geo/session', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: code })
    }).then(function (r) { return r.json().then(function (d) { return { s: r.status, d: d }; }); })
      .then(function (res) {
        if (res.d && res.d.ok) { el.code.value = ''; say(el.loginMsg, ''); load(); }
        else { say(el.loginMsg, 'كلمة السر غلط.'); }
      })
      .catch(function () { say(el.loginMsg, 'مشكلة في الشبكة.'); });
  });

  el.refresh.addEventListener('click', load);

  el.logout.addEventListener('click', function () {
    fetch('/api/admin/geo/session', { method: 'DELETE' }).then(function () { showLogin(); });
  });

  el.passForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var next = el.next.value.trim();
    if (next.length < 6) { say(el.passMsg, '٦ حروف على الأقل.'); return; }
    say(el.passMsg, 'بنحفظ…', true);
    fetch('/api/admin/geo/pass', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ next: next })
    }).then(function (r) { return r.json().then(function (d) { return { s: r.status, d: d }; }); })
      .then(function (res) {
        if (res.d && res.d.ok) { el.next.value = ''; say(el.passMsg, 'اتغيّرت.', true); }
        else { say(el.passMsg, 'مش اتحفظت. جرّب تاني.'); }
      })
      .catch(function () { say(el.passMsg, 'مشكلة في الشبكة.'); });
  });

  load();
})();
