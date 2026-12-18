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
