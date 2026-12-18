const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
const root = '/tmp/r3d'; const types = { '.js': 'text/javascript', '.html': 'text/html' };
const srv = http.createServer((q, s) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); s.end(d); }); }).listen(4400);
(async () => { const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage();
  p.on('pageerror', e => console.log('err', e.message)); p.on('console', m => m.type() === 'error' && console.log('c', m.text()));
  await p.goto('http://localhost:4400/index.html'); await p.waitForFunction(() => window.ready, null, { timeout: 60000 });
  const only = process.argv[2] ? process.argv[2].split(',') : await p.evaluate(() => names);
  fs.mkdirSync('/tmp/r3d/out', { recursive: true });
  for (const n of only) { const url = await p.evaluate(n => n.startsWith('vcscene') ? renderScene(n) : render(n), n); fs.writeFileSync(`/tmp/r3d/out/${n}.png`, Buffer.from(url.split(',')[1], 'base64')); console.log('ok', n); }
  await b.close(); srv.close(); })();
