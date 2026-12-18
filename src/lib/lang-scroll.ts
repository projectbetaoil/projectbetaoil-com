// สลับภาษาแล้วอยู่ตำแหน่งเดิมของหน้า (ไม่เด้งกลับขึ้นบนสุด)
// หน้าไทยกับหน้าอังกฤษใช้โครงหน้าเดียวกัน จึงจำ "หัวข้อที่กำลังอ่าน" เป็นลำดับที่ + สัดส่วนที่เลื่อนผ่านไปแล้ว
const KEY = 'lang-scroll';
const marks = () => [...document.querySelectorAll<HTMLElement>('main section, main h2, main h3, main .wrap')];
const headH = () => document.querySelector('header.site')?.getBoundingClientRect().height ?? 0;

function save(href: string) {
  const line = headH() + 1;
  const els = marks();
  let i = -1;
  els.forEach((el, k) => { if (el.getBoundingClientRect().top <= line) i = k; });
  const el = els[i];
  const r = el?.getBoundingClientRect();
  const max = document.documentElement.scrollHeight - innerHeight;
  const to = new URL(href, location.href).pathname;
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ to, n: els.length, i, f: r && r.height ? (line - r.top) / r.height : 0, p: max > 0 ? scrollY / max : 0, y: scrollY }));
  } catch { /* โหมดส่วนตัวบางแบบเก็บไม่ได้: ก็แค่ไปหน้าบนสุดเหมือนเดิม */ }
}

function restore() {
  let s: { to: string; n: number; i: number; f: number; p: number; y: number } | null = null;
  try { s = JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch { /* ข้าม */ }
  if (!s || s.to !== location.pathname || location.hash) return;
  if (s.y < 10) { sessionStorage.removeItem(KEY); return; }
  const go = () => {
    const els = marks();
    const el = s!.i >= 0 && els.length === s!.n ? els[s!.i] : null;
    let y: number;
    if (el) { const r = el.getBoundingClientRect(); y = scrollY + r.top + s!.f * r.height - headH() - 1; }
    else y = s!.p * (document.documentElement.scrollHeight - innerHeight);
    scrollTo({ top: Math.max(0, y), behavior: 'instant' as ScrollBehavior });
  };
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
