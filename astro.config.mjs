// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { SITE_URL } from './src/data/site.ts';
import { inlineScriptHashes } from './src/lib/inline-scripts.mjs';
import { readdirSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { loadEnv } from 'vite';

// ระบบวัดผล GA4: เปิดเมื่อตั้ง PUBLIC_GA_ID เท่านั้น (ดู src/lib/track.ts) ถ้าไม่ตั้ง CSP จะไม่อนุญาตโดเมนของ Google เลย
const GA_ID = process.env.PUBLIC_GA_ID || loadEnv(process.env.NODE_ENV ?? 'production', process.cwd(), 'PUBLIC_').PUBLIC_GA_ID;
const ga = GA_ID ? ['https://www.googletagmanager.com', 'https://*.google-analytics.com', 'https://*.analytics.google.com'] : [];

// บทความที่ยัง draft: true (รอผู้ตรวจทาน) จะไม่อยู่ใน sitemap และหน้าเป็น noindex
const drafts = readdirSync('./src/content/articles').filter((f) => /^draft:\s*true/m.test(readFileSync(`./src/content/articles/${f}`, 'utf8'))).map((f) => `/articles/${f.replace(/\.md$/, '')}/`);

// เลขเวอร์ชันไฟล์โมเดล 3D + ภาพ poster + ภาพสินค้า (images/product) (hash จากเนื้อไฟล์) ต่อท้าย URL เป็น ?v=… (ดู src/lib/assetVersion.ts)
// เหตุผล: /models และ /images ตั้ง cache ไว้ 1 วัน + ใช้ของเก่าได้อีก 7 วัน ถ้าแก้โมเดลแต่ชื่อไฟล์เดิม คนที่เคยเปิดจะยังเห็นของเก่า
const assetHash = createHash('sha1');
for (const [dir, re] of [['./public/models', /\.glb$/], ['./public/images', /^poster-.*\.(webp|avif)$/], ['./public/images/product', /^pouch-.*\.(webp|avif)$/]]) {
  for (const f of readdirSync(dir).filter((n) => re.test(n)).sort()) assetHash.update(f).update(readFileSync(`${dir}/${f}`));
}
const ASSET_V = assetHash.digest('hex').slice(0, 8);

// output 'static' = ทุกหน้า render เป็น HTML ตอน build (เนื้อหาอยู่ใน HTML ครบ ดีที่สุดสำหรับ SEO)
// ตะกร้า/ชำระเงินจะเปลี่ยนเป็น render บน server (prerender = false) เมื่อเลือกโฮสติ้งและใส่ adapter
export default defineConfig({
  site: SITE_URL,
  trailingSlash: 'always',
  // host: true = เปิดให้มือถือที่ต่อ Wi-Fi วงเดียวกันเข้าดูได้ตอน npm run dev (ดูที่อยู่ Network ในหน้าจอ Terminal)
  server: { host: true },
  build: { format: 'directory', inlineStylesheets: 'always' }, // CSS เล็กมาก ฝังใน HTML เลย ไม่ต้องรอโหลดไฟล์แยก
  // ความปลอดภัย: Content-Security-Policy (CSP) บอกเบราว์เซอร์ว่าโหลดสคริปต์/รูป/ไฟล์ได้จากที่ไหนบ้าง
  // ถ้ามีคนแอบฝังโค้ดแปลกปลอมเข้ามาในหน้า เบราว์เซอร์จะไม่ยอมรัน
  // Astro คำนวณลายนิ้วมือ (hash) ของสคริปต์ทุกตัวในหน้าให้เองตอน build แล้วใส่เป็น <meta> ในทุกหน้า
  // ⚠ เมื่อจะเพิ่มของจากเว็บอื่น (แชตบอต, Supabase, payment, analytics) ต้องเพิ่มโดเมนนั้นในรายการด้านล่างด้วย ไม่งั้นจะถูกบล็อก
  security: {
    csp: {
      directives: [
        "default-src 'self'",
        ["img-src 'self' data: blob:", ...ga].join(' '),
        "media-src 'self' blob:",
        "font-src 'self'",
        // gstatic = ตัวถอดรหัสโมเดล 3D แบบบีบอัด (Draco/KTX2) ของ model-viewer ถ้าวันหน้าใช้โมเดลแบบนั้น
        ["connect-src 'self' blob: data: https://www.gstatic.com", ...ga].join(' '),
        "worker-src 'self' blob:",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
        // ไม่ใส่ upgrade-insecure-requests ใน <meta> นี้: ตอนเปิดจากมือถือผ่าน http://192.168.x.x:4321 (npm run dev / preview)
        // มือถือจะไปโหลดรูป/สคริปต์ทาง https ซึ่งเครื่องเราไม่มี ทำให้รูปไม่ขึ้นทั้งหน้า (บนคอมขึ้นเพราะเบราว์เซอร์ยกเว้น localhost)
        // เว็บจริงใส่ไว้ใน header ของ vercel.json / public/_headers แทน
      ],
      // wasm-unsafe-eval = ให้ตัวถอดรหัสโมเดล 3D (WebAssembly) ทำงานได้ ไม่ได้เปิดให้รันโค้ด JavaScript แปลกปลอม
      scriptDirective: { resources: ["'self'", "'wasm-unsafe-eval'", ...(GA_ID ? ['https://www.googletagmanager.com'] : [])], hashes: inlineScriptHashes }, // + hash ของสคริปต์ใน src/lib/inline-scripts.mjs
      // สไตล์: ฉาก 3D/แอนิเมชันตั้งค่า style ในหน้าเยอะ (รวมถึง model-viewer) จึงอนุญาต inline style
      // (ความเสี่ยงต่ำ: สไตล์รันโค้ดไม่ได้ จุดสำคัญคือสคริปต์ ซึ่งล็อกด้วย hash แล้ว)
      styleDirective: { resources: ["'self'", "'unsafe-inline'"] },
    },
  },
  vite: { define: { __ASSET_V__: JSON.stringify(ASSET_V) } },
  integrations: [
    sitemap({
      filter: (page) => !/\/(cart|checkout|account|orders|lab)\//.test(page) && !drafts.some((d) => page.endsWith(d)),
      // 2 ภาษา: ใส่ลิงก์ hreflang คู่ไทย-อังกฤษใน sitemap ให้ Google (หน้าอังกฤษอยู่ใต้ /en/)
      i18n: { defaultLocale: 'th', locales: { th: 'th-TH', en: 'en-US' } },
    }),
  ],
});
