// คราบไขมัน (โหมด LDL) ใช้ร่วมกันทั้งฉาก 3D (bloodScene.ts) และฉากสำรอง (bloodFlat.ts)
// - ตำแหน่งในแนวยาว x และแนวตั้ง y เป็นสัดส่วน -1..1 ของช่องในท่อ (y = 1 ผนังบน, -1 ผนังล่าง)
// - pq = ความหนาของคราบ 0..1 (ค่อยๆ หนาขึ้นตอนเลือก LDL และค่อยๆ หายเมื่อเลือกอย่างอื่น)
// - ช่องเลือดแคบลงตรงคราบ: อนุภาคที่ไหลถูกบีบให้อยู่ในช่องที่เหลือ · ก่อนถึงจุดแคบเลือดชะลอ (เบียดกัน) แล้วเร่งตอนบีบผ่าน
/** ตารางจำนวนอนุภาคตามเครื่อง (ใช้ร่วมกันทั้งฉาก 3D และฉากสำรอง ตัวเลขจึงตรงกันเสมอ)
 *  - คอม/จอกว้าง: เต็มทุกอย่างเสมอ
 *  - มือถือเครื่องแรง (ระดับ high ใน src/lib/quality.ts): ความหนาแน่นเท่าที่ออกแบบไว้สำหรับจอแคบ (30/10/8/5) วัสดุเงาแบบเต็ม
 *    (จอแคบใส่ 56 ตัวเท่าคอมไม่ได้ เพราะอนุภาคกระจายตามความกว้างภาพ จอแคบจะแน่นเกินจนบังกัน)
 *  - มือถือระดับ mid/low: ลดจำนวนราว 40% วัสดุแบบเบา ความละเอียด 1.25x ให้ลื่นบนเครื่องรุ่นเก่า */
export function bloodProfile(small: boolean, strong: boolean) {
  if (!small) return { lite: false, n: { rbc: 56, ldl: 15, hdl: 12, tg: 7 }, beads: 640, dpr: 2 };
  if (strong) return { lite: false, n: { rbc: 30, ldl: 10, hdl: 8, tg: 5 }, beads: 240, dpr: 1.5 };
  return { lite: true, n: { rbc: 18, ldl: 7, hdl: 5, tg: 4 }, beads: 150, dpr: 1.25 };
}

export type Site = { x: number; side: 1 | -1; depth: number; w: number };

/** จุดที่คราบหนาที่สุดของแต่ละผนัง (คราบปูยาวตลอดผนังทั้งสองด้าน แล้วหนาขึ้นรอบจุดนี้)
 *  จอกว้าง: ผนังบนหนาทางขวา ผนังล่างหนาตรงกลาง (ไม่ให้การ์ดข้อมูลมุมซ้ายล่างบัง) */
export const plaqueSites = (wide: boolean): Site[] => [
  { x: wide ? 0.32 : 0.18, side: 1, depth: wide ? 0.34 : 0.3, w: wide ? 0.28 : 0.3 },
  { x: wide ? -0.12 : -0.4, side: -1, depth: wide ? 0.26 : 0.26, w: wide ? 0.28 : 0.3 },
];

const bump = (x: number, s: Site) => Math.exp(-(((x - s.x) / s.w) ** 2));

/** ความหนาของคราบ (หน่วยครึ่งช่อง) ที่ตำแหน่ง x ด้านผนัง side: ชั้นบางๆ ตลอดผนัง + ส่วนที่หนาขึ้น + ขอบเป็นคลื่นไม่เรียบ */
export function bulge(x: number, side: number, pq: number, sites: Site[]) {
  if (pq <= 0) return 0;
  const s = sites.find((q) => q.side === side);
  if (!s) return 0;
  const ph = side > 0 ? 0 : 2.1;
  const wave = 0.07 * Math.sin(x * 12 + ph) + 0.045 * Math.sin(x * 27 + ph * 1.7) + 0.03 * Math.sin(x * 51 + ph * 0.6);
  return Math.max(0, 0.16 + 2 * s.depth * bump(x, s) + wave) * pq;
}

/** ช่องที่เหลือให้เลือดไหล ณ ตำแหน่ง x: lo..hi (ปกติ -1..1) */
export function lumen(x: number, pq: number, sites: Site[]) {
  return { lo: -1 + bulge(x, -1, pq, sites), hi: 1 - bulge(x, 1, pq, sites) };
}

/** ตัวคูณความเร็ว: ช้าลงก่อนถึงจุดแคบ (เบียดกัน) เร็วขึ้นตอนบีบผ่าน */
export function flowSpeed(x: number, pq: number, sites: Site[]) {
  let f = 1;
  for (const s of sites) {
    const k = pq * Math.min(1, s.depth / 0.4);
    const up = Math.exp(-(((x - (s.x - s.w * 1.7)) / (s.w * 1.5)) ** 2));
    f *= (1 - 0.7 * k * up) * (1 + 0.6 * k * bump(x, s));
  }
  return Math.max(0.12, f);
}

/** LDL 2 ใน 3 ไปเกาะเป็นกลุ่มตรงจุดคราบ (ก้อนใหญ่ได้มากกว่า) · ty: เครื่องหมาย = ผนังไหน, ขนาด = ฝังลึก/ยื่นออกเล็กน้อย */
export function plaqueSpots(n: number, sites: Site[], rnd: (a: number, b: number) => number) {
  return Array.from({ length: n }, (_, i) => {
    if (i % 3 === 2) return null; // ลูกที่เหลือยังไหลอยู่ในเลือด
    const s = sites[i % 5 < 3 ? 0 : 1];
    return { tx: s.x + rnd(-1, 1) * s.w * 0.9, ty: s.side * rnd(0.94, 1.08), tz: rnd(0.2, 2.4), delay: rnd(0, 0.8) };
  });
}

/** เดินค่า pq ไปหาเป้าหมาย: หนาขึ้นช้า (~3 วินาที) หายเร็วกว่า */
export const stepPlaque = (pq: number, on: boolean, dt: number) => (on ? Math.min(1, pq + dt * 0.32) : Math.max(0, pq - dt * 0.9));
export const ease = (v: number) => v * v * (3 - 2 * v);

// ----- เม็ดไขมันที่พอกเป็นชั้น (ใช้ทั้ง 3D และฉากสำรอง) -----
// เม็ดกลมเล็กๆ อัดกันแน่นในชั้นคราบ ตรงที่หนาได้เม็ดมากกว่า · f = ตำแหน่งในความหนา (0 = ชิดผนัง, 1 = ขอบที่ยื่นเข้าช่องเลือด)
export type Bead = { x: number; side: 1 | -1; f: number; z: number; r: number; c: number };

/** สุ่มเม็ดให้เต็มชั้นคราบ (คิดที่ความหนาเต็ม) · vis = ช่วง x ที่เห็นบนจอ, len = ความยาวช่วงนั้น (หน่วยโลก) */
export function plaqueBeads(sites: Site[], vis: number, len: number, half: number, wallY: number, rB: number, max: number) {
  const T = (x: number, side: number) => (wallY - half) + bulge(x, side, 1, sites) * half; // ความหนา (หน่วยโลก)
  let tMax = 0, area = 0;
  for (let i = 0; i <= 60; i++) { const x = -vis + (2 * vis * i) / 60; for (const sd of [1, -1]) { const t = T(x, sd); tMax = Math.max(tMax, t); area += (t * len) / 61; } }
  const n = Math.min(max, Math.round((area * 1.15) / (Math.PI * rB * rB)));
  const out: Bead[] = [];
  for (let g = 0; out.length < n && g < n * 40; g++) {
    const side = Math.random() < 0.5 ? 1 : -1, x = -vis + Math.random() * 2 * vis;
    if (Math.random() * tMax > T(x, side)) continue;
    out.push({ x, side, f: 0.08 + Math.sqrt(Math.random()) * 0.97, z: 0.05 + Math.random() * 1.2, r: 0.7 + Math.random() * 0.5, c: Math.random() });
  }
  return out.sort((a, b) => a.z - b.z);
}

/** y (หน่วยโลก) ของจุดในชั้นคราบที่ตำแหน่ง f ของความหนา · f = 1 คือขอบคราบ */
export const plaqueY = (x: number, side: number, f: number, pq: number, sites: Site[], half: number, wallY: number) =>
  side * (wallY - f * ((wallY - half) * Math.min(1, pq * 3) + bulge(x, side, pq, sites) * half));

// ----- ให้คราบดูเหมือนจริงขึ้น (ไม่แตะเม็ดไขมันด้านบน) -----
// ของจริง: LDL ซึมเข้าไปในผนังแล้วถูกออกซิไดซ์ → ผนังอักเสบ เม็ดเลือดขาวกินไขมันจนเป็นเซลล์โฟม สะสมเป็นคราบ (พลัค)
// มีเปลือกบางๆ (fibrous cap) คลุมด้านที่หันเข้าช่องเลือด และผนังรอบๆ แดงเรื่อเพราะอักเสบ (หนักสุดตรงขอบไหล่ของคราบ)

/** ความหนาคราบแบบเรียบ (ตัดคลื่นเล็กๆ ออก) ใช้วาดเปลือกคลุมให้ผิวโค้งเนียน */
export function smoothBulge(x: number, side: number, pq: number, sites: Site[]) {
  let s = 0;
  for (const d of [-0.08, -0.04, 0, 0.04, 0.08]) s += bulge(x + d, side, pq, sites);
  return s / 5;
}
/** y ของเปลือกคลุม ที่ตำแหน่ง f ของความหนา (f > 1 = เลยขอบเม็ดออกมาเล็กน้อย ให้คลุมเม็ดบนสุด) */
/** pad = ดันออกไปทางช่องเลือดอีก (หน่วยโลก) ให้คลุมพ้นเม็ดที่อยู่ขอบนอกสุด */
export const capY = (x: number, side: number, f: number, pq: number, sites: Site[], half: number, wallY: number, pad = 0) =>
  side * (wallY - f * ((wallY - half) * Math.min(1, pq * 3) + smoothBulge(x, side, pq, sites) * half) - pad * Math.min(1, pq * 2));
/** ความแรงของการอักเสบ 0..1 ตามแนวผนัง: แรงสุดรอบจุดที่คราบหนา เลยไปทางไหล่เล็กน้อย จางลงตามระยะ */
export function inflame(x: number, side: number, sites: Site[]) {
  const s = sites.find((q) => q.side === side);
  if (!s) return 0;
  const d = (x - s.x) / s.w;
  return Math.min(1, 0.22 + 0.78 * Math.exp(-((Math.abs(d) - 0.55) ** 2) / 0.9));
}
