// GSAP + ScrollTrigger ใช้ร่วมกันทุกฉาก (ดู skill gsap-scrolltrigger / gsap-performance)
// - โหลดแบบ dynamic import: ไม่ถ่วงการแสดงผลครั้งแรก (LCP) ไฟล์แยกออกมาเอง ~45 KB gzip
// - โหลดครั้งเดียว ฉากไหนเรียกก่อนก็ได้ ฉากอื่นใช้ตัวเดิม
// - ไม่ใช้ pin ของ ScrollTrigger: ฉากค้างจอด้วย CSS position: sticky (ไม่มี layout shift, ทำงานแม้ JS ยังโหลดไม่เสร็จ)
type Gsap = typeof import('gsap').gsap;
type ST = typeof import('gsap/ScrollTrigger').ScrollTrigger;
let loading: Promise<{ gsap: Gsap; ScrollTrigger: ST }> | null = null;

export function loadGsap() {
  loading ??= Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).then(([g, s]) => {
    g.gsap.registerPlugin(s.ScrollTrigger);
    return { gsap: g.gsap, ScrollTrigger: s.ScrollTrigger };
  });
  return loading;
}

export const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** ใช้แบบภาพนิ่ง: ผู้ใช้ตั้งลดการเคลื่อนไหว หรือเครื่องอยู่ระดับ low (ดู src/lib/quality.ts) · ฉากเลื่อนยาวใช้ตัวนี้แทน reduceMotion */
export const calm = () => reduceMotion() || document.documentElement.dataset.q === 'low';
export const headerH = () => document.querySelector<HTMLElement>('header.site')?.offsetHeight ?? 0;

/** ตั้ง --hdr (ความสูงหัวเว็บ) ให้ฉากที่ค้างจออยู่ใต้หัวเว็บพอดี */
export function syncHeaderVar() {
  const set = () => document.documentElement.style.setProperty('--hdr', `${headerH()}px`);
  set();
  addEventListener('resize', set, { passive: true });
}

/** โหลด GSAP เมื่อฉากใกล้เข้าจอ หรือเมื่อเครื่องว่าง แล้วแต่อย่างไหนมาก่อน */
export function whenNear(el: Element, run: () => void) {
  let done = false;
  const go = () => { if (!done) { done = true; io.disconnect(); run(); } };
  const io = new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && go(), { rootMargin: '100% 0px' });
  io.observe(el);
  const idle = () => ('requestIdleCallback' in window ? requestIdleCallback(go, { timeout: 2000 }) : setTimeout(go, 1200));
  document.readyState === 'complete' ? idle() : addEventListener('load', idle, { once: true });
}
