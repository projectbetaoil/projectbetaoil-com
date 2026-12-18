// กลับมาหน้าเดิม (ปุ่มย้อนกลับ) หรือรีเฟรช: ไปอยู่ตรงที่อ่านค้างไว้ทันที ไม่ต้องรอ
// ปัญหาเดิม: ปล่อยให้เบราว์เซอร์จำเอง มือถือ (Safari, แอป LINE/Facebook) มักรอรูปและฉากในหน้าโหลดเสร็จก่อนค่อยเลื่อน
// หน้าแรกยาวมาก จึงเห็นหน้าบนสุดอยู่นานแล้วค่อยกระโดด หรือบางแอปไม่กลับที่เดิมเลย
// วิธีนี้: จำ "หัวข้อที่อ่านอยู่" (scroll-anchor.ts) ไว้ใน sessionStorage ของแท็บนี้ แล้วกระโดดไปตั้งแต่ HTML พร้อม (ก่อนรูปโหลด)
// จากนั้นถ้าความสูงหน้าเปลี่ยนเพราะรูป/ฉากโหลดเข้ามา จะจัดให้หัวข้อเดิมอยู่ที่เดิมซ้ำ จนกว่าผู้ใช้จะแตะ/เลื่อนเอง (หรือครบ 4 วิ)
// เปิดหน้าใหม่จากลิงก์ = เริ่มบนสุดตามปกติ · ลิงก์ที่มี #หัวข้อ = ไปหัวข้อนั้นตามปกติ
import { capture, anchorY, jump, type Anchor } from './scroll-anchor';

const KEY = 'scroll-mem';
const MAX = 30; // จำล่าสุด 30 หน้าพอ
type Saved = Anchor & { k: string; t: number };

const pageKey = () => location.pathname + location.search;
function load(): Saved[] { try { return JSON.parse(sessionStorage.getItem(KEY) || '[]'); } catch { return []; } }
function store(list: Saved[]) { try { sessionStorage.setItem(KEY, JSON.stringify(list.slice(-MAX))); } catch { /* เก็บไม่ได้ก็ไม่เป็นไร */ } }

function save() {
  // หน้าที่ล็อกไม่ให้เลื่อน (เช่นแผนที่เต็มจอ /reviews/) ไม่ต้องจำ
  if (document.documentElement.scrollHeight <= innerHeight + 10) return;
  const k = pageKey();
  store([...load().filter((s) => s.k !== k), { k, t: Date.now(), ...capture() }]);
}

function navType(): string {
  const n = performance.getEntriesByType?.('navigation')[0] as PerformanceNavigationTiming | undefined;
  return n?.type ?? 'navigate';
}

function restore() {
  const type = navType();
  if (type !== 'reload' && type !== 'back_forward') return;
  if (type === 'reload' && location.hash) return; // รีเฟรชหน้าที่เปิดด้วย #หัวข้อ: ให้เบราว์เซอร์จัดเอง
  const s = load().find((x) => x.k === pageKey());
  if (!s || s.y < 10) return;

  let stop = false;
  const go = () => { if (stop) return; const y = Math.round(anchorY(s, true)); if (Math.abs(y - scrollY) > 2) jump(y); };
  go();
  const end = () => {
    if (stop) return; stop = true; ro.disconnect();
    ['touchstart', 'wheel', 'keydown', 'pointerdown'].forEach((ev) => removeEventListener(ev, end, true));
  };
  // ความสูงหน้าเปลี่ยน (รูป ฟอนต์ ฉาก 3 มิติโหลดเข้ามา): จัดหัวข้อเดิมให้อยู่ที่เดิมอีกครั้ง
  const ro = new ResizeObserver(() => requestAnimationFrame(go));
  ro.observe(document.body);
  // ผู้ใช้เริ่มเลื่อนเอง: หยุดจัดทันที ไม่แย่งนิ้ว
  ['touchstart', 'wheel', 'keydown', 'pointerdown'].forEach((ev) => addEventListener(ev, end, { capture: true, passive: true }));
  addEventListener('load', () => { go(); setTimeout(() => { go(); end(); }, 600); }, { once: true });
  setTimeout(end, 4000);
}

export function initScrollMemory() {
  // ลองเขียน sessionStorage ได้ก่อน ค่อยปิดการจำของเบราว์เซอร์ (เก็บไม่ได้ = ปล่อยเบราว์เซอร์ทำแบบเดิม)
  try { sessionStorage.setItem(KEY + '-t', '1'); sessionStorage.removeItem(KEY + '-t'); } catch { return; }
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

  // จำตอนออกจากหน้า (กดลิงก์ ย้อนกลับ รีเฟรช ปิดแอป) + ระหว่างเลื่อน เผื่อมือถือไม่ส่ง pagehide
  addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') save(); });
  let t = 0;
  addEventListener('scroll', () => { clearTimeout(t); t = window.setTimeout(save, 250); }, { passive: true });

  // กลับมาจากแคชหน้า (bfcache) เบราว์เซอร์คืนหน้าเดิมทั้งหน้าอยู่แล้ว ไม่ต้องทำอะไร
  if ((document as Document & { prerendering?: boolean }).prerendering) return; // หน้าที่โหลดล่วงหน้า = เปิดใหม่ เริ่มบนสุด
  restore();
}
