// สคริปต์สั้นๆ ที่ต้องฝังในหน้า (inline) เพราะต้องรันก่อนวาดหน้า
// เก็บไว้ที่เดียวเพื่อให้ astro.config.mjs คำนวณลายนิ้วมือ (hash) ใส่ใน CSP ได้อัตโนมัติ
// ⚠ ห้ามฝัง <script is:inline> ที่อื่นโดยไม่ผ่านไฟล์นี้: CSP จะบล็อกสคริปต์ที่ไม่มี hash
import { createHash } from 'node:crypto';

// --vh = 1% ของความสูงจอ (ดูคำอธิบายใน layouts/Base.astro)
export const vhScript = "(function(){var d=document.documentElement,w=0;function f(){if(innerWidth===w)return;w=innerWidth;d.style.setProperty('--vh',innerHeight/100+'px')}f();addEventListener('resize',f,{passive:true})})()";

// วิดีโอเปิดหน้า: ตั้งความสูงฉากค้างจอก่อนวาดหน้า (ดู src/components/home/Hero.astro)
export const heroScrubScript = "(function(){var s=document.querySelector('[data-hero]');if(s&&s.hasAttribute('data-scrub')&&!matchMedia('(prefers-reduced-motion: reduce)').matches)s.classList.add('scrub')})()";

// ฉากแกะกล่อง: ใส่ .anim ทันทีที่ HTML ส่วนนี้มาถึง ภาพแรกเป็นฉากกล่อง (ภาพกล่อง 3D) เลย ไม่โผล่ภาพนิ่งก่อน (ดู src/components/home/UnboxScene.astro)
export const unboxAnimScript = "matchMedia('(prefers-reduced-motion: reduce)').matches||document.currentScript.parentElement.classList.add('anim')";

// โหลดหน้าถัดไปล่วงหน้า (speculation rules)
// ไม่โหลดล่วงหน้าให้ปุ่มสลับภาษา: หน้าที่ prerender ไว้จะเด้งกลับบนสุดตอนเปิด ทำให้จำตำแหน่งเดิมไม่ได้ (ดู src/lib/lang-scroll.ts)
export const speculationRules = JSON.stringify({ prerender: [{ where: { and: [{ href_matches: '/*' }, { not: { href_matches: '/(cart|checkout|account)/*' } }, { not: { href_matches: '/en/(cart|checkout|account)/*' } }, { not: { selector_matches: '[data-lang-switch]' } }] }, eagerness: 'moderate' }] });

const sha = (s) => `sha256-${createHash('sha256').update(s).digest('base64')}`;
export const inlineScriptHashes = [vhScript, heroScrubScript, unboxAnimScript, speculationRules].map(sha);
