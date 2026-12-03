// 앱 홈의 세로 포스터(2:3)를 만든다 — 편마다 따로 디자인한 틀(글자·배치·색·소품이 다 다름)
// → shell/posters/<id>-720.webp, <id>-360.webp
// 로컬에서 한 번 돌려 결과를 저장소에 넣는다 (CI 는 만들어 둔 그림만 복사)
// node scripts/make-posters.mjs [id ...]   (playwright + python3 PIL 필요)
// 규칙: 제목은 고딕 계열(SUIT·Pretendard·둥근 고딕) — 명조·궁서 느낌 금지 · 엔딩 그림 쓰지 않기(스포일러)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const here = path.dirname(fileURLToPath(import.meta.url));
const app = path.resolve(here, '..');
const web = path.resolve(app, '../mystery-site/web');
const out = path.join(app, 'shell/posters');
const tmp = fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'posters-'));
fs.mkdirSync(out, { recursive: true });

const cases = JSON.parse(fs.readFileSync(path.join(web, 'cases.json'), 'utf8'));
const only = process.argv.slice(2);
const u = (p) => pathToFileURL(p).href;
const A = (p) => u(path.join(web, 'assets', p));
const scene = (id, f) => A(`v2/${id}/${f}.webp`);
const cover = (id) => A(`covers/${id}-v1.webp`);
const LOGO = A('mihaeje-logo-v2.webp');
const GRAIN = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='240'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`;

const FONTS = `
@font-face{font-family:SUIT;src:url('${A('SUIT-Variable.woff2')}') format('woff2');font-weight:100 900}
@font-face{font-family:PR;src:url('${A('PretendardVariable.woff2')}') format('woff2');font-weight:100 900}
@font-face{font-family:Hand;src:url('${A('fonts/MihaejeHand-400.woff2')}') format('woff2')}
@font-face{font-family:Round;src:url('${A('fonts/MihaejeLetter-700.woff2')}') format('woff2');font-weight:700}
@font-face{font-family:Pet;src:url('${A('fonts/MihaejePet-400.woff2')}') format('woff2')}
@font-face{font-family:Type;src:url('${A('fonts/MihaejeArchive-400.woff2')}') format('woff2')}
html,body{margin:0;background:#000}
.p{position:relative;width:720px;height:1080px;overflow:hidden;font-family:SUIT,sans-serif;color:#fff}
.abs{position:absolute}
.fill{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.grain{position:absolute;inset:0;pointer-events:none;opacity:.1;mix-blend-mode:overlay;background-image:${GRAIN}}
.logo{position:absolute;height:34px}
.logo.w{filter:brightness(0) invert(1)}
.logo.k{filter:brightness(0);opacity:.85}
`;

// 편마다 다른 포스터
const T = {
  // 1 정비소 — 공업용: 노란 경고 테이프, 왼쪽 정렬 굵은 제목, 호박색
  garage: (c) => `<style>
.bg{filter:saturate(.9) contrast(1.15) brightness(.8) sepia(.25);object-position:46% center;transform:scale(1.05)}
.sh{position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.2),rgba(0,0,0,0) 30%,rgba(0,0,0,.55) 60%,#0a0804 92%)}
.tape{position:absolute;left:-60px;right:-60px;top:250px;height:74px;transform:rotate(-8deg);background:repeating-linear-gradient(-45deg,#f2c230 0 34px,#16130c 34px 68px);box-shadow:0 10px 30px rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center}
.tape span{background:#f2c230;color:#16130c;font:900 26px/1 PR;letter-spacing:.3em;padding:10px 22px}
.t{left:52px;bottom:150px;margin:0;font:900 150px/.92 PR;letter-spacing:-.06em;color:#fff}
.t b{display:block;color:#f2c230}
.s{left:56px;bottom:100px;margin:0;font:600 28px/1 SUIT;color:#e8e0cf}
.m{left:56px;bottom:56px;margin:0;font:700 19px/1 SUIT;letter-spacing:.28em;color:#f2c230}
.r{right:44px;bottom:56px;margin:0;font:800 19px/1 SUIT;letter-spacing:.1em;color:#16130c;background:#f2c230;padding:8px 10px}
</style>
<img class="fill bg" src="${cover('garage')}"><div class="sh"></div>
<div class="tape"><span>출입 금지 · 폐업 정비소</span></div>
<img class="logo w" style="top:44px;left:52px" src="${LOGO}">
<h1 class="abs t">마지막<b>정비소</b></h1><p class="abs s">${c.subtitle}</p><p class="abs m">NO.001 · 추리 · 알리바이</p><p class="abs r">★★★★★</p>
<div class="grain"></div>`,

  // 2 404호 — 미니멀 괴담: 차가운 청색, 거대한 테두리 숫자 404, 창 하나만 따뜻함, 얇은 제목
  apartment: (c) => `<style>
.bg{object-position:100% center;filter:saturate(.6) brightness(.95) contrast(1.12) hue-rotate(-8deg)}
.cold{position:absolute;inset:0;background:linear-gradient(180deg,rgba(10,22,40,.55),rgba(10,22,40,.15) 26%,rgba(4,8,16,.05) 45%,rgba(2,4,8,.9) 74%,#020409)}
.big{left:0;right:0;top:470px;margin:0;text-align:center;font:900 330px/1 PR;letter-spacing:-.04em;color:transparent;-webkit-text-stroke:2px rgba(205,225,255,.38)}
.glow{position:absolute;left:500px;top:326px;width:72px;height:72px;border-radius:50%;background:radial-gradient(circle,rgba(255,200,110,.55),rgba(255,180,80,0) 70%);filter:blur(4px)}
.t{left:0;right:0;bottom:178px;margin:0;text-align:center;font:200 66px/1 SUIT;letter-spacing:.34em;color:#f1f4fa;text-indent:.34em}
.line{position:absolute;left:330px;width:60px;height:1px;bottom:150px;background:#ffc46e}
.s{left:0;right:0;bottom:104px;margin:0;text-align:center;font:400 24px/1 SUIT;letter-spacing:.12em;color:#b7c3d6}
.m{left:0;right:0;bottom:56px;margin:0;text-align:center;font:600 16px/1 SUIT;letter-spacing:.4em;color:#6f7d93}
</style>
<img class="fill bg" src="${cover('apartment')}"><div class="cold"></div><div class="glow"></div>
<p class="abs big">404</p>
<img class="logo w" style="top:46px;left:50%;transform:translateX(-50%);height:28px;opacity:.85" src="${LOGO}">
<h1 class="abs t">404호의 불빛</h1><div class="line"></div><p class="abs s">${c.subtitle}</p><p class="abs m">NO.002 · 도시괴담</p>
<div class="grain"></div>`,

  // 3 방송 — 빨강 단색: ON AIR 등, 큰 시각 표시, 파형, 세 줄 제목
  radio: (c) => `<style>
.bg{filter:grayscale(1) contrast(1.3) brightness(.7);object-position:52% center}
.duo{position:absolute;inset:0;background:#c3141c;mix-blend-mode:multiply}
.sh{position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.35),rgba(0,0,0,0) 35%,rgba(10,0,0,.75) 70%,#0c0202)}
.onair{top:110px;left:50%;transform:translateX(-50%);margin:0;padding:14px 30px;border:3px solid #ff3b3b;border-radius:10px;font:900 40px/1 PR;letter-spacing:.2em;color:#ff4d4d;text-shadow:0 0 18px #ff2020,0 0 40px #ff2020;box-shadow:0 0 30px rgba(255,40,40,.5),inset 0 0 20px rgba(255,40,40,.3)}
.tc{left:0;right:0;top:220px;margin:0;text-align:center;font:200 92px/1 SUIT;letter-spacing:.06em;color:#fff;font-variant-numeric:tabular-nums}
.wave{position:absolute;left:40px;right:40px;top:350px;height:90px}
.t{left:52px;bottom:160px;margin:0;font:900 108px/.98 PR;letter-spacing:-.05em}
.t i{font-style:normal;color:#ff4d4d}
.s{left:56px;bottom:104px;margin:0;font:500 25px/1 SUIT;color:#f3d6d6}
.m{left:56px;bottom:58px;margin:0;font:700 18px/1 SUIT;letter-spacing:.3em;color:#ff6b6b}
</style>
<img class="fill bg" src="${scene('radio', 'studioA')}"><div class="duo"></div><div class="sh"></div>
<img class="logo w" style="top:44px;left:52px" src="${LOGO}">
<p class="abs onair">ON AIR</p><p class="abs tc">02:00</p>
<svg class="wave" viewBox="0 0 640 90" preserveAspectRatio="none"><path d="M0 45 ${Array.from({ length: 64 }, (_, i) => `L${i * 10 + 5} ${45 + Math.round(Math.sin(i * 1.7) * Math.sin(i * .23) * 38)}`).join(' ')} L640 45" fill="none" stroke="#ff5a5a" stroke-width="3" opacity=".85"/></svg>
<h1 class="abs t">끝나지<br>않은<br><i>방송</i></h1><p class="abs s">${c.subtitle}</p><p class="abs m">NO.003 · 방송 미스터리</p>
<div class="grain"></div>`,

  // 4 승강장 — 법랑 표지판: 흰 판에 남색 테두리, 큰 3, 노란 점자블록 띠, 청록색 밤
  station: (c) => `<style>
.bg{object-position:30% center;filter:saturate(.85) brightness(.85) hue-rotate(10deg)}
.sh{position:absolute;inset:0;background:linear-gradient(180deg,rgba(4,20,28,.55),rgba(4,20,28,.1) 40%,rgba(3,14,20,.85) 80%,#020b10)}
.sign{position:absolute;left:70px;right:70px;top:330px;height:300px;border-radius:22px;background:linear-gradient(170deg,#fbfaf4,#e9e6da);border:10px solid #1c3a6e;box-shadow:0 30px 60px rgba(0,0,0,.6),inset 0 0 40px rgba(120,90,40,.25);display:grid;grid-template-columns:150px 1fr;align-items:center;padding:0 30px;box-sizing:border-box}
.sign::after{content:"";position:absolute;inset:0;border-radius:12px;background:radial-gradient(circle at 88% 82%,rgba(140,80,30,.35),rgba(140,80,30,0) 18%),radial-gradient(circle at 10% 14%,rgba(140,80,30,.25),rgba(140,80,30,0) 12%)}
.n{font:900 230px/1 PR;color:#1c3a6e;letter-spacing:-.06em;text-align:center}
.tt{font:900 58px/1.08 PR;color:#1c3a6e;letter-spacing:-.04em}
.tt small{display:block;margin-top:12px;font:700 20px/1 SUIT;letter-spacing:.22em;color:#6a7a96}
.block{position:absolute;left:0;right:0;bottom:200px;height:44px;background:#e8c33a radial-gradient(circle,#c9a320 5px,transparent 6px) 0 0/22px 22px;opacity:.95}
.s{left:0;right:0;bottom:126px;margin:0;text-align:center;font:600 30px/1 SUIT;color:#e6f2f5}
.m{left:0;right:0;bottom:66px;margin:0;text-align:center;font:600 18px/1 SUIT;letter-spacing:.32em;color:#7fb2bf}
</style>
<img class="fill bg" src="${scene('station', 'platform')}"><div class="sh"></div>
<img class="logo w" style="top:46px;left:52px" src="${LOGO}">
<div class="sign"><div class="n">3</div><div class="tt">세 번째<br>승강장<small>PLATFORM 3</small></div></div>
<div class="block"></div>
<p class="abs s">중앙역에 3번 승강장은 없다</p><p class="abs m">NO.004 · 실종 미스터리</p>
<div class="grain"></div>`,

  // 5 편지 — 밝은 종이: 항공우편 띠 테두리, 우표 속 사진, 빨간 반송 도장
  letter: (c) => `<style>
.paper{position:absolute;inset:0;background:#efe6d2 radial-gradient(120% 80% at 50% 30%,#f6efdf,#e2d5ba)}
.air{position:absolute;inset:0;border:26px solid transparent;border-image:repeating-linear-gradient(-45deg,#c8312c 0 24px,#f6efdf 24px 36px,#1f4f9a 36px 60px,#f6efdf 60px 72px) 26}
.stampw{position:absolute;left:120px;top:150px;width:480px;height:420px;transform:rotate(-3deg);filter:drop-shadow(0 18px 30px rgba(60,40,10,.35))}
.stamp{position:absolute;inset:0;padding:22px;background:#fbf8f0;box-sizing:border-box;
-webkit-mask:linear-gradient(#000,#000) content-box,radial-gradient(circle 8px at 12px 12px,transparent 98%,#000 100%) -12px -12px/24px 24px;-webkit-mask-composite:source-over;
mask:linear-gradient(#000,#000) content-box,radial-gradient(circle 8px at 12px 12px,transparent 98%,#000 100%) -12px -12px/24px 24px;mask-composite:add}
.stamp::before{content:"";position:absolute;inset:14px;border:1px solid #d8ccb3}
.stamp img{width:100%;height:100%;object-fit:cover;filter:sepia(.35) saturate(.9) contrast(1.05)}
.post{position:absolute;right:80px;top:470px;width:200px;height:200px;border-radius:50%;border:5px solid rgba(190,30,30,.85);transform:rotate(14deg);display:grid;place-items:center;color:rgba(190,30,30,.9);font:900 56px/1 PR;letter-spacing:.1em;box-shadow:inset 0 0 0 10px rgba(239,230,210,.4),inset 0 0 0 14px rgba(190,30,30,.7)}
.post small{position:absolute;bottom:42px;font:700 15px/1 SUIT;letter-spacing:.2em}
.t{left:70px;bottom:210px;margin:0;font:900 112px/1 PR;letter-spacing:-.05em;color:#1c2f57}
.lines{position:absolute;left:74px;right:70px;bottom:120px;font:400 24px/1.6 Type;color:#5b4b33;border-top:2px solid #b8a47e;padding-top:14px}
.m{left:74px;bottom:66px;margin:0;font:700 17px/1 SUIT;letter-spacing:.3em;color:#9a3a2a}
</style>
<div class="paper"></div><div class="air"></div>
<div class="stampw"><div class="stamp"><img src="${cover('letter')}"></div></div>
<div class="post">반송<small>RETURN</small></div>
<img class="logo k" style="top:58px;right:62px;height:30px" src="${LOGO}">
<h1 class="abs t">반송된 편지</h1>
<div class="lines">${c.subtitle}</div>
<p class="abs m">NO.005 · 우체국 · 주소 추적</p>
<div class="grain" style="opacity:.16"></div>`,

  // 6 보호자 — 따뜻하고 밝게: 크림색, 파란 끈이 제목까지 이어짐, 둥근 글자
  'pet-home': (c) => `<style>
.bg{height:760px;object-position:36% 40%;filter:saturate(1.05) brightness(1.02) sepia(.12)}
.fade{position:absolute;left:0;right:0;top:420px;height:360px;background:linear-gradient(180deg,rgba(246,238,224,0),#f6eee0)}
.base{position:absolute;left:0;right:0;top:760px;bottom:0;background:#f6eee0}
.rope{position:absolute;inset:0}
.t{left:0;right:0;bottom:190px;margin:0;text-align:center;font:700 98px/1.02 Round;letter-spacing:-.04em;color:#3b2a1c}
.s{left:0;right:0;bottom:130px;margin:0;text-align:center;font:400 30px/1 Hand;color:#2f5fa8}
.m{left:0;right:0;bottom:66px;margin:0;text-align:center;font:600 17px/1 SUIT;letter-spacing:.3em;color:#a08a6e}
</style>
<img class="abs bg" style="left:0;top:0;width:100%;object-fit:cover" src="${cover('pet-home')}"><div class="fade"></div><div class="base"></div>
<svg class="rope" viewBox="0 0 720 1080"><path d="M700 470 C600 560 660 640 610 700 S520 760 600 860 S660 960 560 1010" fill="none" stroke="#2f6fd0" stroke-width="7" stroke-linecap="round" opacity=".9"/></svg>
<img class="logo k" style="top:44px;left:48px;filter:brightness(0) invert(1);opacity:.95" src="${LOGO}">
<h1 class="abs t">첫 번째<br>보호자</h1><p class="abs s">파란 끈을 버리지 않은 이유</p><p class="abs m">NO.006 · 반려동물 · 가족</p>`,

  // 7 사진관 — 필름 한 줄: 구멍 뚫린 네거티브, 주황빛 세 컷, 세로 제목
  studio: (c) => `<style>
.p{background:#120c08}
.strip{position:absolute;left:58px;top:0;bottom:0;width:420px;background:#1b130c;border-left:2px solid #2a1d12;border-right:2px solid #2a1d12}
.holes{position:absolute;top:0;bottom:0;width:30px;background:repeating-linear-gradient(180deg,transparent 0 14px,#120c08 14px 34px,transparent 34px 48px);}
.holes::before{content:"";position:absolute;inset:0;background:repeating-linear-gradient(180deg,transparent 0 16px,#e8a85a22 16px 32px,transparent 32px 48px)}
.f{position:absolute;left:96px;width:344px;height:300px;overflow:hidden;border-radius:4px}
.f img{width:100%;height:100%;object-fit:cover;filter:sepia(.55) saturate(1.3) hue-rotate(-12deg) contrast(1.1) brightness(.92)}
.num{position:absolute;left:96px;font:600 15px/1 SUIT;letter-spacing:.2em;color:#e8a85a}
.t{right:44px;top:110px;margin:0;writing-mode:vertical-rl;font:900 104px/1.15 PR;letter-spacing:.02em;color:#f6e6cf}
.t b{color:#e8a85a}
.s{right:44px;bottom:128px;margin:0;font:500 22px/1.4 SUIT;color:#bfa88a;text-align:right;width:180px}
.m{right:44px;bottom:58px;margin:0;font:700 16px/1 SUIT;letter-spacing:.3em;color:#e8a85a;text-align:right}
</style>
<div class="strip"><div class="holes" style="left:4px"></div><div class="holes" style="right:4px"></div></div>
<div class="f" style="top:70px"><img src="${scene('studio', 'front')}"></div>
<div class="f" style="top:400px"><img src="${cover('studio')}" style="object-position:28% center"></div>
<div class="f" style="top:730px;height:250px"><img src="${scene('studio', 'darkroom')}"></div>
<img class="logo w" style="top:44px;right:44px;height:24px;opacity:.8;display:none" src="${LOGO}"><img class="logo w" style="bottom:40px;left:96px;height:26px" src="${LOGO}">
<h1 class="abs t">비가 그친<br><b>사진관</b></h1><p class="abs s">스무 해 동안 기다린 한 장</p><p class="abs m">NO.007 · 암실</p>
<div class="grain" style="opacity:.14"></div>`,

  // 8 세탁소 — 네온 간판: 분홍·하늘 네온 글자, 건조기 둥근 창, 초록 시계
  laundry: (c) => `<style>
.p{background:#07060c}
.win{position:absolute;left:110px;top:120px;width:500px;height:500px;border-radius:50%;overflow:hidden;box-shadow:0 0 0 22px #2a2b33,0 0 0 26px #555866,0 0 0 40px #16171d,0 30px 80px rgba(0,0,0,.8)}
.win img{width:100%;height:100%;object-fit:cover;object-position:60% center;filter:saturate(1.2) hue-rotate(-20deg) brightness(.8) contrast(1.1)}
.win::after{content:"";position:absolute;inset:0;border-radius:50%;background:radial-gradient(circle at 30% 25%,rgba(255,255,255,.28),rgba(255,255,255,0) 35%),radial-gradient(circle,rgba(0,0,0,0) 55%,rgba(0,0,0,.6))}
.clock{top:52px;right:48px;margin:0;font:700 34px/1 SUIT;letter-spacing:.12em;color:#5dff9c;text-shadow:0 0 10px #2bff7a;font-variant-numeric:tabular-nums}
.neon{left:0;right:0;top:700px;margin:0;text-align:center;font:800 96px/1.06 PR;letter-spacing:-.02em;color:#ffe9fb;text-shadow:0 0 6px #ff4fd8,0 0 18px #ff4fd8,0 0 42px #ff2fc8,0 0 80px #ff2fc8}
.h24{left:0;right:0;top:922px;margin:0;text-align:center;font:700 30px/1 SUIT;letter-spacing:.5em;color:#dffcff;text-shadow:0 0 8px #33e0ff,0 0 22px #33e0ff;text-indent:.5em}
.m{left:0;right:0;bottom:46px;margin:0;text-align:center;font:600 16px/1 SUIT;letter-spacing:.32em;color:#8a7fa6}
</style>
<div class="win"><img src="${cover('laundry')}"></div>
<img class="logo w" style="top:48px;left:48px;height:30px" src="${LOGO}"><p class="abs clock">00:00</p>
<h1 class="abs neon">자정의<br>무인 세탁소</h1><p class="abs h24">24 HOURS</p><p class="abs m">NO.008 · 생활 미스터리</p>
<div class="grain" style="opacity:.08"></div>`,

  // 9 고양이 — 초대장 카드: 크림 종이, 아치 창 사진, 둥근 갈색 제목, 손글씨, 발자국 도장
  'cat-invite': (c) => `<style>
.p{background:#f3e7d3}
.card{position:absolute;inset:40px;border:2px solid #c9a57a;border-radius:6px}
.card::before{content:"";position:absolute;inset:10px;border:1px solid #d9bd97;border-radius:4px}
.arch{position:absolute;left:150px;top:150px;width:420px;height:470px;border-radius:210px 210px 14px 14px;overflow:hidden;box-shadow:0 14px 34px rgba(90,60,30,.3);border:8px solid #fffaf1}
.arch img{width:100%;height:100%;object-fit:cover;object-position:44% center;filter:saturate(1.05) brightness(1.04)}
.inv{left:0;right:0;top:92px;margin:0;text-align:center;font:400 34px/1 Hand;color:#b5784a}
.t{left:0;right:0;top:668px;margin:0;text-align:center;font:700 92px/1.05 Round;letter-spacing:-.03em;color:#4a2f1c}
.s{left:0;right:0;top:880px;margin:0;text-align:center;font:500 25px/1 SUIT;color:#8a6a4c}
.paw{position:absolute;right:92px;top:560px;width:110px;height:110px;border-radius:50%;border:3px solid rgba(190,90,70,.75);transform:rotate(-12deg);display:grid;place-items:center;color:rgba(190,90,70,.85);font:700 18px/1.2 SUIT;text-align:center}
.m{left:0;right:0;bottom:70px;margin:0;text-align:center;font:600 16px/1 SUIT;letter-spacing:.3em;color:#b39a7c}
</style>
<div class="card"></div>
<p class="abs inv">초대합니다</p>
<div class="arch"><img src="${cover('cat-invite')}"></div>
<div class="paw"><svg viewBox="0 0 60 60" width="54" height="54" fill="currentColor"><ellipse cx="30" cy="40" rx="13" ry="11"/><ellipse cx="15" cy="24" rx="6" ry="8"/><ellipse cx="25" cy="15" rx="6" ry="8"/><ellipse cx="37" cy="15" rx="6" ry="8"/><ellipse cx="46" cy="24" rx="6" ry="8"/></svg></div>
<img class="logo k" style="top:84px;left:70px;height:24px;opacity:.6" src="${LOGO}">
<h1 class="abs t">고양이의<br>초대장</h1><p class="abs s">${c.subtitle}</p><p class="abs m">NO.009 · 따뜻한 미스터리</p>`,

  // 10 오행당 — 한지: 오방색 띠, 둥근 달 속 사진, 검은 굵은 제목
  ohang: (c) => `<style>
.p{background:#ece3d0}
.hanji{position:absolute;inset:0;background:radial-gradient(100% 70% at 50% 40%,#f3ecdc,#ddd0b6);}
.hanji::after{content:"";position:absolute;inset:0;opacity:.35;background-image:${GRAIN};mix-blend-mode:multiply}
.bands{position:absolute;left:60px;right:60px;top:70px;height:26px;display:grid;grid-template-columns:repeat(5,1fr)}
.bands i:nth-child(1){background:#2e5e9e}.bands i:nth-child(2){background:#c43a2f}.bands i:nth-child(3){background:#d8a531}.bands i:nth-child(4){background:#f7f3ea;box-shadow:inset 0 0 0 1px #cbbd9f}.bands i:nth-child(5){background:#1d1a17}
.moon{position:absolute;left:135px;top:170px;width:450px;height:450px;border-radius:50%;overflow:hidden;box-shadow:0 0 0 10px #f3ecdc,0 0 0 12px #b9a682,0 20px 50px rgba(60,40,10,.3)}
.moon img{width:100%;height:100%;object-fit:cover;filter:sepia(.25) saturate(.95)}
.t{left:0;right:0;top:680px;margin:0;text-align:center;font:900 104px/1.04 PR;letter-spacing:-.05em;color:#1d1a17}
.s{left:0;right:0;top:910px;margin:0;text-align:center;font:500 25px/1 SUIT;color:#6d5d44}
.m{left:0;right:0;bottom:56px;margin:0;text-align:center;font:600 16px/1 SUIT;letter-spacing:.3em;color:#8d7a5a}
.seal{position:absolute;right:92px;top:600px;width:84px;height:84px;background:#b8302a;border-radius:8px;transform:rotate(6deg);display:grid;place-items:center;color:#f7e8dc;font:900 26px/1.05 PR;text-align:center;box-shadow:0 6px 14px rgba(120,20,10,.3)}
</style>
<div class="hanji"></div><div class="bands"><i></i><i></i><i></i><i></i><i></i></div>
<div class="moon"><img src="${scene('ohang', 'front')}"></div>
<div class="seal">오행<br>당</div>
<img class="logo k" style="top:120px;left:62px;height:22px;opacity:.55" src="${LOGO}">
<h1 class="abs t">돌아오는<br>계절</h1><p class="abs s">${c.subtitle}</p><p class="abs m">NO.010 · 오행 · 사주</p>`,
};

const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 720, height: 1080 }, deviceScaleFactor: 1 });
for (const c of cases) {
  if (only.length && !only.includes(c.id)) continue;
  if (!T[c.id]) { console.log('틀 없음', c.id); continue; }
  const f = path.join(tmp, c.id + '.html');
  fs.writeFileSync(f, `<!doctype html><meta charset="utf-8"><style>${FONTS}</style><div class="p">${T[c.id](c)}</div>`);
  await p.goto(u(f), { waitUntil: 'load' });
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(200);
  const png = path.join(tmp, c.id + '.png');
  await p.screenshot({ path: png });
  execFileSync('python3', ['-I', '-c', `
import sys
from PIL import Image
im=Image.open(sys.argv[1]).convert('RGB')
im.save(sys.argv[2]+'-720.webp','WEBP',quality=85,method=6)
im.resize((360,540),Image.LANCZOS).save(sys.argv[2]+'-360.webp','WEBP',quality=84,method=6)
`, png, path.join(out, c.id)]);
  console.log('포스터', c.id);
}
await b.close();
fs.rmSync(tmp, { recursive: true, force: true });
