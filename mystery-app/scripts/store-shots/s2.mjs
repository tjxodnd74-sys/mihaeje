import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ids = process.argv.slice(2);
const b = await chromium.launch();
const ctx = await b.newContext({ viewport:{width:410,height:729}, deviceScaleFactor:2, isMobile:true, hasTouch:true, locale:'ko-KR', timezoneId:'Asia/Seoul', userAgent:'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36 MihaejeApp/1.0.0' });
await ctx.addInitScript(()=>{try{sessionStorage.setItem('ah-splashed','1');localStorage.setItem('mihaeje-intro-v1','1')}catch(e){}});
for (const id of ids){
 const p = await ctx.newPage();
 await p.goto(`http://localhost:8813/play.html?case=${id}`); await p.waitForTimeout(2500);
 await p.screenshot({path:`raw-${id}-0.png`});
 const btns = await p.$$eval('button', bs=>bs.filter(b=>b.offsetParent).map(b=>b.textContent.trim().slice(0,20)));
 console.log(id, 'buttons:', btns.join(' | '));
 await p.close();
}
await b.close();
