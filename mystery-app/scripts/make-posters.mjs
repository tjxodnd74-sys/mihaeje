// 앱 홈의 세로 포스터(2:3)를 만든다 — 표지 그림 + 제목 글자 디자인 → shell/posters/<id>-720.webp, <id>-360.webp
// 로컬에서 한 번 돌려 결과를 저장소에 넣는다 (CI 는 만들어 둔 그림만 복사)
// node scripts/make-posters.mjs   (playwright + python3 PIL 필요)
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
const col = JSON.parse(fs.readFileSync(path.join(web, 'collections.json'), 'utf8'));
const seriesName = Object.fromEntries(col.series.map((s) => [s.id, s.title]));
const only = process.argv.slice(2);

// 표지 그림에서 세로로 자를 때 볼 자리(가로 %) — 사람·간판이 잘리지 않게 편마다 맞춤
const FOCUS = { garage: 46, apartment: 100, radio: 52, station: 38, letter: 50, 'pet-home': 36, studio: 26, laundry: 58, 'cat-invite': 44, ohang: 50 };
const u = (p) => pathToFileURL(p).href;

function lines(title) {
  const w = title.split(' ');
  if (w.length === 1) return [title];
  let best = null;
  for (let i = 1; i < w.length; i++) {
    const a = w.slice(0, i).join(' '), b = w.slice(i).join(' ');
    const score = Math.max(a.length, b.length);
    if (!best || score < best[0]) best = [score, [a, b]];
  }
  return best[1];
}

const html = (c) => {
  const L = lines(c.title), maxLen = Math.max(...L.map((x) => x.length));
  const size = Math.min(132, Math.floor(560 / Math.max(maxLen, 3)));
  const a = col.assignments[c.id] || {};
  return `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:SUIT;src:url('${u(path.join(web, 'assets/SUIT-Variable.woff2'))}') format('woff2');font-weight:100 900}
html,body{margin:0;background:#000}
.p{position:relative;width:720px;height:1080px;overflow:hidden;font-family:SUIT,sans-serif;color:#f6efe2}
.bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:${FOCUS[c.id] ?? 50}% center;filter:saturate(.82) contrast(1.12) brightness(.86);transform:scale(1.04)}
.tint{position:absolute;inset:0;background:radial-gradient(120% 80% at 50% 40%,rgba(0,0,0,0) 40%,rgba(0,0,0,.55) 100%),linear-gradient(180deg,rgba(0,0,0,.62) 0%,rgba(0,0,0,0) 20%,rgba(0,0,0,0) 44%,rgba(4,3,2,.78) 68%,#040302 100%)}
.warm{position:absolute;inset:0;background:linear-gradient(180deg,rgba(40,28,10,0),rgba(70,46,12,.22));mix-blend-mode:soft-light}
.grain{position:absolute;inset:0;opacity:.09;mix-blend-mode:overlay;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='240'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")}
.frame{position:absolute;inset:22px;border:1.5px solid rgba(226,184,110,.38);pointer-events:none}
.frame::before,.frame::after{content:"";position:absolute;width:28px;height:28px;border:3px solid #e2b86e}
.frame::before{top:-3px;left:-3px;border-right:0;border-bottom:0}
.frame::after{bottom:-3px;right:-3px;border-left:0;border-top:0}
.top{position:absolute;top:48px;left:48px;right:48px;display:flex;justify-content:space-between;align-items:center}
.logo{height:40px;filter:brightness(0) invert(1);opacity:.95}
.no{font:600 22px/1 SUIT;letter-spacing:.18em;color:#e2b86e}
.bot{position:absolute;left:48px;right:48px;bottom:70px;text-align:center}
.series{display:inline-flex;align-items:center;gap:14px;margin:0 0 22px;font:700 24px/1 SUIT;letter-spacing:.22em;color:#e2b86e}
.series::before,.series::after{content:"";width:46px;height:1.5px;background:#e2b86e;opacity:.8}
h1{margin:0;font:900 ${size}px/1.02 SUIT;letter-spacing:-.045em;background:linear-gradient(180deg,#fffaf0 0%,#f3e4c4 55%,#d9b36b 100%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 6px 22px rgba(0,0,0,.65))}
.sub{margin:24px 0 0;font:500 28px/1.3 SUIT;color:#e9e1d2;letter-spacing:-.01em;opacity:.92}
.tag{margin:16px 0 0;font:600 20px/1 SUIT;letter-spacing:.12em;color:rgba(233,225,210,.62)}
</style><div class="p">
<img class="bg" src="${u(path.join(web, 'assets/covers', c.id + '-v1.webp'))}">
<div class="warm"></div><div class="tint"></div><div class="grain"></div><div class="frame"></div>
<div class="top"><img class="logo" src="${u(path.join(web, 'assets/mihaeje-logo-v2.webp'))}"><span class="no">No.${c.number}</span></div>
<div class="bot"><p class="series">${seriesName[a.seriesId] || ''}</p><h1>${L.join('<br>')}</h1><p class="sub">${c.subtitle || ''}</p><p class="tag">${(c.genre || '').replace(/ · /g, '  ·  ')}</p></div>
</div>`;
};

const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 720, height: 1080 }, deviceScaleFactor: 1 });
for (const c of cases) {
  if (only.length && !only.includes(c.id)) continue;
  const f = path.join(tmp, c.id + '.html');
  fs.writeFileSync(f, html(c));
  await p.goto(u(f), { waitUntil: 'load' });
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(150);
  const png = path.join(tmp, c.id + '.png');
  await p.screenshot({ path: png });
  execFileSync('python3', ['-I', '-c', `
import sys
from PIL import Image
im=Image.open(sys.argv[1]).convert('RGB')
im.save(sys.argv[2]+'-720.webp','WEBP',quality=84,method=6)
im.resize((360,540),Image.LANCZOS).save(sys.argv[2]+'-360.webp','WEBP',quality=82,method=6)
`, png, path.join(out, c.id)]);
  console.log('포스터', c.id);
}
await b.close();
fs.rmSync(tmp, { recursive: true, force: true });
