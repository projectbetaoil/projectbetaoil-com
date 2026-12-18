// ระบบวัดผล (Google Analytics 4) แบบเคารพ PDPA
// - ไม่โหลดอะไรเลยจนกว่าลูกค้ากด "ยอมรับ" ในแบนเนอร์ (ConsentBanner) และต้องตั้งรหัส GA ไว้ก่อน
//   ตั้งรหัสที่ตัวแปรแวดล้อม PUBLIC_GA_ID (เช่น G-XXXXXXX) บน Vercel ถ้าไม่ตั้ง = ปิดระบบวัดผลทั้งหมด และไม่แสดงแบนเนอร์
// - ห้ามส่งข้อมูลส่วนตัว (ชื่อ เบอร์ อีเมล ที่อยู่ รหัสไปรษณีย์) หรือข้อมูลสุขภาพ: ฟังก์ชัน track() กรองเหลือแค่ชื่อฟิลด์ที่อนุญาตด้านล่าง
// - การกดไป LINE ไม่ใช่ยอดขาย: ใช้ชื่อ click_line / line_order_handoff เท่านั้น ห้ามส่ง purchase จากหน้าเว็บ
//   purchase ต้องส่งจากฝั่ง server หลังยืนยันการชำระเงินจริงแล้ว (Measurement Protocol) เมื่อเปิดระบบออเดอร์
export const GA_ID: string | null = (import.meta.env.PUBLIC_GA_ID as string | undefined)?.trim() || null;
const KEY = 'betaoil-consent-v1';
export type Consent = 'granted' | 'denied' | null;

// ชื่ออีเวนต์ที่ใช้ได้ (กันพิมพ์ผิด และกันส่ง purchase จากหน้าเว็บ)
export type EventName =
  | 'view_item' | 'view_package_options' | 'select_item' | 'click_hero_cta' | 'click_sticky_cta'
  | 'add_to_cart' | 'view_cart' | 'begin_checkout' | 'click_line' | 'line_order_handoff'
  | 'chat_open' | 'chat_greet_shown';

// ฟิลด์ที่อนุญาต: ข้อมูลสินค้าและตำแหน่งปุ่มเท่านั้น
const ALLOWED = new Set(['currency', 'value', 'items', 'location', 'pack_boxes', 'quantity', 'cart_items', 'order_ref', 'link_text']);
const ITEM_KEYS = new Set(['item_id', 'item_name', 'item_variant', 'price', 'quantity']);

type Params = Record<string, unknown>;
type W = Window & { dataLayer?: unknown[]; gtag?: (...a: unknown[]) => void };

export function getConsent(): Consent {
  try { const v = localStorage.getItem(KEY); return v === 'granted' || v === 'denied' ? v : null; } catch { return null; }
}

let loaded = false;
function load() {
  if (loaded || !GA_ID) return;
  loaded = true;
  const w = window as W;
  w.dataLayer = w.dataLayer || [];
  // gtag ต้องส่ง arguments object (ตามสเปกของ Google)
  // eslint-disable-next-line prefer-rest-params
  w.gtag = function gtag() { w.dataLayer!.push(arguments); };
  // Consent Mode v2: เปิดเฉพาะการวัดผล ปิดโฆษณาและการทำโปรไฟล์ทั้งหมด
  w.gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
  w.gtag('js', new Date());
  w.gtag('config', GA_ID, { anonymize_ip: true, allow_google_signals: false, allow_ad_personalization_signals: false });
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`;
  document.head.append(s);
}

export function setConsent(v: 'granted' | 'denied') {
  try { localStorage.setItem(KEY, v); } catch { /* โหมดส่วนตัวบางเครื่องเขียนไม่ได้: ไม่วัดผล */ }
  if (v === 'granted') load();
  else if (loaded) {
    (window as W).gtag?.('consent', 'update', { analytics_storage: 'denied' });
    // ลบคุกกี้ GA ที่เคยตั้งไว้ (_ga, _ga_XXXX)
    document.cookie.split(';').map((c) => c.split('=')[0].trim()).filter((n) => n.startsWith('_ga'))
      .forEach((n) => { document.cookie = `${n}=; Max-Age=0; path=/; domain=${location.hostname.replace(/^www\./, '.')}`; document.cookie = `${n}=; Max-Age=0; path=/`; });
  }
  dispatchEvent(new CustomEvent('consent:change', { detail: v }));
}

function clean(p: Params): Params {
  const out: Params = {};
  for (const [k, v] of Object.entries(p)) {
    if (!ALLOWED.has(k) || v == null) continue;
    if (k === 'items' && Array.isArray(v)) {
      out.items = v.map((it: Params) => Object.fromEntries(Object.entries(it).filter(([ik, iv]) => ITEM_KEYS.has(ik) && iv != null)));
    } else if (typeof v === 'string') out[k] = v.slice(0, 100);
    else if (typeof v === 'number' && Number.isFinite(v)) out[k] = v;
  }
  return out;
}

/** ส่งอีเวนต์ (ทำงานเฉพาะเมื่อมีรหัส GA และลูกค้ายินยอมแล้ว) · ตั้ง localStorage.trackDebug = '1' เพื่อดูใน console ตอนทดสอบ */
export function track(name: EventName, params: Params = {}) {
  const p = clean(params);
  try { if (localStorage.getItem('trackDebug') === '1') console.info('[track]', name, p); } catch { /* ignore */ }
  if (!GA_ID || getConsent() !== 'granted') return;
  load();
  (window as W).gtag?.('event', name, p);
}

/** แปลง SKU ของตะกร้า (beta-oil:4) เป็น item ของ GA4 */
export function itemOf(sku: string, price: number | null, quantity = 1) {
  const boxes = Number(sku.split(':')[1]) || 1;
  return { item_id: sku, item_name: 'BetaOil', item_variant: `${boxes} box`, price: price ?? undefined, quantity };
}

// เปิดหน้าแล้วเคยยินยอมไว้: โหลด GA ทันที (หลังหน้าโหลดเสร็จ ไม่แย่งความเร็วหน้าแรก)
if (typeof window !== 'undefined' && GA_ID && getConsent() === 'granted') {
  const go = () => ('requestIdleCallback' in window ? requestIdleCallback(load, { timeout: 3000 }) : setTimeout(load, 1500));
  document.readyState === 'complete' ? go() : addEventListener('load', go, { once: true });
}
