// เรนเดอร์ภาพสินค้าหน้า /products/beta-oil/ จากฉาก 3D ของทีมดีไซน์ (design-reference/packaging-3d/beta-oil-box-blister-3d)
// ใช้: node scripts/product-shots/render.cjs แล้ว python3 scripts/product-shots/export.py (ต้องมี Playwright + Chromium)
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');

const REPO = path.resolve(__dirname, '../..');
const OUT = process.env.OUT || '/tmp/product-shots';
const THREE_DIR = REPO + '/node_modules/three';
let html = fs.readFileSync(REPO + '/design-reference/packaging-3d/beta-oil-box-blister-3d/index.html', 'utf8');
html = html.replace('new THREE.WebGLRenderer({ antialias: true })', 'new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })')
  .replace("scene.background = new THREE.Color('#f4ecd8')", 'scene.background = null')
  .replace('background:#f4ecd8', 'background:transparent')
  .replace('scene.add(lc); });', 'scene.add(lc); (window.__lc = window.__lc || []).push(lc); });')
  .replace('renderer.setAnimationLoop(', "import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'; window.__T = { THREE, scene, camera, ctl, renderer, g, boxMesh, bubs, GLTFLoader }; renderer.setAnimationLoop(");
// import must be at top level; move it
html = html.replace("import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'; ", '').replace("import { OrbitControls } from 'three/addons/controls/OrbitControls.js';", "import { OrbitControls } from 'three/addons/controls/OrbitControls.js';\nimport { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';");
html = html.replace('#ui{', '#ui{display:none!important;');
const shots = JSON.parse(process.argv[2] || '["box1","box2","box3","blister","softgel","pouch"]'); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1000, height: 1000 }, deviceScaleFactor: 1.4 });
  p.on('console', m => console.log('console:', m.text())); p.on('pageerror', e => console.log('err', e.message));
  await p.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', r => {
    const rel = r.request().url().split('three@0.170.0/')[1];
    r.fulfill({ path: path.join(THREE_DIR, rel), contentType: 'text/javascript' });
  });
  await p.route('http://r.test/**', r => {
    const u = r.request().url();
    if (u.endsWith('.html')) return r.fulfill({ body: html, contentType: 'text/html' });
    if (u.endsWith('.glb')) return r.fulfill({ path: REPO + '/public/models/' + u.split('/').pop(), contentType: 'model/gltf-binary' });
    r.fulfill({ status: 404 });
  });
  await p.goto('http://r.test/scene.html');
  await p.waitForFunction(() => window.__T, null, { timeout: 60000 });
  await p.waitForTimeout(4000);
  await p.addScriptTag({ path: path.join(__dirname, 'setup.js') });
  for (const s of shots) {
    const ok = await p.evaluate(async (s) => await window.__shot(s), s);
    await p.waitForTimeout(1500);
    await p.screenshot({ path: path.join(OUT, `raw-${s}.png`), omitBackground: true });
    console.log('shot', s, ok);
  }
  await b.close();
})();
