// จำ "ตำแหน่งที่กำลังอ่าน" เป็นหัวข้อ + สัดส่วนที่เลื่อนผ่านหัวข้อนั้น (ไม่ใช่แค่จำนวนพิกเซล)
// รูป/ฉากที่โหลดช้าทำให้ความสูงหน้าเปลี่ยน ถ้าจำแค่ scrollY จะเพี้ยน · ใช้ร่วมกันระหว่างสลับภาษา (lang-scroll) กับกลับ/รีเฟรช (scroll-memory)
export type Anchor = { n: number; i: number; f: number; o?: number; p: number; y: number }; // f = สัดส่วนในหัวข้อ, o = ระยะพิกเซลจากหัวข้อ

const marks = () => [...document.querySelectorAll<HTMLElement>('main section, main h2, main h3, main .wrap')];
const headH = () => document.querySelector('header.site')?.getBoundingClientRect().height ?? 0;

export function capture(): Anchor {
  const line = headH() + 1;
  const els = marks();
  let i = -1;
  els.forEach((el, k) => { if (el.getBoundingClientRect().top <= line) i = k; });
  const r = els[i]?.getBoundingClientRect();
  const max = document.documentElement.scrollHeight - innerHeight;
  return { n: els.length, i, f: r && r.height ? (line - r.top) / r.height : 0, o: r ? line - r.top : 0, p: max > 0 ? scrollY / max : 0, y: scrollY };
}

/** ตำแหน่ง scrollY ที่ทำให้หัวข้อเดิมอยู่ที่เดิมใต้หัวเว็บ (หน้าเปลี่ยนโครงไปแล้ว: ใช้สัดส่วนของทั้งหน้าแทน)
 *  px: หน้าเดียวกัน (กลับ/รีเฟรช) ใช้ระยะพิกเซลจากหัวข้อ ตรงกว่า · ต่างภาษา ความยาวข้อความต่างกัน ใช้สัดส่วน */
export function anchorY(s: Anchor, px = false): number {
  const els = marks();
  const el = s.i >= 0 && els.length === s.n ? els[s.i] : null;
  if (el) { const r = el.getBoundingClientRect(); return Math.max(0, scrollY + r.top + (px && s.o != null ? s.o : s.f * r.height) - headH() - 1); }
  return Math.max(0, s.p * (document.documentElement.scrollHeight - innerHeight));
}

export const jump = (y: number) => scrollTo({ top: y, behavior: 'instant' as ScrollBehavior });
