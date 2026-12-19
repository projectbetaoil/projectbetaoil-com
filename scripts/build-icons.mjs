// สร้าง src/lib/icons.ts จากไอคอน Lucide (license ISC, https://lucide.dev) เฉพาะตัวที่เว็บใช้
// เพิ่มไอคอน: ใส่ชื่อในรายการ NAMES (ดูชื่อได้ที่ lucide.dev หรือ 21st.dev/community/icons ตระกูล Lucide) แล้วรัน npm run icons
import { readFileSync, writeFileSync } from 'node:fs';
const NAMES = ['shopping-bag', 'trash-2', 'minus', 'plus', 'x', 'arrow-right', 'shield-check', 'truck', 'qr-code', 'credit-card', 'box', 'check', 'message-circle', 'badge-check', 'package', 'file-text', 'store', 'pill', 'sun', 'factory', 'droplets', 'wheat', 'flask-conical', 'leaf', 'award', 'info', 'chevron-down', 'ticket-percent', 'chevron-left', 'chevron-right', 'rotate-3d', 'hand-coins', 'map-pin', 'clipboard-list', 'calendar-check', 'undo-2', 'sparkles', 'circle-help', 'languages', 'phone', 'mail', 'arrow-up', 'glass-water', 'triangle-alert', 'baby', 'copy', 'house', 'warehouse'];
const out = {};
for (const n of NAMES) {
  const svg = readFileSync(new URL(`../node_modules/lucide-static/icons/${n}.svg`, import.meta.url), 'utf8');
  out[n] = svg.slice(svg.indexOf('>', svg.indexOf('<svg')) + 1, svg.lastIndexOf('</svg>')).replace(/\s*\n\s*/g, '').trim();
}
const ver = JSON.parse(readFileSync(new URL('../node_modules/lucide-static/package.json', import.meta.url), 'utf8')).version;
writeFileSync(new URL('../src/lib/icons.ts', import.meta.url), `// สร้างอัตโนมัติด้วย npm run icons (scripts/build-icons.mjs) ห้ามแก้ไฟล์นี้ตรงๆ
// ไอคอนจาก Lucide v${ver} · ISC License · Copyright (c) Lucide Contributors · https://lucide.dev/license
export const ICONS = ${JSON.stringify(out, null, 2)} as const;
export type IconName = keyof typeof ICONS;
/** ไอคอนเป็น SVG ในหน้า (ไม่ต้องโหลดไฟล์เพิ่ม) สีตามตัวอักษร (currentColor) */
export const icon = (name: IconName, size = 20, stroke = 2) =>
  \`<svg aria-hidden="true" viewBox="0 0 24 24" width="\${size}" height="\${size}" fill="none" stroke="currentColor" stroke-width="\${stroke}" stroke-linecap="round" stroke-linejoin="round">\${ICONS[name]}</svg>\`;
`);
console.log('icons:', NAMES.length);
