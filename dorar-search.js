/* بحث الموسوعة الحديثية (الدرر السنية) بجوار مكتبتنا المحلية.
   - النتائج تُعرض كما ترجع من الخدمة: المتن، وحكم المحدث معه، والراوي والمحدث
     والمصدر، ورابط الحديث في الدرر السنية ظاهرًا وقابلًا للنقر (شروطهم، المادة ١ و٢).
   - لا يُخزَّن شيء من النتائج: لا في المتصفح ولا في الملفات.
   - الحديث الموجود أصلًا في مكتبتنا لا يُعرض مرتين: يظهر سطر يقول إنه موجود
     هنا، وزرّ يفتحه في المكتبة المحلية. */
(function () {
  'use strict';

  var CFG = window.DORAR_SEARCH || {};
  var I18N = window.I18N;
  var LIST = window.HE_LIST || [];

  function T(k, p) { return I18N ? I18N.t(k, p) : k; }
  function fmt(n) { return I18N ? I18N.num(n) : String(n); }

  var sw = document.getElementById('src-switch');
  var paneLocal = document.getElementById('pane-local');
  var paneDorar = document.getElementById('pane-dorar');
  if (!sw || !paneLocal || !paneDorar) { return; }

  /* ---------- هل الخدمة موصولة؟ ---------- */
  var DEV = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || location.protocol === 'file:';
  var devToken = '';
  if (DEV) { try { devToken = window.localStorage.getItem('dorar.dev.token') || ''; } catch (e) { devToken = ''; } }
  var BASE = String(CFG.proxy || '').replace(/\/+$/, '');
  var LIVE = !!BASE || (DEV && !!devToken);

  if (!LIVE && !CFG.showWhenInactive) {
    sw.hidden = true;
    paneDorar.hidden = true;
    return;
  }
  sw.hidden = false;

  var formEl = document.getElementById('dorar-form');
  var qEl = document.getElementById('dorar-q');
  var degreeEl = document.getElementById('dorar-degree');
  var matchEl = document.getElementById('dorar-match');
  var countEl = document.getElementById('dorar-count');
  var listEl = document.getElementById('dorar-list');
  var noteEl = document.getElementById('dorar-note');

  /* ---------- التبويبان ---------- */
  var tabs = sw.querySelectorAll('[data-src]');

  function show(src) {
    var isDorar = src === 'dorar';
    paneLocal.hidden = isDorar;
    paneDorar.hidden = !isDorar;
    for (var i = 0; i < tabs.length; i++) {
      var on = tabs[i].getAttribute('data-src') === src;
      tabs[i].setAttribute('aria-selected', on ? 'true' : 'false');
      tabs[i].setAttribute('tabindex', on ? '0' : '-1');
    }
    if (isDorar) {
      if (!noteEl.getAttribute('data-set')) {
        note(LIVE
          ? 'النتائج من موسوعة الدرر السنية كما هي، والحكم كما ورد فيها.'
          : 'الخدمة لسه محتاجة توكن. لحد ما يوصل، ابحث على موقع الدرر السنية من الرابط تحت.');
      }
      try { qEl.focus({ preventScroll: true }); } catch (e) { qEl.focus(); }
    }
  }

  for (var i = 0; i < tabs.length; i++) {
    tabs[i].addEventListener('click', function () { show(this.getAttribute('data-src')); });
    tabs[i].addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        show(this.getAttribute('data-src') === 'dorar' ? 'local' : 'dorar');
      }
    });
  }

  /* ---------- رسائل ---------- */
  function note(msg, kind) {
    if (!msg) { noteEl.hidden = true; noteEl.textContent = ''; noteEl.removeAttribute('data-set'); return; }
    noteEl.hidden = false;
    noteEl.textContent = msg;
    noteEl.className = 'dorar__note' + (kind ? ' dorar__note--' + kind : '');
    noteEl.setAttribute('data-set', '1');
  }
  function setCount(msg) { countEl.textContent = msg || ''; }

  /* ---------- تنظيف النصّ القادم ---------- */
  function clean(s) {
    s = String(s == null ? '' : s);
    s = s.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]*>/g, '');
    s = s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<')
         .replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
    return s.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  }

  /* ---------- تطبيع للبحث والمقارنة (مثل مكتبتنا) ---------- */
  var DIAC = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u200e\u200f]/;

  function normalize(s) {
    return String(s)
      .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u200e\u200f]/g, '')
      .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
      .replace(/\u0649/g, '\u064A')
      .replace(/\u0629/g, '\u0647')
      .replace(/[\u0624\u0626\u0621]/g, '')
      .replace(/[^\u0621-\u064A0-9a-zA-Z ]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /* ---------- تمييز كلمات البحث داخل المتن ---------- */
  function foldCh(ch) {
    if (ch === '\u0623' || ch === '\u0625' || ch === '\u0622' || ch === '\u0671') { return '\u0627'; }
    if (ch === '\u0649') { return '\u064A'; }
    if (ch === '\u0629') { return '\u0647'; }
    if (ch === '\u0624') { return '\u0648'; }
    if (ch === '\u0626') { return '\u064A'; }
    return ch;
  }
  function folded(s) {
    var out = '', map = [];
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      if (DIAC.test(ch)) { continue; }
      out += foldCh(ch);
      map.push(i);
    }
    return { s: out, map: map };
  }

  function paintText(text, words) {
    var frag = document.createDocumentFragment();
    var sm = folded(text), low = sm.s, ranges = [];
    for (var w = 0; w < words.length; w++) {
      var nd = folded(words[w]).s;
      if (nd.length < 2) { continue; }
      var at = low.indexOf(nd), guard = 0;
      while (at >= 0 && guard++ < 30) {
        ranges.push([at, at + nd.length]);
        at = low.indexOf(nd, at + nd.length);
      }
    }
    if (!ranges.length) { frag.appendChild(document.createTextNode(text)); return frag; }
    ranges.sort(function (a, b) { return a[0] - b[0]; });
    var merged = [ranges[0]];
    for (var r = 1; r < ranges.length; r++) {
      var last = merged[merged.length - 1];
      if (ranges[r][0] <= last[1]) { last[1] = Math.max(last[1], ranges[r][1]); }
      else { merged.push(ranges[r]); }
    }
    var cur = 0;
    for (var m = 0; m < merged.length; m++) {
      var a = merged[m][0], b = merged[m][1];
      var oa = sm.map[a];
      var ob = b < sm.map.length ? sm.map[b] : text.length;
      while (ob < text.length && DIAC.test(text.charAt(ob))) { ob++; }
      if (oa > cur) { frag.appendChild(document.createTextNode(text.slice(cur, oa))); }
      var mk = document.createElement('mark');
      mk.className = 'dorar__mark';
      mk.textContent = text.slice(oa, ob);
      frag.appendChild(mk);
      cur = ob;
    }
    if (cur < text.length) { frag.appendChild(document.createTextNode(text.slice(cur))); }
    return frag;
  }

  /* ---------- كشف التكرار مع مكتبتنا ---------- */
  var INDEX = null;
  var STOP = {};
  (function () {
    var s = 'الله رسول النبي صلى عليه وسلم قال عن أن إن الذي هذا هذه من في على إلى ما لا هو هي ثم كان قد ولا وما وهو';
    var w = s.split(' ');
    for (var i = 0; i < w.length; i++) { STOP[normalize(w[i])] = 1; }
  })();

  function buildIndex() {
    if (INDEX) { return INDEX; }
    INDEX = [];
    for (var i = 0; i < LIST.length; i++) {
      var n = normalize(LIST[i][1] || '');
      if (!n) { continue; }
      INDEX.push({ i: i, n: n, w: n.split(' ') });
    }
    return INDEX;
  }

  function findDup(text) {
    var idx = buildIndex();
    var dn = normalize(text);
    var dw = dn.split(' ');
    if (dw.length < 4 || !idx.length) { return null; }
    var dset = {};
    for (var k = 0; k < dw.length; k++) { dset[dw[k]] = 1; }

    for (var j = 0; j < idx.length; j++) {
      var lw = idx[j].w;
      if (lw.length < 4) { continue; }

      /* نافذة من خمس كلمات من عنوان المكتبة، متتالية في متن الدرر */
      var win = 5, hit = false;
      if (lw.length >= win) {
        var step = Math.max(1, Math.floor((lw.length - win) / 3));
        for (var s = 0; s + win <= lw.length && s <= win * 2; s += step) {
          if (dn.indexOf(lw.slice(s, s + win).join(' ')) >= 0) { hit = true; break; }
        }
      }
      if (hit) { return LIST[idx[j].i]; }

      /* وإلا: نسبة كلمات العنوان المميّزة الموجودة في المتن */
      var seen = {}, total = 0, common = 0;
      for (var t = 0; t < lw.length; t++) {
        var word = lw[t];
        if (word.length < 3 || STOP[word] || seen[word]) { continue; }
        seen[word] = 1;
        total++;
        if (dset[word]) { common++; }
      }
      if (total >= 5 && common / total >= 0.8) { return LIST[idx[j].i]; }
    }
    return null;
  }

  /* ---------- طلب الخدمة ---------- */
  var st = { q: '', degree: '', match: 'all', id: 0, ctrl: null, busy: false, last: 0 };

  function endpoint(q) {
    var p = [];
    p.push('q=' + encodeURIComponent(q.slice(0, 200)));
    p.push('limit=' + Math.max(1, Math.min(20, Number(CFG.limit) || 20)));
    p.push('match=' + encodeURIComponent(st.match || 'all'));
    p.push('in=hadith');
    p.push('highlight=0');
    if (st.degree) { p.push('degree=' + encodeURIComponent(st.degree)); }
    var root = BASE || 'https://dorar.net/api/v1';
    return root + '/hadith/search?' + p.join('&');
  }

  function errMsg(code, status) {
    if (code === 'token_missing' || code === 'token_invalid' || status === 401) {
      return 'الخدمة محتاجة توكن صالح، أو أن الوسيط لسه ما اظبطش.';
    }
    if (code === 'client_disabled' || code === 'encyclopedia_not_allowed' || status === 403) {
      return 'الحساب موقوف، أو لا يملك صلاحية الموسوعة الحديثية.';
    }
    if (code === 'invalid_request' || status === 422) {
      return 'الطلب غير صالح: جرّب كلمة أقصر، أو من غير رموز.';
    }
    if (code === 'rate_limit_exceeded' || status === 429) {
      return 'تجاوزنا حد الطلبات (٦٠ في الدقيقة). استنى دقيقة وجرّب تاني.';
    }
    if (code === 'service_unavailable' || code === 'search_unavailable' || status === 503) {
      return 'خدمة البحث متوقفة مؤقتًا عند الدرر السنية. جرّب بعد شوي.';
    }
    return 'تعذّر جلب النتائج. جرّب تاني.';
  }

  function busy(on) {
    st.busy = on;
    var go = formEl.querySelector('.dorar__go');
    if (go) { go.disabled = on; }
    formEl.setAttribute('aria-busy', on ? 'true' : 'false');
  }

  function run() {
    var q = String(qEl.value || '').replace(/\s+/g, ' ').trim();
    st.q = q;
    st.degree = degreeEl.value;
    st.match = matchEl.value;

    if (q.length < 2) {
      setCount('');
      listEl.textContent = '';
      note('اكتب كلمتين على الأقل.');
      return;
    }
    note(LIVE ? 'النتائج من موسوعة الدرر السنية كما هي، والحكم كما ورد فيها.' : '');

    if (!LIVE) {
      setCount('');
      listEl.textContent = '';
      note('الخدمة لسه محتاجة توكن. ابحث دلوقتي على موقع الدرر السنية من الرابط تحت.');
      return;
    }

    if (st.ctrl) { try { st.ctrl.abort(); } catch (e) { } }
    st.ctrl = ('AbortController' in window) ? new AbortController() : null;
    var id = ++st.id;
    var gap = Math.max(0, 900 - (Date.now() - st.last));
    st.last = Date.now() + gap;

    busy(true);
    listEl.textContent = '';
    setCount(T('جارٍ البحث…'));

    var hdr = { 'Accept': 'application/json' };
    if (!BASE && devToken) { hdr['Authorization'] = 'Bearer ' + devToken; }

    var to = setTimeout(function () { if (st.ctrl) { try { st.ctrl.abort(); } catch (e) { } } }, 15000);

    setTimeout(function () {
      if (id !== st.id) { clearTimeout(to); return; }
      fetch(endpoint(q), {
        method: 'GET',
        headers: hdr,
        mode: 'cors',
        credentials: 'omit',
        signal: st.ctrl ? st.ctrl.signal : undefined
      }).then(function (r) {
        return r.json().catch(function () { return null; }).then(function (body) {
          return { ok: r.ok, status: r.status, body: body };
        });
      }).then(function (res) {
        clearTimeout(to);
        if (id !== st.id) { return; }
        busy(false);
        if (!res.ok) {
          var code = res.body && res.body.error ? res.body.error.code : '';
          setCount('');
          note(errMsg(code, res.status), 'err');
          return;
        }
        var data = (res.body && res.body.data) || [];
        render(data, q);
      }).catch(function (err) {
        clearTimeout(to);
        if (id !== st.id) { return; }
        busy(false);
        if (err && err.name === 'AbortError') { return; }
        setCount('');
        note('تعذّر الوصول للخدمة. بص على الاتصال وجرّب تاني.', 'err');
      });
    }, gap);
  }

  /* ---------- العرض ---------- */
  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) { e.className = cls; }
    if (txt != null) { e.textContent = txt; }
    return e;
  }

  function dorarLink(url, label) {
    var a = el('a', 'he__link', label || T('صفحة الحديث في الدرر السنية'));
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    return a;
  }

  function credit() {
    var p = el('p', 'he__credit', 'المصدر: الموسوعة الحديثية — مؤسسة الدرر السنية (dorar.net)');
    return p;
  }

  function linkList(rec, firstLabel, nextLabel) {
    var box = el('div', 'dorar__links');
    var urls = (rec.urls && rec.urls.length) ? rec.urls : (rec.url ? [rec.url] : []);
    for (var i = 0; i < urls.length; i++) {
      box.appendChild(dorarLink(urls[i], i === 0 ? firstLabel : nextLabel.replace('{n}', fmt(i + 1))));
    }
    return box;
  }

  /* سطر حكم: الدرجة كما رجعت، ومعها محدّثها ومصدرها ورقمها وراويها ورابطها */
  function gradeRow(item) {
    var row = el('div', 'dorar__grade-row');
    row.appendChild(el('span', 'hcard__grade', item.grade));

    var bits = [];
    if (item.muhaddith) { bits.push(T('المحدث') + ': ' + clean(item.muhaddith)); }
    var src = clean(item.source);
    if (item.page_or_number) { src += (src ? ' ' : '') + clean(item.page_or_number); }
    if (src) { bits.push(src); }
    if (item.narrator) { bits.push(T('الراوي') + ': ' + clean(item.narrator)); }
    if (bits.length) {
      var m = el('span', 'dorar__gmeta', bits.join(' · '));
      m.dir = 'rtl'; m.lang = 'ar';
      row.appendChild(m);
    }

    row.appendChild(linkList(item, T('صفحته في الدرر السنية'), T('صفحة الجزء {n}')));
    return row;
  }

  function grades(rows) {
    var box = el('div', 'dorar__grades');
    if (rows.length > 1) {
      box.appendChild(el('p', 'dorar__gh', T('الحكم في الموسوعة') + ' (' + fmt(rows.length) + ')'));
    }
    for (var i = 0; i < rows.length; i++) { box.appendChild(gradeRow(rows[i])); }
    return box;
  }

  function card(group, words) {
    var art = el('article', 'hcard dorar__card');
    var body = el('p', 'hcard__text');
    body.dir = 'rtl'; body.lang = 'ar';
    body.appendChild(paintText(group.text, words));
    art.appendChild(body);
    art.appendChild(grades(group.rows));
    art.appendChild(credit());
    return art;
  }

  function dupCard(local, group) {
    var art = el('article', 'hcard dorar__card dorar__card--dup');
    var head = el('p', 'dorar__duphead');
    head.appendChild(el('span', 'hcard__tag hcard__tag--ref', T('موجود في مكتبتنا')));
    head.appendChild(el('span', 'dorar__dupnote', T('ما تكرّر هنا.')));
    art.appendChild(head);

    var t = el('p', 'dorar__duptitle', local[1]);
    t.dir = 'rtl'; t.lang = 'ar';
    art.appendChild(t);

    art.appendChild(grades(group.rows));

    var acts = el('div', 'dorar__dupacts');
    var b = el('button', 'ghost', T('افتحه في مكتبتنا'));
    b.type = 'button';
    b.addEventListener('click', function () { openLocal(local); });
    acts.appendChild(b);
    art.appendChild(acts);
    return art;
  }

  /* الخطوة الأولى: الحديث الواحد قد يرد في الموسوعة على أجزاء: نفس الراوي،
     ونفس المحدث، ونفس المصدر ورقم الحديث، ونفس الحكم. تُضمّ أجزاؤه في متن
     واحد بترتيب ورودها، ويبقى رابط كل جزء ظاهرًا. وما اختلف في حكمه أو
     محدّثه لا يُضمّ. */
  function collapseParts(data) {
    var out = [], byKey = {};
    for (var i = 0; i < data.length; i++) {
      var rec = data[i] || {};
      var text = clean(rec.text);
      var grade = clean(rec.grade);
      /* لا يُعرض متن بلا حكم: شرط المادة ٢ من اتفاقيتهم */
      if (!text || !grade) { continue; }
      var ref = clean(rec.page_or_number);
      var key = ref
        ? [normalize(rec.narrator || ''), normalize(rec.muhaddith || ''),
           normalize(rec.source || ''), normalize(ref), normalize(grade)].join('|')
        : '';
      if (key && byKey[key]) {
        var g = byKey[key];
        g.parts.push(text);
        if (rec.url && g.urls.indexOf(rec.url) < 0) { g.urls.push(rec.url); }
        continue;
      }
      var item = {
        narrator: rec.narrator, muhaddith: rec.muhaddith, source: rec.source,
        page_or_number: rec.page_or_number, grade: grade,
        parts: [text], text: text, urls: rec.url ? [rec.url] : []
      };
      if (key) { byKey[key] = item; }
      out.push(item);
    }
    for (var j = 0; j < out.length; j++) { out[j].text = out[j].parts.join(' '); }
    return out;
  }

  /* الخطوة الثانية: بطاقة واحدة لكل متن. المتن نفسه بحكمين أو ثلاثة يصير
     بطاقة واحدة تحته كل أحكامه، كل حكم بسنده ورابطه. وما اختلف متنه يبقى
     بطاقة مستقلة. والرواية التي متنها نفس المتن مقطوعًا في نفس الموضع
     تُعدّ المتن نفسه، فتُضمّ أحكامها إلى البطاقة الأطول. */
  function groupByMatn(items) {
    var byKey = {}, out = [];
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var key = normalize(it.text);
      if (!key) { continue; }
      if (byKey[key]) { byKey[key].rows.push(it); continue; }
      var g = { text: it.text, n: key, rows: [it] };
      byKey[key] = g;
      out.push(g);
    }

    /* الرواية الأقصر التي هي بادئة حرفية للرواية الأطول: متن واحد، لا اثنان */
    var byLen = out.slice().sort(function (a, b) { return b.n.length - a.n.length; });
    for (var s = 0; s < byLen.length; s++) {
      var short = byLen[s];
      if (short.dead || short.n.length < 40) { continue; }
      for (var l = 0; l < s; l++) {
        var long = byLen[l];
        if (long.dead) { continue; }
        if (long.n.indexOf(short.n) === 0) {
          for (var r = 0; r < short.rows.length; r++) { long.rows.push(short.rows[r]); }
          short.dead = true;
          break;
        }
      }
    }
    var kept = [];
    for (var k = 0; k < out.length; k++) { if (!out[k].dead) { kept.push(out[k]); } }
    return kept;
  }

  function render(data, q) {
    listEl.textContent = '';
    var words = normalize(q).split(' ').filter(function (w) { return w.length > 1; });
    var shown = 0, dupes = 0, gradings = 0;
    var frag = document.createDocumentFragment();
    var groups = groupByMatn(collapseParts(data));

    for (var i = 0; i < groups.length; i++) {
      var g = groups[i];
      gradings += g.rows.length;
      /* المطابقة مع مكتبتنا تجري على المتن بعد ضمّ أجزائه */
      var local = findDup(g.text);
      if (local) {
        frag.appendChild(dupCard(local, g));
        dupes++;
      } else {
        frag.appendChild(card(g, words));
        shown++;
      }
    }

    listEl.appendChild(frag);

    if (!shown && !dupes) {
      setCount(T('مفيش نتائج.'));
      return;
    }
    var msg = T('{n} نتيجة من الموسوعة الحديثية', { n: fmt(shown) });
    if (gradings > shown + dupes) { msg += ' · ' + T('{n} حكمًا', { n: fmt(gradings) }); }
    if (dupes) { msg += ' · ' + T('منها {n} موجودة في مكتبتنا', { n: fmt(dupes) }); }
    setCount(msg);

    var open = document.getElementById('dorar-open');
    if (open && q) {
      open.href = 'https://dorar.net/hadith/search?q=' + encodeURIComponent(q.slice(0, 200));
    }
  }

  /* ---------- فتح الحديث في مكتبتنا ---------- */
  function openLocal(local) {
    show('local');
    var q = document.getElementById('lib-q');
    if (!q) { return; }
    var raw = String(local[1] || '').replace(/\s+/g, ' ').trim();
    var phrase = normalize(raw).split(' ').slice(0, 5).join(' ');
    q.value = raw.split(' ').slice(0, 5).join(' ') || raw;
    q.dispatchEvent(new Event('input', { bubbles: true }));
    setTimeout(function () {
      var heads = document.querySelectorAll('#lib-list .he__head');
      for (var i = 0; i < heads.length; i++) {
        var t = heads[i].querySelector('.he__title');
        var txt = t ? normalize(t.textContent || '') : '';
        if (phrase && txt.indexOf(phrase) === 0) { heads[i].click(); break; }
      }
      try { paneLocal.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { paneLocal.scrollIntoView(); }
    }, 650);
  }

  /* ---------- ربط ---------- */
  formEl.addEventListener('submit', function (e) { e.preventDefault(); run(); });
  if (degreeEl) { degreeEl.addEventListener('change', function () { if (st.q) { run(); } }); }
  if (matchEl) { matchEl.addEventListener('change', function () { if (st.q) { run(); } }); }

  /* رابط فتح البحث على موقعهم، يحمل آخر كلمة بحث */
  var openLink = document.getElementById('dorar-open');
  if (openLink) {
    openLink.href = 'https://dorar.net/hadith/search';
    openLink.addEventListener('click', function () {
      var q = String(qEl.value || '').trim();
      if (q) { openLink.href = 'https://dorar.net/hadith/search?q=' + encodeURIComponent(q.slice(0, 200)); }
    });
  }

  /* إن خلت مكتبتنا من نتيجة، نعرض طريقًا للبحث في الموسوعة */
  var hint = document.getElementById('lib-dorar-hint');
  var libCount = document.getElementById('lib-count');
  if (hint && libCount && 'MutationObserver' in window) {
    var mo = new MutationObserver(function () {
      var txt = libCount.textContent || '';
      var ascii = txt.replace(/[\u0660-\u0669]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); });
      var zero = /^0\b/.test(ascii.trim());
      var q = document.getElementById('lib-q');
      hint.hidden = !(zero && q && q.value.trim().length >= 2);
    });
    mo.observe(libCount, { childList: true, characterData: true, subtree: true });
    if (hint.addEventListener) {
      hint.addEventListener('click', function (e) {
        e.preventDefault();
        var q = document.getElementById('lib-q');
        show('dorar');
        if (q) { qEl.value = q.value; }
        run();
      });
    }
  }

  show('local');
})();
