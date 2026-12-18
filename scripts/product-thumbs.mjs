// รูปย่อหน้าสินค้า (ปุ่มเลือกภาพ 40px และรูปเล็กในการ์ดเลือกชุด สูง 46px): ย่อจากรูปใหญ่เป็นกว้าง 240px
// เดิมใช้ไฟล์ 480px ทำให้มือถือโหลดเกินมาราว 125 KB · รัน: node scripts/product-thumbs.mjs
import sharp from 'sharp';
import { readdirSync } from 'node:fs';
const dir = 'public/images/product/';
for (const f of readdirSync(dir).filter((f) => f.endsWith('-hero-1000.webp'))) {
  const out = dir + f.replace('-1000.webp', '-240.webp');
  await sharp(dir + f).resize(240).webp({ quality: 78 }).toFile(out);
  console.log(out);
}
