import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const b = await chromium.launch();
const ctx = await b.newContext({ viewport:{width:410,height:729}, deviceScaleFactor:2, isMobile:true, hasTouch:true, locale:'ko-KR', timezoneId:'Asia/Seoul', userAgent:'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36 MihaejeApp/1.0.0' });
const p = await ctx.newPage();
await p.addInitScript(()=>{try{sessionStorage.setItem('ah-splashed','1')}catch(e){}});
await p.goto('http://localhost:8813/index.html'); await p.waitForTimeout(2000);
await p.getByText('건너뛰기').click(); await p.waitForTimeout(800);
const ls = await p.evaluate(()=>JSON.stringify(Object.keys(localStorage)));
console.log(ls);
await p.evaluate(()=>{for(const e of document.querySelectorAll('*'))if(e.scrollHeight>e.clientHeight+100&&/auto|scroll/.test(getComputedStyle(e).overflowY))e.scrollTop=14;scrollTo(0,14)});await p.waitForTimeout(400);await p.screenshot({path:'raw-home.png'});
for (let i=1;i<=4;i++){ await p.mouse.wheel(0,700); await p.waitForTimeout(500); await p.screenshot({path:`raw-home-${i}.png`}); }
await b.close();
