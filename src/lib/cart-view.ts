// วาดรายการในตะกร้า (ใช้ร่วมกันทั้งลิ้นชักตะกร้าและหน้า /cart/)
// อัปเดตเฉพาะแถวที่เปลี่ยน (ไม่ล้างทั้งรายการ) จึงไม่กระพริบ และปุ่มที่กำลังกดไม่หลุดโฟกัส
import { rows, setQty, remove, restore, baht, MAX_QTY, type Row } from '@/lib/cart';

import { icon } from '@/lib/icons';
import { tx, isEn, lp } from '@/i18n/client';
const vLabel = (r: Row) => (isEn() ? r.variant.labelEn : r.variant.label);
export const icons = { minus: icon('minus', 18), plus: icon('plus', 18), trash: icon('trash-2', 17) };

const make = (r: Row) => {
  const li = document.createElement('li');
  li.className = 'cl'; li.dataset.sku = r.sku;
  li.innerHTML = `
    <a class="cl-img" tabindex="-1" aria-hidden="true"><img alt="" width="72" height="72" loading="lazy" decoding="async" /></a>
    <div class="cl-info">
      <p class="cl-name"><a></a></p>
      <p class="cl-var"></p>
      <p class="cl-unit"></p>
    </div>
    <p class="cl-total"></p>
    <div class="step" role="group">
      <button type="button" data-act="dec">${icons.minus}</button>
      <output aria-live="polite"></output>
      <button type="button" data-act="inc">${icons.plus}</button>
    </div>
    <button type="button" class="cl-del" data-act="del">${icons.trash}<span>${tx('ลบ', 'Remove')}</span></button>`;
  return li;
};

const fill = (li: HTMLLIElement, r: Row) => {
  const name = `${r.product.name} ${vLabel(r)}`;
  const img = li.querySelector('img')!;
  const src = `/images/d/${r.variant.image}.webp`;
  if (img.getAttribute('src') !== src) img.src = src;
  li.querySelector<HTMLAnchorElement>('.cl-img')!.href = lp(r.product.url);
  const a = li.querySelector<HTMLAnchorElement>('.cl-name a')!; a.href = lp(r.product.url); a.textContent = r.product.name;
  li.querySelector('.cl-var')!.textContent = vLabel(r);
  li.querySelector('.cl-unit')!.textContent = r.variant.price == null ? tx('รอราคา', 'Price pending') : `${baht(r.variant.price)} / ${tx('ชุด', 'set')}`;
  li.querySelector('.cl-total')!.textContent = r.lineTotal == null ? '–' : baht(r.lineTotal);
  li.querySelector('output')!.textContent = String(r.qty);
  li.querySelector('.step')!.setAttribute('aria-label', tx(`จำนวน ${name}`, `Quantity of ${name}`));
  const dec = li.querySelector<HTMLButtonElement>('[data-act=dec]')!, inc = li.querySelector<HTMLButtonElement>('[data-act=inc]')!;
  dec.disabled = r.qty <= 1; dec.setAttribute('aria-label', tx(`ลดจำนวน ${name}`, `Decrease ${name}`));
  inc.disabled = r.qty >= MAX_QTY; inc.setAttribute('aria-label', tx(`เพิ่มจำนวน ${name}`, `Increase ${name}`));
  li.querySelector('[data-act=del]')!.setAttribute('aria-label', tx(`ลบ ${name} ออกจากตะกร้า`, `Remove ${name} from cart`));
};

export const renderLines = (ul: HTMLUListElement, list = rows()) => {
  const keep = new Set(list.map((r) => r.sku));
  ul.querySelectorAll<HTMLLIElement>(':scope > li').forEach((li) => { if (!keep.has(li.dataset.sku!)) li.remove(); });
  list.forEach((r, i) => {
    let li = ul.querySelector<HTMLLIElement>(`:scope > li[data-sku="${CSS.escape(r.sku)}"]`);
    if (!li) li = make(r);
    fill(li, r);
    if (ul.children[i] !== li) ul.insertBefore(li, ul.children[i] ?? null);
  });
};

// ปุ่มในแถว: + − ลบ (ลบแล้วมีปุ่ม "เลิกทำ" ใน toast)
export const bindLines = (ul: HTMLUListElement, toast: (msg: string, undo?: () => void) => void) => {
  ul.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>('button[data-act]');
    const li = b?.closest<HTMLLIElement>('li[data-sku]');
    if (!b || !li) return;
    const sku = li.dataset.sku!;
    const r = rows().find((x) => x.sku === sku);
    if (!r) return;
    if (b.dataset.act === 'inc') setQty(sku, r.qty + 1);
    else if (b.dataset.act === 'dec') setQty(sku, r.qty - 1);
    else if (b.dataset.act === 'del') {
      const next = (li.nextElementSibling ?? li.previousElementSibling)?.querySelector<HTMLElement>('[data-act=del]');
      li.classList.add('out');
      const go = () => {
        const gone = remove(sku);
        if (gone) toast(tx(`ลบ ${r.variant.label} แล้ว`, `Removed ${r.variant.labelEn}`), () => restore(gone.line, gone.index));
        next?.focus({ preventScroll: true });
      };
      matchMedia('(prefers-reduced-motion: reduce)').matches ? go() : setTimeout(go, 180);
    }
  });
};
