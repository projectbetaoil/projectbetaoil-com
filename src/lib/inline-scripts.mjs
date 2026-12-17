// สคริปต์สั้นๆ ที่ต้องฝังในหน้า (inline) เพราะต้องรันก่อนวาดหน้า
// เก็บไว้ที่เดียวเพื่อให้ astro.config.mjs คำนวณลายนิ้วมือ (hash) ใส่ใน CSP ได้อัตโนมัติ
// ⚠ ห้ามฝัง <script is:inline> ที่อื่นโดยไม่ผ่านไฟล์นี้: CSP จะบล็อกสคริปต์ที่ไม่มี hash
import { createHash } from 'node:crypto';

// --vh = 1% ของความสูงจอ (ดูคำอธิบายใน layouts/Base.astro)
export const vhScript = "(function(){var d=document.documentElement,w=0;function f(){if(innerWidth===w)return;w=innerWidth;d.style.setProperty('--vh',innerHeight/100+'px')}f();addEventListener('resize',f,{passive:true})})()";

// วิดีโอเปิดหน้า: ตั้งความสูงฉากค้างจอก่อนวาดหน้า (ดู sections/home/Hero.astro)
export const heroScrubScript = "(function(){var s=document.querySelector('[data-hero]');if(s&&s.hasAttribute('data-scrub')&&!matchMedia('(prefers-reduced-motion: reduce)').matches)s.classList.add('scrub')})()";

// โหลดหน้าถัดไปล่วงหน้า (speculation rules)
export const speculationRules = JSON.stringify({ prerender: [{ where: { and: [{ href_matches: '/*' }, { not: { href_matches: '/(cart|checkout|account)/*' } }] }, eagerness: 'moderate' }] });

const sha = (s) => `sha256-${createHash('sha256').update(s).digest('base64')}`;
export const inlineScriptHashes = [vhScript, heroScrubScript, speculationRules].map(sha);
