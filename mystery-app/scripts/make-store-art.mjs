// 플레이 스토어용 그림: 휴대폰 스크린샷(문구 얹은 1080×1920) 8장 + 그래픽 이미지 1024×500
// 화면 캡처는 www 를 띄운 뒤 따로 찍어 둔 것(SHOTS 폴더의 s1~s8.png)을 쓴다
// node scripts/make-store-art.mjs <캡처 폴더>
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const here = path.dirname(fileURLToPath(import.meta.url));
const app = path.resolve(here, '..');
const web = path.resolve(app, '../mystery-site/web');
const shots = path.resolve(process.argv[2]);
const outDir = path.join(app, 'store/screenshots/phone');
const u = (p) => pathToFileURL(p).href;
const FONT = `@font-face{font-family:SUIT;src:url('${u(path.join(web, 'assets/SUIT-Variable.woff2'))}') format('woff2');font-weight:100 900}`;

// 문구 규칙: 마침표 없음 · 금지 표현 없음 · 편 수 숫자 넣지 않음 · 엔딩 화면 안 씀
const LIST = [
  ['01-home', 's1', '미해제', '보고 싶은 이야기를<br>골라 바로 시작'],
  ['02-detail', 's2', '004 · 세 번째 승강장', '이야기마다 다른<br>사건과 결말'],
  ['03-station-opening', 's3', '004 · 세 번째 승강장', '사라진 친구가 보낸<br>마지막 사진 한 장'],
  ['04-apartment-scene', 's4', '002 · 404호의 불빛', '그림 속 물건을 눌러<br>단서를 모아요'],
  ['05-radio-keypad', 's5', '003 · 끝나지 않은 방송', '막히면 장치 안에서<br>바로 힌트 받기'],
  ['06-ohang-intake', 's6', '010 · 돌아오는 계절', '내 생일로 열리는<br>나만의 결말'],
  ['07-cat-shop', 's7', '009 · 고양이의 초대장', '따뜻한 이야기도<br>함께 있어요'],
  ['08-laundry-scene', 's8', '008 · 자정의 무인 세탁소', '자정마다 빈 통으로<br>도는 6번 건조기'],
];

const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
for (const f of fs.readdirSync(outDir)) fs.rmSync(path.join(outDir, f));
for (const [name, shot, kicker, title] of LIST) {
  const html = `<!doctype html><meta charset="utf-8"><style>${FONT}
html,body{margin:0}
.c{width:1080px;height:1920px;position:relative;overflow:hidden;font-family:SUIT;background:radial-gradient(90% 45% at 50% 0%,#2a2010,#0b0a08 70%);color:#fff;text-align:center}
.k{position:absolute;top:96px;left:0;right:0;margin:0;font:700 34px/1 SUIT;letter-spacing:.06em;color:#e2b86e}
.t{position:absolute;top:158px;left:0;right:0;margin:0;font:900 70px/1.22 SUIT;letter-spacing:-.03em}
.ph{position:absolute;left:50%;top:400px;width:740px;height:1480px;margin-left:-370px;border-radius:48px;overflow:hidden;box-shadow:0 40px 90px rgba(0,0,0,.7),0 0 0 3px rgba(226,184,110,.35)}
.ph img{width:100%;height:100%;object-fit:cover;object-position:top}
</style><div class="c"><p class="k">${kicker}</p><h1 class="t">${title}</h1><div class="ph"><img src="${u(path.join(shots, shot + '.png'))}"></div></div>`;
  const f = path.join(shots, name + '.html'); fs.writeFileSync(f, html);
  await p.goto(u(f)); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(150);
  await p.screenshot({ path: path.join(outDir, name + '.png') });
  console.log('스크린샷', name);
}
// 그래픽 이미지 1024×500: 포스터 다섯 장을 부채꼴로 + 로고 + 한 줄
const posters = ['station', 'apartment', 'studio', 'laundry', 'garage'].map((id) => u(path.join(app, 'shell/posters', id + '-720.webp')));
const fg = `<!doctype html><meta charset="utf-8"><style>${FONT}
html,body{margin:0}
.c{width:1024px;height:500px;position:relative;overflow:hidden;background:radial-gradient(70% 90% at 70% 50%,#2a2010,#0b0a08 75%);font-family:SUIT}
.logo{position:absolute;left:64px;top:150px;height:70px;filter:brightness(0) invert(1)}
.tag{position:absolute;left:66px;top:250px;margin:0;font:800 34px/1.35 SUIT;color:#fff;letter-spacing:-.02em}
.tag b{color:#e2b86e}
.p{position:absolute;top:70px;width:220px;height:330px;border-radius:12px;object-fit:cover;box-shadow:0 20px 40px rgba(0,0,0,.6),0 0 0 2px rgba(226,184,110,.3)}
</style><div class="c">
<img class="p" src="${posters[4]}" style="left:800px;top:96px;transform:rotate(10deg);opacity:.9">
<img class="p" src="${posters[3]}" style="left:690px;top:70px;transform:rotate(5deg)">
<img class="p" src="${posters[2]}" style="left:575px;top:60px;transform:rotate(0deg)">
<img class="p" src="${posters[1]}" style="left:462px;top:76px;transform:rotate(-5deg)">
<img class="p" src="${posters[0]}" style="left:352px;top:104px;transform:rotate(-10deg)">
<img class="logo" src="${u(path.join(web, 'assets/mihaeje-logo-v2.webp'))}">
<p class="tag">그림 속 단서로 푸는<br><b>이야기 방탈출</b></p>
</div>`;
const ff = path.join(shots, 'feature.html'); fs.writeFileSync(ff, fg);
await p.setViewportSize({ width: 1024, height: 500 });
await p.goto(u(ff)); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(200);
await p.screenshot({ path: path.join(app, 'store/feature-1024x500.png') });
console.log('그래픽 이미지');
await b.close();
