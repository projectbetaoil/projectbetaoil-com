// ตัวลูกโลกรีวิว (โหลดเมื่อเลื่อนใกล้ถึงเท่านั้น ดู ReviewGlobe.astro)
// เน้นลื่นบนมือถือ:
// - ไม่ดึงแผนที่จากเซิร์ฟเวอร์นอก: ใช้รูปร่างแผ่นดินโลก + จังหวัดไทยแบบย่อ 2 ไฟล์ในเว็บเราเอง (~50 KB gzip) วาดแค่ 4 ชั้น
// - ความละเอียดภาพสูงสุด 2x, ปิด antialias, ไม่วาดซ้ำเมื่อแผนที่นิ่ง (MapLibre วาดเฉพาะตอนขยับ)
// - มือถือ: นิ้วเดียวเลื่อนหน้าเว็บตามปกติ ใช้ 2 นิ้วเลื่อน/ซูมแผนที่ (ไม่ดักการเลื่อนหน้า) แตะรูปได้ตามปกติ
// - หมุดรวมกลุ่มเมื่ออยู่ใกล้กัน คำนวณใหม่ตอนแผนที่หยุดขยับเท่านั้น
import maplibregl from 'maplibre-gl';
// CSS ของแผนที่ (~70 KB) มากับไฟล์ JS นี้ (โหลดเมื่อเลื่อนใกล้ถึง) ไม่ฝังใน HTML ทุกหน้า ทำให้หน้าแรกเล็กลง ~10 KB (gzip)
// ใส่ไว้ต้น <head> = ลำดับเดียวกับตอนที่เคยฝังใน HTML (ก่อน CSS ของเว็บ) สไตล์ที่เว็บปรับทับจึงยังชนะเหมือนเดิม
import mapCss from 'maplibre-gl/dist/maplibre-gl.css?inline';
function addMapCss() {
  if (document.getElementById('maplibre-css')) return;
  const st = document.createElement('style'); st.id = 'maplibre-css'; st.textContent = mapCss;
  document.head.prepend(st);
}
import { isLow } from '@/lib/quality';
import { reviewCases, reviewFilters, provinceEn, filterOf, regionName, regionOrder, ALL, SHOW_HEALTH_STORIES, reviewNote, type ReviewCase } from '@/data/reviewGlobe';

const esc = (s: unknown) => String(s ?? '').replace(/[&<>"]/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[m]!);
const IMG = '/images/reviews/';

export function mountReviewGlobe(root: HTMLElement) {
  addMapCss();
  const stage = root.querySelector<HTMLElement>('.rg-map')!;
  const card = root.querySelector<HTMLElement>('.rg-card')!;
  const story = root.querySelector<HTMLDialogElement>('.rg-story')!;
  const chips = [...root.querySelectorAll<HTMLButtonElement>('.rg-chips button')];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = () => stage.clientWidth < 600;
  const title = root.querySelector<HTMLElement>('.rg-title')!;
  // มุมกล้องเริ่มต้น: ให้ประเทศไทยทั้งประเทศอยู่ในพื้นที่ใต้หัวข้อพอดี (ไม่ให้รูปไปซ้อนกับหัวข้อ) ทุกขนาดจอ
  const TH: [[number, number], [number, number]] = [[97.3, 5.6], [105.7, 20.5]];
  // เว้นที่ให้ส่วนหัว/แถบควบคุม (แต่ละแบบวางไม่เหมือนกัน) แล้วจัดให้ไทยอยู่ในพื้นที่ที่เหลือ
  const pads = () => {
    const st = stage.getBoundingClientRect(), p = { top: 30, bottom: 30, left: 30, right: 30 };
    for (const el of root.querySelectorAll<HTMLElement>('.rg-title, .rg-head, .rg-ctrl')) {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height || r.height > st.height * 0.8 || r.bottom <= st.top + 1) continue; // แถบหัวข้ออยู่เหนือแผนที่ ไม่ต้องเว้นที่
      const top = r.top - st.top, bottom = r.bottom - st.top, left = r.left - st.left;
      if (r.width < st.width * 0.45 && left < st.width * 0.25) p.left = Math.max(p.left, r.right - st.left + 30);
      else if (top + r.height / 2 < st.height / 2) p.top = Math.max(p.top, bottom + 24);
      else p.bottom = Math.max(p.bottom, st.height - top + 16);
    }
    return p;
  };
  const home = () => {
    const cam = map.cameraForBounds(TH, { padding: pads() });
    return { center: cam?.center ?? [100.9, 13], zoom: Math.min(cam?.zoom ?? 5, 5.6) };
  };
  let group = ALL, open: ReviewCase[] = [], idx = 0, markers: maplibregl.Marker[] = [];
  const list = () => reviewCases.filter((c) => group === ALL || filterOf(c) === group);

  // เครื่องที่ไม่มี WebGL (เก่ามาก/ปิดไว้) หรือเครื่องระดับ low (src/lib/quality.ts): แสดงเป็นตารางรูปแทน กดดูเรื่องได้เหมือนกัน
  const gl = !isLow() && (() => { try { const c = document.createElement('canvas').getContext('webgl2'); c?.getExtension('WEBGL_lose_context')?.loseContext(); return !!c; } catch { return false; } })();
  if (!gl) return mountGrid();

  // หน้า /reviews/ แผนที่เต็มจอ (หน้าไม่เลื่อน): ลาก 1 นิ้วได้ทุกทิศ
  // หน้าแรก: แผนที่อยู่กลางหน้า ใช้ 2 นิ้วเลื่อน/ซูม เพื่อให้ปัด 1 นิ้วเลื่อนหน้าเว็บได้ตามปกติ
  const full = root.hasAttribute('data-full');
  const map = new maplibregl.Map({
    container: stage,
    style: {
      version: 8,
      projection: { type: 'globe' },
      sources: {
        land: { type: 'geojson', data: '/data/globe-land.json' },
        prov: { type: 'geojson', data: '/data/globe-th.json' },
      },
      layers: [
        { id: 'sea', type: 'background', paint: { 'background-color': '#cfe3f3' } },
        { id: 'land', type: 'fill', source: 'land', paint: { 'fill-color': '#f3e3bb' } },
        { id: 'prov-line', type: 'line', source: 'prov', paint: { 'line-color': '#d9bd7e', 'line-width': 0.6 } },
        { id: 'prov-on', type: 'fill', source: 'prov', paint: { 'fill-color': '#e8ae1c', 'fill-opacity': 0.82 } },
        { id: 'prov-on-line', type: 'line', source: 'prov', paint: { 'line-color': '#fff', 'line-width': 1.3 } },
      ],
    },
    center: [40, 28],
    zoom: 1.5,
    minZoom: 1.2, maxZoom: 10,
    attributionControl: false,
    dragRotate: false, pitchWithRotate: false, touchPitch: false,
    cooperativeGestures: !full,
    renderWorldCopies: false,
    fadeDuration: 0,
    pixelRatio: Math.min(devicePixelRatio || 1, 2),
    canvasContextAttributes: { antialias: false, powerPreference: 'low-power' },
    locale: {
      'CooperativeGesturesHandler.WindowsHelpText': 'กด Ctrl ค้างไว้แล้วเลื่อนลูกกลิ้ง เพื่อซูมแผนที่',
      'CooperativeGesturesHandler.MacHelpText': 'กด ⌘ ค้างไว้แล้วเลื่อน เพื่อซูมแผนที่',
      'CooperativeGesturesHandler.MobileHelpText': 'ใช้ 2 นิ้ว เพื่อเลื่อนหรือซูมแผนที่',
      'NavigationControl.ZoomIn': 'ซูมเข้า', 'NavigationControl.ZoomOut': 'ซูมออก',
    },
  });
  map.touchZoomRotate.disableRotation();
  let ctrlPanning = false;
  ctrlDragPan();

  // คอม: กด Ctrl (หรือ ⌘) ค้างแล้วคลิกลากก็เลื่อนแผนที่ได้ เหมือนลากปกติ
  // (MapLibre สงวน Ctrl+ลาก ไว้หมุนแผนที่ ซึ่งเราปิดไว้ เลยต้องทำเอง)
  function ctrlDragPan() {
    const el = map.getCanvasContainer();
    let x = 0, y = 0, id = -1, dx = 0, dy = 0, raf = 0;
    const flush = () => { raf = 0; if (dx || dy) map.panBy([dx, dy], { animate: false }); dx = dy = 0; };
    el.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0 || !(e.ctrlKey || e.metaKey)) return;
      e.preventDefault(); e.stopPropagation();
      id = e.pointerId; x = e.clientX; y = e.clientY; ctrlPanning = true;
      el.setPointerCapture(id); el.classList.add('rg-grabbing');
    }, { capture: true });
    el.addEventListener('pointermove', (e) => {
      if (e.pointerId !== id) return;
      dx += x - e.clientX; dy += y - e.clientY; x = e.clientX; y = e.clientY;
      if (!raf) raf = requestAnimationFrame(flush);
    });
    const end = (e: PointerEvent) => { if (e.pointerId !== id) return; id = -1; el.classList.remove('rg-grabbing'); if (raf) cancelAnimationFrame(raf); flush(); ctrlPanning = false; draw(); };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('contextmenu', (e) => { if (e.ctrlKey) e.preventDefault(); }); // Mac: Ctrl+คลิก ไม่ต้องเด้งเมนูคลิกขวา
  }
  map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-right');

  function paint() {
    const on = [...new Set(list().map((c) => provinceEn[c.province]).filter(Boolean))];
    const f: maplibregl.FilterSpecification = ['in', ['get', 'name'], ['literal', on]];
    map.setFilter('prov-on', f);
    map.setFilter('prov-on-line', f);
  }

  function draw() {
    markers.forEach((m) => m.remove());
    markers = [];
    const R = small() ? 56 : 64; // ระยะรวมกลุ่ม ≥ ขนาดรูป + ขอบ เพื่อไม่ให้รูปซ้อนกัน
    const cl: { x: number; y: number; items: ReviewCase[] }[] = [];
    for (const c of list()) {
      const p = map.project([c.lng, c.lat]);
      const g = cl.find((g) => Math.hypot(g.x - p.x, g.y - p.y) < R);
      if (g) g.items.push(c); else cl.push({ x: p.x, y: p.y, items: [c] });
    }
    for (const g of cl) {
      const c = g.items[0], b = document.createElement('button');
      b.type = 'button';
      b.className = 'rg-pin';
      b.style.backgroundImage = `url(${IMG}pin/${c.id}.webp)`;
      b.setAttribute('aria-label', g.items.length > 1 ? `${g.items.length} คน: ${g.items.map((x) => x.name).join(', ')}` : `${c.name} จ.${c.province}`);
      if (g.items.length > 1) b.innerHTML = `<span>${g.items.length}</span>`;
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        if (g.items.length > 4 && map.getZoom() < 7) {
          hideCard();
          const bb = new maplibregl.LngLatBounds();
          g.items.forEach((x) => bb.extend([x.lng, x.lat]));
          map.fitBounds(bb, { padding: pads(), maxZoom: 9, duration: still ? 0 : 900 });
          return;
        }
        open = g.items; idx = 0; show();
      });
      markers.push(new maplibregl.Marker({ element: b, opacityWhenCovered: '0' }).setLngLat([c.lng, c.lat]).addTo(map));
    }
  }

  const imgStyle = (c: ReviewCase) => `object-position:${c.pos || '50% 30%'};aspect-ratio:${c.ar || 1.5}`;

  function show() {
    const c = open[idx];
    const many = open.length > 1;
    card.innerHTML = `<div class="rg-ph"><img src="${IMG}${c.id}.webp" width="${c.w || 760}" height="${c.h || 507}" style="${imgStyle(c)}" alt="${esc(c.name)}" decoding="async">
      ${many ? `<span class="rg-count">${idx + 1} / ${open.length}<em> · ปัดเพื่อดูคนถัดไป</em></span><button type="button" class="rg-nav p" aria-label="คนก่อนหน้า">‹</button><button type="button" class="rg-nav n" aria-label="คนถัดไป">›</button>` : ''}
      <button type="button" class="rg-x" aria-label="ปิด">×</button></div>
      <div class="rg-b">${SHOW_HEALTH_STORIES && c.condition ? `<span class="rg-sym">${esc(c.condition)}</span>` : ''}<h3>${esc(c.name)}</h3>
      <div class="rg-where">${c.age ? esc(c.age) + ' ปี · ' : ''}จ.${esc(c.province)}</div>
      ${SHOW_HEALTH_STORIES && c.headline ? `<p class="rg-hl">${esc(c.headline)}</p>` : !SHOW_HEALTH_STORIES && c.quote ? `<p class="rg-hl">“${esc(c.quote)}”</p>` : ''}
      ${SHOW_HEALTH_STORIES && (c.before || c.after) ? '<button type="button" class="rg-go">อ่านเรื่องเต็ม</button>' : ''}</div>`;
    const first = card.hidden;
    card.hidden = false;
    // มือถือ: ถ้าการ์ดล้นจอ (โดนแถบปุ่มล่างบัง) เลื่อนหน้าให้เห็นการ์ดเต็มๆ
    if (first) requestAnimationFrame(() => {
      const r = card.getBoundingClientRect(), bar = 150, top = (document.querySelector<HTMLElement>('header.site')?.offsetHeight ?? 60) + 10;
      const dy = r.bottom > innerHeight - bar ? Math.min(r.bottom - (innerHeight - bar), r.top - top) : 0;
      if (dy > 0) scrollBy({ top: dy, behavior: still ? 'auto' : 'smooth' });
    });
    card.querySelector<HTMLButtonElement>('.rg-x')!.onclick = hideCard;
    card.querySelectorAll<HTMLButtonElement>('.rg-nav').forEach((n) => (n.onclick = () => step(n.classList.contains('n') ? 1 : -1)));
    const go = card.querySelector<HTMLButtonElement>('.rg-go');
    if (go) go.onclick = () => openStory(c);
    // ดึงรูปคนถัดไปไว้ก่อน กดถัดไปแล้วขึ้นทันที
    if (many) new Image().src = `${IMG}${open[(idx + 1) % open.length].id}.webp`;
  }
  function hideCard() { card.hidden = true; }
  const step = (d: number) => { if (open.length > 1) { idx = (idx + d + open.length) % open.length; show(); } };

  // มือถือ: ปัดการ์ดซ้าย-ขวาเพื่อเปลี่ยนคน ปัดลงเพื่อปิด
  let sx = 0, sy = 0;
  card.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  card.addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) step(dx < 0 ? 1 : -1);
    else if (dy > 70 && Math.abs(dy) > Math.abs(dx) * 1.3 && card.scrollTop <= 0) hideCard();
  }, { passive: true });

  // หน้าต่างเรื่องเต็ม / รายชื่อ ใช้กล่องเดียวกัน · ปุ่มย้อนกลับของมือถือ = ปิด (หรือกลับไปรายชื่อ) ไม่หลุดออกจากหน้า
  const sb = story.querySelector<HTMLElement>('.rg-sb')!;
  const push = (v: string) => history.pushState({ rg: v }, '');
  function openDialog() { if (!story.open) story.showModal(); sb.scrollTop = 0; }
  let viaList = false;
  function closeDialog() {
    const st = history.state?.rg, n = st === 'story' && viaList ? 2 : st ? 1 : 0;
    if (n) history.go(-n); else story.close();
  }
  story.addEventListener('close', () => { viaList = false; });
  addEventListener('popstate', (e) => {
    const v = (e.state as { rg?: string } | null)?.rg;
    if (v === 'list') renderList();
    else if (story.open) story.close();
  });
  story.addEventListener('cancel', (e) => { e.preventDefault(); closeDialog(); }); // ปุ่ม Esc

  // รายชื่อ: ค้นหาชื่อ/จังหวัด + เลือกกลุ่ม + แบ่งตามภาค (หัวภาคติดด้านบนตอนเลื่อน) แถวกะทัดรัด คอมแสดง 2 คอลัมน์
  let lq = '', lg = ALL, lastTop = 0;
  const norm = (t: string) => t.toLowerCase().replace(/\s+/g, '');
  function rows() {
    const q = norm(lq);
    const l = reviewCases.filter((c) => (lg === ALL || filterOf(c) === lg) && (!q || norm(c.name + c.province + (c.condition || '')).includes(q)));
    const body = sb.querySelector<HTMLElement>('.rg-list')!;
    sb.querySelector('.rg-ln')!.textContent = `${l.length} คน`;
    if (!l.length) { body.innerHTML = '<p class="rg-empty">ไม่พบชื่อหรือจังหวัดนี้</p>'; return; }
    body.innerHTML = regionOrder.map((r) => {
      const g = l.filter((c) => regionName(c) === r);
      return g.length ? `<section><h4>${r} <small>${g.length}</small></h4><div class="rg-rows">${g.map((c) => `<button type="button" class="rg-gi" data-id="${c.id}"><img src="${IMG}pin/${c.id}.webp" width="44" height="44" alt="" loading="lazy" decoding="async"><span><b>${esc(c.name)}</b><small>จ.${esc(c.province)}${c.age ? ' · ' + esc(c.age) + ' ปี' : ''}${SHOW_HEALTH_STORIES && c.condition ? ' · ' + esc(c.condition) : ''}</small></span></button>`).join('')}</div></section>` : '';
    }).join('');
    body.querySelectorAll<HTMLButtonElement>('.rg-gi').forEach((b) => (b.onclick = () => openStory(reviewCases.find((c) => c.id === b.dataset.id)!, true)));
  }
  function renderList() {
    story.classList.add('is-list');
    sb.innerHTML = `<div class="rg-lh"><h3>รายชื่อทั้งหมด <small class="rg-ln"></small></h3>
      <input class="rg-q" type="search" inputmode="search" placeholder="ค้นหาชื่อ หรือจังหวัด" aria-label="ค้นหาชื่อ หรือจังหวัด" value="${esc(lq)}">
      <div class="rg-lchips" role="group" aria-label="เลือกกลุ่ม">${reviewFilters.map((g) => `<button type="button" data-g="${esc(g)}" aria-pressed="${g === lg}">${esc(g)}</button>`).join('')}</div></div>
      <div class="rg-list"></div>`;
    const qi = sb.querySelector<HTMLInputElement>('.rg-q')!;
    requestAnimationFrame(() => sb.style.setProperty('--lh', `${sb.querySelector<HTMLElement>('.rg-lh')!.offsetHeight}px`));
    let t = 0;
    qi.addEventListener('input', () => { clearTimeout(t); t = window.setTimeout(() => { lq = qi.value; rows(); }, 120); });
    sb.querySelectorAll<HTMLButtonElement>('.rg-lchips button').forEach((b) => (b.onclick = () => {
      lg = b.dataset.g!; sb.querySelectorAll('.rg-lchips button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); rows();
    }));
    rows();
    openDialog();
    sb.scrollTop = lastTop; // กลับจากเรื่องเต็ม ให้อยู่ตำแหน่งเดิมในรายชื่อ
  }
  function openList() { viaList = true; lq = ''; lg = group; lastTop = 0; push('list'); renderList(); }

  function openStory(c: ReviewCase, fromList = false) {
    if (fromList) lastTop = sb.scrollTop;
    push('story');
    story.classList.remove('is-list');
    sb.innerHTML = `${fromList ? '<button type="button" class="rg-back">‹ กลับไปรายชื่อ</button>' : ''}<div class="rg-ph"><img src="${IMG}${c.id}.webp" width="${c.w || 760}" height="${c.h || 507}" alt="${esc(c.name)}" decoding="async"></div>
      <div class="rg-b">${c.condition ? `<span class="rg-sym">${esc(c.condition)}</span>` : ''}<h3>${esc(c.headline || c.name)}</h3>
      ${c.tags?.length ? `<div class="rg-tags">${c.tags.map((t) => `<i>${esc(t)}</i>`).join('')}</div>` : ''}
      <div class="rg-facts"><div><small>ชื่อ</small>${esc(c.name)}</div><div><small>จังหวัด</small>${esc(c.province)}</div>
      ${c.age ? `<div><small>อายุ</small>${esc(c.age)} ปี</div>` : ''}${c.job ? `<div><small>อาชีพ</small>${esc(c.job)}</div>` : ''}</div>
      ${c.before ? `<h4>ตอนที่ยังมีอาการ</h4><p>${esc(c.before)}</p>` : ''}
      ${c.after ? `<h4>ตอนนี้เป็นยังไงบ้าง</h4><p>${esc(c.after)}</p>` : ''}
      ${c.quote ? `<blockquote>“${esc(c.quote)}”</blockquote>` : ''}
      <p class="rg-note">${esc(reviewNote)}</p></div>`;
    sb.querySelector<HTMLButtonElement>('.rg-back')?.addEventListener('click', () => history.back());
    openDialog();
  }
  function bindCommon(onFilter: () => void) {
    story.querySelector<HTMLButtonElement>('.rg-sx')!.onclick = closeDialog;
    story.addEventListener('click', (e) => { if (e.target === story) closeDialog(); }); // แตะพื้นที่มืดด้านนอกเพื่อปิด
    root.querySelector<HTMLButtonElement>('.rg-listbtn')!.onclick = openList;
    chips.forEach((b) => b.addEventListener('click', () => {
      group = b.dataset.g!;
      chips.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      hideCard(); onFilter();
    }));
    root.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !story.open) hideCard(); });
  }

  function mountGrid() {
    root.classList.add('is-grid', 'is-ready');
    const fill = () => {
      stage.innerHTML = `<div class="rg-grid">${list().map((c) => `<button type="button" class="rg-gi" data-id="${c.id}"><img src="${IMG}pin/${c.id}.webp" width="52" height="52" alt="" loading="lazy"><span>${esc(c.name)}<small>จ.${esc(c.province)}</small></span></button>`).join('')}</div>`;
      stage.querySelectorAll<HTMLButtonElement>('.rg-gi').forEach((b) => (b.onclick = () => { open = [reviewCases.find((c) => c.id === b.dataset.id)!]; idx = 0; show(); }));
    };
    bindCommon(fill);
    fill();
    return null;
  }

  bindCommon(() => { paint(); draw(); map.flyTo({ ...home(), duration: still ? 0 : 1200, essential: true }); });
  map.on('click', hideCard);
  map.on('moveend', () => { if (!ctrlPanning) draw(); }); // ระหว่าง Ctrl+ลาก ไม่วาดหมุดใหม่ทุกเฟรม วาดทีเดียวตอนปล่อย

  let intro = false;
  const startIntro = () => {
    if (intro) return;
    intro = true;
    map.flyTo({ ...home(), duration: still ? 0 : 3800, essential: true });
    // ถ้าเลื่อนผ่านไปก่อนหมุนเสร็จ: ข้ามไปท่าจบเลย ไม่หมุนวาดทุกเฟรมต่อทั้งที่มองไม่เห็น (เดิมวาดต่อจนครบ 3.8 วิ ทำให้ส่วนอื่นกระตุก)
    const away = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) return;
      away.disconnect();
      if (map.isMoving()) map.jumpTo(home());
    });
    away.observe(stage);
    map.once('moveend', () => away.disconnect());
  };
  map.once('load', () => {
    paint(); draw();
    root.classList.add('is-ready');
    // หมุนเข้าหาไทยตอนส่วนนี้เข้าจอจริงๆ (ไม่หมุนทิ้งไว้ตอนยังไม่เห็น)
    // และรอผู้ใช้หยุดเลื่อนก่อน (หมุน 3.8 วิ วาดทุกเฟรม ถ้าซ้อนกับการเลื่อนหน้า มือถือจะกระตุก)
    const afterScroll = () => {
      let t = 0;
      const arm = () => { clearTimeout(t); t = window.setTimeout(() => { removeEventListener('scroll', arm); startIntro(); }, 200); };
      addEventListener('scroll', arm, { passive: true }); arm();
    };
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); afterScroll(); } }, { threshold: 0.35 });
    io.observe(stage);
  });
  return map;
}
