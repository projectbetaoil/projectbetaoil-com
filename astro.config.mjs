// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { SITE_URL } from './src/data/site.ts';
import { readdirSync, readFileSync } from 'node:fs';

// บทความที่ยัง draft: true (รอผู้ตรวจทาน) จะไม่อยู่ใน sitemap และหน้าเป็น noindex
const drafts = readdirSync('./src/content/articles').filter((f) => /^draft:\s*true/m.test(readFileSync(`./src/content/articles/${f}`, 'utf8'))).map((f) => `/articles/${f.replace(/\.md$/, '')}/`);

// output 'static' = ทุกหน้า render เป็น HTML ตอน build (เนื้อหาอยู่ใน HTML ครบ ดีที่สุดสำหรับ SEO)
// ตะกร้า/ชำระเงินจะเปลี่ยนเป็น render บน server (prerender = false) เมื่อเลือกโฮสติ้งและใส่ adapter
export default defineConfig({
  site: SITE_URL,
  trailingSlash: 'always',
  // host: true = เปิดให้มือถือที่ต่อ Wi-Fi วงเดียวกันเข้าดูได้ตอน npm run dev (ดูที่อยู่ Network ในหน้าจอ Terminal)
  server: { host: true },
  build: { format: 'directory', inlineStylesheets: 'always' }, // CSS เล็กมาก ฝังใน HTML เลย ไม่ต้องรอโหลดไฟล์แยก
  integrations: [
    sitemap({
      filter: (page) => !/\/(cart|checkout|account|lab)\//.test(page) && !drafts.some((d) => page.endsWith(d)),
    }),
  ],
});
