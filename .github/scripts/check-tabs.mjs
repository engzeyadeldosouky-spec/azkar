#!/usr/bin/env node
/*
  يفحص حالة تبويبات الصفحة الرئيسية على الموقع الحيّ بعد النشر.

  السبب: قسم «النهاردة» موجود في index.html من غير أي تبويب بيفتحه، وكان
  سهم الكيبورد بيدخل الزائر فيه فيفضل مخفي الأذكار ومفيش رجوع، ومعاه TypeError
  على tab-today اللي مش موجود. الإصلاح خلّى الأقسام الممكنة هي التبويبات
  الموجودة بس. الفحص ده بيمنع رجوع العطل من غير ما حد ياخد باله:

    1. زرّ القائمة ٤٤×٤٤، والدرج والخلفية مقفولين عند التحميل، والرأس بيعرض
       القسم الحالي، والصفحة بتفتح على الأذكار و«النهاردة» مخفي.
    2. الفتح من الزرّ: الدرج والخلفية بيظهروا، والتركيز بيدخل الدرج.
    3. مجموعتان «أذكار أخرى» و«الأقسام» بعدّاد مطابق لعدد عناصر كل واحدة،
       وعنصر واحد بس معلَّم «الحالي» ومطابق للاسم في الرأس.
    4. الغلق بـEsc وبالخلفية وبزرّ ✕، والتركيز بيرجع لزرّ القائمة.
    5. اختيار قسم من الدرج بيبدّل العرض، ويحدّث الرأس والهاش، ويقفل الدرج.
    6. #today القديم وقيمة محفوظة قديمة ما يخفوش الأذكار.
    7. مفيش خطأ في الكونسول ولا استثناء في الصفحة طول الفحص.

  بيشتغل بمتصفح Chrome الموجود على الـ runner، من غير أي مكتبة خارجية.
*/

import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, rmSync, existsSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const SITE = (process.env.SITE_URL || 'https://binyan.pages.dev').replace(/\/+$/, '');
const PAGE_URL = SITE + '/?tabcheck=' + Date.now();
const BROWSER_WIDTH = 390;
const BROWSER_HEIGHT = 844;

/* بصمة app.min.js في المستودع: الفحص بيمشي على الموقع الحيّ بعد النشر
   مباشرةً، وساعات الـCDN لسه بيخدم النسخة القديمة. بنستنّى لحد ما الموقع
   يخدم نفس الملف اللي في الريبو، وإلا الفحص بيحكم على كود مش هو اللي اتنشر. */
function repoAppHash() {
  try { return createHash('sha256').update(readFileSync(new URL('../../app.min.js', import.meta.url))).digest('hex'); }
  catch (e) { return null; }
}

const problems = [];
const ok = (m) => console.log('ok    ' + m);
const bad = (m) => { problems.push(m); console.log('FAIL  ' + m); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
].filter(Boolean);

function chromeBinary() {
  for (const p of CHROME_CANDIDATES) { if (existsSync(p)) return p; }
  return null;
}

/* حالة الصفحة اللي بنحكم عليها بعد كل خطوة. */
const STATE = `(() => {
  const shown = (el) => !!el && !el.hidden && el.getBoundingClientRect().height > 1 &&
    getComputedStyle(el).visibility !== 'hidden' && getComputedStyle(el).display !== 'none';
  const btn = document.getElementById('menu-btn');
  const drawer = document.getElementById('drawer');
  const overlay = document.getElementById('drawer-overlay');
  const now = document.getElementById('now-section');
  const r = btn ? btn.getBoundingClientRect() : null;
  const groups = Array.from(document.querySelectorAll('.dgroup')).map((g) => ({
    label: (g.querySelector('.dgroup__label') || {}).textContent || '',
    count: (g.querySelector('.dgroup__count') || {}).textContent || '',
    items: g.querySelectorAll('.ditem[data-key]').length
  }));
  const current = Array.from(document.querySelectorAll('.ditem.is-now')).map((a) => (a.querySelector('.ditem__t') || {}).textContent || '');
  const badges = Array.from(document.querySelectorAll('.ditem.is-now .ditem__now')).filter((b) => !b.hidden).length;
  return {
    hasButton: !!btn,
    buttonSize: r ? [Math.round(r.width), Math.round(r.height)] : null,
    expanded: btn ? btn.getAttribute('aria-expanded') : null,
    drawer: shown(drawer),
    overlay: shown(overlay),
    focusInDrawer: !!(drawer && document.activeElement && drawer.contains(document.activeElement)),
    focusIsButton: !!(btn && document.activeElement === btn),
    label: now ? now.textContent.trim() : null,
    groups,
    current,
    badges,
    adhkar: shown(document.getElementById('adhkar-view')),
    today: shown(document.getElementById('today-panel')),
    sectionsView: shown(document.getElementById('sections-view')),
    cards: document.querySelectorAll('#panel .card').length,
    hash: location.hash
  };
})()`;

async function main() {
  const bin = chromeBinary();
  if (!bin) {
    bad('no Chrome/Chromium binary found; the tab check cannot run');
    return;
  }

  const profile = mkdtempSync(join(tmpdir(), 'binyan-tabs-'));
  const proc = spawn(bin, [
    '--headless=new', '--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu',
    '--disable-dev-shm-usage', '--no-first-run', '--no-default-browser-check',
    '--hide-scrollbars', '--remote-debugging-port=0', '--user-data-dir=' + profile,
    '--window-size=' + BROWSER_WIDTH + ',' + BROWSER_HEIGHT, 'about:blank'
  ], { stdio: ['ignore', 'ignore', 'pipe'] });
  let stderr = '';
  proc.stderr.on('data', (d) => { stderr += d.toString(); });

  const cleanup = () => {
    try { proc.kill('SIGKILL'); } catch { /* خلاص */ }
    try { rmSync(profile, { recursive: true, force: true }); } catch { /* خلاص */ }
  };

  try {
    const portFile = join(profile, 'DevToolsActivePort');
    let port = 0;
    for (let i = 0; i < 300 && !port; i++) {
      if (existsSync(portFile)) {
        const first = (await import('node:fs')).readFileSync(portFile, 'utf8').split('\n')[0];
        if (first) port = Number(first);
      }
      if (!port) await sleep(50);
    }
    if (!port) { bad('Chrome did not start (no devtools port): ' + stderr.slice(0, 300)); return; }

    const list = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
    const page = list.find((t) => t.type === 'page');
    if (!page) { bad('Chrome exposed no page target'); return; }

    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error('devtools socket failed')); });

    let id = 0;
    const pending = new Map();
    const consoleErrors = [];
    const exceptions = [];
    ws.onmessage = (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && pending.has(msg.id)) {
        const { resolve, reject } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) reject(new Error(JSON.stringify(msg.error)));
        else resolve(msg.result);
        return;
      }
      if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
        consoleErrors.push(msg.params.args.map((a) => a.value ?? a.description ?? a.type).join(' '));
      }
      if (msg.method === 'Runtime.exceptionThrown') {
        const d = msg.params.exceptionDetails;
        exceptions.push((d.exception && (d.exception.description || d.exception.value)) || d.text);
      }
    };
    const send = (method, params = {}) => new Promise((resolve, reject) => {
      const mid = ++id;
      pending.set(mid, { resolve, reject });
      ws.send(JSON.stringify({ id: mid, method, params }));
      setTimeout(() => { if (pending.has(mid)) { pending.delete(mid); reject(new Error('timeout: ' + method)); } }, 45000);
    });
    const evaluate = async (expression) => {
      const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true, userGesture: true });
      if (r.exceptionDetails) throw new Error('page threw: ' + JSON.stringify(r.exceptionDetails).slice(0, 300));
      return r.result.value;
    };
    /* rawKeyDown مش keyDown: أسهم الكيبورد مش نص، و keyDown مش بيوصل للصفحة. */
    const key = async (name, vk) => {
      await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: name, code: name, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
      await send('Input.dispatchKeyEvent', { type: 'keyUp', key: name, code: name, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
    };

    await send('Page.enable');
    await send('Runtime.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: BROWSER_WIDTH, height: BROWSER_HEIGHT, deviceScaleFactor: 1, mobile: true });
    /* انتظار النشر: لحد ما app.min.js اللي على الموقع يطابق اللي في الريبو */
    const wantApp = repoAppHash();
    if (wantApp) {
      let live = '';
      for (let i = 0; i < 45 && live !== wantApp; i++) {
        try {
          const res = await fetch(SITE + '/app.min.js?settle=' + Date.now(), { cache: 'no-store' });
          const body = Buffer.from(await res.arrayBuffer());
          live = createHash('sha256').update(body).digest('hex');
        } catch { /* لسه */ }
        if (live !== wantApp) await sleep(2000);
      }
      if (live !== wantApp) bad('the live site is still serving a different app.min.js after 90s; the check would judge code that is not this deploy');
      else ok('the live site is serving this commit\'s app.min.js');
    }

    await send('Page.navigate', { url: PAGE_URL });
    await send('Page.bringToFront');

    let ready = false;
    for (let i = 0; i < 200 && !ready; i++) {
      await sleep(100);
      try { ready = (await evaluate('document.readyState')) === 'complete'; } catch { /* لسه */ }
    }
    if (!ready) { bad('the page did not finish loading: ' + PAGE_URL); return; }

    /* استنى الأذكار تترسم (app.min.js بيبني الكروت بعد التحميل) */
    let state = null;
    for (let i = 0; i < 100; i++) {
      state = await evaluate(STATE);
      if (state.cards > 0) break;
      await sleep(100);
    }

    /* 1. زرّ القائمة والحالة الأولى */
    const before = problems.length;
    if (!state.hasButton) bad('no menu button (#menu-btn) on the page');
    else {
      if (state.buttonSize[0] < 44 || state.buttonSize[1] < 44) bad('the menu button is ' + state.buttonSize.join('x') + ', expected at least 44x44');
      if (state.expanded !== 'false') bad('the menu button starts with aria-expanded="' + state.expanded + '"');
    }
    if (state.drawer) bad('the drawer is open when the page loads');
    if (state.overlay) bad('the overlay is visible when the page loads');
    if (!state.label) bad('the header shows no current-section label');
    if (!state.adhkar) bad('the adhkar view is not visible when the page opens');
    if (state.today) bad('the "today" panel is visible when the page opens');
    if (state.cards < 5) bad('only ' + state.cards + ' adhkar cards rendered when the page opens');
    if (problems.length === before) ok('closed on load: menu button ' + state.buttonSize.join('x') + ', label "' + state.label + '", adhkar visible');

    /* 2. الفتح */
    const openDrawer = async (label) => {
      const b = problems.length;
      await evaluate("document.getElementById('menu-btn').click()");
      await sleep(350);
      const s2 = await evaluate(STATE);
      if (!s2.drawer) bad(label + ': the drawer did not open');
      if (!s2.overlay) bad(label + ': the overlay did not appear');
      if (s2.expanded !== 'true') bad(label + ': aria-expanded is "' + s2.expanded + '"');
      if (!s2.focusInDrawer) bad(label + ': focus did not move into the drawer');
      return s2;
    };

    let st = await openDrawer('opening with the menu button');
    if (problems.length === before) ok('the drawer opens from the menu button, overlay shown, focus inside');

    /* 3. المجموعتان والعدّاد والحالي */
    const b3 = problems.length;
    if (st.groups.length !== 2) bad(st.groups.length + ' groups in the drawer, expected 2');
    const names = st.groups.map((g) => g.label);
    if (names[0] !== 'أذكار أخرى') bad('the first group is "' + names[0] + '", expected «أذكار أخرى»');
    if (names[1] !== 'الأقسام') bad('the second group is "' + names[1] + '", expected «الأقسام»');
    for (const g of st.groups) {
      if (!/^\d+$/.test(g.count)) bad('group «' + g.label + '» has no numeric count badge ("' + g.count + '")');
      else if (Number(g.count) !== g.items) bad('group «' + g.label + '» badge says ' + g.count + ' but has ' + g.items + ' items');
    }
    if (st.current.length !== 1) bad(st.current.length + ' items are marked current, expected exactly 1');
    if (st.badges !== 1) bad(st.badges + ' «الحالي» badges visible, expected exactly 1');
    if (st.current[0] && st.label && st.current[0] !== st.label) bad('the current item is "' + st.current[0] + '" but the header says "' + st.label + '"');
    if (problems.length === b3) ok('two groups with honest counts (' + st.groups.map((g) => g.label + ' ' + g.count).join(', ') + '), one current item with «الحالي», header matches');

    /* 4. Esc */
    const b4 = problems.length;
    await key('Escape', 27);
    await sleep(300);
    let s4 = await evaluate(STATE);
    if (s4.drawer) bad('Esc did not close the drawer');
    if (s4.overlay) bad('Esc did not hide the overlay');
    if (!s4.focusIsButton) bad('Esc did not return focus to the menu button');
    if (problems.length === b4) ok('Esc closes the drawer and returns focus to the menu button');

    /* 5. النقر على الخلفية */
    const b5 = problems.length;
    await openDrawer('reopening for the overlay test');
    await evaluate("document.getElementById('drawer-overlay').click()");
    await sleep(300);
    s4 = await evaluate(STATE);
    if (s4.drawer) bad('clicking the overlay did not close the drawer');
    if (!s4.focusIsButton) bad('closing on the overlay did not return focus to the menu button');
    if (problems.length === b5) ok('the overlay closes the drawer');

    /* 6. زرّ الإغلاق */
    const b6 = problems.length;
    await openDrawer('reopening for the close button');
    await evaluate("document.querySelector('.drawer__close').click()");
    await sleep(300);
    s4 = await evaluate(STATE);
    if (s4.drawer) bad('the close button did not close the drawer');
    if (!s4.focusIsButton) bad('the close button did not return focus to the menu button');
    if (problems.length === b6) ok('the X button closes the drawer');

    /* 7. اختيار قسم من الدرج */
    const b7 = problems.length;
    await openDrawer('reopening to pick a section');
    const picked = await evaluate(`(() => {
      const g = document.querySelectorAll('.dgroup')[1];
      const items = Array.from(g.querySelectorAll('.ditem[data-key]'));
      const target = items.find((a) => !a.classList.contains('is-now'));
      const key = target.getAttribute('data-key');
      const title = target.querySelector('.ditem__t').textContent;
      target.click();
      return { key, title };
    })()`);
    await sleep(700);
    const s7 = await evaluate(STATE);
    if (s7.drawer) bad('picking a section did not close the drawer');
    if (s7.hash !== '#' + picked.key) bad('after picking "' + picked.title + '" the hash is "' + s7.hash + '", expected "#' + picked.key + '"');
    if (s7.label !== picked.title) bad('after picking "' + picked.title + '" the header says "' + s7.label + '"');
    if (s7.today) bad('picking a section opened the "today" panel');
    if (!s7.adhkar) bad('picking "' + picked.title + '" hid the adhkar view');
    if (s7.cards < 1) bad('picking "' + picked.title + '" rendered no cards');
    if (problems.length === b7) ok('picking a section from the drawer switches the view, updates the header, closes the drawer (' + picked.title + ', ' + s7.cards + ' cards)');

    /* 8. مدخلات قديمة: قيمة محفوظة في المتصفح أو #today في الرابط */
    const STALE = `(() => {
      const d = new Date();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      localStorage.setItem('adhkar.view.v1', JSON.stringify({ view: 'today', date: d.getFullYear() + '-' + m + '-' + day }));
      return true;
    })()`;
    const afterStaleLoad = async (url, label) => {
      await send('Page.navigate', { url });
      let s2 = null;
      for (let i = 0; i < 200; i++) {
        await sleep(100);
        try { s2 = await evaluate(STATE); if (s2.cards > 0) break; } catch { /* لسه بتفتح */ }
      }
      if (!s2) { bad(label + ': the page did not load'); return; }
      if (s2.today) bad(label + ': the "today" panel became visible');
      if (!s2.adhkar) bad(label + ': the adhkar view is hidden');
      if (s2.cards < 5) bad(label + ': the adhkar list is empty (' + s2.cards + ' cards)');
    };
    await evaluate(STALE);
    const b8 = problems.length;
    await afterStaleLoad(PAGE_URL + '&stale=1', 'a saved "today" view in the browser');
    await afterStaleLoad(SITE + '/#today', 'the URL hash #today');
    if (problems.length === b8) ok('a saved "today" view and #today both open on the adhkar');

    /* 6. الكونسول */
    if (exceptions.length) bad('page threw ' + exceptions.length + ' exception(s): ' + exceptions[0].split('\n')[0].slice(0, 160));
    if (consoleErrors.length) bad('console errors: ' + consoleErrors.length + ' -> ' + consoleErrors[0].slice(0, 160));
    if (!exceptions.length && !consoleErrors.length) ok('no console errors and no page exceptions');

    ws.close();
  } catch (err) {
    bad('tab check crashed: ' + err.message);
  } finally {
    cleanup();
  }
}

await main();

console.log('');
if (problems.length) {
  console.error('::error::' + problems.length + ' tab check(s) failed');
  for (const p of problems) console.error(' - ' + p);
  process.exit(1);
}
console.log('Tab check passed.');
