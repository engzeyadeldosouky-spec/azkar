
'use strict';

/* ================== اللغات ================== */
/* [كود جوجل, الاسم بالعربي, كود النطق] */
var LANGS = [
  ['ar','عربي','ar-SA'], ['en','إنجليزي','en-US'], ['fr','فرنسي','fr-FR'],
  ['de','ألماني','de-DE'], ['es','إسباني','es-ES'], ['it','إيطالي','it-IT'],
  ['pt','برتغالي','pt-PT'], ['ru','روسي','ru-RU'], ['tr','تركي','tr-TR'],
  ['ur','أردو','ur-PK'], ['fa','فارسي','fa-IR'], ['hi','هندي','hi-IN'],
  ['id','إندونيسي','id-ID'], ['ms','ماليزي','ms-MY'], ['zh-CN','صيني','zh-CN'],
  ['ja','ياباني','ja-JP'], ['ko','كوري','ko-KR'], ['he','عبري','he-IL'],
  ['nl','هولندي','nl-NL'], ['pl','بولندي','pl-PL'], ['uk','أوكراني','uk-UA'],
  ['ro','روماني','ro-RO'], ['el','يوناني','el-GR'], ['sv','سويدي','sv-SE'],
  ['da','دنماركي','da-DK'], ['no','نرويجي','nb-NO'], ['fi','فنلندي','fi-FI'],
  ['cs','تشيكي','cs-CZ'], ['hu','هنغاري','hu-HU'], ['bg','بلغاري','bg-BG'],
  ['sr','صربي','sr-RS'], ['sk','سلوفاكي','sk-SK'], ['sw','سواحيلي','sw-KE'],
  ['th','تايلاندي','th-TH'], ['vi','فيتنامي','vi-VN'], ['bn','بنغالي','bn-BD'],
  ['ta','تاميلي','ta-IN'], ['az','أذري','az-AZ'], ['ku','كردي','ku-TR'],
  ['ps','باشتو','ps-AF'], ['ug','أويغوري','ug-CN'], ['am','أمهرى','am-ET'],
  ['ha','هاوسا','ha-NG'], ['so','صومالي','so-SO'], ['af','أفريكانس','af-ZA'],
  ['sq','ألباني','sq-AL'], ['hy','أرميني','hy-AM'], ['ka','جورجي','ka-GE'],
  ['kk','كازاخي','kk-KZ'], ['uz','أوزبكي','uz-UZ'], ['tl','فلبيني','fil-PH']
];
var ALIAS = {iw:'he', zh:'zh-CN', 'zh-TW':'zh-CN', fil:'tl', nb:'no', 'pt-BR':'pt', 'en-GB':'en', 'ar-EG':'ar'};
function canon(c){ return ALIAS[c] || c || ''; }
function langName(c){ if(!c) return ''; var k = canon(c); for(var i=0;i<LANGS.length;i++){ if(LANGS[i][0]===k) return LANGS[i][1]; } return k; }
function bcp(c){ var k = canon(c); if (k === 'ar') return 'ar-EG'; for(var i=0;i<LANGS.length;i++){ if(LANGS[i][0]===k) return LANGS[i][2]; } return k; }
var RTL = ['ar','he','fa','ur','ps','sd','ug','ku'];
function isRtl(c){ return RTL.indexOf(canon(c)) !== -1; }

/* ================== الترجمة: دالة واحدة صغيرة ==================
   كل الترجمة بتحصل هنا وخلاص. عشان تعمل نسخة أوفلاين بعدين، بدّل جسم
   الدالة دي بمحرك ترجمة على الجهاز (نفس المدخلات ونفس المخرجات) والباقي
   في الصفحة مايتغيرش. بترجع { text, from } و from هي اللغة اللي اتكشفت.
   لو فشلت بترمي خطأ فيه .code = 'network' | 'rate' | 'empty'.
------------------------------------------------------------------ */
async function translate(text, from, to) {
  var q = String(text || '').trim();
  if (!q) throw { code: 'empty' };
  var src = from && from !== 'auto' ? canon(from) : 'auto';
  var enc = encodeURIComponent;
  var ctl, timer;

  function get(url) {
    ctl = new AbortController();
    timer = setTimeout(function(){ ctl.abort(); }, 12000);
    return fetch(url, { signal: ctl.signal, headers: { 'Accept': 'application/json' } })
      .then(function(r){ clearTimeout(timer); return r; })
      .catch(function(){ clearTimeout(timer); throw { code: 'network' }; });
  }

  /* 1) محرك جوجل المجاني (بدون مفتاح) — بيكشف اللغة لوحده */
  function engine1() {
    var u = 'https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=' +
            enc(src) + '&tl=' + enc(canon(to)) + '&q=' + enc(q);
    return get(u).then(function(r){
      if (r.status === 429 || r.status === 403) throw { code: 'rate' };
      if (!r.ok) throw { code: 'network' };
      return r.json();
    }).then(function(d){
      var out = '', det = '';
      if (typeof d === 'string') { out = d; }
      else if (Array.isArray(d)) {
        if (typeof d[0] === 'string') { out = d[0]; if (typeof d[1] === 'string') det = d[1]; }
        else {
          d.forEach(function(seg){
            if (Array.isArray(seg)) {
              if (typeof seg[0] === 'string') out += seg[0];
              if (typeof seg[1] === 'string' && seg[1].length <= 6) det = det || seg[1];
            } else if (typeof seg === 'string' && seg.length <= 6) { det = det || seg; }
          });
        }
      }
      out = (out || '').trim();
      if (!out) throw { code: 'empty' };
      return { text: out, from: det || (src === 'auto' ? '' : src) };
    });
  }

  /* 2) MyMemory — بديل مجاني بدون مفتاح */
  function engine2() {
    var pair = (src === 'auto' ? 'Autodetect' : src) + '|' + canon(to);
    var u = 'https://api.mymemory.translated.net/get?q=' + enc(q) + '&langpair=' + enc(pair);
    return get(u).then(function(r){
      if (r.status === 429) throw { code: 'rate' };
      if (!r.ok) throw { code: 'network' };
      return r.json();
    }).then(function(d){
      var rd = d && d.responseData ? d.responseData : {};
      var out = String(rd.translatedText || '').trim();
      if (/MYMEMORY WARNING|QUERY LENGTH LIMIT|INVALID LANGUAGE/i.test(out)) throw { code: 'rate' };
      if (!out) throw { code: 'empty' };
      return { text: out, from: rd.detectedLanguage || (src === 'auto' ? '' : src) };
    });
  }

  /* 3) نقطة جوجل التانية */
  function engine3() {
    var u = 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=' +
            enc(src) + '&tl=' + enc(canon(to)) + '&dt=t&q=' + enc(q);
    return get(u).then(function(r){
      if (r.status === 429 || r.status === 403) throw { code: 'rate' };
      if (!r.ok) throw { code: 'network' };
      return r.json();
    }).then(function(d){
      var out = '';
      if (Array.isArray(d) && Array.isArray(d[0])) {
        d[0].forEach(function(s){ if (s && typeof s[0] === 'string') out += s[0]; });
      }
      out = out.trim();
      if (!out) throw { code: 'empty' };
      return { text: out, from: (Array.isArray(d) && typeof d[2] === 'string' ? d[2] : (src === 'auto' ? '' : src)) };
    });
  }

  var engines = [engine1, engine2, engine3];
  var last = { code: 'network' };
  for (var i = 0; i < engines.length; i++) {
    try { return await engines[i](); }
    catch (e) { last = e || last; }
  }
  throw last;
}
/* ================== نهاية دالة الترجمة ================== */

/* ================== المحرك الذكي (Worker + Gemini) ==================
   بينضّف الكلام اللي اتسمع ويترجمه. نفس مدخلات translate، ومخرجاته
   {corrected, tr, from, engine}. لو فشل بنرجع للمحرك المجاني فوق.
-------------------------------------------------------------------- */
var WORKER_URL = 'https://tarjama-llm.engzeyadeldosouky-f17.workers.dev';

async function translateAny(text, from, to) {
  var q = String(text || '').trim();
  if (!q) throw { code: 'empty' };
  try {
    var ctl = new AbortController();
    var tm = setTimeout(function(){ ctl.abort(); }, 28000);
    var r = await fetch(WORKER_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: q, from: from || 'auto', to: canon(to) }),
      signal: ctl.signal
    });
    clearTimeout(tm);
    if (r.ok) {
      var d = await r.json();
      if (d && d.translation) {
        return { corrected: String(d.corrected || q).trim(), tr: String(d.translation).trim(),
                 from: d.source_language || (from === 'auto' ? '' : from), engine: 'ai' };
      }
    }
  } catch (e) {}
  var res = await translate(q, from, to);
  return { corrected: q, tr: res.text, from: res.from, engine: 'free' };
}

/* ================== أيقونات خطية ================== */
var ICONS = {
  mic: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0"/><path d="M12 17.5V21"/></svg>',
  stop: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="6.5" y="6.5" width="11" height="11" rx="2.5"/></svg>',
  play: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M8.5 5.5l10 6.5-10 6.5z"/></svg>',
  spk: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M4 9.5v5h3.5L13 19V5L7.5 9.5H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/></svg>',
  copy: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5.5 15.5V6a2.5 2.5 0 0 1 2.5-2.5h9"/></svg>',
  star: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1.1 5.9L12 16.9 6.7 19.7l1.1-5.9L3.5 9.7l5.9-.8z"/></svg>',
  trash: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M4 7h16"/><path d="M9.5 7V4.5h5V7"/><path d="M6.5 7l1 12.5h9L17.5 7"/></svg>',
  head: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M4.5 14v-2a7.5 7.5 0 0 1 15 0v2"/><rect x="2.5" y="13" width="4" height="7" rx="2"/><rect x="17.5" y="13" width="4" height="7" rx="2"/></svg>',
  check: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  edit: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M4 20h4L20 8l-4-4L4 16v4z"/><path d="M14 6l4 4"/></svg>',
  again: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 1 0 3-6.2"/><path d="M4 4.5V10h5.5"/></svg>'
};
function ico(n){ return ICONS[n] || ''; }
function labelBtn(el, iconName, label){ if (!el) return; el.innerHTML = ico(iconName) + '<span>' + label + '</span>'; }

/* ================== عناصر الصفحة ================== */
var $ = function(id){ return document.getElementById(id); };
var srcSel = $('src'), dstSel = $('dst'), micSel = $('micLang'), inp = $('inp');
var btnMic = $('btnMic'), btnGo = $('btnGo'), btnClear = $('btnClear');
var errBox = $('err'), resultCard = $('resultCard'), outEl = $('out'), detEl = $('detected');
var speakNote = $('speakNote'), micNote = $('micNote'), toastEl = $('toast');
var wordsEl = $('words'), countEl = $('count'), emptyEl = $('emptyList');
var tASel = $('tA'), tBSel = $('tB'), talkA = $('talkA'), talkB = $('talkB');
var talkNote = $('talkNote'), talkList = $('talkList'), talkEmpty = $('talkEmpty');

var KEY_WORDS = 'binyan.tarjama.words.v1';
var KEY_PREFS = 'binyan.tarjama.prefs.v2';

var state = { last: null, busy: false, mode: 'single', talk: [], listening: false, side: null, autoTurn: false };

function fillLangs() {
  var i, o;
  o = document.createElement('option');
  o.value = 'auto'; o.textContent = 'اكتشف اللغة تلقائيًا';
  srcSel.appendChild(o);
  for (i = 0; i < LANGS.length; i++) {
    o = document.createElement('option'); o.value = LANGS[i][0]; o.textContent = LANGS[i][1];
    srcSel.appendChild(o);
    o = document.createElement('option'); o.value = LANGS[i][0]; o.textContent = LANGS[i][1];
    dstSel.appendChild(o);
    o = document.createElement('option'); o.value = LANGS[i][0]; o.textContent = LANGS[i][1];
    tASel.appendChild(o);
    o = document.createElement('option'); o.value = LANGS[i][0]; o.textContent = LANGS[i][1];
    tBSel.appendChild(o);
  }
  o = document.createElement('option'); o.value = 'ar-EG'; o.textContent = 'عربي (مصر)';
  micSel.appendChild(o);
  for (i = 0; i < LANGS.length; i++) {
    o = document.createElement('option'); o.value = LANGS[i][2]; o.textContent = LANGS[i][1];
    micSel.appendChild(o);
  }
}

function prefs(save) {
  if (save) {
    try {
      localStorage.setItem(KEY_PREFS, JSON.stringify({
        src: srcSel.value, dst: dstSel.value, mic: micSel.value,
        a: tASel.value, b: tBSel.value, mode: state.mode
      }));
    } catch (e) {}
    return;
  }
  var p = null;
  try { p = JSON.parse(localStorage.getItem(KEY_PREFS) || 'null'); } catch (e) {}
  srcSel.value = p && p.src ? p.src : 'auto';
  dstSel.value = p && p.dst ? p.dst : 'en';
  micSel.value = p && p.mic ? p.mic : 'ar-EG';
  tASel.value = p && p.a ? p.a : 'ar';
  tBSel.value = p && p.b ? p.b : 'en';
  if (p && p.mode === 'talk') setMode('talk');
}

function syncMicLang() {
  if (srcSel.value !== 'auto') {
    micSel.value = bcp(srcSel.value);
    micSel.disabled = true;
  } else {
    micSel.disabled = false;
  }
}

function setMode(m) {
  state.mode = m;
  $('viewSingle').classList.toggle('hidden', m !== 'single');
  $('viewTalk').classList.toggle('hidden', m !== 'talk');
  $('tabSingle').classList.toggle('on', m === 'single');
  $('tabTalk').classList.toggle('on', m === 'talk');
  if (m !== 'talk') { stopListen(); if (typeof conv !== 'undefined' && conv.on) stopConv(true); }
  prefs(true);
}

function syncTalkLabels() {
  $('talkALab').textContent = 'أنا · ' + langName(tASel.value);
  $('talkBLab').textContent = 'الطرف التاني · ' + langName(tBSel.value);
}

/* ================== الكلمات المحفوظة ================== */
function loadWords() {
  try { var w = JSON.parse(localStorage.getItem(KEY_WORDS) || '[]'); return Array.isArray(w) ? w : []; }
  catch (e) { return []; }
}
function saveWords(w) {
  try { localStorage.setItem(KEY_WORDS, JSON.stringify(w)); return true; }
  catch (e) { toast('مش قادر أحفظ على الجهاز'); return false; }
}
function addWord(text, tr, from, to) {
  var w = loadWords();
  for (var i = 0; i < w.length; i++) {
    if (w[i].text === text && w[i].to === to) { toast('الكلمة محفوظة أصلاً'); return; }
  }
  w.unshift({ id: String(Date.now()) + Math.random().toString(36).slice(2, 6), text: text, tr: tr, from: from || '', to: to, ts: Date.now() });
  if (saveWords(w)) { renderWords(); toast('اتحفظت في كلماتي'); }
}
function delWord(id) {
  var w = loadWords().filter(function(x){ return x.id !== id; });
  if (saveWords(w)) renderWords();
}
function renderWords() {
  var w = loadWords();
  wordsEl.innerHTML = '';
  countEl.textContent = w.length ? '(' + w.length + ')' : '';
  emptyEl.classList.toggle('hidden', w.length > 0);
  w.forEach(function(item){
    var li = document.createElement('li');
    var main = document.createElement('div');
    main.className = 'wmain';
    var s = document.createElement('div');
    s.className = 'wsrc'; s.dir = 'auto';
    s.textContent = item.text + (item.from ? ' · ' + langName(item.from) : '');
    var t = document.createElement('div');
    t.className = 'wtr'; t.dir = isRtl(item.to) ? 'rtl' : 'ltr';
    t.textContent = item.tr;
    main.appendChild(s); main.appendChild(t);
    var sp = document.createElement('button');
    sp.className = 'wbtn'; sp.innerHTML = ico('spk'); sp.setAttribute('aria-label', 'اسمع النطق');
    sp.onclick = function(){ speak(item.tr, item.to); };
    var del = document.createElement('button');
    del.className = 'wbtn del'; del.innerHTML = ico('trash'); del.setAttribute('aria-label', 'امسح الكلمة');
    del.onclick = function(){ delWord(item.id); };
    li.appendChild(main); li.appendChild(sp); li.appendChild(del);
    wordsEl.appendChild(li);
  });
}

/* ================== النطق ================== */
var voices = [];
function loadVoices() { try { voices = window.speechSynthesis.getVoices() || []; } catch (e) { voices = []; } }
function pickVoice(code) {
  if (!voices.length) loadVoices();
  if (!voices.length) return null;
  var want = String(code || '').toLowerCase().replace('_', '-');
  var base = want.split('-')[0];
  var i, v, l;
  for (i = 0; i < voices.length; i++) {
    v = voices[i]; l = String(v.lang || '').toLowerCase().replace('_', '-');
    if (l === want) return v;
  }
  for (i = 0; i < voices.length; i++) {
    v = voices[i]; l = String(v.lang || '').toLowerCase().replace('_', '-');
    if (l.split('-')[0] === base) return v;
  }
  return null;
}
function speak(text, code, forceAny, onDone) {
  var t = String(text || '').trim();
  if (!('speechSynthesis' in window) || !t) { if (onDone) onDone(); return; }
  try { window.speechSynthesis.cancel(); } catch (e) {}
  var b = code ? bcp(code) : 'en-US';
  var v = pickVoice(b);
  if (!v && voices.length && !forceAny) {
    speakNote.innerHTML = 'مفيش صوت ' + langName(code) + ' متسطب على الجهاز ده، فمش هينطق صح. ' +
      'تنزّله من إعدادات أندرويد ← اللغة والإدخال ← إخراج النص إلى كلام. ' +
      '<button id="speakAny" style="min-height:34px;font-size:13px;padding:0 10px;margin-top:6px">جرّب بأي صوت متاح</button>';
    speakNote.classList.remove('hidden');
    var b2 = $('speakAny');
    if (b2) b2.onclick = function(){ speak(text, code, true, onDone); };
    if (onDone) onDone();
    return;
  }
  speakNote.classList.add('hidden');
  speakNote.textContent = '';
  var u = new SpeechSynthesisUtterance(t);
  u.lang = b;
  if (v) u.voice = v;
  u.rate = 0.9;
  var finished = false, wd = null;
  function finish(){ if (finished) return; finished = true; if (wd) clearTimeout(wd); if (onDone) onDone(); }
  u.onerror = function(ev){
    speakNote.textContent = 'النطق ماشتغلش على الجهاز ده (' + (ev && ev.error ? ev.error : 'خطأ') + ').';
    speakNote.classList.remove('hidden');
    finish();
  };
  u.onend = function(){ finish(); };
  /* لو المتصفح مابلغش إن النطق خلص، منقفلش المحادثة عليه */
  wd = setTimeout(finish, Math.min(20000, 2500 + t.length * 90));
  window.speechSynthesis.speak(u);
}
if ('speechSynthesis' in window) {
  loadVoices();
  window.speechSynthesis.onvoiceschanged = loadVoices;
}

/* ================== الاستماع (كلام → نص) ================== */
var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
var rec = null;

function stopListen() {
  if (rec) { try { rec.abort(); } catch (e) {} }
  rec = null;
  state.listening = false;
  state.side = null;
  btnMic.classList.remove('rec'); labelBtn(btnMic, 'mic', 'قول');
  talkA.classList.remove('on'); talkB.classList.remove('on');
  syncTalkLabels();
}

function listen(opts) {
  /* opts: {lang, side, onInterim, onFinal, onErr, onDone} */
  if (!SR) { opts.onErr('unsupported'); return; }
  if (state.listening) { stopListen(); return; }
  try { window.speechSynthesis.cancel(); } catch (e) {}
  var r = new SR();
  r.lang = opts.lang;
  r.interimResults = true;
  r.continuous = false;
  r.maxAlternatives = 1;
  var finalText = '';
  rec = r;
  state.listening = true;
  state.side = opts.side || null;
  r.onstart = function(){ opts.onStart && opts.onStart(); };
  r.onresult = function(ev){
    var interim = '';
    for (var i = ev.resultIndex; i < ev.results.length; i++) {
      var res = ev.results[i];
      if (res.isFinal) finalText += res[0].transcript;
      else interim += res[0].transcript;
    }
    opts.onInterim && opts.onInterim((finalText + interim).trim());
  };
  r.onerror = function(ev){
    state.listening = false; state.side = null; rec = null;
    opts.onErr && opts.onErr(ev.error);
  };
  r.onend = function(){
    state.listening = false; state.side = null; rec = null;
    opts.onEnd && opts.onEnd(finalText.trim());
  };
  try { r.start(); } catch (e) { state.listening = false; opts.onErr('start-failed'); }
}

function listenErrText(code) {
  var m = {
    'unsupported': 'المتصفح ده مش بيدعم تحويل الكلام لنص. استخدم كروم على أندرويد، أو اكتب بالنص.',
    'not-allowed': 'المتصفح مش مسموح له بالميكروفون. دوس على علامة القفل جنب العنوان واسمح للميكروفون.',
    'service-not-allowed': 'المتصفح مش مسموح له بالميكروفون. اسمح للميكروفون من إعدادات الموقع.',
    'audio-capture': 'مفيش ميكروفون متاح على الجهاز ده.',
    'no-speech': 'مسمعتش حاجة. جرب تاني.',
    'network': 'التعرف على الكلام محتاج نت ومش قادر يوصل. جرب تاني.',
    'aborted': '',
    'start-failed': 'مش قادر أبدأ الاستماع على المتصفح ده.'
  };
  return m[code] !== undefined ? m[code] : ('حصلت مشكلة في الاستماع: ' + code);
}

/* ================== الوضع المفرد ================== */
function showErr(msg) {
  if (!msg) { errBox.classList.add('hidden'); errBox.textContent = ''; return; }
  errBox.textContent = msg;
  errBox.classList.remove('hidden');
}
function toast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('on');
  setTimeout(function(){ toastEl.classList.remove('on'); }, 1800);
}
function errMessage(code) {
  if (code === 'rate') return 'خدمة الترجمة المجانية رفضت الطلب دلوقتي (حد الاستخدام). استنى دقيقة وجرب تاني.';
  if (code === 'empty') return 'خدمة الترجمة رجّعت رد فاضي. جرب تاني.';
  return 'مش قادر أوصل لخدمة الترجمة. اتأكد من الإنترنت وجرب تاني.';
}

async function doTranslate() {
  var text = inp.value.trim();
  showErr('');
  if (!text) { showErr('اكتب حاجة الأول.'); return; }
  if (state.busy) return;
  var from = srcSel.value, to = dstSel.value;
  if (from !== 'auto' && canon(from) === canon(to)) { showErr('لغة النص ولغة الترجمة زي بعض. غيّر واحدة منهم.'); return; }
  state.busy = true;
  btnGo.disabled = true;
  btnGo.textContent = 'بيترجم…';
  var slowTimer = setTimeout(function(){ btnGo.textContent = 'بيترجم… استنى شوية'; }, 6000);
  try {
    var res = await translateAny(text, from, to);
    var corrected = (res.corrected || text).trim();
    var heard = (state.recText || '').trim();
    var wasEdited = !!(heard && heard !== text.trim());
    state.last = { text: corrected, tr: res.tr, from: res.from || (from === 'auto' ? '' : from), to: to,
                   edited: wasEdited,
                   corrected: !wasEdited && corrected !== text.trim() };
    var origEl = $('outOrig');
    origEl.innerHTML = '';
    origEl.appendChild(document.createTextNode(corrected));
    if (state.last.edited || state.last.corrected) {
      var tg2 = document.createElement('span');
      tg2.className = 'tag';
      tg2.textContent = state.last.edited ? 'معدّل' : 'مصحّح';
      origEl.appendChild(tg2);
    }
    origEl.dir = 'auto';
    origEl.classList.remove('hidden');
    outEl.textContent = res.tr;
    var en = $('engineNote');
    if (res.engine === 'free') {
      en.textContent = 'الموديل مش متاح دلوقتي، فالترجمة دي من الخدمة العادية.';
      en.classList.remove('hidden');
    } else {
      en.classList.add('hidden');
      en.textContent = '';
    }
    outEl.dir = isRtl(to) ? 'rtl' : 'ltr';
    var det = res.from || (from === 'auto' ? '' : from);
    detEl.textContent = (det ? 'اللغة: ' + langName(det) : 'اللغة: غير معروفة') + ' ← ' + langName(to);
    resultCard.classList.remove('hidden');
    speakNote.classList.add('hidden');
    if (from === 'auto' && det && bcp(det)) {
      var exists = false;
      for (var i = 0; i < micSel.options.length; i++) { if (micSel.options[i].value === bcp(det)) exists = true; }
      if (exists) micSel.value = bcp(det);
    }
    resultCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  } catch (e) {
    showErr(errMessage(e && e.code));
    resultCard.classList.add('hidden');
  } finally {
    clearTimeout(slowTimer);
    state.busy = false;
    btnGo.disabled = false;
    btnGo.textContent = 'ترجم';
  }
}

/* ================== وضع المحادثة (من غير إيدين) ==================
   الاستماع شغال على طول. لما الشخص يسكت (مفيش نتايج جديدة لمدة SILENCE_MS)
   بنقفل الجملة، نترجم، ننطق، وبعدها نرجّع الاستماع للطرف التاني.
   وقت النطق الاستماع مقفول خالص (muted) عشان الصوت مايترجمش لنفسه.
------------------------------------------------------------------ */
var conv = { on: false, side: 'a', phase: 'idle', muted: false, buf: '', interim: '',
             haveFinal: false, timer: null, finalizing: false, restarts: 0,
             lastActivity: 0, startedAt: 0 };
var SILENCE_MS = 1600, MAX_UTTER = 30000, RESUME_DELAY = 450, rec2 = null;

function sideLang(side) { return side === 'a' ? tASel.value : tBSel.value; }
function otherSide(side) { return side === 'a' ? 'b' : 'a'; }

function setStatus(phase, extra) {
  var el = $('convStatus');
  el.className = 'status ' + phase;
  var txt = { idle: 'متوقف', listening: 'بيسمع', translating: 'بيترجم', speaking: 'يتكلم' }[phase] || phase;
  el.innerHTML = (phase === 'listening' ? '<span class="dot"></span>' : '') + txt + (extra ? ' · ' + extra : '');
}
function setTurn(side) {
  conv.side = side;
  $('turnA').classList.toggle('on', side === 'a');
  $('turnB').classList.toggle('on', side === 'b');
}
function syncTalkLabels() {
  var la = 'أنا · ' + langName(tASel.value), lb = 'الطرف التاني · ' + langName(tBSel.value);
  if ($('talkALab')) $('talkALab').textContent = la;
  if ($('talkBLab')) $('talkBLab').textContent = lb;
  $('turnA').textContent = la;
  $('turnB').textContent = lb;
}

function renderTalk() {
  talkList.innerHTML = '';
  talkEmpty.classList.toggle('hidden', state.talk.length > 0);
  state.talk.forEach(function(e, idx){
    var li = document.createElement('li');
    var b = document.createElement('div');
    b.className = 'bub' + (e.side === 'b' ? ' them' : '');
    b.onclick = function(){ openEdit(idx); };
    var o = document.createElement('div');
    o.className = 'orig'; o.dir = isRtl(e.from) ? 'rtl' : 'ltr';
    o.textContent = e.orig;
    if (e.edited || e.corrected) {
      var tg = document.createElement('span');
      tg.className = 'tag';
      tg.textContent = e.edited ? 'معدّل' : 'مصحّح';
      o.appendChild(tg);
    }
    var t = document.createElement('div');
    t.className = 'tr'; t.dir = isRtl(e.to) ? 'rtl' : 'ltr';
    t.textContent = e.tr;
    var acts = document.createElement('div');
    acts.className = 'acts';
    var sp = document.createElement('button');
    sp.innerHTML = ico('spk') + '<span>اسمع تاني</span>';
    sp.onclick = function(ev){ ev.stopPropagation(); speak(e.tr, e.to); };
    var st = document.createElement('button');
    st.innerHTML = ico('star') + '<span>احفظ</span>';
    st.onclick = function(ev){ ev.stopPropagation(); addWord(e.orig, e.tr, e.from, e.to); };
    var ed = document.createElement('button');
    ed.innerHTML = ico('edit') + '<span>عدّل</span>';
    ed.onclick = function(ev){ ev.stopPropagation(); openEdit(idx); };
    acts.appendChild(ed);
    acts.appendChild(sp); acts.appendChild(st);
    b.appendChild(o); b.appendChild(t); b.appendChild(acts);
    li.appendChild(b);
    talkList.appendChild(li);
  });
}

/* --- استماع مستمر --- */
function armSilence() {
  clearTimeout(conv.timer);
  var elapsed = Date.now() - conv.startedAt;
  var wait = Math.max(200, Math.min(SILENCE_MS, MAX_UTTER - elapsed));
  conv.timer = setTimeout(function(){
    if (!conv.on || conv.phase !== 'listening') return;
    var quiet = Date.now() - conv.lastActivity;
    var hardStop = Date.now() - conv.startedAt >= MAX_UTTER;
    var heard = (conv.buf || conv.interim).trim();
    if ((conv.haveFinal && quiet >= SILENCE_MS) || hardStop) {
      if (heard) finalizeUtterance(); else armSilence();
    } else if (!conv.haveFinal && conv.interim && quiet >= SILENCE_MS * 2.2) {
      /* المحرك مابلغش إن الجملة خلصت، بس سكت: منضيّعش الكلام */
      finalizeUtterance();
    } else {
      armSilence();
    }
  }, wait);
}
function startRec() {
  if (!SR || !conv.on) return;
  try {
    rec2 = new SR();
    rec2.lang = bcp(sideLang(conv.side));
    rec2.continuous = true;
    rec2.interimResults = true;
    rec2.maxAlternatives = 1;
    rec2.onresult = function(ev){
      if (conv.muted || !conv.on) return;
      var interim = '', fin = '';
      for (var i = ev.resultIndex; i < ev.results.length; i++) {
        var res = ev.results[i];
        if (res.isFinal) fin += res[0].transcript; else interim += res[0].transcript;
      }
      if (fin) { conv.buf = (conv.buf + ' ' + fin).trim(); conv.haveFinal = true; }
      conv.interim = interim.trim();
      var shown = (conv.buf + ' ' + conv.interim).trim();
      if (shown) talkNote.textContent = 'بتسمع: ' + shown;
      conv.lastActivity = Date.now();
      armSilence();
    };
    rec2.onerror = function(ev){
      var code = ev.error;
      if (code === 'aborted' || code === 'no-speech') return;
      if (code === 'not-allowed' || code === 'service-not-allowed' || code === 'audio-capture') {
        stopConv(true);
        talkNote.textContent = listenErrText(code);
        talkNote.classList.add('warn');
        return;
      }
      if (code === 'network') {
        talkNote.textContent = listenErrText('network');
        talkNote.classList.add('warn');
      }
    };
    rec2.onend = function(){
      if (!conv.on || conv.phase !== 'listening') return;
      if ((conv.buf || conv.interim).trim() && Date.now() - conv.lastActivity > 700) { finalizeUtterance(); return; }
      conv.restarts++;
      if (conv.restarts > 500) {
        stopConv(true);
        talkNote.textContent = 'الاستماع بيرجع يقف كل شوية. اقفل الصفحة وافتحها تاني، أو استخدم الوضع اليدوي.';
        talkNote.classList.add('warn');
        return;
      }
      setTimeout(function(){ if (conv.on && conv.phase === 'listening') startRec(); }, 250);
    };
    rec2.start();
  } catch (e) {
    talkNote.textContent = 'مش قادر أبدأ الاستماع: ' + e.message;
    return;
  }
  conv.phase = 'listening';
  conv.startedAt = Date.now();
  conv.lastActivity = Date.now();
  setStatus('listening', langName(sideLang(conv.side)));
  talkNote.classList.remove('warn');
  talkNote.textContent = 'سامع… اتكلم عادي، ولما تسكت هترجم لوحدي.';
  armSilence();
}
function stopRec() {
  clearTimeout(conv.timer);
  if (rec2) {
    try { rec2.onend = null; rec2.onerror = null; rec2.abort(); } catch (e) {}
  }
  rec2 = null;
}

async function finalizeUtterance() {
  if (conv.finalizing) return;
  var text = (conv.buf || conv.interim).trim();
  conv.buf = ''; conv.interim = ''; conv.haveFinal = false;
  if (text.length < 2) {
    talkNote.textContent = 'مسمعتش كلام واضح. جرب تاني.';
    talkNote.classList.add('warn');
    conv.finalizing = false;
    if (conv.on) { stopRec(); startRec(); }
    return;
  }
  conv.finalizing = true;
  var side = conv.side;
  var myLang = sideLang(side), other = sideLang(otherSide(side));
  stopRec();
  if (canon(myLang) === canon(other)) {
    conv.finalizing = false;
    talkNote.textContent = 'اللغتين زي بعض. غيّر واحدة منهم.';
    talkNote.classList.add('warn');
    return;
  }
  conv.phase = 'translating';
  setStatus('translating');
  talkNote.textContent = 'بيترجم: ' + text;
  var res;
  try { res = await translateAny(text, myLang, other); }
  catch (e) {
    conv.finalizing = false;
    talkNote.textContent = errMessage(e && e.code) + ' (وقف المحادثة، وجرب تاني لما النت يرجع)';
    talkNote.classList.add('warn');
    stopConv(true);
    return;
  }
  var fixed = (res.corrected || text).trim();
  state.talk.push({ side: side, heard: text, orig: fixed, tr: res.tr,
                    from: res.from || myLang, to: other, corrected: !!(fixed && fixed !== text) });
  if (res.engine === 'free') {
    talkNote.textContent = 'الموديل مش متاح دلوقتي، فالترجمة دي من الخدمة العادية.';
    talkNote.classList.add('warn');
  }
  renderTalk();
  conv.phase = 'speaking';
  setStatus('speaking', langName(other));
  conv.muted = true;   /* مفتاح منع الصدى: الاستماع مقفول وقت النطق */
  speak(res.text, other, false, function(){
    conv.finalizing = false;
    setTimeout(function(){
      conv.muted = false;
      if (!conv.on) { setStatus('idle'); return; }
      setTurn(otherSide(side));
      startRec();
    }, RESUME_DELAY);
  });
}

function startConv() {
  if (!SR) {
    talkNote.textContent = listenErrText('unsupported') + ' استخدم وضع «ترجمة» بالكتابة.';
    talkNote.classList.add('warn');
    return;
  }
  if (canon(sideLang('a')) === canon(sideLang('b'))) {
    talkNote.textContent = 'اللغتين زي بعض. غيّر واحدة منهم عشان المحادثة تبقى مفيدة.';
    talkNote.classList.add('warn');
    return;
  }
  conv.on = true; conv.restarts = 0; conv.buf = ''; conv.interim = ''; conv.haveFinal = false;
  conv.muted = false; conv.finalizing = false;
  labelBtn($('convToggle'), 'stop', 'وقّف المحادثة');
  setTurn(conv.side);
  startRec();
}
function stopConv(silent) {
  conv.on = false; conv.phase = 'idle'; conv.muted = false; conv.finalizing = false;
  conv.buf = ''; conv.interim = ''; conv.haveFinal = false;
  clearTimeout(conv.timer);
  stopRec();
  try { window.speechSynthesis.cancel(); } catch (e) {}
  labelBtn($('convToggle'), 'play', 'ابدأ المحادثة');
  setStatus('idle');
  if (!silent) talkNote.textContent = 'وقفت. دوس «ابدأ المحادثة» تاني.';
}

/* --- الوضع اليدوي (احتياطي) --- */
function manualTalk(side) {
  if (!SR) { talkNote.textContent = listenErrText('unsupported'); return; }
  if (state.listening) { stopListen(); return; }
  var b = side === 'a' ? talkA : talkB;
  b.classList.add('on');
  talkNote.classList.remove('warn');
  talkNote.textContent = 'سامعك… دوس تاني لما تخلص.';
  listen({
    lang: bcp(sideLang(side)),
    side: 'manual',
    onInterim: function(t){ if (t) talkNote.textContent = 'بتسمع: ' + t; },
    onErr: function(code){
      b.classList.remove('on');
      var m = listenErrText(code);
      talkNote.textContent = m;
      talkNote.classList.toggle('warn', !!m);
    },
    onEnd: function(text){
      b.classList.remove('on');
      if (!text) { talkNote.textContent = 'مسمعتش كلام. جرب تاني.'; talkNote.classList.add('warn'); return; }
      manualTranslate(side, text);
    }
  });
}
async function manualTranslate(side, text) {
  var myLang = sideLang(side), other = sideLang(otherSide(side));
  talkNote.textContent = 'بيترجم: ' + text;
  try {
    var res = await translateAny(text, myLang, other);
    var fixed2 = (res.corrected || text).trim();
    state.talk.push({ side: side, heard: text, orig: fixed2, tr: res.tr,
                      from: res.from || myLang, to: other, corrected: !!(fixed2 && fixed2 !== text) });
    renderTalk();
    talkNote.textContent = '';
    speak(res.text, other);
  } catch (e) {
    talkNote.textContent = errMessage(e && e.code);
    talkNote.classList.add('warn');
  }
}

/* --- تصحيح الكلام اللي اتسمع (شبكة أمان) --- */
var editIdx = -1;
function openEdit(i) {
  var e = state.talk[i];
  if (!e) return;
  editIdx = i;
  $('editText').value = e.orig;
  $('editText').dir = isRtl(e.from) ? 'rtl' : 'ltr';
  $('editOv').classList.remove('hidden');
  if (conv.on) { stopRec(); conv.muted = true; setStatus('idle', 'تعديل'); }
  try { window.speechSynthesis.cancel(); } catch (err) {}
  $('editText').focus();
}
function closeEdit(resume) {
  $('editOv').classList.add('hidden');
  if (conv.on && resume) { conv.muted = false; startRec(); }
}
async function saveEdit() {
  var e = state.talk[editIdx];
  if (!e) return;
  var t = $('editText').value.trim();
  if (t.length < 1) { toast('اكتب الكلام الأول'); return; }
  var btn = $('editSave');
  btn.disabled = true;
  try {
    var res = await translateAny(t, e.from || 'auto', e.to);
    e.orig = res.corrected || t;
    e.tr = res.tr;
    e.from = res.from || e.from;
    e.edited = true;
    renderTalk();
    $('editOv').classList.add('hidden');
    if (conv.on) {
      conv.muted = false;
      setStatus('speaking', langName(e.to));
      speak(e.tr, e.to, false, function(){
        if (conv.on) { setTurn(otherSide(e.side)); startRec(); }
      });
    } else {
      speak(e.tr, e.to);
    }
  } catch (err) {
    toast(errMessage(err && err.code));
  } finally {
    btn.disabled = false;
  }
}

/* --- أدوات فحص للاختبار (مش جزء من الواجهة) --- */
window.__conv = {
  state: function(){
    return { on: conv.on, phase: conv.phase, side: conv.side, muted: conv.muted,
             buf: conv.buf, entries: state.talk.length, status: $('convStatus').textContent };
  },
  start: startConv,
  stop: function(){ stopConv(true); },
  interim: function(t){
    if (conv.muted) return 'dropped-muted';
    conv.buf = (conv.buf + ' ' + t).trim();
    conv.lastActivity = Date.now();
    return 'ok';
  },
  finalize: finalizeUtterance,
  openEdit: openEdit,
  saveEdit: saveEdit,
  setEditText: function(t){ $('editText').value = t; },
  raw: function(){ return { buf: conv.buf, interim: conv.interim, haveFinal: conv.haveFinal, phase: conv.phase, side: conv.side, muted: conv.muted }; },
  voices: function(){ loadVoices(); return voices.length; }
};

/* ================== المراجعة ================== */
var rv = { list: [], i: 0, known: 0, revealed: false };
function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function openReview() {
  var w = loadWords();
  if (!w.length) { toast('مفيش كلمات محفوظة للمراجعة'); return; }
  rv.list = shuffle(w.slice());
  rv.i = 0; rv.known = 0;
  $('review').classList.remove('hidden');
  showCard();
}
function showCard() {
  var item = rv.list[rv.i];
  rv.revealed = false;
  $('rProg').textContent = (rv.i + 1) + ' / ' + rv.list.length;
  $('rFrom').textContent = item.from ? langName(item.from) : '';
  $('rSrc').textContent = item.text;
  $('rSrc').dir = isRtl(item.from) ? 'rtl' : 'auto';
  var tr = $('rTr');
  tr.textContent = item.tr;
  tr.dir = isRtl(item.to) ? 'rtl' : 'ltr';
  tr.classList.add('hidden');
  $('rSpeak').classList.add('hidden');
  $('rKnowRow').classList.add('hidden');
  var b = $('rShow');
  b.classList.remove('hidden');
  b.textContent = 'اعرض الترجمة';
  b.onclick = reveal;
}
function reveal() {
  var item = rv.list[rv.i];
  rv.revealed = true;
  $('rTr').classList.remove('hidden');
  $('rSpeak').classList.remove('hidden');
  $('rKnowRow').classList.remove('hidden');
  $('rShow').classList.add('hidden');
  speak(item.tr, item.to);
}
function nextCard(known) {
  if (known) rv.known++;
  rv.i++;
  if (rv.i >= rv.list.length) { finishReview(); return; }
  showCard();
}
function finishReview() {
  $('rProg').textContent = 'خلصت';
  $('rFrom').textContent = '';
  $('rSrc').textContent = 'عرفت ' + rv.known + ' من ' + rv.list.length;
  $('rTr').classList.add('hidden');
  $('rSpeak').classList.add('hidden');
  $('rKnowRow').classList.add('hidden');
  var b = $('rShow');
  b.classList.remove('hidden');
  b.textContent = 'ابدأ من جديد';
  b.onclick = openReview;
}

/* ================== الأحداث ================== */
$('tabSingle').onclick = function(){ setMode('single'); };
$('tabTalk').onclick = function(){ setMode('talk'); };

btnGo.onclick = doTranslate;
btnClear.onclick = function(){ inp.value = ''; showErr(''); resultCard.classList.add('hidden'); inp.focus(); };
btnMic.onclick = function(){
  if (state.listening) { stopListen(); return; }
  btnMic.classList.add('rec'); labelBtn(btnMic, 'stop', 'وقف');
  micNote.classList.remove('warn');
  micNote.textContent = 'سامعك… اتكلم.';
  listen({
    lang: micSel.value || 'ar-EG',
    side: 'single',
    onInterim: function(t){ if (t) inp.value = t; },
    onErr: function(code){
      btnMic.classList.remove('rec'); labelBtn(btnMic, 'mic', 'قول');
      var m = listenErrText(code);
      micNote.textContent = m;
      micNote.classList.toggle('warn', !!m);
    },
    onEnd: function(text){
      btnMic.classList.remove('rec'); labelBtn(btnMic, 'mic', 'قول');
      var t = (text || '').trim();
      if (t.length < 2) {
        micNote.textContent = 'مسمعتش كلام واضح. جرب تاني.';
        micNote.classList.add('warn');
        return;
      }
      inp.value = t;
      state.recText = t;
      micNote.classList.remove('warn');
      micNote.textContent = 'ده اللي اتسمع. لو فيه غلط صحّحه ودوس «ترجم» تاني.';
      doTranslate();
    }
  });
};
srcSel.onchange = function(){ syncMicLang(); prefs(true); };
dstSel.onchange = function(){ prefs(true); };
micSel.onchange = function(){ prefs(true); };
tASel.onchange = function(){ syncTalkLabels(); prefs(true); if (conv.on) { stopRec(); startRec(); } };
tBSel.onchange = function(){ syncTalkLabels(); prefs(true); if (conv.on) { stopRec(); startRec(); } };
$('convToggle').onclick = function(){ if (conv.on) stopConv(false); else startConv(); };
$('turnA').onclick = function(){ setTurn('a'); if (conv.on) { stopRec(); startRec(); } };
$('turnB').onclick = function(){ setTurn('b'); if (conv.on) { stopRec(); startRec(); } };
$('manualToggle').onclick = function(){ $('manualBox').classList.toggle('hidden'); };
$('editClose').onclick = function(){ closeEdit(true); };
$('editSave').onclick = saveEdit;
talkA.onclick = function(){ manualTalk('a'); };
talkB.onclick = function(){ manualTalk('b'); };
$('clearTalk').onclick = function(){
  if (!state.talk.length) return;
  state.talk = [];
  renderTalk();
};
$('swap').onclick = function(){
  var s0 = srcSel.value, d = dstSel.value;
  if (s0 === 'auto') { srcSel.value = d; dstSel.value = (d === 'ar' ? 'en' : 'ar'); }
  else { srcSel.value = d; dstSel.value = s0; }
  syncMicLang(); prefs(true);
  if (state.last) { inp.value = state.last.tr; doTranslate(); }
};
$('btnSpeak').onclick = function(){ if (state.last) speak(state.last.tr, state.last.to); };
$('btnCopy').onclick = function(){
  if (!state.last) return;
  var t = state.last.tr;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(t).then(function(){ toast('اتنسخت'); }, function(){ toast('مش قادر أنسخ'); });
  } else {
    var ta = document.createElement('textarea');
    ta.value = t; document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); toast('اتنسخت'); } catch (e) { toast('مش قادر أنسخ'); }
    document.body.removeChild(ta);
  }
};
$('btnSave').onclick = function(){
  if (!state.last) return;
  addWord(state.last.text, state.last.tr, state.last.from, state.last.to);
};
$('btnReview').onclick = openReview;
$('rClose').onclick = function(){ $('review').classList.add('hidden'); try { window.speechSynthesis.cancel(); } catch (e) {} };
$('rSpeak').onclick = function(){ var it = rv.list[rv.i]; if (it) speak(it.tr, it.to); };
$('rKnown').onclick = function(){ nextCard(true); };
$('rAgain').onclick = function(){ nextCard(false); };
inp.addEventListener('keydown', function(e){
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); doTranslate(); }
});

/* ================== البداية ================== */
fillLangs();
prefs(false);
syncMicLang();
syncTalkLabels();
renderWords();
renderTalk();
labelBtn(btnMic, 'mic', 'قول');
labelBtn($('btnSpeak'), 'spk', 'اسمع النطق');
labelBtn($('btnCopy'), 'copy', 'انسخ');
labelBtn($('btnSave'), 'star', 'احفظ');
labelBtn($('convToggle'), 'play', 'ابدأ المحادثة');
labelBtn($('rSpeak'), 'spk', 'اسمع النطق');
labelBtn($('rKnown'), 'check', 'عرفتها');
labelBtn($('rAgain'), 'again', 'لسه');
if (!SR) {
  micNote.textContent = listenErrText('unsupported');
  micNote.classList.add('warn');
  talkNote.textContent = listenErrText('unsupported') + ' استخدم وضع «ترجمة» بالكتابة.';
  talkNote.classList.add('warn');
} else {
  micNote.textContent = 'الاستماع شغال بإنترنت (المتصفح بيحوّل الكلام لنص).';
}
