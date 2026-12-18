// ฉากเส้นเลือดแบบสำรอง (canvas 2D ไม่ใช้ Three.js) หน้าตาและการทำงานเหมือน bloodScene.ts ให้มากที่สุด
// - อนุภาคเป็นรูปที่เรนเดอร์มาจากฉาก 3D จริง (public/images/design/flow/particles.webp, สร้างด้วย scripts/blood-sprites.mjs)
//   เม็ดเลือดแดงมี 6 มุม (หน้าตรง → ด้านข้าง) เลือกมุมตามการหมุน ทำให้ดูพลิกตัวเหมือน 3D
// - ใช้ทันทีตอนฉากใกล้เข้าจอ (รูปเดียว ~16 KB) · เครื่องที่ไหว 3D จะสลับเป็นฉาก 3D เมื่อโหลดเสร็จ
// - ตำแหน่ง ขนาด ความเร็ว และโหมด (เลือก / จาง / LDL เกาะผนัง) คิดแบบเดียวกับฉาก 3D
import type { Mode } from './bloodScene';
import { plaqueSites, plaqueSpots, lumen, flowSpeed, bulge, stepPlaque, ease, plaqueBeads, plaqueY, capY, inflame, type Bead } from './bloodPlaque';

const ATLAS = '/images/design/flow/particles.webp';
const CELL = 128, FILL = 0.69; // รัศมี 1 หน่วยในรูปแต่ละช่อง = 69% ของครึ่งช่อง (ดู renderSprites)
const FR = { rbc: [0, 1, 2, 3, 4, 5], ldl: [6, 7], hdl: [8], tg: [9] };
const VH = 2 * 20 * Math.tan((15 * Math.PI) / 180), CAMZ = 20;

type G = 'rbc' | 'ldl' | 'hdl' | 'tg';
type P = { g: G; i: number; x: number; y: number; z: number; s: number; v: number; rx: number; ry: number; rz: number; wx: number; wy: number; wz: number; ph: number; stick?: number; tx?: number; ty?: number; tz?: number; sx?: number; sy?: number; sr?: number };

export function createBloodFlat(canvas: HTMLCanvasElement, opt: { mobile: boolean; still: boolean; onFocus?: (x: number, y: number, r: number, on: boolean) => void }) {
  const { mobile, still } = opt;
  const c = canvas.getContext('2d')!;
  const img = new Image(); img.decoding = 'async'; img.src = ATLAS;
  img.onload = () => { if (!running) draw(0); };

  const rnd = (a: number, b: number) => a + Math.random() * (b - a);
  const n = { rbc: mobile ? 18 : 56, ldl: mobile ? 7 : 15, hdl: mobile ? 5 : 12, tg: mobile ? 4 : 7 }; // ตรงกับฉาก 3D (bloodScene.ts)
  const size = { rbc: [0.9, 1.1], ldl: [0.6, 0.68], hdl: [0.4, 0.46], tg: [0.85, 1.05] } as Record<G, number[]>;
  const speed = { rbc: 1, ldl: 0.8, hdl: 0.9, tg: 0.7 };
  const ps: P[] = [];
  (Object.keys(n) as G[]).forEach((g) => {
    for (let i = 0; i < n[g]; i++) ps.push({ g, i, x: rnd(-1, 1), y: rnd(-1, 1), z: rnd(-6, 3.5), s: rnd(size[g][0], size[g][1]), v: speed[g] * rnd(0.75, 1.25), rx: rnd(0, 6.3), ry: rnd(0, 6.3), rz: rnd(0, 6.3), wx: rnd(-0.6, 0.6), wy: rnd(-0.5, 0.5), wz: rnd(-0.3, 0.3), ph: rnd(0, 6.3) });
  });

  let W = 0, H = 0, ppw = 1, half = 2, wallY = 2.3, R = 0.45, VW = VH;
  const resize = () => {
    W = canvas.clientWidth; H = canvas.clientHeight; if (!W || !H) return;
    const d = Math.min(devicePixelRatio, 2);
    canvas.width = Math.round(W * d); canvas.height = Math.round(H * d); c.setTransform(d, 0, 0, d, 0, 0);
    ppw = H / VH; VW = VH * (W / H);
    const ihFrac = Math.max(1, (W * 941 / 1672) / H);
    half = 0.155 * ihFrac * VH; wallY = 0.175 * ihFrac * VH; R = Math.min(0.7, half * 0.23);
  };
  resize();
  const ro = new ResizeObserver(() => { resize(); if (!running) draw(0); });
  ro.observe(canvas);

  let mode: Mode = 'none';
  const level: Record<G, number> = { rbc: 1, ldl: 1, hdl: 1, tg: 1 }, target = { ...level };
  let pin: P | null = null; // อนุภาคที่ผู้ใช้แตะ (วงแหวนเกาะตัวนี้)
  const setMode = (m: Mode, idx = -1) => {
    pin = idx >= 0 ? ps.find((p) => p.g === m && p.i === idx) ?? null : null;
    if (m === mode) { if (still) draw(0); return; }
    mode = m;
    (Object.keys(target) as G[]).forEach((k) => (target[k] = m === 'none' ? 1 : k === m ? 1.6 : 0.3));
    const pl = m === 'ldl' ? plaqueSpots(n.ldl, sites(), rnd) : [];
    ps.forEach((p) => { if (p.g !== 'ldl') return; const q = pl[p.i]; if (q) { p.stick = -q.delay; p.tx = q.tx; p.ty = q.ty; p.tz = q.tz; } else p.stick = undefined; });
    if (still) draw(0);
  };

  let boost = 0, last = 0, t = 0, running = false, raf = 0;
  const span = () => VW / 2 + 2;
  let pq = 0, pqE = 0;
  const sites = () => plaqueSites(VW > VH * 1.4);
  // คราบ: ชั้นไขมันสีส้มเหลืองตามผนังบนและล่าง ขอบเป็นคลื่น + เม็ดไขมันกลมๆ อัดแน่น (คิดตำแหน่งแบบเดียวกับฉาก 3D)
  // เม็ดใช้รูปเม็ดเดียวที่วาดเตรียมไว้ครั้งแรก แล้ววางซ้ำด้วย drawImage (เบาสำหรับมือถือ)
  let beadImg: HTMLCanvasElement | null = null, beads: Bead[] = [], layout = '';
  const beadSprite = () => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 48;
    const g = cv.getContext('2d')!, gr = g.createRadialGradient(17, 16, 2, 24, 24, 23);
    gr.addColorStop(0, '#fffbe2'); gr.addColorStop(0.3, '#fde27c'); gr.addColorStop(0.75, '#efbb45'); gr.addColorStop(1, '#b8741c');
    g.fillStyle = gr; g.beginPath(); g.arc(24, 24, 23, 0, 6.283); g.fill();
    return cv;
  };
  // วาดคราบลงภาพพักไว้ (offscreen) แล้วแปะทีเดียว: วาดใหม่เฉพาะตอนคราบกำลังหนาขึ้น/หายไป หรือขนาดจอเปลี่ยน
  let off: HTMLCanvasElement | null = null, offKey = '';
  function drawPlaque() {
    if (pqE < 0.004) return;
    const ss = sites(), sp = span(), vis = Math.min(1, (VW / 2 + 0.5) / sp), rB = half * (mobile ? 0.09 : 0.08);
    const key = `${ss[0].x}|${VW.toFixed(2)}|${half.toFixed(3)}`;
    if (key !== layout) { layout = key; beads = plaqueBeads(ss, vis, 2 * vis * sp, half, wallY, rB, mobile ? 150 : 640); }
    const q = Math.round(pqE * 30) / 30; // ตอนคราบโต วาดภาพพักใหม่แค่ 30 ขั้น (ไม่ใช่ทุกเฟรม) ให้มือถือเบา
    const d = Math.min(devicePixelRatio, 2), ok = `${key}|${q}|${W}x${H}`;
    if (!off) off = document.createElement('canvas');
    if (ok !== offKey) {
      offKey = ok;
      const ow = Math.round(W * d), oh = Math.round(H * d);
      if (off.width !== ow || off.height !== oh) { off.width = ow; off.height = oh; } // ไม่จองหน่วยความจำใหม่ทุกเฟรม
      const o = off.getContext('2d')!; o.setTransform(d, 0, 0, d, 0, 0); o.clearRect(0, 0, W, H);
      beadImg ??= beadSprite();
      const X = (xn: number) => W / 2 + xn * sp * ppw, Y = (y: number) => H / 2 - y * ppw, Mx = mobile ? 48 : 96;
      // ผนังอักเสบ: แดงเรื่อในเนื้อผนังรอบคราบ (แบ่งเป็นช่วงสั้นๆ ให้ความแรงเปลี่ยนตามแนวผนัง)
      const NS = mobile ? 24 : 40;
      for (const side of [1, -1]) for (let j = 0; j < NS; j++) {
        const x0 = -vis + (2 * vis * j) / NS, x1 = x0 + (2 * vis) / NS, I = inflame((x0 + x1) / 2, side, ss) * q;
        const yD = Y(side * (wallY + half * 0.32)), yB = Y(side * (wallY - half * 0.02));
        const g = o.createLinearGradient(0, yD, 0, yB);
        g.addColorStop(0, 'rgba(255,60,70,0)'); g.addColorStop(1, `rgba(255,70,80,${(0.55 * I).toFixed(3)})`);
        o.fillStyle = g; o.fillRect(X(x0), Math.min(yD, yB), X(x1) - X(x0) + 0.5, Math.abs(yB - yD));
      }
      for (const side of [1, -1]) {
        o.beginPath(); o.moveTo(X(-vis), Y(side * (wallY + 0.04)));
        for (let j = 0; j <= Mx; j++) { const xn = -vis + (2 * vis * j) / Mx; o.lineTo(X(xn), Y(plaqueY(xn, side, 0.88, q, ss, half, wallY))); }
        o.lineTo(X(vis), Y(side * (wallY + 0.04))); o.closePath();
        const g = o.createLinearGradient(0, Y(side * wallY), 0, Y(side * half * 0.3));
        g.addColorStop(0, '#a8343a'); g.addColorStop(0.5, '#c8683c'); g.addColorStop(1, '#e3a040');
        o.fillStyle = g; o.fill();
      }
      const grow = Math.min(1, 0.3 + q * 0.9);
      for (const b of beads) {
        const r = rB * b.r * grow * ppw * (CAMZ / (CAMZ - b.z));
        o.globalAlpha = 0.86 + b.c * 0.14;
        o.drawImage(beadImg, X(b.x) - r, Y(plaqueY(b.x, b.side, b.f, q, ss, half, wallY)) - r, 2 * r, 2 * r);
      }
      // เปลือกคลุมคราบ: แถบโปร่งแสงชมพูขาว ผิวเรียบ ขอบสว่าง (ยังเห็นเม็ดไขมันข้างใต้)
      o.globalAlpha = Math.min(1, q * 1.5);
      for (const side of [1, -1]) {
        const top: [number, number][] = [], bot: [number, number][] = [];
        for (let j = 0; j <= Mx; j++) { const xn = -vis + (2 * vis * j) / Mx; top.push([X(xn), Y(capY(xn, side, 1, q, ss, half, wallY, rB * 1.7))]); bot.push([X(xn), Y(capY(xn, side, 0.7, q, ss, half, wallY))]); }
        o.beginPath(); top.forEach(([x, y], i) => (i ? o.lineTo(x, y) : o.moveTo(x, y))); for (let i = bot.length - 1; i >= 0; i--) o.lineTo(bot[i][0], bot[i][1]); o.closePath();
        const g = o.createLinearGradient(0, Y(side * wallY), 0, Y(side * half * 0.4));
        g.addColorStop(0, 'rgba(245,140,128,0)'); g.addColorStop(1, 'rgba(248,150,138,.55)');
        o.fillStyle = g; o.fill();
        o.beginPath(); top.forEach(([x, y], i) => (i ? o.lineTo(x, y) : o.moveTo(x, y)));
        o.strokeStyle = 'rgba(255,208,200,.9)'; o.lineWidth = 1.6; o.stroke();
      }
      o.globalAlpha = 1;
    }
    c.drawImage(off, 0, 0, W, H);
  }

  function step(p: P, dt: number) {
    const depth = 0.55 + ((p.z + 6) / 9.5) * 0.6;
    if (p.stick !== undefined) {
      p.stick = Math.min(1, p.stick + dt * 0.45);
      const e = p.stick <= 0 ? 0 : 1 - Math.pow(1 - p.stick, 3);
      p.x += ((p.tx ?? 0) - p.x) * e * Math.min(1, dt * 1.6);
      const side = Math.sign(p.ty ?? 1), yT = side * (Math.abs(p.ty ?? 1) - bulge(p.x, side, pqE, sites()));
      p.y += (yT - p.y) * e * Math.min(1, dt * 2);
      p.z += ((p.tz ?? 1.5) - p.z) * e * Math.min(1, dt * 1.4);
      p.rz += p.wz * dt * 0.15;
    } else {
      p.x += (p.v * (0.11 + depth * 0.05) * (1 + boost * 2.2) * flowSpeed(p.x, pqE, sites()) * dt * 4) / span();
      if (p.x > 1) { p.x = -1; p.y = rnd(-1, 1); }
      if (Math.abs(p.y) > 1) p.y += (Math.sign(p.y) * 0.6 - p.y) * dt;
      p.rx += p.wx * dt; p.ry += p.wy * dt; p.rz += p.wz * dt;
    }
  }
  function draw(ms: number) {
    const dt = still ? 0 : last ? Math.min(0.05, (ms - last) / 1000) : 0.016; last = ms; t += dt;
    boost *= Math.pow(0.25, dt);
    (Object.keys(level) as G[]).forEach((k) => (level[k] += (target[k] - level[k]) * (still ? 1 : Math.min(1, dt * 5))));
    c.clearRect(0, 0, W, H);
    pq = still ? (mode === 'ldl' ? 1 : 0) : stepPlaque(pq, mode === 'ldl', dt); pqE = ease(pq);
    drawPlaque();
    ps.sort((a, b) => a.z - b.z);
    const ready = img.complete && img.naturalWidth > 0;
    for (const p of ps) {
      step(p, dt);
      const lv = level[p.g], f = CAMZ / (CAMZ - p.z);
      const wob = Math.sin(t * 1.1 + p.ph) * 0.06 * (p.stick !== undefined && p.stick > 0 ? 1 - p.stick : 1);
      const stuck = p.g === 'ldl' && p.stick !== undefined;
      let yn = Math.max(-1.1, Math.min(1.1, p.y + wob));
      if (!stuck && pqE > 0) { const L = lumen(p.x, pqE, sites()); yn = L.lo + ((yn / 1.1 + 1) / 2) * (L.hi - L.lo); } // บีบเข้าช่องที่เหลือ
      const yw = yn * (stuck ? wallY - R * p.s * 0.9 : half - R * p.s * 0.5);
      const x = W / 2 + p.x * span() * ppw * f, y = H / 2 - yw * ppw * f;
      const r = R * p.s * (lv > 1 ? 1 + (lv - 1) * (p.g === 'rbc' ? 0.2 : 0.6) : 1) * ppw * f;
      p.sx = x; p.sy = y; p.sr = r;
      if (!ready || x < -r * 2 || x > W + r * 2) continue;
      // ยิ่งไกลยิ่งจาง (แทนหมอกสีเลือดในฉาก 3D) · โหมดที่ไม่ได้เลือกจางลง
      const fog = Math.min(1, Math.max(0.35, (p.z + 9) / 11));
      c.globalAlpha = fog * (p.g === 'rbc' ? Math.min(1, 0.25 + lv * 0.75) : Math.min(0.95, 0.15 + lv * 0.8));
      if (lv > 1.15 && p.g !== 'rbc') {
        const gl = c.createRadialGradient(x, y, r * 0.6, x, y, r * 2.1);
        gl.addColorStop(0, 'rgba(255,200,120,.45)'); gl.addColorStop(1, 'rgba(255,200,120,0)');
        c.fillStyle = gl; c.beginPath(); c.arc(x, y, r * 2.1, 0, 6.283); c.fill();
      }
      // เลือกช่องรูป: เม็ดเลือดแดงตามมุมพลิก (หน้าตรง → ด้านข้าง), LDL สลับ 2 มุม
      let fi: number;
      if (p.g === 'rbc') { const face = Math.abs(Math.cos(p.rx) * Math.cos(p.ry)); fi = FR.rbc[Math.min(5, Math.floor((Math.acos(face) / (Math.PI / 2)) * 6))]; }
      else if (p.g === 'ldl') fi = FR.ldl[p.i % 2];
      else fi = FR[p.g][0];
      const d = (2 * r) / FILL;
      c.save(); c.translate(x, y); c.rotate(p.rz);
      c.drawImage(img, fi * CELL, 0, CELL, CELL, -d / 2, -d / 2, d, d);
      c.restore();
    }
    c.globalAlpha = 1;
    focus();
  }
  function focus() {
    if (!opt.onFocus) return;
    if (mode === 'none') { opt.onFocus(0, 0, 0, false); return; }
    let best: P | null = null, bd = 1e9;
    const aim = VW > VH * 1.4 ? 0.3 : 0;
    if (pin && pin.g === mode && Math.abs(pin.x) < 0.97) best = pin; else { pin = null;
    for (const p of ps) if (p.g === mode) { const d = Math.abs(p.x - aim) + (p.z < 0 ? 1 : 0) + (p.stick !== undefined ? -0.3 : 0); if (d < bd) { bd = d; best = p; } } }
    if (best?.sx !== undefined) opt.onFocus(best.sx, best.sy!, best.sr! * 1.25, true);
  }
  const loop = (ms: number) => { if (!running) return; draw(ms); raf = requestAnimationFrame(loop); };
  // แตะ: ดูทุกตัวบนจอ ซ้อนกันเลือกตัวหน้าสุด · ตัวเล็ก/ไกลได้ระยะแตะขั้นต่ำ 22px (มือถือ 26px)
  const pick = (cx: number, cy: number): { mode: Mode; idx: number } | null => {
    const r = canvas.getBoundingClientRect(), x = cx - r.left, y = cy - r.top, minR = mobile ? 26 : 22;
    let best: P | null = null, bn = 1e9, inside = false;
    for (let i = ps.length - 1; i >= 0; i--) { // วาดจากไกลไปใกล้ ไล่จากท้าย = ตัวหน้าสุดก่อน
      const p = ps[i]; if (p.sx === undefined) continue;
      const d = Math.hypot(p.sx - x, p.sy! - y);
      if (d < p.sr!) { best = p; inside = true; break; }
      if (!inside && d < Math.max(minR, p.sr! * 1.3) && d - p.sr! < bn) { bn = d - p.sr!; best = p; }
    }
    return best ? { mode: best.g, idx: best.i } : null;
  };

  draw(0);
  return {
    setMode, pick,
    points: () => ps.filter((p) => p.sx !== undefined).map((p) => ({ mode: p.g as Mode, idx: p.i, x: p.sx!, y: p.sy!, r: p.sr! })),
    kick() { boost = 1; },
    start() { if (still || running) return; running = true; last = 0; raf = requestAnimationFrame(loop); },
    stop() { running = false; cancelAnimationFrame(raf); },
    dispose() { this.stop(); ro.disconnect(); },
  };
}
