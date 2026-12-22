import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
import fs from 'node:fs';
const OUT = process.argv[2];
const LIST = [
 ['01-home','raw-home.png','미해제','보고 싶은 이야기를<br>골라 바로 시작'],
 ['02-station','raw-station-0.png','세 번째 승강장','사라진 친구가 보낸<br>마지막 사진 한 장'],
 ['03-look','st-look.png','세 번째 승강장','그림 속 물건을 눌러<br>단서를 모아요'],
 ['04-message','la-mom.png','자정의 무인 세탁소','엄마가 보낸 문자에도<br>단서가 있어요'],
 ['05-lock','ra-lock.png','끝나지 않은 방송','막히면 장치 안에서<br>바로 힌트'],
 ['06-apartment','ap-look.png','404호의 불빛','전기 끊긴 연립에<br>켜지는 창 하나'],
 ['07-ohang','oh.png','돌아오는 계절','내 생일로 열리는<br>나만의 결말'],
 ['08-cat','cat-look.png','고양이의 초대장','따뜻한 이야기도<br>함께 있어요'],
];
const css = `<link rel="stylesheet" href="../fonts-ui-v1.css"><style>
html,body{margin:0;background:#121110}
.c{width:1080px;height:1920px;position:relative;overflow:hidden;background:#121110;font-family:'IBM Plex Sans KR',sans-serif;color:#F4F0E8}
.k{position:absolute;left:150px;top:132px;margin:0;font:600 34px/1 'IBM Plex Sans KR';color:#BDB6AB}
.t{position:absolute;left:146px;top:192px;margin:0;font:700 76px/1.24 'IBM Plex Sans KR';letter-spacing:-.025em}
.rule{position:absolute;left:150px;right:150px;top:410px;border-top:2px solid #34312D}
.ph{position:absolute;left:150px;top:448px;width:780px;height:1387px;border:2px solid #34312D;box-sizing:content-box;overflow:hidden}
.ph img{display:block;width:780px;height:1387px}
</style>`;
const b = await chromium.launch();
const p = await b.newPage({ viewport:{width:1080,height:1920}, deviceScaleFactor:1 });
fs.mkdirSync(OUT,{recursive:true});
for (const [name,img,k,t] of LIST){
  const html = `<!doctype html><meta charset="utf-8">${css}<div class="c"><p class="k">${k}</p><h1 class="t">${t}</h1><div class="rule"></div><div class="ph"><img src="${img}"></div></div>`;
  fs.writeFileSync(`/home/claude/mihaeje/mystery-app/www/_store/${name}.html`, html);
  await p.goto(`http://localhost:8813/_store/${name}.html`); await p.evaluate(()=>document.fonts.ready); await p.waitForTimeout(300);
  await p.screenshot({path:`${OUT}/${name}.png`});
}
await b.close();
