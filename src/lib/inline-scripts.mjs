// สคริปต์สั้นๆ ที่ต้องฝังในหน้า (inline) เพราะต้องรันก่อนวาดหน้า
// เก็บไว้ที่เดียวเพื่อให้ astro.config.mjs คำนวณลายนิ้วมือ (hash) ใส่ใน CSP ได้อัตโนมัติ
// ⚠ ห้ามฝัง <script is:inline> ที่อื่นโดยไม่ผ่านไฟล์นี้: CSP จะบล็อกสคริปต์ที่ไม่มี hash
import { createHash } from 'node:crypto';

// --vh = 1% ของความสูงจอ (ดูคำอธิบายใน layouts/Base.astro)
export const vhScript = "(function(){var d=document.documentElement,w=0;function f(){if(innerWidth===w)return;w=innerWidth;d.style.setProperty('--vh',innerHeight/100+'px')}f();addEventListener('resize',f,{passive:true})})()";

// ระดับคุณภาพตามเครื่อง (high / mid / low) ใส่ไว้ที่ <html data-q> ก่อนวาดหน้า ให้ CSS และสคริปต์ทุกฉากอ่านค่าเดียวกัน
// รายละเอียดเกณฑ์และการลดระดับระหว่างใช้ อยู่ใน src/lib/quality.ts (ต้องแก้ 2 ที่ให้ตรงกัน)
// - low: ประหยัดเน็ต / เน็ต 2G / RAM ไม่เกิน 2 GB / CPU ไม่เกิน 2 แกน / ครั้งก่อนสร้างฉาก 3D ไม่จบ (เครื่องค้าง/แท็บดับ)
// - mid: RAM 4 GB (Chrome ปัดลง: เครื่อง 4–7 GB) · ไม่ใช้จำนวนแกน CPU แบ่ง mid เพราะ Safari บน iPhone ทุกรุ่นรายงาน 4
// - ค่าที่จำไว้ (bo-q): ระดับที่ลดลงเองตอนเฟรมตก จำ 7 วัน · ?q=low|mid|high บังคับเอง (ทดสอบ) ?q=auto ล้างค่า
export const qualityScript = "(function(){var d=document.documentElement,n=navigator,c=n.connection||{},m=n.deviceMemory,k=n.hardwareConcurrency,r=['low','mid','high'],q=2,s=null,L;try{L=localStorage;var u=/[?&]q=(high|mid|low|auto)\\b/.exec(location.search);if(u){if(u[1]==='auto')L.removeItem('bo-q');else L.setItem('bo-q',JSON.stringify({q:u[1],t:Date.now(),f:1}))}if(L.getItem('bo-q-build')){L.removeItem('bo-q-build');L.setItem('bo-q',JSON.stringify({q:'low',t:Date.now()}))}s=JSON.parse(L.getItem('bo-q')||'null');if(s&&!s.f&&Date.now()-s.t>6048e5){L.removeItem('bo-q');s=null}}catch(e){}if(c.saveData||/(^|-)2g$/.test(c.effectiveType||'')||(m&&m<=2)||(k&&k<=2))q=0;else if(m&&m<8)q=1;if(s&&r.indexOf(s.q)>=0)q=s.f?r.indexOf(s.q):Math.min(q,r.indexOf(s.q));d.dataset.q=r[q]})()";

// วิดีโอเปิดหน้า: ตั้งความสูงฉากค้างจอก่อนวาดหน้า (ดู src/components/home/Hero.astro)
export const heroScrubScript = "(function(){var s=document.querySelector('[data-hero]');if(s&&s.hasAttribute('data-scrub')&&document.documentElement.dataset.q!=='low'&&!matchMedia('(prefers-reduced-motion: reduce)').matches)s.classList.add('scrub')})()";

// ฉากแกะกล่อง: ใส่ .anim ทันทีที่ HTML ส่วนนี้มาถึง ภาพแรกเป็นฉากกล่อง (ภาพกล่อง 3D) เลย ไม่โผล่ภาพนิ่งก่อน (ดู src/components/home/UnboxScene.astro)
export const unboxAnimScript = "document.documentElement.dataset.q==='low'||matchMedia('(prefers-reduced-motion: reduce)').matches||document.currentScript.parentElement.classList.add('anim')";

// โหลดหน้าถัดไปล่วงหน้า (speculation rules)
// ไม่โหลดล่วงหน้าให้ปุ่มสลับภาษา: หน้าที่ prerender ไว้จะเด้งกลับบนสุดตอนเปิด ทำให้จำตำแหน่งเดิมไม่ได้ (ดู src/lib/lang-scroll.ts)
export const speculationRules = JSON.stringify({ prerender: [{ where: { and: [{ href_matches: '/*' }, { not: { href_matches: '/(cart|checkout|account|orders)/*' } }, { not: { href_matches: '/en/(cart|checkout|account|orders)/*' } }, { not: { selector_matches: '[data-lang-switch]' } }] }, eagerness: 'moderate' }] });

// ปุ่ม "คำสั่งซื้อของฉัน" บนหัวเว็บ: โชว์เฉพาะเครื่องที่เคยสั่งซื้อ (ดู src/lib/orders.ts) รันทันทีหลังหัวเว็บ ปุ่มไม่กระโดด
export const ordersBtnScript = "try{var o=JSON.parse(localStorage.getItem('betaoil-orders-v1')||'[]');if(Array.isArray(o)&&o.length)document.querySelector('[data-orders-link]').hidden=false}catch(e){}";

const sha = (s) => `sha256-${createHash('sha256').update(s).digest('base64')}`;
export const inlineScriptHashes = [vhScript, qualityScript, heroScrubScript, unboxAnimScript, speculationRules, ordersBtnScript].map(sha);
