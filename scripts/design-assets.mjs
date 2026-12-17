// แปลงรูปจากไฟล์ต้นแบบของทีมดีไซน์ (design-reference/scroll-prototype/) เป็นรูปขึ้นเว็บ
// ผลลัพธ์: public/images/design/<หมวด>/<ชื่อ>.{avif,webp} (ขนาดจอปกติ) และ <ชื่อ>@3x.{avif,webp} (จอคมชัด, กว้าง 1.5 เท่า)
// ใช้กับ <Pic dir="design/<หมวด>" name="<ชื่อ>" w={กว้าง} ... />
// รัน: npm run design-assets   (ได้รูปใหม่จากดีไซน์ ให้วางทับไฟล์ใน design-reference แล้วรันใหม่)
// เพิ่มรูป: เพิ่มบรรทัดใน ASSETS ข้างล่าง [ไฟล์ต้นฉบับ, หมวด, ชื่อใหม่, ความกว้างที่แสดงบนจอ (px)]
import sharp from 'sharp';
import { mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const SRC = 'design-reference/scroll-prototype';
const OUT = 'public/images/design';

const ONLY = process.argv.slice(2); // ระบุหมวดเพื่อทำเฉพาะหมวดนั้น เช่น npm run design-assets -- story flow
const ASSETS = [
  // ฉากแกะกล่อง (UnboxScene)
  ['front.webp', 'unbox', 'box-front', 480],
  ['back.webp', 'unbox', 'box-back', 480],
  ['left.webp', 'unbox', 'box-left', 56],
  ['right.webp', 'unbox', 'box-right', 56],
  ['top.webp', 'unbox', 'box-top', 480],
  ['bottom.webp', 'unbox', 'box-bottom', 480],
  // หมายเหตุ: เว็บใช้ blister-y / gel* (สีเม็ดเหลืองนวลตามเม็ดจริง เรนเดอร์จากโมเดลเม็ด beta-oil-capsule-3d) ไม่ได้ใช้ blister / softgel* ที่สร้างจากรายการนี้แล้ว
  ['blister.webp', 'unbox', 'blister', 380],
  ['blister-empty.webp', 'unbox', 'blister-empty', 380],
  ['capsule-hi.webp', 'unbox', 'softgel', 380],
  ['half-l.webp', 'unbox', 'softgel-half-left', 190],
  ['half-r.webp', 'unbox', 'softgel-half-right', 190],
  ['oil-splash.webp', 'unbox', 'oil-splash', 560],
  // น้ำมัน 3 ชนิด
  ['canola-oil.webp', 'oils', 'canola-oil', 360],
  ['olive-oil.webp', 'oils', 'olive-oil', 360],
  ['rice-bran-oil.webp', 'oils', 'rice-bran-oil', 360],
  // วงล้อส่วนผสม 9 ชนิด (ภาพในช่องวงล้อ)
  ['w-canola.webp', 'ingredients', 'wheel-canola-oil', 160],
  ['w-olive.webp', 'ingredients', 'wheel-olive-oil', 160],
  ['w-rice-bran.webp', 'ingredients', 'wheel-rice-bran-oil', 160],
  ['w-blackrice.webp', 'ingredients', 'wheel-rice-extract', 160],
  ['w-vitc.webp', 'ingredients', 'wheel-vitamin-c', 160],
  ['w-vite.webp', 'ingredients', 'wheel-vitamin-e', 160],
  ['w-arg.webp', 'ingredients', 'wheel-l-arginine', 160],
  ['w-orn.webp', 'ingredients', 'wheel-l-ornithine', 160],
  ['w-phyto.webp', 'ingredients', 'wheel-phytosterol', 160],
  // ภาพส่วนผสมพื้นโปร่งใส (หน้า /ingredients/...)
  ['x-canola.webp', 'ingredients', 'canola-oil', 320],
  ['x-olive.webp', 'ingredients', 'olive-oil', 320],
  ['x-rice-bran.webp', 'ingredients', 'rice-bran-oil', 320],
  ['x-blackrice.webp', 'ingredients', 'rice-extract', 320],
  // เช็กของแท้ (GenuineSteps)
  ['fake1.webp', 'genuine', 'box-color', 420],
  ['fake3.webp', 'genuine', 'box-back-text', 420],
  ['fake2.webp', 'genuine', 'inner-pouch', 420],
  ['fake4.webp', 'genuine', 'desiccant', 420],
  ['fake5.webp', 'genuine', 'blister-emboss', 420],
  ['fake6.webp', 'genuine', 'parcel-compare', 420],
  ['parcel.webp', 'genuine', 'parcel', 360],
  // เรื่องเล่า (StoryTour)
  ['black-rice.webp', 'story', 'black-rice', 440],
  ['rice-field.webp', 'story', 'rice-field', 900],
  // ฉากเส้นเลือด (BloodFlow)
  ['vessel-empty.webp', 'flow', 'vessel', 900],
  ['cell.webp', 'flow', 'cell', 120],
];

let n = 0;
for (const [file, dir, name, w] of ASSETS) {
  if (ONLY.length && !ONLY.includes(dir)) continue;
  const src = join(SRC, file);
  if (!existsSync(src)) { console.warn(`ข้าม: ไม่พบ ${src}`); continue; }
  mkdirSync(join(OUT, dir), { recursive: true });
  const { width } = await sharp(src).metadata();
  for (const [suffix, target] of [['', w], ['@3x', Math.round(w * 1.5)]]) {
    const img = () => sharp(src).resize({ width: Math.min(target, width), withoutEnlargement: true });
    await img().avif({ quality: 55, effort: 4 }).toFile(join(OUT, dir, `${name}${suffix}.avif`));
    await img().webp({ quality: 78, effort: 4 }).toFile(join(OUT, dir, `${name}${suffix}.webp`));
  }
  n++;
}
console.log(`design-assets: ${n} รูป → ${OUT}`);
