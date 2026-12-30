import { chromium } from 'playwright-core';
const b = await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
const c = await b.newContext({viewport:{width:390,height:844}});
const p = await c.newPage();
const logs=[];
p.on('console', m=>logs.push(m.type()+': '+m.text().slice(0,220)));
await p.addInitScript(()=>{ window.__viol=[]; document.addEventListener('securitypolicyviolation', e=>window.__viol.push(e.violatedDirective+' blocked='+e.blockedURI+' src='+e.sourceFile)); });
await p.addInitScript(()=>{try{localStorage.setItem('bunyan.intro.v1','1')}catch(e){}});
await p.goto('https://binyan.pages.dev/lessons',{waitUntil:'load'});
await p.waitForTimeout(2000);
const url='https://drive.usercontent.google.com/download?id=1w74YW976iv177sW2So7f5qpa5TlulaaV&export=download';
const r = await p.evaluate(async (u)=>{
  const a = new Audio(); a.src = u; a.load();
  await new Promise(res=>setTimeout(res,6000));
  return { rs:a.readyState, net:a.networkState, err:a.error&&a.error.code, cur:a.currentSrc.slice(0,80), viol:window.__viol.slice(0,4) };
}, url);
console.log('AUDIO', JSON.stringify(r,null,1));
console.log('LOGS', JSON.stringify(logs.filter(l=>/csp|policy|refus|block|media/i.test(l)).slice(0,6),null,1));
await b.close();
