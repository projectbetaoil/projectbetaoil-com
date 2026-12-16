// ตะกร้าเก็บในเครื่องผู้ใช้ (localStorage) ไม่ต้องมี server จนถึงขั้นยืนยันคำสั่งซื้อ
export type Line = { id: string; label: string; price: number | null; qty: number };
const KEY = 'betaoil-cart';
export const getCart = (): Line[] => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };
export const saveCart = (c: Line[]) => localStorage.setItem(KEY, JSON.stringify(c));
export const addToCart = (item: Omit<Line, 'qty'>, qty = 1) => {
  const c = getCart(); const hit = c.find((l) => l.id === item.id);
  if (hit) hit.qty += qty; else c.push({ ...item, qty });
  saveCart(c);
};
export const total = (c: Line[]) => c.every((l) => l.price != null) ? c.reduce((s, l) => s + (l.price ?? 0) * l.qty, 0) : null;
