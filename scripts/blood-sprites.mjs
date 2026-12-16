// สร้างรูปอนุภาคสำหรับฉากเส้นเลือดแบบสำรอง (เครื่องที่ไม่ใช้ 3D)
// ขั้นตอน: npm run build → npx astro preview --port 4321 (อีกหน้าต่าง) → node scripts/blood-sprites.mjs
// ต้องมี playwright (หรือ playwright-core + Chrome) ในเครื่อง · ตั้ง CHROME_PATH ได้ถ้าใช้ Chrome ของเครื่อง
// ผลลัพธ์: public/images/design/flow/particles.webp (แถวเดียว 10 ช่อง ช่องละ 128px ลำดับตาม SPRITES ใน bloodScene.ts)
import sharp from 'sharp';
let chromium;
try { ({ chromium } = await import('playwright')); } catch { ({ chromium } = await import('playwright-core')); }
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage();
await p.goto(process.env.URL || 'http://localhost:4321/lab/blood-sprites/');
const url = await p.waitForFunction(() => window.__sprites, null, { timeout: 30000 }).then((h) => h.jsonValue());
await b.close();
const png = Buffer.from(url.split(',')[1], 'base64');
await sharp(png).webp({ quality: 82, alphaQuality: 90, effort: 6 }).toFile('public/images/design/flow/particles.webp');
console.log('wrote public/images/design/flow/particles.webp');
