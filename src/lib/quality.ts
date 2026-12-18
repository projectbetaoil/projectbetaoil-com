// ระดับคุณภาพตามเครื่อง: ลูกค้าที่มือถือแรงเห็นเต็ม · มือถือรุ่นเก่า/สเปกต่ำยังลื่นและซื้อได้ไม่สะดุด
//
// 3 ระดับ (ค่าอยู่ที่ <html data-q> ตั้งตั้งแต่ก่อนวาดหน้า โดย qualityScript ใน src/lib/inline-scripts.mjs):
//   high  เต็มทุกอย่าง (ค่าเริ่มต้น รวม iPhone ที่ไม่บอก RAM)
//   mid   ฉาก 3D ยังมา แต่ความละเอียดจอไม่เกิน 1.25x · เส้นเลือดใช้วัสดุแบบเบา · ไม่มีช็อตเม็ดแตก 3D และกล่องน้ำมัน 3D (ใช้รูป/กล่อง CSS ที่หน้าตาเหมือนกัน)
//   low   ไม่มี WebGL เลย ไม่โหลดวิดีโอเปิดหน้า · ฉากเลื่อนยาว (แกะกล่อง, 3 น้ำมัน, เรื่องเล่า, ตรวจของแท้) ใช้แบบภาพนิ่ง
//         เหมือนคนที่ตั้ง "ลดการเคลื่อนไหว" · ตัดแสงวิ่ง ฝุ่นทอง เหรียญหมุน · ลูกโลกรีวิวเป็นตารางรูป · เนื้อหาและปุ่มสั่งซื้อครบ
//
// เกณฑ์ตอนเปิดเว็บ (แก้ให้ตรงกับ qualityScript):
//   low  = เปิดประหยัดเน็ต · เน็ต 2G · RAM ≤ 2 GB · CPU ≤ 2 แกน · ครั้งก่อนสร้างฉาก 3D แล้วแท็บดับ/ค้างก่อนเสร็จ
//   mid  = RAM 4 GB (Chrome ปัดลง: เครื่อง 4–7 GB) · ไม่ใช้จำนวนแกน CPU แบ่ง mid เพราะ Safari บน iPhone ทุกรุ่นรายงาน 4
//   iPhone/Firefox ไม่บอก RAM จึงเริ่มที่ high แล้วพึ่งการวัดเฟรมจริงกับตัวกันเครื่องค้างด้านล่าง
// วัดจริงระหว่างใช้ (watchFrames): ตอนเลื่อนจอ ถ้าเฟรมตกต่ำกว่า ~25 เฟรม/วิ ต่อเนื่อง ลดลง 1 ระดับเองทันที และจำไว้ 7 วัน
// ทดสอบ: เปิดหน้าใดก็ได้ต่อท้าย ?q=low / ?q=mid / ?q=high (จำค่าไว้) · ?q=auto กลับเป็นอัตโนมัติ · ดูค่าที่ /lab/3d/
export type Tier = 'low' | 'mid' | 'high';
const ORDER: Tier[] = ['low', 'mid', 'high'];
const KEY = 'bo-q', BUILD = 'bo-q-build';

export const tier = (): Tier => {
  const q = document.documentElement.dataset.q as Tier | undefined;
  return q && ORDER.includes(q) ? q : 'high';
};
export const isLow = () => tier() === 'low';
export const isHigh = () => tier() === 'high';

/** ความละเอียดสูงสุดของฉาก 3D ตามระดับ: want = ค่าที่ฉากอยากได้บนเครื่องแรง */
export const dprCap = (want: number) => Math.min(devicePixelRatio, want, tier() === 'high' ? want : 1.25);

const store = (q: Tier) => { try { localStorage.setItem(KEY, JSON.stringify({ q, t: Date.now() })); } catch { /* โหมดส่วนตัว */ } };
const forced = () => { try { return !!JSON.parse(localStorage.getItem(KEY) || 'null')?.f; } catch { return false; } };

/** ลดลง 1 ระดับทันที (ไม่ต่ำกว่า low) แจ้งทุกฉากผ่าน onTier และจำไว้ใช้หน้าถัดไป */
export function stepDown(why = '') {
  const i = ORDER.indexOf(tier());
  if (i <= 0 || forced()) return;
  const q = ORDER[i - 1];
  document.documentElement.dataset.q = q;
  store(q);
  if (import.meta.env.DEV) console.info(`[quality] ${ORDER[i]} → ${q}`, why);
  dispatchEvent(new CustomEvent<Tier>('bo:quality', { detail: q }));
}

/** ฟังตอนระดับลดลงระหว่างใช้ (ฉาก 3D ที่กำลังแสดงอยู่ สลับไปใช้ภาพสำรองเอง) */
export function onTier(fn: (q: Tier) => void) {
  addEventListener('bo:quality', (e) => fn((e as CustomEvent<Tier>).detail));
}

// ----- ตัวกันเครื่องค้าง: ตั้งธงก่อนสร้างฉาก 3D แล้วลบเมื่อเสร็จ -----
// ถ้าแท็บดับ (หน่วยความจำไม่พอ) หรือเครื่องค้างจนผู้ใช้ปิดแอป ธงจะค้างอยู่ เปิดครั้งหน้า qualityScript เห็นแล้วเริ่มที่ low
// ปิด/ออกจากหน้าตามปกติ (pagehide) ลบธงให้ จึงไม่นับเป็นเครื่องค้าง
let building = 0;
export function buildStart() {
  building++;
  try { localStorage.setItem(BUILD, String(Date.now())); } catch { /* ไม่เป็นไร */ }
}
export function buildEnd() {
  building = Math.max(0, building - 1);
  if (!building) try { localStorage.removeItem(BUILD); } catch { /* ไม่เป็นไร */ }
}
addEventListener('pagehide', () => { building = 0; try { localStorage.removeItem(BUILD); } catch { /* ไม่เป็นไร */ } });

/** ห่อการสร้างฉาก 3D ให้ตั้ง/ลบธงเอง ทั้งตอนสำเร็จและพัง */
export async function guardBuild<T>(make: () => Promise<T>): Promise<T> {
  buildStart();
  try { return await make(); } finally { buildEnd(); }
}

// ----- วัดเฟรมจริงระหว่างเลื่อนจอ -----
// นับเฉพาะตอนผู้ใช้เลื่อน (ช่วงที่กระตุกแล้วรู้สึก) ไม่วน requestAnimationFrame ตลอดเวลา (เปลืองแบต)
// ทุก 45 เฟรม (หรือทุก 1.5 วิ) ดูค่ากลาง (median) ของเวลาต่อเฟรม: เกิน 40 ms (ต่ำกว่า 25 เฟรม/วิ) = ช่วงแย่ 1 ครั้ง · แย่ 3 ช่วงติด → ลดระดับ
// ข้าม 3 วิแรกหลังหน้าโหลดเสร็จ (ช่วงสร้างฉาก/ถอดรหัสรูป เฟรมตกได้ชั่วคราว ไม่ใช่เครื่องช้า)
let watching = false;
export function watchFrames() {
  if (watching) return; watching = true;
  let ready = false, on = false, last = 0, until = 0, bad = 0, sum = 0;
  let dts: number[] = [];
  const arm = () => setTimeout(() => (ready = true), 3000);
  document.readyState === 'complete' ? arm() : addEventListener('load', arm, { once: true });
  const judge = () => {
    const m = dts.sort((a, b) => a - b)[dts.length >> 1];
    dts = [];
    bad = m > 40 ? bad + 1 : Math.max(0, bad - 1);
    if (bad >= 3) { bad = 0; stepDown(`median frame ${m.toFixed(0)} ms`); }
  };
  const tick = (t: number) => {
    if (last && !document.hidden) { const dt = t - last; if (dt < 1500) { dts.push(dt); sum += dt; } } // เกิน 1.5 วิ = สลับแท็บ/พักจอ ไม่นับ
    last = t;
    if (dts.length >= 45 || (sum > 1500 && dts.length >= 8)) { sum = 0; judge(); } // 45 เฟรม หรือ 1.5 วิ (เครื่องช้ามากได้เฟรมน้อย)
    if (performance.now() < until && !isLow()) requestAnimationFrame(tick);
    else { on = false; last = 0; } // หยุดเลื่อน: เก็บเฟรมที่นับไว้ต่อรอบหน้า (ไม่นับช่วงหยุดนิ่ง)
  };
  addEventListener('scroll', () => {
    if (!ready || isLow()) return;
    until = performance.now() + 700;
    if (!on) { on = true; requestAnimationFrame(tick); }
  }, { passive: true });
}
