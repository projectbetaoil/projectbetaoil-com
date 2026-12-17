// แคตตาล็อกสินค้าที่ขายได้บนเว็บ (รองรับหลายสินค้า): ตะกร้าและหน้าชำระเงินอ่านจากที่นี่ที่เดียว
// เพิ่มสินค้าใหม่ = เพิ่ม 1 รายการใน catalog ด้านล่าง + เพิ่มสินค้า/ชุดราคาเดียวกันใน Supabase (products, product_packages)
// SKU = slug ของสินค้า + ":" + จำนวนกล่องของชุด เช่น beta-oil:4 (ฐานข้อมูลใช้รูปแบบเดียวกัน)
import { product } from './site';
import { packLabelEn } from '@/i18n';

export type Variant = {
  sku: string;
  label: string;          // ชื่อชุด เช่น "ชุดทดลอง 4 กล่อง"
  labelEn: string;        // ชื่อชุดภาษาอังกฤษ (หน้า /en/)
  units: number;          // จำนวนกล่องในชุด
  price: number | null;   // ราคาขาย (บาท) null = ยังไม่เปิดขายชุดนี้
  compareAt: number | null;
  image: string;          // ชื่อรูปใน public/images/d/ (ไม่ต้องใส่นามสกุล)
};
export type CatalogProduct = { slug: string; name: string; url: string; variants: Variant[] };

export const catalog: CatalogProduct[] = [
  {
    slug: product.slug,
    name: product.shortName,
    url: `/products/${product.slug}/`,
    variants: product.packs.map((p) => ({
      sku: `${product.slug}:${p.boxes}`,
      label: p.label,
      labelEn: packLabelEn(p.boxes),
      units: p.boxes,
      price: p.price,
      compareAt: p.compareAt,
      image: p.image ?? 'box-front',
    })),
  },
];

export const skuOf = (slug: string, units: number) => `${slug}:${units}`;
const index = new Map(catalog.flatMap((p) => p.variants.map((v) => [v.sku, { product: p, variant: v }] as const)));
export const findSku = (sku: string) => index.get(sku);
