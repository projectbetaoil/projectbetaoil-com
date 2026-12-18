// กล่อง BETA OIL แบบ 3D จริง (Three.js) สำหรับฉาก "แกะดูข้างใน" (UnboxScene) แทนกล่อง CSS 6 แผ่นบนเครื่องที่แรงพอ
// รายละเอียดที่กล่อง CSS ทำไม่ได้:
//  - ขอบกล่องโค้งมนเล็กน้อยแบบรอยพับกระดาษ ลายพิมพ์วิ่งรอบขอบ รับแสงเป็นเส้นสว่างตอนหมุน
//  - กระดาษเคลือบกึ่งเงา + ตัวอักษร BETA OIL ชื่อน้ำมัน และหยดน้ำมันนูนเงา (spot UV) เห็นแสงวิ่งตามตอนหมุน
//  - ฝาข้างเปิดแล้วเห็นด้านในกล่องสีกระดาษ ขอบกระดาษขาว ลิ้นเสียบฝา และปีกกันฝุ่นสองข้างที่ดีดออก
//  - แผงยาเลื่อนออกจากในกล่องจริง (กล่องบังแผงถูกต้อง)
// ความลื่นบนมือถือ: ภาพผิวย่อเหลือ 1024 px บนมือถือ · คอมไพล์ shader และส่งภาพขึ้นการ์ดจอก่อนเลื่อนถึงฉาก
//  · วาดใหม่เฉพาะเมื่อท่ากล่องเปลี่ยน · ถ้าเฟรมช้าจะลดความละเอียดจอลงเอง · ไม่มีเงาแบบ shadow map (ใช้เงาพื้น CSS เดิม)
// พิกัด: หน่วยเป็น px เหมือน CSS (กล้องอยู่ห่าง 1500 px = perspective ของ .scene) ท่าทางรับจาก UnboxScene ตรงๆ
// ภาพผิว: public/images/design/box3d/ สร้างด้วย scripts/box3d_textures.py
// skill ที่ใช้: threejs-fundamentals, threejs-performance, threejs-shaders
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, BoxGeometry, PlaneGeometry, ShapeGeometry, Shape, Path,
  MeshPhysicalMaterial, MeshStandardMaterial, MeshBasicMaterial, DirectionalLight, HemisphereLight, PMREMGenerator,
  NeutralToneMapping, SRGBColorSpace, CanvasTexture, Texture, Color, DoubleSide, BackSide, Vector2,
  type Material,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { dprCap } from '@/lib/quality';

const DIR = '/images/design/box3d';
const PERSP = 1500;                          // ต้องตรงกับ perspective ของ .scene ใน UnboxScene
const HB = 1181 / 1654, DB = 190 / 1654;     // สัดส่วนกล่องจากไฟล์พิมพ์ (กว้าง 1)
const T = 0.0035;                            // ความหนากระดาษ (~0.35 มม. ที่กล่องกว้าง 100 มม.)

export interface HeroBoxPose {
  scale: number;    // scale(bsc) ของกล่อง
  rx: number;       // rotateX (องศา แบบ CSS)
  ry: number;       // rotateY (องศา แบบ CSS)
  open: number;     // ฝาข้างเปิด 0..1 (1 = 102°)
  slide: number;    // แผงเลื่อนออก 0..1
  inner: boolean;   // แสดงแผงในกล่อง
}

/** สตูดิโอจำลอง: กล่องไฟนุ่มๆ ให้ผิวเคลือบมีอะไรสะท้อน (สร้างครั้งเดียวเป็น env map ขนาดเล็ก) */
function studio() {
  const s = new Scene();
  const room = new Mesh(new BoxGeometry(100, 60, 100), new MeshBasicMaterial({ color: '#b3a88f', side: BackSide }));
  room.position.y = 20; s.add(room);
  const panel = (w: number, h: number, p: [number, number, number], k: number) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(1, 0.97, 0.9).multiplyScalar(k), side: DoubleSide }));
    m.position.set(...p); m.lookAt(0, 0, 0); s.add(m);
  };
  panel(90, 90, [0, 49, 0], 1.3); panel(40, 26, [-18, 40, 30], 4.5); panel(10, 44, [-46, 14, 14], 5);
  panel(10, 44, [46, 12, -10], 3.2); panel(36, 16, [8, 10, 48], 2.4); panel(36, 16, [0, 12, -48], 2);
  return s;
}

/** กระดาษด้านใน: สีขาวอมเทา มีเนื้อเยื่อกระดาษจางๆ (วาดด้วย canvas ไม่ต้องโหลดไฟล์) */
function boardTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d')!;
  x.fillStyle = '#ddd4c3'; x.fillRect(0, 0, 128, 128);
  let s = 3; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${r() < 0.5 ? '255,255,250' : '150,135,110'},${0.05 + r() * 0.08})`; x.fillRect(r() * 128, r() * 128, 1 + r() * 3, 1); }
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; return t;
}

const tick = () => new Promise<void>((ok) => setTimeout(ok, 0));   // คืนจังหวะให้เบราว์เซอร์วาดจอ 1 รอบ
/** รอจังหวะที่ผู้ใช้ไม่ได้เลื่อน/แตะจออยู่ (งานหนักครั้งเดียวจะได้ไม่ไปชนตอนเลื่อน) */
let lastInput = 0;
const inputs = new AbortController();
for (const n of ['scroll', 'touchmove', 'wheel', 'pointerdown']) addEventListener(n, () => (lastInput = performance.now()), { passive: true, capture: true, signal: inputs.signal });
// รอได้ไม่เกิน max ms แล้วทำต่อเลย (เดิมรอไม่จำกัด ถ้าผู้ใช้เลื่อนจอตลอด กล่อง 3D จะไม่ขึ้นสักที)
async function quiet(max = 700) {
  const t0 = performance.now();
  // ถ้าผู้ใช้ไม่ได้แตะ/เลื่อนอยู่ ทำต่อทันที (เดิมรอ requestIdleCallback ทุกขั้น ซึ่งตอนหน้ากำลังโหลดจะรอนานถึง 0.4 วิ/ขั้น)
  await tick();
  while (performance.now() - lastInput < 250 && performance.now() - t0 < max) await new Promise((r) => setTimeout(r, 50));
}

/** เครื่องนี้วาด 3D ได้ไหม: ดูแค่ว่ามี WebGL2 (ทุกเบราว์เซอร์หลักตั้งแต่ปี 2021 มีหมด ทั้ง iPhone, Android, คอม) */
// ตรวจครั้งเดียวแล้วจำไว้ และคืนตัววาดทดสอบทันที (เดิมเรียกหลายครั้ง = สร้างตัววาด 3D ทิ้งไว้หลายตัว เปลืองหน่วยความจำมือถือ)
let webgl2: boolean | undefined;
export function hasWebGL2() {
  if (webgl2 !== undefined) return webgl2;
  try {
    const c = document.createElement('canvas').getContext('webgl2');
    webgl2 = !!c;
    c?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch { webgl2 = false; }
  return webgl2;
}

export async function createHeroBox(host: HTMLElement, opts: { phone: boolean }) {
  const { phone } = opts;
  // เริ่มดาวน์โหลดรูปทันที (ขนานกับการเตรียมการ์ดจอ) ไม่ต้องรอทีละขั้น
  const sz = phone ? 1024 : 1654;
  const img = (name: string) => new Promise<HTMLImageElement>((ok, bad) => {
    const i = new Image(); i.decoding = 'async'; i.onload = () => i.decode().catch(() => {}).then(() => ok(i)); i.onerror = bad; i.src = `${DIR}/${name}`;
  });
  // แผงยา: ใช้ไฟล์ @3x ทุกจอ = ไฟล์เดียวกับเงาแวววาวของแผงในฉาก (UnboxScene) โหลดครั้งเดียวใช้ร่วมกัน (มือถือเดิมโหลด 2 ไฟล์ เปลือง ~70 KB)
  const imgs = Promise.all([`front-${sz}.webp`, 'left.webp', 'right.webp', 'top.webp', 'bottom.webp', 'front-n.webp', 'front-r.webp', '../unbox/blister-y@3x.webp'].map(img));
  // ด้านหลังเห็นตอนลากหมุนเท่านั้น: เริ่มโหลดหลังหน้าเว็บโหลดเสร็จ ไม่แย่งเน็ตกับรูปที่เห็นตอนเปิดหน้า (มือถือ ~116 KB)
  const backImg = new Promise<HTMLImageElement>((ok, bad) => {
    const go = () => img(`back-${sz}.webp`).then(ok, bad);
    document.readyState === 'complete' ? go() : addEventListener('load', go, { once: true });
  });
  backImg.catch(() => {});
  await quiet(400);
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.debug.checkShaderErrors = import.meta.env.DEV; // เว็บจริงไม่ต้องขอรายงาน shader (การขอรายงานบังคับให้รอ compile เสร็จบนเธรดหลัก = จอค้าง)
  // มือถือ 1.5x (เดิม 2x): ผืนภาพเต็มจอ + antialias พิกเซลที่ต้องวาดตอนเลื่อนลดลง ~44% กล่องยังคม (รูปผิวกล่อง 1024 px กว้างกว่าที่วาดจริงมาก)
  let dpr = dprCap(phone ? 1.5 : 1.75); // เครื่องระดับ mid ไม่เกิน 1.25x (src/lib/quality.ts)
  renderer.setPixelRatio(dpr);
  renderer.toneMapping = NeutralToneMapping;   // คงสีลายพิมพ์ให้ตรงไฟล์ (ACES ทำให้เหลืองเพี้ยน)
  renderer.toneMappingExposure = 1;
  renderer.outputColorSpace = SRGBColorSpace;
  const canvas = renderer.domElement;
  canvas.className = 'gl'; canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:absolute;pointer-events:none;visibility:hidden';

  const scene = new Scene();
  await quiet(400);
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(studio(), 0.03, 0.1, 100, { size: 128 }).texture;
  pmrem.dispose();
  scene.environmentIntensity = 0.95;
  const key = new DirectionalLight(0xfff3e0, 1.1); key.position.set(-2, 3, 4);   // ไฟหลักซ้ายบน: หน้ากล่องสว่าง สันข้างมืดลงนิดเป็นมิติ
  scene.add(key, new HemisphereLight(0xffffff, 0xcdbb94, 0.35));

  const camera = new PerspectiveCamera(30, 1, 10, 4000);
  camera.position.set(0, 0, PERSP);

  // ---------- ภาพผิว ----------
  // รูปโหลดด้วย <img> ธรรมดา (ใช้ได้ทุกเบราว์เซอร์ รวม Safari รุ่นเก่า) + ถอดรหัสล่วงหน้าแบบไม่บล็อกจอ
  const mk = (im: HTMLImageElement | HTMLCanvasElement, color = true) => {
    const t = new Texture(im as HTMLImageElement); t.needsUpdate = true;
    if (color) t.colorSpace = SRGBColorSpace;
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return t;
  };
  const L = await imgs;
  const [front, left, right, top, bottom] = L.slice(0, 5).map((i) => mk(i));
  const nrm = mk(L[5], false), rough = mk(L[6], false), blister = mk(L[7]);
  // ด้านหลัง: ใช้สีพื้นกล่องไปก่อน พอรูปมาแล้วค่อยใส่ (เปลี่ยนแค่รูป ไม่ต้องคอมไพล์ shader ใหม่ จึงไม่กระตุก)
  const ph = document.createElement('canvas'); ph.width = ph.height = 2;
  const px = ph.getContext('2d')!; px.fillStyle = '#d5c9a7'; px.fillRect(0, 0, 2, 2);
  const back = mk(ph);
  backImg.then((i) => { back.image = i; back.needsUpdate = true; lastKey = ''; }).catch(() => {});

  // ---------- วัสดุ ----------
  // กระดาษอาร์ตการ์ดเคลือบ: ผิวกึ่งด้าน + ชั้นเคลือบใสบางๆ (clearcoat) ให้มีแสงวาวเป็นแถบตอนหมุน
  const print = (map: Texture, extra: Partial<MeshPhysicalMaterial> = {}) => new MeshPhysicalMaterial({
    map, roughness: 0.36, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.2, specularIntensity: 0.6, envMapIntensity: 0.9, ...extra,
  });
  const frontMat = print(front, { roughness: 0.78, roughnessMap: rough, normalMap: nrm, normalScale: new Vector2(0.55, 0.55), clearcoatNormalMap: nrm, clearcoatNormalScale: new Vector2(0.35, 0.35) });
  const hole = new MeshBasicMaterial({ visible: false });
  const board = new MeshStandardMaterial({ map: boardTexture(), roughness: 0.92, metalness: 0, side: DoubleSide });
  const cut = new MeshStandardMaterial({ color: '#f4f0e6', roughness: 0.85 });   // ขอบกระดาษที่ตัด (สีขาว)
  const rightMat = print(right, { clearcoat: 0.45 });
  // ด้านขวา (ฝา): ตอนปิดใช้ผิวของตัวกล่องเอง (ขอบมนต่อเนื่อง ไม่มีขอบกระดาษโผล่) ตอนเปิดค่อยสลับเป็นฝาแยกชิ้นที่พับได้
  const mats: Material[] = [rightMat, print(left), print(top), print(bottom), frontMat, print(back)];

  // ---------- ตัวกล่อง ----------
  const rig = new Group();          // ทั้งหมดในหน่วย "ความกว้างกล่อง = 1" แล้วขยายเป็น px ตอน resize
  scene.add(rig);
  const shell = new Mesh(new RoundedBoxGeometry(1, HB, DB, 3, 0.0065), mats);
  // ด้านในกล่อง (มองเห็นตอนฝาเปิด)
  const innerShell = new Mesh(new BoxGeometry(1 - 2 * T, HB - 2 * T, DB - 2 * T), [hole, board, board, board, board, board]);
  innerShell.material = innerShell.material.map((m) => (m === hole ? hole : new MeshStandardMaterial({ map: (board.map as Texture), color: '#8f887c', roughness: 0.92, side: BackSide })));   // ด้านในกล่องแสงเข้าน้อย: มืดลง
  // ขอบปากกล่อง: แถบกระดาษขาวบางๆ รอบช่องเปิด
  const rimShape = new Shape().moveTo(-DB / 2, -HB / 2).lineTo(DB / 2, -HB / 2).lineTo(DB / 2, HB / 2).lineTo(-DB / 2, HB / 2).closePath();
  rimShape.holes.push(new Path().moveTo(-DB / 2 + T, -HB / 2 + T).lineTo(-DB / 2 + T, HB / 2 - T).lineTo(DB / 2 - T, HB / 2 - T).lineTo(DB / 2 - T, -HB / 2 + T).closePath());
  const rim = new Mesh(new ShapeGeometry(rimShape), cut);
  rim.rotation.y = Math.PI / 2; rim.position.x = 0.5 - 0.0015;
  rig.add(shell, innerShell, rim);

  // ฝาข้าง (บานพับที่ขอบหลัง) + ลิ้นเสียบที่ปลายฝา
  const flap = new Group();
  flap.position.set(0.5, 0, -DB / 2);
  const lid = new Mesh(new BoxGeometry(T, HB - 0.002, DB), [rightMat, new MeshStandardMaterial({ map: board.map, color: '#cfc8bb', roughness: 0.9 }), cut, cut, cut, cut]);
  lid.position.set(T / 2, 0, DB / 2);
  const tongueShape = new Shape();   // ลิ้นเสียบ ปลายมนแบบกล่องยาจริง
  const tw = HB * 0.78, tl = 0.085, cr = 0.03;   // ลิ้นแคบกว่าช่อง ไม่ชนปีกกันฝุ่น
  tongueShape.moveTo(-tw / 2, 0).lineTo(tw / 2, 0).lineTo(tw / 2, tl - cr).quadraticCurveTo(tw / 2, tl, tw / 2 - cr, tl)
    .lineTo(-tw / 2 + cr, tl).quadraticCurveTo(-tw / 2, tl, -tw / 2, tl - cr).closePath();
  const tongue = new Mesh(new ShapeGeometry(tongueShape, 6), board);
  // วางลิ้นที่ปลายฝา (z = DB) พับเข้าด้านในกล่อง (ไปทาง -x) ชิดผนังหน้า
  tongue.rotation.z = Math.PI / 2;
  // บานพับของลิ้นอยู่ที่ปลายฝา: ลิ้นงอตามจังหวะเปิด ไม่ให้ทะลุผนังหน้ากล่อง (ดู render())
  const tongueHinge = new Group();
  tongueHinge.position.set(0, 0, DB - 1.6 * T);
  tongueHinge.add(tongue);
  flap.add(lid, tongueHinge);
  rig.add(flap);

  // ปีกกันฝุ่นบน/ล่าง: ติดที่ขอบบน-ล่างของปากกล่อง ปกติพับปิดปากกล่องอยู่ใต้ฝา พอฝาเปิดจะดีดออกมานิดหน่อย
  const dustShape = new Shape().moveTo(-DB / 2 + 0.003, 0).lineTo(DB / 2 - 0.003, 0).lineTo(DB / 2 - 0.016, 0.07).lineTo(-DB / 2 + 0.026, 0.07).closePath();
  const dustGeo = new ShapeGeometry(dustShape);
  const dust = [1, -1].map((side) => {
    const g = new Group();
    g.position.set(0.5 - T, side * (HB / 2 - T), 0);            // บานพับ = ขอบบน/ล่างของปากกล่อง (แนวแกน z)
    const m = new Mesh(dustGeo, board);
    m.rotation.y = -Math.PI / 2; m.scale.y = -side;                // วางในระนาบปากกล่อง ชี้เข้าหากลาง
    g.add(m); rig.add(g); return { g, side };
  });

  // แผงยา (ภาพเดียวกับแผงที่ขึ้นต่อในฉาก) นอนตะแคงในกล่อง แล้วเลื่อนออกทางฝาข้าง
  const LEN = 0.8;
  const inner = new Mesh(new PlaneGeometry(LEN * 0.627, LEN), new MeshBasicMaterial({ map: blister, transparent: true, alphaTest: 0.02, toneMapped: false }));
  inner.rotation.z = -Math.PI / 2;
  inner.renderOrder = 1;
  rig.add(inner);

  host.prepend(canvas);

  // ---------- จัดขนาด ----------
  let W = 1, lastKey = '', size = [0, 0];
  function resize(_sw: number, sh: number, boxW: number) {
    W = boxW;
    // ผืนวาดเล็กเท่าที่กล่อง+แผงต้องใช้ จุดกึ่งกลาง = จุดกึ่งกลางกล่อง ให้มุมมองตรงกับ CSS เดิม
    // กว้างพอให้แผงที่เลื่อนออกสุดไม่ถูกตัด (มือถือกล่องย่อเหลือ 54% ตอนแผงเลื่อน จึงใช้ผืนแคบกว่า) และกว้างเกินจอได้ (ส่วนเกินจอถูกซ่อนเอง)
    const vw = Math.round(boxW * (phone ? 1.9 : 2.9)), vh = Math.round(Math.min(sh, boxW * 1.45));
    lastKey = '';
    // แถบที่อยู่ของมือถือยืด/หดตอนเลื่อนทำให้เกิด resize บ่อย: ขนาดเท่าเดิมไม่ต้องสร้างผืนวาดใหม่ (สร้างใหม่ = กระตุก)
    if (vw === size[0] && vh === size[1]) return;
    size = [vw, vh];
    renderer.setSize(vw, vh, false);
    canvas.style.width = `${vw}px`; canvas.style.height = `${vh}px`;
    canvas.style.left = `${-vw / 2}px`; canvas.style.top = `${-vh / 2}px`;
    camera.fov = 2 * Math.atan(vh / 2 / PERSP) * 180 / Math.PI;   // ความสูงภาพที่ระยะ 1500 px = vh px พอดี
    camera.aspect = vw / vh; camera.updateProjectionMatrix();
  }

  // ---------- ปรับความละเอียดเองถ้าเครื่องวาดไม่ทัน ----------
  let slow = 0, lastT = 0;
  function watch(now: number) {
    if (lastT && now - lastT < 100) { // นับเฉพาะเฟรมต่อเนื่อง
      slow = (now - lastT > 28) ? slow + 1 : Math.max(0, slow - 2);
      // ช้าต่อเนื่องจริงๆ (เกิน 40 เฟรม) ค่อยลดความละเอียดทีละขั้น ไม่ถอยกลับไปกล่องแบน กล่อง 3D ต้องขึ้นทุกครั้ง
      if (slow > 40 && dpr > 1) { dpr = Math.max(1, dpr - 0.25); renderer.setPixelRatio(dpr); slow = 0; lastKey = ''; }
    }
    lastT = now;
  }

  const D2R = Math.PI / 180;
  function render(p: HeroBoxPose) {
    const key = `${p.scale.toFixed(4)}|${p.rx.toFixed(2)}|${p.ry.toFixed(2)}|${p.open.toFixed(4)}|${p.slide.toFixed(4)}|${+p.inner}|${W}`;
    watch(performance.now());
    if (key === lastKey) return;
    lastKey = key;
    rig.scale.setScalar(W * p.scale);
    rig.rotation.set(-p.rx * D2R, p.ry * D2R, 0, 'XYZ');   // CSS rotateX(a) rotateY(b): แกน y ของ CSS ชี้ลง จึงกลับเครื่องหมาย X
    const th = p.open * 102;
    flap.rotation.y = th * D2R;
    // ลิ้นเสียบ: ช่วงแรกลิ้นยังค้างในกล่อง ค่อยๆ ไถลออกขนานผนัง (ไม่ทะลุผนังหน้า) พ้นปากกล่องแล้วค่อยกางเกือบตรง
    const tu = Math.min(1, Math.max(0, (th - 56) / 46));
    tongueHinge.rotation.y = (th <= 56 ? -th : -56 + (70 + 56) * tu * tu * (3 - 2 * tu)) * D2R;
    const opened = p.open > 0.002;
    mats[0] = opened ? hole : rightMat;
    flap.visible = rim.visible = innerShell.visible = opened || p.inner;
    for (const { g } of dust) g.visible = opened;
    // ปีกกันฝุ่นดีดออกหลังฝาพ้นแนวหลังกล่องแล้ว (ฝาเกิน 90°) ไม่ให้ปีกชนฝา
    const so = Math.min(1, Math.max(0, (p.open - 0.88) / 0.12)), sp = so * so * (3 - 2 * so);
    for (const { g, side } of dust) g.rotation.z = side * sp * 0.62;   // ดีดออก ~35°
    inner.visible = p.inner;
    inner.position.x = (0.5 + LEN / 2 - 0.012) * p.slide;
    renderer.render(scene, camera);
  }

  // เตรียมล่วงหน้า: คอมไพล์ shader แบบไม่บล็อก แล้วส่งภาพขึ้นการ์ดจอทีละไฟล์ตอนเครื่องว่าง (กันกระตุกตอนเลื่อนถึงฉาก)
  resize(400, 400, 200);
  await quiet(400);
  await renderer.compileAsync(scene, camera);
  const all = [front, nrm, rough, left, right, top, bottom, blister, back];
  await quiet(150);
  for (const t of all) renderer.initTexture(t);   // รูปบนมือถือรวมเล็กมาก ส่งขึ้นการ์ดจอรวดเดียวได้

  inputs.abort();
  // การ์ดจอถูกยึดคืน (เช่น iPhone สลับแอปไปนาน): โชว์กล่องแบนชั่วคราว พอได้คืนก็ส่งภาพขึ้นใหม่แล้วกลับมาเป็น 3D
  let lost = false, onLost: (() => void) | null = null, onBack: (() => void) | null = null;
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; onLost?.(); });
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false; lastKey = '';
    for (const t of all) t.needsUpdate = true;
    onBack?.();
  });

  return {
    canvas,
    resize,
    render,
    get lost() { return lost; },
    onContextLost(fn: () => void) { onLost = fn; },
    onContextRestored(fn: () => void) { onBack = fn; },
    show(v: boolean) { canvas.style.visibility = v ? 'visible' : 'hidden'; },
    destroy() {
      canvas.remove();
      scene.traverse((o) => { const m = o as Mesh; if (m.isMesh) { m.geometry.dispose(); (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => x.dispose()); } });
      [front, back, left, right, top, bottom, nrm, rough, blister].forEach((t) => { t.dispose(); });
      scene.environment?.dispose(); renderer.dispose();
    },
  };
}
