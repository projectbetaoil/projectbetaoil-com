// ฉาก 3D ในเส้นเลือด (Three.js ล้วน) วางทับรูปเส้นเลือดของทีมดีไซน์ (พื้นหลังโปร่งใส)
// - เม็ดเลือดแดง = โมเดลจานเว้าสองด้าน (สมการ Evans–Fung) ใช้ InstancedMesh วาดทีเดียวทั้งหมด
// - LDL / HDL = อนุภาคกลมผิวขรุขระ มีแถบโปรตีนพันรอบ (HDL เล็กกว่า) · ไตรกลีเซอไรด์ = หยดไขมันใสสีทอง
// - setMode(): อันที่เลือกสว่างขึ้น อันอื่นจางลง · โหมด LDL: อนุภาคครึ่งหนึ่งลอยไปเกาะผนังด้านบน (เห็นการพอก)
// - วาดเฉพาะตอนอยู่บนจอ (start/stop) · มือถือลดจำนวนและความละเอียด · ลดการเคลื่อนไหว = วาดภาพนิ่งภาพเดียว
// skill ที่ใช้: threejs-fundamentals, threejs-performance
import {
  WebGLRenderer, Scene, PerspectiveCamera, LatheGeometry, Vector2, Vector3, InstancedMesh, MeshPhysicalMaterial,
  Object3D, Color, HemisphereLight, DirectionalLight, PointLight, IcosahedronGeometry, TorusGeometry, SphereGeometry,
  PMREMGenerator, Fog, Mesh, DoubleSide, MeshBasicMaterial, CustomBlending, AddEquation, OneFactor, ZeroFactor, BufferGeometry, BufferAttribute, MeshStandardMaterial, ACESFilmicToneMapping, SRGBColorSpace, MathUtils,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { bloodProfile, plaqueSites, plaqueSpots, lumen, flowSpeed, bulge, stepPlaque, ease, plaqueBeads, plaqueY, capY, inflame, type Bead } from './bloodPlaque';
import { dprCap } from '@/lib/quality';

export type Mode = 'none' | 'rbc' | 'ldl' | 'hdl' | 'tg';
type P = { x: number; y: number; z: number; s: number; v: number; rx: number; ry: number; rz: number; wx: number; wy: number; ph: number; stick?: number; tx?: number; ty?: number; tz?: number };

/** โปรไฟล์เม็ดเลือดแดง (ครึ่งตัด) รัศมี 1 หนา ~0.28 เว้ากลาง ~0.1 แล้วหมุนรอบแกนเป็นจาน */
function rbcGeometry(seg: number) {
  const pts: Vector2[] = [];
  const h = (r: number) => 0.5 * Math.sqrt(Math.max(0, 1 - r * r)) * (0.207 + 2.003 * r * r - 1.123 * r ** 4);
  const N = 22;
  for (let i = 0; i <= N; i++) { const r = Math.sin((i / N) * Math.PI / 2); pts.push(new Vector2(r, h(r))); }
  for (let i = N - 1; i >= 0; i--) { const r = Math.sin((i / N) * Math.PI / 2); pts.push(new Vector2(r, -h(r))); }
  pts[0].x = 0.0001; pts[pts.length - 1].x = 0.0001;
  const g = new LatheGeometry(pts, seg);
  g.computeVertexNormals();
  return g;
}

/** ทรงกลมผิวขรุขระเล็กน้อย (หัวฟอสโฟลิพิดรอบอนุภาค) */
function bumpySphere(detail: number, amp: number) {
  const g = new IcosahedronGeometry(1, detail);
  const p = g.attributes.position, v = new Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    const n = Math.sin(v.x * 17.1 + v.y * 3.3) * Math.sin(v.y * 15.7 + v.z * 5.1) * Math.sin(v.z * 16.3 + v.x * 4.7);
    v.multiplyScalar(1 + amp * n);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}


/** แสงและแสงสะท้อนที่ใช้ร่วมกัน (ฉากจริง + ตอนเรนเดอร์รูปสำรอง) */
function setupLook(renderer: WebGLRenderer, scene: Scene) {
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  scene.environmentIntensity = 0.35;
  scene.add(new HemisphereLight(0xffd6c8, 0x3a0204, 1.1));
  const key = new DirectionalLight(0xfff0e0, 2.2); key.position.set(-4, 6, 8); scene.add(key);
  const rim = new DirectionalLight(0xff6a5a, 1.6); rim.position.set(5, -2, -6); scene.add(rim);
}
function makeMats(lite = false) {
  // lite (มือถือ): ตัดชั้นเคลือบเงา / sheen ออก (คำนวณแสงต่อพิกเซลน้อยลงมาก) สีหลักและแสงเรืองเหมือนเดิม
  if (lite) {
    const std = (c: number, e: number, ei: number, rough: number, op = 1) => new MeshStandardMaterial({ color: c, roughness: rough, emissive: e, emissiveIntensity: ei, transparent: true, opacity: op });
    return { rbcMat: std(0xb0141b, 0x2a0000, 1, 0.4), ldlMat: std(0xe39a2d, 0x6a3a00, 0.35, 0.4, 0.95), hdlMat: std(0xf3e3a6, 0x5a4a20, 0.35, 0.4, 0.95), tgMat: std(0xf5c542, 0x7a4f00, 0.45, 0.15, 0.82), bandMat: std(0x3f7fd0, 0x0a2040, 0.6, 0.5) };
  }
  const rbcMat = new MeshPhysicalMaterial({ color: 0xb0141b, roughness: 0.38, clearcoat: 0.55, clearcoatRoughness: 0.35, sheen: 1, sheenColor: new Color(0xff7a6a), sheenRoughness: 0.45, emissive: 0x2a0000, emissiveIntensity: 1, transparent: true });
  const lipid = (c: number, e: number, rough: number) => new MeshPhysicalMaterial({ color: c, roughness: rough, clearcoat: 0.9, clearcoatRoughness: 0.15, emissive: e, emissiveIntensity: 0.35, transparent: true, opacity: 0.95 });
  const ldlMat = lipid(0xe39a2d, 0x6a3a00, 0.45);
  const hdlMat = lipid(0xf3e3a6, 0x5a4a20, 0.4);
  const tgMat = new MeshPhysicalMaterial({ color: 0xf5c542, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.05, ior: 1.47, emissive: 0x7a4f00, emissiveIntensity: 0.45, transparent: true, opacity: 0.82 });
  const bandMat = new MeshPhysicalMaterial({ color: 0x3f7fd0, roughness: 0.5, emissive: 0x0a2040, emissiveIntensity: 0.6, transparent: true });
  return { rbcMat, ldlMat, hdlMat, tgMat, bandMat };
}
function makeGeos(hi: boolean) {
  const mobile = !hi;
  const rbcGeo = rbcGeometry(mobile ? 20 : 44);
  const ldlGeo = bumpySphere(mobile ? 3 : 4, 0.05), hdlGeo = bumpySphere(mobile ? 2 : 3, 0.06);
  const tgGeo = new SphereGeometry(1, mobile ? 18 : 36, mobile ? 12 : 24);
  const bandGeo = new TorusGeometry(1.02, 0.1, 8, mobile ? 28 : 40);
  return { rbcGeo, ldlGeo, hdlGeo, tgGeo, bandGeo };
}

/** รูปสำรองสำหรับเครื่องที่ไม่ใช้ 3D: เรนเดอร์อนุภาคจากฉากนี้ทีละตัวบนพื้นโปร่งใส เรียงเป็นแถวเดียว
 *  เม็ดเลือดแดง 6 มุม (หน้าตรง → ด้านข้าง), LDL 2 มุม, HDL 1, ไตรกลีเซอไรด์ 1 · ใช้ผ่านหน้า /lab/blood-sprites/ + scripts/blood-sprites.mjs */
export const SPRITES = { size: 128, rbc: [0, 1, 2, 3, 4, 5], ldl: [6, 7], hdl: [8], tg: [9], count: 10 };
export function renderSprites() {
  const S = SPRITES.size, canvas = document.createElement('canvas');
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(S * SPRITES.count, S, false);
  renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.outputColorSpace = SRGBColorSpace;
  renderer.setScissorTest(true);
  const scene = new Scene(); setupLook(renderer, scene);
  const m = makeMats(), g = makeGeos(true);
  for (const k of ['rbcMat', 'ldlMat', 'hdlMat', 'tgMat', 'bandMat'] as const) { m[k].transparent = false; m[k].opacity = 1; }
  m.tgMat.transparent = true; m.tgMat.opacity = 0.88;
  const cam = new PerspectiveCamera(20, 1, 0.1, 50); cam.position.set(0, 0, 8.2); // รัศมี 1 หน่วย = 69% ของครึ่งช่อง (ฉากสำรองใช้ค่านี้คำนวณขนาด)
  const frames: [BufferGeometry, MeshStandardMaterial, number, boolean][] = [
    ...[0, 22, 42, 60, 75, 88].map((a) => [g.rbcGeo, m.rbcMat, a, false] as [BufferGeometry, MeshStandardMaterial, number, boolean]),
    [g.ldlGeo, m.ldlMat, 20, true], [g.ldlGeo, m.ldlMat, 70, true], [g.hdlGeo, m.hdlMat, 35, true], [g.tgGeo, m.tgMat, 0, false],
  ];
  frames.forEach(([geo, mat, deg, band], i) => {
    scene.clear(); setupLook(renderer, scene);
    const mesh = new Mesh(geo, mat); mesh.rotation.set(MathUtils.degToRad(deg) - Math.PI / 2, 0, 0.25); scene.add(mesh);
    // เม็ดเลือดแดง: แกนจานชี้เข้าหากล้องที่มุม 0 (เห็นหน้าเว้า) แล้วค่อยๆ เอียงจนเห็นด้านข้าง
    if (geo === g.rbcGeo) mesh.rotation.set(MathUtils.degToRad(90 - deg), 0, 0);
    if (band) { const b = new Mesh(g.bandGeo, m.bandMat); b.rotation.copy(mesh.rotation); scene.add(b); }
    renderer.setViewport(i * S, 0, S, S); renderer.setScissor(i * S, 0, S, S);
    renderer.render(scene, cam);
  });
  return canvas.toDataURL('image/png');
}

export function createBloodScene(canvas: HTMLCanvasElement, opt: { mobile: boolean; strong: boolean; still: boolean; onFocus?: (x: number, y: number, r: number, on: boolean) => void }) {
  const { mobile, still } = opt;
  // mobile = จอแคบ (จัดวาง/ขนาดจุดแตะ) · P = จำนวนอนุภาคและความหนักตามเครื่อง (bloodProfile ใน bloodPlaque.ts)
  const P = bloodProfile(mobile, opt.strong), lite = P.lite;
  const renderer = new WebGLRenderer({ canvas, antialias: !mobile, alpha: true, powerPreference: 'default' });
  renderer.debug.checkShaderErrors = import.meta.env.DEV; // เว็บจริงไม่ต้องขอรายงาน shader (การขอรายงานบังคับให้รอ compile เสร็จบนเธรดหลัก = จอค้าง)
  renderer.setPixelRatio(dprCap(P.dpr)); // มือถือเครื่องแรง 1.5 · มือถือทั่วไป 1.25 (พิกเซลที่ต้องวาดลดลง ~30% ภาพยังคม)
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = SRGBColorSpace;

  const scene = new Scene();
  setupLook(renderer, scene);
  scene.fog = new Fog(0x2a0405, 18, 34); // ยิ่งไกลยิ่งกลืนเป็นสีเลือดเข้ม ให้ความลึก
  const glow = new PointLight(0xffb070, 0, 14, 1.6); glow.position.set(0, 0, 5); scene.add(glow);

  const camera = new PerspectiveCamera(30, 1, 0.1, 60);
  camera.position.set(0, 0, 20);
  const VH = 2 * 20 * Math.tan(MathUtils.degToRad(15)); // ความสูงภาพที่ระนาบ z=0 (หน่วยโลก)

  // ----- วัสดุ -----
  const { rbcMat, ldlMat, hdlMat, tgMat, bandMat } = makeMats(lite);

  // ----- กลุ่มอนุภาค -----
  const nR = P.n.rbc, nL = P.n.ldl, nH = P.n.hdl, nT = P.n.tg;
  const { rbcGeo, ldlGeo, hdlGeo, tgGeo, bandGeo } = makeGeos(!lite);
  const mk = (g: BufferGeometry, m: MeshStandardMaterial, n: number) => { const im = new InstancedMesh(g, m, n); im.frustumCulled = false; scene.add(im); return im; };
  const rbc = mk(rbcGeo, rbcMat, nR), ldl = mk(ldlGeo, ldlMat, nL), hdl = mk(hdlGeo, hdlMat, nH), tg = mk(tgGeo, tgMat, nT);
  const ldlBand = mk(bandGeo, bandMat, nL), hdlBand = mk(bandGeo, bandMat.clone(), nH);

  let VW = VH, half = 2, wallY = 2.3, R = 0.45;
  const rnd = (a: number, b: number) => a + Math.random() * (b - a);
  const spawn = (n: number, size: () => number, speed: number): P[] => Array.from({ length: n }, () => {
    const z = rnd(-6, 3.5);
    return { x: rnd(-1, 1), y: rnd(-1, 1), z, s: size(), v: speed * rnd(0.75, 1.25), rx: rnd(0, 6.3), ry: rnd(0, 6.3), rz: rnd(0, 6.3), wx: rnd(-0.6, 0.6), wy: rnd(-0.5, 0.5), ph: rnd(0, 6.3) };
  });
  const groups = {
    rbc: { mesh: rbc, ps: spawn(nR, () => rnd(0.9, 1.1), 1), mat: rbcMat },
    ldl: { mesh: ldl, ps: spawn(nL, () => rnd(0.6, 0.68), 0.8), mat: ldlMat, band: ldlBand },
    hdl: { mesh: hdl, ps: spawn(nH, () => rnd(0.4, 0.46), 0.9), mat: hdlMat, band: hdlBand },
    tg: { mesh: tg, ps: spawn(nT, () => rnd(0.85, 1.05), 0.7), mat: tgMat },
  };
  // x, y ของอนุภาคเก็บเป็นสัดส่วน -1..1 แล้วค่อยแปลงเป็นหน่วยโลกตามขนาดจอ (ปรับขนาดจอแล้วไม่ต้องสุ่มใหม่)
  for (const g of Object.values(groups)) g.ps.forEach((p) => (p.x = rnd(-1, 1)));

  const size = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    VW = VH * camera.aspect;
    // รูปเส้นเลือด (1672×941) ครอปแบบ cover: ช่องในท่อกว้าง ~±16% ของความสูงรูป
    const ihFrac = Math.max(1, (w * 941 / 1672) / h);
    half = 0.155 * ihFrac * VH; wallY = 0.175 * ihFrac * VH;
    R = Math.min(0.7, half * 0.23);
  };
  size();
  const ro = new ResizeObserver(() => { size(); if (!running) draw(0); });
  ro.observe(canvas);

  // ----- โหมด / ไฮไลต์ -----
  let mode: Mode = 'none';
  const level = { rbc: 1, ldl: 1, hdl: 1, tg: 1 }; // 1 = ปกติ, >1 = ถูกเลือก, <1 = จาง
  const target = { ...level };
  let pin = -1; // อนุภาคที่ผู้ใช้แตะ: วงแหวนป้ายชื่อเกาะตัวนี้จนกว่าจะไหลพ้นจอหรือเปลี่ยนโหมด
  const setMode = (m: Mode, idx = -1) => {
    pin = idx;
    if (m === mode) { if (still) draw(0); return; }
    mode = m;
    for (const k of Object.keys(target) as (keyof typeof target)[]) target[k] = m === 'none' ? 1 : k === m ? 1.6 : 0.3;
    // LDL: ครึ่งหนึ่งไปเกาะผนังด้านบน (กระจายตามแนวยาวบนจอ)
    const pl = m === 'ldl' ? plaqueSpots(nL, sites(), rnd) : [];
    groups.ldl.ps.forEach((p, i) => { const q = pl[i]; if (q) { p.stick = -q.delay; p.tx = q.tx; p.ty = q.ty; p.tz = q.tz; } else p.stick = undefined; });
    if (still) draw(0);
  };

  // ----- วาด -----
  const o = new Object3D(), v3 = new Vector3();
  let boost = 0, last = 0, t = 0, running = false, raf = 0;
  const span = () => VW / 2 + 2;
  // ----- คราบไขมัน (โหมด LDL) -----
  let pq = 0, pqE = 0;
  // คำนวณครั้งเดียวต่อขนาดจอ (เดิมสร้างใหม่ทุกครั้งที่เรียก = หลายร้อยครั้งต่อเฟรมในลูปอนุภาค)
  let siteKey = -1, siteVal = plaqueSites(false);
  const sites = () => { const w = VW > VH * 1.4 ? 1 : 0; if (w !== siteKey) { siteKey = w; siteVal = plaqueSites(!!w); } return siteVal; };
  // คราบ = ชั้นไขมันสีส้มเหลืองปูตามผนังทั้งบนและล่าง ขอบเป็นคลื่น + เม็ดไขมันกลมๆ อัดกันแน่นอยู่บนชั้นนั้น
  // ชั้นพื้นอยู่ที่ z = 0 (ตรงกับรูปเส้นเลือด) · เม็ดอยู่หน้าชั้นเล็กน้อย แปลงตำแหน่งตามมุมกล้องให้ลงจุดเดียวกับฉากสำรอง
  const CZ = 20, M = mobile ? 48 : 96;
  const fatPos = new Float32Array(2 * (M + 1) * 2 * 3), fatIdx: number[] = [];
  for (let s = 0; s < 2; s++) for (let j = 0; j < M; j++) { const a = (s * (M + 1) + j) * 2; fatIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const fatGeo = new BufferGeometry();
  fatGeo.setAttribute('position', new BufferAttribute(fatPos, 3)); fatGeo.setIndex(fatIdx);
  const fatCol = new Float32Array(fatPos.length);
  for (let i = 0; i < fatCol.length; i += 6) fatCol.set([0.58, 0.1, 0.1, 0.77, 0.35, 0.05], i); // ชิดผนังสีชมพูแดงแบบเนื้อผนังในรูป → ขอบสีทอง (เดิมน้ำตาลเข้ม ดูเป็นแถบมืดไม่เข้ากับผนัง)
  fatGeo.setAttribute('color', new BufferAttribute(fatCol, 3));
  // ไม่ใช้แสง/tone mapping: สีตรงกับฉากสำรองและเนื้อผนังในรูป (แบบมีแสงเดิมออกมาเป็นแถบมืดตามผนัง)
  const fat = new Mesh(fatGeo, new MeshBasicMaterial({ vertexColors: true, side: DoubleSide, toneMapped: false, fog: false }));
  fat.frustumCulled = false; fat.visible = false; scene.add(fat);
  const NB = P.beads; // มือถือ: เม็ดน้อยกว่า โพลิกอนน้อยกว่า และวัสดุแบบเบา (ไม่มีชั้นเคลือบเงา)
  const beadMesh = new InstancedMesh(new SphereGeometry(1, lite ? 8 : 14, lite ? 6 : 10), lite ? new MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, emissive: 0x6a3a00, emissiveIntensity: 0.3 }) : new MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.45, clearcoat: 0.5, clearcoatRoughness: 0.3, emissive: 0x6a3a00, emissiveIntensity: 0.3 }), NB);
  beadMesh.frustumCulled = false; beadMesh.visible = false; beadMesh.count = 0; scene.add(beadMesh);
  // เปลือกคลุมคราบ (fibrous cap): แถบโปร่งแสงสีชมพูขาวคลุมผิวคราบด้านช่องเลือด ขอบสว่าง ยังเห็นเม็ดไขมันข้างใต้
  // ผนังอักเสบ: แสงแดงเรื่อแบบบวกสี (additive) ในเนื้อผนังรอบคราบ หายใจช้าๆ (เปลี่ยนแค่สีวัสดุ ไม่คำนวณรูปทรงใหม่)
  // ทั้งสองอย่างเป็นแถบสามเหลี่ยมไม่กี่ร้อยจุด คิดรูปทรงใหม่เฉพาะตอนคราบกำลังโต/หาย เหมือนชั้นไขมัน
  const KC = 4, KH = 3, ZC = 1.35, ZH = -0.3;
  const strip = (K: number, item: number) => {
    const pos = new Float32Array(2 * (M + 1) * K * 3), col = new Float32Array(2 * (M + 1) * K * item), idx: number[] = [];
    for (let s = 0; s < 2; s++) for (let j = 0; j < M; j++) for (let r = 0; r < K - 1; r++) {
      const a = (s * (M + 1) + j) * K + r, b = a + K;
      idx.push(a, a + 1, b, a + 1, b + 1, b);
    }
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(pos, 3)); g.setAttribute('color', new BufferAttribute(col, item)); g.setIndex(idx);
    return { g, pos, col };
  };
  const cap = strip(KC, 4), halo = strip(KH, 3);
  // toneMapped: false = สีไม่ถูกบีบให้หม่น (เปลือกขาวอมชมพูจริง ไม่ออกเทา)
  const capMesh = new Mesh(cap.g, new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: DoubleSide, toneMapped: false, fog: false }));
  // บวกแค่สี ไม่เขียนค่าโปร่งใส: canvas ฉากนี้โปร่งใสทับรูป ถ้าเขียนค่าทึบลงไป ส่วนที่สีดำจะกลายเป็นแถบมืดทับผนังในรูป
  const haloMat = new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor, side: DoubleSide, toneMapped: false, fog: false });
  const haloMesh = new Mesh(halo.g, haloMat);
  capMesh.renderOrder = 2; haloMesh.renderOrder = -1;
  for (const m of [capMesh, haloMesh]) { m.frustumCulled = false; m.visible = false; scene.add(m); }
  // สีเปลือกตามความหนา: ด้านในใส → กลางชมพูโปร่ง → ขอบสว่าง (เหมือนผนังชั้นในสุดที่ถูกคราบดันนูนเข้ามา: ของจริงคราบอยู่ใต้ผนังชั้นนี้)
  // CAPP = ระยะดันออก (คูณขนาดเม็ด) ให้ขอบเปลือกคลุมพ้นเม็ดนอกสุด
  const CAPF = [0.7, 0.92, 1, 1], CAPP = [0, 0.4, 1.0, 1.35], CAPC = [[0.9, 0.32, 0.27, 0], [0.9, 0.34, 0.28, 0.36], [0.95, 0.42, 0.36, 0.52], [1, 0.75, 0.7, 0.9]]; // ชมพูมันวาวแบบผนังชั้นในในรูป
  const rBead = () => half * (mobile ? 0.09 : 0.08) * 1.25;
  function placeExtras(ss: ReturnType<typeof sites>, sp: number, vis: number) {
    const kC = (CZ - ZC) / CZ, kH = (CZ - ZH) / CZ;
    [1, -1].forEach((side, s) => {
      for (let j = 0; j <= M; j++) {
        const xn = -vis + (2 * vis * j) / M, x = xn * sp;
        for (let r = 0; r < KC; r++) {
          const v = (s * (M + 1) + j) * KC + r;
          cap.pos.set([x * kC, capY(xn, side, CAPF[r], pqE, ss, half, wallY, CAPP[r] * rBead()) * kC, ZC], v * 3);
          cap.col.set(CAPC[r].map((c, i) => (i === 3 ? c * Math.min(1, pqE * 1.5) : c)), v * 4);
        }
        // แสงอักเสบ: ลึกในผนัง (มืด) → ชิดฐานคราบ (แดงสุด) → กลางคราบ (จาง)
        const I = inflame(xn, side, ss) * pqE, ys = [side * (wallY + half * 0.32), side * (wallY - half * 0.02), capY(xn, side, 0.55, pqE, ss, half, wallY)];
        for (let r = 0; r < KH; r++) {
          const v = (s * (M + 1) + j) * KH + r, k = r === 1 ? I : r === 2 ? I * 0.35 : 0;
          halo.pos.set([x * kH, ys[r] * kH, ZH], v * 3);
          halo.col.set([0.85 * k, 0.14 * k, 0.13 * k], v * 3);
        }
      }
    });
    for (const q of [cap, halo]) { q.g.attributes.position.needsUpdate = true; q.g.attributes.color.needsUpdate = true; }
  }
  const cA = new Color(0xe39a12), cB = new Color(0xffcc3a), cT = new Color();
  let beads: Bead[] = [], layout = '', lastPq = -1;
  function placePlaque() {
    const on = pqE > 0.004; fat.visible = beadMesh.visible = capMesh.visible = haloMesh.visible = on;
    if (on) haloMat.color.setScalar(0.8 + 0.2 * Math.sin(t * 2.2)); // อักเสบ "หายใจ" ช้าๆ
    if (!on) { lastPq = -1; return; }
    const ss = sites(), sp = span(), vis = Math.min(1, (VW / 2 + 0.5) / sp), rB = half * (mobile ? 0.09 : 0.08);
    const key = `${ss[0].x}|${VW.toFixed(2)}|${half.toFixed(3)}`;
    if (key !== layout) {
      layout = key; lastPq = -1;
      beads = plaqueBeads(ss, vis, 2 * vis * sp, half, wallY, rB, NB);
      beadMesh.count = beads.length;
      beads.forEach((b, i) => beadMesh.setColorAt(i, cT.copy(cA).lerp(cB, b.c)));
      if (beadMesh.instanceColor) beadMesh.instanceColor.needsUpdate = true;
    }
    if (pqE === lastPq) return; // หนาเต็มแล้วไม่ต้องคิดใหม่ทุกเฟรม
    lastPq = pqE;
    [1, -1].forEach((side, s) => {
      for (let j = 0; j <= M; j++) {
        const xn = -vis + (2 * vis * j) / M, x = xn * sp, a = ((s * (M + 1) + j) * 2) * 3;
        fatPos.set([x, side * (wallY + 0.04), 0, x, plaqueY(xn, side, 0.88, pqE, ss, half, wallY), 0], a);
      }
    });
    fatGeo.attributes.position.needsUpdate = true; fatGeo.computeVertexNormals();
    placeExtras(ss, sp, vis);
    const grow = Math.min(1, 0.3 + pqE * 0.9);
    beads.forEach((b, i) => {
      const k = (CZ - b.z) / CZ;
      o.position.set(b.x * sp * k, plaqueY(b.x, b.side, b.f, pqE, ss, half, wallY) * k, b.z);
      o.rotation.set(0, 0, 0); o.scale.setScalar(rB * b.r * grow); o.updateMatrix();
      beadMesh.setMatrixAt(i, o.matrix);
    });
    beadMesh.instanceMatrix.needsUpdate = true;
  }
  function place(g: keyof typeof groups, dt: number) {
    const G = groups[g], lv = level[g], ps = G.ps;
    const sc = g === 'rbc' ? R : R * 1.0;
    for (let i = 0; i < ps.length; i++) {
      const p = ps[i];
      const depth = MathUtils.mapLinear(p.z, -6, 3.5, 0.55, 1.15);
      if (p.stick !== undefined) {
        // ค่อยๆ ลอยไปเกาะผนัง (บนหรือล่าง) ตามกลุ่มที่สุ่มไว้ แล้วนิ่ง
        p.stick = Math.min(1, p.stick + dt * 0.45);
        const e = p.stick <= 0 ? 0 : 1 - Math.pow(1 - p.stick, 3);
        p.x += ((p.tx ?? 0) - p.x) * e * Math.min(1, dt * 1.6);
        const side = Math.sign(p.ty ?? 1), yT = side * (Math.abs(p.ty ?? 1) - bulge(p.x, side, pqE, sites()));
        p.y += (yT - p.y) * e * Math.min(1, dt * 2);
        p.z += ((p.tz ?? 1.5) - p.z) * e * Math.min(1, dt * 1.4);
        p.rx += p.wx * dt * 0.15; p.ry += p.wy * dt * 0.15;
      } else {
        p.x += (p.v * (0.11 + depth * 0.05) * (1 + boost * 2.2) * flowSpeed(p.x, pqE, sites()) * dt * 4) / span();
        if (p.x > 1) { p.x = -1; p.y = rnd(-1, 1); }
        if (Math.abs(p.y) > 1) p.y += (Math.sign(p.y) * 0.6 - p.y) * dt; // กลับเข้าท่อหลังปล่อยจากผนัง
        p.rx += p.wx * dt; p.ry += p.wy * dt;
      }
      const wob = Math.sin(t * 1.1 + p.ph) * 0.06 * (p.stick !== undefined && p.stick > 0 ? 1 - p.stick : 1);
      const stuck = g === 'ldl' && p.stick !== undefined;
      let yn = MathUtils.clamp(p.y + wob, -1.1, 1.1);
      if (!stuck && pqE > 0) { const L = lumen(p.x, pqE, sites()); yn = L.lo + ((yn / 1.1 + 1) / 2) * (L.hi - L.lo); } // บีบเข้าช่องที่เหลือ
      const x = p.x * span(), y = yn * (stuck ? wallY - R * p.s * 0.9 : half - R * p.s * 0.5);
      const s = sc * p.s * (lv > 1 ? 1 + (lv - 1) * (g === 'rbc' ? 0.2 : 0.6) : 1);
      o.position.set(x, y, p.z);
      o.rotation.set(p.rx, p.ry, p.rz);
      o.scale.setScalar(s);
      if (g === 'rbc') o.scale.set(s, s, s);
      o.updateMatrix();
      G.mesh.setMatrixAt(i, o.matrix);
      if ('band' in G && G.band) G.band.setMatrixAt(i, o.matrix);
    }
    G.mesh.instanceMatrix.needsUpdate = true;
    if ('band' in G && G.band) G.band.instanceMatrix.needsUpdate = true;
  }
  function tint(dt: number) {
    for (const k of Object.keys(level) as (keyof typeof level)[]) {
      level[k] += (target[k] - level[k]) * Math.min(1, dt * 5);
      const G = groups[k], lv = level[k];
      G.mat.opacity = k === 'rbc' ? Math.min(1, 0.25 + lv * 0.75) : Math.min(k === 'tg' ? 0.82 : 0.95, 0.15 + lv * 0.8);
      G.mat.emissiveIntensity = (k === 'rbc' ? 1 : 0.35) * (lv > 1 ? 1 + (lv - 1) * 3 : lv);
      if ('band' in G && G.band) (G.band.material as MeshStandardMaterial).opacity = Math.min(1, 0.15 + lv * 0.85);
    }
    glow.intensity += ((mode === 'none' || mode === 'rbc' ? 0 : 1.2) - glow.intensity) * Math.min(1, dt * 4);
  }
  const fo = new Object3D();
  // หาอนุภาคที่เลือกซึ่งอยู่ใกล้กลางจอที่สุด เพื่อวางวงแหวนป้ายชื่อ
  function focus() {
    if (!opt.onFocus) return;
    if (mode === 'none') { opt.onFocus(0, 0, 0, false); return; }
    const G = groups[mode];
    let best = -1, bd = 1e9;
    if (pin >= 0 && pin < G.ps.length && Math.abs(G.ps[pin].x) < 0.97) best = pin; else pin = -1;
    if (best < 0) G.ps.forEach((p, i) => { const d = Math.abs(p.x - (VW > VH * 1.4 ? 0.3 : 0)) + (p.z < 0 ? 1 : 0) + (p.stick !== undefined ? -0.3 : 0); if (d < bd) { bd = d; best = i; } });
    if (best < 0) return;
    const m = fo; G.mesh.getMatrixAt(best, m.matrix); m.matrix.decompose(m.position, m.quaternion, m.scale);
    v3.copy(m.position).project(camera);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const dist = camera.position.z - m.position.z, pxPerUnit = h / (2 * dist * Math.tan(MathUtils.degToRad(15)));
    opt.onFocus((v3.x * 0.5 + 0.5) * w, (-v3.y * 0.5 + 0.5) * h, m.scale.x * pxPerUnit * 1.25, true);
  }
  function draw(ms: number) {
    const dt = last ? Math.min(0.05, (ms - last) / 1000) : 0.016; last = ms; t += dt;
    boost *= Math.pow(0.25, dt);
    tint(still ? 1 : dt);
    pq = still ? (mode === 'ldl' ? 1 : 0) : stepPlaque(pq, mode === 'ldl', dt); pqE = ease(pq);
    placePlaque();
    (['rbc', 'tg', 'ldl', 'hdl'] as const).forEach((g) => place(g, still ? 0 : dt));
    renderer.render(scene, camera);
    focus();
  }
  const loop = (ms: number) => { if (!running) return; draw(ms); raf = requestAnimationFrame(loop); };

  // แตะอนุภาคในฉาก = เลือกชนิดนั้น · ตรวจบนจอ (ฉายจุดกลางทุกตัวลงจอ) ไม่ใช้ raycast ของ InstancedMesh
  // เพราะขอบเขตของ InstancedMesh ถูกคำนวณครั้งเดียวแล้วไม่อัปเดตเมื่ออนุภาคไหล ทำให้แตะโดนแค่บางตัว
  // ตัวเล็ก/อยู่ไกลได้ระยะแตะขั้นต่ำ 22px (มือถือ 26px) · ซ้อนกันเลือกตัวที่อยู่หน้าสุด
  const mm = new Object3D();
  const pick = (cx: number, cy: number): { mode: Mode; idx: number } | null => {
    const r = canvas.getBoundingClientRect(), x = cx - r.left, y = cy - r.top;
    const w = canvas.clientWidth, h = canvas.clientHeight, minR = mobile ? 26 : 22;
    let best: { mode: Mode; idx: number } | null = null, bz = -1e9, bn = 1e9;
    (['rbc', 'tg', 'ldl', 'hdl'] as const).forEach((g) => {
      const G = groups[g];
      for (let i = 0; i < G.ps.length; i++) {
        G.mesh.getMatrixAt(i, mm.matrix); mm.matrix.decompose(mm.position, mm.quaternion, mm.scale);
        v3.copy(mm.position).project(camera);
        const sx = (v3.x * 0.5 + 0.5) * w, sy = (-v3.y * 0.5 + 0.5) * h;
        const pxu = h / (2 * (camera.position.z - mm.position.z) * Math.tan(MathUtils.degToRad(15)));
        const rad = mm.scale.x * pxu * (g === 'ldl' || g === 'hdl' ? 1.12 : 1);
        const d = Math.hypot(sx - x, sy - y);
        if (d < rad) { if (mm.position.z > bz) { bz = mm.position.z; best = { mode: g, idx: i }; bn = -1; } }
        else if (bn >= 0 && d < Math.max(minR, rad * 1.3) && d - rad < bn) { bn = d - rad; best = { mode: g, idx: i }; }
      }
    });
    return best;
  };
  /** จุดกลางบนจอของทุกอนุภาค (ใช้ทดสอบการแตะ) */
  const points = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight, out: { mode: Mode; idx: number; x: number; y: number; r: number }[] = [];
    (['rbc', 'tg', 'ldl', 'hdl'] as const).forEach((g) => groups[g].ps.forEach((_, i) => {
      groups[g].mesh.getMatrixAt(i, mm.matrix); mm.matrix.decompose(mm.position, mm.quaternion, mm.scale);
      v3.copy(mm.position).project(camera);
      const pxu = h / (2 * (camera.position.z - mm.position.z) * Math.tan(MathUtils.degToRad(15)));
      out.push({ mode: g, idx: i, x: (v3.x * 0.5 + 0.5) * w, y: (-v3.y * 0.5 + 0.5) * h, r: mm.scale.x * pxu });
    }));
    return out;
  };

  // เตรียม shader ทุกตัว (รวมคราบไขมันโหมด LDL) แบบไม่บล็อกจอก่อน แล้วค่อยวาดภาพแรก
  // เดิมวาดภาพแรกทันที = compile shader ทั้งหมดรวดเดียวบนเธรดหลัก ภาพค้างครู่หนึ่งตรงกลางการสลับอัตโนมัติ
  // compile ดูเฉพาะของที่ visible จึงเปิดคราบไว้ชั่วครู่ระหว่างสั่ง แล้วปิดกลับทันที (ยังไม่ได้วาดจริง)
  // ฝั่ง BloodFlow รอ ready ก่อนสลับจากฉากสำรองมาเป็น 3D (ฉากสำรองไหลต่อระหว่างรอ)
  const warmed = [fat, beadMesh, capMesh, haloMesh], wasVis = warmed.map((m) => m.visible);
  warmed.forEach((m) => (m.visible = true));
  const compiling = renderer.compileAsync(scene, camera).catch(() => {});
  warmed.forEach((m, i) => (m.visible = wasVis[i]));
  const ready = compiling.then(() => { draw(0); });
  return {
    ready,
    setMode,
    pick,
    points,
    kick() { boost = 1; },
    start() { if (still || running) return; running = true; last = 0; raf = requestAnimationFrame(loop); },
    stop() { running = false; cancelAnimationFrame(raf); },
    dispose() { this.stop(); ro.disconnect(); renderer.dispose(); },
  };
}
