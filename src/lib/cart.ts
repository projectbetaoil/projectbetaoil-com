// ตะกร้าเก็บในเครื่องลูกค้า (localStorage) เก็บแค่ SKU + จำนวน
// ชื่อและราคาอ่านจากแคตตาล็อกทุกครั้ง (ไม่เชื่อค่าที่ค้างในเครื่อง) และตอนสั่งซื้อฐานข้อมูลคิดราคาใหม่อีกรอบ
import { findSku, type CatalogProduct, type Variant } from '@/data/catalog';
import { shop } from '@/data/site';

export type Line = { sku: string; qty: number };
export type Row = Line & { product: CatalogProduct; variant: Variant; lineTotal: number | null };

const KEY = 'betaoil-cart-v2';
const EVT = 'cart:change';
export const MAX_QTY = shop.maxQty;
const clamp = (n: number) => Math.max(1, Math.min(MAX_QTY, Math.round(Number(n) || 1)));

const read = (): Line[] => {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '[]');
    if (!Array.isArray(raw)) return [];
    const out: Line[] = [];
    for (const l of raw) {
      if (!l || typeof l.sku !== 'string' || !findSku(l.sku) || out.some((o) => o.sku === l.sku)) continue;
      out.push({ sku: l.sku, qty: clamp(l.qty) });
    }
    return out.slice(0, 10);
  } catch { return []; }
};
const write = (lines: Line[], detail: Record<string, unknown> = {}) => {
  try { localStorage.setItem(KEY, JSON.stringify(lines)); } catch { /* โหมดส่วนตัวบางเครื่องเขียนไม่ได้: ตะกร้ายังใช้ได้ในหน้านี้ */ }
  mem = lines;
  dispatchEvent(new CustomEvent(EVT, { detail }));
};
let mem: Line[] | null = null;

export const lines = (): Line[] => (mem ??= read()).map((l) => ({ ...l }));
export const rows = (): Row[] => lines().map((l) => {
  const hit = findSku(l.sku)!;
  return { ...l, product: hit.product, variant: hit.variant, lineTotal: hit.variant.price == null ? null : hit.variant.price * l.qty };
});
export const count = () => lines().reduce((s, l) => s + l.qty, 0);
export const subtotal = (r = rows()) => (r.every((x) => x.lineTotal != null) ? r.reduce((s, x) => s + (x.lineTotal ?? 0), 0) : null);
// ค่าส่ง: null = ร้านยังไม่กำหนด (แสดงว่า "ร้านแจ้งยืนยัน")
export const shippingFor = (sub: number | null): number | null => (sub != null && shop.freeShippingMin != null && sub >= shop.freeShippingMin ? 0 : shop.shippingFee);

export const add = (sku: string, qty = 1) => {
  if (!findSku(sku)) return;
  const c = lines(); const hit = c.find((l) => l.sku === sku);
  if (hit) hit.qty = clamp(hit.qty + qty); else c.push({ sku, qty: clamp(qty) });
  write(c, { added: sku });
};
export const setQty = (sku: string, qty: number) => write(lines().map((l) => (l.sku === sku ? { ...l, qty: clamp(qty) } : l)));
export const remove = (sku: string) => { const c = lines(); const i = c.findIndex((l) => l.sku === sku); if (i < 0) return null; const [gone] = c.splice(i, 1); write(c, { removed: sku }); return { line: gone, index: i }; };
export const restore = (line: Line, index: number) => { const c = lines().filter((l) => l.sku !== line.sku); c.splice(index, 0, line); write(c); };
export const clear = () => write([]);

// ฟังการเปลี่ยนแปลง: ทั้งในหน้านี้ และจากแท็บอื่น
export const onChange = (cb: (detail: Record<string, unknown>) => void) => {
  addEventListener(EVT, (e) => cb((e as CustomEvent).detail ?? {}));
  addEventListener('storage', (e) => { if (e.key === KEY) { mem = null; cb({}); } });
};

// ย้ายตะกร้าเวอร์ชันเก่า (id = จำนวนกล่อง) มารูปแบบ SKU ครั้งเดียว
try {
  const old = localStorage.getItem('betaoil-cart');
  if (old) {
    localStorage.removeItem('betaoil-cart');
    for (const l of JSON.parse(old) as { id: string; qty: number }[]) add(`beta-oil:${l.id}`, l.qty);
  }
} catch { /* ข้าม */ }

export const baht = (n: number) => `฿${n.toLocaleString('th-TH', { maximumFractionDigits: 2 })}`;
