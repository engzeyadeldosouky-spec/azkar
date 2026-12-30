import { chromium } from 'playwright-core';
const b = await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const c = await b.newContext({viewport:{width:390,height:844}});
const p = await c.newPage();
const seen=[];
p.on('response', async r=>{ if(/googleusercontent|drive\.google/.test(r.url())) seen.push(r.status()+' '+r.headers()['content-type']+' '+r.url().slice(0,80)); });
await p.goto('https://binyan.pages.dev/',{waitUntil:'load'});
const url = 'https://drive.usercontent.google.com/download?id=1w74YW976iv177sW2So7f5qpa5TlulaaV&export=download';
const out = await p.evaluate(async (u)=>{
  try {
    const r = await fetch(u, { redirect: 'follow' });
    const buf = await r.clone().arrayBuffer();
    const head = new TextDecoder().decode(new Uint8Array(buf.slice(0, 220)));
    return { status: r.status, type: r.headers.get('content-type'), url: r.url, len: buf.byteLength, head: head.slice(0,200) };
  } catch (e) { return { err: String(e) }; }
}, url);
console.log(JSON.stringify(out,null,1));
console.log('SEEN', JSON.stringify(seen.slice(0,6),null,1));
await b.close();
