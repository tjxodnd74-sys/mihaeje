import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
// usage: node s6.mjs <case> <out> <mode> [label] [panPx]
const [id, out, mode, label, pan] = process.argv.slice(2);
const b = await chromium.launch({args:['--lang=ko-KR'], env:{...process.env, LANG:'ko_KR.UTF-8', LANGUAGE:'ko'}});
const ctx = await b.newContext({ viewport:{width:410,height:729}, deviceScaleFactor:2, isMobile:true, hasTouch:true, locale:'ko-KR', timezoneId:'Asia/Seoul', userAgent:'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36 MihaejeApp/1.0.0' });
await ctx.addInitScript(()=>{try{sessionStorage.setItem('ah-splashed','1');localStorage.setItem('mihaeje-intro-v1','1')}catch(e){}});
const p = await ctx.newPage(); p.setDefaultTimeout(5000);
const vis = ()=>p.$$eval('button', bs=>bs.filter(b=>b.offsetParent).map(b=>b.textContent.trim().slice(0,24)));
await p.goto(`http://localhost:8813/play.html?case=${id}`); await p.waitForTimeout(1500);
await p.getByText('처음부터 하기').click(); await p.waitForTimeout(1200);
await p.getByText('모두 보기').click().catch(()=>{}); await p.waitForTimeout(700);
let v = (await vis()).filter(t=>!/배경음|모두 보기/.test(t));
if (v.length) await p.getByRole('button',{name:v[v.length-1]}).first().click();
await p.waitForTimeout(2500);
if (pan) { await p.evaluate((x)=>{const s=document.querySelector('.v2-scroll'); if(s) s.scrollLeft=+x;}, pan); await p.waitForTimeout(600); }
// hide swipe hint
await p.evaluate(()=>{document.querySelectorAll('.v2-swipe-hint,.v2-pan-hint,[class*="hint-swipe"],[class*="swipe"]').forEach(e=>e.style.display='none')});
if (mode==='look') { await p.locator('button', {hasText:'살펴보기'}).first().click(); await p.waitForTimeout(500); }
if (mode==='open') {
  await p.evaluate((l)=>{const h=[...document.querySelectorAll('.v2-hotspot')].find(h=>(h.getAttribute('aria-label')||h.textContent).includes(l)); h.scrollIntoView({inline:'center'}); h.click();}, label);
  await p.waitForTimeout(1800);
}
if (mode==='fill') { await p.fill('input[type=date]','1998-03-15'); await p.fill('input[type=time]','14:30'); await p.evaluate(()=>document.activeElement.blur()); await p.mouse.click(400,700); await p.waitForTimeout(300); }
await p.screenshot({path:out});
console.log((await vis()).join('|'));
await b.close();
