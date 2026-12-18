// ฉาก WebGL (Three.js ล้วน ไม่มี React) สำหรับช่วง "น้ำมันก่อตัวเป็นกล่อง" ในฉาก 3 น้ำมันพืช
// - กล่องจริงจาก public/models/betaoil-box.glb แสงสะท้อนจาก RoomEnvironment (ไม่ต้องโหลดไฟล์ HDR)
// - น้ำมัน = กล่องเดียวกันแต่แบ่งตารางละเอียด + shader ดัดจาก "หยดกลม" เป็น "กล่อง" และกระเพื่อมแบบของเหลว
// - เส้น "แข็งตัว" = clipping plane: ใต้เส้นเป็นกล่องจริง เหนือเส้นเป็นน้ำมัน
// - วาดเฉพาะเมื่อค่าเปลี่ยนหรือน้ำมันยังกระเพื่อม และหยุดเมื่อฉากไม่อยู่บนจอ (ประหยัดแบต)
// สลับโมเดลของทีมดีไซน์: เปลี่ยน MODEL_URL (ขนาดกล่องอ่านจากโมเดลเอง) ดูสเปกใน docs/DESIGN-HANDOFF.md ข้อ 5
// skill ที่ใช้: threejs-fundamentals, threejs-shaders, threejs-performance
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, Plane, Vector3, Box3, BoxGeometry, PMREMGenerator,
  MeshPhysicalMaterial, DirectionalLight, ACESFilmicToneMapping, SRGBColorSpace, MathUtils, Color, type Material,
} from 'three';
import { v } from '@/lib/assetVersion';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { dprCap, isHigh } from '@/lib/quality';

const MODEL_URL = v('/models/betaoil-box.glb');

export interface OilBoxState { m: number; f: number; drag: number }

/** เครื่องที่ควรใช้ WebGL: มี WebGL2, RAM/CPU พอ, ไม่ได้เปิดประหยัดเน็ต */
export function canUseGL() {
  const n = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if (n.connection?.saveData || !isHigh()) return false; // เฉพาะเครื่องระดับ high (src/lib/quality.ts) · ที่เหลือใช้กล่อง CSS หน้าตาใกล้กัน
  if ((n.deviceMemory ?? 8) < 4 || (n.hardwareConcurrency ?? 8) < 4) return false;
  try { const c = document.createElement('canvas').getContext('webgl2'); c?.getExtension('WEBGL_lose_context')?.loseContext(); return !!c; } catch { return false; }
}

export async function createOilBox(host: HTMLElement) {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.debug.checkShaderErrors = import.meta.env.DEV; // เว็บจริงไม่ต้องขอรายงาน shader (การขอรายงานบังคับให้รอ compile เสร็จบนเธรดหลัก = จอค้าง)
  renderer.setPixelRatio(dprCap(1.75));
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMappingExposure = 0.9;
  renderer.localClippingEnabled = true;
  renderer.domElement.className = 'gl';
  renderer.domElement.setAttribute('aria-hidden', 'true');

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  scene.environmentIntensity = 0.65; // แสงสะท้อนจากห้องจำลอง: พอให้มีเงาวาว ไม่ให้สีกล่องซีด
  const key = new DirectionalLight(0xfff1d6, 0.9);
  key.position.set(-1.5, 2, 3);
  scene.add(key);

  // กล้อง: กรอบภาพ 1.6 × 1.38 หน่วย (กล่องกว้าง 1 หน่วยอยู่กลาง) ให้ตรงกับขนาดที่ CSS จองไว้
  const camera = new PerspectiveCamera(22, 1.6 / 1.38, 0.1, 50);
  camera.position.set(0, 0, (1.38 / 2) / Math.tan(MathUtils.degToRad(22 / 2)));

  const rig = new Group();
  scene.add(rig);

  // ระดับเส้นแข็งตัว (แกน y ของโลก): ใต้เส้น = กล่องจริง, เหนือเส้น = น้ำมัน
  const solidClip = new Plane(new Vector3(0, -1, 0), 0);
  const liquidClip = new Plane(new Vector3(0, 1, 0), 0);

  const gltf = await new GLTFLoader().loadAsync(MODEL_URL);
  const box = gltf.scene;
  const bb = new Box3().setFromObject(box);
  const size = bb.getSize(new Vector3());
  const k = 1 / size.x; // ให้กล่องกว้าง 1 หน่วยเสมอ ไม่ว่าโมเดลจะใช้หน่วยอะไร
  box.scale.setScalar(k);
  box.position.copy(bb.getCenter(new Vector3()).multiplyScalar(-k)); // จัดให้อยู่กลาง
  const half = new Vector3(size.x * k / 2, size.y * k / 2, size.z * k / 2);
  box.traverse((o) => {
    const mesh = o as Mesh;
    if (!mesh.isMesh) return;
    const old = mesh.material as Material & { map?: unknown };
    // กระดาษพิมพ์เคลือบเงา: ผิวด้านเล็กน้อย + เคลือบใส
    mesh.material = new MeshPhysicalMaterial({ map: old.map as never, roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.3, clippingPlanes: [solidClip] });
    old.dispose();
  });
  rig.add(box);

  // น้ำมัน: กล่องแบ่งละเอียดเพื่อให้ดัดรูปได้
  const geo = new BoxGeometry(half.x * 2.02, half.y * 2.02, half.z * 2.4, 28, 22, 8);
  const oil = new MeshPhysicalMaterial({
    // สีน้ำมันทอง: ใส่ emissive อุ่นนิดหน่อยให้สีไม่ซีดตอนโดนแสงสะท้อนจัด
    color: new Color('#e2950f'), emissive: new Color('#7a3d00'), emissiveIntensity: 0.35,
    roughness: 0.16, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.12, envMapIntensity: 0.3,
    specularColor: new Color('#ffc65a'), specularIntensity: 0.8, // แสงสะท้อนออกทอง ไม่ใช่ขาว clippingPlanes: [liquidClip],
  });
  const uni = { uM: { value: 0 }, uT: { value: 0 }, uWob: { value: 1 }, uHalf: { value: half.clone().multiplyScalar(1.01) } };
  oil.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uni);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        uniform float uM; uniform float uT; uniform float uWob; uniform vec3 uHalf;
        // หยดกลม (ทรงรี) → กล่อง: ดึงจุดบนกล่องไปอยู่บนผิวทรงรีขนาดเท่ากัน แล้ว mix ตามความคืบหน้า
        vec3 blob(vec3 p) { vec3 q = p / uHalf; return normalize(q) * uHalf * 1.08; }
        // คลื่นผิวของเหลว: รวม 3 คลื่นต่างทิศต่างความถี่ (ไม่เป็นลายตาราง) คืนค่า (ความสูง, ความชัน x, ความชัน y)
        const vec2 D1 = vec2(4.1, 2.3), D2 = vec2(-2.2, 5.6), D3 = vec2(6.8, -3.5);
        vec3 wave(vec2 p, float t) {
          float a1 = dot(p, D1) + t * 1.6, a2 = dot(p, D2) - t * 1.1, a3 = dot(p, D3) + t * 2.4;
          float h = sin(a1) * .5 + sin(a2) * .35 + sin(a3) * .15;
          vec2 g = D1 * cos(a1) * .5 + D2 * cos(a2) * .35 + D3 * cos(a3) * .15;
          return vec3(h, g);
        }`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        objectNormal = normalize(mix(normalize(position / uHalf), objectNormal, smoothstep(0.55, 1.0, uM)));
        // เอียง normal ตามคลื่นผิว ให้แสงสะท้อนแตกเป็นริ้วแบบของเหลว (ไม่ใช่แผ่นเรียบ)
        vec3 wv = wave(position.xy, uT);
        objectNormal = normalize(objectNormal - vec3(wv.yz, 0.0) * 0.03 * uWob);`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        transformed = mix(blob(position), position, smoothstep(0.0, 1.0, uM));
        // กระเพื่อม: คลื่นเล็กๆ วิ่งบนผิว ยิ่งใกล้แข็งตัวยิ่งนิ่ง
        transformed += objectNormal * wave(position.xy, uT).x * 0.018 * uWob;
        // ก่อตัวจากแอ่งด้านล่าง: ยืดขึ้นจากฐาน
        float sy = mix(0.06, 1.0, uM); float sx = mix(0.5, 1.0, uM);
        transformed.x *= sx; transformed.z *= sx;
        transformed.y = (transformed.y + uHalf.y) * sy - uHalf.y;`);
  };
  const liquid = new Mesh(geo, oil);
  rig.add(liquid);

  host.prepend(renderer.domElement);
  const resize = () => {
    const r = host.getBoundingClientRect();
    renderer.setSize(Math.max(1, r.width), Math.max(1, r.height), false);
    draw();
  };

  const s: OilBoxState = { m: 0, f: 0, drag: 0 };
  let live = true, raf = 0, t0 = performance.now();
  function draw() {
    uni.uM.value = s.m;
    uni.uT.value = (performance.now() - t0) / 1000;
    uni.uWob.value = 1 - s.f;
    rig.rotation.set(MathUtils.degToRad(-10), MathUtils.degToRad(-28 + (1 - s.f) * 24 + s.drag), 0);
    // เส้นแข็งตัว: จากใต้ฐานกล่อง (f=0) ถึงเหนือฝา (f=1) วัดบนแกน y ของโลกหลังหมุน
    const lvl = MathUtils.lerp(-half.y * 1.35, half.y * 1.35, s.f);
    solidClip.constant = lvl; liquidClip.constant = -lvl;
    liquid.visible = s.m > 0.001 && s.f < 0.999;
    box.visible = s.f > 0.001;
    renderer.render(scene, camera);
  }
  // วนวาดเฉพาะตอนน้ำมันยังกระเพื่อมและฉากอยู่บนจอ
  const loop = () => { raf = 0; draw(); if (live && liquid.visible) raf = requestAnimationFrame(loop); };
  const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };

  const ro = new ResizeObserver(resize);
  ro.observe(host);
  resize();

  return {
    update(next: Partial<OilBoxState>) { Object.assign(s, next); kick(); },
    setLive(v: boolean) { live = v; if (v) { t0 = performance.now() - uni.uT.value * 1000; kick(); } },
    destroy() {
      cancelAnimationFrame(raf); ro.disconnect();
      geo.dispose(); oil.dispose(); scene.environment?.dispose();
      box.traverse((o) => { const m = o as Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as Material).dispose(); } });
      renderer.dispose(); renderer.domElement.remove();
    },
  };
}
