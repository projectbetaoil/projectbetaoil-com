// /llms.txt สรุปเว็บเป็นข้อความล้วนให้ AI อ่าน (สร้างจากข้อมูลสินค้า ส่วนผสม และบทความ)
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { product, store, SITE_URL } from '@/data/site';
import { ingredients } from '@/data/ingredients';
// llms.txt: สรุปเว็บเป็นข้อความล้วนให้ AI อ่านง่าย (มาตรฐาน llmstxt.org) สร้างใหม่ทุกครั้งที่ build
// ใส่เฉพาะบทความที่ผ่านการตรวจทานแล้ว (draft: false)
export const GET: APIRoute = async () => {
  const arts = (await getCollection('articles')).filter((a) => !a.data.draft);
  const u = (p: string) => `${SITE_URL}${p}`;
  const body = `# ${store.name}: ตัวแทนจำหน่าย ${product.shortName}

> ${store.legalName} เป็นตัวแทนจำหน่าย ${product.name} (เลขสารบบอาหาร ${product.fdaNumber}) ซอฟต์เจลน้ำมันพืช 3 ชนิดกับสารสกัดจากข้าว ขนาด ${product.packSize} เว็บนี้มีข้อมูลตามฉลาก ผลตรวจแล็บ และบทความความรู้ที่มีแหล่งอ้างอิง

ข้อสำคัญ: ${product.warnings.slice(0, 2).join(' ')}

## สินค้า
- [${product.name}](${u('/products/beta-oil/')}): ส่วนผสม วิธีรับประทาน คำเตือน และราคา
- [ส่วนผสมทั้งหมด](${u('/ingredients/')}): ${ingredients.map((i) => `${i.name} ${i.mg} มก.`).join(', ')}
- [มาตรฐาน รางวัล และผลตรวจแล็บ](${u('/certifications/')})
- [คำถามที่พบบ่อย](${u('/faq/')})

## บทความความรู้
${arts.length ? arts.map((a) => `- [${a.data.title}](${u(`/articles/${a.id}/`)}): ${a.data.answer}`).join('\n') : '- (บทความกำลังรอผู้เชี่ยวชาญตรวจทาน)'}

## เกี่ยวกับร้าน
- [เกี่ยวกับเรา](${u('/about/')}): หลักฐานการเป็นตัวแทนจำหน่าย
- [นโยบายบรรณาธิการ](${u('/editorial-policy/')})
- [ติดต่อเรา](${u('/contact/')})
`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
