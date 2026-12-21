import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
import fs from 'node:fs';
const html = `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="../fonts-ui-v1.css"><style>
html,body{margin:0;background:#121110}
.c{width:1024px;height:500px;position:relative;overflow:hidden;background:#121110;font-family:'IBM Plex Sans KR'}
.logo{position:absolute;left:64px;top:150px;height:54px;filter:brightness(0) invert(1);opacity:.96}
.tag{position:absolute;left:64px;top:240px;margin:0;font:700 36px/1.35 'IBM Plex Sans KR';color:#F4F0E8;letter-spacing:-.02em}
.sub{position:absolute;left:64px;top:346px;margin:0;font:400 20px/1 'IBM Plex Sans KR';color:#BDB6AB}
.p{position:absolute;top:40px;width:280px;height:420px;object-fit:cover;outline:1px solid #34312D}
</style><div class="c">
<img class="p" src="../app-posters/station-720.webp" style="left:412px">
<img class="p" src="../app-posters/studio-720.webp" style="left:704px">
<img class="logo" src="../assets/mihaeje-logo-v2.webp">
<p class="tag">그림 속 단서로 푸는<br>이야기 방탈출</p>
<p class="sub">추리부터 따뜻한 이야기까지</p>
</div>`;
fs.writeFileSync('/home/claude/mihaeje/mystery-app/www/_store/feature.html', html);
const b = await chromium.launch(); const p = await b.newPage({viewport:{width:1024,height:500}});
await p.goto('http://localhost:8813/_store/feature.html'); await p.evaluate(()=>document.fonts.ready); await p.waitForTimeout(400);
await p.screenshot({path:'/home/claude/work/store/final/feature-1024x500.png'}); await b.close();
