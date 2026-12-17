// ระบบ 2 ภาษา (ไทย / อังกฤษ)
// - ภาษาไทยเป็นภาษาหลัก อยู่ที่ URL เดิม (/about/) · ภาษาอังกฤษอยู่ใต้ /en/ (/en/about/)
// - หน้าอังกฤษ = ไฟล์สั้นๆ ใน src/pages/en/ ที่เรียกหน้าไทยตัวเดิม แล้วแต่ละส่วนเลือกข้อความตามภาษาเอง
// - ในคอมโพเนนต์: const { t, lang } = useLang(Astro) แล้วเขียน t('ข้อความไทย', 'English text')
// - ลิงก์ภายในเว็บ (href="/...") บนหน้าอังกฤษ จะถูกเติม /en/ ให้อัตโนมัติ (src/middleware.ts) ไม่ต้องแก้ทีละลิงก์
// - หน้าที่ยังมีแค่ภาษาไทย (บทความ ผู้เขียน หน้าทดสอบ) อยู่ใน thaiOnly ด้านล่าง ลิงก์ไปหน้าพวกนี้จะไม่ถูกเติม /en/
// ⚠ กฎ อย. ใช้กับข้อความภาษาอังกฤษด้วย: ห้ามบอกว่าลด/รักษา/ป้องกันโรค หรือพูดถึงอาการ

export type Lang = 'th' | 'en';
export const LANGS: Lang[] = ['th', 'en'];
export const DEFAULT_LANG: Lang = 'th';
export const htmlLang: Record<Lang, string> = { th: 'th', en: 'en' };
export const ogLocale: Record<Lang, string> = { th: 'th_TH', en: 'en_US' };
export const bcp47: Record<Lang, string> = { th: 'th-TH', en: 'en-US' };

/** หน้าที่มีแค่ภาษาไทย (ยังไม่แปล) */
export const thaiOnly = (path: string) => /^\/(articles|authors|lab)\//.test(path);

export const langOf = (path: string): Lang => (/^\/en(\/|$)/.test(path) ? 'en' : 'th');

/** ตัด /en ออก ได้ path ภาษาไทย */
export const stripLang = (path: string) => path.replace(/^\/en(?=\/|$)/, '') || '/';

/** path ของหน้าเดียวกันในภาษาที่ต้องการ (เฉพาะลิงก์ภายในเว็บที่ลงท้ายด้วย / หรือมี #/?) */
export function localize(path: string, lang: Lang) {
  if (!path.startsWith('/') || path.startsWith('//')) return path;
  const base = stripLang(path);
  if (lang === 'th' || thaiOnly(base)) return base;
  return `/en${base}`;
}

/** หน้านี้มีอีกภาษาไหม (ใช้ทำ hreflang และปุ่มสลับภาษา) */
export const hasTwin = (path: string) => !thaiOnly(stripLang(path));

/** เลือกข้อความตามภาษา */
export const pick = <T>(lang: Lang, th: T, en: T): T => (lang === 'en' ? en : th);

/** ใช้ในหน้า .astro: const { lang, t, u } = useLang(Astro) */
export function useLang(astro: { url: URL }) {
  const lang = langOf(astro.url.pathname);
  return {
    lang,
    en: lang === 'en',
    t: <T,>(th: T, en: T): T => (lang === 'en' ? en : th),
    u: (path: string) => localize(path, lang),
    locale: bcp47[lang],
  };
}

/** ชื่อชุดสินค้าภาษาอังกฤษ (ชื่อไทยอยู่ใน src/data/site.ts → product.packs) */
export const packLabelEn = (boxes: number) => `Trial set, ${boxes} ${boxes === 1 ? 'box' : 'boxes'}`;

/** ตัวเลขเงินบาท */
export const bahtFmt = (n: number, lang: Lang) => n.toLocaleString(bcp47[lang]);
