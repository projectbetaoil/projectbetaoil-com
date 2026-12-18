const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
const root = '/tmp/r3d'; const types = { '.js': 'text/javascript', '.html': 'text/html' };
const srv = http.createServer((q, s) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); s.end(d); }); }).listen(4401);
(async () => { const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage();
  p.on('pageerror', e => console.log('err', e.message));
  await p.goto('http://localhost:4401/index.html'); await p.waitForFunction(() => window.ready, null, { timeout: 60000 });
  const n = process.argv[2]; const [c, m] = (await p.evaluate(n => renderDrop(n), n)).split('|');
  fs.writeFileSync(`/tmp/r3d/out/${n}-c.png`, Buffer.from(c.split(',')[1], 'base64')); fs.writeFileSync(`/tmp/r3d/out/${n}-m.png`, Buffer.from(m.split(',')[1], 'base64'));
  const sharp = require('/home/user/projectbetaoil-com/node_modules/sharp');
  const mk = await sharp(`/tmp/r3d/out/${n}-m.png`).removeAlpha().raw().toBuffer({resolveWithObject:true}); const c2 = await sharp(`/tmp/r3d/out/${n}-c.png`).removeAlpha().raw().toBuffer({resolveWithObject:true});
  const W = mk.info.width, H = mk.info.height, o = Buffer.alloc(W * H * 4); for (let i = 0; i < W * H; i++) { o[i*4] = c2.data[i*3]; o[i*4+1] = c2.data[i*3+1]; o[i*4+2] = c2.data[i*3+2]; o[i*4+3] = Math.min(255, Math.round(mk.data[i*3] * 255 / 238)); }
  await sharp(o, { raw: { width: W, height: H, channels: 4 } }).png().toFile(`/tmp/r3d/out/${n}.png`); console.log('ok');
  await b.close(); srv.close(); })();
