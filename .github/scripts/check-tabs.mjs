#!/usr/bin/env node
/*
  يفحص حالة تبويبات الصفحة الرئيسية على الموقع الحيّ بعد النشر.

  السبب: قسم «النهاردة» موجود في index.html من غير أي تبويب بيفتحه، وكان
  سهم الكيبورد بيدخل الزائر فيه فيفضل مخفي الأذكار ومفيش رجوع، ومعاه TypeError
  على tab-today اللي مش موجود. الإصلاح خلّى الأقسام الممكنة هي التبويبات
  الموجودة بس. الفحص ده بيمنع رجوع العطل من غير ما حد ياخد باله:

    1. كل تبويب له id="tab-<view>" والعنصر اللي بيوصله aria-controls موجود.
    2. الصفحة تفتح على الأذكار، و«النهاردة» مش ظاهر ولا مرة.
    3. أسهم الكيبورد بتنقّل بين التبويبات بس: كل تبويب بيعرض عرضه (تبويبا
       الأذكار بيعرضوا القائمة، و«الأقسام» بيفتح فهرس الأقسام)، والتركيز يفضل
       على تبويب حقيقي، والهاش ما يبقاش #today.
    4. مفيش خطأ في الكونسول ولا استثناء في الصفحة طول الفحص.

  بيشتغل بمتصفح Chrome الموجود على الـ runner، من غير أي مكتبة خارجية.
*/

import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, rmSync, existsSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const SITE = (process.env.SITE_URL || 'https://binyan.pages.dev').replace(/\/+$/, '');
/* صفحة الأذكار بقت تُطلب بعنوانها ومعاها هاش: الجذر «/» بقى بيودّي الزائر
   اللي شاف المقدمة على صفحة المنشاوي (اللي بقت الصفحة الرئيسية)، فالجذر ما
   بقاش بيوري تبويبات الأذكار. الهاش بيمنع التحويل ويفتح صفحة الأذكار زي ما
   هي، والفحص بيفضل بيحرس نفس العطل اللي اتعمل عشانه. */
const AZKAR = SITE + '/index.html?tabcheck=' + Date.now();
const PAGE_URL = AZKAR + '#morning';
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
  const tabs = Array.from(document.querySelectorAll('.switch__btn[data-view]'));
  const active = document.activeElement;
  return {
    tabs: tabs.map((t) => ({
      view: t.getAttribute('data-view'),
      id: t.id,
      selected: t.getAttribute('aria-selected'),
      controls: t.getAttribute('aria-controls') || '',
      panelExists: !!document.getElementById(t.getAttribute('aria-controls') || '')
    })),
    adhkar: shown(document.getElementById('adhkar-view')),
    sections: shown(document.getElementById('sections-view')),
    today: shown(document.getElementById('today-panel')),
    cards: document.querySelectorAll('#panel .card').length,
    selected: tabs.filter((t) => t.getAttribute('aria-selected') === 'true').map((t) => t.getAttribute('data-view')),
    activeId: active ? (active.id || active.tagName) : null,
    activeIsTab: !!(active && active.matches && active.matches('.switch__btn[data-view]')),
    hash: location.hash
  };
})()`;

/* كل تبويب وشنو بيظهر: تبويبا الأذكار بيعرضوا القائمة، و«الأقسام» بيفتح
   فهرس الأقسام. أي تبويب تالت بيفتح عرضه هو، مش الأذكار. */
const EXPECT = { morning: 'adhkar', evening: 'adhkar', sections: 'sections' };
const expectOf = (view) => EXPECT[view] || 'adhkar';

async function main() {
  const bin = chromeBinary();
  if (!bin) {
    bad('no Chrome/Chromium binary found; the tab check cannot run');
    return;
  }

  /* تشغيل Chrome بمحاولات: على الـrunner ساعات بيتأخر أو يموت في أول مرة
     (شوفناه أكتر من مرة: «no devtools port» وبعدين يشتغل عادي في إعادة
     التشغيل). بنجرّب تلات مرات بمهلة ٤٥ ثانية للمرة، بدل ما الفحص كله
     يفشل بسبب إن المتصفح اتأخر. */
  let profile = '';
  let proc = null;
  let stderr = '';
  let port = 0;
  for (let attempt = 1; attempt <= 3 && !port; attempt++) {
    profile = mkdtempSync(join(tmpdir(), 'binyan-tabs-'));
    stderr = '';
    const child = spawn(bin, [
      '--headless=new', '--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu',
      '--disable-dev-shm-usage', '--no-first-run', '--no-default-browser-check',
      '--hide-scrollbars', '--remote-debugging-port=0', '--user-data-dir=' + profile,
      '--window-size=' + BROWSER_WIDTH + ',' + BROWSER_HEIGHT, 'about:blank'
    ], { stdio: ['ignore', 'ignore', 'pipe'] });
    child.stderr.on('data', (d) => { stderr += d.toString(); });
    proc = child;
    const portFile = join(profile, 'DevToolsActivePort');
    for (let i = 0; i < 900 && !port; i++) {
      if (child.exitCode !== null) break;
      if (existsSync(portFile)) {
        const first = (await import('node:fs')).readFileSync(portFile, 'utf8').split('\n')[0];
        if (first) port = Number(first);
      }
      if (!port) await sleep(50);
    }
    if (!port) {
      try { child.kill('SIGKILL'); } catch { /* خلاص */ }
      if (attempt < 3) await sleep(2000);
    }
  }

  const cleanup = () => {
    try { if (proc) proc.kill('SIGKILL'); } catch { /* خلاص */ }
    try { if (profile) rmSync(profile, { recursive: true, force: true }); } catch { /* خلاص */ }
  };

  try {
    if (!port) { bad('Chrome did not start after 3 attempts (no devtools port): ' + stderr.slice(0, 300)); return; }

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

    /* 1. الربط بين التبويبات واللوحات */
    if (!state.tabs.length) bad('no tab buttons with data-view were found on the page');
    for (const t of state.tabs) {
      if (t.id !== 'tab-' + t.view) bad('tab "' + t.view + '" has id "' + t.id + '", expected "tab-' + t.view + '"');
      if (!t.panelExists) bad('tab "' + t.view + '" points aria-controls at "' + t.controls + '", which is not on the page');
    }
    if (!problems.length) ok(state.tabs.length + ' tabs are wired to their panels (' + state.tabs.map((t) => t.view).join(', ') + ')');

    /* 2. الحالة الأولى: الأذكار ظاهرة و«النهاردة» مخفي */
    const before = problems.length;
    if (!state.adhkar) bad('the adhkar view is not visible when the page opens');
    if (state.today) bad('the "today" panel is visible when the page opens');
    if (state.cards < 5) bad('only ' + state.cards + ' adhkar cards rendered when the page opens');
    if (state.selected.length !== 1) bad(state.selected.length + ' tabs are marked selected, expected exactly 1');
    if (problems.length === before) ok('the page opens on the adhkar (' + state.cards + ' cards), "today" hidden');

    /* 3. أسهم الكيبورد على كل تبويب */
    for (const tab of state.tabs) {
      for (const [name, vk] of [['ArrowLeft', 37], ['ArrowRight', 39]]) {
        /* نبدأ من التبويب نفسه في كل ضغطة، وإلا السهم ممكن يعدّي على «النهاردة»
           من غير ما يلمسها الفحص. */
        await evaluate(`document.getElementById('tab-${tab.view}').click()`);
        await sleep(150);
        const focused = await evaluate(`(() => { const el = document.getElementById('tab-${tab.view}'); if (!el) return false; el.focus(); return document.activeElement === el; })()`);
        if (!focused) { bad('could not focus tab-' + tab.view); continue; }
        const from = await evaluate(STATE);
        if (from.selected[0] !== tab.view) bad(name + ': started on ' + from.selected[0] + ' instead of ' + tab.view);
        await key(name, vk);
        await sleep(250);
        const after = await evaluate(STATE);
        const label = name + ' on tab-' + tab.view;
        /* لازم الحركة تحصل فعلًا، وإلا الفحص بيمرّ من غير ما يجرّب حاجة. */
        if (after.selected[0] === from.selected[0]) bad(label + ': the arrow key did not move the selected tab');
        if (after.today) bad(label + ': the "today" panel became visible');
        const want = expectOf(after.selected[0]);
        if (want === 'sections') {
          if (!after.sections) bad(label + ': tab-' + after.selected[0] + ' should open the sections index, but it is hidden');
          if (after.adhkar) bad(label + ': tab-' + after.selected[0] + ' should hide the adhkar list');
        } else {
          if (!after.adhkar) bad(label + ': the adhkar view was hidden');
          if (after.cards < 5) bad(label + ': the adhkar list is empty (' + after.cards + ' cards)');
          if (after.sections) bad(label + ': the sections index stayed visible on ' + after.selected[0]);
        }
        if (!after.activeIsTab) bad(label + ': focus moved to "' + after.activeId + '", which is not a tab');
        if (after.selected.length !== 1) bad(label + ': ' + after.selected.length + ' tabs are marked selected');
        if (after.hash === '#today') bad(label + ': the URL hash became #today');
        if (after.activeIsTab && after.activeId !== 'tab-' + after.selected[0]) {
          bad(label + ': focus is on ' + after.activeId + ' but ' + after.selected[0] + ' is the selected tab');
        }
      }
    }
    if (problems.length === before) ok('arrow keys stay inside the tabs: each tab shows its own view, focus on a real tab, no #today');

    /* 4. النقر بالماوس على كل تبويب */
    for (const tab of state.tabs) {
      await evaluate(`document.getElementById('tab-${tab.view}').click()`);
      await sleep(200);
      const after = await evaluate(STATE);
      if (after.today) bad('clicking tab-' + tab.view + ': the "today" panel became visible');
      const want = expectOf(tab.view);
      if (want === 'sections') {
        if (!after.sections) bad('clicking tab-' + tab.view + ': the sections index should be visible');
        if (after.adhkar) bad('clicking tab-' + tab.view + ': the adhkar list should be hidden');
      } else {
        if (!after.adhkar) bad('clicking tab-' + tab.view + ': the adhkar view was hidden');
        if (after.cards < 5) bad('clicking tab-' + tab.view + ': the adhkar list is empty (' + after.cards + ' cards)');
        if (after.sections) bad('clicking tab-' + tab.view + ': the sections index stayed visible');
      }
      if (after.selected[0] !== tab.view) bad('clicking tab-' + tab.view + ': selected tab is ' + after.selected[0]);
    }
    if (problems.length === before) ok('clicking each tab opens its own view (adhkar list or sections index)');

    /* 5. مدخلات قديمة: قيمة محفوظة في المتصفح أو #today في الرابط */
    const STALE = `(() => {
      const d = new Date();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      localStorage.setItem('adhkar.view.v1', JSON.stringify({ view: 'today', date: d.getFullYear() + '-' + m + '-' + day }));
      return true;
    })()`;
    const afterStaleLoad = async (url, label) => {
      await send('Page.navigate', { url });
      let s = null;
      for (let i = 0; i < 200; i++) {
        await sleep(100);
        try { s = await evaluate(STATE); if (s.cards > 0) break; } catch { /* لسه بتفتح */ }
      }
      if (!s) { bad(label + ': the page did not load'); return; }
      if (s.today) bad(label + ': the "today" panel became visible');
      if (!s.adhkar) bad(label + ': the adhkar view is hidden');
      if (s.cards < 5) bad(label + ': the adhkar list is empty (' + s.cards + ' cards)');
    };
    await evaluate(STALE);
    await afterStaleLoad(AZKAR + '&stale=1#morning', 'a saved "today" view in the browser');
    await afterStaleLoad(SITE + '/#today', 'the URL hash #today');
    if (problems.length === before) ok('a saved "today" view and #today both open on the adhkar');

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
