// คราบไขมัน (โหมด LDL) ใช้ร่วมกันทั้งฉาก 3D (bloodScene.ts) และฉากสำรอง (bloodFlat.ts)
// - ตำแหน่งในแนวยาว x และแนวตั้ง y เป็นสัดส่วน -1..1 ของช่องในท่อ (y = 1 ผนังบน, -1 ผนังล่าง)
// - pq = ความหนาของคราบ 0..1 (ค่อยๆ หนาขึ้นตอนเลือก LDL และค่อยๆ หายเมื่อเลือกอย่างอื่น)
// - ช่องเลือดแคบลงตรงคราบ: อนุภาคที่ไหลถูกบีบให้อยู่ในช่องที่เหลือ · ก่อนถึงจุดแคบเลือดชะลอ (เบียดกัน) แล้วเร่งตอนบีบผ่าน
export type Site = { x: number; side: 1 | -1; depth: number; w: number };

/** จุดคราบ: ก้อนใหญ่ผนังบน + ก้อนเล็กผนังล่าง · จอกว้างเลื่อนก้อนใหญ่ไปทางขวา (ไม่ให้การ์ดข้อมูลบัง) */
export const plaqueSites = (wide: boolean): Site[] => [
  { x: wide ? 0.25 : 0.08, side: 1, depth: 0.62, w: wide ? 0.13 : 0.2 },
  { x: wide ? -0.42 : -0.62, side: -1, depth: 0.28, w: wide ? 0.09 : 0.14 },
];

const bump = (x: number, s: Site) => Math.exp(-(((x - s.x) / s.w) ** 2));

/** ความหนาของคราบ (หน่วยครึ่งช่อง 0..2) ที่ตำแหน่ง x ด้านผนัง side */
export function bulge(x: number, side: number, pq: number, sites: Site[]) {
  let b = 0;
  for (const s of sites) if (s.side === side) b = Math.max(b, 2 * s.depth * pq * bump(x, s));
  return b;
}

/** ช่องที่เหลือให้เลือดไหล ณ ตำแหน่ง x: lo..hi (ปกติ -1..1) */
export function lumen(x: number, pq: number, sites: Site[]) {
  return { lo: -1 + bulge(x, -1, pq, sites), hi: 1 - bulge(x, 1, pq, sites) };
}

/** ตัวคูณความเร็ว: ช้าลงก่อนถึงจุดแคบ (เบียดกัน) เร็วขึ้นตอนบีบผ่าน */
export function flowSpeed(x: number, pq: number, sites: Site[]) {
  let f = 1;
  for (const s of sites) {
    const k = pq * (s.depth / 0.62);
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
