// ฉากสำหรับ render.cjs: ซ่อน/จัดวางกล่อง แผง เม็ด ซอง แล้วตั้งกล้อง (ซองใช้ public/models/betaoil-pouch.glb ตัดขอบขาวของรูปออกด้วย map.offset)
(() => {
const T = window.__T, { THREE, scene, camera, ctl, g, boxMesh, bubs } = T;
ctl.enableDamping = false; ctl.autoRotate = false; ctl.minDistance = 1; camera.near = 1; camera.updateProjectionMatrix();
const lc = window.__lc;
const extras = [];
let pouch = null;
const hideAll = () => { g.visible = false; boxMesh.visible = false; bubs.forEach(x => x.visible = false); lc.forEach(x => x.visible = false); extras.forEach(e => scene.remove(e)); extras.length = 0; if (pouch) pouch.visible = false; };
const box = (x, z, ry) => { const m = boxMesh.clone(); m.visible = true; m.position.set(x, boxMesh.position.y, z); m.rotation.set(0, ry, 0); scene.add(m); extras.push(m); return m; };
const frame = (objs, az = 0, el = .2, pad = 1.08) => {
  const bb = new THREE.Box3(); objs.forEach(o => { o.updateMatrixWorld(true); bb.expandByObject(o); });
  const sp = bb.getBoundingSphere(new THREE.Sphere());
  const d = sp.radius / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2)) * pad;
  ctl.target.copy(sp.center);
  camera.position.set(sp.center.x + Math.sin(az) * Math.cos(el) * d, sp.center.y + Math.sin(el) * d, sp.center.z + Math.cos(az) * Math.cos(el) * d);
  camera.lookAt(sp.center); ctl.update();
};
window.__shot = async (s) => {
  hideAll();
  if (s === 'box1') { const a = box(0, 0, .42); frame([a], 0, .16); }
  if (s === 'box2') { const a = box(-36, -22, .55), c = box(28, 12, .32); frame([a, c], 0, .2); }
  if (s === 'box3') { const a = box(-66, -34, .62), c = box(62, -40, .18), d = box(-4, 12, .42); frame([a, c, d], 0, .24); }
  // ชุดหลายกล่อง: กล่องตั้งหันหน้าเรียงเป็นชั้น (แถวล่างมากสุด) ให้นับจำนวนได้จริง · กล่อง 1 ใบ กว้าง ~100 สูง ~71.4 หนา ~11.5
  const rows = { box4: [2, 2], box8: [4, 3, 1], box15: [5, 4, 3, 2, 1], box24: [7, 6, 5, 4, 2] }[s];
  if (rows) {
    const H = boxMesh.geometry ? new THREE.Box3().setFromObject(boxMesh).getSize(new THREE.Vector3()).y : 71.4;
    const W = 101, objs = [], yaw = .32;
    rows.forEach((n, r) => {
      for (let i = 0; i < n; i++) {
        const lx = (i - (n - 1) / 2) * W, lz = -r * 3;
        const m = box(lx * Math.cos(yaw) + lz * Math.sin(yaw), -lx * Math.sin(yaw) + lz * Math.cos(yaw), yaw);
        m.position.y = boxMesh.position.y + r * H;
        objs.push(m);
      }
    });
    frame(objs, 0, .16, 1.02);
  }
  if (s === 'blister') {
    g.visible = true; const BS = .67; g.rotation.set(-.1, -.3, 0, 'YXZ');
    g.position.set(0, 0, 0); g.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(g); g.position.y = -bb.min.y + .2;
    const pos = [[-26, 24, .5], [24, 26, -.75], [-1, 34, 1.95]];
    lc.forEach((c, i) => { c.visible = true; c.position.x = pos[i][0]; c.position.z = pos[i][1]; c.rotation.z = pos[i][2]; });
    frame([g, ...lc], 0, .2);
  }
  if (s === 'softgel') {
    const c = lc[0]; c.visible = true; c.position.x = 0; c.position.z = 0; c.rotation.z = -.35; c.scale.setScalar(2.2); c.position.y = c.position.y / .67 * 2.2 ;
    frame([c], 0, .5, 1.25);
  }
  if (s === 'pouch') {
    if (!pouch) {
      const gl = await new T.GLTFLoader().loadAsync('http://r.test/betaoil-pouch.glb');
      pouch = gl.scene; scene.add(pouch);
      const info = []; pouch.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; if (o.name === 'pouch_2') o.visible = false; if (o.material.map) { const m = o.material.map; m.repeat.set(.93, .985); m.offset.set(.055, .008); m.needsUpdate = true; }
        { const n = o.geometry.attributes.normal, cnt = n.count, col = new Float32Array(cnt * 3);
          for (let i = 0; i < cnt; i++) { const side = Math.abs(n.getX(i)) > .55 || n.getY(i) < -.55; col.set(side ? [.93, .78, .25] : [1, 1, 1], i * 3); }
          o.geometry.setAttribute('color', new THREE.BufferAttribute(col, 3)); o.material.vertexColors = true; o.material.needsUpdate = true; }
        info.push([o.name, o.material.name, o.material.type, o.geometry.attributes.position.count]); } });
      const bb = new THREE.Box3().setFromObject(pouch); const sz = bb.getSize(new THREE.Vector3());
      window.__pinfo = { info, sz: sz.toArray() };
      const k = 120 / sz.y; pouch.scale.setScalar(k);
      const bb2 = new THREE.Box3().setFromObject(pouch); pouch.position.y -= bb2.min.y; pouch.position.x -= (bb2.min.x + bb2.max.x) / 2; pouch.position.z -= (bb2.min.z + bb2.max.z) / 2;
    }
    pouch.visible = true; pouch.rotation.y = .07; frame([pouch], 0, .16);
    return [window.__pinfo, window.__mapinfo];
  }
  return true;
};
})();
