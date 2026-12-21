// mystery-site 빌드 결과(dist/client)를 앱에 넣을 www/ 로 복사한다
// 웹 쪽은 고치지 않는다 — 앱에서만 필요한 일은 MainActivity(안드로이드)와 shell/(앱 겉모습)에서 한다
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const appDir = path.resolve(here, '..');
const src = path.resolve(appDir, process.env.MIHAEJE_WEB_DIR || '../mystery-site/dist/client');
const out = path.join(appDir, 'www');

// 앱에는 필요 없는 것 (운영자용 의견 관리 화면은 서버 /api 가 있어야 돌아간다)
const SKIP = new Set(['feedback-admin.js']);

if (!fs.existsSync(path.join(src, 'index.html'))) {
  console.error(`웹 빌드 결과가 없습니다: ${src}\n먼저 mystery-site 폴더에서 npm run build 를 하세요`);
  process.exit(1);
}

fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(src, out, {
  recursive: true,
  filter: (p) => {
    const name = path.basename(p);
    return !SKIP.has(name) && name !== '.DS_Store';
  },
});

// 앱 겉모습(shell/app-shell.css·js)을 모든 html 에 끼워 넣는다 — 웹 사이트에는 들어가지 않음
const shellDir = path.join(appDir, 'shell');
const shellV = Date.now().toString(36);
for (const f of ['app-shell.css', 'app-shell.js', 'app-daily.js', 'app-data.js', 'app-extra.js']) fs.copyFileSync(path.join(shellDir, f), path.join(out, f));
// 설정 화면 '버전' 옆에 빌드 번호(플레이 콘솔 버전 코드)를 보여 준다 — 폰에 새 버전이 깔렸는지 바로 확인하려고
if (process.env.APP_BUILD) { const p = path.join(out, 'app-shell.js'); fs.writeFileSync(p, fs.readFileSync(p, 'utf8').replace('__APP_BUILD__', String(process.env.APP_BUILD).replace(/[^0-9a-z.-]/gi, ''))); }
fs.copyFileSync(path.join(shellDir, 'upcoming.json'), path.join(out, 'app-upcoming.json')); // 다음 이야기 예고
fs.cpSync(path.join(shellDir, 'posters'), path.join(out, 'app-posters'), { recursive: true });
fs.cpSync(path.join(shellDir, 'daily'), path.join(out, 'app-daily'), { recursive: true });
if (fs.existsSync(path.join(shellDir, 'rv-scenes'))) fs.cpSync(path.join(shellDir, 'rv-scenes'), path.join(out, 'app-rv'), { recursive: true }); // 재수사 장면: 숨은 글씨를 사진에 합성한 그림 (scratchpad bake_all.py) // 오늘의 자물쇠 전용 그림 (요일별 둘씩) // 앱 홈 세로 포스터 (scripts/make-posters.mjs)
let shelled = 0;
for (const f of fs.readdirSync(out)) {
  if (!f.endsWith('.html')) continue;
  const p = path.join(out, f);
  let html = fs.readFileSync(p, 'utf8');
  if (html.includes('app-shell.css')) continue;
  // 앱에서는 방문 통계(Cloudflare beacon)를 뺀다 — 앱은 '수집하는 데이터 없음'으로 신고 (store/data-safety.md)
  html = html.replace(/<!--\s*Cloudflare Web Analytics[^>]*-->/g, '').replace(/<script[^>]*cloudflareinsights[^>]*><\/script>/g, '');
  const head = `<link rel="stylesheet" href="app-shell.css?v=${shellV}"><script src="app-shell.js?v=${shellV}"></script><script src="app-daily.js?v=${shellV}"></script><script src="app-data.js?v=${shellV}"></script><script src="app-extra.js?v=${shellV}"></script>`;
  html = html.includes('</head>') ? html.replace('</head>', head + '</head>') : head + html;
  fs.writeFileSync(p, html);
  shelled++;
}
console.log(`앱 겉모습 넣음: html ${shelled}개`);
// 하위 폴더 html(game-bundles 등)에 남은 방문 통계 코드도 뺀다 — 앱 안 어떤 화면도 기기 밖으로 기록을 보내지 않게
let stripped = 0;
for (const f of fs.readdirSync(out, { recursive: true })) {
  if (!String(f).endsWith('.html') || !String(f).includes(path.sep)) continue;
  const p = path.join(out, f);
  const html = fs.readFileSync(p, 'utf8');
  const next = html.replace(/<!--\s*Cloudflare Web Analytics[^>]*-->/g, '').replace(/<script[^>]*cloudflareinsights[^>]*><\/script>/g, '');
  if (next !== html) { fs.writeFileSync(p, next); stripped++; }
}
if (stripped) console.log(`하위 html 방문 통계 뺌: ${stripped}개`);

let files = 0, bytes = 0;
for (const f of fs.readdirSync(out, { recursive: true })) {
  const st = fs.statSync(path.join(out, f));
  if (st.isFile()) { files++; bytes += st.size; }
}
console.log(`www/ 준비 완료: 파일 ${files}개, ${(bytes / 1048576).toFixed(1)}MB (${path.relative(appDir, src)})`);
