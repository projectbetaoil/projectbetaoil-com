// ตั้งค่า "คลังเนื้อหา" ของ Astro: บอกว่าบทความอยู่ที่ src/content/articles/ และแต่ละบทต้องมีช่องข้อมูลอะไรบ้าง
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// เทมเพลตบทความ: ทุกบทต้องมีผู้เขียน ผู้ตรวจทาน วันที่ และแหล่งอ้างอิง ไม่งั้น build ไม่ผ่าน
const articles = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/articles' }),
  schema: z.object({
    title: z.string().max(70),
    description: z.string().max(160),
    answer: z.string(), // คำตอบสั้น 1-2 ประโยค แสดงเป็นย่อหน้าแรก (AEO)
    keyPoints: z.array(z.string()).min(2).max(4), // กล่องสรุปบนสุด อ่านจบใน 10 วินาที
    author: z.enum(['editorial-team', 'pharmacist-reviewer']),
    reviewer: z.enum(['editorial-team', 'pharmacist-reviewer']),
    published: z.coerce.date(),
    updated: z.coerce.date().optional(),
    topic: z.string(),
    // คำถามที่พบบ่อยท้ายบทความ (แสดงบนหน้า + FAQPage schema) คำตอบสั้น 1-3 ประโยค ห้ามโยงว่าสินค้าช่วยเรื่องโรค
    // รูปปก: public/images/articles/{ชื่อไฟล์บทความ}.svg (ภาพประกอบ ไม่ใช้รูปสินค้า) + คำบรรยายรูปสำหรับ alt
    coverAlt: z.string(),
    faq: z.array(z.object({ q: z.string(), a: z.string() })).default([]),
    sources: z.array(z.object({ title: z.string(), publisher: z.string(), url: z.string().url() })).min(1),
    draft: z.boolean().default(false),
    featured: z.boolean().default(false), // ปักเป็นบทความเด่นบนหน้ารวม (ถ้าไม่มีบทไหนปัก ใช้บทล่าสุด)
  }),
});
export const collections = { articles };
