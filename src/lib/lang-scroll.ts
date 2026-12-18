// สลับภาษาแล้วอยู่ตำแหน่งเดิมของหน้า (ไม่เด้งกลับขึ้นบนสุด)
// หน้าไทยกับหน้าอังกฤษใช้โครงหน้าเดียวกัน จึงจำ "หัวข้อที่กำลังอ่าน" เป็นลำดับที่ + สัดส่วนที่เลื่อนผ่านไปแล้ว (ดู scroll-anchor.ts)
import { capture, anchorY, jump, type Anchor } from './scroll-anchor';
const KEY = 'lang-scroll';

function save(href: string) {
  const to = new URL(href, location.href).pathname;
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ to, ...capture() }));
  } catch { /* โหมดส่วนตัวบางแบบเก็บไม่ได้: ก็แค่ไปหน้าบนสุดเหมือนเดิม */ }
}

function restore() {
  let s: (Anchor & { to: string }) | null = null;
  try { s = JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch { /* ข้าม */ }
  if (!s || s.to !== location.pathname || location.hash) return;
  if (s.y < 10) { sessionStorage.removeItem(KEY); return; }
  const go = () => jump(anchorY(s!));
  go();
  // รูป/ฟอนต์โหลดเสร็จแล้วความสูงเปลี่ยน: จัดตำแหน่งซ้ำอีกครั้ง แล้วล้างค่าทิ้ง
  const done = () => { go(); sessionStorage.removeItem(KEY); };
  if (document.readyState === 'complete') requestAnimationFrame(done);
  else addEventListener('load', done, { once: true });
}

export function initLangScroll() {
  document.addEventListener('click', (e) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>('a[data-lang-switch]');
    if (a && !e.defaultPrevented && e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) save(a.href);
  });
  // หน้าที่โหลดล่วงหน้า (prerender) ไว้: จัดตำแหน่งตอนที่ผู้ใช้เปิดหน้าจริง
  if ((document as Document & { prerendering?: boolean }).prerendering) document.addEventListener('prerenderingchange', restore, { once: true });
  else restore();
}
