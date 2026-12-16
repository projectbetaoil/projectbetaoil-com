// design/tokens.json -> src/styles/tokens.css
// ค่าที่มี light/dark จะออกมาเป็น light-dark(...) ใช้: npm run tokens
import { readFileSync, writeFileSync } from 'node:fs';
const t = JSON.parse(readFileSync(new URL('../design/tokens.json', import.meta.url), 'utf8'));
const out = [];
const walk = (o, path) => {
  for (const [k, v] of Object.entries(o)) {
    if (k.startsWith('$')) continue;
    if (v && typeof v === 'object' && '$value' in v) {
      const val = typeof v.$value === 'object' ? `light-dark(${v.$value.light}, ${v.$value.dark})` : v.$value;
      out.push(`  --${[...path, k].join('-')}: ${val};`);
    } else if (v && typeof v === 'object') walk(v, [...path, k]);
  }
};
walk(t, []);
writeFileSync(new URL('../src/styles/tokens.css', import.meta.url),
  `/* สร้างอัตโนมัติจาก design/tokens.json ด้วย npm run tokens ห้ามแก้ไฟล์นี้ตรงๆ */\n:root {\n  color-scheme: light;\n${out.join('\n')}\n}\n`);
console.log(`tokens.css: ${out.length} tokens`);
