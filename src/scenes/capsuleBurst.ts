// ช็อต "เม็ดซอฟต์เจลแตก น้ำมันพุ่ง" แบบภาพโฆษณา (Three.js) สำหรับฉาก "แกะดูข้างใน" (UnboxScene) แทนรูป PNG 4 ชิ้นบนเครื่องที่แรงพอ
// สิ่งที่รูปแบนทำไม่ได้:
//  - เม็ดเป็นวัตถุ 3D จริง ทรงและสีตามเม็ดจริง (เหลืองไข่แดงนวล ผิวเจลเงา มีตะเข็บรอบเม็ด) ขอบเรืองนวลแบบแสงทะลุเจล แสงวาววิ่งผ่านเม็ดตอนยกขึ้น
//  - เม็ดแตกตามรอยฉีกหยักๆ เปลือกสองซีกหมุนกลางอากาศ เห็นด้านในเปลือกที่เปียกน้ำมัน
//  - น้ำมันพุ่งเป็นสายของเหลวจริง (ปลายสายเป็นหยดกลมกำลังจะหลุด) แล้วขาดเป็นหยด ยืดตามทิศที่พุ่ง ตกตามแรงโน้มถ่วง
//  - แสงวาบอุ่นๆ ตอนเม็ดแตก
// ความลื่นบนมือถือ: ทุกอย่างคำนวณบนการ์ดจอ (CPU ส่งแค่ตัวเลขไม่กี่ตัวต่อเฟรม) · draw call ~8 · ไม่มี shadow / post-process
//  · คอมไพล์ shader ก่อนเลื่อนถึงฉาก · ถ้าเฟรมช้าลดความละเอียดเอง ยังช้าอีกกลับไปใช้รูปเดิม
// พิกัด: หน่วย = px แบบ CSS · จุด (0,0) = จุดกึ่งกลางของ .o ใน UnboxScene (กลางจอ ลงมา 4%) · แกน y ของท่าที่รับมาชี้ลงแบบ CSS
// skill ที่ใช้: threejs-fundamentals, threejs-shaders, threejs-performance
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, InstancedMesh, BufferGeometry, BufferAttribute, InstancedBufferAttribute,
  CylinderGeometry, IcosahedronGeometry, MeshStandardMaterial, MeshBasicMaterial, SpriteMaterial, Sprite,
  DirectionalLight, HemisphereLight, NeutralToneMapping, SRGBColorSpace, CanvasTexture, Color, Matrix4,
  BackSide, DoubleSide, Euler, type WebGLProgramParametersWithUniforms,
} from 'three';
import { dprCap } from '@/lib/quality';

const PERSP = 1500;
// สัดส่วนเม็ดจริง (โมเดลเม็ดจากทีมดีไซน์ ที่วัดจากรูปเม็ดจริง): ยาว 14.4 กว้าง 9.9 หนา 9.1 มม. ทรงรีเรียบ
// ยาวเม็ด 0.95 ของความกว้างรูป (รูปเม็ด 380×238 มีขอบว่างซ้ายขวานิดหน่อย)
const AX = 0.475, AY = AX * 9.9 / 14.4, AZ = AX * 9.1 / 14.4;
const GEL = '#e6b44a';          // เหลืองไข่แดงนวลๆ แบบเม็ดจริง (ไม่ใช่ส้มสด)

export interface BurstPose {
  t: number;                    // เวลา ms (ให้ของเหลวกระเพื่อม)
  vh: number;
  cap: [number, number, number, number, number];   // x, y, ความยาวเม็ด px, หมุน (องศา CSS), ความทึบ
  lift: number;                 // 0..1 ช่วงหยิบเม็ดขึ้น (แสงวาววิ่งผ่าน + เม็ดเอียงโชว์ความหนา)
  halves: [number, number, number, number, number][];  // ซีกซ้าย/ขวา: x, y (จุดกลางซีก), scale, หมุน (องศา CSS), ความทึบ
  open: number;                 // 0..1 เปลือกแยก
  big: number;                  // ความยาวเม็ดตอนอยู่กลางจอ px
  sp: number;                   // 0..1 น้ำมันพุ่ง
  go: number;                   // 0..1 หยดน้ำมันกระจาย
  reach: number;                // ระยะหยดไกลสุด px
  dark: number;                 // 0..1 ฉากหลังมืด (ช่วงช็อตโฆษณา)
}

/** ซีกเปลือก: ทรงรีจากขั้วถึงรอยฉีกหยัก (รอยเดียวกันทั้งสองซีก ประกบกันสนิทก่อนแตก) · normal คำนวณจากทรงรีตรงๆ ไม่มีรอยต่อ */
const jag = (f: number) => 0.06 * Math.sin(7 * f + 0.3) + 0.035 * Math.sin(13 * f + 1.1) + 0.02 * Math.sin(29 * f + 2.3) + 0.012 * Math.sin(53 * f);
function shell(side: -1 | 1, NU = 28, NF = 72) {
  const pos: number[] = [], nrm: number[] = [], idx: number[] = [];
  const edge: number[] = [];
  for (let i = 0; i <= NU; i++) for (let j = 0; j <= NF; j++) {
    const f = j / NF * Math.PI * 2, s = i / NU;
    const cut = Math.acos(Math.max(-0.95, Math.min(0.95, jag(f) * 0.6)));   // มุมของรอยฉีก (รอบกลางเม็ด)
    const a = side < 0 ? Math.PI - s * (Math.PI - cut) : s * cut;
    const r = Math.sin(a), x = Math.cos(a) * AX, y = r * Math.cos(f) * AY, z = r * Math.sin(f) * AZ;
    pos.push(x, y, z);
    const nx = x / (AX * AX), ny = y / (AY * AY), nz = z / (AZ * AZ), l = Math.hypot(nx, ny, nz) || 1;
    nrm.push(nx / l, ny / l, nz / l);
    if (i === NU) edge.push(x, y, z);
  }
  const row = NF + 1;
  for (let i = 0; i < NU; i++) for (let j = 0; j < NF; j++) {
    const a = i * row + j, b = a + row;
    if (side < 0) idx.push(a, a + 1, b, b, a + 1, b + 1); else idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(nrm), 3));
  g.setIndex(idx);
  // ขอบเปลือก (ความหนาเจล): แถบเชื่อมขอบนอกกับขอบในที่ย่อ 0.93
  const K = 0.93, bp: number[] = [], bn: number[] = [], bi: number[] = [];
  for (let j = 0; j <= NF; j++) {
    const x = edge[j * 3], y = edge[j * 3 + 1], z = edge[j * 3 + 2];
    bp.push(x, y, z, x * K, y * K, z * K);
    bn.push(-side, 0, 0, -side, 0, 0);
  }
  for (let j = 0; j < NF; j++) { const a = j * 2; bi.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const band = new BufferGeometry();
  band.setAttribute('position', new BufferAttribute(new Float32Array(bp), 3));
  band.setAttribute('normal', new BufferAttribute(new Float32Array(bn), 3));
  band.setIndex(bi);
  return { g, band, K };
}

/** แสงเรืองแบบแสงทะลุเจล/น้ำมัน: ขอบสว่างอมส้ม (rim) + เนื้อในเรืองนิดๆ · ใส่เพิ่มใน shader ของ MeshStandardMaterial */
// แสงสะท้อนซอฟต์บ็อกซ์คำนวณในสูตรตรงๆ (ไม่ใช้ภาพแสงสะท้อน PMREM: บน iPhone ภาพนั้นทำให้ผิวมีจุดเขียว) · uRot หมุนแสงให้วาววิ่งผ่านผิว
const ROT = { value: 0 };
function glow(m: MeshStandardMaterial, rim: string, core: string, kRim: number, kCore: number, coreFacing = false, refl = 1) {
  const u = { uRim: { value: new Color(rim).multiplyScalar(kRim) }, uCore: { value: new Color(core).multiplyScalar(kCore) }, uRot: ROT, uRefl: { value: refl } };
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh: WebGLProgramParametersWithUniforms, r) => {
    prev?.call(m, sh, r);
    Object.assign(sh.uniforms, u);
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform vec3 uRim; uniform vec3 uCore; uniform float uRot; uniform float uRefl;\nvoid main() {')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float nv = clamp(abs(dot(normal, normalize(vViewPosition))), 0., 1.);
        totalEmissiveRadiance += uRim * pow(1. - nv, 2.6) + uCore * ${coreFacing ? 'pow(nv, 2.4)' : '(0.35 + 0.65 * nv)'};
        vec3 rf = reflect(-normalize(vViewPosition), normal);
        float cr = cos(uRot), sr = sin(uRot); rf.xz = vec2(cr * rf.x - sr * rf.z, sr * rf.x + cr * rf.z);
        float sbTop = smoothstep(0.82, 0.9, rf.y) * (1. - smoothstep(0.3, 0.45, abs(rf.x + 0.1)));   // ซอฟต์บ็อกซ์บน: เส้นแสงยาวคม
        float sbL = smoothstep(0.86, 0.93, -rf.x) * (1. - smoothstep(0.12, 0.3, abs(rf.y - 0.15)));   // แถบไฟซ้าย
        float sbR = smoothstep(0.9, 0.97, rf.x) * (1. - smoothstep(0.12, 0.3, abs(rf.y)));            // แถบไฟขวา อุ่น
        float fr = 0.25 + 0.75 * pow(1. - nv, 3.);
        totalEmissiveRadiance += uRefl * fr * (vec3(1., 0.97, 0.9) * (sbTop * 2.2 + sbL * 1.8) + vec3(1., 0.75, 0.4) * sbR * 1.4);`)
      // กันจุดสีเพี้ยน (เขียว) บน iPhone: พิกเซลที่คำนวณแสงพัง (NaN/อนันต์ ที่ขอบมุมเฉียง) ให้ใช้สีเนื้อวัสดุแทน · และสีไม่เกินค่าความทึบ (ผืนวาดแบบโปร่งใส)
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
        if (any(isnan(gl_FragColor)) || any(isinf(gl_FragColor))) gl_FragColor = vec4(diffuseColor.rgb * diffuseColor.a, diffuseColor.a);
        gl_FragColor = clamp(gl_FragColor, 0., 1.);
        gl_FragColor.rgb = min(gl_FragColor.rgb, vec3(gl_FragColor.a));`);
  };
  return m;
}

/** ผิวเม็ดจริง: ตะเข็บเส้นเล็กรอบเม็ด (ระนาบ z = 0 ที่แบ่งความหนา) + ลายเจลขุ่นจางๆ · คำนวณใน shader ไม่ต้องใช้รูป */
function gelSkin(m: MeshStandardMaterial) {
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    prev.call(m, sh, r);
    sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying vec3 vObj;\nvoid main() {')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj = position;');
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'varying vec3 vObj;\nvoid main() {')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float mb = sin(vObj.x * 31. + sin(vObj.y * 23.) * 1.7) * sin(vObj.y * 27. + vObj.z * 19.) + 0.5 * sin(vObj.z * 41. - vObj.x * 17.);
        diffuseColor.rgb *= 1. + 0.045 * mb;
        float sz = abs(vObj.z) / ${AZ.toFixed(4)};
        float seam = 1. - smoothstep(0.018, 0.045, sz);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.98, 0.86, 0.55), seam * 0.55);
        diffuseColor.rgb *= 1. - 0.22 * (smoothstep(0.045, 0.06, sz) - smoothstep(0.06, 0.11, sz));`);
  };
  m.customProgramCacheKey = () => 'gelskin';
  return m;
}

/** ต่อโค้ด vertex: แทนที่ objectNormal/transformed ด้วยผลของฟังก์ชัน shape() */
function deform(m: MeshStandardMaterial, uniforms: Record<string, { value: unknown }>, head: string, body: string) {
  const prev = m.onBeforeCompile;   // ต่อจาก glow() ไม่ทับ
  m.onBeforeCompile = (sh, r) => {
    prev.call(m, sh, r);
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader.replace('void main() {', `${head}\nvoid main() {`)
      .replace('#include <beginnormal_vertex>', `vec3 objectNormal; vec3 dPos;\n${body}`)
      .replace('#include <begin_vertex>', 'vec3 transformed = dPos;');
  };
  m.customProgramCacheKey = () => head.length + ':' + body.length;
  return m;
}

const idle = () => new Promise<void>((ok) => ('requestIdleCallback' in window ? requestIdleCallback(() => ok(), { timeout: 400 }) : setTimeout(ok, 30)));
let lastInput = 0;
async function quiet() {
  for (let i = 0; i < 12; i++) { await idle(); if (performance.now() - lastInput > 350) return; await new Promise((r) => setTimeout(r, 120)); }
}

export async function createCapsuleBurst(host: HTMLElement, opts: { phone: boolean }) {
  const { phone } = opts;
  const inputs = new AbortController();
  for (const n of ['scroll', 'touchmove', 'wheel', 'pointerdown']) addEventListener(n, () => (lastInput = performance.now()), { passive: true, capture: true, signal: inputs.signal });
  await quiet();
  // ตารางตั้งค่าตามเครื่อง (ที่เดียว): มือถือจอละเอียดสูงอยู่แล้ว ปิด MSAA แล้วใช้ 1.5x (ขอบเนียนพอ งานการ์ดจอลดลงมาก)
  const Q = phone ? { aa: devicePixelRatio < 1.5, dpr: 1.5, minDpr: 1.25 } : { aa: true, dpr: 1.5, minDpr: 1 };
  const renderer = new WebGLRenderer({ antialias: Q.aa, alpha: true, powerPreference: 'high-performance' });
  renderer.debug.checkShaderErrors = import.meta.env.DEV; // เว็บจริงไม่ต้องขอรายงาน shader (การขอรายงานบังคับให้รอ compile เสร็จบนเธรดหลัก = จอค้าง)
  let dpr = dprCap(Q.dpr);
  const minDpr = Math.min(dpr, Q.minDpr);
  renderer.setPixelRatio(dpr);
  renderer.toneMapping = NeutralToneMapping;     // สีเม็ดตรงกับเม็ดในแผง
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = SRGBColorSpace;
  const canvas = renderer.domElement;
  canvas.className = 'gl-burst'; canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;visibility:hidden;z-index:6';

  const scene = new Scene();
  await quiet();
  const key = new DirectionalLight(0xfff0d8, 1.5); key.position.set(-2, 3, 3);       // ไฟหลักซ้ายบน
  const back = new DirectionalLight(0xffa22a, 2.2); back.position.set(1.5, 1, -2.5); // ไฟหลังขวา: ขอบทองเรือง
  scene.add(key, back, new HemisphereLight(0xfff2dc, 0x5a3408, 0.9));

  const camera = new PerspectiveCamera(30, 1, 10, 5000);
  camera.position.set(0, 0, PERSP);
  const root = new Group(); scene.add(root);

  // ---------- เม็ดซอฟต์เจล ----------
  // เจลขุ่นเงาแบบเม็ดจริง: ขอบเรืองเหลืองนวลจางๆ (แสงทะลุเจล) ไม่ใช่ส้มจัด
  const gelMat = gelSkin(glow(new MeshStandardMaterial({
    color: GEL, roughness: 0.22, metalness: 0,
  }), '#ffd98a', '#a07818', 0.55, 0.22, false, 0.85));
  const wetMat = glow(new MeshStandardMaterial({   // ด้านในเปลือก: เปียกน้ำมัน มืดกว่า เงากว่า
    color: '#9a6a0c', roughness: 0.05, side: BackSide,
  }), '#ffd060', '#6a4a00', 0.6, 0.22, false, 1);
  const edgeMat = glow(new MeshStandardMaterial({ color: '#ecc768', roughness: 0.3, emissive: '#a87a10', emissiveIntensity: 0.45, side: DoubleSide }), '#000000', '#000000', 0, 0, false, 0.4);
  const halves = ([-1, 1] as const).map((side) => {
    const { g, band, K } = shell(side);
    const pivot = new Group(), spin = new Group();   // pivot = ตำแหน่ง/หมุนแบบ CSS · spin = หมุน 3D ของซีก (เปิดให้เห็นด้านใน)
    const outer = new Mesh(g, gelMat), inner = new Mesh(g, wetMat), rim = new Mesh(band, edgeMat);
    inner.scale.setScalar(K);
    spin.add(outer, inner, rim); pivot.add(spin); root.add(pivot);
    return { side, pivot, spin, inner, rim };
  });

  // ---------- น้ำมัน ----------
  const oilMat = () => glow(new MeshStandardMaterial({
    color: '#4a1e00', roughness: 0.02, metalness: 0,
    transparent: true, opacity: 0.88,
  }), '#c25a00', '#ffb000', 0.45, 1.25, true, 1.1);   // กลางสายน้ำมันสว่างทอง (แสงทะลุ) ขอบเข้ม+เงาสะท้อน = น้ำมันจริงย้อนแสง
  const U = {
    uT: { value: 0 }, uR: { value: 300 }, uSp: { value: 0 }, uGo: { value: 0 }, uReach: { value: 300 }, uG: { value: 300 }, uW: { value: 20 },
  };

  // สายน้ำมัน: ทรงกระบอกดัดตามเส้นโค้ง (quadratic bezier) ใน shader · ปลายสายพองเป็นหยด · ช่วงท้ายสายขาดจากกลาง บางลงแล้วหาย
  const NT = phone ? 8 : 10;
  const tube = new CylinderGeometry(1, 1, 1, phone ? 10 : 14, phone ? 28 : 40, true);
  const tB: number[] = [], tC: number[] = [], tK: number[] = [];
  for (let i = 0; i < NT; i++) {
    const a = (i / NT) * Math.PI * 2 + 0.3 * Math.sin(i * 7.1), len = 0.5 + 0.22 * Math.abs(Math.sin(i * 3.7)), z = Math.sin(i * 5.3) * 0.3;
    const cx = Math.cos(a), cy = Math.sin(a) * 0.85, bend = (i % 2 ? 1 : -1) * 0.32;   // สายโค้งแบบน้ำมันพุ่ง ไม่ใช่เส้นตรง
    tB.push(cx * len * 0.5 - cy * bend * len, cy * len * 0.5 + cx * bend * len + 0.08, z * 0.5);
    tC.push(cx * len, cy * len - 0.12 * len, z);
    tK.push(0.075 + 0.035 * Math.abs(Math.sin(i * 2.9)), 0.08 * Math.abs(Math.sin(i * 1.7)), 1, i * 1.37);
  }
  tube.setAttribute('aB', new InstancedBufferAttribute(new Float32Array(tB), 3));
  tube.setAttribute('aC', new InstancedBufferAttribute(new Float32Array(tC), 3));
  tube.setAttribute('aK', new InstancedBufferAttribute(new Float32Array(tK), 4));
  const tubeMat = deform(oilMat(), U, /* glsl */`
    attribute vec3 aB; attribute vec3 aC; attribute vec4 aK;
    uniform float uT; uniform float uR; uniform float uSp;`, /* glsl */`
    float g = clamp((uSp - aK.y) / (0.62 - aK.y), 0., 1.);
    float tip = 1. - pow(1. - g, 2.2);
    float brk = smoothstep(0.35, 0.8, uSp);                   // สายขาดจากกลาง
    float tail = brk * tip * 0.92;
    float s = position.y + 0.5;
    float u = mix(tail, tip, s);
    vec3 P = 2. * (1. - u) * u * aB + u * u * aC;
    vec3 T = normalize(2. * (1. - u) * aB + 2. * u * (aC - aB) + vec3(1e-4));
    vec3 ref = abs(T.z) < 0.92 ? vec3(0., 0., 1.) : vec3(0., 1., 0.);
    vec3 N = normalize(cross(T, ref)); vec3 Bn = cross(T, N);
    float th = atan(position.z, position.x);
    vec3 d = cos(th) * N - sin(th) * Bn;
    float c1 = s > 0.86 ? sqrt(max(0., 1. - pow((s - 0.86) / 0.14, 2.))) : 1.;
    float c0 = s < 0.1 ? mix(1., sqrt(max(0., 1. - pow((0.1 - s) / 0.1, 2.))), brk > 0.01 ? 1. : 0.) : 1.;
    float prof = mix(1.0, 0.3, smoothstep(0., 0.7, s)) * (1. + 0.75 * smoothstep(0.62, 0.93, s));
    float wob = 1. + 0.12 * sin(uT * 0.006 + s * 9. + aK.w);
    float r = aK.x * prof * c0 * c1 * wob * smoothstep(0., 0.08, g) * (1. - smoothstep(0.4, 0.9, brk) * 0.8) * (1. - smoothstep(0.55, 0.8, uSp));
    objectNormal = d;
    dPos = (P + d * r) * uR;`);
  const tubes = new InstancedMesh(tube, tubeMat, NT);
  for (let i = 0; i < NT; i++) tubes.setMatrixAt(i, new Matrix4());
  tubes.frustumCulled = false;

  // ก้อนน้ำมันที่ปลิ้นออกจากรอยแตก (ก่อนแตกเป็นสาย) · ผิวกระเพื่อม
  const core = new Mesh(new IcosahedronGeometry(1, phone ? 4 : 5), deform(oilMat(), U, /* glsl */`uniform float uT;`, /* glsl */`
    vec3 q = position;
    float w = 0.09 * sin(4.1 * q.x + uT * 0.004) * sin(3.7 * q.y - uT * 0.0033) + 0.05 * sin(6.3 * q.z + q.x * 2. + uT * 0.005);
    objectNormal = normal;
    dPos = q * (1. + w);`));
  core.frustumCulled = false;

  // หยดน้ำมัน: ยืดตามทิศที่พุ่ง (แบบภาพ slow motion) แล้วกลมขึ้นตอนช้าลง ตกตามแรงโน้มถ่วง
  const ND = phone ? 30 : 48;
  const dg = new IcosahedronGeometry(1, 2);
  const dD: number[] = [], dK: number[] = [];
  const rnd = (i: number) => { const x = Math.sin(i * 91.7) * 43758.5; return x - Math.floor(x); };
  for (let i = 0; i < ND; i++) {
    const a = rnd(i) * Math.PI * 2, e = (rnd(i + 3) - 0.5) * 1.2;
    dD.push(Math.cos(a) * Math.cos(e), Math.sin(a) * Math.cos(e) * 0.85 + 0.12, Math.sin(e) * 0.6);
    dK.push(0.35 + rnd(i + 50) * 0.75, 0.25 + Math.pow(rnd(i + 99), 2) * 1.0, rnd(i + 7) * 0.22, rnd(i + 11) * 6.28);
  }
  dg.setAttribute('aD', new InstancedBufferAttribute(new Float32Array(dD), 3));
  dg.setAttribute('aK', new InstancedBufferAttribute(new Float32Array(dK), 4));
  const drops = new InstancedMesh(dg, deform(oilMat(), U, /* glsl */`
    attribute vec3 aD; attribute vec4 aK; uniform float uGo; uniform float uReach; uniform float uG; uniform float uW;`, /* glsl */`
    float g = clamp((uGo - aK.z) / (1. - aK.z), 0., 1.);
    float e = 1. - pow(1. - g, 2.4);
    vec3 C = aD * uReach * aK.x * e + vec3(0., -1., 0.) * uG * g * g * (0.6 + aK.x * 0.5);
    vec3 V = aD * uReach * aK.x * 2.4 * pow(1. - g, 1.4) + vec3(0., -1., 0.) * uG * 2. * g;
    float sp = length(V); vec3 vd = V / max(sp, 1e-3);
    float size = uW * aK.y * smoothstep(0., 0.06, g) * (1. - smoothstep(0.5, 0.95, g));
    vec3 p = position * size;
    float st = 0.7 * clamp(sp / uReach, 0., 1.2);
    p += vd * dot(p, vd) * st;
    objectNormal = normalize(normal - vd * dot(normal, vd) * st / (1. + st));
    dPos = C + p;`), ND);
  for (let i = 0; i < ND; i++) drops.setMatrixAt(i, new Matrix4());
  drops.frustumCulled = false;
  root.add(core, tubes, drops);

  // แสงวาบอุ่นตอนแตก + แสงหลังเม็ด: ผสมแบบปกติ (ไม่ใช้แบบบวกแสง) เพราะผืนวาดโปร่งใส แบบบวกแสงทำให้ iPhone แสดงจุดเขียวรอบเม็ด
  const halo = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!;
    const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,226,150,1)'); gr.addColorStop(0.25, 'rgba(255,170,40,.55)'); gr.addColorStop(0.6, 'rgba(230,110,10,.14)'); gr.addColorStop(1, 'rgba(200,90,0,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; return t;
  })();
  const flash = new Sprite(new SpriteMaterial({ map: halo, depthWrite: false, depthTest: false, toneMapped: false, transparent: true }));
  const backGlow = new Sprite(new SpriteMaterial({ map: halo, depthWrite: false, depthTest: false, toneMapped: false, transparent: true }));
  backGlow.renderOrder = -1; flash.renderOrder = 10; flash.position.z = 200;
  root.add(backGlow, flash);

  host.append(canvas);

  // ---------- ขนาด ----------
  let size = [0, 0];
  function resize(vw: number, vh: number) {
    vw = Math.round(vw); vh = Math.round(vh);
    if (vw === size[0] && vh === size[1]) return;   // แถบที่อยู่มือถือยืด/หด: ขนาดเท่าเดิมไม่ต้องสร้างใหม่
    size = [vw, vh];
    renderer.setSize(vw, vh, false);
    canvas.style.width = `${vw}px`; canvas.style.height = `${vh}px`;
    camera.fov = 2 * Math.atan(vh / 2 / PERSP) * 180 / Math.PI;
    camera.aspect = vw / vh; camera.updateProjectionMatrix();
    root.position.y = -vh * 0.04;   // .o อยู่ที่ top 54%
  }

  // ---------- ลดความละเอียดเองถ้าเครื่องวาดไม่ทัน ----------
  let slow = 0, lastT = 0, warm = 60;
  function watch(now: number) {
    if ((window as { __glKeep?: boolean }).__glKeep) return;   // ใช้ตอนทดสอบในเบราว์เซอร์ที่ไม่มีการ์ดจอ
    if (lastT && now - lastT < 100) {
      slow = now - lastT > 26 ? slow + 1 : Math.max(0, slow - 1);
      // ช้า = ลดความละเอียดลงทีละขั้น (ไม่ถอยกลับไปใช้รูป ให้เห็น 3D เสมอเหมือนกล่อง)
      if (warm > 0) { warm--; slow = 0; }   // ช่วงแรกหลังโผล่ (ส่งภาพขึ้นการ์ดจอ) ไม่นับ
      else if (slow > 18 && dpr > minDpr) { dpr = Math.max(minDpr, dpr - 0.25); renderer.setPixelRatio(dpr); slow = 0; }   // ไม่ต่ำกว่า 1.25x (ต่ำกว่านี้ขอบเม็ดเป็นขั้นบันไดบนจอมือถือ)
    }
    lastT = now;
  }

  const D2R = Math.PI / 180, eu = new Euler();
  const sm = (a: number, b: number, v: number) => { const x = Math.max(0, Math.min(1, (v - a) / (b - a))); return x * x * (3 - 2 * x); };
  // วาดใหม่เมื่อท่าเปลี่ยน (ผู้ใช้เลื่อน) · ถ้านิ่งอยู่ วาดแค่ ~20 ครั้ง/วิ ให้ของเหลวยังกระเพื่อม (ประหยัดแบต/การ์ดจอ)
  let lastKey = '', lastDraw = 0;
  function render(p: BurstPose) {
    const now = performance.now();
    const key = `${p.cap.map((v) => v.toFixed(1))}|${p.lift.toFixed(4)}|${p.open.toFixed(4)}|${p.sp.toFixed(4)}|${p.go.toFixed(4)}|${p.dark.toFixed(3)}|${size}`;
    const idleDraw = key === lastKey;
    if (idleDraw && now - lastDraw < 50) return;
    lastKey = key; lastDraw = now;
    if (idleDraw) lastT = 0; else watch(now);   // วัดความเร็วเฉพาะตอนเลื่อน (เฟรมช่วงนิ่งเว้นห่างตั้งใจ)
    const [cx, cy, cl, crot, co] = p.cap;
    const cracked = p.open > 0.0005 || p.sp > 0.001;
    // เม็ดเต็ม = สองซีกประกบกัน (ตอนยังไม่แตก) · ซีกในซ่อนไว้ประหยัดแรง
    halves.forEach(({ side, pivot, spin, inner, rim }, i) => {
      if (!cracked) {
        pivot.visible = co > 0.01;
        pivot.position.set(cx, -cy, 0);
        pivot.rotation.set(0, 0, -crot * D2R);
        pivot.scale.setScalar(cl);
        // ยกเม็ดขึ้น: เอียงโชว์ความหนา + หมุนช้าๆ ให้แสงวิ่งผ่านผิว (จบที่มุมสามส่วนสี่)
        const sway = Math.sin(p.t / 1400) * 0.06 * p.lift;
        spin.rotation.set(-0.62 * p.lift + sway, Math.sin(p.lift * Math.PI) * 0.55 + 0.18 * p.lift, 0);
        spin.position.set(0, 0, 0);
        inner.visible = rim.visible = false;
        return;
      }
      const [hx, hy, hs, hr, ho] = p.halves[i];
      pivot.visible = ho > 0.02;
      inner.visible = rim.visible = true;
      const L = p.big * hs;
      // จุดกลางซีก (local ±L/4) ให้ตรงตำแหน่งแบบ CSS
      pivot.rotation.set(0, 0, -hr * D2R);
      pivot.scale.set(L, L, L * (0.4 + 0.6 * ho));
      const ox = side * 0.25 * L, a = -hr * D2R;
      pivot.position.set(hx - ox * Math.cos(a), -hy - ox * Math.sin(a), 0);
      // ซีกเปิดหันด้านในเข้ากล้อง + ตีลังกาตอนปลิว
      spin.rotation.set(-0.62 + p.open * 0.6 * side, side * p.open * 0.95, side * p.open * 0.2);
      spin.position.set(0, 0, p.open * 0.15);
    });
    eu.set(0, -0.9 + p.lift * 1.5 + p.open * 0.6 + Math.sin(p.t / 2600) * 0.1, 0);
    ROT.value = eu.y;   // แสงวาววิ่งผ่านผิวเม็ดตอนยกขึ้น

    // น้ำมัน
    U.uT.value = p.t; U.uSp.value = p.sp; U.uGo.value = p.go;
    U.uR.value = Math.min(p.reach * 0.72, p.big * 1.25); U.uReach.value = p.reach; U.uG.value = p.vh * 0.42; U.uW.value = p.big * 0.04;
    const swell = sm(0, 0.16, p.sp) * (1 - sm(0.35, 0.85, p.sp));
    core.visible = swell > 0.01;
    core.scale.set(p.big * 0.23 * swell * 1.1, p.big * 0.23 * swell, p.big * 0.18 * swell);
    core.rotation.z = -12 * D2R;
    tubes.visible = p.sp > 0.001 && p.sp < 0.8;
    drops.visible = p.go > 0.001 && p.go < 0.999;
    // แสงวาบตอนแตก + แสงหลังเม็ดในช็อตมืด
    const f = sm(0, 0.08, p.sp) * (1 - sm(0.1, 0.5, p.sp));
    flash.visible = f > 0.01; flash.material.opacity = f * 0.5; flash.scale.setScalar(p.big * (1.1 + p.sp * 1.6));
    const bg = p.dark * (0.55 + 0.25 * f);
    backGlow.visible = bg > 0.01; backGlow.material.opacity = bg;
    backGlow.position.set(cracked ? 0 : cx, cracked ? 0 : -cy, -300);
    backGlow.scale.setScalar(p.big * 3.2);
    renderer.render(scene, camera);
  }

  // เตรียมล่วงหน้า: คอมไพล์ shader แบบไม่บล็อกตอนเครื่องว่าง (ทุกชิ้นเปิดไว้ก่อน ให้คอมไพล์ครบ)
  resize(400, 400);
  await quiet();
  await renderer.compileAsync(scene, camera);
  await quiet();
  render({ t: 0, vh: 400, cap: [0, 0, 100, 0, 1], lift: 0, halves: [[0, 0, 1, 0, 1], [0, 0, 1, 0, 1]], open: 0.5, big: 100, sp: 0.3, go: 0.5, reach: 100, dark: 1 });
  inputs.abort();

  // การ์ดจอถูกยึดคืน (สลับแอป/หน่วยความจำเต็ม): ใช้รูปชั่วคราว พอได้คืนสร้างแสงสะท้อนใหม่แล้วกลับเป็น 3D
  let lost = false, onLost: (() => void) | null = null, onBack: (() => void) | null = null;
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; onLost?.(); });
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false;
    halo.needsUpdate = true;
    onBack?.();
  });
  return {
    resize,
    render,
    get lost() { return lost; },
    onContextLost(fn: () => void) { onLost = fn; },
    onContextRestored(fn: () => void) { onBack = fn; },
    show(v: boolean) { const s = v ? 'visible' : 'hidden'; if (canvas.style.visibility !== s) { canvas.style.visibility = s; if (v) warm = 60; } },
    destroy() {
      canvas.remove();
      scene.traverse((o) => { const m = o as Mesh; if (m.isMesh || (o as Sprite).isSprite) { m.geometry?.dispose(); (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => x.dispose()); } });
      halo.dispose(); renderer.dispose();
    },
  };
}
