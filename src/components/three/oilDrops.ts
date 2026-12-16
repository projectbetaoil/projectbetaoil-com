// หยดน้ำมัน 3D สองหยด (น้ำมันที่เลือก vs BetaOil) สำหรับส่วนเทียบไขมัน (FatCompare3D)
// - หยดใช้ shader เขียนเอง: น้ำมันใสเงา + ชั้นขุ่นขาวด้านล่าง = สัดส่วนไขมันอิ่มตัว (คิดตามปริมาตรของหยดจริง ไม่ใช่ความสูง)
// - แคปซูลสีส้มอำพันลอยรอบๆ ให้เข้ากับฉากอื่นของหน้าแรก
// - วาดเฉพาะตอนอยู่บนจอ (start/stop) · ลดการเคลื่อนไหว = ไม่ขยับ วาดใหม่เฉพาะตอนเปลี่ยนน้ำมัน
// skill ที่ใช้: threejs-fundamentals, threejs-shaders, threejs-performance
import {
  WebGLRenderer, Scene, PerspectiveCamera, LatheGeometry, Vector2, Vector3, ShaderMaterial, Mesh, Group,
  PlaneGeometry, SphereGeometry, MeshBasicMaterial, CanvasTexture, AdditiveBlending, Points, BufferGeometry,
  BufferAttribute, PointsMaterial, Color, LinearSRGBColorSpace, NoToneMapping,
} from 'three';

export type RGB = [number, number, number];

/** โปรไฟล์หยดน้ำ (ล่าง→ปลายแหลม) */
const P: [number, number][] = [];
for (let i = 0; i <= 96; i++) {
  const t = Math.PI * (1 - i / 96);
  P.push([Math.max(0.0001, Math.sin(t) * Math.pow(Math.sin(t / 2), 1.25) * 0.96), Math.cos(t)]);
}
const cum = [0];
for (let i = 1; i < P.length; i++) {
  const r = (P[i][0] + P[i - 1][0]) / 2;
  cum.push(cum[i - 1] + Math.PI * r * r * (P[i][1] - P[i - 1][1]));
}
const TOT = cum[cum.length - 1];
/** ระดับ y (-1..1) ที่ปริมาตรใต้ระดับเท่ากับสัดส่วน f ของทั้งหยด */
export function dropLevel(f: number) {
  const tg = f * TOT;
  for (let i = 1; i < cum.length; i++) if (cum[i] >= tg) {
    const a = (tg - cum[i - 1]) / (cum[i] - cum[i - 1] || 1);
    return P[i - 1][1] + a * (P[i][1] - P[i - 1][1]);
  }
  return 1;
}

const VS = /* glsl */`varying vec3 vP;varying vec3 vN;varying vec3 vV;
void main(){vP=position;vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=-mv.xyz;gl_Position=projectionMatrix*mv;}`;
const FS = /* glsl */`uniform vec3 uT;uniform float uL;uniform float uTime;varying vec3 vP;varying vec3 vN;varying vec3 vV;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){vec3 N=normalize(vN),V=normalize(vV);float nv=max(dot(N,V),0.);float fr=pow(1.-nv,2.2);float ang=atan(vP.z,vP.x);
 vec3 core=uT*1.02+vec3(.05,.03,0.);vec3 edge=uT*.28;vec3 oil=mix(core,edge,smoothstep(.0,.95,fr));
 oil+=uT*.35*smoothstep(.2,-1.,vP.y)*nv;oil+=.06*vec3(1.,.9,.6)*sin(vP.y*9.+ang*2.+uTime*.7)*nv;
 float lv=uL+.025*sin(ang*3.+uTime*.8)+.02*(n2(vec2(ang*2.,uTime*.3))-.5);
 float c=smoothstep(lv+.025,lv-.025,vP.y);
 float sw=n2(vec2(vP.x*5.+uTime*.15,vP.y*7.))*.5+n2(vec2(ang*4.,vP.y*14.-uTime*.2))*.5;
 vec3 milk=mix(vec3(.98,.95,.88),vec3(.86,.78,.64),fr*.9+sw*.18);milk*=.78+.22*max(dot(N,normalize(vec3(-.4,.7,.6))),0.);
 vec3 col=mix(oil,milk,c);col+=vec3(1.,.95,.8)*exp(-abs(vP.y-lv)*70.)*.25*(1.-fr);
 vec3 L1=normalize(vec3(-.55,.75,.55)),L2=normalize(vec3(.8,.25,.4));
 float s1=pow(max(dot(N,normalize(L1+V)),0.),140.)*1.8;float s1b=pow(max(dot(N,normalize(L1+V)),0.),18.)*.18;
 float s2=pow(max(dot(N,normalize(L2+V)),0.),40.)*.35;
 col+=vec3(1.,.98,.92)*(s1+s1b)+vec3(1.,.8,.5)*s2;col+=vec3(1.,.78,.45)*fr*.55;
 gl_FragColor=vec4(col,mix(.82+.18*fr,1.,c));}`;

function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d')!, r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.35, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  return new CanvasTexture(c);
}

export function createOilDrops(canvas: HTMLCanvasElement, opts: { left: { c: RGB; sat: number }; right: { c: RGB; sat: number }; still: boolean; mobile: boolean; onLayout?: (lx: number, rx: number) => void }) {
  const R = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  R.setPixelRatio(Math.min(opts.mobile ? 1.75 : 2, devicePixelRatio));
  R.outputColorSpace = LinearSRGBColorSpace; R.toneMapping = NoToneMapping; // ค่าสีใน shader คือค่าที่เห็นบนจอ
  const scene = new Scene(), cam = new PerspectiveCamera(30, 1, .1, 50);
  const geo = new LatheGeometry(P.map((p) => new Vector2(p[0], p[1])), opts.mobile ? 64 : 96); geo.computeVertexNormals();
  const gTex = glowTexture();
  const mat = (c: RGB, lv: number, t: number) => new ShaderMaterial({ vertexShader: VS, fragmentShader: FS, transparent: true, uniforms: { uT: { value: new Vector3(...c) }, uL: { value: lv }, uTime: { value: t } } });
  const glow = (w: number, h: number, c: RGB, o: number) => new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map: gTex, color: new Color(...c), transparent: true, opacity: o, blending: AdditiveBlending, depthWrite: false }));

  type D = { g: Group; mesh: Mesh; m: ShaderMaterial; pool: Mesh; halo: Mesh; L: number; to: number; c: Vector3; tc: Vector3; sq: number };
  const mk = (o: { c: RGB; sat: number }, strong: boolean): D => {
    const g = new Group(), lv = dropLevel(o.sat / 100), m = mat(o.c, lv, 0), mesh = new Mesh(geo, m);
    const pool = glow(3.2, 1.1, o.c, strong ? .8 : .55); pool.position.set(0, -1.28, 0);
    const halo = glow(4.4, 4.4, o.c, strong ? .3 : .16); halo.position.set(0, -.1, -1.2);
    g.add(mesh, pool, halo); scene.add(g);
    return { g, mesh, m, pool, halo, L: lv, to: lv, c: new Vector3(...o.c), tc: new Vector3(...o.c), sq: 0 };
  };
  const A = mk(opts.left, false), B = mk(opts.right, true);

  // แคปซูลลอย
  const caps: { m: Mesh; y: number; p: number }[] = [];
  const cg = new SphereGeometry(1, 40, 24);
  const spots = opts.mobile
    ? [[-3.3, .9, -3, .32], [3.4, 1.1, -3.5, .3], [-2.9, -1.1, -2.2, .26], [3.1, -.9, -2, .28], [0, -1.5, -4, .18]]
    : [[-3.3, .9, -3, .32], [3.4, 1.1, -3.5, .3], [-2.9, -1.1, -2.2, .26], [3.1, -.9, -2, .28], [-1.5, 1.5, -4.5, .2], [1.7, 1.6, -5, .22], [0, -1.5, -4, .18]];
  spots.forEach((s, i) => {
    const m = new Mesh(cg, mat([.98, .56, .05], -5, i));
    m.scale.set(s[3] * 1.55, s[3], s[3]); m.position.set(s[0], s[1], s[2]); m.rotation.set(i, i * 2, i * .7);
    scene.add(m); caps.push({ m, y: s[1], p: i * 1.3 });
  });
  // ละอองทอง
  const N = opts.mobile ? 40 : 70, pos = new Float32Array(N * 3), sp: number[] = [];
  for (let i = 0; i < N; i++) { pos[i * 3] = (Math.random() - .5) * 7; pos[i * 3 + 1] = (Math.random() - .5) * 4; pos[i * 3 + 2] = (Math.random() - .5) * 3 - .5; sp.push(.05 + Math.random() * .12); }
  const pg = new BufferGeometry(); pg.setAttribute('position', new BufferAttribute(pos, 3));
  scene.add(new Points(pg, new PointsMaterial({ map: gTex, color: 0xf2c878, size: .07, transparent: true, opacity: .7, blending: AdditiveBlending, depthWrite: false })));

  const size = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    const asp = w / h; R.setSize(w, h, false); cam.aspect = asp; cam.updateProjectionMatrix();
    const gap = asp < .9 ? .98 : 1.25; A.g.position.x = -gap; B.g.position.x = gap;
    const t = Math.tan(15 * Math.PI / 180);
    cam.position.set(0, .5, Math.max((2 * gap + 1.9) / 2 / (t * asp), 3.6 / 2 / t)); cam.lookAt(0, -.2, 0); cam.updateMatrixWorld();
    const px = (d: D) => (d.g.position.clone().project(cam).x * .5 + .5) * 100;
    opts.onLayout?.(px(A), px(B));
    draw(performance.now());
  };
  const ro = new ResizeObserver(size); ro.observe(canvas);

  let raf = 0, last = performance.now(), running = false;
  const draw = (now: number) => {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    const t = opts.still ? 0 : now / 1000, k = opts.still ? 1 : 1 - Math.pow(.004, dt);
    [A, B].forEach((d, i) => {
      d.L += (d.to - d.L) * k * .9; d.c.lerp(d.tc, k);
      d.m.uniforms.uL.value = d.L; (d.m.uniforms.uT.value as Vector3).copy(d.c); d.m.uniforms.uTime.value = t + i * 3;
      (d.pool.material as MeshBasicMaterial).color.setRGB(d.c.x, d.c.y, d.c.z);
      if (i === 0) (d.halo.material as MeshBasicMaterial).color.setRGB(d.c.x, d.c.y, d.c.z);
      d.sq *= 1 - Math.min(1, dt * 5); const s = opts.still ? 0 : Math.sin(d.sq * 9) * d.sq * .08;
      d.mesh.scale.set(1 + s, 1 - s, 1 + s); d.mesh.position.y = opts.still ? 0 : .08 * Math.sin(t * 1.1 + i * 1.7); d.mesh.rotation.y = t * .25 + i;
    });
    if (!opts.still) {
      caps.forEach((c) => { c.m.position.y = c.y + .12 * Math.sin(t * .6 + c.p); c.m.rotation.y += dt * .25; c.m.rotation.z += dt * .12; });
      const a = pg.attributes.position.array as Float32Array;
      for (let i = 0; i < N; i++) { a[i * 3 + 1] += sp[i] * dt; if (a[i * 3 + 1] > 2) a[i * 3 + 1] = -2; }
      pg.attributes.position.needsUpdate = true;
    }
    R.render(scene, cam);
  };
  const loop = (now: number) => { draw(now); if (running) raf = requestAnimationFrame(loop); };

  return {
    setLeft(o: { c: RGB; sat: number }) {
      A.to = dropLevel(o.sat / 100); A.tc.set(...o.c); A.sq = 1;
      if (!running || opts.still) draw(performance.now());
    },
    start() { if (running || opts.still) { draw(performance.now()); return; } running = true; last = performance.now(); raf = requestAnimationFrame(loop); },
    stop() { running = false; cancelAnimationFrame(raf); },
    dispose() { this.stop(); ro.disconnect(); R.dispose(); },
  };
}
