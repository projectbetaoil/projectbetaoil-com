// วาดรายการในตะกร้า (ใช้ร่วมกันทั้งลิ้นชักตะกร้าและหน้า /cart/)
// อัปเดตเฉพาะแถวที่เปลี่ยน (ไม่ล้างทั้งรายการ) จึงไม่กระพริบ และปุ่มที่กำลังกดไม่หลุดโฟกัส
import { rows, setQty, remove, restore, baht, MAX_QTY, type Row } from '@/lib/cart';

const svg = (d: string) => `<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
export const icons = {
  minus: svg('<path d="M5 12h14"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>'),
  trash: svg('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'),
};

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
    <button type="button" class="cl-del" data-act="del">${icons.trash}<span>ลบ</span></button>`;
  return li;
};

const fill = (li: HTMLLIElement, r: Row) => {
  const name = `${r.product.name} ${r.variant.label}`;
  const img = li.querySelector('img')!;
  const src = `/images/d/${r.variant.image}.webp`;
  if (img.getAttribute('src') !== src) img.src = src;
  li.querySelector<HTMLAnchorElement>('.cl-img')!.href = r.product.url;
  const a = li.querySelector<HTMLAnchorElement>('.cl-name a')!; a.href = r.product.url; a.textContent = r.product.name;
  li.querySelector('.cl-var')!.textContent = r.variant.label;
  li.querySelector('.cl-unit')!.textContent = r.variant.price == null ? 'รอราคา' : `${baht(r.variant.price)} / ชุด`;
  li.querySelector('.cl-total')!.textContent = r.lineTotal == null ? '–' : baht(r.lineTotal);
  li.querySelector('output')!.textContent = String(r.qty);
  li.querySelector('.step')!.setAttribute('aria-label', `จำนวน ${name}`);
  const dec = li.querySelector<HTMLButtonElement>('[data-act=dec]')!, inc = li.querySelector<HTMLButtonElement>('[data-act=inc]')!;
  dec.disabled = r.qty <= 1; dec.setAttribute('aria-label', `ลดจำนวน ${name}`);
  inc.disabled = r.qty >= MAX_QTY; inc.setAttribute('aria-label', `เพิ่มจำนวน ${name}`);
  li.querySelector('[data-act=del]')!.setAttribute('aria-label', `ลบ ${name} ออกจากตะกร้า`);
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
        if (gone) toast(`ลบ ${r.variant.label} แล้ว`, () => restore(gone.line, gone.index));
        next?.focus({ preventScroll: true });
      };
      matchMedia('(prefers-reduced-motion: reduce)').matches ? go() : setTimeout(go, 180);
    }
  });
};
