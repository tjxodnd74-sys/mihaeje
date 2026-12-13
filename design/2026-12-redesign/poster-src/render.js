// 2단계: 고정 체계(워드마크·번호·제목·한 줄)를 얹어 찍기. 720x1080 레이아웃을 1.5배로 찍음(1080x1620)
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const HERE = __dirname;
const NM = path.join(HERE, '..', 'node_modules');
const list = JSON.parse(fs.readFileSync(path.join(HERE, 'build.json'), 'utf8'));
const only = process.argv[2];
const links = ['ibm-plex-sans-kr/500', 'ibm-plex-sans-kr/600', 'ibm-plex-sans-kr/700', 'gowun-dodum/400']
  .map(f => `<link rel="stylesheet" href="file://${NM}/@fontsource/${f}.css">`).join('');
const css = `
*{margin:0;padding:0;box-sizing:border-box}
body{width:720px;height:1080px;overflow:hidden;word-break:keep-all;font-family:'IBM Plex Sans KR'}
.p{position:relative;width:720px;height:1080px;background-size:720px 1080px;--c:#F2EEE6}
.p.ink{--c:#1A1917}
.p .hd.ink{color:#1A1917}
.hd .ink{color:#1A1917}.hd .paper{color:#F2EEE6}
.hd{position:absolute;top:44px;left:48px;right:48px;display:flex;justify-content:space-between;
  font-size:23px;font-weight:600;color:var(--c);letter-spacing:.01em;font-variant-numeric:tabular-nums}
.t{position:absolute;left:48px;max-width:624px;color:var(--c)}
.t h1{font-size:78px;line-height:1.14;letter-spacing:-.03em;font-weight:700}
.h .t h1{font-family:'Gowun Dodum';font-weight:400;font-size:80px;letter-spacing:-.02em;line-height:1.16}
.t p{font-size:26px;font-weight:500;line-height:1.4;margin-top:22px}
.tl{top:128px}.bl{bottom:66px}`;
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 720, height: 1080 }, deviceScaleFactor: 1.5 });
  const f = path.join(HERE, '_p.html');
  const rects = {};
  for (const p of list) {
    if (only && p.id !== only) continue;
    const bg = 'file://' + path.join(HERE, 'base-' + p.id + '.png');
    fs.writeFileSync(f, `<!doctype html><html><head><meta charset="utf-8">${links}<style>${css}</style></head><body>
<div class="p ${p.theme} ${p.ink ? 'ink' : ''}" style="background-image:url('${bg}')">
  <div class="hd ${p.hdink ? 'ink' : ''}"><span class="${(p.hdcolors||[])[0]||''}">미해제</span><span class="${(p.hdcolors||[])[1]||''}">No.${p.no}</span></div>
  <div class="t ${p.pos}"><h1>${p.title.join('<br>')}</h1><p>${p.tagline}</p></div>
</div></body></html>`);
    await page.goto('file://' + f);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(200);
    await page.screenshot({ path: path.join(HERE, 'out-' + p.id + '.png') });
    rects[p.id] = await page.evaluate(() => ['.hd span:first-child', '.hd span:last-child', '.t h1', '.t p'].map(q => {
      const r = document.querySelector(q).getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }));
  }
  fs.writeFileSync(path.join(HERE, 'rects.json'), JSON.stringify(rects));
  await browser.close();
})();
