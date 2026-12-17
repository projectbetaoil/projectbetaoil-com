// ตัวช่วยของหน้าบทความ ใช้ร่วมกันระหว่างหน้ารวม (/articles/) กับหน้าอ่าน (/articles/{slug}/)
import { getCollection, type CollectionEntry } from 'astro:content';

export type Article = CollectionEntry<'articles'>;

// หมวด (topic cluster): ชื่อไทยแสดงบนหน้า, id อังกฤษใช้เป็น #anchor (URL ภาษาไทยจะกลายเป็น %E0... ยาว)
export const topics: Record<string, { id: string; intro: string }> = {
  'ไขมันในเลือด': { id: 'blood-lipids', intro: 'ผลตรวจไขมันแต่ละตัวคืออะไร ค่าเท่าไรถือว่าสูง และควรถามหมอเรื่องอะไรต่อ' },
  'อาหารและการใช้ชีวิต': { id: 'food-lifestyle', intro: 'ไขมันในอาหารแต่ละแบบ กินอะไรดี และออกกำลังกายเท่าไรถึงพอ' },
  'น้ำมันและส่วนผสม': { id: 'oils', intro: 'น้ำมันพืชแต่ละชนิดต่างกันอย่างไร มีไขมันแบบไหนอยู่เท่าไร' },
};
export const topicId = (t: string) => topics[t]?.id ?? 'topic';

export async function allArticles() {
  return (await getCollection('articles')).sort((a, b) => +(b.data.updated ?? b.data.published) - +(a.data.updated ?? a.data.published));
}

// เวลาอ่าน: คนไทยอ่านราว 900 ตัวอักษร (ไม่นับช่องว่าง) ต่อนาที ไม่นับ URL ในลิงก์
export function readingMinutes(a: Article) {
  const chars = (a.body ?? '').replace(/\(https?:[^)]*\)/g, '').replace(/[\s|*#>-]/g, '').length
    + a.data.answer.length + a.data.faq.reduce((n, f) => n + f.q.length + f.a.length, 0);
  return Math.max(1, Math.round(chars / 900));
}

export const fmtDate = (d: Date) => d.toLocaleDateString('th-TH', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'Asia/Bangkok' });
export const lastUpdated = (a: Article) => a.data.updated ?? a.data.published;
// รูปแชร์ (OG) ของแต่ละบทความ สร้างด้วย npm run og:articles ไม่ใช้รูปกล่องสินค้า เพื่อไม่ให้บทความเรื่องโรคดูเหมือนโฆษณาสินค้า
export const ogImage = (a: Article) => `/images/og/articles/${a.id}.jpg`;

// รูปปกบนการ์ดและหัวบทความ: SVG ภาพประกอบ ไฟล์เล็ก (~2KB) คมทุกจอ ไม่ทำให้มือถือหน่วง
export const coverImage = (a: Article) => `/images/articles/${a.id}.svg`;

// ลำดับหมวดบนหน้ารวม: ตามลำดับใน topics ก่อน หมวดที่ไม่ได้ตั้งไว้ต่อท้าย
export const topicOrder = (list: Article[]) => {
  const seen = [...new Set(list.map((a) => a.data.topic))];
  const known = Object.keys(topics);
  return [...known.filter((t) => seen.includes(t)), ...seen.filter((t) => !known.includes(t))];
};
