const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
const root = __dirname; const types = { '.js': 'text/javascript', '.html': 'text/html', '.gltf':'model/gltf+json', '.bin':'application/octet-stream', '.jpg':'image/jpeg', '.png':'image/png' };
const srv = http.createServer((q, s) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); s.end(d); }); }).listen(4401);
(async () => { const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage();
  p.on('pageerror', e => console.log('err', e.message));
  await p.goto('http://localhost:4401/index.html'); await p.waitForFunction(() => window.ready, null, { timeout: 60000 });
  const jobs = JSON.parse(process.argv[2]);
  for (const [name, url, rx, ry, rz, el] of jobs) { const d = await p.evaluate(([a,pk]) => { window.pick = pk; return renderGltf(...a); }, [[url, rx, ry, rz, el], process.env.PICK ? +process.env.PICK : null]); fs.writeFileSync(`' + __dirname + '/out-ph-${name}.png`, Buffer.from(d.split(',')[1], 'base64')); console.log('ok', name); }
  await b.close(); srv.close(); })();
