
"use strict";
var WORKER = 'https://tarjama-llm.engzeyadeldosouky-f17.workers.dev';

/* ===== اللغات ===== */
var LANG = {
  ar:'عربي', en:'إنجليزي', fr:'فرنسي', de:'ألماني', es:'إسباني', it:'إيطالي', pt:'برتغالي',
  ru:'روسي', tr:'تركي', ur:'أردو', fa:'فارسي', hi:'هندي', id:'إندونيسي', ms:'ماليزي',
  'zh-CN':'صيني', ja:'ياباني', ko:'كوري', he:'عبري', nl:'هولندي', pl:'بولندي', uk:'أوكراني',
  ro:'روماني', el:'يوناني', sv:'سويدي', da:'دنماركي', no:'نرويجي', fi:'فنلندي', cs:'تشيكي',
  hu:'هنغاري', bg:'بلغاري', sr:'صربي', sk:'سلوفاكي', sw:'سواحيلي', th:'تايلاندي', vi:'فيتنامي',
  bn:'بنغالي', ta:'تاميلي', az:'أذري', ku:'كردي', ps:'باشتو', ug:'أويغوري', am:'أمهرى',
  ha:'هاوسا', so:'صومالي', af:'أفريكانس', sq:'ألباني', hy:'أرميني', ka:'جورجي', kk:'كازاخي',
  uz:'أوزبكي', tl:'فلبيني'
};
var BCP = { ar:'ar-EG', en:'en-US', fr:'fr-FR', de:'de-DE', es:'es-ES', it:'it-IT', pt:'pt-PT', ru:'ru-RU',
  tr:'tr-TR', ur:'ur-PK', fa:'fa-IR', hi:'hi-IN', id:'id-ID', ms:'ms-MY', 'zh-CN':'zh-CN', ja:'ja-JP',
  ko:'ko-KR', he:'he-IL', nl:'nl-NL', pl:'pl-PL', uk:'uk-UA', ro:'ro-RO', el:'el-GR', sv:'sv-SE',
  da:'da-DK', no:'nb-NO', fi:'fi-FI', cs:'cs-CZ', hu:'hu-HU', bg:'bg-BG', sr:'sr-RS', sk:'sk-SK',
  sw:'sw-KE', th:'th-TH', vi:'vi-VN', bn:'bn-BD', ta:'ta-IN', az:'az-AZ', ku:'ku-TR', ps:'ps-AF',
  ug:'ug-CN', am:'am-ET', ha:'ha-NG', so:'so-SO', af:'af-ZA', sq:'sq-AL', hy:'hy-AM', ka:'ka-GE',
  kk:'kk-KZ', uz:'uz-UZ', tl:'fil-PH' };
var RTL = ['ar','he','fa','ur','ps','ug','ku'];

/* ===== البلدان ولغاتها ===== */
var PLACES = [
  ['مصر',['ar']], ['السعودية',['ar']], ['الإمارات',['ar']], ['المغرب',['ar']], ['الجزائر',['ar']],
  ['تونس',['ar']], ['ليبيا',['ar']], ['السودان',['ar']], ['الأردن',['ar']], ['لبنان',['ar']],
  ['سوريا',['ar']], ['العراق',['ar','ku']], ['فلسطين',['ar']], ['الكويت',['ar']], ['قطر',['ar']],
  ['البحرين',['ar']], ['عُمان',['ar']], ['اليمن',['ar']], ['موريتانيا',['ar']], ['جيبوتي',['ar','so']],
  ['الصومال',['so','ar']], ['إريتريا',['am','ar']], ['تشاد',['fr','ar']],
  ['تركيا',['tr','ku']], ['إيران',['fa','ku','az']], ['أفغانستان',['ps','fa']], ['باكستان',['ur','ps','en']],
  ['الهند',['hi','bn','ta','ur','en']], ['بنغلاديش',['bn']], ['سريلانكا',['ta']], ['نيبال',['hi']],
  ['الصين',['zh-CN','ug']], ['تايوان',['zh-CN']], ['هونغ كونغ',['zh-CN','en']], ['اليابان',['ja']],
  ['كوريا الجنوبية',['ko']], ['إندونيسيا',['id']], ['ماليزيا',['ms','zh-CN','en']],
  ['سنغافورة',['en','ms','zh-CN','ta']], ['تايلاند',['th']], ['فيتنام',['vi']], ['الفلبين',['tl','en']],
  ['أذربيجان',['az','ru']], ['كازاخستان',['kk','ru']], ['أوزبكستان',['uz','ru']], ['قيرغيزستان',['ru']],
  ['روسيا',['ru']], ['أوكرانيا',['uk','ru']], ['بيلاروسيا',['ru']], ['جورجيا',['ka','ru']],
  ['أرمينيا',['hy','ru']], ['بولندا',['pl']], ['التشيك',['cs']], ['سلوفاكيا',['sk']], ['المجر',['hu']],
  ['رومانيا',['ro']], ['بلغاريا',['bg']], ['صربيا',['sr']], ['كرواتيا',['sr']], ['البوسنة',['sr']],
  ['ألبانيا',['sq']], ['اليونان',['el']], ['قبرص',['el','tr']],
  ['ألمانيا',['de']], ['النمسا',['de']], ['سويسرا',['de','fr','it']], ['فرنسا',['fr']],
  ['بلجيكا',['fr','nl','de']], ['هولندا',['nl']], ['لوكسمبورغ',['fr','de']], ['إسبانيا',['es']],
  ['البرتغال',['pt']], ['إيطاليا',['it']], ['مالطا',['en','it']],
  ['المملكة المتحدة',['en']], ['أيرلندا',['en']],
  ['الولايات المتحدة',['en','es']], ['كندا',['en','fr']], ['المكسيك',['es']], ['غواتيمالا',['es']],
  ['كوبا',['es']], ['جمهورية الدومينيكان',['es']], ['كولومبيا',['es']], ['فنزويلا',['es']],
  ['بيرو',['es']], ['تشيلي',['es']], ['الأرجنتين',['es']], ['البرازيل',['pt']],
  ['أستراليا',['en']], ['نيوزيلندا',['en']],
  ['جنوب أفريقيا',['en','af']], ['نيجيريا',['en','ha']], ['غانا',['en']], ['كينيا',['en','sw']],
  ['تنزانيا',['sw','en']], ['أوغندا',['en','sw']], ['رواندا',['en','sw']], ['إثيوبيا',['am']],
  ['الكاميرون',['fr','en']], ['السنغال',['fr']], ['ساحل العاج',['fr']], ['مالي',['fr']],
  ['النيجر',['fr']], ['بنين',['fr']], ['بوركينا فاسو',['fr']], ['غينيا',['fr']], ['مدغشقر',['fr']],
  ['السويد',['sv']], ['النرويج',['no']], ['الدنمارك',['da']], ['فنلندا',['fi','sv']],
  ['إسرائيل',['he','ar']], ['لاتفيا',['ru']], ['ليتوانيا',['ru']]
];
var ENNAME = { ar:'Arabic', en:'English', fr:'French', de:'German', es:'Spanish', it:'Italian', pt:'Portuguese',
  ru:'Russian', tr:'Turkish', ur:'Urdu', fa:'Persian', hi:'Hindi', id:'Indonesian', ms:'Malay', 'zh-CN':'Chinese',
  ja:'Japanese', ko:'Korean', he:'Hebrew', nl:'Dutch', pl:'Polish', uk:'Ukrainian', ro:'Romanian', el:'Greek',
  sv:'Swedish', da:'Danish', no:'Norwegian', fi:'Finnish', cs:'Czech', hu:'Hungarian', bg:'Bulgarian',
  sr:'Serbian', sk:'Slovak', sw:'Swahili', th:'Thai', vi:'Vietnamese', bn:'Bengali', ta:'Tamil', az:'Azerbaijani',
  ku:'Kurdish', ps:'Pashto', ug:'Uyghur', am:'Amharic', ha:'Hausa', so:'Somali', af:'Afrikaans', sq:'Albanian',
  hy:'Armenian', ka:'Georgian', kk:'Kazakh', uz:'Uzbek', tl:'Filipino' };
var HOME = {
  ar:'مصر', en:'الولايات المتحدة', fr:'فرنسا', de:'ألمانيا', es:'إسبانيا', it:'إيطاليا', pt:'البرتغال',
  ru:'روسيا', tr:'تركيا', ur:'باكستان', fa:'إيران', hi:'الهند', id:'إندونيسيا', ms:'ماليزيا',
  'zh-CN':'الصين', ja:'اليابان', ko:'كوريا الجنوبية', he:'إسرائيل', nl:'هولندا', pl:'بولندا',
  uk:'أوكرانيا', ro:'رومانيا', el:'اليونان', sv:'السويد', da:'الدنمارك', no:'النرويج', fi:'فنلندا',
  cs:'التشيك', hu:'المجر', bg:'بلغاريا', sr:'صربيا', sk:'سلوفاكيا', sw:'تنزانيا', th:'تايلاند',
  vi:'فيتنام', bn:'بنغلاديش', ta:'الهند', az:'أذربيجان', ku:'العراق', ps:'أفغانستان', ug:'الصين',
  am:'إثيوبيا', ha:'نيجيريا', so:'الصومال', af:'جنوب أفريقيا', sq:'ألبانيا', hy:'أرمينيا',
  ka:'جورجيا', kk:'كازاخستان', uz:'أوزبكستان', tl:'الفلبين'
};
(function(){ for (var i=0;i<PLACES.length;i++){ var c=PLACES[i][0], ls=PLACES[i][1];
  for (var j=0;j<ls.length;j++){ if (!HOME[ls[j]]) HOME[ls[j]] = c; } } })();

function norm(s){
  return String(s||'').toLowerCase()
    .replace(/[\u064B-\u0652\u0670\u0640]/g,'')
    .replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').trim();
}
function langLabel(c){ return LANG[c] || c || ''; }
function langMatch(code, q){
  if(norm(langLabel(code)).indexOf(q) !== -1) return true;
  var e = ENNAME[code];
  if(e && e.toLowerCase().indexOf(q) !== -1) return true;
  return String(code).toLowerCase() === q;
}
function placeOf(c){ return HOME[c] || ''; }
function isRtl(c){ return RTL.indexOf(c) !== -1; }
function bcp(c){ return BCP[c] || c || 'en-US'; }
function dirOf(c){ return isRtl(c) ? 'rtl' : 'ltr'; }

/* ===== الحالة ===== */
var KEY = 'lingua.v1', TKEY = 'lingua.theme';
var st = {
  from:'auto', detected:'', to:'en', last:null, busy:false,
  whyCache:null, wordCache:{}, listening:false, quota:false
};

var $ = function(id){ return document.getElementById(id); };
var inp=$('inp'), btnGo=$('btnGo'), btnMic=$('btnMic'), micLabel=$('micLabel'), statusEl=$('status'), statusText=$('statusText');
var msgsEl=$('msgs'), resEl=$('res'), metaEl=$('meta'), srcLine=$('srcLine'), outEl=$('out');
var whyBox=$('whyBox'), wcard=$('wcard'), srcVal=$('srcVal'), dstVal=$('dstVal');

/* ===== الشكل ===== */
var THEMES = ['dark','ivory','editorial'];
function applyTheme(t){
  if(THEMES.indexOf(t) === -1) t = 'dark';
  document.documentElement.setAttribute('data-theme', t);
  var meta = document.querySelector('meta[name="theme-color"]');
  if(meta) meta.setAttribute('content', t === 'dark' ? '#18232D' : (t === 'ivory' ? '#F6F1E5' : '#FFFFFF'));
  var sws = document.querySelectorAll('.sw');
  for(var i=0;i<sws.length;i++){ sws[i].classList.toggle('on', sws[i].getAttribute('data-t') === t); }
  try{ localStorage.setItem(TKEY, t); }catch(e){}
}
$('tsw').addEventListener('click', function(e){
  var b = e.target.closest ? e.target.closest('.sw') : null;
  if(!b) return;
  applyTheme(b.getAttribute('data-t'));
});

/* ===== الصوت ===== */
var VKEY = 'lingua.voice.v1';
var voiceCfg = { name: '', rate: 1, pitch: 1 };
(function(){
  try{
    var p = JSON.parse(localStorage.getItem(VKEY) || 'null');
    if(p){
      if(typeof p.name === 'string') voiceCfg.name = p.name;
      if(typeof p.rate === 'number' && p.rate >= 0.7 && p.rate <= 1.3) voiceCfg.rate = p.rate;
      if(typeof p.pitch === 'number' && p.pitch >= 0.7 && p.pitch <= 1.3) voiceCfg.pitch = p.pitch;
    }
  }catch(e){}
})();
function saveVoiceCfg(){ try{ localStorage.setItem(VKEY, JSON.stringify(voiceCfg)); }catch(e){} }
function voicesNow(){ try{ return (window.speechSynthesis && window.speechSynthesis.getVoices()) || []; }catch(e){ return []; } }
function normLang(l){ return String(l || '').replace('_', '-').toLowerCase(); }
function voiceScore(v, want){
  var vl = normLang(v.lang), wl = normLang(want);
  if(!vl || !wl) return -1;
  var s;
  if(vl === wl) s = 100;
  else if(vl.split('-')[0] === wl.split('-')[0]) s = 45;
  else return -1;
  if(v.localService === false) s += 30;
  var n = String(v.name || '').toLowerCase();
  if(/neural|natural|premium|enhanced|wavenet|studio/.test(n)) s += 25;
  if(/google/.test(n)) s += 12;
  if(/compact|espeak|pico|festival|robot/.test(n)) s -= 40;
  if(v.default) s += 4;
  return s;
}
function voicesFor(lang){
  var want = bcp(lang), arr = voicesNow(), out = [];
  for(var i = 0; i < arr.length; i++){ var s = voiceScore(arr[i], want); if(s > 0) out.push({ v: arr[i], s: s }); }
  out.sort(function(a, b){ return b.s - a.s; });
  var res = [];
  for(var j = 0; j < out.length; j++) res.push(out[j].v);
  return res;
}
function bestVoice(lang){ var l = voicesFor(lang); return l.length ? l[0] : null; }
function chosenVoice(lang){
  var arr = voicesNow(), want = normLang(bcp(lang)).split('-')[0];
  if(voiceCfg.name){
    for(var i = 0; i < arr.length; i++){
      if(arr[i].voiceURI === voiceCfg.name && normLang(arr[i].lang).split('-')[0] === want) return arr[i];
    }
  }
  return bestVoice(lang);
}
function voiceLabel(v){
  if(!v) return '';
  var net = (v.localService === false) ? 'شبكة' : 'محلي';
  return v.name + ' · ' + (v.lang || '') + ' · ' + net;
}
var SAMPLE = {
  ar: 'ده مثال لصوت القراءة على الجهاز.',
  en: 'This is a sample of how this voice reads a sentence.',
  de: 'Das ist ein Beispiel für diese Stimme.',
  fr: 'Voici un exemple de cette voix.',
  es: 'Esta es una muestra de esta voz.',
  it: 'Questo è un esempio di questa voce.',
  tr: 'Bu sesin bir örneği.',
  ja: 'これはこの声のサンプルです。',
  ko: '이 목소리의 예시입니다.',
  pt: 'Esta é uma amostra desta voz.',
  nl: 'Dit is een voorbeeld van deze stem.',
  pl: 'To jest przykład tego głosu.',
  uk: 'Це приклад цього голосу.',
  he: 'זו דוגמה לקול הזה.',
  ur: 'یہ اس آواز کی ایک مثال ہے۔',
  fa: 'این نمونه‌ای از این صدا است.',
  id: 'Ini contoh suara ini.',
  ms: 'Ini contoh suara ini.',
  ru: 'Это пример этого голоса.',
  hi: 'यह इस आवाज़ का एक नमूना है।',
  zh: '这是这个声音的示例。',
  ja: 'これはこの声の例です。',
  pt: 'Esta é uma amostra desta voz.',
  nl: 'Dit is een voorbeeld van deze stem.'
};
function sampleText(lang){ var k = normLang(bcp(lang)).split('-')[0]; return SAMPLE[k] || ''; }
function refreshVoices(){
  var v = voicesNow();
  if(v.length && typeof paintVoiceSettings === 'function') paintVoiceSettings();
}
if('speechSynthesis' in window){
  refreshVoices();
  try{ window.speechSynthesis.addEventListener('voiceschanged', refreshVoices); }catch(e){}
  window.speechSynthesis.onvoiceschanged = refreshVoices;
  setTimeout(refreshVoices, 300); setTimeout(refreshVoices, 1200); setTimeout(refreshVoices, 3000);
}
function splitSents(t){
  t = String(t || '');
  var out = [], cur = '';
  for(var i = 0; i < t.length; i++){
    var ch = t.charAt(i); cur += ch;
    if(ch === '\n'){ out.push(cur); cur = ''; continue; }
    if('.!?؟۔…'.indexOf(ch) !== -1){
      var nx = t.charAt(i + 1);
      if(nx === '' || /\s/.test(nx)){ out.push(cur); cur = ''; }
    }
  }
  if(cur) out.push(cur);
  var res = [];
  for(var j = 0; j < out.length; j++){ var s = out[j].replace(/\s+/g, ' ').trim(); if(s) res.push(s); }
  if(!res.length){ var only = t.trim(); if(only) res.push(only); }
  return res;
}
var spToken = 0;
function cancelSpeech(){ spToken++; try{ paraSpeakReset(); }catch(e){} try{ if(window.speechSynthesis) window.speechSynthesis.cancel(); }catch(e){} }
function noVoiceNote(lang){
  try{ showMsg('note', 'مفيش صوت مثبت للغة دي على الجهاز. الترجمة مكتوبة فوق.', null, null); }catch(e){}
  try{ talkHint('مفيش صوت للغة دي على الجهاز.'); }catch(e){}
}
function speakLines(lines, lang, opts){
  opts = opts || {};
  var myToken = ++spToken;
  var arr = [];
  for(var i = 0; i < lines.length; i++){
    var ss = splitSents(lines[i]);
    for(var j = 0; j < ss.length; j++) arr.push(ss[j]);
  }
  if(!('speechSynthesis' in window) || !arr.length){ if(opts.done) opts.done(); return; }
  var v = opts.voice || chosenVoice(lang);
  if(!v){ noVoiceNote(lang); if(opts.done) opts.done(); return; }
  var gap = (opts.gap === undefined) ? 190 : opts.gap;
  if(opts.onstart) opts.onstart();
  setTimeout(function(){
    if(myToken !== spToken) return;
    try{
      if(window.speechSynthesis && !window.speechSynthesis.speaking && !window.speechSynthesis.pending && !st.nudgedOnce){
        st.nudgedOnce = true;
        showMsg('note', 'المتصفح مش بيشغّل الصوت لوحده على الآيفون. دوس على زرار الصوت تاني.', null, null);
      }
    }catch(e){}
  }, 900);
  var k = 0;
  function step(){
    if(myToken !== spToken) return;
    if(k >= arr.length){ if(opts.done) opts.done(); return; }
    var text = arr[k++];
    var u = new SpeechSynthesisUtterance(text);
    try{ u.voice = v; }catch(e){}
    u.lang = bcp(lang);
    u.rate = voiceCfg.rate;
    u.pitch = voiceCfg.pitch;
    var fired = false;
    function fin(){ if(fired) return; fired = true; if(myToken !== spToken) return; setTimeout(step, gap); }
    u.onend = fin; u.onerror = fin;
    setTimeout(fin, Math.max(3500, text.length * 160));
    try{ window.speechSynthesis.speak(u); }catch(e){ fin(); }
  }
  step();
}
function speakText(text, lang, done){ speakLines([text], lang, { done: done }); }

/* ===== إعدادات الصوت ===== */
var setSheet = $('setSheet');
function paintVoiceSettings(){
  var sel = $('voiceSel');
  if(!sel) return;
  var lang = (st && (st.to || 'en')) || 'en';
  var list = voicesFor(lang);
  sel.innerHTML = '';
  var auto = document.createElement('option');
  auto.value = '';
  auto.textContent = 'الأفضل تلقائيًا';
  sel.appendChild(auto);
  var hasPick = false;
  for(var i = 0; i < list.length; i++){
    var o = document.createElement('option');
    o.value = list[i].voiceURI;
    o.textContent = voiceLabel(list[i]);
    sel.appendChild(o);
    if(voiceCfg.name && list[i].voiceURI === voiceCfg.name) hasPick = true;
  }
  if(!list.length){
    var none = document.createElement('option');
    none.value = '__none__';
    none.textContent = 'مفيش صوت للغة دي على الجهاز';
    sel.appendChild(none);
  }
  sel.value = hasPick ? voiceCfg.name : '';
  $('rateR').value = voiceCfg.rate;
  $('pitchR').value = voiceCfg.pitch;
  $('rateV').textContent = String(voiceCfg.rate);
  $('pitchV').textContent = String(voiceCfg.pitch);
  var pick = chosenVoice(lang);
  var n = voicesNow().length;
  $('voiceNote').textContent = pick
    ? ('الصوت المستخدم: ' + voiceLabel(pick) + ' · أصوات الجهاز: ' + n)
    : ('مفيش صوت مثبت للغة دي (أصوات الجهاز: ' + n + ').');
}
function sampleNow(){
  var lang = (st && (st.to || 'en')) || 'en';
  var txt = sampleText(lang);
  cancelSpeech();
  if(!txt){
    showMsg('note', 'مفيش عيّنة جاهزة للغة دي. تقدر تسمع ترجمة حقيقية بعد ما تترجم.', null, null);
    return;
  }
  speakLines([txt], lang, { gap: 0 });
}
if(setSheet){
  $('setBtn').addEventListener('click', function(){ setSheet.classList.remove('hidden'); paintVoiceSettings(); });
  $('setClose').addEventListener('click', function(){ setSheet.classList.add('hidden'); cancelSpeech(); });
  setSheet.addEventListener('click', function(e){ if(e.target === setSheet){ setSheet.classList.add('hidden'); cancelSpeech(); } });
  $('tsw2').addEventListener('click', function(e){ var b = e.target.closest ? e.target.closest('.sw') : null; if(b) applyTheme(b.getAttribute('data-t')); });
  $('voiceSel').addEventListener('change', function(){
    var v = this.value;
    voiceCfg.name = (v === '__none__') ? '' : v;
    saveVoiceCfg(); paintVoiceSettings(); sampleNow();
  });
  $('rateR').addEventListener('input', function(){ voiceCfg.rate = Number(this.value); $('rateV').textContent = this.value; });
  $('rateR').addEventListener('change', function(){ saveVoiceCfg(); sampleNow(); });
  $('pitchR').addEventListener('input', function(){ voiceCfg.pitch = Number(this.value); $('pitchV').textContent = this.value; });
  $('pitchR').addEventListener('change', function(){ saveVoiceCfg(); sampleNow(); });
  $('sampleBtn').addEventListener('click', sampleNow);
}


/* ===== الحفظ ===== */
function save(){
  try{
    localStorage.setItem(KEY, JSON.stringify({
      from: st.from, to: st.to, text: inp.value,
      last: st.last ? { r: st.last.r, text: st.last.text } : null
    }));
  }catch(e){}
}
function load(){
  var p=null;
  try{ p = JSON.parse(localStorage.getItem(KEY)||'null'); }catch(e){}
  var t=null;
  try{ t = localStorage.getItem(TKEY); }catch(e){}
  applyTheme(t || 'dark');
  if(!p) return;
  if(p.from) st.from = p.from;
  if(p.to) st.to = p.to;
  if(p.text) inp.value = p.text;
  if(p.last && p.last.r && p.last.r.translation){
    st.last = { r: p.last.r, text: p.last.text || inp.value };
    if(p.last.r.source_language && st.from === 'auto') st.detected = p.last.r.source_language;
  }
}

/* ===== عرض اللغات ===== */
function paintLangs(){
  var srcCode = st.from === 'auto' ? (st.detected || '') : st.from;
  if(st.from === 'auto'){
    srcVal.textContent = st.detected ? (langLabel(st.detected) + (placeOf(st.detected) ? ' · ' + placeOf(st.detected) : '')) : 'اكتشاف تلقائي';
  }else{
    srcVal.textContent = langLabel(st.from) + (placeOf(st.from) ? ' · ' + placeOf(st.from) : '');
  }
  dstVal.textContent = langLabel(st.to) + (placeOf(st.to) ? ' · ' + placeOf(st.to) : '');
  inp.setAttribute('dir', srcCode ? (isRtl(srcCode) ? 'rtl' : 'ltr') : 'auto');
  if(st.last){
    outEl.setAttribute('dir', dirOf(st.last.r.target_language));
    $('fb').setAttribute('dir', dirOf(st.last.r.target_language));
    $('cb').setAttribute('dir', dirOf(st.last.r.target_language));
  }
}

/* ===== ورقة اختيار اللغة ===== */
var sheet=$('sheet'), sheetList=$('sheetList'), qEl=$('q');
var picking = 'to';

function pickedValue(){
  if(picking === 'to') return st.to;
  if(picking === 'ta') return talk.a;
  if(picking === 'tb') return talk.b;
  return st.from;
}
function buildSheet(){
  var q = norm(qEl.value);
  var html = '';
  if(picking === 'from'){
    html += '<button class="crow" data-auto="1"><span class="cn">اكتشاف تلقائي</span>' +
      (st.from === 'auto' ? '<span class="check">✓</span>' : '') + '</button>';
  }
  var shown = 0;
  for(var i=0;i<PLACES.length;i++){
    var name = PLACES[i][0], langs = PLACES[i][1];
    var cMatch = !q || norm(name).indexOf(q) !== -1;
    var hits = [];
    for(var j=0;j<langs.length;j++){
      if(!q || cMatch || langMatch(langs[j], q)) hits.push(langs[j]);
    }
    if(!hits.length) continue;
    shown++;
    html += '<button class="crow" data-c="'+i+'"><span class="cn">'+name+'</span>'+
      '<svg class="ch" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 9.5l6 6 6-6"/></svg></button>';
    html += '<div class="langs'+(q?'':' hidden')+'" id="cl'+i+'">';
    for(var k=0;k<hits.length;k++){
      var code = hits[k];
      var sel = pickedValue() === code;
      html += '<button class="lrow'+(sel?' sel':'')+'" data-l="'+code+'">'+langLabel(code)+
        (sel?'<span class="check">✓</span>':'')+'</button>';
    }
    html += '</div>';
  }
  if(!shown) html += '<div class="empty">مفيش بلد أو لغة بالاسم ده</div>';
  sheetList.innerHTML = html;
}
function openSheet(which){
  picking = which; qEl.value = ''; buildSheet();
  var cur = pickedValue();
  for(var i = 0; i < PLACES.length; i++){
    if(PLACES[i][1].indexOf(cur) === -1) continue;
    var box = $('cl' + i), row = sheetList.querySelector('[data-c="' + i + '"]');
    if(box){ box.classList.remove('hidden'); if(row) row.classList.add('open'); }
    break;
  }
  sheet.classList.remove('hidden');
  setTimeout(function(){
    try{ qEl.focus(); }catch(e){}
    var sel = sheetList.querySelector('.lrow.sel');
    if(sel && sel.scrollIntoView){ try{ sel.scrollIntoView({ block: 'center' }); }catch(e){} }
  }, 60);
}
function closeSheet(){ sheet.classList.add('hidden'); }

$('swapBtn').addEventListener('click', function(){
  var from = st.from === 'auto' ? (st.detected || '') : st.from;
  if(!from){ showMsg('note', 'اختار لغة المصدر الأول، وبعدين أعكس.', null, null); return; }
  var to = st.to;
  st.to = from; st.from = to; st.detected = to;
  paintLangs(); save();
});
$('srcBtn').addEventListener('click', function(){ openSheet('from'); });
$('dstBtn').addEventListener('click', function(){ openSheet('to'); });
$('taBtn').addEventListener('click', function(){ openSheet('ta'); });
$('tbBtn').addEventListener('click', function(){ openSheet('tb'); });
$('sheetClose').addEventListener('click', closeSheet);
sheet.addEventListener('click', function(e){ if(e.target === sheet) closeSheet(); });
qEl.addEventListener('input', buildSheet);
sheetList.addEventListener('click', function(e){
  var t = e.target.closest ? e.target.closest('button') : null;
  if(!t) return;
  if(t.hasAttribute('data-auto')){ st.from='auto'; st.detected=''; closeSheet(); paintLangs(); save(); return; }
  if(t.hasAttribute('data-l')){
    var code = t.getAttribute('data-l');
    if(picking === 'to') st.to = code;
    else if(picking === 'ta') talk.a = code;
    else if(picking === 'tb') talk.b = code;
    else { st.from = code; st.detected = code; }
    closeSheet(); paintLangs(); paintTalk(); save(); return;
  }
  if(t.hasAttribute('data-c')){
    var box = $('cl' + t.getAttribute('data-c'));
    if(box){ box.classList.toggle('hidden'); t.classList.toggle('open', !box.classList.contains('hidden')); }
  }
});

/* ===== البيئة: متصفح جوه تطبيق ولا لأ ===== */
var TRANSPORT = (function(){
  var ua = navigator.userAgent || '';
  var inApp = /(WhatsApp|FBAN|FBAV|FB_IAB|Instagram|Line\/|Twitter|Telegram|MicroMessenger|Snapchat)/i.test(ua)
    || (/Android/i.test(ua) && /; wv\)/i.test(ua));
  var canStream = (typeof window.ReadableStream === 'function')
    && (typeof window.TextDecoder === 'function')
    && (typeof Response !== 'undefined') && ('body' in Response.prototype);
  return { inApp: inApp, stream: canStream && !inApp, canStream: canStream, ua: ua };
})();
function errText(e){
  var c = (e && e.code) || 'unknown';
  var map = {
    quota: 'الحصة اليومية خلصت.',
    rate: 'الموديل مشغول دلوقتي.',
    network: 'مفيش اتصال بالشبكة.',
    timeout: 'الموديل اتأخر عن الوقت.',
    empty: 'مفيش ترجمة رجعت.',
    model: 'الموديل رفض الطلب.',
    stream: 'الاتصال اتقطع في نص الرد.',
    auth: 'مفتاح الخدمة مش شغال.'
  };
  return (map[c] || 'حصلت مشكلة في الترجمة.') + ' (' + c + ')';
}
var BACKOFF = [5000, 10000, 20000, 40000];
function prim(c){ return String(c || '').toLowerCase().replace('_', '-').split('-')[0]; }
function mostlyArabic(t){
  var ar = String(t || '').match(/[\u0600-\u06FF]/g);
  var letters = String(t || '').match(/[A-Za-z\u0600-\u06FF]/g);
  if(!ar || !letters) return false;
  return (ar.length / letters.length) >= 0.6;
}
function sameLanguage(text, from, to){
  var p = prim(to);
  if(!p) return false;
  if(from && from !== 'auto') return prim(from) === p;
  if(p === 'ar') return mostlyArabic(text);
  return false;
}
function noNeedNote(){
  try{ showMsg('note', 'النص ده بنفس لغة الهدف، مفيش حاجة تترجم. سايبه زي ما هو.', null, null); }catch(e){}
}
function waitText(w, kind){
  var s = (w % 1000 === 0) ? String(w / 1000) : (w / 1000).toFixed(1);
  if(kind === 'rate') return 'المزوّد مشغول، هستنى ' + s + ' ثانية…';
  return 'الاتصال اتقطع، بحاول تاني بعد ' + s + ' ثانية…';
}
async function withRate(fn, onWait){
  var soft = 0;
  for(var i = 0; i <= BACKOFF.length; i++){
    try{ return await fn(); }
    catch(e){
      var c = e && e.code;
      if(c === 'rate' && i < BACKOFF.length){
        var w = BACKOFF[i];
        if(onWait) onWait(w, i + 1, 'rate');
        await new Promise(function(r){ setTimeout(r, w); });
        continue;
      }
      if((c === 'timeout' || c === 'network' || c === 'stream') && soft < 2){
        soft++;
        var w2 = 1500 * soft;
        if(onWait) onWait(w2, soft, 'soft');
        await new Promise(function(r){ setTimeout(r, w2); });
        continue;
      }
      throw e;
    }
  }
}
async function plainTranslate(text, from, to, ms){
  var d = await callWorker({ text: text, from: from, to: to }, ms || 45000);
  if(!d || !d.translation) throw { code: 'empty' };
  return {
    text: d.translation,
    meta: { from: d.source_language || '', to: to, pair_tested: !!d.pair_tested,
            conf: d.source_confidence, fixed: d.normalized_source || d.corrected || text },
    regs: d.registers || null
  };
}

/* ===== أدوات ===== */
function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g, function(c){
  return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
function showMsg(kind, text, btnLabel, btnFn){
  var d = document.createElement('div');
  d.className = 'msg ' + kind;
  var p = document.createElement('div'); p.textContent = text; d.appendChild(p);
  if(btnLabel){
    var b = document.createElement('button'); b.textContent = btnLabel;
    b.addEventListener('click', function(){ d.remove(); btnFn(); });
    d.appendChild(b);
  }
  msgsEl.appendChild(d);
  return d;
}
function clearMsgs(){ msgsEl.innerHTML = ''; }
function setStatus(text){
  if(!text){ statusEl.classList.add('hidden'); return; }
  statusText.textContent = text;
  statusEl.classList.remove('hidden');
}
function wordsHtml(text, lang, ctx){
  var bare = String(lang || '').toLowerCase();
  if(bare.indexOf('zh') === 0 || bare.indexOf('ja') === 0){
    var chars = String(text||'').split('');
    var hz = '';
    for(var z = 0; z < chars.length; z++){
      var ch = chars[z];
      if(/[\u3400-\u9FFF\u3040-\u30FF]/.test(ch)){
        hz += '<span class="w" data-w="' + esc(ch) + '" data-l="' + esc(lang) + '" data-c="' + esc(ctx) + '">' + esc(ch) + '</span>';
      }else{
        hz += esc(ch);
      }
    }
    return hz;
  }
  var parts = String(text||'').split(/(\s+)/);
  var h = '';
  for(var i=0;i<parts.length;i++){
    var p = parts[i];
    if(!p) continue;
    if(/^\s+$/.test(p)){ h += p; continue; }
    var clean = p.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu,'');
    if(!clean){ h += esc(p); continue; }
    h += '<span class="w" data-w="'+esc(clean)+'" data-l="'+esc(lang)+'" data-c="'+esc(ctx)+'">'+esc(p)+'</span>';
  }
  return h;
}
function typeOut(el, text, lang, done){
  var words = String(text||'').split(/\s+/).filter(Boolean);
  if(words.length < 2){ el.innerHTML = wordsHtml(text, lang, text); if(done) done(); return; }
  var step = Math.max(16, Math.min(46, 620 / words.length));
  var i = 0, acc = '';
  el.textContent = '';
  var tm = setInterval(function(){
    acc += (i ? ' ' : '') + words[i];
    el.textContent = acc;
    i++;
    if(i >= words.length){ clearInterval(tm); el.innerHTML = wordsHtml(text, lang, text); if(done) done(); }
  }, step);
}

/* ===== النداء ===== */
async function callWorker(body, ms){
  var ctl = new AbortController();
  var tm = setTimeout(function(){ ctl.abort(); }, ms || 30000);
  var r;
  try{
    r = await fetch(WORKER, { method:'POST', headers:{'Content-Type':'application/json'},
      body: JSON.stringify(body), signal: ctl.signal });
  }catch(e){
    clearTimeout(tm);
    throw { code: (e && e.name === 'AbortError') ? 'timeout' : 'network' };
  }
  clearTimeout(tm);
  var d = null;
  try{ d = await r.json(); }catch(e){ d = null; }
  if(!r.ok || (d && d.error)) throw { code: (d && d.error) || (r.status === 429 ? 'quota' : 'model'), status: r.status };
  if(!d) throw { code: 'bad' };
  return d;
}
function explainCode(){
  var s = st.from === 'auto' ? st.detected : st.from;
  if(s === 'ar' || st.to === 'ar') return st.to === 'ar' ? 'en' : 'ar';
  return 'en';
}

function splitSentences(t){
  var raw = String(t || '');
  if(/\n/.test(raw.trim())){
    var outL = [];
    var lines = raw.split(/\n+/);
    for(var q = 0; q < lines.length; q++){
      var part = splitSentences(lines[q]);
      for(var w = 0; w < part.length; w++) outL.push(part[w]);
    }
    return outL;
  }
  var s = raw.replace(/\s+/g, ' ').trim();
  if(!s) return [];
  var ABBR = /(\b(?:Mr|Mrs|Ms|Dr|Prof|St|vs|etc|e\.g|i\.e|No|Fig|approx|Inc|Ltd)\.)$/i;
  var out = [], buf = '', i = 0;
  while(i < s.length){
    var ch = s[i];
    buf += ch;
    if('.!?؟۔…'.indexOf(ch) !== -1){
      var before = buf.slice(0, -1);
      var isDecimal = ch === '.' && /\d$/.test(before) && /\d/.test(s[i+1] || '');
      var isInitial = ch === '.' && /(^|\s)[A-Z]$/.test(before);
      var isAbbr = ch === '.' && ABBR.test(buf);
      var j = i + 1;
      while(j < s.length && '"\')]»”’.!?'.indexOf(s[j]) !== -1){ buf += s[j]; j++; }
      var endOk = (j >= s.length) || /\s/.test(s[j]);
      if(!isDecimal && !isInitial && !isAbbr && endOk){ out.push(buf.trim()); buf = ''; }
      i = j; continue;
    }
    i++;
  }
  if(buf.trim()) out.push(buf.trim());
  var capped = [];
  for(var q2 = 0; q2 < out.length; q2++){
    var piece = out[q2];
    while(piece.length > 1400){
      var cut = piece.lastIndexOf(' ', 1400);
      if(cut < 400) cut = 1400;
      capped.push(piece.slice(0, cut).trim());
      piece = piece.slice(cut).trim();
    }
    if(piece) capped.push(piece);
  }
  out = capped;
  return out.filter(function(x){ return x.replace(/[^\p{L}\p{N}]/gu, '').length > 0; });
}

async function streamOne(text, context, onMeta, onToken, from, to, fresh){
  var F = from || st.from, T = to || st.to;
  var budget = Math.min(90000, 20000 + String(text || '').length * 200);
  if(!TRANSPORT.stream){
    var pr = await plainTranslate(text, F, T, budget);
    if(onMeta) onMeta(pr.meta);
    if(onToken) onToken(pr.text);
    return pr.text.trim();
  }
  var ctl = new AbortController();
  var tm = setTimeout(function(){ ctl.abort(); }, budget);
  var res;
  try{
    res = await fetch(WORKER, { method:'POST', headers:{'Content-Type':'application/json'},
      body: JSON.stringify({ mode:'stream', text: text, from: F, to: T, context: context || '', fresh: !!fresh }),
      signal: ctl.signal });
  }catch(e){
    clearTimeout(tm);
    throw { code: (e && e.name === 'AbortError') ? 'timeout' : 'network' };
  }
  clearTimeout(tm);
  /* لو المتصفح مايعرفش يقرا الستريم، بنرجع لنداء عادي بنفس النتيجة */
  if(res.ok && (!res.body || !res.body.getReader)){
    var plain = await callWorker({ text: text, from: F, to: T }, 45000);
    var txt = (plain && plain.translation) || '';
    if(!txt) throw { code: 'empty' };
    if(onMeta) onMeta({ from: plain.source_language, to: T, pair_tested: plain.pair_tested,
      conf: plain.source_confidence, fixed: plain.normalized_source || text });
    if(onToken) onToken(txt);
    return txt.trim();
  }
  if(!res.ok || !res.body){
    var e = null; try{ e = await res.json(); }catch(x){}
    throw { code: (e && e.error) || 'model' };
  }
  var reader = res.body.getReader(), dec = new TextDecoder(), buf = '', acc = '';
  var gotAny = false;
  var dogMs = Math.min(30000, Math.max(7000, 5000 + String(text || '').length * 60));
  var dog = setTimeout(function(){ if(!gotAny){ try{ ctl.abort(); }catch(e){} } }, dogMs);
  while(true){
    var r = await reader.read().catch(function(e){ throw { code: 'stream' }; });
    if(r.done) break;
    gotAny = true; clearTimeout(dog);
    buf += dec.decode(r.value, { stream: true });
    var i;
    while((i = buf.indexOf('\n\n')) !== -1){
      var raw = buf.slice(0, i); buf = buf.slice(i + 2);
      var ev = '', data = '';
      var lns = raw.split('\n');
      for(var j=0;j<lns.length;j++){
        if(lns[j].indexOf('event:') === 0) ev = lns[j].slice(6).trim();
        else if(lns[j].indexOf('data:') === 0) data += lns[j].slice(5).trim();
      }
      if(!data) continue;
      var d = null; try{ d = JSON.parse(data); }catch(x){ continue; }
      if(ev === 'meta'){ if(onMeta) onMeta(d); }
      else if(ev === 'token'){ acc += (d.t || ''); if(onToken) onToken(acc); }
      else if(ev === 'error'){ throw { code: 'stream' }; }
    }
  }
  clearTimeout(dog);
  return acc.trim();
}

var multiSents = [], multiOut = [];
var paraSpeak = { i: null };
function paraSpeakReset(){
  paraSpeak.i = null;
  var bs = document.querySelectorAll('[data-msay]');
  for(var i = 0; i < bs.length; i++) bs[i].textContent = 'اسمع';
}
function paraSpeakToggle(i){
  var txt = multiOut[i] || '';
  if(!txt) return;
  if(paraSpeak.i === i){ cancelSpeech(); return; }
  var lang = st.to;
  if(!chosenVoice(lang)){ noVoiceNote(lang); return; }
  cancelSpeech();
  paraSpeak.i = i;
  var bs = document.querySelectorAll('[data-msay]');
  for(var k = 0; k < bs.length; k++){
    bs[k].textContent = (Number(bs[k].getAttribute('data-msay')) === i) ? 'وقف' : 'اسمع';
  }
  speakLines([txt], lang, { done: function(){ if(paraSpeak.i === i) paraSpeakReset(); } });
}

function fillCard(i, txt){
  var o = $('o' + i);
  if(o){ o.innerHTML = wordsHtml(txt, st.to, txt); }
  multiOut[i] = txt;
}
function paraCards(sents){
  var mEl = $('multi');
  var h = '';
  for(var i = 0; i < sents.length; i++){
    var srcDir = (st.from === 'auto' && !st.detected) ? 'auto' : dirOf(st.from === 'auto' ? st.detected : st.from);
    h += '<div class="card scard"><div class="srcline2" dir="' + srcDir + '">' + esc(sents[i]) + '</div>' +
      '<div class="out2" id="o' + i + '" dir="' + dirOf(st.to) + '" lang="' + esc(bcp(st.to)) + '"><div class="skel" style="width:62%"></div><div class="skel" style="width:38%"></div></div>' +
      '<div class="actsrow2"><button class="a2" data-msay="' + i + '">اسمع</button><button class="a2" data-why="' + i + '">ليه؟</button></div>' +
      '<div class="why2 hidden" id="w' + i + '"></div></div>';
  }
  mEl.innerHTML = h;
}
async function paraStream(sents, map){
  var ctl = new AbortController();
  var budget = Math.min(150000, 25000 + String(sents.join(' ')).length * 150);
  var tm = setTimeout(function(){ try{ ctl.abort(); }catch(e){} }, budget);
  var res;
  try{
    res = await fetch(WORKER, { method:'POST', headers:{'Content-Type':'application/json'},
      body: JSON.stringify({ mode:'para', sentences: sents, from: st.from, to: st.to }), signal: ctl.signal });
  }catch(e){
    clearTimeout(tm);
    throw { code: (e && e.name === 'AbortError') ? 'timeout' : 'network' };
  }
  if(!res.ok || !res.body){
    clearTimeout(tm);
    var e = null; try{ e = await res.json(); }catch(x){}
    throw { code: (e && e.error) || (res.status === 429 ? 'quota' : 'model') };
  }
  var reader = res.body.getReader(), dec = new TextDecoder(), buf = '', filled = 0;
  try{
    while(true){
      var r = await reader.read();
      if(r.done) break;
      buf += dec.decode(r.value, { stream: true });
      var i;
      while((i = buf.indexOf('\n\n')) !== -1){
        var raw = buf.slice(0, i); buf = buf.slice(i + 2);
        var ev = '', data = '';
        var lns = raw.split('\n');
        for(var j = 0; j < lns.length; j++){
          if(lns[j].indexOf('event:') === 0) ev = lns[j].slice(6).trim();
          else if(lns[j].indexOf('data:') === 0) data += lns[j].slice(5).trim();
        }
        if(!data) continue;
        var d = null; try{ d = JSON.parse(data); }catch(x){ continue; }
        if(ev === 'meta'){
          if(d.from && st.from === 'auto') st.detected = d.from;
          if(typeof d.conf === 'number') st.paraConf = d.conf;
          applyMeta({ from: d.from, pair_tested: d.pair_tested, conf: d.conf, fixed: '' });
          paintLangs();
        }else if(ev === 'line'){
          if(d.t){ var idx = map ? map[d.i] : d.i; if(idx === undefined) idx = d.i; fillCard(idx, d.t); cacheOne(sents[d.i], d.t); filled++; }
        }else if(ev === 'error'){ throw { code: (d && d.code) || 'stream' }; }
      }
    }
  }catch(err){
    try{ reader.cancel(); }catch(x){}
    throw err;
  }finally{
    clearTimeout(tm);
  }
  return filled;
}
async function paraPlain(sents, map){
  var d = await callWorker({ mode:'parajson', sentences: sents, from: st.from, to: st.to },
    scaleMs(60000, 180000, sents.join(' '), 250, 400));
  if(d.from && st.from === 'auto') st.detected = d.from;
  if(typeof d.conf === 'number') st.paraConf = d.conf;
  applyMeta({ from: d.from, pair_tested: d.pair_tested, conf: d.conf, fixed: '' });
  paintLangs();
  var filled = 0;
  for(var i = 0; i < sents.length; i++){
    if(d.lines && d.lines[i]){ var idx = map ? map[i] : i; if(idx === undefined) idx = i; fillCard(idx, d.lines[i]); cacheOne(sents[i], d.lines[i]); filled++; }
  }
  return filled;
}
async function paraSequential(sents){
  for(var i = 0; i < sents.length; i++){
    if(multiOut[i]) continue;
    setStatus('بيترجم جملة ' + (i + 1) + ' من ' + sents.length + '…');
    try{
      var txt = await withRate(function(){
        return streamOne(sents[i], i ? sents[i-1] : '', null, function(acc){
          var o = $('o' + i); if(o){ if(o.querySelector('.skel')) o.innerHTML = ''; o.textContent = acc; }
        });
      }, function(w, a, k){ setStatus(waitText(w, k)); });
      if(txt){ fillCard(i, txt); cacheOne(sents[i], txt); }
      else { var o = $('o' + i); if(o) o.textContent = 'مفيش ترجمة رجعت.'; }
    }catch(e){
      var o2 = $('o' + i);
      if(o2) o2.textContent = errText(e);
    }
  }
}

async function translateMulti(text, sents, fresh){
  if(st.busy) return;
  st.busy = true; btnGo.disabled = true;
  clearMsgs(); setStatus('');
  multiSents = sents; multiOut = []; st.paraConf = null;
  resEl.classList.remove('hidden');
  $('singleCard').classList.add('hidden');
  $('multi').classList.remove('hidden');
  paraCards(sents);
  var filled = 0;
  if(sameLanguage(text, st.from, st.to)){
    for(var q = 0; q < sents.length; q++) fillCard(q, sents[q]);
    noNeedNote();
    setStatus('');
    st.busy = false; if(!st.quota) btnGo.disabled = false;
    paintLangs(); save();
    return;
  }
  var send = [], map = [], cachedN = 0;
  for(var qq = 0; qq < sents.length; qq++){
    var cc = fresh ? null : devCacheGet(cacheKey(st.from, st.to, sents[qq]));
    if(cc && cc.translation){ fillCard(qq, cc.translation); cachedN++; }
    else { send.push(sents[qq]); map.push(qq); }
  }
  if(!send.length){
    setStatus('');
    if(cachedN) showMsg('note', 'الترجمة دي كانت محفوظة من قبل، رجعتها من غير ما أطلبها تاني.', null, null);
    st.busy = false; if(!st.quota) btnGo.disabled = false;
    paintLangs(); save();
    return;
  }
  var CHUNK = 10;
  try{
    for(var c0 = 0; c0 < send.length; c0 += CHUNK){
      var part = send.slice(c0, c0 + CHUNK), pmap = map.slice(c0, c0 + CHUNK);
      setStatus(send.length > CHUNK
        ? ('بيترجم ' + (c0 + 1) + '–' + Math.min(send.length, c0 + CHUNK) + ' من ' + send.length + ' جملة…')
        : ('بيترجم ' + send.length + ' جملة…'));
      filled += TRANSPORT.stream ? await paraStream(part, pmap) : await paraPlain(part, pmap);
    }
    filled += cachedN;
    if(typeof st.paraConf === 'number' && st.paraConf < 0.6){
      showMsg('warn', 'النص اللي اتسمع مش واضح. صحّحه فوق وبعدين ترجم تاني.', null, null);
    }
  }catch(e){
    if(e && e.code === 'quota'){
      st.quota = true; btnGo.disabled = true;
      showMsg('err', errText(e), null, null);
      setStatus('');
      st.busy = false;
      paintLangs(); save();
      return;
    }
    filled = cachedN;
  }
  if(filled < sents.length){
    setStatus('بنكمل جملة جملة…');
    await paraSequential(sents);
  }
  setStatus('');
  paintLangs(); save();
  st.busy = false;
  if(!st.quota) btnGo.disabled = false;
}

function scaleMs(base, cap, text, perChar, free){
  var n = String(text || '').length;
  var extra = Math.max(0, n - (free || 0)) * (perChar || 0);
  return Math.min(cap, Math.round(base + extra));
}
function cacheKey(from, to, text){ return (from === 'auto' ? '?' : from) + '|' + to + '|' + text; }
function cacheOne(src, tr){
  if(!src || !tr) return;
  devCacheSet(cacheKey(st.from, st.to, src), {
    translation: tr, registers: {},
    normalized_source: src,
    source_confidence: null,
    source_language: (st.from === 'auto' ? (st.detected || '') : st.from),
    target_language: st.to, pair_tested: true
  });
}
var DCACHE = 'lingua.dcache.v1';
function devCacheGet(k){
  try{
    var m = JSON.parse(localStorage.getItem(DCACHE) || '{}');
    var e = m[k];
    if(!e) return null;
    if(Date.now() - e.ts > 86400000) return null;
    return e.r;
  }catch(e){ return null; }
}
function devCacheSet(k, r){
  try{
    var m = JSON.parse(localStorage.getItem(DCACHE) || '{}');
    m[k] = { ts: Date.now(), r: r };
    var keys = Object.keys(m);
    if(keys.length > 40){
      keys.sort(function(a,b){ return m[a].ts - m[b].ts; });
      for(var i=0;i<keys.length-40;i++) delete m[keys[i]];
    }
    localStorage.setItem(DCACHE, JSON.stringify(m));
  }catch(e){}
}

function startCard(){
  resEl.classList.remove('hidden');
  $('multi').classList.add('hidden'); $('multi').innerHTML = '';
  $('singleCard').classList.remove('hidden');
  metaEl.innerHTML = '';
  srcLine.classList.add('hidden'); srcLine.innerHTML = '';
  outEl.textContent = ''; outEl.setAttribute('dir', dirOf(st.to)); outEl.setAttribute('lang', bcp(st.to));
  $('fb').textContent = ''; $('cb').textContent = '';
  $('fb').classList.add('hidden'); $('cb').classList.add('hidden');
  $('fh').querySelector('.ar').textContent = '+';
  $('ch').querySelector('.ar').textContent = '+';
  whyBox.classList.add('hidden'); whyBox.innerHTML = ''; whyBox.dataset.loading = '0';
  wcard.classList.add('hidden');
  st.whyCache = null; st.wordCache = {};
}
function applyMeta(m){
  var pills = [];
  if(m.from) pills.push('<span class="pill">'+esc(langLabel(m.from))+(placeOf(m.from)?' · '+esc(placeOf(m.from)):'')+'</span>');
  if(!m.pair_tested) pills.push('<span class="pill">زوج لسه مش متجرب</span>');
  metaEl.innerHTML = pills.join('');
  var fixed = m.fixed || '';
  if(fixed && fixed !== inp.value.trim()){
    srcLine.classList.remove('hidden');
    srcLine.setAttribute('dir', dirOf(m.from || st.from));
    srcLine.innerHTML = wordsHtml(fixed, m.from || st.from, fixed);
  }else{
    srcLine.classList.add('hidden');
    srcLine.innerHTML = '';
  }
}
function memPill(){
  var old = document.getElementById('memPill');
  if(old) old.remove();
  var b = document.createElement('button');
  b.id = 'memPill';
  b.className = 'pill mem';
  b.textContent = 'من الذاكرة';
  b.title = 'ترجمها من جديد';
  b.addEventListener('click', function(){ translateNow(true); });
  metaEl.appendChild(b);
}
function afterResult(r){
  clearMsgs();
  if(st.autoSpeak){
    st.autoSpeak = false;
    setTimeout(function(){ speakSingleNow(); }, 80);
  }
  if(typeof r.source_confidence === 'number' && r.source_confidence < 0.6){
    showMsg('warn', 'النص اللي اتسمع مش واضح. صحّحه فوق وبعدين ترجم تاني.', null, null);
  }
  try{
    var srcTxt = (st.last && st.last.text) || inp.value;
    var srcLang = prim(r.source_language || (st.from === 'auto' ? '' : st.from));
    if(r && r.translation && srcTxt && prim(r.target_language) !== srcLang
      && norm(r.translation) === norm(srcTxt) && srcTxt.trim().length > 2){
      showMsg('warn', 'الموديل رجّع نفس النص من غير ترجمة. جرّب تقطّعه لجمل أقصر.', null, null);
    }
  }catch(e){}
}

function render(r, fresh){
  if(!r) return;
  startCard();
  applyMeta({ from: r.source_language, pair_tested: r.pair_tested, fixed: r.normalized_source,
    conf: (typeof r.source_confidence === 'number' ? r.source_confidence : null) });
  outEl.setAttribute('lang', bcp(r.target_language || st.to));
  outEl.innerHTML = wordsHtml(r.translation || '', r.target_language || st.to, r.translation || '');
  paintRegs();
}

async function translateNow(fresh, keepTries){
  fresh = (fresh === true);
  if(!keepTries) st.rateTries = 0;
  if(!st.autoListen && !st.autoSpeak) st.autoSpeak = false;
  if(st.busy) return;
  var text = inp.value.trim();
  if(!text){ inp.focus(); return; }
  var sents = splitSentences(text);
  if(sents.length > 1){ translateMulti(text, sents, fresh); return; }
  if(!/[\p{L}\p{N}]/u.test(text)){
    st.busy = true; btnGo.disabled = true;
    clearMsgs(); setStatus('');
    var rawR = { translation: text, registers: {}, normalized_source: text,
      source_confidence: 1, source_language: (st.from === 'auto' ? st.to : st.from),
      target_language: st.to, pair_tested: true };
    st.last = { r: rawR, text: text };
    startCard();
    outEl.innerHTML = wordsHtml(text, st.to, text);
    showMsg('note', 'مفيش كلام في النص ده، سايبه زي ما هو.', null, null);
    paintLangs(); save();
    st.busy = false; if(!st.quota) btnGo.disabled = false;
    return;
  }
  if(sameLanguage(text, st.from, st.to)){
    st.busy = true; btnGo.disabled = true;
    clearMsgs(); setStatus('');
    var sameR = { translation: text, registers: {}, normalized_source: text,
      source_confidence: 1, source_language: (st.from === 'auto' ? st.to : st.from),
      target_language: st.to, pair_tested: true };
    st.last = { r: sameR, text: text };
    startCard();
    applyMeta({ from: sameR.source_language, pair_tested: true, fixed: text, conf: 1 });
    outEl.innerHTML = wordsHtml(text, st.to, text);
    afterResult(sameR); paintLangs(); save();
    noNeedNote();
    st.busy = false; btnGo.disabled = false;
    return;
  }
  st.busy = true; btnGo.disabled = true;
  clearMsgs(); setStatus('');

  var key = cacheKey(st.from, st.to, text);
  var cached = fresh ? null : devCacheGet(key);
  if(cached){
    if(cached.source_language && st.from === 'auto') st.detected = cached.source_language;
    st.last = { r: cached, text: text };
    startCard();
    applyMeta({ from: cached.source_language, pair_tested: cached.pair_tested,
      fixed: cached.normalized_source, conf: cached.source_confidence });
    outEl.innerHTML = wordsHtml(cached.translation, cached.target_language, cached.translation);
    memPill();
    afterResult(cached); paintLangs(); save();
    st.busy = false; btnGo.disabled = false;
    return;
  }

  startCard();
  if(!TRANSPORT.stream){
    setStatus('بيترجم…');
    try{
      var pr = await withRate(function(){ return plainTranslate(text, st.from, st.to, scaleMs(45000, 150000, text, 300, 200)); },
        function(w, a, k){ setStatus(waitText(w, k)); });
      setStatus('');
      if(pr.meta.from && st.from === 'auto') st.detected = pr.meta.from;
      meta = pr.meta; acc = pr.text;
      applyMeta(meta); paintLangs();
      var rr0 = { translation: acc.trim(), registers: pr.regs || {},
        normalized_source: meta.fixed, source_confidence: (typeof meta.conf === 'number' ? meta.conf : null),
        source_language: meta.from || (st.from === 'auto' ? '' : st.from), target_language: st.to,
        pair_tested: !!meta.pair_tested };
      outEl.innerHTML = wordsHtml(rr0.translation, st.to, rr0.translation);
      st.last = { r: rr0, text: text };
      devCacheSet(key, rr0);
      setStatus(''); afterResult(rr0); save();
      st.busy = false; btnGo.disabled = false;
      return;
    }catch(e){
      setStatus('');
      showMsg('err', errText(e), 'حاول تاني', function(){ st.busy = false; btnGo.disabled = false; translateNow(); });
      st.busy = false; btnGo.disabled = false;
      return;
    }
  }
  var t0 = Date.now(), gotFirst = false, acc = '';
  var meta = { from: '', to: st.to, pair_tested: false, conf: null, fixed: '' };
  setStatus('بيترجم…');
  var ticker = setInterval(function(){
    if(!gotFirst) setStatus('الموديل بيفكر… ' + Math.round((Date.now()-t0)/1000) + 'ث');
  }, 400);
  var ctl = new AbortController();
  var tm = setTimeout(function(){ ctl.abort(); }, 45000);
  try{
    var res = await fetch(WORKER, { method:'POST', headers:{'Content-Type':'application/json'},
      body: JSON.stringify({ mode:'stream', text: text, from: st.from, to: st.to, fresh: !!fresh }), signal: ctl.signal });
    if(res.ok && (!res.body || !res.body.getReader)){
      var plain = await callWorker({ text: text, from: st.from, to: st.to }, scaleMs(45000, 150000, text, 300, 200));
      if(!plain || !plain.translation) throw { code: 'empty' };
      acc = plain.translation;
      gotFirst = true; clearInterval(ticker); setStatus('');
      meta = { from: plain.source_language || '', to: plain.target_language || st.to, pair_tested: !!plain.pair_tested,
        conf: plain.source_confidence, fixed: plain.normalized_source || text };
      if(meta.from && st.from === 'auto') st.detected = meta.from;
      applyMeta(meta); paintLangs();
      var rrF = { translation: acc.trim(), registers: plain.registers || {},
        normalized_source: meta.fixed || text,
        source_confidence: (typeof meta.conf === 'number' ? meta.conf : null),
        source_language: meta.from || (st.from === 'auto' ? '' : st.from),
        target_language: meta.to || st.to, pair_tested: !!meta.pair_tested };
      outEl.setAttribute('dir', dirOf(rrF.target_language || st.to));
      outEl.setAttribute('lang', bcp(rrF.target_language || st.to));
      outEl.innerHTML = wordsHtml(rrF.translation, rrF.target_language || st.to, rrF.translation);
      st.last = { r: rrF, text: text };
      st.rateTries = 0;
      devCacheSet(key, rrF);
      afterResult(rrF); paintLangs(); save();
      return;
    }
    if(!res.ok || !res.body){
      var e = null;
      try{ e = await res.json(); }catch(x){}
      throw { code: (e && e.error) || (res.status === 429 ? 'quota' : 'model') };
    }
    var reader = (res.body && res.body.getReader) ? res.body.getReader() : null;
    var dec = new TextDecoder();
    var buf = '';
    while(reader){
      var r = await reader.read();
      if(r.done) break;
      buf += dec.decode(r.value, { stream: true });
      var i;
      while((i = buf.indexOf('\n\n')) !== -1){
        var raw = buf.slice(0, i); buf = buf.slice(i + 2);
        var ev = '', data = '';
        var lns = raw.split('\n');
        for(var j=0;j<lns.length;j++){
          var ln = lns[j];
          if(ln.indexOf('event:') === 0) ev = ln.slice(6).trim();
          else if(ln.indexOf('data:') === 0) data += ln.slice(5).trim();
        }
        if(!data) continue;
        var d = null;
        try{ d = JSON.parse(data); }catch(x){ continue; }
        if(ev === 'meta'){
          meta = d;
          if(meta.from && st.from === 'auto') st.detected = meta.from;
          applyMeta(meta); paintLangs();
          if(meta.mem) memPill();
        }else if(ev === 'token'){
          if(!gotFirst){ gotFirst = true; clearInterval(ticker); setStatus(''); }
          acc += (d.t || '');
          outEl.textContent = acc;
        }else if(ev === 'error'){
          throw { code: 'stream' };
        }
      }
    }
    clearTimeout(tm); clearInterval(ticker); setStatus('');
    var clean = acc.trim();
    if(!clean) throw { code: 'empty' };
    var rr = {
      translation: clean,
      registers: {},
      normalized_source: meta.fixed || text,
      source_confidence: (typeof meta.conf === 'number' ? meta.conf : null),
      source_language: meta.from || (st.from === 'auto' ? '' : st.from),
      target_language: st.to,
      pair_tested: !!meta.pair_tested
    };
    outEl.setAttribute('dir', dirOf(rr.target_language || st.to));
    outEl.setAttribute('lang', bcp(rr.target_language || st.to));
    outEl.innerHTML = wordsHtml(clean, rr.target_language || st.to, clean);
    st.last = { r: rr, text: text };
    st.rateTries = 0;
    if(!meta.mem) devCacheSet(key, rr);
    afterResult(rr);
    paintLangs(); save();
  }catch(e){
    clearTimeout(tm); clearInterval(ticker); setStatus('');
    if(e && e.name === 'AbortError') e = { code: 'timeout' };
    if(e && (e.name === 'TypeError' || /Failed to fetch|Load failed|NetworkError/i.test(e.message || ''))) e = { code: 'network' };
    if(e.code === 'rate' && (st.rateTries || 0) < BACKOFF.length){
      var w = BACKOFF[st.rateTries || 0];
      st.rateTries = (st.rateTries || 0) + 1;
      setStatus(waitText(w, 'rate'));
      st.busy = false; btnGo.disabled = false;
      setTimeout(function(){ translateNow(false, true); }, w);
      return;
    }
    if(e.code === 'quota'){
      st.quota = true; btnGo.disabled = true;
      showMsg('err', 'الحصة اليومية خلصت. الترجمة ترجع بكرة.', null, null);
    }else if(e.code === 'timeout'){
      showMsg('err', 'الموديل مارجعش في الوقت. النص زي ما هو، حاول تاني.', 'حاول تاني', function(){
        st.busy = false; btnGo.disabled = false; translateNow(); });
    }else if(e.code === 'network'){
      showMsg('err', 'مفيش اتصال. النص زي ما هو، حاول تاني.', 'حاول تاني', function(){
        st.busy = false; btnGo.disabled = false; translateNow(); });
    }else{
      try{ console.error('lingua-translate-failed', (e && e.code) || 'unknown', (e && e.name) || ''); }catch(x){}
      showMsg('err', errText(e), 'حاول تاني', function(){
        st.busy = false; btnGo.disabled = false; translateNow(); });
    }
    if(st.last) render(st.last.r, false);
  }finally{
    st.busy = false;
    if(!st.quota) btnGo.disabled = false;
  }
}
btnGo.addEventListener('click', function(){ translateNow(false); });

function paintRegs(){
  var r = st.last ? st.last.r : null;
  if(!r) return;
  $('fb').textContent = (r.registers && r.registers.formal) || 'مارجعتش صيغة رسمية. دوس تاني.';
  $('cb').textContent = (r.registers && r.registers.casual) || 'مارجعتش صيغة يومية. دوس تاني.';
  $('fb').setAttribute('dir', dirOf(r.target_language));
  $('cb').setAttribute('dir', dirOf(r.target_language));
}
function loadRegs(which){
  var r = st.last ? st.last.r : null;
  if(!r) return;
  if(r.registers && r.registers[which]){ paintRegs(); return; }
  var body = which === 'formal' ? $('fb') : $('cb');
  body.classList.remove('hidden');
  body.innerHTML = '<div class="skel" style="width:82%"></div><div class="skel" style="width:58%"></div>';
  callWorker({ mode:'regs', text: r.normalized_source, translation: r.translation, to: r.target_language },
    scaleMs(32000, 90000, (r.translation || ''), 60, 300))
    .then(function(d){
      r.registers = { formal: d.formal || '', casual: d.casual || '' };
      paintRegs(); save();
    })
    .catch(function(e){
      body.textContent = e.code === 'quota' ? 'الحصة اليومية خلصت.' : 'مارجعتش. دوس تاني.';
    });
}
$('fh').addEventListener('click', function(){
  var b = $('fb');
  if(!b.classList.contains('hidden')){ b.classList.add('hidden'); this.querySelector('.ar').textContent = '+'; return; }
  this.querySelector('.ar').textContent = '−';
  loadRegs('formal');
});
$('ch').addEventListener('click', function(){
  var b = $('cb');
  if(!b.classList.contains('hidden')){ b.classList.add('hidden'); this.querySelector('.ar').textContent = '+'; return; }
  this.querySelector('.ar').textContent = '−';
  loadRegs('casual');
});

/* ===== ليه؟ ===== */
$('btnWhy').addEventListener('click', async function(){
  if(!st.last) return;
  if(st.whyCache){ whyBox.classList.remove('hidden'); return; }
  if(whyBox.dataset.loading === '1') return;
  whyBox.dataset.loading = '1';
  whyBox.classList.remove('hidden');
  whyBox.innerHTML = '<div class="skel" style="width:60%"></div><div class="skel" style="width:92%"></div><div class="skel" style="width:74%"></div>';
  var r = st.last.r;
  try{
    var d = await callWorker({ mode:'why', text: r.normalized_source, source: r.source_language,
      translation: r.translation, to: r.target_language, explain: explainCode() }, 32000);
    var w = d.why || {};
    st.whyCache = w;
    var h = '<dl>';
    if(w.literal) h += '<dt>المعنى الحرفي</dt><dd>'+esc(w.literal)+'</dd>';
    if(w.choice) h += '<dt>ليه الكلمات دي</dt><dd>'+esc(w.choice)+'</dd>';
    if(w.idiom) h += '<dt>تعبير اصطلاحي</dt><dd>'+esc(w.idiom)+'</dd>';
    if(w.alternative) h += '<dt>ترجمة تانية ممكنة</dt><dd>'+esc(w.alternative)+'</dd>';
    h += '</dl>';
    whyBox.innerHTML = h;
  }catch(e){
    whyBox.innerHTML = '';
    whyBox.classList.add('hidden');
    showMsg('err', e.code === 'quota' ? 'الحصة اليومية خلصت، والشرح مش هيرجع دلوقتي.' : 'الشرح مارجعش. حاول تاني.', null, null);
  }finally{
    whyBox.dataset.loading = '0';
  }
});

/* ===== بطاقة كلمة ===== */
function closeWord(){ wcard.classList.add('hidden'); }
document.addEventListener('click', async function(e){
  var t = e.target.closest ? e.target.closest('.w') : null;
  if(!t) return;
  var word = t.getAttribute('data-w'), lang = t.getAttribute('data-l'), ctx = t.getAttribute('data-c') || '';
  if(!word) return;
  var key = lang + '|' + word + '|' + ctx.slice(0,40);
  var on = document.querySelectorAll('.w.on');
  for(var i=0;i<on.length;i++) on[i].classList.remove('on');
  t.classList.add('on');
  showWordCard();
  if(st.wordCache[key]){ paintWord(st.wordCache[key], lang); return; }
  loadWord(word, lang, ctx, key);
});

function showWordCard(){
  wcard.classList.remove('hidden');
  if(wcard.scrollIntoView){ try{ wcard.scrollIntoView({ block: 'nearest' }); }catch(e){} }
}

async function loadWord(word, lang, ctx, key){
  showWordCard();
  wcard.innerHTML = '<div class="wh"><div class="ww">'+esc(word)+'</div>'+
    '<button class="x" id="wclose" aria-label="إغلاق">✕</button></div>'+
    '<div class="skel" style="width:70%"></div><div class="skel" style="width:45%"></div><div class="skel" style="width:86%"></div>';
  $('wclose').addEventListener('click', closeWord);
  try{
    var d = await callWorker({ mode:'word', word: word, sentence: ctx, lang: lang,
      translation: (lang === st.to ? '' : (st.last ? st.last.r.translation : '')),
      to: lang, explain: explainCode() }, 32000);
    st.wordCache[key] = d.word || {};
    paintWord(st.wordCache[key], lang);
  }catch(err){
    wcard.innerHTML = '<div class="wh"><div class="ww">'+esc(word)+'</div>'+
      '<button class="x" id="wclose" aria-label="إغلاق">✕</button></div>'+
      '<div class="kv" style="color:var(--danger)">'+(err.code === 'quota' ? 'الحصة اليومية خلصت.' : 'البطاقة مارجعتش.')+'</div>'+
      '<button class="a2" id="wretry">حاول تاني</button>';
    $('wclose').addEventListener('click', closeWord);
    $('wretry').addEventListener('click', function(){ loadWord(word, lang, ctx, key); });
  }
}

function paintWord(w, lang){
  var ex = explainCode();
  var h = '<div class="wh"><div class="ww" dir="'+dirOf(lang)+'">'+esc(w.word)+'</div>'+
    '<button class="save" id="wsave">احفظ</button>'+
    '<button class="x" id="wclose" aria-label="إغلاق">✕</button></div><div class="row2">';
  if(w.pos) h += '<span class="pill" dir="'+dirOf(ex)+'">'+esc(w.pos)+'</span>';
  if(w.cefr) h += '<span class="pill">'+esc(w.cefr)+'</span>';
  h += '</div>';
  if(w.meaning_here) h += '<div class="kv" dir="'+dirOf(ex)+'"><b>المعنى هنا</b>'+esc(w.meaning_here)+'</div>';
  if(w.example) h += '<div class="kv" dir="'+dirOf(lang)+'"><b>جملة جديدة</b>'+esc(w.example)+'</div>';
  if(w.near_miss) h += '<div class="kv" dir="'+dirOf(ex)+'"><b>خد بالك</b>'+esc(w.near_miss)+'</div>';
  wcard.innerHTML = h;
  $('wclose').addEventListener('click', closeWord);
  var sb = $('wsave');
  var already = findWord(w.word, lang);
  if(already) sb.textContent = 'محفوظة';
  sb.addEventListener('click', function(){
    if(findWord(w.word, lang)){ sb.textContent = 'محفوظة'; return; }
    WORDS.unshift({ w: w.word, m: w.meaning_here || '', pos: w.pos || '', cefr: w.cefr || '',
      ex: w.example || '', nm: w.near_miss || '', lang: lang, ts: Date.now() });
    saveWords(); paintWords();
    sb.textContent = 'اتحفظت';
    setTimeout(function(){ sb.textContent = 'محفوظة'; }, 1200);
  });
}

/* ===== نسخ ونطق ===== */
$('btnCopy').addEventListener('click', function(){
  if(!st.last) return;
  var txt = st.last.r.translation, b = this;
  function ok(){ b.textContent = 'اتنسخ'; setTimeout(function(){ b.textContent = 'انسخ'; }, 1400); }
  function fallback(){
    var ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta);
    ta.select(); try{ document.execCommand('copy'); ok(); }catch(e){} ta.remove();
  }
  if(navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(ok, fallback);
  else fallback();
});
var singleSpeaking = false;
function setSpeakLabel(on){ $('btnSpeak').textContent = on ? 'وقف' : 'اسمع'; }
function speakSingleNow(){
  if(!st.last || !('speechSynthesis' in window)) return;
  var lang = st.last.r.target_language || st.to;
  if(!chosenVoice(lang)){ noVoiceNote(lang); return; }
  cancelSpeech();
  singleSpeaking = true; setSpeakLabel(true);
  speakLines([st.last.r.translation], lang, {
    done: function(){ singleSpeaking = false; setSpeakLabel(false); }
  });
}
$('btnSpeak').addEventListener('click', function(){
  if(singleSpeaking){
    cancelSpeech();
    singleSpeaking = false; setSpeakLabel(false);
    return;
  }
  speakSingleNow();
});


/* ===== المايك ===== */
var mrec = null, micBase = '';
(function(){
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if(!SR){ btnMic.disabled = true; micLabel.textContent = 'مفيش مايك'; return; }
  mrec = new SR();
  mrec.interimResults = true; mrec.continuous = false;
  mrec.onstart = function(){ st.listening = true; btnMic.classList.add('rec'); micLabel.textContent = 'وقف'; setStatus('بيسمع…'); };
  mrec.onend = function(){
    st.listening = false; btnMic.classList.remove('rec'); micLabel.textContent = 'مايك'; setStatus('');
    var heard = inp.value.trim();
    if(st.autoListen && heard && heard !== micBase){
      st.autoListen = false;
      st.autoSpeak = true;
      translateNow(false);
    }else{
      st.autoListen = false;
    }
  };
  mrec.onerror = function(){ st.listening = false; btnMic.classList.remove('rec'); micLabel.textContent = 'مايك'; setStatus('');
    showMsg('warn', 'المايك ماشتغلش. اكتب النص بداله.', null, null); };
  mrec.onresult = function(ev){
    var t = '';
    for(var i=0;i<ev.results.length;i++) t += ev.results[i][0].transcript;
    t = t.trim();
    if(!t) return;
    inp.value = micBase ? (micBase + ' ' + t) : t;
    clearMsgs();
    save();
  };
})();
btnMic.addEventListener('click', function(){
  if(!mrec) return;
  if(st.listening){ try{ mrec.stop(); }catch(e){} return; }
  var srcCode = st.from === 'auto' ? (st.detected || 'ar') : st.from;
  st.autoListen = true;
  micBase = inp.value.trim();
  mrec.lang = bcp(srcCode);
  try{ mrec.start(); }catch(e){ showMsg('warn','المايك ماشتغلش. اكتب النص بداله.',null,null); }
});

/* ===== التبويبات ===== */
var VIEWS = ['translate','talk','words'];
var currentView = 'translate';
function setView(v){
  if(VIEWS.indexOf(v) === -1) v = 'translate';
  currentView = v;
  for(var i=0;i<VIEWS.length;i++){
    var sec = $('view' + VIEWS[i].charAt(0).toUpperCase() + VIEWS[i].slice(1));
    if(sec) sec.classList.toggle('hidden', VIEWS[i] !== v);
  }
  var ts = document.querySelectorAll('.tab');
  for(var j=0;j<ts.length;j++){
    var on = ts[j].getAttribute('data-v') === v;
    ts[j].classList.toggle('on', on);
    ts[j].setAttribute('aria-selected', on ? 'true' : 'false');
  }
  if(v === 'words') paintWords();
  if(v === 'talk') paintTalk();
  if(v !== 'talk') stopTalk();
  try{ localStorage.setItem('lingua.view', v); }catch(e){}
}
(function(){
  var c = document.getElementById('copyLink');
  if(!c) return;
  c.addEventListener('click', function(){
    var u = location.href;
    function ok(){ c.textContent = 'اتنسخ'; setTimeout(function(){ c.textContent = 'انسخ اللينك'; }, 1400); }
    if(navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(u).then(ok, function(){});
    else { var t = document.createElement('textarea'); t.value = u; document.body.appendChild(t); t.select(); try{ document.execCommand('copy'); ok(); }catch(e){} t.remove(); }
  });
})();
$('tabs').addEventListener('click', function(e){
  var b = e.target.closest ? e.target.closest('.tab') : null;
  if(b) setView(b.getAttribute('data-v'));
});

/* ===== الكلمات ===== */
var WORDS = [];
function loadWords(){ try{ WORDS = JSON.parse(localStorage.getItem('lingua.words')||'[]') || []; }catch(e){ WORDS = []; } }
function saveWords(){ try{ localStorage.setItem('lingua.words', JSON.stringify(WORDS)); }catch(e){} }
function findWord(w, lang){
  for(var i=0;i<WORDS.length;i++){ if(WORDS[i].w === w && WORDS[i].lang === lang) return WORDS[i]; }
  return null;
}
var wq = '';
function paintWords(){
  var ul = $('wlist');
  var wrap = $('wsearchWrap');
  if(wrap) wrap.classList.toggle('hidden', WORDS.length < 8);
  var q = wq.toLowerCase();
  var shown = 0, h = '';
  for(var i=0;i<WORDS.length;i++){
    var it = WORDS[i];
    if(q){
      var hay = (String(it.w||'') + ' ' + String(it.m||'') + ' ' + String(it.pos||'')).toLowerCase();
      if(hay.indexOf(q) === -1) continue;
    }
    shown++;
    h += '<li class="witem" data-i="'+i+'"><div class="wm">'+
      '<div class="ww" dir="'+dirOf(it.lang)+'">'+esc(it.w)+'</div>'+
      (it.m ? '<div class="wd" dir="'+dirOf(explainCode())+'">'+esc(it.m)+'</div>' : '')+
      '<div class="wmeta">'+
        (it.pos ? '<span class="pill" dir="'+dirOf(explainCode())+'">'+esc(it.pos)+'</span>' : '')+
        (it.cefr ? '<span class="pill">'+esc(it.cefr)+'</span>' : '')+
        '<span class="pill">'+esc(langLabel(it.lang))+'</span>'+
      '</div></div>'+
      '<div class="wacts"><button class="wsay" data-say="'+i+'" aria-label="اسمع">اسمع</button>'+
      '<button class="del" data-del="'+i+'" aria-label="امسح">✕</button></div></li>';
  }
  ul.innerHTML = h;
  $('wcount').textContent = !WORDS.length ? '' : (q ? (shown + ' من ' + WORDS.length + ' كلمة') : (WORDS.length + ' كلمة'));
  $('wempty').classList.toggle('hidden', WORDS.length > 0);
  var nm = $('wnomatch');
  if(nm) nm.classList.toggle('hidden', !(q && shown === 0 && WORDS.length > 0));
  $('btnReview').disabled = !WORDS.length;
}
var wsearchEl = $('wsearch');
if(wsearchEl) wsearchEl.addEventListener('input', function(){ wq = this.value.trim(); paintWords(); });
$('wlist').addEventListener('click', function(e){
  var sy = e.target.closest ? e.target.closest('[data-say]') : null;
  if(sy){
    var it = WORDS[Number(sy.getAttribute('data-say'))];
    if(it){
      if(!chosenVoice(it.lang)){ noVoiceNote(it.lang); return; }
      cancelSpeech();
      speakLines([it.w], it.lang, { gap: 0 });
    }
    return;
  }
  var d = e.target.closest ? e.target.closest('[data-del]') : null;
  if(!d) return;
  var idx = Number(d.getAttribute('data-del'));
  var gone = WORDS[idx];
  WORDS.splice(idx, 1);
  saveWords(); paintWords();
  if(gone){
    showMsg('note', 'اتمسحت «' + gone.w + '».', 'رجّعها', function(){
      WORDS.splice(Math.min(idx, WORDS.length), 0, gone);
      saveWords(); paintWords();
    });
  }
});

/* ===== المراجعة ===== */
var rv = { q:[], i:0, known:0, again:0 };
function startReview(){
  if(!WORDS.length) return;
  rv.q = WORDS.slice();
  for(var i=rv.q.length-1;i>0;i--){ var j = Math.floor(Math.random()*(i+1)); var t = rv.q[i]; rv.q[i] = rv.q[j]; rv.q[j] = t; }
  rv.i = 0; rv.known = 0; rv.again = 0; rv.total = rv.q.length; rv.seen = {}; rv.requeued = {};
  $('rv').classList.remove('hidden');
  showRv();
}
function showRv(){
  while(rv.i < rv.q.length && rv.q[rv.i] && findWord(rv.q[rv.i].w, rv.q[rv.i].lang) === null) rv.i++;
  if(rv.i >= rv.q.length){
    $('rvWord').textContent = 'خلصت';
    $('rvProg').textContent = 'عرفت ' + rv.known + ' من ' + (rv.total || rv.q.length) +
      (rv.again ? (' · هتراجع ' + rv.again + ' تاني') : '');
    $('rvBack').classList.add('hidden');
    $('rvActs1').classList.remove('hidden');
    $('rvActs2').classList.add('hidden');
    $('rvShow').textContent = 'اقفل';
    $('rvShow').dataset.done = '1';
    return;
  }
  var it = rv.q[rv.i];
  $('rvProg').textContent = (rv.i+1) + ' / ' + rv.q.length;
  $('rvWord').textContent = it.w;
  $('rvWord').setAttribute('dir', dirOf(it.lang));
  var back = '';
  if(it.m) back += '<div>' + esc(it.m) + '</div>';
  if(it.ex) back += '<div style="margin-top:10px;font-size:14px;color:var(--muted2)" dir="'+dirOf(it.lang)+'">' + esc(it.ex) + '</div>';
  if(it.nm) back += '<div style="margin-top:10px;font-size:13px">' + esc(it.nm) + '</div>';
  $('rvBack').innerHTML = back;
  $('rvBack').setAttribute('dir', dirOf(explainCode()));
  $('rvBack').classList.add('hidden');
  $('rvActs1').classList.remove('hidden');
  $('rvActs2').classList.add('hidden');
  $('rvShow').textContent = 'اعرض المعنى';
  $('rvShow').dataset.done = '0';
}
$('btnReview').addEventListener('click', startReview);
$('rvClose').addEventListener('click', function(){ $('rv').classList.add('hidden'); });
$('rvShow').addEventListener('click', function(){
  if(this.dataset.done === '1'){ $('rv').classList.add('hidden'); return; }
  $('rvBack').classList.remove('hidden');
  $('rvActs1').classList.add('hidden');
  $('rvActs2').classList.remove('hidden');
});
$('rvKnown').addEventListener('click', function(){
  var w = rv.q[rv.i];
  var k = w ? (w.w + '|' + w.lang) : '';
  rv.seen = rv.seen || {};
  if(!k || !rv.seen[k]){ rv.seen[k] = 1; rv.known++; }
  rv.i++; showRv();
});
$('rvAgain').addEventListener('click', function(){
  rv.again++;
  var w = rv.q[rv.i];
  var k = w ? (w.w + '|' + w.lang) : '';
  rv.requeued = rv.requeued || {};
  if(w && !rv.requeued[k]){ rv.requeued[k] = 1; rv.q.push(w); }
  rv.i++; showRv();
});

/* ===== المحادثة ===== */
var talk = { a:'ar', b:'en', side:'a', turns:[], listening:false, speaking:false, busy:false, lastSpoken:'' };
function paintTalk(){
  $('taVal').textContent = langLabel(talk.a) + (placeOf(talk.a) ? ' · ' + placeOf(talk.a) : '');
  $('tbVal').textContent = langLabel(talk.b) + (placeOf(talk.b) ? ' · ' + placeOf(talk.b) : '');
  $('micALab').textContent = langLabel(talk.a);
  $('micBLab').textContent = langLabel(talk.b);
}
function talkHint(t){ $('talkHint').textContent = t; }
function paintTurns(){
  var groups = [];
  for(var i = 0; i < talk.turns.length; i++){
    var t = talk.turns[i];
    var g = groups.length ? groups[groups.length - 1] : null;
    if(!g || g.sess !== t.sess){ g = { sess: t.sess, from: t.from, to: t.to, items: [] }; groups.push(g); }
    g.items.push({ t: t, i: i });
  }
  var h = '';
  for(var gi = groups.length - 1; gi >= 0; gi--){
    var g2 = groups[gi];
    var speaking = (speakState.sess === g2.sess);
    h += '<div class="turn"><div class="tside">' + esc(langLabel(g2.from)) + ' → ' + esc(langLabel(g2.to)) +
      '<button class="a2 speakbtn" data-speak="' + g2.sess + '">' + (speaking ? 'وقف' : 'اسمع') + '</button></div>';
    for(var k = 0; k < g2.items.length; k++){
      var it = g2.items[k].t, idx = g2.items[k].i;
      h += '<div class="tline">' + (it.failed
        ? '<div class="tt" style="font-size:13px;color:var(--danger)">' + esc(it.err || 'حصلت مشكلة.') + ' <button class="a2" data-retry="' + idx + '">حاول تاني</button></div>'
        : '<div class="tsrc" dir="' + dirOf(it.from) + '">' + esc(it.src || '') + '</div><div class="tt" dir="' + dirOf(it.to) + '">' + esc(it.tr || '…') + '</div>' +
          (it.partial ? '<div class="tnote"><span class="pill">الجملة ناقصة</span><button class="a2" data-retry="' + idx + '">حاول تاني</button></div>' : '')) + '</div>';
    }
    h += '</div>';
  }
  $('turns').innerHTML = h;
}
function normTxt(s){
  return String(s||'').toLowerCase()
    .replace(/[\u064B-\u0652\u0670\u0640]/g,'')
    .replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه')
    .replace(/[^\p{L}\p{N}]+/gu,' ').trim();
}
function looksLikeEcho(t){
  var a = normTxt(t), b = normTxt(talk.lastSpoken);
  if(!a || !b) return false;
  if(a === b) return true;
  if(a.length > 8 && (b.indexOf(a) !== -1 || a.indexOf(b) !== -1)) return true;
  return false;
}
var trec = null;
var rec = { active:false, side:'a', t0:0, timer:null, session:0, done:0 };
var chain = Promise.resolve();

(function(){
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if(!SR) return;
  trec = new SR();
  trec.interimResults = true;
  trec.continuous = true;
  trec.onstart = function(){ markMic(rec.side, true); };
  trec.onend = function(){
    markMic(rec.side, false);
    /* لو لسه بيسجل وماوقفش بنفسه، نرجع نشغله — مش بنوقف التسجيل لوحده */
    if(rec.active && !talk.speaking){
      setTimeout(function(){ if(rec.active && !talk.speaking){ try{ trec.start(); }catch(e){} } }, 200);
    }
  };
  trec.onerror = function(ev){
    markMic(rec.side, false);
    var e = ev && ev.error;
    if(e === 'not-allowed'){ rec.active = false; endRecBar(); talkHint('المايك مرفوض من المتصفح.'); }
    else if(e === 'no-speech'){ /* سكوت: بنكمل */ }
    else if(e === 'aborted'){ /* إحنا اللي وقفنا */ }
    else talkHint('المايك وقف. دوس تاني.');
  };
  trec.onresult = function(ev){
    var interim = '';
    for(var i=ev.resultIndex;i<ev.results.length;i++){
      var r = ev.results[i];
      var txt = (r[0] && r[0].transcript || '').trim();
      if(r.isFinal){
        if(txt && !looksLikeEcho(txt)) addChunk(txt);
      }else{
        interim += txt;
      }
    }
    var live = $('recLive');
    if(live) live.textContent = interim;
  };
})();

function markMic(side, on){
  var el = $(side === 'a' ? 'micA' : 'micB');
  if(el) el.classList.toggle('rec', !!on);
}
function startRecBar(){
  var bar = $('recBar');
  if(bar) bar.classList.remove('hidden');
  var t = $('recTime');
  clearInterval(rec.timer);
  rec.timer = setInterval(function(){
    if(!rec.active) return;
    var s = Math.round((Date.now() - rec.t0) / 1000);
    var m = Math.floor(s / 60);
    if(t) t.textContent = m + ':' + ('0' + (s % 60)).slice(-2);
  }, 500);
}
function endRecBar(){
  clearInterval(rec.timer);
  var bar = $('recBar');
  if(bar) bar.classList.add('hidden');
  var live = $('recLive');
  if(live) live.textContent = '';
}
function paintRecCount(){
  var c = $('recCount');
  if(!c) return;
  var total = 0, done = 0;
  for(var i=0;i<talk.turns.length;i++){
    var t = talk.turns[i];
    if(t.sess === rec.session){ total++; if(t.tr || t.failed) done++; }
  }
  c.textContent = total ? (done + '/' + total + ' مقطع') : 'مفيش مقاطع لسه';
}
var TERM_RE = /[.!?\u061F\u06D4\u2026]["')\]]?\s*$/;
function normSrc(t){ return String(t || '').replace(/\s+/g, ' ').trim(); }
function joinSrc(a, b){ return normSrc(normSrc(a) + ' ' + normSrc(b)); }
function stripAr(t){
  return String(t || '').toLowerCase()
    .replace(/[\u064B-\u0652\u0670\u0640\u06D6-\u06ED]/g, '')
    .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
    .replace(/\u0649/g, '\u064A').replace(/\u0629/g, '\u0647')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}
function srcWords(t){ var s = stripAr(t); return s ? s.split(' ').filter(Boolean) : []; }
function wordSim(a, b){
  if(a === b) return 1;
  var m = a.length, n = b.length;
  if(Math.abs(m - n) > 2) return 0;
  var prev = [], cur = [], i, j;
  for(j = 0; j <= n; j++) prev[j] = j;
  for(i = 1; i <= m; i++){
    cur[0] = i;
    for(j = 1; j <= n; j++){
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1));
    }
    for(j = 0; j <= n; j++) prev[j] = cur[j];
  }
  return 1 - (prev[n] / (Math.max(m, n) || 1));
}
function fuzzyOverlapJoin(a, b){
  var A = srcWords(a), B = srcWords(b);
  if(A.length < 2 || B.length < 2) return null;
  var bestK = 0;
  for(var k = Math.min(B.length, 8); k >= 2; k--){
    var tb = B.slice(0, k), best = 0;
    var stMin = Math.max(0, A.length - k - 6);
    for(var st = stMin; st + k <= A.length; st++){
      var atEnd = (st + k === A.length);
      if(!atEnd && k < 3) continue;
      var sum = 0;
      for(var i = 0; i < k; i++) sum += wordSim(A[st + i], tb[i]);
      var avg = sum / k;
      if(avg > best) best = avg;
    }
    if(best >= 0.72){ bestK = k; break; }
  }
  if(!bestK) return null;
  var rest = B.slice(bestK);
  if(!rest.length) return normSrc(a);
  return normSrc(String(a).trim() + ' ' + rest.join(' '));
}
function overlapJoin(a, b){
  var A = normSrc(a), B = normSrc(b);
  if(!A || !B) return null;
  var max = Math.min(A.length, B.length);
  for(var k = max; k >= 4; k--){
    if(A.slice(-k).toLowerCase() === B.slice(0, k).toLowerCase()) return A + B.slice(k);
  }
  return null;
}
function lastTurnOfSession(){
  for(var i = talk.turns.length - 1; i >= 0; i--){ if(talk.turns[i].sess === rec.session) return { t: talk.turns[i], i: i }; }
  return null;
}
function ctxBefore(i){
  for(var k = i - 1; k >= 0; k--){ if(talk.turns[k].sess === rec.session && talk.turns[k].tr) return talk.turns[k].tr; }
  return '';
}
var pendingTail = { turn: null, timer: null };
function flushTail(){
  if(pendingTail.timer){ clearTimeout(pendingTail.timer); pendingTail.timer = null; }
  var turn = pendingTail.turn;
  pendingTail.turn = null;
  if(!turn) return;
  var idx = talk.turns.indexOf(turn);
  var ctx = idx > 0 ? ctxBefore(idx) : '';
  chain = chain.then(function(){ return translateChunk(turn, ctx); }).catch(function(){});
}
function addChunk(text){
  var from = talk[rec.side], to = talk[rec.side === 'a' ? 'b' : 'a'];
  var txt = normSrc(text);
  if(!txt) return;
  var last = lastTurnOfSession();
  if(last){
    var lt = last.t;
    var joined = overlapJoin(lt.src, txt) || fuzzyOverlapJoin(lt.src, txt);
    var words = normSrc(txt).split(' ').length;
    if(joined && normSrc(joined) === normSrc(lt.src)) return;
    var cont = joined || (words <= 4 ? joinSrc(lt.src, txt) : null);
    if(cont){
      lt.src = cont;
      lt.tr = ''; lt.failed = false; lt.err = ''; lt.partial = false;
      pendingTail.turn = lt;
      if(pendingTail.timer) clearTimeout(pendingTail.timer);
      pendingTail.timer = setTimeout(flushTail, 900);
      paintTurns(); paintRecCount();
      return;
    }
  }
  var turn = { from: from, to: to, src: txt, tr: '', sess: rec.session };
  talk.turns.push(turn);
  paintTurns(); paintRecCount();
  flushTail();
  pendingTail.turn = turn;
  if(pendingTail.timer) clearTimeout(pendingTail.timer);
  pendingTail.timer = setTimeout(flushTail, 900);
}
function looksCut(t){
  var s = String(t || '').trim();
  if(!s) return false;
  return /[\u2014\u2013-]$/.test(s);
}
async function translateChunk(turn, ctx){
  if(sameLanguage(turn.src, turn.from || st.from, turn.to || st.to)){
    turn.tr = turn.src; turn.failed = false; turn.err = '';
    rec.done++;
    paintTurns(); paintRecCount();
    return;
  }
  try{
    var full = await withRate(function(){
      return streamOne(turn.src, ctx, null, function(acc){ turn.tr = acc; paintTurns(); }, turn.from, turn.to, !!turn.freshRetry);
    }, function(w, a, k){ talkHint(waitText(w, k)); });
    turn.tr = full || turn.tr;
    if(looksCut(turn.tr) && !turn.freshRetry){
      turn.freshRetry = true;
      try{
        var again = await withRate(function(){
          return streamOne(turn.src, ctx, null, function(acc){ turn.tr = acc; paintTurns(); }, turn.from, turn.to, true);
        }, function(w, a, k){ talkHint(waitText(w, k)); });
        if(again) turn.tr = again;
      }catch(e2){}
    }
    if(looksCut(turn.tr)){
      turn.tr = String(turn.tr).replace(/[\s\u2014\u2013-]+$/, '') + '\u2026';
      turn.partial = true;
    }
    rec.done++;
  }catch(e){
    turn.failed = true;
    turn.err = errText(e);
    turn.tr = '';
    try{ console.error('lingua-chunk-failed', (e && e.code) || 'unknown', (e && e.name) || '', (e && e.message) || ''); }catch(x){}
  }
  paintTurns(); paintRecCount();
}
function startRecording(side){
  if(!trec){ talkHint('مفيش مايك في المتصفح ده.'); return; }
  if(talk.speaking || speakState.sess !== null){ stopSpeaking(); }
  rec.active = true; rec.side = side; rec.t0 = Date.now(); rec.done = 0; rec.session++;
  startRecBar(); paintRecCount();
  talkHint('بيسجل… دوس وقف لما تخلص');
  try{ trec.lang = bcp(talk[side]); trec.start(); }catch(e){}
}
function stopRecording(){
  if(!rec.active) return;
  rec.active = false;
  endRecBar();
  try{ trec.stop(); }catch(e){}
  markMic('a', false); markMic('b', false);
  talkHint('بيخلص الترجمة…');
  var sess = rec.session;
  chain = chain.then(function(){
    var out = [], pending = 0;
    for(var i=0;i<talk.turns.length;i++){
      if(talk.turns[i].sess !== sess) continue;
      if(talk.turns[i].tr) out.push(talk.turns[i].tr);
      else if(!talk.turns[i].failed) pending++;
    }
    if(!out.length){
      if(pending){ talkHint('بيترجم…'); return; }
      var failed = 0;
      for(var k = 0; k < talk.turns.length; k++){ if(talk.turns[k].sess === sess && talk.turns[k].failed) failed++; }
      talkHint(failed ? 'مفيش مقطع اتترجم. دوس حاول تاني على المقطع.' : 'مفيش كلام اتسجل. دوس تاني.');
      return;
    }
    talkHint('بيتكلم…');
    speakSession(sess);
  });
}
var speakState = { token: 0, sess: null };
function stopSpeaking(){
  speakState.token++;
  speakState.sess = null;
  talk.speaking = false;
  cancelSpeech();
  paintTurns();
}
function speakSession(sessId){
  var lines = [], to = null;
  for(var i = 0; i < talk.turns.length; i++){
    var t = talk.turns[i];
    if(t.sess === sessId){ if(t.to) to = t.to; if(t.tr) lines.push(t.tr); }
  }
  if(!lines.length || !to) return;
  var v = chosenVoice(to);
  if(!v){ speakState.sess = null; talk.speaking = false; paintTurns(); noVoiceNote(to); return; }
  talk.lastSpoken = lines.join(' ');
  var token = ++speakState.token;
  speakState.sess = sessId;
  paintTurns();
  speakSeqTok(lines, to, 0, token, v);
}
function speakSeqTok(list, lang, i, token, v){
  if(token !== speakState.token) return;
  if(i >= list.length){
    speakState.sess = null; talk.speaking = false;
    paintTurns(); talkHint('خلص. دوس على المايك تاني.');
    return;
  }
  speakLines([list[i]], lang, { voice: v, done: function(){ if(token === speakState.token) speakSeqTok(list, lang, i + 1, token, v); } });
}
function speakSeq(list, lang, i){
  if(i >= list.length){ talk.speaking = false; talkHint('خلص. دوس على المايك تاني.'); return; }
  speakText(list[i], lang, function(){ speakSeq(list, lang, i + 1); });
}
function stopTalk(){
  rec.active = false;
  if(trec){ try{ trec.stop(); }catch(e){} }
  endRecBar(); markMic('a', false); markMic('b', false);
  cancelSpeech();
  talk.speaking = false;
}
function micTap(side){
  if(rec.active){ stopRecording(); return; }
  if(talk.busy){ talkHint('بيترجم… استنى لحظة.'); return; }
  startRecording(side);
}
$('turns').addEventListener('click', function(e){
  var sp = e.target.closest ? e.target.closest('[data-speak]') : null;
  if(sp){
    var sid = Number(sp.getAttribute('data-speak'));
    if(speakState.sess === sid){ stopSpeaking(); talkHint('وقف الصوت.'); }
    else { speakSession(sid); talkHint('بيتكلم…'); }
    return;
  }
  var b = e.target.closest ? e.target.closest('[data-retry]') : null;
  if(!b) return;
  var t = talk.turns[Number(b.getAttribute('data-retry'))];
  if(!t) return;
  t.failed = false; t.err = ''; t.tr = ''; t.partial = false; t.freshRetry = true;
  paintTurns();
  chain = chain.then(function(){ return translateChunk(t, ''); });
});
$('talkClear').addEventListener('click', function(){
  stopSpeaking();
  talk.turns = [];
  talk.lastSpoken = '';
  rec.done = 0;
  paintTurns(); paintRecCount();
  talkHint('دوس على المايك بتاع اللغة، ودوس تاني لما تخلص');
});
$('micA').addEventListener('click', function(){ micTap('a'); });
$('micB').addEventListener('click', function(){ micTap('b'); });

$('multi').addEventListener('click', async function(e){
  var ms = e.target.closest ? e.target.closest('[data-msay]') : null;
  if(ms){ paraSpeakToggle(Number(ms.getAttribute('data-msay'))); return; }
  var b = e.target.closest ? e.target.closest('[data-why]') : null;
  if(!b) return;
  var i = Number(b.getAttribute('data-why'));
  var box = $('w' + i);
  if(!box || !multiSents[i]) return;
  if(box.dataset.on === '1'){ box.classList.toggle('hidden'); return; }
  box.classList.remove('hidden');
  box.dataset.on = '1';
  box.innerHTML = '<div class="skel" style="width:70%"></div><div class="skel" style="width:48%"></div>';
  try{
    var d = await callWorker({ mode:'why', text: multiSents[i], source: st.detected || st.from,
      translation: multiOut[i] || '', to: st.to, explain: explainCode() }, 32000);
    var w = d.why || {};
    var h = '<dl>';
    if(w.literal) h += '<dt>المعنى الحرفي</dt><dd>' + esc(w.literal) + '</dd>';
    if(w.choice) h += '<dt>ليه الكلمات دي</dt><dd>' + esc(w.choice) + '</dd>';
    if(w.idiom) h += '<dt>تعبير اصطلاحي</dt><dd>' + esc(w.idiom) + '</dd>';
    if(w.alternative) h += '<dt>ترجمة تانية ممكنة</dt><dd>' + esc(w.alternative) + '</dd>';
    box.innerHTML = h + '</dl>';
  }catch(err){
    box.innerHTML = '<div style="font-size:12.5px;color:var(--danger)">الشرح مارجعش.</div>';
    box.dataset.on = '0';
  }
});

/* ===== البداية ===== */
load();
loadWords();
(function(){
  if(!TRANSPORT.inApp) return;
  var bar = document.getElementById('inApp');
  if(!bar) return;
  var hid = null;
  try{ hid = localStorage.getItem('lingua.inapp.hide'); }catch(e){}
  if(hid === '1') return;
  bar.classList.remove('hidden');
  var x = document.getElementById('inAppX');
  if(x) x.addEventListener('click', function(){
    bar.classList.add('hidden');
    try{ localStorage.setItem('lingua.inapp.hide', '1'); }catch(e){}
  });
})();
document.addEventListener('keydown', function(e){
  if(e.key !== 'Escape' && e.key !== 'Esc') return;
  if(!sheet.classList.contains('hidden')){ closeSheet(); return; }
  if(setSheet && !setSheet.classList.contains('hidden')){ setSheet.classList.add('hidden'); cancelSpeech(); return; }
  var rvEl = $('rv');
  if(rvEl && !rvEl.classList.contains('hidden')) rvEl.classList.add('hidden');
});
paintLangs();
paintTalk();
if(st.last) render(st.last.r, false);
var savedView = null;
try{ savedView = localStorage.getItem('lingua.view'); }catch(e){}
setView(savedView || 'translate');
function paintClear(){ $('clrBtn').classList.toggle('hidden', !inp.value.trim()); }
inp.addEventListener('input', function(){
  if(st.quota){ st.quota = false; btnGo.disabled = false; }
  paintClear();
  save();
});
$('clrBtn').addEventListener('click', function(){
  inp.value = ''; paintClear(); save(); inp.focus();
});
paintClear();
window.addEventListener('beforeunload', save);
