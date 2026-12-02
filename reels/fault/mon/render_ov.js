// node render_ov.js spec.json out.mov  -> transparent overlay video (png codec)
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const fs = require('fs');
(async () => {
  const spec = JSON.parse(fs.readFileSync(process.argv[2])); const out = process.argv[3]; spec.ovOnly = true;
  const srv = spawn('python3', ['-m', 'http.server', '8767', '--directory', '/home/claude/ff/web'], { stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } }); p.on('pageerror', e => console.log('PAGEERR', e.message));
  await p.addInitScript(s => { window.SPEC = s; }, spec);
  await p.goto('http://127.0.0.1:8767/' + spec.page); await p.waitForFunction(() => window.__ok === true, null, { timeout: 120000 }); await p.evaluate(() => window.ready());
  const N = Math.round((spec.end || spec.total) * 30);
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'png', '-i', '-', '-c:v', 'qtrle', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let f = Math.round((spec.start || 0) * 30); f < N; f++) { await p.evaluate(t => window.seek(t), f / 30); const buf = await p.screenshot({ type: 'png', omitBackground: true }); if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r)); if (f % 150 == 0) console.log('frame', f, '/', N); }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); await b.close(); srv.kill(); console.log('done');
})();
