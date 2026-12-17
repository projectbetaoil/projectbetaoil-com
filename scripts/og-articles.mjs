// สร้างรูปแชร์ (Open Graph 1200x630) ให้บทความทุกบท: node scripts/og-articles.mjs
// ใช้ข้อความล้วน ไม่มีรูปสินค้า เพื่อไม่ให้บทความเรื่องไขมันในเลือดดูเหมือนโฆษณาสินค้า (กฎ อย.)
// ต้องมี Playwright (npx playwright install chromium ถ้ายังไม่มี) รันใหม่เมื่อเพิ่มบทความหรือแก้หัวข้อ
import { readdirSync, readFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const dir = 'src/content/articles';
const out = 'public/images/og/articles';
mkdirSync(out, { recursive: true });
const font = (w) => readFileSync(`node_modules/@fontsource/prompt/files/prompt-thai-${w}-normal.woff2`).toString('base64');
const latin = (w) => readFileSync(`node_modules/@fontsource/prompt/files/prompt-latin-${w}-normal.woff2`).toString('base64');
const fm = (s, k) => (s.match(new RegExp(`^${k}:\\s*"?(.*?)"?$`, 'm')) || [])[1] || '';
const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
for (const f of readdirSync(dir).filter((f) => f.endsWith('.md'))) {
  const src = readFileSync(`${dir}/${f}`, 'utf8');
  const title = fm(src, 'title'), topic = fm(src, 'topic');
  await page.setContent(`<!doctype html><html lang="th"><style>
    @font-face{font-family:P;font-weight:400;src:url(data:font/woff2;base64,${font(400)})}
    @font-face{font-family:P;font-weight:700;src:url(data:font/woff2;base64,${font(700)})}
    @font-face{font-family:P;font-weight:400;src:url(data:font/woff2;base64,${latin(400)});unicode-range:U+0000-00FF}
    @font-face{font-family:P;font-weight:700;src:url(data:font/woff2;base64,${latin(700)});unicode-range:U+0000-00FF}
    body{margin:0;width:1200px;height:630px;font-family:P;background:linear-gradient(160deg,#fcf5eb 0%,#f3dfbd 100%);color:#2b1a0f;display:flex}
    .c{margin:64px 72px;display:flex;flex-direction:column;width:100%}
    .t{font-size:30px;font-weight:700;color:#8a5a12}
    h1{font-size:68px;line-height:1.3;margin:24px 0 0;font-weight:700;text-wrap:balance}
    .f{margin-top:auto;display:flex;justify-content:space-between;align-items:center;font-size:28px;color:#6b5a4c;border-top:3px solid #c38833;padding-top:22px}
  </style><div class="c"><div class="t">บทความความรู้ · ${esc(topic)}</div><h1>${esc(title)}</h1><div class="f"><span>มีแหล่งอ้างอิงทุกเรื่อง</span><b style="color:#3b2314">BetaOil</b></div></div>`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${out}/${f.replace(/\.md$/, '')}.jpg`, type: 'jpeg', quality: 85 });
  console.log('✓', f);
}
await browser.close();
