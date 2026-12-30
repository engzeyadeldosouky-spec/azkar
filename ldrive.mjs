import { chromium } from 'playwright-core';
const b = await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
const c = await b.newContext({viewport:{width:390,height:844}});
const p = await c.newPage();
await p.goto('https://binyan.pages.dev/',{waitUntil:'load'});
await p.waitForTimeout(1500);
const url = 'https://drive.usercontent.google.com/download?id=1w74YW976iv177sW2So7f5qpa5TlulaaV&export=download';
const res = await p.evaluate(async (u) => {
  function test(co) {
    return new Promise(function (resolve) {
      var a = new Audio();
      if (co) { a.crossOrigin = co; }
      var done = false;
      function fin(msg){ if(done) return; done=true; resolve(msg); }
      a.addEventListener('loadedmetadata', ()=>fin('meta ok dur='+a.duration));
      a.addEventListener('error', ()=>fin('error code='+(a.error&&a.error.code)+' msg='+(a.error&&a.error.message)));
      setTimeout(()=>fin('timeout rs='+a.readyState+' net='+a.networkState), 12000);
      a.src = u; a.load();
      var pr = a.play(); if (pr && pr.catch) pr.catch(function(){});
    });
  }
  return { plain: await test(null), cors: await test('anonymous') };
}, url);
console.log(JSON.stringify(res,null,1));
await b.close();
