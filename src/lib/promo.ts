// โค้ดส่วนลด (ฝั่งหน้าเว็บ)
// ⚠ หน้าเว็บไม่มีรายการโค้ดเลย (ห้ามใส่โค้ดจริงในไฟล์นี้) ทุกโค้ดต้องตรวจที่ระบบหลังบ้าน:
//    ร่างตาราง/ฟังก์ชันอยู่ที่ supabase/drafts/promotions.sql (check_promo) และ place_order ต้องคิดส่วนลดซ้ำเองตอนสั่งซื้อ
// ระหว่างที่ shop.promoLive = false: เก็บโค้ดที่ลูกค้ากรอกไว้เป็น "รอร้านตรวจสอบ" แล้วแนบไปในข้อความสั่งซื้อทาง LINE
//    ร้านตรวจและหักส่วนลดให้ตอนยืนยันยอด หน้าเว็บจะไม่หักเงินเอง
import { shop } from '@/data/site';
import { rows, subtotal, shippingFor } from '@/lib/cart';

export type PromoKind = 'percent' | 'fixed' | 'free_shipping';
/** ผลจากระบบหลังบ้าน (check_promo) */
export type PromoQuote =
  | { ok: true; code: string; kind: PromoKind; value: number; discount: number; free_shipping: boolean; min_subtotal: number; ends_at: string | null }
  | { ok: false; reason: PromoError; min_subtotal?: number };
export type PromoError = 'format' | 'not_found' | 'not_started' | 'expired' | 'used_up' | 'not_applicable' | 'min_subtotal' | 'network';
export type PromoState =
  | { status: 'none' }
  | { status: 'pending'; code: string } // ยังไม่เปิดระบบ: ร้านตรวจให้ทาง LINE
  | { status: 'applied'; code: string; quote: Extract<PromoQuote, { ok: true }> };

const KEY = 'betaoil-promo-v1';
const EVT = 'promo:change';
export const normalize = (s: string) => s.normalize('NFKC').toUpperCase().replace(/\s+/g, '');
export const validFormat = (c: string) => /^[A-Z0-9-]{3,20}$/.test(c);

let state: PromoState = { status: 'none' };
const save = () => {
  try { state.status === 'none' ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, JSON.stringify({ code: state.code })); } catch {}
  dispatchEvent(new CustomEvent(EVT));
};
export const get = () => state;
export const onPromoChange = (fn: () => void) => addEventListener(EVT, fn);

/** ถามระบบหลังบ้าน (ยังไม่เปิด: คืน null) */
async function quote(code: string): Promise<PromoQuote | null> {
  if (!shop.promoLive) return null;
  // TODO ตอนเปิดระบบ: เรียก Supabase RPC check_promo({ p_code: code, p_items: lines() }) ด้วย publishable key
  return { ok: false, reason: 'network' };
}

/** กด "ใช้โค้ด" */
export async function apply(raw: string): Promise<{ ok: true; state: PromoState } | { ok: false; error: PromoError; min?: number }> {
  const code = normalize(raw);
  if (!validFormat(code)) return { ok: false, error: 'format' };
  let q: PromoQuote | null;
  try { q = await quote(code); } catch { return { ok: false, error: 'network' }; }
  if (q === null) { state = { status: 'pending', code }; save(); return { ok: true, state }; }
  if (!q.ok) return { ok: false, error: q.reason, min: q.min_subtotal };
  state = { status: 'applied', code, quote: q }; save();
  return { ok: true, state };
}
export const clear = () => { state = { status: 'none' }; save(); };

/** โหลดโค้ดที่เคยกรอกไว้ แล้วตรวจใหม่ทุกครั้ง (ราคาตะกร้าอาจเปลี่ยน) */
export async function restore() {
  let code = '';
  try { code = JSON.parse(localStorage.getItem(KEY) || '{}').code || ''; } catch {}
  if (!code) return;
  const r = await apply(code);
  if (!r.ok) clear();
}

/** ยอดหลังส่วนลด ใช้แสดงผลเท่านั้น (ยอดจริงคิดที่ระบบหลังบ้าน) */
export function totals() {
  const r = rows();
  const sub = subtotal(r);
  let ship = shippingFor(sub);
  let discount = 0;
  if (state.status === 'applied') {
    discount = Math.min(state.quote.discount, sub ?? 0);
    if (state.quote.free_shipping && ship != null) ship = 0;
  }
  return { sub, ship, discount, total: sub == null ? null : Math.max(0, sub - discount + (ship ?? 0)) };
}

const EN_ERR: Record<PromoError, string> = {
  format: 'Codes use English letters, numbers and hyphens (-) only, 3–20 characters',
  not_found: 'Code not found. Please check the spelling',
  not_started: 'This code is not active yet',
  expired: 'This code has expired',
  used_up: 'This code has been fully redeemed',
  not_applicable: 'This code does not apply to the items in your cart',
  min_subtotal: 'Your order has not reached this code\'s minimum',
  network: 'Could not check the code. Please try again',
};
export const errorText = (e: PromoError, min?: number) => (typeof document !== 'undefined' && document.documentElement.lang === 'en')
  ? (e === 'min_subtotal' && min ? `Spend ฿${min.toLocaleString('en-US')} on eligible items to use this code` : EN_ERR[e])
  : ({
  format: 'โค้ดใช้ได้เฉพาะตัวอักษรภาษาอังกฤษ ตัวเลข และขีด (-) ยาว 3–20 ตัว',
  not_found: 'ไม่พบโค้ดนี้ ลองตรวจตัวสะกดอีกครั้ง',
  not_started: 'โค้ดนี้ยังไม่ถึงวันเริ่มใช้',
  expired: 'โค้ดนี้หมดอายุแล้ว',
  used_up: 'โค้ดนี้ถูกใช้ครบสิทธิ์แล้ว',
  not_applicable: 'โค้ดนี้ใช้กับสินค้าในตะกร้าไม่ได้',
  min_subtotal: min ? `ซื้อสินค้าที่ร่วมรายการครบ ฿${min.toLocaleString('th-TH')} เพื่อใช้โค้ดนี้` : 'ยอดซื้อยังไม่ถึงขั้นต่ำของโค้ดนี้',
  network: 'ตรวจโค้ดไม่สำเร็จ ลองใหม่อีกครั้ง',
})[e];
