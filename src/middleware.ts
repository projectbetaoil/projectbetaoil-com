// หน้าอังกฤษ (/en/...): เติม /en ให้ลิงก์ภายในเว็บทุกตัวใน HTML ตอน build
// เขียนลิงก์ในคอมโพเนนต์แบบเดิม (href="/faq/") ได้เลย บนหน้าอังกฤษจะกลายเป็น href="/en/faq/" เอง
// ไม่แตะ: รูป/ไฟล์ (มีนามสกุล) · ลิงก์เว็บอื่น · หน้าที่มีแค่ภาษาไทย (thaiOnly) · ลิงก์ที่มี hreflang หรือ data-lang-keep (ปุ่มสลับภาษา)
import { defineMiddleware } from 'astro:middleware';
import { langOf, localize } from '@/i18n';

const TAG = /<a\b[^>]*>/g;
const HREF = /(\shref=")(\/[^"]*)"/;
// path ของหน้า = ลงท้ายด้วย / (ไม่มีนามสกุลไฟล์) ตามด้วย #… หรือ ?… ได้
const PAGE = /^\/(?:[^"#?.]*\/)?(?:[#?].*)?$/;

export const onRequest = defineMiddleware(async (ctx, next) => {
  const res = await next();
  if (langOf(ctx.url.pathname) !== 'en' || !(res.headers.get('content-type') || '').includes('text/html')) return res;
  const html = await res.text();
  const out = html.replace(TAG, (tag) => {
    if (/\shreflang=|\sdata-lang-keep/.test(tag)) return tag;
    return tag.replace(HREF, (m, pre: string, href: string) => (PAGE.test(href) ? `${pre}${localize(href, 'en')}"` : m));
  });
  return new Response(out, { status: res.status, statusText: res.statusText, headers: res.headers });
});
