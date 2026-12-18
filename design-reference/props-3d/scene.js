import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
const S = 640;
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setSize(S, S); renderer.setPixelRatio(1);
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = .9;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);
const pmrem = new THREE.PMREMGenerator(renderer);
const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const phys = (o) => { if (o.sheen) o.sheen *= .3; return new THREE.MeshPhysicalMaterial(o); };
const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const noiseCanvas = (g, w, h, base, spots, n = 900, r = 1.6) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { g.fillStyle = spots[i % spots.length]; g.globalAlpha = .25 + Math.random() * .35; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, Math.random() * r + .4, 0, 7); g.fill(); } g.globalAlpha = 1; };

// ---------- builders ----------
function olive(col = '#8ea83a', s = 1) {
  const g = new THREE.Group();
  const t = tex(256, 256, (c, w, h) => noiseCanvas(c, w, h, col, ['#b9cc63', '#6f8a22', '#d6e08a'], 500, 1.2));
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), phys({ map: t, roughness: .32, clearcoat: .7, clearcoatRoughness: .25, sheen: .2 }));
  m.scale.set(.78 * s, 1 * s, .78 * s); g.add(m);
  const st = new THREE.Mesh(new THREE.CylinderGeometry(.035 * s, .05 * s, .35 * s, 12), phys({ color: '#6b5530', roughness: .8 }));
  st.position.y = 1.05 * s; st.rotation.z = .3; g.add(st);
  return g;
}
function leafGeo(len = 2.6, wid = .42) {
  const geo = new THREE.PlaneGeometry(wid * 2, len, 16, 48); const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i); const v = (y + len / 2) / len; const half = Math.sin(Math.PI * Math.pow(v, .85)) * wid; x = (x / wid) * half; const z = -Math.pow(x / wid, 2) * .12 + Math.sin(v * Math.PI) * .18 - v * v * .35; p.setXYZ(i, x, y, z); }
  geo.computeVertexNormals(); return geo;
}
function leaf(color = '#6f8f34', len, wid) {
  const t = tex(64, 512, (c, w, h) => { const gr = c.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, color); gr.addColorStop(.5, '#a6c25c'); gr.addColorStop(1, color); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(235,245,200,.85)'; c.fillRect(w / 2 - 1.5, 0, 3, h); });
  return new THREE.Mesh(leafGeo(len, wid), phys({ map: t, roughness: .45, clearcoat: .4, side: THREE.DoubleSide, sheen: .3, sheenColor: new THREE.Color('#e8f0c0') }));
}
function bottle() {
  const g = new THREE.Group();
  const prof = [[0, -1.5], [.9, -1.5], [1.15, -1.3], [1.3, -.7], [1.25, -.1], [.95, .45], [.42, .85], [.36, 1.2], [.36, 1.55], [.44, 1.6], [.44, 1.66]].map(([x, y]) => new THREE.Vector2(x, y));
  const glass = new THREE.Mesh(new THREE.LatheGeometry(new THREE.SplineCurve(prof).getPoints(80), 96), phys({ color: '#ffffff', roughness: .04, metalness: 0, transparent: true, opacity: .28, clearcoat: 1, clearcoatRoughness: .02, specularIntensity: 1, side: THREE.DoubleSide, depthWrite: false }));
  const oilP = [[0, -1.42], [.86, -1.42], [1.08, -1.25], [1.22, -.7], [1.17, -.15], [1.02, .15], [0, .15]].map(([x, y]) => new THREE.Vector2(x, y));
  const oil = new THREE.Mesh(new THREE.LatheGeometry(new THREE.SplineCurve(oilP).getPoints(60), 96), phys({ color: '#e3a20c', roughness: .08, transparent: true, opacity: .97, clearcoat: 1, emissive: '#8a5a00', emissiveIntensity: .35, sheen: .5, sheenColor: new THREE.Color('#ffe9a0') }));
  const cork = new THREE.Mesh(new THREE.CylinderGeometry(.4, .34, .55, 32), phys({ map: tex(128, 128, (c, w, h) => noiseCanvas(c, w, h, '#c79a5e', ['#a77a42', '#e0bb85', '#8d6534'], 600, 1.4)), roughness: .85 }));
  cork.position.y = 1.85;
  g.add(oil, glass, cork); return g;
}
function drop(s = 1) {
  const prof = []; for (let i = 0; i <= 60; i++) { const t = i / 60; const y = 1.6 - t * 2.6; const r = t < .55 ? Math.pow(t / .55, 1.4) * .62 * Math.sin(t / .55 * Math.PI / 2 + .0) : Math.sqrt(Math.max(0, 1 - Math.pow((t - .7) / .3, 2))) * .8; prof.push(new THREE.Vector2(Math.max(r, 0.0001) * s, y * s)); }
  return new THREE.Mesh(new THREE.LatheGeometry(prof, 64), phys({ color: '#e9a812', roughness: .03, transparent: true, opacity: .95, clearcoat: 1, emissive: '#a06400', emissiveIntensity: .3, ior: 1.47, specularIntensity: 1 }));
}
function petal() {
  const geo = new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2.6); geo.scale(.42, .12, .55); geo.translate(0, 0, .5);
  return new THREE.Mesh(geo, phys({ color: '#ffd200', roughness: .5, sheen: 1, sheenColor: new THREE.Color('#fff3a0'), side: THREE.DoubleSide, emissive: '#5a3c00', emissiveIntensity: .12 }));
}
function flower(s = 1) {
  const g = new THREE.Group();
  for (let k = 0; k < 4; k++) { const p = petal(); p.rotation.y = k * Math.PI / 2 + .3; p.rotation.x = -.15; g.add(p); }
  const c = new THREE.Mesh(new THREE.SphereGeometry(.16, 20, 12), phys({ color: '#e7a400', roughness: .6 })); c.position.y = .05; g.add(c);
  for (let k = 0; k < 6; k++) { const st = new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, .3, 6), phys({ color: '#f0c020' })); const a = k * Math.PI / 3; st.position.set(Math.cos(a) * .09, .18, Math.sin(a) * .09); st.rotation.set(Math.sin(a) * .5, 0, -Math.cos(a) * .5); g.add(st); }
  g.scale.setScalar(s); return g;
}
function canola() {
  const g = new THREE.Group(); const stemM = phys({ color: '#5f8a2c', roughness: .5 });
  const spots = [[0, 1.1, 0, .9, 0, .2], [-.75, .5, .2, .75, .5, .6], [.7, .35, -.1, .7, -.4, .1], [.15, -.25, .4, .6, .1, -.3]];
  spots.forEach(([x, y, z, s, rz, rx]) => { const f = flower(s); f.position.set(x, y, z); f.rotation.set(1.1 + rx, 0, rz); g.add(f);
    const curve = new THREE.QuadraticBezierCurve3(V(x * .2, -2, 0), V(x * .5, (y - 2) / 2, z * .3), V(x, y - .1, z)); g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, .04, 8), stemM)); });
  [[-.3, 1.5, .1], [.35, 1.45, 0], [.05, 1.75, .05]].forEach(([x, y, z]) => { const b = new THREE.Mesh(new THREE.SphereGeometry(.13, 16, 12), phys({ color: '#d8c32a', roughness: .5 })); b.scale.set(1, 1.4, 1); b.position.set(x, y, z); g.add(b); });
  return g;
}
function grains(dark = false, n = 7) {
  const g = new THREE.Group(); const m = dark ? phys({ color: '#3c1f4e', roughness: .25, clearcoat: .8, sheen: .6, sheenColor: new THREE.Color('#9a6ab8') }) : phys({ color: '#f6ecd2', roughness: .4, clearcoat: .4, sheen: .5, sheenColor: new THREE.Color('#fff') });
  for (let i = 0; i < n; i++) { const e = new THREE.Mesh(new THREE.SphereGeometry(.3, 32, 20), m); e.scale.set(.75, 2, .6); const a = i / n * Math.PI * 2; e.position.set(Math.cos(a) * .7 * Math.random() + (i % 2 ? .3 : -.3), Math.sin(a) * .8 * Math.random(), Math.random() * .4); e.rotation.set(Math.random(), Math.random() * 3, i * .9); g.add(e); }
  return g;
}
function stalk(dark = false) {
  const g = new THREE.Group(); const m = dark ? phys({ color: '#3c1f4e', roughness: .3, clearcoat: .7, sheen: .6, sheenColor: new THREE.Color('#9a6ab8') }) : phys({ color: '#e2bf5a', roughness: .45, sheen: .6, sheenColor: new THREE.Color('#fff2b0') });
  const curve = new THREE.CubicBezierCurve3(V(-.6, -2.2, 0), V(-.4, -.5, 0), V(.2, .9, 0), V(1.3, 1.7, .1));
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 40, .035, 8), phys({ color: dark ? '#6e5a2e' : '#b99a3e', roughness: .6 })));
  for (let i = 0; i < 16; i++) { const t = .32 + i / 16 * .66; const p = curve.getPoint(t), tg = curve.getTangent(t); const side = i % 2 ? 1 : -1;
    const e = new THREE.Mesh(new THREE.SphereGeometry(.13, 24, 16), m); e.scale.set(.85, 2.1, .75); e.position.copy(p).add(V(-tg.y * .14 * side, tg.x * .14 * side, (i % 3 - 1) * .08));
    e.quaternion.setFromUnitVectors(V(0, 1, 0), tg.clone().add(V(-tg.y * side * .9, tg.x * side * .9, 0)).normalize()); g.add(e); }
  return g;
}
function orange() {
  const g = new THREE.Group();
  const peel = phys({ map: tex(256, 256, (c, w, h) => noiseCanvas(c, w, h, '#f08b10', ['#f7a83a', '#d9720a', '#ffbe55'], 1400, 1.1)), roughness: .42, clearcoat: .5 });
  const half = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2), peel); half.rotation.x = Math.PI; g.add(half);
  const face = tex(512, 512, (c, w, h) => { c.fillStyle = '#f08b10'; c.beginPath(); c.arc(256, 256, 256, 0, 7); c.fill(); c.fillStyle = '#fff3d4'; c.beginPath(); c.arc(256, 256, 236, 0, 7); c.fill();
    for (let k = 0; k < 10; k++) { const a0 = k / 10 * Math.PI * 2 + .03, a1 = (k + 1) / 10 * Math.PI * 2 - .03; const gr = c.createRadialGradient(256, 256, 20, 256, 256, 220); gr.addColorStop(0, '#ffcf5a'); gr.addColorStop(1, '#ff9e1c'); c.fillStyle = gr; c.beginPath(); c.moveTo(256 + Math.cos((a0 + a1) / 2) * 22, 256 + Math.sin((a0 + a1) / 2) * 22); c.arc(256, 256, 218, a0, a1); c.closePath(); c.fill();
      for (let j = 0; j < 40; j++) { const a = a0 + Math.random() * (a1 - a0), r = 40 + Math.random() * 170; c.fillStyle = 'rgba(255,240,190,.45)'; c.beginPath(); c.ellipse(256 + Math.cos(a) * r, 256 + Math.sin(a) * r, 2, 7, a, 0, 7); c.fill(); } }
    c.fillStyle = '#fff3d4'; c.beginPath(); c.arc(256, 256, 18, 0, 7); c.fill(); });
  const f = new THREE.Mesh(new THREE.CircleGeometry(1, 96), phys({ map: face, roughness: .35, clearcoat: .4, clearcoatRoughness: .2 })); f.rotation.x = -Math.PI / 2; f.position.y = .001; g.add(f);
  return g;
}
function nut() {
  const prof = []; for (let i = 0; i <= 40; i++) { const t = i / 40; prof.push(new THREE.Vector2(Math.sin(Math.PI * t) * (0.62 - 0.22 * t) + 0.0001, 1.2 - t * 2.4)); }
  const geo = new THREE.LatheGeometry(prof, 48); geo.scale(1, 1, .55);
  const t = tex(256, 256, (c, w, h) => { noiseCanvas(c, w, h, '#a8693a', ['#7d4723', '#c48552', '#8e5530'], 400, 1); c.strokeStyle = 'rgba(80,40,15,.35)'; c.lineWidth = 2; for (let x = 0; x < w; x += 9) { c.beginPath(); c.moveTo(x, 0); for (let y = 0; y < h; y += 16) c.lineTo(x + Math.sin(y * .1 + x) * 3, y); c.stroke(); } });
  return new THREE.Mesh(geo, phys({ map: t, roughness: .7, sheen: .3 }));
}
function seed() {
  const prof = []; for (let i = 0; i <= 40; i++) { const t = i / 40; prof.push(new THREE.Vector2(Math.sin(Math.PI * t) * (0.5 - 0.25 * t) + 0.0001, 1.2 - t * 2.4)); }
  const geo = new THREE.LatheGeometry(prof, 48); geo.scale(1, 1, .4);
  const t = tex(256, 256, (c, w, h) => { c.fillStyle = '#2b2520'; c.fillRect(0, 0, w, h); for (let k = 0; k < 8; k++) { c.fillStyle = 'rgba(225,215,195,.85)'; c.fillRect(k * w / 8 + 6, 0, 7, h); } });
  return new THREE.Mesh(geo, phys({ map: t, roughness: .35, clearcoat: .6 }));
}
function bean() {
  const geo = new THREE.SphereGeometry(1, 64, 40); const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, x * 1.15, y * .9 + (x * x) * -.12, z * .82); }
  geo.computeVertexNormals();
  const g = new THREE.Group(); g.add(new THREE.Mesh(geo, phys({ color: '#efd79a', roughness: .38, clearcoat: .5, sheen: .4, sheenColor: new THREE.Color('#fff4d0') })));
  const hil = new THREE.Mesh(new THREE.CapsuleGeometry(.07, .35, 6, 12), phys({ color: '#9a7440', roughness: .6 })); hil.rotation.z = Math.PI / 2; hil.position.set(0, .82, .2); g.add(hil);
  return g;
}
function molecule() {
  const g = new THREE.Group(); const gold = phys({ color: '#d4a63c', metalness: .9, roughness: .22, clearcoat: .6 }); const pearl = phys({ color: '#fff8ea', roughness: .2, clearcoat: 1, sheen: .5 }); const acc = phys({ color: '#e9b949', roughness: .25, clearcoat: 1 });
  const nodes = []; for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; nodes.push(V(Math.cos(a), Math.sin(a), (k % 2 ? .15 : -.15))); }
  nodes.push(V(1.9, .5, .3), V(-1.8, .6, -.2), V(.2, -1.9, .25)); const links = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [0, 6], [3, 7], [5, 8]];
  links.forEach(([a, b]) => { const A = nodes[a], B = nodes[b]; const d = B.clone().sub(A); const cyl = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, d.length(), 16), gold); cyl.position.copy(A).add(B).multiplyScalar(.5); cyl.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); g.add(cyl); });
  nodes.forEach((n, i) => { const s = new THREE.Mesh(new THREE.SphereGeometry(i < 6 ? .27 : .22, 40, 28), i < 6 ? pearl : acc); s.position.copy(n); g.add(s); });
  return g;
}
const comp = {
  bottle: () => bottle(),
  drop: () => drop(),
  olive: () => { const g = new THREE.Group(); const a = olive(); a.position.set(-.55, 0, .2); a.rotation.z = .35; const b = olive('#7f9a2e', .9); b.position.set(.6, -.25, -.2); b.rotation.z = -.3; const l = leaf('#5f7f2a', 2.8, .38); l.position.set(.25, .9, -.4); l.rotation.set(-.3, .3, -1.05); const l2 = leaf('#6a8a30', 2.3, .33); l2.position.set(-.5, .95, -.5); l2.rotation.set(-.2, -.2, .7); g.add(l, l2, a, b); return g; },
  leaf: () => { const g = new THREE.Group(); const l = leaf('#5f7f2a', 3, .42); l.rotation.set(-.4, .2, -.6); g.add(l); return g; },
  flower: () => canola(),
  grain: () => grains(false, 8),
  graind: () => grains(true, 8),
  stalk: () => stalk(false),
  stalkd: () => stalk(true),
  orange: () => { const g = new THREE.Group(); const o = orange(); o.rotation.set(.75, 0, .35); g.add(o); const l = leaf('#4f7a2a', 1.9, .4); l.position.set(.6, .9, -.6); l.rotation.set(-.2, 0, -.9); g.add(l); return g; },
  nut: () => { const g = new THREE.Group(); const a = nut(); a.rotation.set(.3, .5, .5); a.position.x = -.4; const b = nut(); b.rotation.set(-.2, -.4, -.6); b.position.set(.55, -.2, -.3); b.scale.setScalar(.85); g.add(a, b); return g; },
  seed: () => { const g = new THREE.Group(); [[-.45, 0, .5], [.45, -.15, -.4], [0, .5, .1]].forEach(([x, y, r], i) => { const s = seed(); s.position.set(x, y, i * .1); s.rotation.set(.3, .4 * i, r); s.scale.setScalar(.8); g.add(s); }); return g; },
  bean: () => { const g = new THREE.Group(); const a = bean(); a.rotation.set(.4, .3, .2); a.position.x = -.5; const b = bean(); b.rotation.set(-.3, -.6, -.5); b.position.set(.7, -.3, -.4); b.scale.setScalar(.8); g.add(a, b); return g; },
  mol: () => { const g = molecule(); g.rotation.set(.35, .4, 0); return g; },
};
window.render = (name) => {
  const scene = new THREE.Scene(); scene.environment = env; scene.environmentIntensity = .42;
  const key = new THREE.DirectionalLight('#fff3dc', 2.6); key.position.set(-3, 5, 4); scene.add(key);
  const rim = new THREE.DirectionalLight('#ffffff', 1.1); rim.position.set(4, 2, -3); scene.add(rim); scene.add(new THREE.HemisphereLight('#fff8e8', '#8a6a30', .5));
  const obj = comp[name](); scene.add(obj);
  const box = new THREE.Box3().setFromObject(obj); const sph = box.getBoundingSphere(new THREE.Sphere()); obj.position.sub(sph.center);
  const cam = new THREE.PerspectiveCamera(28, 1, .1, 100); const dist = sph.radius / Math.sin(THREE.MathUtils.degToRad(14)) * 1.02; cam.position.set(0, dist * .18, dist); cam.lookAt(0, 0, 0);
  renderer.setClearColor(0x000000, 0); renderer.render(scene, cam);
  return renderer.domElement.toDataURL('image/png');
};
window.names = Object.keys(comp); window.ready = true;
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
window.renderGltf = async (url, rx = 0, ry = 0, rz = 0, elev = .18) => {
  const g = await new GLTFLoader().loadAsync(url);
  const scene = new THREE.Scene(); scene.environment = env; scene.environmentIntensity = .42;
  const key = new THREE.DirectionalLight('#fff3dc', 2.6); key.position.set(-3, 5, 4); scene.add(key);
  const rim = new THREE.DirectionalLight('#ffffff', 1.1); rim.position.set(4, 2, -3); scene.add(rim); scene.add(new THREE.HemisphereLight('#fff8e8', '#8a6a30', .5));
  let obj = g.scene; if (window.pick != null) { const roots = []; g.scene.traverse(o => { if (o.isMesh) roots.push(o); }); const m = roots[window.pick]; m.parent.remove(m); m.position.set(0,0,0); obj = new THREE.Group(); obj.add(m); } obj.rotation.set(rx, ry, rz); scene.add(obj);
  obj.traverse(o => { if (o.material) { o.material.side = THREE.DoubleSide; } });
  const box = new THREE.Box3().setFromObject(obj); const sph = box.getBoundingSphere(new THREE.Sphere()); obj.position.sub(sph.center);
  const cam = new THREE.PerspectiveCamera(28, 1, .001, 100); const dist = sph.radius / Math.sin(THREE.MathUtils.degToRad(14)) * 1.02; cam.position.set(0, dist * elev, dist); cam.lookAt(0, 0, 0);
  renderer.setClearColor(0, 0); renderer.render(scene, cam); return renderer.domElement.toDataURL('image/png');
};

// ================= v2: realistic olive / canola =================
const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
function canvasTex(w, h, draw, srgb = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return { t, c }; }
function normalFromHeight(hc, strength = 2) { const w = hc.width, h = hc.height; const src = hc.getContext('2d').getImageData(0, 0, w, h).data; const out = document.createElement('canvas'); out.width = w; out.height = h; const og = out.getContext('2d'); const img = og.createImageData(w, h); const H = (x, y) => src[((Math.min(h - 1, Math.max(0, y)) * w) + Math.min(w - 1, Math.max(0, x))) * 4] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const dx = (H(x + 1, y) - H(x - 1, y)) * strength, dy = (H(x, y + 1) - H(x, y - 1)) * strength; const n = new THREE.Vector3(-dx, dy, 1).normalize(); const i = (y * w + x) * 4; img.data[i] = (n.x * .5 + .5) * 255; img.data[i + 1] = (n.y * .5 + .5) * 255; img.data[i + 2] = (n.z * .5 + .5) * 255; img.data[i + 3] = 255; }
  og.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(out); t.anisotropy = 8; return t; }
function blotches(g, w, h, cols, n, rmin, rmax, a) { for (let i = 0; i < n; i++) { const x = rnd() * w, y = rnd() * h, r = rmin + rnd() * (rmax - rmin); const gr = g.createRadialGradient(x, y, 0, x, y, r); const c = cols[i % cols.length]; gr.addColorStop(0, c.replace(')', `/${a})`).replace('rgb(', 'rgb(')); gr.addColorStop(1, c.replace(')', '/0)')); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); } }
// leaf textures shared (front/back) — x across leaf (0..1), y along leaf (0 = base, 1 = tip)
const LW = 256, LH = 1024;
function veinPaths(g, w, h, mid, sec, col, alpha) { g.strokeStyle = col; g.globalAlpha = alpha; g.lineCap = 'round';
  g.lineWidth = mid; g.beginPath(); g.moveTo(w / 2, h); g.lineTo(w / 2, 0); g.stroke();
  g.lineWidth = sec; for (let k = 0; k < 14; k++) { const y0 = h * (.92 - k * .062); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(w / 2, y0); g.quadraticCurveTo(w / 2 + s * w * .18, y0 - h * .03, w / 2 + s * w * .44, y0 - h * .085); g.stroke(); } } g.globalAlpha = 1; }
const leafFront = canvasTex(LW, LH, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#465a2a'); gr.addColorStop(.5, '#3f5326'); gr.addColorStop(1, '#4a5d2c'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  blotches(g, w, h, ['rgb(96 112 58)', 'rgb(52 66 30)', 'rgb(110 118 70)'], 140, 10, 60, .35);
  for (let i = 0; i < 4000; i++) { g.fillStyle = rnd() > .5 ? 'rgba(130,140,90,.10)' : 'rgba(30,40,15,.10)'; g.fillRect(rnd() * w, rnd() * h, 1.5, 1.5); }
  veinPaths(g, w, h, 5, 1.4, '#9aa36a', .55); veinPaths(g, w, h, 2, .6, '#c5c896', .5); });
const leafBack = canvasTex(LW, LH, (g, w, h) => { g.fillStyle = '#87927a'; g.fillRect(0, 0, w, h); blotches(g, w, h, ['rgb(170 176 152)', 'rgb(120 130 100)'], 120, 8, 40, .35);
  for (let i = 0; i < 12000; i++) { g.fillStyle = rnd() > .5 ? 'rgba(235,238,225,.25)' : 'rgba(120,130,100,.18)'; g.fillRect(rnd() * w, rnd() * h, 1, 1); }
  veinPaths(g, w, h, 7, 1.2, '#d8d9c0', .8); });
const leafHeightF = canvasTex(LW, LH, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); veinPaths(g, w, h, 6, 2, '#404040', .9); }, false);
const leafHeightB = canvasTex(LW, LH, (g, w, h) => { g.fillStyle = '#606060'; g.fillRect(0, 0, w, h); veinPaths(g, w, h, 8, 2, '#c0c0c0', .9); }, false);
const leafNF = normalFromHeight(leafHeightF.c, 3), leafNB = normalFromHeight(leafHeightB.c, 3);
const leafFrontM = new THREE.MeshPhysicalMaterial({ map: leafFront.t, normalMap: leafNF, roughness: .42, clearcoat: .35, clearcoatRoughness: .45, side: THREE.FrontSide });
const leafBackM = new THREE.MeshPhysicalMaterial({ map: leafBack.t, normalMap: leafNB, roughness: .85, sheen: .3, sheenRoughness: .6, sheenColor: new THREE.Color('#dfe4d2'), side: THREE.BackSide });
function oliveLeaf(len = 3, wid = .36, curl = .35, twist = .25) {
  const geo = new THREE.PlaneGeometry(1, 1, 20, 120); const p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) { const u = uv.getX(i), v = uv.getY(i); // u across, v along
    const prof = Math.pow(Math.sin(Math.PI * Math.min(1, v * 1.02)), .75) * (1 - .25 * v) * (v < .06 ? v / .06 : 1);
    const half = wid * prof; const x = (u - .5) * 2 * half; let y = v * len;
    const fold = -Math.abs(u - .5) * 2 * half * .35; // V fold at midrib
    const arch = Math.sin(v * Math.PI) * curl * .5 - v * v * curl; const edge = Math.sin(v * 40 + u * 3) * .008 * Math.abs(u - .5) * 2;
    const tw = (v - .5) * twist; const xx = x * Math.cos(tw) - (fold + edge) * Math.sin(tw), zz = x * Math.sin(tw) + (fold + edge) * Math.cos(tw) + arch;
    p.setXYZ(i, xx, y, zz); }
  geo.computeVertexNormals(); geo.computeTangents?.();
  const g = new THREE.Group(); const f = new THREE.Mesh(geo, leafFrontM), b = new THREE.Mesh(geo, leafBackM); f.castShadow = b.castShadow = true; f.receiveShadow = b.receiveShadow = true; g.add(f, b);
  const pet = new THREE.Mesh(new THREE.CylinderGeometry(.025, .035, .22, 8), new THREE.MeshStandardMaterial({ color: '#6f7a45', roughness: .7 })); pet.position.y = -.1; g.add(pet);
  return g;
}
function oliveFruit2(s = 1, tint = 0) {
  const tex = canvasTex(512, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, tint ? '#7a6a2a' : '#9aa63c'); gr.addColorStop(.6, tint ? '#6c7a2c' : '#7f9330'); gr.addColorStop(1, '#5e7222'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    blotches(g, w, h, ['rgb(170 178 80)', 'rgb(80 100 30)', tint ? 'rgb(90 50 60)' : 'rgb(120 140 50)'], 50, 10, 50, .4);
    for (let i = 0; i < 700; i++) { g.fillStyle = 'rgba(225,230,170,.55)'; g.beginPath(); g.arc(rnd() * w, rnd() * h, rnd() * 1.2 + .4, 0, 7); g.fill(); } });
  const bump = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); for (let i = 0; i < 400; i++) { g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.arc(rnd() * w, rnd() * h, 1, 0, 7); g.fill(); } }, false);
  const geo = new THREE.SphereGeometry(1, 64, 48); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setXYZ(i, p.getX(i) * .74 * (1 - y * .06), y, p.getZ(i) * .7); } geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ map: tex.t, normalMap: normalFromHeight(bump.c, 1.2), roughness: .28, clearcoat: .6, clearcoatRoughness: .3 }));
  m.scale.setScalar(s); m.castShadow = m.receiveShadow = true; return m;
}
function barkTwig(curve, r = .05) { const t = canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#7d7462'; g.fillRect(0, 0, w, h); for (let i = 0; i < 600; i++) { g.fillStyle = rnd() > .5 ? 'rgba(60,52,40,.35)' : 'rgba(170,160,140,.3)'; g.fillRect(rnd() * w, rnd() * h, 6 * rnd() + 1, 1); } });
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 60, r, 10), new THREE.MeshStandardMaterial({ map: t.t, roughness: .85 })); m.castShadow = m.receiveShadow = true; return m; }
function oliveBranch(withFruit = true) {
  const g = new THREE.Group(); const curve = new THREE.CatmullRomCurve3([V(-1.6, -1.4, 0), V(-.6, -.5, .1), V(.4, .3, 0), V(1.5, 1.1, -.1)]); g.add(barkTwig(curve, .045));
  const n = 12; for (let k = 0; k < n; k++) { const t = .12 + k / n * .86; const pt = curve.getPoint(t), tg = curve.getTangent(t); const side = k % 2 ? 1 : -1; const L = oliveLeaf(2.1 + rnd() * .9 - t * .6, .2 + rnd() * .05, .3 + rnd() * .4, (rnd() - .5) * 1.2);
    L.position.copy(pt); const ang = Math.atan2(tg.y, tg.x) - Math.PI / 2 + side * (.7 + rnd() * .3); L.rotation.set((k % 3 === 1 ? side * 2.3 : (rnd() - .5) * .9 + side * .25), (rnd() - .5) * .6, ang); g.add(L); }
  if (withFruit) [[.35, -.55, .45, 1.15, 0], [.5, -.45, -.1, 1, 0], [.25, -.8, .2, .95, 1]].forEach(([t, dy, dz, s, tint]) => { const pt = curve.getPoint(t); const o = oliveFruit2(.42 * s, tint); o.position.set(pt.x + .15, pt.y + dy, pt.z + dz); o.rotation.z = .3; g.add(o);
    g.add(barkTwig(new THREE.LineCurve3(pt.clone(), V(pt.x + .15, pt.y + dy + .4 * s, pt.z + dz)), .015)); });
  return g;
}
// ---- canola ----
const petalTex = canvasTex(256, 256, (g, w, h) => { const gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, '#f0a800'); gr.addColorStop(.25, '#ffcc00'); gr.addColorStop(1, '#ffd91a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(220,150,0,.45)'; g.lineWidth = 1.4; for (let k = -6; k <= 6; k++) { g.beginPath(); g.moveTo(w / 2, h); g.quadraticCurveTo(w / 2 + k * 9, h * .5, w / 2 + k * 19, 0); g.stroke(); }
  for (let i = 0; i < 1500; i++) { g.fillStyle = rnd() > .5 ? 'rgba(255,245,170,.25)' : 'rgba(230,160,0,.12)'; g.fillRect(rnd() * w, rnd() * h, 1.5, 1.5); } });
const petalH = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); g.strokeStyle = '#5a5a5a'; g.lineWidth = 2; for (let k = -6; k <= 6; k++) { g.beginPath(); g.moveTo(w / 2, h); g.quadraticCurveTo(w / 2 + k * 9, h * .5, w / 2 + k * 19, 0); g.stroke(); } }, false);
const petalM = new THREE.MeshPhysicalMaterial({ map: petalTex.t, normalMap: normalFromHeight(petalH.c, 2), roughness: .55, sheen: .8, sheenColor: new THREE.Color('#fff4b0'), sheenRoughness: .4, side: THREE.DoubleSide, emissive: '#3a2600', emissiveIntensity: .15 });
function petal2(len = .5, wid = .34) { const geo = new THREE.PlaneGeometry(1, 1, 12, 16); const p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) { const u = uv.getX(i), v = uv.getY(i); const prof = v < .35 ? .25 + v / .35 * .55 : .8 + .2 * Math.sin((v - .35) / .65 * Math.PI * .5); const tipRound = v > .8 ? Math.sqrt(Math.max(0, 1 - Math.pow((v - .8) / .2, 2))) : 1; const half = wid / 2 * prof * Math.max(.1, tipRound);
    const x = (u - .5) * 2 * half; const y = v * len; const cup = Math.pow((u - .5) * 2, 2) * .05 + v * v * .12; p.setXYZ(i, x, y, cup); }
  geo.computeVertexNormals(); const m = new THREE.Mesh(geo, petalM); m.castShadow = m.receiveShadow = true; return m; }
const greenM = new THREE.MeshPhysicalMaterial({ color: '#5d8a2a', roughness: .5, clearcoat: .2 });
function canolaFlower(s = 1) { const g = new THREE.Group();
  for (let k = 0; k < 4; k++) { const piv = new THREE.Group(); const pt = petal2(); pt.rotation.x = -Math.PI / 2 + .35; pt.position.y = .06; piv.add(pt); piv.rotation.y = k * Math.PI / 2 + .1 * rnd(); g.add(piv); }
  for (let k = 0; k < 4; k++) { const piv = new THREE.Group(); const sp = new THREE.Mesh(new THREE.SphereGeometry(.1, 10, 8), greenM); sp.scale.set(.5, 1.6, .3); sp.position.set(0, -.02, .1); sp.rotation.x = .6; piv.add(sp); piv.rotation.y = k * Math.PI / 2 + Math.PI / 4; g.add(piv); }
  const anM = new THREE.MeshStandardMaterial({ color: '#f0b400', roughness: .6 }), fiM = new THREE.MeshStandardMaterial({ color: '#f2d64a', roughness: .5 });
  for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; const fi = new THREE.Mesh(new THREE.CylinderGeometry(.008, .01, .2, 6), fiM); fi.position.set(Math.cos(a) * .035, .14, Math.sin(a) * .035); fi.rotation.set(Math.sin(a) * .25, 0, -Math.cos(a) * .25); g.add(fi);
    const an = new THREE.Mesh(new THREE.CapsuleGeometry(.018, .04, 4, 8), anM); an.position.set(Math.cos(a) * .06, .25, Math.sin(a) * .06); g.add(an); }
  const pis = new THREE.Mesh(new THREE.CylinderGeometry(.018, .025, .22, 8), greenM); pis.position.y = .12; g.add(pis);
  g.scale.setScalar(s); return g; }
function canolaRaceme() { const g = new THREE.Group(); const stemC = new THREE.CatmullRomCurve3([V(0, -2.4, 0), V(.08, -1.2, .05), V(-.05, 0, 0), V(.05, .9, 0)]);
  g.add(Object.assign(new THREE.Mesh(new THREE.TubeGeometry(stemC, 40, .045, 10), greenM), { castShadow: true }));
  // open flowers spiralling around upper stem
  for (let k = 0; k < 14; k++) { const t = .5 + k * .033; const pt = stemC.getPoint(t); const a = k * 2.4; const r = .5 - k * .025; const tip = V(pt.x + Math.cos(a) * r, pt.y + .15 + k * .02, pt.z + Math.sin(a) * r);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(pt, V((pt.x + tip.x) / 2, tip.y - .05, (pt.z + tip.z) / 2), tip), 12, .014, 6), greenM));
    const f = canolaFlower(1.15 - k * .03); f.position.copy(tip); f.lookAt(tip.clone().add(V(Math.cos(a) * .9, 1.2, Math.sin(a) * .9))); f.rotateX(Math.PI / 2); g.add(f); }
  // buds at top
  const budM = new THREE.MeshPhysicalMaterial({ color: '#c9c23a', roughness: .5 });
  for (let k = 0; k < 10; k++) { const a = k * 2.2, r = .06 + (k % 3) * .04; const b = new THREE.Mesh(new THREE.SphereGeometry(.055, 12, 10), k % 3 ? budM : greenM); b.scale.set(1, 1.5, 1); b.position.set(Math.cos(a) * r + .05, .95 + (k % 4) * .05, Math.sin(a) * r); b.castShadow = true; g.add(b); }
  // seed pods lower
  for (let k = 0; k < 5; k++) { const t = .3 + k * .05; const pt = stemC.getPoint(t); const a = k * 2.5; const pod = new THREE.Mesh(new THREE.CapsuleGeometry(.025, .55, 4, 8), greenM); pod.position.set(pt.x + Math.cos(a) * .2, pt.y + .25, pt.z + Math.sin(a) * .2); pod.rotation.set(Math.sin(a) * .5, 0, -Math.cos(a) * .5); pod.castShadow = true; g.add(pod); }
  return g; }
comp.olive2 = () => oliveBranch(true);
comp.leaf2 = () => { const g = new THREE.Group(); const c = new THREE.CatmullRomCurve3([V(-.9, -1, 0), V(0, 0, 0), V(.8, .9, -.05)]); g.add(barkTwig(c, .035)); [[.2, -1, .8], [.45, 1, .7], [.7, -1, .6], [.9, 1, .4]].forEach(([t, side, s]) => { const pt = c.getPoint(t); const L = oliveLeaf(2.4 * s + .6, .23, .4, (rnd() - .5) * .9); L.position.copy(pt); L.rotation.set(side > 0 ? 2.2 : .3, 0, Math.PI / 4 - Math.PI / 2 + side * .9); g.add(L); }); return g; };
comp.flower2 = () => canolaRaceme();
comp.leaf3 = () => { const g = oliveBranch(false); g.rotation.z = .5; return g; };
// shadows
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const _render = window.render;
window.render = (name) => {
  const scene = new THREE.Scene(); scene.environment = env; scene.environmentIntensity = .45;
  const key = new THREE.DirectionalLight('#fff3dc', 2.6); key.position.set(-3, 5, 4); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 4; key.shadow.bias = -.0005; key.shadow.normalBias = .02;
  Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: .1, far: 30 }); scene.add(key);
  const rim = new THREE.DirectionalLight('#ffffff', 1.1); rim.position.set(4, 2, -3); scene.add(rim); scene.add(new THREE.HemisphereLight('#fff8e8', '#8a6a30', .5));
  const obj = comp[name](); obj.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); scene.add(obj);
  const box = new THREE.Box3().setFromObject(obj); const sph = box.getBoundingSphere(new THREE.Sphere()); obj.position.sub(sph.center);
  const cam = new THREE.PerspectiveCamera(28, 1, .1, 100); const dist = sph.radius / Math.sin(THREE.MathUtils.degToRad(14)) * 1.02; cam.position.set(0, dist * .18, dist); cam.lookAt(0, 0, 0);
  renderer.setClearColor(0, 0); renderer.render(scene, cam); return renderer.domElement.toDataURL('image/png');
};
window.names = Object.keys(comp);

// ================= v3: realistic orange =================
function citrusFace() { const S = 1024, C = S / 2;
  const col = canvasTex(S, S, (g) => {
    g.fillStyle = '#e8740a'; g.beginPath(); g.arc(C, C, C, 0, 7); g.fill();               // zest edge
    const pith = g.createRadialGradient(C, C, C * .88, C, C, C * .955); pith.addColorStop(0, '#fff0d0'); pith.addColorStop(1, '#ffd796');
    g.fillStyle = pith; g.beginPath(); g.arc(C, C, C * .95, 0, 7); g.fill();
    const N = 11; for (let k = 0; k < N; k++) { const a0 = k / N * Math.PI * 2 + .018, a1 = (k + 1) / N * Math.PI * 2 - .018, am = (a0 + a1) / 2;
      g.save(); g.beginPath(); g.moveTo(C + Math.cos(am) * C * .07, C + Math.sin(am) * C * .07); g.arc(C, C, C * .9, a0, a1); g.closePath(); g.clip();
      const seg = g.createRadialGradient(C, C, C * .05, C, C, C * .9); seg.addColorStop(0, '#ffa526'); seg.addColorStop(.6, '#ff8a00'); seg.addColorStop(1, '#f57a00'); g.fillStyle = seg; g.fillRect(0, 0, S, S);
      for (let i = 0; i < 260; i++) { const r = C * (.1 + Math.sqrt(rnd()) * .79), a = a0 + rnd() * (a1 - a0); const x = C + Math.cos(a) * r, y = C + Math.sin(a) * r; const L = 10 + rnd() * 18;
        g.save(); g.translate(x, y); g.rotate(a); const vg = g.createLinearGradient(-L, 0, L, 0); vg.addColorStop(0, 'rgba(255,200,90,.0)'); vg.addColorStop(.5, rnd() > .5 ? 'rgba(255,214,120,.55)' : 'rgba(230,110,0,.45)'); vg.addColorStop(1, 'rgba(255,200,90,0)');
        g.fillStyle = vg; g.beginPath(); g.ellipse(0, 0, L, 3 + rnd() * 2.5, 0, 0, 7); g.fill(); g.restore(); }
      g.restore(); }
    g.fillStyle = '#fff1d6'; g.beginPath(); g.arc(C, C, C * .07, 0, 7); g.fill();
    for (let i = 0; i < 3; i++) { const a = rnd() * 7, r = C * (.25 + rnd() * .3); g.fillStyle = '#fff6e6'; g.beginPath(); g.ellipse(C + Math.cos(a) * r, C + Math.sin(a) * r, 14, 7, a, 0, 7); g.fill(); } // seeds
  });
  const h = canvasTex(512, 512, (g) => { const S2 = 512, C2 = 256; g.fillStyle = '#707070'; g.fillRect(0, 0, S2, S2); const N = 11;
    for (let k = 0; k < N; k++) { const a0 = k / N * Math.PI * 2 + .018, a1 = (k + 1) / N * Math.PI * 2 - .018; g.save(); g.beginPath(); g.moveTo(C2, C2); g.arc(C2, C2, C2 * .83, a0, a1); g.closePath(); g.clip();
      for (let i = 0; i < 160; i++) { const r = C2 * (.1 + Math.sqrt(rnd()) * .72), a = a0 + rnd() * (a1 - a0); g.save(); g.translate(C2 + Math.cos(a) * r, C2 + Math.sin(a) * r); g.rotate(a); const L = 5 + rnd() * 9; const vg = g.createRadialGradient(0, 0, 0, 0, 0, L); vg.addColorStop(0, 'rgba(255,255,255,.7)'); vg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = vg; g.beginPath(); g.ellipse(0, 0, L, 2.5, 0, 0, 7); g.fill(); g.restore(); }
      g.restore(); } }, false);
  return new THREE.MeshPhysicalMaterial({ map: col.t, normalMap: normalFromHeight(h.c, 2.5), roughness: .22, clearcoat: 1, clearcoatRoughness: .12, sheen: .4, sheenColor: new THREE.Color('#ffd27a') });
}
function peelMat() { const t = canvasTex(512, 512, (g, w, hh) => { g.fillStyle = '#f27c06'; g.fillRect(0, 0, w, hh); blotches(g, w, hh, ['rgb(255 150 40)', 'rgb(220 100 0)'], 80, 10, 50, .35); for (let i = 0; i < 6000; i++) { g.fillStyle = rnd() > .5 ? 'rgba(255,190,90,.35)' : 'rgba(190,80,0,.3)'; g.beginPath(); g.arc(rnd() * w, rnd() * hh, rnd() * 1.4 + .3, 0, 7); g.fill(); } });
  const b = canvasTex(512, 512, (g, w, hh) => { g.fillStyle = '#909090'; g.fillRect(0, 0, w, hh); for (let i = 0; i < 9000; i++) { g.fillStyle = 'rgba(40,40,40,.5)'; g.beginPath(); g.arc(rnd() * w, rnd() * hh, rnd() * 1.6 + .5, 0, 7); g.fill(); } }, false);
  t.t.wrapS = t.t.wrapT = THREE.RepeatWrapping; return new THREE.MeshPhysicalMaterial({ map: t.t, normalMap: normalFromHeight(b.c, 2.2), roughness: .38, clearcoat: .5, clearcoatRoughness: .35 }); }
const pithM = new THREE.MeshStandardMaterial({ color: '#fff1d8', roughness: .8 });
function orangeHalf() { const g = new THREE.Group(); const faceM = citrusFace(), peel = peelMat();
  const h = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 48, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), peel); h.scale.set(1, .92, 1); g.add(h);
  const f = new THREE.Mesh(new THREE.CircleGeometry(1, 128), faceM); f.rotation.x = -Math.PI / 2; f.position.y = .001; g.add(f); return g; }
function orangeSlice(th = .16) { const g = new THREE.Group(); const faceM = citrusFace(), peel = peelMat();
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, th, 128, 1, true), peel); g.add(rim);
  [1, -1].forEach(s => { const f = new THREE.Mesh(new THREE.CircleGeometry(1, 128), faceM); f.rotation.x = -s * Math.PI / 2; f.position.y = s * th / 2; g.add(f); }); return g; }
comp.orange3 = () => { const g = new THREE.Group(); const h = orangeHalf(); h.rotation.set(.45, 0, .15); g.add(h);
  const s = orangeSlice(); s.scale.setScalar(.78); s.position.set(1.25, -.55, .5); s.rotation.set(.95, .2, -.35); g.add(s);
  const L = oliveLeaf(1.7, .5, .25, .2); L.traverse(o => { if (o.material === leafFrontM) o.material = leafFrontM.clone(); }); L.position.set(-.3, .75, -.5); L.rotation.set(-.4, 0, -.9); g.add(L); return g; };
comp.slice3 = () => { const s = orangeSlice(); s.rotation.set(.85, .3, -.25); const g = new THREE.Group(); g.add(s); return g; };
window.names = Object.keys(comp);

// ================= v4: kaffir lime (มะกรูด) =================
function hash3(x, y, z) { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x, y, z) { const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi; const f = t => t * t * (3 - 2 * t); let r = 0;
  for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let c = 0; c < 2; c++) { const w = (a ? f(xf) : 1 - f(xf)) * (b ? f(yf) : 1 - f(yf)) * (c ? f(zf) : 1 - f(zf)); r += w * hash3(xi + a, yi + b, zi + c); } return r; }
const kPeelTex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#4f7a1e'; g.fillRect(0, 0, w, h); blotches(g, w, h, ['rgb(120 160 50)', 'rgb(50 90 20)', 'rgb(150 170 60)'], 120, 10, 60, .4); for (let i = 0; i < 7000; i++) { g.fillStyle = rnd() > .5 ? 'rgba(170,200,90,.3)' : 'rgba(30,60,10,.3)'; g.beginPath(); g.arc(rnd() * w, rnd() * h, rnd() * 1.3 + .3, 0, 7); g.fill(); } });
const kPeelM = new THREE.MeshPhysicalMaterial({ map: kPeelTex.t, roughness: .45, clearcoat: .5, clearcoatRoughness: .4 });
function bumpySphere(thetaStart = 0, thetaLen = Math.PI) { const geo = new THREE.SphereGeometry(1, 160, 100, 0, Math.PI * 2, thetaStart, thetaLen); const p = geo.attributes.position; const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = vnoise(v.x * 5, v.y * 5, v.z * 5) * .7 + vnoise(v.x * 11, v.y * 11, v.z * 11) * .3; const wr = .055 * Math.pow(n, 1.6) + .02 * vnoise(v.x * 20, v.y * 20, v.z * 20);
    const neck = v.y > .75 ? (v.y - .75) * .5 : 0; v.multiplyScalar(1 + wr); v.y += neck; if (thetaStart > 0 && Math.abs(v.y) < .02) {} p.setXYZ(i, v.x, v.y * 1.05, v.z); }
  geo.computeVertexNormals(); return geo; }
function kaffirFaceMat() { const S = 1024, C = S / 2; const col = canvasTex(S, S, (g) => {
    g.fillStyle = '#3f6a18'; g.beginPath(); g.arc(C, C, C, 0, 7); g.fill(); g.fillStyle = '#eef0c8'; g.beginPath(); g.arc(C, C, C * .93, 0, 7); g.fill();
    const N = 10; for (let k = 0; k < N; k++) { const a0 = k / N * Math.PI * 2 + .03, a1 = (k + 1) / N * Math.PI * 2 - .03; g.save(); g.beginPath(); g.moveTo(C, C); g.arc(C, C, C * .8, a0, a1); g.closePath(); g.clip();
      const seg = g.createRadialGradient(C, C, C * .05, C, C, C * .8); seg.addColorStop(0, '#e3e79a'); seg.addColorStop(1, '#c8d468'); g.fillStyle = seg; g.fillRect(0, 0, S, S);
      for (let i = 0; i < 220; i++) { const r = C * (.1 + Math.sqrt(rnd()) * .69), a = a0 + rnd() * (a1 - a0); g.save(); g.translate(C + Math.cos(a) * r, C + Math.sin(a) * r); g.rotate(a); const L = 9 + rnd() * 15; const vg = g.createLinearGradient(-L, 0, L, 0); vg.addColorStop(0, 'rgba(240,245,190,0)'); vg.addColorStop(.5, rnd() > .5 ? 'rgba(245,250,200,.6)' : 'rgba(170,190,60,.45)'); vg.addColorStop(1, 'rgba(240,245,190,0)'); g.fillStyle = vg; g.beginPath(); g.ellipse(0, 0, L, 3 + rnd() * 2, 0, 0, 7); g.fill(); g.restore(); }
      g.restore(); }
    g.fillStyle = '#f4f2d6'; g.beginPath(); g.arc(C, C, C * .09, 0, 7); g.fill(); });
  return new THREE.MeshPhysicalMaterial({ map: col.t, roughness: .25, clearcoat: 1, clearcoatRoughness: .15 }); }
function kaffirWhole() { const m = new THREE.Mesh(bumpySphere(), kPeelM); m.scale.set(.95, 1, .95); const g = new THREE.Group(); g.add(m);
  const st = new THREE.Mesh(new THREE.CylinderGeometry(.03, .05, .2, 8), new THREE.MeshStandardMaterial({ color: '#5a4a2a', roughness: .8 })); st.position.y = 1.18; g.add(st); return g; }
function kaffirHalf() { const g = new THREE.Group(); const h = new THREE.Mesh(bumpySphere(Math.PI / 2, Math.PI / 2), kPeelM); g.add(h);
  const f = new THREE.Mesh(new THREE.CircleGeometry(1.045, 128), kaffirFaceMat()); f.rotation.x = -Math.PI / 2; f.position.y = .002; g.add(f); return g; }
// double (hourglass) kaffir leaf: petiole wing + blade, glossy dark green
const kLeafFront = canvasTex(LW, LH, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#2f5a1a'); gr.addColorStop(.5, '#2a5216'); gr.addColorStop(1, '#33601c'); g.fillStyle = gr; g.fillRect(0, 0, w, h); blotches(g, w, h, ['rgb(70 110 40)', 'rgb(30 60 15)'], 100, 10, 50, .35); veinPaths(g, w, h, 5, 1.2, '#7fa24e', .6); });
const kLeafFM = new THREE.MeshPhysicalMaterial({ map: kLeafFront.t, normalMap: leafNF, roughness: .25, clearcoat: .9, clearcoatRoughness: .2, side: THREE.FrontSide });
const kLeafBack = canvasTex(LW, LH, (g, w, h) => { g.fillStyle = '#6f8f45'; g.fillRect(0, 0, w, h); veinPaths(g, w, h, 7, 1.2, '#b6c98a', .7); });
const kLeafBM = new THREE.MeshPhysicalMaterial({ map: kLeafBack.t, normalMap: leafNB, roughness: .6, side: THREE.BackSide });
function kaffirLeaf(len = 3.2, wid = .62) { const geo = new THREE.PlaneGeometry(1, 1, 24, 140); const p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) { const u = uv.getX(i), v = uv.getY(i); const sp = .42; // lower wing 0..sp, waist, upper blade sp..1
    let prof = v < sp ? Math.sin(Math.PI * (v / sp)) * .8 * (v < .04 ? v / .04 : 1) : Math.pow(Math.sin(Math.PI * ((v - sp) / (1 - sp))), .8);
    prof = Math.max(prof, .04); const half = wid * prof; const x = (u - .5) * 2 * half; const y = v * len; const fold = -Math.abs(u - .5) * 2 * half * .25; const arch = Math.sin(v * Math.PI) * .25 - v * v * .2;
    p.setXYZ(i, x, y, fold + arch); }
  geo.computeVertexNormals(); const g = new THREE.Group(); g.add(new THREE.Mesh(geo, kLeafFM), new THREE.Mesh(geo, kLeafBM)); return g; }
comp.kaffir = () => { const g = new THREE.Group(); const w = kaffirWhole(); w.position.set(-.55, .15, -.2); w.rotation.set(.2, 0, .15); g.add(w);
  const h = kaffirHalf(); h.scale.setScalar(.92); h.position.set(.8, -.4, .5); h.rotation.set(.6, 0, -.25); g.add(h);
  const L = kaffirLeaf(); L.scale.setScalar(.55); L.position.set(-.1, .9, -.7); L.rotation.set(-.5, .2, -1.0); g.add(L); return g; };
comp.kaffirhalf = () => { const g = new THREE.Group(); const h = kaffirHalf(); h.rotation.set(.55, 0, -.2); g.add(h); return g; };
comp.kaffirleaf = () => { const g = new THREE.Group(); const L = kaffirLeaf(); L.rotation.set(-.3, .3, -.6); g.add(L); return g; };
window.names = Object.keys(comp);

// ================= v5: vitamin C powder + molecule =================
function powderHeap() { const g = new THREE.Group();
  const prof = []; for (let i = 0; i <= 40; i++) { const t = i / 40; const r = 1.6 * (1 - t) + .001; prof.push(new THREE.Vector2(r, 1.05 * (1 - Math.pow(r / 1.6, 1.6)))); }
  const heapGeo = new THREE.LatheGeometry(prof, 96); const p = heapGeo.attributes.position; const v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = vnoise(v.x * 4, v.y * 4, v.z * 4); p.setY(i, v.y + (n - .5) * .08 * Math.min(1, v.y * 3)); } heapGeo.computeVertexNormals();
  const heapTex = canvasTex(256, 256, (gg, w, h) => { gg.fillStyle = '#f4f2ec'; gg.fillRect(0, 0, w, h); for (let i = 0; i < 8000; i++) { gg.fillStyle = rnd() > .5 ? 'rgba(255,255,255,.8)' : 'rgba(200,198,190,.35)'; gg.fillRect(rnd() * w, rnd() * h, 1, 1); } });
  heapTex.t.wrapS = heapTex.t.wrapT = THREE.RepeatWrapping; heapTex.t.repeat.set(4, 2);
  const hb = canvasTex(256, 256, (gg, w, h) => { gg.fillStyle = '#808080'; gg.fillRect(0, 0, w, h); for (let i = 0; i < 6000; i++) { gg.fillStyle = rnd() > .5 ? 'rgba(255,255,255,.6)' : 'rgba(0,0,0,.5)'; gg.fillRect(rnd() * w, rnd() * h, 1.5, 1.5); } }, false);
  const hn = normalFromHeight(hb.c, 3); hn.wrapS = hn.wrapT = THREE.RepeatWrapping; hn.repeat.set(4, 2);
  const heap = new THREE.Mesh(heapGeo, new THREE.MeshPhysicalMaterial({ map: heapTex.t, normalMap: hn, roughness: .7, sheen: .6, sheenColor: new THREE.Color('#ffffff') })); g.add(heap);
  // crystals on surface + scattered
  const cg = new THREE.OctahedronGeometry(.05, 0); cg.scale(1, 1.8, .7);
  const cm = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .12, metalness: 0, transmission: 0, clearcoat: 1, specularIntensity: 1, sheen: .5 });
  const N = 420, inst = new THREE.InstancedMesh(cg, cm, N); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < N; i++) { const a = rnd() * Math.PI * 2; let r, y; if (i < 340) { r = Math.sqrt(rnd()) * 1.55; y = 1.05 * (1 - Math.pow(r / 1.6, 1.6)) + .01; } else { r = 1.6 + rnd() * .9; y = .02; }
    e.set(rnd() * 3, rnd() * 3, rnd() * 3); q.setFromEuler(e); const s = .5 + rnd() * 1.1; m4.compose(V(Math.cos(a) * r, y, Math.sin(a) * r), q, V(s, s, s)); inst.setMatrixAt(i, m4); }
  g.add(inst); return g; }
function ascorbicMolecule() { const g = new THREE.Group();
  const CM = new THREE.MeshPhysicalMaterial({ color: '#3a3a3c', roughness: .25, clearcoat: 1 }), OM = new THREE.MeshPhysicalMaterial({ color: '#e0322a', roughness: .22, clearcoat: 1 }), HM = new THREE.MeshPhysicalMaterial({ color: '#f5f5f2', roughness: .25, clearcoat: 1 }), BM = new THREE.MeshPhysicalMaterial({ color: '#c9c9c4', roughness: .3, metalness: .2, clearcoat: .8 });
  const A = { C1: V(0, 1, 0), C2: V(-.95, .31, .05), C3: V(-.59, -.81, 0), C4: V(.59, -.81, -.05), O5: V(.95, .31, 0), O1: V(0, 2.25, 0), O2: V(-2.15, .72, .2), O3: V(-1.3, -1.95, .1), C5: V(1.35, -1.95, .45), O6: V(2.6, -1.5, .9), C6: V(1.25, -3.35, -.2), O7: V(2.3, -4.15, 0) };
  const H = { H2: V(-2.6, 1.55, .3), H3: V(-2.2, -1.75, .4), H6: V(3.15, -2.2, 1.2), H7: V(2.05, -5.0, .4), H4: V(.75, -.9, -1.05), H5: V(1.1, -1.85, 1.5) };
  const bond = (a, b, off = 0) => { const d = b.clone().sub(a); const c = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, d.length(), 16), BM); c.position.copy(a).add(b).multiplyScalar(.5); c.quaternion.setFromUnitVectors(V(0, 1, 0), d.clone().normalize());
    if (off) { const perp = V(-d.y, d.x, 0).normalize().multiplyScalar(off); c.position.add(perp); } g.add(c); };
  [['C1', 'C2'], ['C3', 'C4'], ['C4', 'O5'], ['O5', 'C1'], ['C2', 'O2'], ['C3', 'O3'], ['C4', 'C5'], ['C5', 'O6'], ['C5', 'C6'], ['C6', 'O7']].forEach(([a, b]) => bond(A[a], A[b]));
  [['C1', 'O1'], ['C2', 'C3']].forEach(([a, b]) => { bond(A[a], A[b], .1); bond(A[a], A[b], -.1); });
  [['O2', 'H2'], ['O3', 'H3'], ['O6', 'H6'], ['O7', 'H7'], ['C4', 'H4'], ['C5', 'H5']].forEach(([a, b]) => bond(A[a], H[b]));
  for (const [k, p] of Object.entries(A)) { const s = new THREE.Mesh(new THREE.SphereGeometry(k[0] === 'O' ? .34 : .36, 48, 32), k[0] === 'O' ? OM : CM); s.position.copy(p); g.add(s); }
  for (const p of Object.values(H)) { const s = new THREE.Mesh(new THREE.SphereGeometry(.22, 32, 24), HM); s.position.copy(p); g.add(s); }
  return g; }
function woodDish() { const prof = [[0, -.32], [1.5, -.32], [2.05, -.05], [2.15, .12], [2.0, .12], [1.85, -.02], [1.4, -.2], [0, -.2]].map(([x, y]) => new THREE.Vector2(x, y));
  const t = canvasTex(512, 128, (gg, w, h) => { gg.fillStyle = '#a86e3c'; gg.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { gg.strokeStyle = rnd() > .5 ? 'rgba(90,50,20,.35)' : 'rgba(200,150,100,.3)'; gg.lineWidth = 1 + rnd() * 2; gg.beginPath(); const y = rnd() * h; gg.moveTo(0, y); for (let x = 0; x < w; x += 16) gg.lineTo(x, y + Math.sin(x * .02 + i) * 4); gg.stroke(); } });
  return new THREE.Mesh(new THREE.LatheGeometry(prof, 96), new THREE.MeshPhysicalMaterial({ map: t.t, roughness: .55, clearcoat: .4 })); }
comp.powder = () => { const g = new THREE.Group(); const d = woodDish(); g.add(d); const h = powderHeap(); h.position.y = -.2; g.add(h); g.rotation.x = .42; return g; };
comp.vcmol = () => { const g = ascorbicMolecule(); g.rotation.set(.3, .5, .15); return g; };
window.names = Object.keys(comp);

// ================= v6: full-scene wheel photo for vitamin C (glass bowl of powder) =================
function bgTex() { return tex(1024, 1024, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#fff6dc'); gr.addColorStop(.45, '#f6d98a'); gr.addColorStop(1, '#d9a53c'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const sun = g.createRadialGradient(w * .78, h * .12, 0, w * .78, h * .12, w * .6); sun.addColorStop(0, 'rgba(255,255,240,1)'); sun.addColorStop(.3, 'rgba(255,240,190,.6)'); sun.addColorStop(1, 'rgba(255,230,160,0)'); g.fillStyle = sun; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 60; i++) { const x = rnd() * w, y = rnd() * h * .7, r = 12 + rnd() * 46; const b = g.createRadialGradient(x, y, 0, x, y, r); b.addColorStop(0, 'rgba(255,252,230,.55)'); b.addColorStop(.7, 'rgba(255,245,200,.25)'); b.addColorStop(1, 'rgba(255,240,190,0)'); g.fillStyle = b; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
}); }
function glassBowl() { const prof = []; for (let i = 0; i <= 24; i++) { const t = i / 24; const a = t * Math.PI / 2; prof.push(new THREE.Vector2(.3 + 1.9 * Math.sin(a), -1.1 * Math.cos(a) + 1.1)); }
  const inner = prof.map(p => new THREE.Vector2(Math.max(0, p.x - .09), p.y + .09)).reverse(); const all = [new THREE.Vector2(0, 0), ...prof, new THREE.Vector2(2.2, 1.12), ...inner, new THREE.Vector2(0, .09)];
  return new THREE.Mesh(new THREE.LatheGeometry(all, 128), new THREE.MeshPhysicalMaterial({ color: '#ffffff', transmission: 1, thickness: .25, ior: 1.5, roughness: .04, clearcoat: 1, specularIntensity: 1, envMapIntensity: 1.4 })); }
function woodSpoon() { const g = new THREE.Group(); const mat = new THREE.MeshPhysicalMaterial({ color: '#b98048', roughness: .5, clearcoat: .3 });
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(.5, 48, 24, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat); bowl.scale.set(1, .45, .78); bowl.material.side = THREE.DoubleSide; g.add(bowl);
  const handle = new THREE.Mesh(new THREE.CapsuleGeometry(.07, 2.4, 8, 16), mat); handle.rotation.z = Math.PI / 2 - .12; handle.scale.set(1, 1, .6); handle.position.set(1.6, .12, 0); g.add(handle);
  const h = powderHeap(); h.scale.set(.27, .22, .22); h.position.y = -.12; g.add(h); return g; }
comp.vcscene = () => { const g = new THREE.Group();
  const table = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshPhysicalMaterial({ map: tex(512, 512, (gg, w, h) => { gg.fillStyle = '#e9cf9a'; gg.fillRect(0, 0, w, h); for (let i = 0; i < 120; i++) { gg.strokeStyle = rnd() > .5 ? 'rgba(160,110,50,.18)' : 'rgba(255,240,210,.25)'; gg.lineWidth = 1 + rnd() * 3; gg.beginPath(); const y = rnd() * h; gg.moveTo(0, y); for (let x = 0; x < w; x += 16) gg.lineTo(x, y + Math.sin(x * .015 + i) * 5); gg.stroke(); } }), roughness: .55, clearcoat: .2 }));
  table.rotation.x = -Math.PI / 2; table.userData.noFit = true; g.add(table);
  const b = glassBowl(); g.add(b); const h = powderHeap(); h.scale.set(1.12, 1.05, 1.12); h.position.y = .1; g.add(h);
  const sp = woodSpoon(); sp.position.set(1.5, .12, 2.1); sp.rotation.y = -.5; sp.scale.setScalar(1.15); g.add(sp);
  // scattered crystals on table
  const cg = new THREE.OctahedronGeometry(.05, 0); cg.scale(1, 1.8, .7); const cm = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .12, clearcoat: 1 });
  const N = 160, inst = new THREE.InstancedMesh(cg, cm, N); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < N; i++) { const a = rnd() * Math.PI * 2, r = 2.3 + Math.pow(rnd(), 2) * 1.8; e.set(rnd() * 3, rnd() * 3, rnd() * 3); q.setFromEuler(e); const s = .6 + rnd(); m4.compose(V(Math.cos(a) * r + .6, .03, Math.sin(a) * r * .8 + .9), q, V(s, s, s)); inst.setMatrixAt(i, m4); }
  g.add(inst); return g; };
window.renderScene = (name) => {
  const scene = new THREE.Scene(); scene.environment = env; scene.environmentIntensity = .6; scene.background = bgTex();
  const key = new THREE.DirectionalLight('#fff1d0', 3.0); key.position.set(4, 7, -3); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 6; key.shadow.bias = -.0005; key.shadow.normalBias = .02;
  Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: .1, far: 30 }); scene.add(key);
  const fill = new THREE.DirectionalLight('#ffffff', 1.0); fill.position.set(-4, 3, 5); scene.add(fill); scene.add(new THREE.HemisphereLight('#fff8e8', '#b08840', .6));
  const obj = comp[name](); obj.traverse(o => { if (o.isMesh) { o.castShadow = !o.userData.noShadow; o.receiveShadow = true; } }); scene.add(obj);
  const cam = new THREE.PerspectiveCamera(34, 1, .1, 200); cam.position.set(0, 3.6, 10.8); cam.lookAt(.45, .75, .7);
  renderer.setClearColor(0, 1); renderer.render(scene, cam); return renderer.domElement.toDataURL('image/png');
};
window.names = Object.keys(comp);

// v6b: finer powder, smaller crystals
function finePowder(R = 1.6, H = 1.0, N = 3500, cs = .022) { const g = new THREE.Group();
  const prof = []; for (let i = 0; i <= 40; i++) { const t = i / 40; const r = R * (1 - t) + .001; prof.push(new THREE.Vector2(r, H * (1 - Math.pow(r / R, 2.2)))); }
  const geo = new THREE.LatheGeometry(prof, 128); const p = geo.attributes.position; const v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = vnoise(v.x * 6, v.y * 6, v.z * 6); p.setY(i, v.y + (n - .5) * .05 * Math.min(1, v.y * 3)); } geo.computeVertexNormals();
  const hb = canvasTex(512, 512, (gg, w, h) => { gg.fillStyle = '#808080'; gg.fillRect(0, 0, w, h); for (let i = 0; i < 40000; i++) { gg.fillStyle = rnd() > .5 ? 'rgba(255,255,255,.7)' : 'rgba(0,0,0,.6)'; gg.fillRect(rnd() * w, rnd() * h, 1, 1); } }, false);
  const hn = normalFromHeight(hb.c, 4); hn.wrapS = hn.wrapT = THREE.RepeatWrapping; hn.repeat.set(6, 3);
  g.add(new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color: '#fbfaf7', normalMap: hn, roughness: .62, sheen: 1, sheenColor: new THREE.Color('#ffffff'), sheenRoughness: .4 })));
  const cg = new THREE.OctahedronGeometry(cs, 0); cg.scale(1, 1.5, .8); const cm = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .08, clearcoat: 1, specularIntensity: 1 });
  const inst = new THREE.InstancedMesh(cg, cm, N); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < N; i++) { const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * R * .98, y = H * (1 - Math.pow(r / R, 2.2)) + .005; e.set(rnd() * 3, rnd() * 3, rnd() * 3); q.setFromEuler(e); const s = .5 + rnd(); m4.compose(V(Math.cos(a) * r, y, Math.sin(a) * r), q, V(s, s, s)); inst.setMatrixAt(i, m4); }
  g.add(inst); return g; }
comp.vcscene2 = () => { const g = new THREE.Group();
  const table = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshPhysicalMaterial({ color: '#f3e3c0', roughness: .5, clearcoat: .3 })); table.rotation.x = -Math.PI / 2; g.add(table);
  const b = glassBowl(); g.add(b); const h = finePowder(1.95, 1.15); h.position.y = .1; g.add(h);
  const sp = new THREE.Group(); const mat = new THREE.MeshPhysicalMaterial({ color: '#b98048', roughness: .5, clearcoat: .3 });
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(.5, 48, 24, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat); bowl.material.side = THREE.DoubleSide; bowl.scale.set(1, .45, .78); bowl.position.y = .23; sp.add(bowl);
  const handle = new THREE.Mesh(new THREE.CapsuleGeometry(.07, 2.4, 8, 16), mat); handle.rotation.z = Math.PI / 2 - .12; handle.position.set(1.6, .35, 0); sp.add(handle);
  const sh = finePowder(.42, .2, 500, .016); sh.position.y = .12; sp.add(sh);
  sp.position.set(2.0, 0, 2.0); sp.rotation.y = -.45; g.add(sp);
  const cg = new THREE.OctahedronGeometry(.02, 0); const cm = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .1, clearcoat: 1 });
  const N = 260, inst = new THREE.InstancedMesh(cg, cm, N); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < N; i++) { const a = rnd() * Math.PI * 2, r = 2.3 + Math.pow(rnd(), 3) * 1.5; e.set(rnd() * 3, rnd() * 3, rnd() * 3); q.setFromEuler(e); const s = .6 + rnd(); m4.compose(V(Math.cos(a) * r, .02, Math.sin(a) * r), q, V(s, s, s)); inst.setMatrixAt(i, m4); }
  g.add(inst); return g; };
window.names = Object.keys(comp);

// v6c: powder filling bowl interior, deeper bowl, wood table, lower camera
function bowlProf(t) { const a = t * Math.PI / 2; return [.95 + 1.25 * Math.sin(a), 1.35 - 1.35 * Math.cos(a)]; }
function glassBowl2() { const out = []; for (let i = 0; i <= 32; i++) { const [r, y] = bowlProf(i / 32); out.push(new THREE.Vector2(r, y)); }
  const inn = out.map(p => new THREE.Vector2(Math.max(0, p.x - .1), p.y + .12)).reverse();
  const all = [new THREE.Vector2(0, 0), ...out, new THREE.Vector2(2.22, 1.37), new THREE.Vector2(2.12, 1.4), ...inn.slice(1), new THREE.Vector2(0, .12)];
  return new THREE.Mesh(new THREE.LatheGeometry(all, 128), new THREE.MeshPhysicalMaterial({ color: '#f4fbff', transmission: 1, thickness: .35, ior: 1.5, roughness: .03, clearcoat: 1, specularIntensity: 1, envMapIntensity: 1.6 })); }
function bowlPowder(fill = 1.05, dome = .5, N = 3000) { const g = new THREE.Group(); const prof = [new THREE.Vector2(0, .13)];
  for (let i = 0; i <= 24; i++) { const [r, y] = bowlProf(i / 24); const yy = y + .12; if (yy > fill) break; prof.push(new THREE.Vector2(r - .11, yy)); }
  const R = prof[prof.length - 1].x; for (let i = 0; i <= 30; i++) { const r = R * (1 - i / 30) + .0005; prof.push(new THREE.Vector2(r, fill + dome * (1 - Math.pow(r / R, 2)))); }
  const geo = new THREE.LatheGeometry(prof, 128); const p = geo.attributes.position; const v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (v.y > fill - .02) { const n = vnoise(v.x * 5, v.y * 5, v.z * 5); p.setY(i, v.y + (n - .5) * .07); } } geo.computeVertexNormals();
  const hb = canvasTex(512, 512, (gg, w, h) => { gg.fillStyle = '#808080'; gg.fillRect(0, 0, w, h); for (let i = 0; i < 40000; i++) { gg.fillStyle = rnd() > .5 ? 'rgba(255,255,255,.7)' : 'rgba(0,0,0,.6)'; gg.fillRect(rnd() * w, rnd() * h, 1, 1); } }, false);
  const hn = normalFromHeight(hb.c, 4); hn.wrapS = hn.wrapT = THREE.RepeatWrapping; hn.repeat.set(6, 3);
  g.add(new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color: '#fbfaf7', normalMap: hn, roughness: .62, sheen: 1, sheenColor: new THREE.Color('#ffffff'), sheenRoughness: .4 })));
  const cg = new THREE.OctahedronGeometry(.022, 0); cg.scale(1, 1.5, .8); const cm = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .08, clearcoat: 1 });
  const inst = new THREE.InstancedMesh(cg, cm, N); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < N; i++) { const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * R * .97, y = fill + dome * (1 - Math.pow(r / R, 2)) + .01; e.set(rnd() * 3, rnd() * 3, rnd() * 3); q.setFromEuler(e); const s = .5 + rnd(); m4.compose(V(Math.cos(a) * r, y, Math.sin(a) * r), q, V(s, s, s)); inst.setMatrixAt(i, m4); }
  g.add(inst); return g; }
comp.vcscene3 = () => { const g = new THREE.Group();
  const wood = tex(1024, 1024, (gg, w, h) => { gg.fillStyle = '#c99a5e'; gg.fillRect(0, 0, w, h); for (let i = 0; i < 220; i++) { gg.strokeStyle = rnd() > .5 ? 'rgba(120,70,30,.22)' : 'rgba(255,225,170,.22)'; gg.lineWidth = 1 + rnd() * 4; gg.beginPath(); const y = rnd() * h; gg.moveTo(0, y); for (let x = 0; x < w; x += 16) gg.lineTo(x, y + Math.sin(x * .01 + i) * 6); gg.stroke(); } });
  wood.wrapS = wood.wrapT = THREE.RepeatWrapping; wood.repeat.set(1, 1);
  const table = new THREE.Mesh(new THREE.PlaneGeometry(14, 9), new THREE.MeshPhysicalMaterial({ map: wood, roughness: .6, clearcoat: 0 })); table.rotation.x = -Math.PI / 2; table.position.z = 1.2; g.add(table);
  g.add(glassBowl2()); g.add(bowlPowder());
  const cs = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: tex(256, 256, (gg, w, h) => { const r = gg.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); r.addColorStop(0, 'rgba(60,32,8,.75)'); r.addColorStop(.33, 'rgba(60,32,8,.6)'); r.addColorStop(.4, 'rgba(60,32,8,.22)'); r.addColorStop(.55, 'rgba(60,32,8,0)'); gg.fillStyle = r; gg.fillRect(0, 0, w, h); }) }));
  cs.rotation.x = -Math.PI / 2; cs.position.y = .005; cs.castShadow = false; cs.userData.noShadow = true; g.add(cs);
  const sp = new THREE.Group(); const mat = new THREE.MeshPhysicalMaterial({ color: '#8a5630', roughness: .5, clearcoat: .3 });
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(.5, 48, 24, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat); bowl.material.side = THREE.DoubleSide; bowl.scale.set(1, .45, .78); bowl.position.y = .23; sp.add(bowl);
  const handle = new THREE.Mesh(new THREE.CapsuleGeometry(.07, 2.4, 8, 16), mat); handle.rotation.z = Math.PI / 2 - .12; handle.position.set(1.6, .35, 0); sp.add(handle);
  const sh = finePowder(.42, .2, 500, .016); sh.position.y = .12; sp.add(sh); sp.position.set(2.0, 0, 2.4); sp.rotation.y = -.35; g.add(sp);
  const cg = new THREE.OctahedronGeometry(.02, 0); const cm = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .1, clearcoat: 1 });
  const N = 220, inst = new THREE.InstancedMesh(cg, cm, N); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < N; i++) { const a = rnd() * Math.PI * 2, r = 2.35 + Math.pow(rnd(), 3) * 1.4; e.set(rnd() * 3, rnd() * 3, rnd() * 3); q.setFromEuler(e); const s = .6 + rnd(); m4.compose(V(Math.cos(a) * r, .02, Math.sin(a) * r), q, V(s, s, s)); inst.setMatrixAt(i, m4); }
  g.add(inst); return g; };
window.names = Object.keys(comp);

// v7: close-up heap matching wheel photo style (sunny field bokeh)
function fieldTex() { return tex(1024, 1024, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#cfe6f5'); gr.addColorStop(.3, '#fff4d6'); gr.addColorStop(.45, '#e9d27a'); gr.addColorStop(.6, '#a9b84a'); gr.addColorStop(1, '#7d9a34'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(120,150,110,.35)'; g.beginPath(); g.moveTo(0, h * .36); for (let x = 0; x <= w; x += 32) g.lineTo(x, h * .34 - Math.sin(x * .006) * 30 - Math.sin(x * .017) * 12); g.lineTo(w, h * .45); g.lineTo(0, h * .45); g.fill();
  const sun = g.createRadialGradient(w * .8, h * .2, 0, w * .8, h * .2, w * .5); sun.addColorStop(0, 'rgba(255,255,245,1)'); sun.addColorStop(.25, 'rgba(255,240,180,.7)'); sun.addColorStop(1, 'rgba(255,230,150,0)'); g.fillStyle = sun; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) { const x = rnd() * w, y = h * .3 + rnd() * h * .5, r = 8 + rnd() * 30; const b = g.createRadialGradient(x, y, 0, x, y, r); b.addColorStop(0, 'rgba(255,250,210,.6)'); b.addColorStop(1, 'rgba(255,240,180,0)'); g.fillStyle = b; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
}); }
comp.vcclose = () => { const g = new THREE.Group();
  
  const h = finePowder(2.5, 2.0, 7000, .026); g.add(h);
  const h2 = finePowder(1.6, .7, 2500, .028); h2.position.set(-2.6, -.3, 1.4); g.add(h2);
  // sparkle swirl
  const cg = new THREE.OctahedronGeometry(.02, 0); cg.scale(1, 1.5, .8); const cm = new THREE.MeshPhysicalMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: .1, roughness: .05, clearcoat: 1 });
  const N = 900, inst = new THREE.InstancedMesh(cg, cm, N); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < N; i++) { const t = rnd(); const a = -1.2 + t * 3.6; const r = 2.2 + t * 1.0 + (rnd() - .5) * .5; const y = 1.6 + t * 2.0 + (rnd() - .5) * .45 * (1 + t);
    e.set(rnd() * 3, rnd() * 3, rnd() * 3); q.setFromEuler(e); const s = (.4 + rnd()) * (1.3 - t * .6); m4.compose(V(Math.cos(a) * r, y, Math.sin(a) * r * .6), q, V(s, s, s)); inst.setMatrixAt(i, m4); }
  g.add(inst); return g; };
window.renderScene2 = (name) => {
  const scene = new THREE.Scene(); scene.environment = env; scene.environmentIntensity = .45; scene.background = fieldTex();
  const key = new THREE.DirectionalLight('#fff0c8', 2.4); key.position.set(5, 6, -4); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 6; key.shadow.bias = -.0005; key.shadow.normalBias = .02;
  Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: .1, far: 40 }); scene.add(key);
  const fill = new THREE.DirectionalLight('#fff8ee', .8); fill.position.set(-4, 3, 6); scene.add(fill); scene.add(new THREE.HemisphereLight('#fffaf0', '#c9a050', .45));
  const obj = comp[name](); obj.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); scene.add(obj);
  const cam = new THREE.PerspectiveCamera(40, 1, .1, 200); cam.position.set(0, 2.4, 9.0); cam.lookAt(0, 1.0, 0);
  renderer.setClearColor(0, 1); renderer.render(scene, cam); return renderer.domElement.toDataURL('image/png');
};
window.names = Object.keys(comp);

// v8: realistic oil drop (transmission + mask pass)
function oilDrop() { const g = new THREE.Group(); const prof = [];
  for (let i = 0; i <= 80; i++) { const t = i / 80 * Math.PI; const x = Math.sin(t) * Math.pow(Math.sin(t / 2), 1.15) * .9; prof.push(new THREE.Vector2(Math.max(x, .0001), Math.cos(t) * 1.15)); }
  const geo = new THREE.LatheGeometry(prof, 128); geo.computeVertexNormals();
  g.add(new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color: '#ffe590', transmission: 1, thickness: 1.2, attenuationColor: new THREE.Color('#f0a800'), attenuationDistance: 2.6, ior: 1.47, roughness: 0, clearcoat: 1, clearcoatRoughness: 0, specularIntensity: 1, envMapIntensity: 1.8 })));
  const glow = new THREE.Mesh(new THREE.SphereGeometry(.42, 48, 32), new THREE.MeshBasicMaterial({ color: '#ffe27a', transparent: true, opacity: .12, blending: THREE.AdditiveBlending, depthWrite: false })); glow.scale.set(1.3, .8, .6); glow.position.set(.05, -.55, .3); glow.userData.noMask = true; 
  const bm = new THREE.MeshPhysicalMaterial({ color: '#fff6d0', roughness: 0, transmission: .6, ior: 1.0, clearcoat: 1, transparent: true, opacity: .8 });
  [[-.22, -.5, .5, .035], [.18, -.2, .5, .022], [.28, -.78, .45, .018]].forEach(([x, y, z, r]) => { const b = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), bm); b.position.set(x, y, z); b.userData.noMask = true; g.add(b); });
  return g; }
comp.drop2 = () => { const g = oilDrop(); g.rotation.set(.05, 0, -.08); return g; };
const envDrop = (() => { const rs = new RoomEnvironment(); const lm = new THREE.MeshBasicMaterial({ color: new THREE.Color(12, 12, 11) });
  const a = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 5), lm); a.position.set(-4, 1, 3); a.lookAt(0, 0, 0); rs.add(a);
  const b = new THREE.Mesh(new THREE.PlaneGeometry(.6, 3), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 4.6, 3.6) })); b.position.set(4, .5, 2); b.lookAt(0, 0, 0); rs.add(b);
  return pmrem.fromScene(rs, .02).texture; })();
window.renderDrop = (name) => {
  const scene = new THREE.Scene(); scene.environment = envDrop; scene.environmentIntensity = 1.0;
  scene.background = tex(512, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#fff8e6'); gr.addColorStop(.5, '#f7e6bc'); gr.addColorStop(1, '#e8c77a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); const r = g.createRadialGradient(w * .35, h * .3, 0, w * .35, h * .3, w * .4); r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); const r2 = g.createRadialGradient(w * .52, h * .72, 0, w * .52, h * .72, w * .2); r2.addColorStop(0, 'rgba(255,255,240,1)'); r2.addColorStop(1, 'rgba(255,250,220,0)'); g.fillStyle = r2; g.fillRect(0, 0, w, h); });
  const key = new THREE.DirectionalLight('#fff3dc', 3); key.position.set(-3, 5, 4); scene.add(key);
  const rim = new THREE.DirectionalLight('#ffffff', 2); rim.position.set(4, 2, -3); scene.add(rim);
  const pt = new THREE.PointLight('#ffffff', 30, 10); pt.position.set(-1.5, 2, 3); scene.add(pt);
  const obj = comp[name](); scene.add(obj);
  const cam = new THREE.PerspectiveCamera(28, 1, .1, 100); cam.position.set(0, .2, 6.2); cam.lookAt(0, 0, 0);
  renderer.setClearColor(0, 1); renderer.render(scene, cam); const color = renderer.domElement.toDataURL('image/png');
  scene.background = null; const hidden = []; obj.traverse(o => { if (o.userData.noMask) { o.visible = false; hidden.push(o); } });
  scene.overrideMaterial = new THREE.MeshBasicMaterial({ color: '#ffffff' }); renderer.setClearColor(0, 1); renderer.render(scene, cam); const mask = renderer.domElement.toDataURL('image/png');
  scene.overrideMaterial = null; hidden.forEach(o => o.visible = true); return color + '|' + mask;
};
window.names = Object.keys(comp);

// ================= v9: unique props per ingredient =================
function oliveOilBottle() { const g = new THREE.Group();
  const prof = [[0, -2], [.55, -2], [.62, -1.92], [.62, .5], [.5, .9], [.2, 1.3], [.18, 1.75], [.22, 1.8]].map(([x, y]) => new THREE.Vector2(x, y));
  const glass = new THREE.Mesh(new THREE.LatheGeometry(new THREE.SplineCurve(prof).getPoints(80), 4, Math.PI / 4), new THREE.MeshPhysicalMaterial({ color: '#e9f2d0', roughness: .05, transparent: true, opacity: .3, clearcoat: 1, specularIntensity: 1, side: THREE.DoubleSide, depthWrite: false }));
  glass.geometry.computeVertexNormals(); g.add(glass);
  const oilP = [[0, -1.93], [.53, -1.93], [.57, -1.85], [.57, .35], [0, .35]].map(([x, y]) => new THREE.Vector2(x, y));
  const oil = new THREE.Mesh(new THREE.LatheGeometry(oilP, 4, Math.PI / 4), new THREE.MeshPhysicalMaterial({ color: '#a9a11e', roughness: .08, transparent: true, opacity: .96, clearcoat: 1, emissive: '#4f5200', emissiveIntensity: .35 }));
  oil.geometry.computeVertexNormals(); g.add(oil);
  const metal = new THREE.MeshPhysicalMaterial({ color: '#d9d9d6', metalness: 1, roughness: .2 });
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(.24, .24, .3, 32), metal); cap.position.y = 1.85; g.add(cap);
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(.05, .09, .6, 20), metal); spout.position.set(.12, 2.2, 0); spout.rotation.z = -.5; g.add(spout);
  const label = new THREE.Mesh(new THREE.CylinderGeometry(.635, .635, .8, 4, 1, true, Math.PI / 4, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#f3ead2', roughness: .7, side: THREE.DoubleSide })); label.position.y = -.8; g.add(label);
  const ol = oliveFruit2(.55); ol.position.set(1.05, -1.7, .6); ol.rotation.z = 1.2; g.add(ol);
  return g; }
function peanutShell() { const prof = []; for (let i = 0; i <= 60; i++) { const t = i / 60; const y = 1.4 - t * 2.8; const r = .52 * Math.sin(Math.PI * t) * (1 - .28 * Math.pow(Math.sin(Math.PI * 2 * t), 2) * (t > .25 && t < .75 ? 1 : 0)) + .0001; prof.push(new THREE.Vector2(r + (t > .4 && t < .6 ? -.08 * Math.sin((t - .4) / .2 * Math.PI) : 0), y)); }
  const geo = new THREE.LatheGeometry(prof, 64); const p = geo.attributes.position; const v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = vnoise(v.x * 9, v.y * 9, v.z * 9); const k = 1 + (n - .5) * .07; p.setXYZ(i, v.x * k, v.y, v.z * k); } geo.computeVertexNormals();
  const t = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#d6ab72'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(140,95,45,.55)'; g.lineWidth = 2; for (let x = 0; x < w; x += 14) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y < h; y += 14) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + 4); g.stroke(); } for (let i = 0; i < 2000; i++) { g.fillStyle = rnd() > .5 ? 'rgba(240,210,160,.4)' : 'rgba(150,100,50,.3)'; g.fillRect(rnd() * w, rnd() * h, 2, 2); } });
  return new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ map: t.t, roughness: .85, sheen: .3 })); }
function peanutKernel() { const geo = new THREE.SphereGeometry(.42, 48, 32); geo.scale(.85, 1.15, .8); return new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color: '#c8794e', roughness: .45, clearcoat: .4, sheen: .4, sheenColor: new THREE.Color('#ffd0b0') })); }
comp.peanut = () => { const g = new THREE.Group(); const a = peanutShell(); a.rotation.set(.3, 0, .5); a.position.set(-.35, .1, 0); const b = peanutShell(); b.rotation.set(-.2, .5, -.7); b.position.set(.7, -.1, -.4); b.scale.setScalar(.85); g.add(a, b);
  const k1 = peanutKernel(); k1.position.set(.25, -1.05, .7); k1.rotation.z = 1.2; const k2 = peanutKernel(); k2.position.set(-.55, -1.25, .5); k2.rotation.z = -.4; g.add(k1, k2); return g; };
function pepita() { const prof = []; for (let i = 0; i <= 40; i++) { const t = i / 40; prof.push(new THREE.Vector2(Math.sin(Math.PI * t) * (.5 - .15 * t) * Math.pow(Math.sin(Math.PI * t), .2) + .0001, 1 - t * 2)); }
  const geo = new THREE.LatheGeometry(prof, 48); geo.scale(1, 1, .28); geo.computeVertexNormals();
  return new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color: '#6f8f3a', roughness: .45, clearcoat: .35, sheen: .5, sheenColor: new THREE.Color('#c9e08a') })); }
comp.pepita = () => { const g = new THREE.Group(); [[-.6, .2, .4, .0], [.4, .45, -.5, .1], [0, -.35, .1, .2], [.75, -.45, 1.0, -.1], [-.7, -.6, -.9, .15]].forEach(([x, y, r, z]) => { const s = pepita(); s.position.set(x, y, z); s.rotation.set(.35, .2, r); s.scale.setScalar(.75); g.add(s); }); return g; };
function cpkMolecule(atoms, bonds, doubles = []) { const g = new THREE.Group(); const col = { C: '#3a3a3c', O: '#e0322a', N: '#3a68e0', H: '#f5f5f2' }, rad = { C: .36, O: .34, N: .35, H: .22 };
  const mats = {}; for (const k in col) mats[k] = new THREE.MeshPhysicalMaterial({ color: col[k], roughness: .24, clearcoat: 1 }); const BM = new THREE.MeshPhysicalMaterial({ color: '#c9c9c4', roughness: .3, metalness: .2, clearcoat: .8 });
  const bond = (a, b, off = 0) => { const d = b.clone().sub(a); const c = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, d.length(), 16), BM); c.position.copy(a).add(b).multiplyScalar(.5); c.quaternion.setFromUnitVectors(V(0, 1, 0), d.clone().normalize()); if (off) c.position.add(V(-d.y, d.x, 0).normalize().multiplyScalar(off)); g.add(c); };
  bonds.forEach(([a, b]) => { if (doubles.some(([x, y]) => x === a && y === b)) { bond(atoms[a].p, atoms[b].p, .1); bond(atoms[a].p, atoms[b].p, -.1); } else bond(atoms[a].p, atoms[b].p); });
  atoms.forEach(a => { const s = new THREE.Mesh(new THREE.SphereGeometry(rad[a.e], 40, 28), mats[a.e]); s.position.copy(a.p); g.add(s); }); return g; }
comp.ornmol = () => { // L-ornithine: H2N-(CH2)3-CH(NH2)-COOH, zigzag
  const A = [], z = (i) => V(-3 + i * 1.25, (i % 2 ? .45 : -.45), 0);
  A.push({ e: 'N', p: z(0) }); for (let i = 1; i <= 4; i++) A.push({ e: 'C', p: z(i) }); A.push({ e: 'C', p: z(5) }); // 0 N,1-4 C, 5 C(carboxyl)
  A.push({ e: 'O', p: z(5).clone().add(V(.7, .9, 0)) }); A.push({ e: 'O', p: z(5).clone().add(V(.9, -.7, 0)) }); A.push({ e: 'N', p: z(4).clone().add(V(0, 1.3, .3)) }); // 6 O=,7 OH,8 alpha N
  const H = [[0, V(-.6, -.8, 0)], [0, V(-.8, .3, .4)], [8, V(-.6, .7, .3)], [8, V(.6, .7, .3)], [7, V(.8, -.5, 0)]]; const hb = [];
  H.forEach(([k, off]) => { A.push({ e: 'H', p: A[k].p.clone().add(off) }); hb.push([k, A.length - 1]); });
  const g = cpkMolecule(A, [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [5, 7], [4, 8], ...hb], [[5, 6]]); g.rotation.set(.35, .45, .25); return g; };
function cornCob() { const g = new THREE.Group(); const L = 3.2;
  const core = new THREE.Mesh(new THREE.CapsuleGeometry(.5, L - 1, 8, 24), new THREE.MeshPhysicalMaterial({ color: '#e8b030', roughness: .5 })); g.add(core);
  const kg = new THREE.SphereGeometry(.15, 16, 12); kg.scale(1, .9, .75); const km = new THREE.MeshPhysicalMaterial({ color: '#f2b51e', roughness: .3, clearcoat: .7, sheen: .4, sheenColor: new THREE.Color('#ffe9a0') });
  const rows = 16, per = 18, N = rows * per; const inst = new THREE.InstancedMesh(kg, km, N); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(); let n = 0;
  for (let j = 0; j < per; j++) { const y = -L / 2 + .25 + j / (per - 1) * (L - .5); const taper = 1 - Math.pow(Math.abs(y) / (L / 2), 4) * .5; for (let i = 0; i < rows; i++) { const a = i / rows * Math.PI * 2 + (j % 2) * Math.PI / rows; const r = .5 * taper + .04; q.setFromUnitVectors(V(0, 0, 1), V(Math.cos(a), 0, Math.sin(a))); const s = taper * (.95 + rnd() * .1); m4.compose(V(Math.cos(a) * r, y, Math.sin(a) * r), q, V(s, s, s)); inst.setMatrixAt(n++, m4); } }
  g.add(inst);
  const husk = (rot, len, col) => { const geo = new THREE.PlaneGeometry(.9, len, 8, 30); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); const t = (y + len / 2) / len; p.setX(i, x * (1 - t * .85)); p.setZ(i, .55 + .25 * Math.sin(t * Math.PI) - Math.pow(x, 2) * .6); } geo.computeVertexNormals(); geo.translate(0, len / 2 - 1.6, 0);
    const m = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color: col, roughness: .6, side: THREE.DoubleSide, sheen: .5, sheenColor: new THREE.Color('#f2f0c0') })); const h = new THREE.Group(); h.add(m); h.rotation.y = rot; return h; };
  g.add(husk(Math.PI * .8, 3.0, '#a7b860'), husk(Math.PI * 1.25, 2.6, '#c4c878'), husk(Math.PI * .45, 2.2, '#b9c46a'));
  return g; }
comp.corn = () => { const g = new THREE.Group(); const c = cornCob(); c.rotation.set(.2, .3, -.7); g.add(c); return g; };
comp.olivebottle = () => { const g = oliveOilBottle(); g.rotation.set(.12, -.35, -.06); return g; };
window.names = Object.keys(comp);
// v9b fixes
function peanutShell2() { const prof = []; for (let i = 0; i <= 80; i++) { const t = i / 80; const y = 1.35 - t * 2.7; const r = .5 * Math.pow(Math.sin(Math.PI * t), .55) * (1 - .22 * Math.exp(-Math.pow((t - .5) / .09, 2))) + .0001; prof.push(new THREE.Vector2(r, y)); }
  const geo = new THREE.LatheGeometry(prof, 64); const p = geo.attributes.position; const v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = vnoise(v.x * 10, v.y * 10, v.z * 10); const k = 1 + (n - .5) * .06; p.setXYZ(i, v.x * k, v.y, v.z * k); } geo.computeVertexNormals();
  const t = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#d9b27c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 3000; i++) { g.fillStyle = rnd() > .5 ? 'rgba(245,220,175,.45)' : 'rgba(150,105,55,.3)'; g.fillRect(rnd() * w, rnd() * h, 2, 2); } g.strokeStyle = 'rgba(150,105,55,.35)'; g.lineWidth = 1.5; for (let x = 0; x < w; x += 16) { g.beginPath(); g.moveTo(x, 0); for (let y = 0; y < h; y += 8) g.lineTo(x + Math.sin(y * .2 + x) * 2, y); g.stroke(); } });
  const hb = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#888'; g.fillRect(0, 0, w, h); g.strokeStyle = '#333'; g.lineWidth = 3; for (let x = 0; x < w; x += 22) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y < h; y += 18) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } }, false);
  return new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ map: t.t, normalMap: normalFromHeight(hb.c, 3), roughness: .85, sheen: .3 })); }
comp.peanut = () => { const g = new THREE.Group(); const a = peanutShell2(); a.rotation.set(.3, 0, .9); a.position.set(-.3, .25, 0); const b = peanutShell2(); b.rotation.set(-.2, .5, -.35); b.position.set(.75, .1, -.4); b.scale.setScalar(.9); g.add(a, b);
  const km = new THREE.MeshPhysicalMaterial({ color: '#b8683d', roughness: .5, clearcoat: .3, sheen: .4, sheenColor: new THREE.Color('#f0b89a') });
  [[.2, -1.0, .7, 1.2], [-.45, -1.05, .5, -.3]].forEach(([x, y, z, r]) => { const geo = new THREE.SphereGeometry(.36, 40, 28); geo.scale(.8, 1.1, .7); const k = new THREE.Mesh(geo, km); k.position.set(x, y, z); k.rotation.z = r; g.add(k); }); return g; };
function pepita2() { const prof = []; for (let i = 0; i <= 50; i++) { const t = i / 50; prof.push(new THREE.Vector2(.46 * Math.pow(Math.sin(Math.PI * t), .5) * (1 - .35 * t) + .0001, 1 - t * 2)); }
  const geo = new THREE.LatheGeometry(prof, 48); geo.scale(1, 1, .3); geo.computeVertexNormals(); const g = new THREE.Group();
  g.add(new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color: '#7d9b46', roughness: .4, clearcoat: .4, sheen: .5, sheenColor: new THREE.Color('#d4e89a') })));
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1, .035, 8, 64), new THREE.MeshPhysicalMaterial({ color: '#5f7b30', roughness: .5 })); rim.scale.set(.42, .98, .3); rim.rotation.y = Math.PI / 2; rim.visible = false; g.add(rim); return g; }
comp.pepita = () => { const g = new THREE.Group(); [[-.55, .25, .5, 0], [.45, .5, -.4, .1], [0, -.3, .15, .25], [.8, -.4, 1.1, -.1], [-.65, -.6, -.8, .15]].forEach(([x, y, r, z]) => { const s = pepita2(); s.position.set(x, y, z); s.rotation.set(.5, .15, r); s.scale.setScalar(.6); g.add(s); }); return g; };
window.names = Object.keys(comp);
comp.pepita = () => { const g = new THREE.Group(); const P = [[0, 0, 0, .2], [.55, .15, .1, 1.9], [-.5, .1, .05, -1.1], [.15, .5, -.1, 2.8], [-.2, -.45, .15, .9], [.6, -.4, -.05, -.4], [-.65, -.35, -.1, 2.3], [.1, -.05, .25, -2.0], [-.25, .45, .2, 1.4]];
  P.forEach(([x, y, z, r], i) => { const s = pepita2(); s.position.set(x * 1.2, z * 2, y * 1.2); s.rotation.set(-Math.PI / 2 + (rnd() - .5) * .5, r, (rnd() - .5) * .4); s.scale.setScalar(.55); g.add(s); }); g.rotation.x = .55; return g; };
window.names = Object.keys(comp);
comp.pepita = () => { const g = new THREE.Group(); const P = [[0, 0, 0, .2], [.55, .15, .1, 1.9], [-.5, .1, .05, -1.1], [.15, .5, -.1, 2.8], [-.2, -.45, .15, .9], [.6, -.4, -.05, -.4], [-.65, -.35, -.1, 2.3], [.1, -.05, .25, -2.0], [-.25, .45, .2, 1.4]];
  P.forEach(([x, y, z, r]) => { const s = pepita2(); s.rotation.z = r; s.scale.setScalar(.55); const h = new THREE.Group(); h.add(s); h.rotation.set(-Math.PI / 2 + (rnd() - .5) * .45, (rnd() - .5) * .4, 0); h.position.set(x * 1.2, z * 1.5, y * 1.2); g.add(h); }); g.rotation.x = .6; return g; };
window.names = Object.keys(comp);

// ================= v10: 18 more unique props (bottom pair per ingredient) =================
const PM = (o) => new THREE.MeshPhysicalMaterial(o);
function pile(make, n, R, H, layFlat = false) { const g = new THREE.Group(); for (let i = 0; i < n; i++) { const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * R; const m = make(i); const y = H * (1 - Math.pow(r / R, 2)) * (.7 + rnd() * .3);
  m.position.set(Math.cos(a) * r, y, Math.sin(a) * r); if (layFlat) { const h = new THREE.Group(); m.position.set(0, 0, 0); m.rotation.z = rnd() * 6.28; h.add(m); h.rotation.set(-Math.PI / 2 + (rnd() - .5) * .6, (rnd() - .5) * .5, 0); h.position.set(Math.cos(a) * r, y, Math.sin(a) * r); g.add(h); } else { m.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6); g.add(m); } } return g; }
function ceramicDish(r = 1.6, col = '#f3efe6') { const prof = [[0, 0], [r * .7, 0], [r * .78, .05], [r, .32], [r * .96, .35], [r * .72, .1], [0, .1]].map(([x, y]) => new THREE.Vector2(x, y)); return new THREE.Mesh(new THREE.LatheGeometry(prof, 96), PM({ color: col, roughness: .25, clearcoat: .8 })); }
function woodScoop(col = '#b0773f') { const g = new THREE.Group(); const m = PM({ color: col, roughness: .55, clearcoat: .2 }); const bowl = new THREE.Mesh(new THREE.SphereGeometry(.8, 48, 24, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), m); bowl.material.side = THREE.DoubleSide; bowl.scale.set(1, .55, .8); g.add(bowl);
  const h = new THREE.Mesh(new THREE.CapsuleGeometry(.12, 1.6, 8, 16), m); h.rotation.z = Math.PI / 2 - .25; h.position.set(1.55, .3, 0); g.add(h); return g; }
// 1 canola
comp.canolaseed = () => { const g = new THREE.Group(); const sm = [PM({ color: '#2b1d14', roughness: .35, clearcoat: .6 }), PM({ color: '#4a2a18', roughness: .35, clearcoat: .6 }), PM({ color: '#1c1410', roughness: .35, clearcoat: .6 })]; const sg = new THREE.SphereGeometry(.09, 16, 12);
  const d = woodScoop('#c08a52'); g.add(d); const p = pile(i => new THREE.Mesh(sg, sm[i % 3]), 260, .62, .28); p.position.y = -.12; g.add(p); g.rotation.set(.5, -.4, .1); return g; };
comp.canolabloom = () => { const g = new THREE.Group(); [[0, 0, 0, 1.3], [.55, -.25, .2, 1.0], [-.5, -.2, -.1, 1.05]].forEach(([x, y, z, s], i) => { const f = canolaFlower(s); f.position.set(x, y, z); f.rotation.set(1.05 + i * .2, 0, (i - 1) * .4); g.add(f); }); return g; };
// 2 olive
comp.olives = () => { const g = new THREE.Group(); [[-.55, 0, 0, 0, .9], [.6, -.1, -.2, 1, .85], [0, .55, -.4, 1, .8]].forEach(([x, y, z, t, s], i) => { const o = oliveFruit2(s, t); if (t) o.material = o.material.clone(), o.material.color = new THREE.Color('#3a2a32'), o.material.map = null; o.position.set(x, y, z); o.rotation.z = 1.2 + i; g.add(o); }); return g; };
comp.oildip = () => { const g = new THREE.Group(); g.add(ceramicDish(1.5)); const oil = new THREE.Mesh(new THREE.CircleGeometry(1.1, 64), PM({ color: '#b4a02a', roughness: .02, clearcoat: 1, transparent: true, opacity: .92, emissive: '#4a4200', emissiveIntensity: .4 })); oil.rotation.x = -Math.PI / 2; oil.position.y = .2; g.add(oil);
  const b = new THREE.Mesh(new THREE.SphereGeometry(.22, 24, 16), PM({ color: '#4a6a18', roughness: .3, clearcoat: .6 })); b.scale.set(1, .4, 1); b.position.set(.25, .22, .1); g.add(b); g.rotation.x = .55; return g; };
// 3 rice bran
comp.paddy = () => { const gm = PM({ color: '#d4a24a', roughness: .55, sheen: .5, sheenColor: new THREE.Color('#ffe2a0') }); const gg = new THREE.SphereGeometry(.16, 20, 14); gg.scale(1, 2.5, .8);
  const g = pile(() => { const m = new THREE.Mesh(gg, gm); const t = new THREE.Mesh(new THREE.ConeGeometry(.02, .25, 6), gm); t.position.y = .5; m.add(t); return m; }, 26, 1.1, .5); g.rotation.x = .45; return g; };
comp.branscoop = () => { const g = new THREE.Group(); g.add(woodScoop('#8a5a32')); const h = finePowder(.62, .32, 700, .02); h.children[0].material.color = new THREE.Color('#c9a06a'); h.children[1].material = PM({ color: '#b08350', roughness: .6 }); h.position.y = -.1; g.add(h); g.rotation.set(.55, .4, -.1); return g; };
// 4 rice extract
comp.ricebowl = () => { const g = new THREE.Group(); const prof = []; for (let i = 0; i <= 20; i++) { const t = i / 20; prof.push(new THREE.Vector2(.5 + 1.0 * Math.sin(t * Math.PI / 2), 1 - Math.cos(t * Math.PI / 2))); } g.add(new THREE.Mesh(new THREE.LatheGeometry(prof, 96), PM({ color: '#f4efe4', roughness: .3, clearcoat: .8, side: THREE.DoubleSide })));
  const gm = [PM({ color: '#3b1747', roughness: .3, clearcoat: .7 }), PM({ color: '#4c1f5c', roughness: .3, clearcoat: .7 })]; const gg = new THREE.SphereGeometry(.07, 14, 10); gg.scale(1, 2.2, .8); const p = pile(i => new THREE.Mesh(gg, gm[i % 2]), 380, 1.35, .55); p.position.y = .65; g.add(p); g.rotation.x = .5; return g; };
comp.dropper = () => { const g = new THREE.Group(); const prof = [[0, -1.2], [.55, -1.2], [.6, -1.1], [.6, .3], [.3, .6], [.25, .75]].map(([x, y]) => new THREE.Vector2(x, y));
  g.add(new THREE.Mesh(new THREE.LatheGeometry(prof, 64), PM({ color: '#8a4a12', roughness: .05, transparent: true, opacity: .82, clearcoat: 1, emissive: '#3a1800', emissiveIntensity: .3 })));
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, .3, 32), PM({ color: '#d8c08a', metalness: 1, roughness: .25 })); cap.position.y = .9; g.add(cap); const bulb = new THREE.Mesh(new THREE.CapsuleGeometry(.2, .35, 8, 16), PM({ color: '#2a2a2a', roughness: .5 })); bulb.position.y = 1.35; g.add(bulb);
  const lab = new THREE.Mesh(new THREE.CylinderGeometry(.61, .61, .7, 48, 1, true), PM({ color: '#f1e6c8', roughness: .7 })); lab.position.y = -.45; g.add(lab); g.rotation.set(.1, 0, .12); return g; };
// 5 vitamin C
comp.crystal = () => { const g = new THREE.Group(); const m = PM({ color: '#ffffff', transmission: 0, transparent: true, opacity: .88, roughness: .05, clearcoat: 1, specularIntensity: 1, emissive: '#e8f4ff', emissiveIntensity: .12 });
  for (let i = 0; i < 9; i++) { const h = .8 + rnd() * 1.3, r = .16 + rnd() * .12; const geo = new THREE.CylinderGeometry(r, r, h, 6); const tip = new THREE.ConeGeometry(r, r * 1.6, 6); tip.translate(0, h / 2 + r * .8, 0); const c = new THREE.Group(); c.add(new THREE.Mesh(geo, m), new THREE.Mesh(tip, m));
    c.rotation.set((rnd() - .5) * 1.4, rnd() * 6, (rnd() - .5) * 1.4); c.position.set((rnd() - .5) * .5, h / 2 * .6, (rnd() - .5) * .5); g.add(c); } return g; };
comp.vial = () => { const g = new THREE.Group(); const prof = [[0, -1], [.45, -1], [.5, -.92], [.5, .7], [.42, .78], [.42, .9]].map(([x, y]) => new THREE.Vector2(x, y)); g.add(new THREE.Mesh(new THREE.LatheGeometry(prof, 64), PM({ color: '#ffffff', roughness: .03, transparent: true, opacity: .25, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false })));
  const pw = new THREE.Mesh(new THREE.CylinderGeometry(.46, .46, 1.1, 48), PM({ color: '#f7f6f2', roughness: .8, sheen: 1, sheenColor: new THREE.Color('#ffffff') })); pw.position.y = -.4; g.add(pw); const top = finePowder(.45, .12, 300, .014); top.position.y = .15; g.add(top);
  const cork = new THREE.Mesh(new THREE.CylinderGeometry(.4, .36, .4, 32), PM({ color: '#c79a5e', roughness: .85 })); cork.position.y = 1.05; g.add(cork); g.rotation.set(.15, 0, -.25); return g; };
// 6 vitamin E
comp.sunflower = () => { const g = new THREE.Group(); const disc = new THREE.Mesh(new THREE.CylinderGeometry(.75, .75, .2, 64), PM({ color: '#3a2412', roughness: .8 })); disc.rotation.x = Math.PI / 2; g.add(disc);
  const sg = new THREE.SphereGeometry(.03, 8, 6); const sm = PM({ color: '#5a3a1a', roughness: .6 }); const N = 420, inst = new THREE.InstancedMesh(sg, sm, N); const m4 = new THREE.Matrix4(); for (let i = 0; i < N; i++) { const a = i * 2.39996, r = .72 * Math.sqrt(i / N); m4.makeTranslation(Math.cos(a) * r, Math.sin(a) * r, .11); inst.setMatrixAt(i, m4); } g.add(inst);
  const pg = new THREE.SphereGeometry(.5, 24, 12); pg.scale(.22, 1, .05); pg.translate(0, 1.15, 0); const pm = PM({ color: '#ffc21a', roughness: .5, sheen: .8, sheenColor: new THREE.Color('#fff0a0'), side: THREE.DoubleSide });
  for (let k = 0; k < 24; k++) { const p = new THREE.Mesh(pg, pm); p.rotation.z = k / 24 * Math.PI * 2 + (k % 2) * .13; p.position.z = (k % 2) * -.04; g.add(p); } g.rotation.set(-.25, .35, .1); return g; };
comp.softgel = () => { const g = new THREE.Group(); const m = PM({ color: '#e8a818', roughness: .05, transparent: true, opacity: .9, clearcoat: 1, emissive: '#7a4800', emissiveIntensity: .35 }); const geo = new THREE.SphereGeometry(.5, 48, 32); geo.scale(1, 1.75, 1);
  [[-.45, .1, 0, .4], [.5, -.2, -.3, -.6], [0, -.55, .4, 1.3]].forEach(([x, y, z, r]) => { const s = new THREE.Mesh(geo, m); s.position.set(x, y, z); s.rotation.z = r; g.add(s); }); return g; };
// 7 arginine
comp.walnut = () => { const g = new THREE.Group(); const geo = new THREE.SphereGeometry(1, 96, 64); const p = geo.attributes.position; const v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = vnoise(v.x * 3, v.y * 3, v.z * 3) * .6 + vnoise(v.x * 7, v.y * 7, v.z * 7) * .4; const seam = Math.exp(-Math.pow(v.x / .06, 2)) * .12; const k = 1 + (n - .5) * .22 - seam; p.setXYZ(i, v.x * k * .9, v.y * k, v.z * k * .88); } geo.computeVertexNormals();
  const a = new THREE.Mesh(geo, PM({ color: '#a8743e', roughness: .8 })); a.position.x = -.6; a.rotation.set(.3, .4, .2); g.add(a);
  const half = new THREE.SphereGeometry(.85, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2); const h = new THREE.Mesh(half, PM({ color: '#9c6a38', roughness: .8, side: THREE.DoubleSide })); h.rotation.x = Math.PI; const kern = new THREE.Mesh(new THREE.SphereGeometry(.72, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), PM({ color: '#d9b07a', roughness: .6 }));
  const hg = new THREE.Group(); hg.add(h); kern.rotation.x = Math.PI; kern.scale.y = .9; hg.add(kern); const kt = new THREE.Mesh(new THREE.CircleGeometry(.75, 48), PM({ color: '#c99a62', roughness: .7 })); kt.rotation.x = -Math.PI / 2; kt.position.y = .001; hg.add(kt); hg.position.set(.85, -.35, .3); hg.rotation.set(.9, 0, -.25); g.add(hg); return g; };
comp.argmol = () => { // L-arginine with guanidino group (N in blue)
  const A = []; const z = (i) => V(-3.2 + i * 1.2, (i % 2 ? .42 : -.42), 0);
  A.push({ e: 'C', p: z(0) }); A.push({ e: 'N', p: z(1) }); A.push({ e: 'C', p: z(2) }); A.push({ e: 'C', p: z(3) }); A.push({ e: 'C', p: z(4) }); A.push({ e: 'C', p: z(5) }); A.push({ e: 'C', p: z(6) }); // 0 guanidine C,1 N,2-5 C chain, 6 COOH C
  A.push({ e: 'N', p: z(0).clone().add(V(-.7, -.9, 0)) }); A.push({ e: 'N', p: z(0).clone().add(V(-.9, .8, 0)) }); A.push({ e: 'N', p: z(5).clone().add(V(0, 1.3, .3)) }); A.push({ e: 'O', p: z(6).clone().add(V(.7, .9, 0)) }); A.push({ e: 'O', p: z(6).clone().add(V(.9, -.7, 0)) }); // 7,8 N; 9 alpha N; 10 O=;11 OH
  const H = [[7, V(-.4, -.8, .2)], [7, V(-.8, -.3, -.3)], [8, V(-.6, .6, .3)], [9, V(-.6, .7, .3)], [9, V(.6, .7, .3)], [11, V(.8, -.5, 0)], [1, V(.1, .9, .3)]]; const hb = []; H.forEach(([k, o]) => { A.push({ e: 'H', p: A[k].p.clone().add(o) }); hb.push([k, A.length - 1]); });
  const g = cpkMolecule(A, [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [0, 7], [0, 8], [5, 9], [6, 10], [6, 11], ...hb], [[0, 8], [6, 10]]); g.rotation.set(-.3, .5, -.2); return g; };
// 8 ornithine
comp.quail = () => { const g = new THREE.Group(); const tex2 = () => canvasTex(512, 256, (c, w, h) => { c.fillStyle = '#efe3c8'; c.fillRect(0, 0, w, h); for (let i = 0; i < 70; i++) { c.fillStyle = rnd() > .3 ? 'rgba(60,40,25,.9)' : 'rgba(110,80,50,.7)'; c.beginPath(); c.ellipse(rnd() * w, rnd() * h, 4 + rnd() * 18, 3 + rnd() * 12, rnd() * 3, 0, 7); c.fill(); } });
  const egg = () => { const prof = []; for (let i = 0; i <= 40; i++) { const t = i / 40; const y = Math.cos(t * Math.PI); prof.push(new THREE.Vector2(.62 * Math.sin(t * Math.PI) * (1 + .12 * y) + .0001, y * .82)); } const m = new THREE.Mesh(new THREE.LatheGeometry(prof, 64), PM({ map: tex2().t, roughness: .45, clearcoat: .3 })); return m; };
  [[-.5, 0, 0, .5], [.55, -.1, -.3, -.4], [0, -.45, .5, 1.4]].forEach(([x, y, z, r]) => { const e = egg(); e.position.set(x, y, z); e.rotation.set(.2, r, r * .6); g.add(e); }); return g; };
comp.edamame = () => { const g = new THREE.Group(); const m = PM({ color: '#7fa83a', roughness: .5, sheen: 1, sheenColor: new THREE.Color('#e0f0b0') });
  const pod = (n) => { const pg = new THREE.Group(); for (let i = 0; i < n; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(.42, 40, 28), m); s.scale.set(1, .85, .6); s.position.x = (i - (n - 1) / 2) * .62; pg.add(s); } const c = new THREE.Mesh(new THREE.CapsuleGeometry(.3, (n - 1) * .62, 8, 24), m); c.rotation.z = Math.PI / 2; c.scale.set(1, 1, .5); pg.add(c); return pg; };
  const a = pod(3); a.rotation.set(.3, .2, .35); a.position.y = .3; const b = pod(2); b.rotation.set(-.2, -.4, -.4); b.position.set(.3, -.55, .3); g.add(a, b); return g; };
// 9 phytosterol
comp.sesame = () => { const g = new THREE.Group(); g.add(woodScoop('#d0a06a')); const sg = new THREE.SphereGeometry(.07, 12, 8); sg.scale(1, 1.6, .45); const ms = [PM({ color: '#1c1a18', roughness: .35, clearcoat: .6 }), PM({ color: '#2c2622', roughness: .35, clearcoat: .6 })];
  const p = pile(i => new THREE.Mesh(sg, ms[i % 2]), 340, .62, .3); p.position.y = -.12; g.add(p); g.rotation.set(.5, -.5, .1); return g; };
comp.sterolmol = () => { // 4 fused rings (sterol core) + OH + side chain, ball & stick CPK (no H for clarity)
  const A = [], B = []; const hex = (cx, cy, s = 1.85) => { const ids = []; for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; const p = V(cx + Math.cos(a) * s * .7, cy + Math.sin(a) * s * .7, (k % 2 ? .12 : -.12)); let f = A.findIndex(o => o.p.distanceTo(p) < .35); if (f < 0) { A.push({ e: 'C', p }); f = A.length - 1; } ids.push(f); } for (let k = 0; k < 6; k++) { const a = ids[k], b = ids[(k + 1) % 6]; if (!B.some(([x, y]) => (x === a && y === b) || (x === b && y === a))) B.push([a, b]); } return ids; };
  const s = 1.85 * .7 * Math.sqrt(3); const r1 = hex(-1.5 * s, -.0), r2 = hex(-.5 * s, 0), r3 = hex(.5 * s, 0);
  // five-ring D
  const c0 = A[r3[0]].p, c5 = A[r3[5]].p; const pD = [V(c0.x + 1.2, c0.y + .45, 0), V(c5.x + 1.75, c5.y - .15, .1), V(c5.x + .8, c5.y - 1.1, 0)]; pD.forEach(p => A.push({ e: 'C', p })); const d = A.length - 3; B.push([r3[0], d], [d, d + 1], [d + 1, d + 2], [d + 2, r3[5]]);
  A.push({ e: 'O', p: A[r1[3]].p.clone().add(V(-1.2, -.6, 0)) }); B.push([r1[3], A.length - 1]); A.push({ e: 'H', p: A[A.length - 1].p.clone().add(V(-.45, -.35, 0)) }); B.push([A.length - 2, A.length - 1]);
  let prev = d + 1; for (let i = 0; i < 4; i++) { A.push({ e: 'C', p: A[prev].p.clone().add(V(1.25, i % 2 ? .6 : -.6, .05)) }); B.push([prev, A.length - 1]); prev = A.length - 1; }
  const g = cpkMolecule(A, B, [[r2[4], r2[5]]]); g.rotation.set(.35, -.3, .15); return g; };
window.names = Object.keys(comp);
comp.canolaseed = () => { const sm = [PM({ color: '#2b1d14', roughness: .35, clearcoat: .6 }), PM({ color: '#4a2a18', roughness: .35, clearcoat: .6 }), PM({ color: '#1c1410', roughness: .35, clearcoat: .6 })]; const sg = new THREE.SphereGeometry(.09, 16, 12);
  const g = pile(i => new THREE.Mesh(sg, sm[i % 3]), 320, 1.0, .55); g.rotation.x = .45; return g; };
comp.sesame = () => { const sg = new THREE.SphereGeometry(.07, 12, 8); sg.scale(1, 1.6, .45); const ms = [PM({ color: '#1c1a18', roughness: .35, clearcoat: .6 }), PM({ color: '#2c2622', roughness: .35, clearcoat: .6 }), PM({ color: '#ece0c4', roughness: .4, clearcoat: .4 })];
  const g = pile(i => new THREE.Mesh(sg, ms[i % 7 === 0 ? 2 : i % 2]), 420, 1.0, .35, true); g.rotation.x = .5; return g; };
const _st = comp.sterolmol; comp.sterolmol = () => { const g = _st(); g.rotation.set(.05, .25, .12); return g; };
window.names = Object.keys(comp);
