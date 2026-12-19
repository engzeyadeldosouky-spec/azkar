(function () {
  'use strict';

  var W = 1080;
  var H = 1920;
  var NAVY = '#18232D';
  var SLATE = '#34495E';
  var GOLD = '#C5A46D';
  var CREAM = '#F5F0E6';
  var AYAH_FONT = '"KFGQPC Hafs"';
  var SERIF = 'Amiri';
  var SANS = '"Plex Arabic"';

  var QURAN = window.QURAN_DATA;
  if (!QURAN || !QURAN.surahs) { return; }

  var RECITERS = [
    { id: 'minshawi', name: 'المنشاوي', base: 'https://everyayah.com/data/Minshawy_Murattal_128kbps/' },
    { id: 'mustafa', name: 'مصطفى إسماعيل', base: 'https://everyayah.com/data/Mustafa_Ismail_48kbps/' },
    { id: 'abdulbasit', name: 'عبد الباسط', base: 'https://everyayah.com/data/Abdul_Basit_Murattal_192kbps/' }
  ];

  var STYLES = [
    { id: 'frame', name: 'إطار ذهبي' },
    { id: 'arch', name: 'محراب' },
    { id: 'card', name: 'بطاقة مرفوعة' },
    { id: 'type', name: 'تايبوغرافي' }
  ];

  function pad3(n) { return ('00' + n).slice(-3); }
  function ar(n) {
    return String(n).replace(/[0-9]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'[+c]; });
  }

  function fitText(ctx, text, font, maxSize, minSize, maxWidth) {
    var size = maxSize;
    while (size > minSize) {
      ctx.font = size + 'px ' + font;
      if (ctx.measureText(text).width <= maxWidth) { return size; }
      size -= 2;
    }
    return minSize;
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function background(ctx, style) {
    if (style === 'card') {
      var g = ctx.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, '#1E2C39');
      g.addColorStop(0.55, '#1A2732');
      g.addColorStop(1, '#151F28');
      ctx.fillStyle = g;
    } else {
      ctx.fillStyle = NAVY;
    }
    ctx.fillRect(0, 0, W, H);
  }

  function frame(ctx) {
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 3;
    ctx.globalAlpha = 0.9;
    ctx.strokeRect(56, 56, W - 112, H - 112);
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = 0.45;
    ctx.strokeRect(78, 78, W - 156, H - 156);
    ctx.globalAlpha = 1;
  }

  function arch(ctx) {
    var x0 = 236;
    var x1 = W - 236;
    var top = 300;
    var base = 1392;
    var r = (x1 - x0) / 2;
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 3;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.moveTo(x0, base);
    ctx.lineTo(x0, top + r);
    ctx.arc(x0 + r, top + r, r, Math.PI, 0);
    ctx.lineTo(x1, base);
    ctx.stroke();
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x0 + 26, base - 26);
    ctx.lineTo(x0 + 26, top + r);
    ctx.arc(x0 + r, top + r, r - 26, Math.PI, 0);
    ctx.lineTo(x1 - 26, base - 26);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(197,164,109,0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x0 - 34, base);
    ctx.lineTo(x1 + 34, base);
    ctx.stroke();
  }

  function liftedCard(ctx) {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 60;
    ctx.shadowOffsetY = 24;
    roundRect(ctx, 62, 300, W - 124, 1030, 40);
    ctx.fillStyle = 'rgba(52,73,94,0.72)';
    ctx.fill();
    ctx.restore();
    roundRect(ctx, 62, 300, W - 124, 1030, 40);
    ctx.strokeStyle = 'rgba(197,164,109,0.55)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  function rule(ctx) {
    ctx.strokeStyle = 'rgba(197,164,109,0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 190, 1130);
    ctx.lineTo(W / 2 + 190, 1130);
    ctx.stroke();
  }

  function brand(ctx) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.direction = 'rtl';
    ctx.font = '34px ' + SANS;
    ctx.fillStyle = 'rgba(245,240,230,0.55)';
    ctx.fillText('بنيان', W / 2, 1776);
  }

  function draw(ctx, style, ayah, surahName, ayahNum) {
    ctx.clearRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.direction = 'rtl';
    background(ctx, style);

    var ayahTop = 620;
    var ayahCenter = 741;
    var maxWidth = W - 200;
    var maxSize = 150;
    var surahY = 1165;

    if (style === 'frame') {
      frame(ctx);
    } else if (style === 'arch') {
      arch(ctx);
      ayahCenter = 818;
      maxSize = 118;
      maxWidth = 470;
      surahY = 1165;
    } else if (style === 'card') {
      liftedCard(ctx);
      ayahCenter = 802;
      maxSize = 128;
      maxWidth = W - 320;
      surahY = 1184;
    } else {
      ayahCenter = 894;
      maxSize = 140;
      maxWidth = W - 190;
      rule(ctx);
      surahY = 1204;
    }

    var size = fitText(ctx, ayah, AYAH_FONT, maxSize, 54, maxWidth);
    ctx.font = size + 'px ' + AYAH_FONT;
    ctx.fillStyle = CREAM;
    ctx.fillText(ayah, W / 2, ayahCenter);

    ctx.font = '46px ' + SERIF;
    ctx.fillStyle = GOLD;
    ctx.fillText(surahName + ' · ' + ar(ayahNum), W / 2, surahY);

    brand(ctx);
  }

  function verseText(s, a) {
    var surah = QURAN.surahs[s - 1];
    if (!surah || !surah.ayahs || !surah.ayahs[a - 1]) { return ''; }
    return surah.ayahs[a - 1];
  }
  function surahLabel(s) {
    var surah = QURAN.surahs[s - 1];
    if (!surah) { return ''; }
    return surah.name;
  }

  function sheet() {
    var css = document.createElement('style');
    css.textContent = [
      '.ash-overlay{position:fixed;inset:0;z-index:60;display:flex;align-items:flex-end;justify-content:center;background:rgba(9,15,20,.72);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);padding:0}',
      '.ash-overlay[hidden]{display:none}',
      '.ash{width:min(100%,34rem);max-height:92vh;overflow:auto;background:#18232D;border:1px solid rgba(197,164,109,.35);border-radius:1.1rem 1.1rem 0 0;padding:1rem 1rem calc(1rem + env(safe-area-inset-bottom));color:#F5F0E6;direction:rtl}',
      '.ash__head{display:flex;align-items:center;gap:.6rem;margin-bottom:.7rem}',
      '.ash__head b{font-size:.95rem;font-weight:600;flex:1}',
      '.ash__x{appearance:none;border:1px solid rgba(197,164,109,.4);background:rgba(197,164,109,.12);color:#C5A46D;border-radius:50%;width:2rem;height:2rem;font-size:.9rem;cursor:pointer}',
      '.ash__prev{display:block;margin:0 auto .8rem;width:auto;max-width:min(100%,15rem);max-height:44vh;border-radius:.6rem;border:1px solid rgba(197,164,109,.25);background:#18232D}',
      '.ash__label{font-size:.72rem;color:rgba(245,240,230,.6);margin:.5rem 0 .35rem}',
      '.ash__row{display:flex;gap:.45rem;overflow-x:auto;padding-bottom:.2rem}',
      '.ash__chip{appearance:none;flex:none;border:1px solid rgba(197,164,109,.3);background:rgba(255,255,255,.03);color:#F5F0E6;border-radius:.6rem;padding:.3rem .55rem;font-size:.78rem;cursor:pointer;font-family:inherit}',
      '.ash__chip.is-on{border-color:#C5A46D;background:rgba(197,164,109,.18);color:#C5A46D}',
      '.ash__thumb{flex:none;width:3.1rem;height:5.5rem;padding:0;border-radius:.45rem;overflow:hidden;border:1px solid rgba(197,164,109,.3);background:#18232D;cursor:pointer}',
      '.ash__thumb.is-on{border-color:#C5A46D;box-shadow:0 0 0 1px #C5A46D}',
      '.ash__thumb canvas{display:block;width:100%;height:100%}',
      '.ash__acts{display:flex;gap:.5rem;margin-top:.9rem}',
      '.ash__act{appearance:none;flex:1;border:1px solid rgba(197,164,109,.45);background:rgba(197,164,109,.14);color:#C5A46D;border-radius:.6rem;padding:.6rem;font-size:.85rem;font-family:inherit;cursor:pointer}',
      '.ash__act--main{background:#C5A46D;color:#18232D;font-weight:600}',
      '.ash__btn{appearance:none;border:1px solid rgba(197,164,109,.3);background:rgba(255,255,255,.04);color:#C5A46D;border-radius:.45rem;width:1.9rem;height:1.9rem;font-size:.8rem;line-height:1;cursor:pointer;float:left;margin-inline-start:.4rem}',
      '.ash__msg{font-size:.75rem;color:rgba(245,240,230,.65);margin-top:.5rem;text-align:center;min-height:1rem}'
    ].join('');
    document.head.appendChild(css);

    var overlay = document.createElement('div');
    overlay.className = 'ash-overlay';
    overlay.hidden = true;
    overlay.innerHTML =
      '<div class="ash" role="dialog" aria-modal="true" aria-label="مشاركة الآية">' +
      '<div class="ash__head"><b id="ash-title"></b><button class="ash__x" type="button" id="ash-close" aria-label="إغلاق">✕</button></div>' +
      '<canvas class="ash__prev" id="ash-prev"></canvas>' +
      '<p class="ash__label">الشكل</p><div class="ash__row" id="ash-styles"></div>' +
      '<p class="ash__label">القارئ</p><div class="ash__row" id="ash-reciters"></div>' +
      '<div class="ash__acts">' +
      '<button class="ash__act ash__act--main" type="button" id="ash-save">تحميل الصورة</button>' +
      '<button class="ash__act" type="button" id="ash-share">مشاركة</button>' +
      '</div>' +
      '<p class="ash__msg" id="ash-msg"></p>' +
      '</div>';
    document.body.appendChild(overlay);
    return overlay;
  }

  var overlay = null;
  var prev = null;
  var prevCtx = null;
  var msgEl = null;
  var titleEl = null;
  var cur = { surah: 1, ayah: 1, style: 'frame', reciter: 'minshawi' };
  var audio = null;

  function setMsg(t) { if (msgEl) { msgEl.textContent = t; } }

  function paintStyles() {
    var row = document.getElementById('ash-styles');
    row.textContent = '';
    STYLES.forEach(function (st) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'ash__thumb' + (st.id === cur.style ? ' is-on' : '');
      b.setAttribute('aria-label', st.name);
      b.setAttribute('aria-pressed', st.id === cur.style ? 'true' : 'false');
      var c = document.createElement('canvas');
      c.width = 124;
      c.height = 220;
      var cx = c.getContext('2d');
      cx.save();
      cx.scale(124 / W, 220 / H);
      draw(cx, st.id, verseText(cur.surah, cur.ayah), surahLabel(cur.surah), cur.ayah);
      cx.restore();
      b.appendChild(c);
      b.addEventListener('click', function () {
        cur.style = st.id;
        paintStyles();
        render();
      });
      row.appendChild(b);
    });
  }

  function paintReciters() {
    var row = document.getElementById('ash-reciters');
    row.textContent = '';
    RECITERS.forEach(function (r) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'ash__chip' + (r.id === cur.reciter ? ' is-on' : '');
      b.textContent = r.name;
      b.setAttribute('aria-pressed', r.id === cur.reciter ? 'true' : 'false');
      b.addEventListener('click', function () {
        cur.reciter = r.id;
        paintReciters();
        playAyah();
      });
      row.appendChild(b);
    });
  }

  function render() {
    if (!prevCtx) { return; }
    draw(prevCtx, cur.style, verseText(cur.surah, cur.ayah), surahLabel(cur.surah), cur.ayah);
    titleEl.textContent = surahLabel(cur.surah) + ' · ' + ar(cur.ayah);
  }

  function playAyah() {
    var rec = RECITERS[0];
    for (var i = 0; i < RECITERS.length; i++) { if (RECITERS[i].id === cur.reciter) { rec = RECITERS[i]; } }
    if (!audio) {
      audio = new Audio();
      audio.addEventListener('error', function () { setMsg('القارئ ده مش متاح للآية دي، جرّب قارئ تاني.'); });
      audio.addEventListener('playing', function () { setMsg(''); });
    }
    audio.src = rec.base + pad3(cur.surah) + pad3(cur.ayah) + '.mp3';
    var p = audio.play();
    if (p && p.catch) {
      p.catch(function () { setMsg('المتصفح منع التشغيل التلقائي. اضغط على القارئ لتشغيل الآية.'); });
    }
  }

  function open(s, a) {
    if (!overlay) {
      overlay = sheet();
      prev = document.getElementById('ash-prev');
      prev.width = W;
      prev.height = H;
      prevCtx = prev.getContext('2d');
      msgEl = document.getElementById('ash-msg');
      titleEl = document.getElementById('ash-title');
      document.getElementById('ash-close').addEventListener('click', close);
      overlay.addEventListener('click', function (ev) { if (ev.target === overlay) { close(); } });
      document.getElementById('ash-save').addEventListener('click', save);
      document.getElementById('ash-share').addEventListener('click', share);
    }
    cur.surah = s;
    cur.ayah = a;
    setMsg('');
    overlay.hidden = false;
    document.body.style.overflow = 'hidden';
    ready().then(function () {
      paintStyles();
      paintReciters();
      render();
    });
  }

  function close() {
    if (!overlay) { return; }
    overlay.hidden = true;
    document.body.style.overflow = '';
    if (audio) { audio.pause(); }
  }

  var fontsReady = null;
  function ready() {
    if (fontsReady) { return fontsReady; }
    var list = ['120px "KFGQPC Hafs"', '46px Amiri', '34px "Plex Arabic"'];
    if (!document.fonts || !document.fonts.load) { fontsReady = Promise.resolve(); return fontsReady; }
    fontsReady = Promise.all(list.map(function (f) {
      return document.fonts.load(f, 'بسم الله').catch(function () {});
    }));
    return fontsReady;
  }

  function fileName() {
    return 'binyan-' + cur.surah + '-' + cur.ayah + '-' + cur.style + '.png';
  }

  function toBlob(cb) {
    if (prev.toBlob) {
      prev.toBlob(function (b) { cb(b); }, 'image/png');
    }
  }

  function save() {
    toBlob(function (blob) {
      if (!blob) { setMsg('تعذّر إنشاء الصورة.'); return; }
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = fileName();
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
      setMsg('اتحفظت الصورة في التنزيلات.');
    });
  }

  function share() {
    toBlob(function (blob) {
      if (!blob) { setMsg('تعذّر إنشاء الصورة.'); return; }
      var file = null;
      try { file = new File([blob], fileName(), { type: 'image/png' }); } catch (e) {}
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], text: surahLabel(cur.surah) + ' · ' + ar(cur.ayah) }).catch(function () {});
        return;
      }
      setMsg('المشاركة مش مدعومة في المتصفح ده، نزّل الصورة وشاركها.');
    });
  }

  function addButtons() {
    var verses = document.querySelectorAll('#verses .verse');
    for (var i = 0; i < verses.length; i++) {
      if (verses[i].querySelector('.ash__btn')) { continue; }
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'ash__btn';
      b.textContent = '⤴';
      b.setAttribute('aria-label', 'مشاركة الآية كصورة');
      b.addEventListener('click', function (ev) {
        ev.stopPropagation();
        ev.preventDefault();
        var li = ev.currentTarget.closest('.verse');
        if (!li) { return; }
        open(Number(li.getAttribute('data-surah')), Number(li.getAttribute('data-ayah')));
      });
      verses[i].insertBefore(b, verses[i].firstChild);
    }
  }

  var mo = null;
  function watch() {
    addButtons();
    var verses = document.getElementById('verses');
    if (!verses || !window.MutationObserver) { return; }
    if (mo) { mo.disconnect(); }
    mo = new MutationObserver(function () { addButtons(); });
    mo.observe(verses, { childList: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', watch);
  } else {
    watch();
  }
  window.addEventListener('hashchange', function () { setTimeout(watch, 300); });
})();
