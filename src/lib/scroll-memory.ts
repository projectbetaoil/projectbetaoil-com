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
  if (n?.type && n.type !== 'navigate') return n.type;
  // Safari/แอปบางรุ่นรายงานไม่ครบ: ดูค่ารุ่นเก่าประกอบ (2 = ย้อนกลับ/ไปหน้า, 1 = รีเฟรช)
  const old = (performance as Performance & { navigation?: { type: number } }).navigation?.type;
  return old === 2 ? 'back_forward' : old === 1 ? 'reload' : n?.type ?? 'navigate';
}

// ปุ่ม "กลับ" ในเว็บเรา (เช่นหน้าแผนที่รีวิว) ฝากไว้ว่ากำลังกลับไปหน้าไหน: หน้านั้นจะไปที่อ่านค้างไว้แน่นอน ไม่ว่าเบราว์เซอร์จะรายงานการเปิดหน้าแบบไหน
const BACK = 'scroll-mem-back';
export function markBack(path: string) { try { sessionStorage.setItem(BACK, path); } catch { /* ข้าม */ } }
function takeBack(): boolean {
  try { const v = sessionStorage.getItem(BACK); sessionStorage.removeItem(BACK); return v === pageKey(); } catch { return false; }
}

let restoring = false; // ระหว่างจัดตำแหน่ง ไม่บันทึกตำแหน่งทับ (Safari อาจเด้งไปบนสุดชั่วขณะ แล้วเราจะจำเลข 0 ผิด ๆ)
let cancel: (() => void) | null = null;

function restore(force = false) {
  if (!force) {
    const type = navType();
    if (type !== 'reload' && type !== 'back_forward') return;
    if (type === 'reload' && location.hash) return; // รีเฟรชหน้าที่เปิดด้วย #หัวข้อ: ให้เบราว์เซอร์จัดเอง
  }
  const s = load().find((x) => x.k === pageKey());
  if (!s || s.y < 10) return;
  cancel?.();

  let stop = false;
  restoring = true;
  const go = () => { if (stop) return; const y = Math.round(anchorY(s, true)); if (Math.abs(y - scrollY) > 2) jump(y); };
  const IN = ['touchstart', 'wheel', 'keydown', 'pointerdown'];
  const end = () => {
    if (stop) return; stop = true; restoring = false; cancel = null; ro.disconnect();
    IN.forEach((ev) => removeEventListener(ev, end, true));
    removeEventListener('scroll', onScroll);
  };
  cancel = end;
  // ความสูงหน้าเปลี่ยน (รูป ฟอนต์ ฉาก 3 มิติโหลดเข้ามา): จัดหัวข้อเดิมให้อยู่ที่เดิมอีกครั้ง
  const ro = new ResizeObserver(() => requestAnimationFrame(go));
  ro.observe(document.body);
  // เบราว์เซอร์เลื่อนหน้าเอง (เช่น Safari เด้งไปบนสุดตอนกลับมา) ขณะที่ผู้ใช้ยังไม่ได้แตะ: ดึงกลับที่เดิม
  const onScroll = () => requestAnimationFrame(go);
  addEventListener('scroll', onScroll, { passive: true });
  // ผู้ใช้เริ่มเลื่อนเอง: หยุดจัดทันที ไม่แย่งนิ้ว
  IN.forEach((ev) => addEventListener(ev, end, { capture: true, passive: true }));
  go();
  requestAnimationFrame(go);
  setTimeout(go, 120);
  if (document.readyState === 'complete') setTimeout(() => { go(); end(); }, 800);
  else addEventListener('load', () => { go(); setTimeout(() => { go(); end(); }, 600); }, { once: true });
  setTimeout(end, 4000);
}

export function initScrollMemory() {
  // ลองเขียน sessionStorage ได้ก่อน ค่อยปิดการจำของเบราว์เซอร์ (เก็บไม่ได้ = ปล่อยเบราว์เซอร์ทำแบบเดิม)
  try { sessionStorage.setItem(KEY + '-t', '1'); sessionStorage.removeItem(KEY + '-t'); } catch { return; }
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

  // จำตอนออกจากหน้า (กดลิงก์ ย้อนกลับ รีเฟรช ปิดแอป) + ระหว่างเลื่อน เผื่อมือถือไม่ส่ง pagehide
  addEventListener('pagehide', () => { if (!restoring) save(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && !restoring) save(); });
  let t = 0;
  addEventListener('scroll', () => { clearTimeout(t); t = window.setTimeout(() => { if (!restoring) save(); }, 250); }, { passive: true });

  // กลับมาจากแคชหน้า (bfcache): Chrome คืนตำแหน่งให้เอง แต่ Safari บน iPhone เมื่อปิดการจำของเบราว์เซอร์แล้วจะเด้งไปบนสุด
  // จึงจัดตำแหน่งเองทุกครั้งที่หน้าถูกคืนจากแคช (ถ้าอยู่ที่เดิมแล้วก็ไม่ขยับ)
  addEventListener('pageshow', (e) => { if (e.persisted) { takeBack(); restore(true); } });

  if ((document as Document & { prerendering?: boolean }).prerendering) return; // หน้าที่โหลดล่วงหน้า = เปิดใหม่ เริ่มบนสุด
  restore(takeBack());
}
