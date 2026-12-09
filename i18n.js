/* طبقة اللغات: عربي (الأصل) / EN / FR
   كل نصّ واجهة يُطلب بمفتاحه العربي؛ إن غاب ترجمةً رجع إلى العربي. */
(function () {
  'use strict';

  var DATA = window.I18N_DATA || { ui: { en: {}, fr: {} }, adhkar: {}, fadl: {} };
  var QURAN = window.QURAN_DATA;
  var TR = window.QURAN_TR || {};
  var KEY = 'adhkar.lang.v1';
  var AR_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

  /* نصوص أضفتها بعد تغيير المصحف: المفتاح هو نصّ البناء العربي، ومعها ترجمتها */
  var EXTRA = {
    'اللغة': { en: 'Language', fr: 'Langue' },
    'الأحاديث من hadith-api (نسخة سنّة.كوم)، والقرآن برسم مصحف المدينة النبوية من طبعة مجمع الملك فهد لطباعة المصحف الشريف (KFGQPC Uthmani Hafs). كلّها منقولة كما هي دون تغيير.': {
      en: 'Hadiths from hadith-api (the Sunnah.com edition); the Quran in the Madinah mushaf script, from the King Fahd Complex for the Printing of the Holy Quran edition (KFGQPC Uthmani Hafs). All reproduced unchanged.',
      fr: 'Les hadiths proviennent de hadith-api (édition Sunnah.com) ; le Coran dans l\u2019écriture du mushaf de Médine, d\u2019après l\u2019édition du Complexe du Roi Fahd pour l\u2019impression du Saint Coran (KFGQPC Uthmani Hafs). Tout est reproduit sans modification.'
    },
    'النصّ برسم مصحف المدينة النبوية — طبعة مجمع الملك فهد لطباعة المصحف الشريف، KFGQPC Uthmani Hafs، منقول كما هو دون تغيير. ١١٤ سورة و٦٢٣٦ آية. الخطّ KFGQPC HAFS Uthmanic Script.': {
      en: 'Text in the Madinah mushaf script \u2014 the King Fahd Complex for the Printing of the Holy Quran edition, KFGQPC Uthmani Hafs, reproduced unchanged. 114 surahs and 6,236 verses. Font: KFGQPC HAFS Uthmanic Script.',
      fr: 'Texte dans l\u2019écriture du mushaf de Médine \u2014 édition du Complexe du Roi Fahd pour l\u2019impression du Saint Coran, KFGQPC Uthmani Hafs, reproduit sans modification. 114 sourates et 6 236 versets. Police : KFGQPC HAFS Uthmanic Script.'
    },
    '١١٤ سورة · ٦٢٣٦ آية · رسم مصحف المدينة. اضغط على أي آية ليُحفظ موضعك.': {
      en: '114 surahs · 6,236 verses · Madinah mushaf script. Tap any verse to save your place.',
      fr: '114 sourates · 6 236 versets · écriture du mushaf de Médine. Touchez un verset pour enregistrer votre position.'
    },
    'المصحف كاملًا: ١١٤ سورة برسم مصحف المدينة النبوية، مع موضع محفوظ يعود إليه القارئ.': {
      en: 'The complete Quran: 114 surahs in the Madinah mushaf script, with a saved position the reader can return to.',
      fr: 'Le Coran complet : 114 sourates dans l\u2019écriture du mushaf de Médine, avec une position enregistrée à laquelle le lecteur revient.'
    },
    /* --- شاشة القبلة --- */
    'القبلة': { en: 'Qibla', fr: 'Qibla' },
    'القبلة — أذكار الصباح والمساء': { en: 'Qibla — Morning and Evening Adhkar', fr: 'La Qibla — Adhkar du matin et du soir' },
    'اتجاه القبلة من موضعك، محسوبًا داخل الصفحة بلا شبكة.': {
      en: 'The Qibla direction from your position, worked out inside the page with no network.',
      fr: 'La direction de la Qibla depuis votre position, calculée dans la page sans réseau.'
    },
    'المكان': { en: 'Location', fr: 'Lieu' },
    'استخدم موضعي': { en: 'Use my location', fr: 'Utiliser ma position' },
    'موضع مخصّص': { en: 'Custom position', fr: 'Position personnalisée' },
    'موضعك الحالي': { en: 'Your current position', fr: 'Votre position actuelle' },
    'إحداثيات يدوية': { en: 'Manual coordinates', fr: 'Coordonnées manuelles' },
    'خط العرض': { en: 'Latitude', fr: 'Latitude' },
    'خط الطول': { en: 'Longitude', fr: 'Longitude' },
    'طبّق': { en: 'Apply', fr: 'Appliquer' },
    'الزاوية': { en: 'Bearing', fr: 'Angle' },
    'الاتجاه': { en: 'Direction', fr: 'Direction' },
    'المسافة إلى الكعبة': { en: 'Distance to the Kaaba', fr: 'Distance à la Kaaba' },
    '{km} كم': { en: '{km} km', fr: '{km} km' },
    'قرص القبلة': { en: 'Qibla dial', fr: 'Cadran de la Qibla' },
    'القرص ثابت ويُدار باليد: وجّه أعلاه نحو الشمال ببوصلة حقيقية أو بالشمس، ثم اتّبع السهم الذهبي.': {
      en: 'The dial is fixed and turned by hand: point its top at north with a real compass or the sun, then follow the gold arrow.',
      fr: 'Le cadran est fixe et se tourne à la main : orientez son haut vers le nord avec une boussole ou le soleil, puis suivez la flèche dorée.'
    },
    'شغّل البوصلة': { en: 'Start the compass', fr: 'Activer la boussole' },
    'جارٍ تشغيل البوصلة…': { en: 'Starting the compass…', fr: 'Activation de la boussole…' },
    'بوصلة الهاتف تعمل: القرص يدور مع جهازك، والسهم الذهبي يشير إلى القبلة.': {
      en: 'The phone compass is live: the dial turns with your device and the gold arrow points at the Qibla.',
      fr: 'La boussole du téléphone fonctionne : le cadran tourne avec votre appareil et la flèche dorée indique la Qibla.'
    },
    'لا بوصلة في هذا الجهاز. القرص ثابت: وجّه أعلاه نحو الشمال ببوصلة حقيقية أو بالشمس، ثم اتّبع السهم الذهبي.': {
      en: 'No compass on this device. The dial is fixed: point its top at north with a real compass or the sun, then follow the gold arrow.',
      fr: 'Pas de boussole sur cet appareil. Le cadran est fixe : orientez son haut vers le nord avec une boussole ou le soleil, puis suivez la flèche dorée.'
    },
    'لم يُسمح بالبوصلة. القرص ثابت: وجّه أعلاه نحو الشمال ببوصلة حقيقية أو بالشمس.': {
      en: 'Compass permission was refused. The dial is fixed: point its top at north with a real compass or the sun.',
      fr: 'Autorisation de boussole refusée. Le cadran est fixe : orientez son haut vers le nord avec une boussole ou le soleil.'
    },
    'المتصفح لا يمنح الموضع إلا على اتصال آمن (https). اختر مدينتك أو أدخل إحداثياتك.': {
      en: 'The browser only shares your location over a secure (https) connection. Pick your city or enter your coordinates.',
      fr: 'Le navigateur ne partage votre position que sur une connexion sécurisée (https). Choisissez votre ville ou saisissez vos coordonnées.'
    },
    'جارٍ تحديد موضعك…': { en: 'Finding your position…', fr: 'Localisation en cours…' },
    'لم يصل موضعك في الوقت المتوقع. اختر مدينتك أو أدخل إحداثياتك.': {
      en: 'Your position did not arrive in time. Choose your city or enter your coordinates.',
      fr: 'Votre position n\u2019est pas arrivée à temps. Choisissez votre ville ou saisissez vos coordonnées.'
    },
    'تعذّر الحصول على موضعك. اختر مدينتك أو أدخل إحداثياتك.': {
      en: 'Could not get your position. Choose your city or enter your coordinates.',
      fr: 'Impossible d\u2019obtenir votre position. Choisissez votre ville ou saisissez vos coordonnées.'
    },
    'حُسب الاتجاه من موضعك الحالي.': {
      en: 'Bearing worked out from your current position.',
      fr: 'Angle calculé depuis votre position actuelle.'
    },
    'حُسب الاتجاه من الإحداثيات التي أدخلتها.': {
      en: 'Bearing worked out from the coordinates you entered.',
      fr: 'Angle calculé depuis les coordonnées saisies.'
    },
    'أدخل خط عرض بين -٩٠ و٩٠ وخط طول بين -١٨٠ و١٨٠.': {
      en: 'Enter a latitude between -90 and 90 and a longitude between -180 and 180.',
      fr: 'Saisissez une latitude entre -90 et 90 et une longitude entre -180 et 180.'
    },
    'الحساب يجري داخل الصفحة، ولا يُرسل موضعك إلى أي جهة.': {
      en: 'The calculation runs inside the page; your position is not sent anywhere.',
      fr: 'Le calcul se fait dans la page ; votre position n\u2019est envoyée nulle part.'
    },
    'شمال': { en: 'North', fr: 'Nord' },
    'شمال شرق': { en: 'North-east', fr: 'Nord-est' },
    'شرق': { en: 'East', fr: 'Est' },
    'جنوب شرق': { en: 'South-east', fr: 'Sud-est' },
    'جنوب': { en: 'South', fr: 'Sud' },
    'جنوب غرب': { en: 'South-west', fr: 'Sud-ouest' },
    'غرب': { en: 'West', fr: 'Ouest' },
    'شمال غرب': { en: 'North-west', fr: 'Nord-ouest' },

    /* --- مكتبة الحديث --- */
    'مكتبة الحديث': { en: 'Hadith library', fr: 'Bibliothèque des hadiths' },
    'مكتبة الحديث — أذكار الصباح والمساء': { en: 'Hadith library — Morning and Evening Adhkar', fr: 'Bibliothèque des hadiths — Adhkar du matin et du soir' },
    '١٠٥٠ حديثًا من الكتب السبعة، ببحث في المتون ودرجة كل حديث وشرحه.': {
      en: '1,050 hadiths from the seven books, with a search over the texts and each hadith\u2019s grade and explanation.',
      fr: '1 050 hadiths des sept livres, avec une recherche dans les textes, le degré de chaque hadith et son explication.'
    },
    'ابحث في نصّ الحديث': { en: 'Search the hadith text', fr: 'Rechercher dans le texte du hadith' },
    'الكتاب': { en: 'Book', fr: 'Livre' },
    'الدرجة': { en: 'Grade', fr: 'Degré' },
    'كل الكتب': { en: 'All books', fr: 'Tous les livres' },
    'كل الدرجات': { en: 'All grades', fr: 'Tous les degrés' },
    'إظهار الإحالات': { en: 'Include references', fr: 'Inclure les renvois' },
    '{n} نتيجة': { en: '{n} results', fr: '{n} résultats' },
    'لا نتائج': { en: 'No results', fr: 'Aucun résultat' },
    'الشرح': { en: 'Explanation', fr: 'Explication' },
    'غريب': { en: 'Rare word', fr: 'Mot rare' },
    'إحالة': { en: 'Reference', fr: 'Renvoi' },
    'النص مبتور': { en: 'Text is cut off', fr: 'Texte tronqué' },
    'اختلاف الحكم': { en: 'Scholars disagree on the grade', fr: 'Divergence sur le degré' },
    'حكم الكتاب نفسه': { en: 'The ruling is the book\u2019s own', fr: 'Le verdict est celui du livre lui-même' },
    'المزيد': { en: 'Show more', fr: 'Afficher plus' },
    'حديث {num}': { en: 'Hadith {num}', fr: 'Hadith {num}' },
    'موضوع': { en: 'Mawdu\u2019', fr: 'Mawdou\u2019' },
    'نصوص الأحاديث من hadith-api (نسخة سنّة.كوم)، والشروح والأحكام من ملفّ المكتبة المرفق. منقولة كما هي دون تغيير.': {
      en: 'Hadith texts from hadith-api (the Sunnah.com edition); the explanations and rulings from the attached library file. Reproduced unchanged.',
      fr: 'Les textes des hadiths proviennent de hadith-api (édition Sunnah.com) ; les explications et les verdicts du fichier de bibliothèque joint. Reproduits sans modification.'
    },

    /* --- السيرة --- */
    'السيرة': { en: 'The Seerah', fr: 'La Sîra' },
    'السيرة النبوية': { en: 'The life of the Prophet', fr: 'La vie du Prophète' },
    'السيرة — أذكار الصباح والمساء': { en: 'The Seerah — Morning and Evening Adhkar', fr: 'La Sîra — Adhkar du matin et du soir' },
    '٩٤ حدثًا من عام الفيل إلى سقيفة بني ساعدة، بترتيب زمني ولكلّ حدث مصدره.': {
      en: '94 events from the Year of the Elephant to Saqifat Bani Sa\u2019ida, in order, each with its source.',
      fr: '94 événements de l\u2019Année de l\u2019Éléphant à Saqifat Bani Sa\u2019ida, dans l\u2019ordre, chacun avec sa source.'
    },
    'الكل': { en: 'All', fr: 'Tous' },
    'المرحلة': { en: 'Phase', fr: 'Période' },
    'ابحث في العناوين': { en: 'Search the titles', fr: 'Rechercher dans les titres' },
    '{n} حدثًا': { en: '{n} events', fr: '{n} événements' },
    '{i} من {n}': { en: '{i} of {n}', fr: '{i} sur {n}' },
    'السابق': { en: 'Previous', fr: 'Précédent' },
    'التالي': { en: 'Next', fr: 'Suivant' },
    'مكية': { en: 'Meccan', fr: 'Mecquoise' },
    'مدنية': { en: 'Medinan', fr: 'Médinoise' },
    'قبل الهجرة {y}': { en: '{y} before the Hijra', fr: '{y} avant l\u2019Hégire' },
    'السنة {y} هـ': { en: 'Year {y} AH', fr: 'An {y} de l\u2019Hégire' },
    '{y} م': { en: '{y} CE', fr: '{y} apr. J.-C.' },
    'الأشخاص': { en: 'People', fr: 'Personnes' },
    'المصادر': { en: 'Sources', fr: 'Sources' },
    'تاريخ مختلف فيه': { en: 'Disputed date', fr: 'Date contestée' },
    'ملاحظة التاريخ': { en: 'Date note', fr: 'Note sur la date' },
    'الأحداث ونصوصها من ملفّ السيرة المرفق، ولكلّ حدث مصدره المذكور. لا خريطة هنا: لا تُحمَّل أي خرائط بلا شبكة، ويُعرض اسم الموضع وحده.': {
      en: 'The events and their texts come from the attached Seerah file, and each event names its sources. There is no map here: no map tiles load without a network, so only the place name is shown.',
      fr: 'Les événements et leurs textes proviennent du fichier de Sîra joint, et chaque événement nomme ses sources. Pas de carte ici : aucune tuile ne se charge sans réseau, seul le nom du lieu est affiché.'
    }
  };

  var lang = 'ar';
  var onChange = null;
  var offsets = null;

  function stored() {
    try { return window.localStorage.getItem(KEY); } catch (e) { return null; }
  }
  function store(v) {
    try { window.localStorage.setItem(KEY, v); } catch (e) { /* التخزين غير متاح */ }
  }

  function fill(str, params) {
    return str.replace(/\{(\w+)\}/g, function (m, k) {
      return params && Object.prototype.hasOwnProperty.call(params, k) ? String(params[k]) : m;
    });
  }

  function t(key, params) {
    var str = null;
    if (lang !== 'ar') {
      var tbl = DATA.ui[lang] || {};
      if (Object.prototype.hasOwnProperty.call(tbl, key)) { str = tbl[key]; }
      else if (EXTRA[key] && EXTRA[key][lang]) { str = EXTRA[key][lang]; }
    }
    if (typeof str !== 'string' || !str) { str = key; }
    return params ? fill(str, params) : str;
  }

  /* الأرقام: هندية في العربي، لاتينية في EN/FR */
  function num(n) {
    var s = String(n);
    if (lang === 'ar') {
      return s.replace(/[0-9]/g, function (d) { return AR_DIGITS[Number(d)]; });
    }
    var sep = lang === 'fr' ? '\u00A0' : ',';
    return s.replace(/\B(?=(\d{3})+(?!\d))/g, sep);
  }

  /* بلا فواصل: للسنوات وما يشبهها */
  function numPlain(n) {
    var s = String(n);
    if (lang === 'ar') {
      return s.replace(/[0-9]/g, function (d) { return AR_DIGITS[Number(d)]; });
    }
    return s;
  }

  /* ---------- مواضع السور في الفهرس المسطّح ---------- */

  function buildOffsets() {
    offsets = {};
    if (!QURAN) { return; }
    var at = 0;
    for (var i = 0; i < QURAN.surahs.length; i++) {
      offsets[QURAN.surahs[i].n] = at;
      at += QURAN.surahs[i].ayahs.length;
    }
  }

  function ayahTr(s, a) {
    if (lang === 'ar' || !offsets || !offsets.hasOwnProperty(s)) { return ''; }
    var tr = TR[lang];
    if (!tr) { return ''; }
    return tr.ayahs[offsets[s] + (a - 1)] || '';
  }

  function surahLatin(n) {
    if (lang === 'ar') { return ''; }
    var tr = TR[lang];
    return (tr && tr.names[n - 1]) || '';
  }

  function basmalaTr() {
    var tr = TR[lang];
    return lang === 'ar' || !tr ? '' : (tr.ayahs[0] || '');
  }

  function adhkarTr(section, n) {
    if (lang === 'ar') { return ''; }
    var e = (DATA.adhkar[section] || {})[n];
    return e ? (e[lang] || '') : '';
  }

  function fadlTr(section, n) {
    if (lang === 'ar') { return null; }
    var e = (DATA.fadl[section] || {})[n];
    if (!e || !e.fadl) { return null; }
    return e.fadl[lang] || '';
  }

  /* ---------- أسطر المصدر ---------- */

  var TODAY_FOOTER = 'الأحاديث من hadith-api (نسخة سنّة.كوم)، والقرآن برسم مصحف المدينة النبوية من طبعة مجمع الملك فهد لطباعة المصحف الشريف (KFGQPC Uthmani Hafs). كلّها منقولة كما هي دون تغيير.';
  var QURAN_FOOTER = 'النصّ برسم مصحف المدينة النبوية — طبعة مجمع الملك فهد لطباعة المصحف الشريف، KFGQPC Uthmani Hafs، منقول كما هو دون تغيير. ١١٤ سورة و٦٢٣٦ آية. الخطّ KFGQPC HAFS Uthmanic Script.';
  var ADHKAR_FOOTER = 'النصّ من إسلام بوك، منقول كما هو دون تغيير.';

  function mushafName() {
    if (lang === 'en') { return 'Madinah mushaf script'; }
    if (lang === 'fr') { return 'mushaf de Médine'; }
    return 'مصحف المدينة النبوية';
  }

  function sourceTokens(which) {
    if (which === 'adhkar') {
      return [{ text: t('إسلام بوك'), href: 'https://www.islambook.com/ar/azkr/1' }];
    }
    if (which === 'today') {
      return [
        { text: 'hadith-api', href: 'https://github.com/fawazahmed0/hadith-api' },
        { text: 'KFGQPC Uthmani Hafs', cls: 'latin' }
      ];
    }
    return [
      { text: mushafName(), cls: 'gold-name' },
      { text: 'KFGQPC Uthmani Hafs', cls: 'latin' },
      { text: 'KFGQPC HAFS Uthmanic Script', cls: 'latin' }
    ];
  }

  function sourceKey(which) {
    if (which === 'adhkar') { return ADHKAR_FOOTER; }
    if (which === 'today') { return TODAY_FOOTER; }
    return QURAN_FOOTER;
  }

  /* يبني سطرًا فيه روابط/أجزاء لاتينية معزولة، بدل textContent الجافّ */
  function paintSource(el, which) {
    var sentence = t(sourceKey(which));
    var tokens = sourceTokens(which);
    var parts = [sentence];
    for (var i = 0; i < tokens.length; i++) {
      var tok = tokens[i];
      var next = [];
      for (var j = 0; j < parts.length; j++) {
        var part = parts[j];
        if (typeof part !== 'string') { next.push(part); continue; }
        var at = part.indexOf(tok.text);
        if (at < 0) { next.push(part); continue; }
        next.push(part.slice(0, at));
        var node;
        if (tok.href) {
          node = document.createElement('a');
          node.href = tok.href;
          node.target = '_blank';
          node.rel = 'noopener';
        } else {
          node = document.createElement('span');
          if (tok.cls) { node.className = tok.cls; }
          if (tok.cls === 'latin') { node.dir = 'ltr'; }
        }
        node.textContent = tok.text;
        next.push(node);
        next.push(part.slice(at + tok.text.length));
      }
      parts = next;
    }
    el.textContent = '';
    for (var k = 0; k < parts.length; k++) {
      el.appendChild(typeof parts[k] === 'string' ? document.createTextNode(parts[k]) : parts[k]);
    }
  }

  /* ---------- النصوص الثابتة في الصفحة ---------- */

  function applyStatic(root) {
    root = root || document;
    var els = root.querySelectorAll('[data-i18n]');
    for (var i = 0; i < els.length; i++) {
      var key = els[i].getAttribute('data-i18n');
      var attr = els[i].getAttribute('data-i18n-attr');
      var val = t(key);
      if (attr) { els[i].setAttribute(attr, val); }
      else if (els[i].textContent !== val) { els[i].textContent = val; }
    }
    var srcs = root.querySelectorAll('[data-source]');
    for (var j = 0; j < srcs.length; j++) {
      paintSource(srcs[j], srcs[j].getAttribute('data-source'));
    }
    var groups = root.querySelectorAll('[data-i18n-aria]');
    for (var g = 0; g < groups.length; g++) {
      groups[g].setAttribute('aria-label', t(groups[g].getAttribute('data-i18n-aria')));
    }
  }

  function paintLangButtons() {
    var btns = document.querySelectorAll('.lang__btn');
    for (var i = 0; i < btns.length; i++) {
      var on = btns[i].getAttribute('data-lang') === lang;
      btns[i].setAttribute('aria-pressed', on ? 'true' : 'false');
      btns[i].classList.toggle('is-on', on);
    }
  }

  function set(next, silent) {
    if (next !== 'ar' && next !== 'en' && next !== 'fr') { return; }
    lang = next;
    store(next);
    var html = document.documentElement;
    html.setAttribute('lang', next);
    html.setAttribute('dir', next === 'ar' ? 'rtl' : 'ltr');
    paintLangButtons();
    applyStatic();
    if (!silent && typeof onChange === 'function') { onChange(next); }
  }

  function start(fn) {
    buildOffsets();
    onChange = fn || null;
    var btns = document.querySelectorAll('.lang__btn');
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener('click', function () {
        set(this.getAttribute('data-lang'));
      });
    }
    var saved = stored();
    set(saved === 'en' || saved === 'fr' ? saved : 'ar', true);
  }

  window.I18N = {
    start: start,
    set: set,
    t: t,
    num: num,
    numPlain: numPlain,
    lang: function () { return lang; },
    isAr: function () { return lang === 'ar'; },
    adhkarTr: adhkarTr,
    fadlTr: fadlTr,
    ayahTr: ayahTr,
    surahLatin: surahLatin,
    basmalaTr: basmalaTr,
    applyStatic: applyStatic
  };
})();
