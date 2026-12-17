-- ร่างระบบโค้ดส่วนลด (ยังไม่ได้ apply เข้าฐานข้อมูล: รอเปิดระบบหลังบ้าน)
-- เมื่อพร้อม: ย้ายไฟล์นี้ไป supabase/migrations/ ตั้งชื่อตามเวลา แล้ว apply · เปิด shop.promoLive ใน src/data/site.ts
-- หลักการ: หน้าเว็บไม่รู้รายการโค้ดเลย ส่งโค้ด + ตะกร้ามาถาม check_promo แล้วแสดงผลตามคำตอบ
--          ตอนสั่งซื้อ place_order ต้องเรียก promo_quote ซ้ำเองและหักส่วนลดจากราคาในฐานข้อมูล ไม่เชื่อตัวเลขจากเบราว์เซอร์

create table public.promo_codes (
  id bigint generated always as identity primary key,
  code text not null unique check (code ~ '^[A-Z0-9-]{3,20}$'),   -- เก็บเป็นตัวใหญ่เสมอ
  kind text not null check (kind in ('percent', 'fixed', 'free_shipping')),
  value numeric(10, 2) not null default 0 check (value >= 0),      -- percent: 1-100 · fixed: บาท · free_shipping: 0
  max_discount numeric(10, 2) check (max_discount > 0),            -- เพดานส่วนลดสำหรับแบบ percent (null = ไม่จำกัด)
  min_subtotal numeric(10, 2) not null default 0,                  -- ยอดขั้นต่ำ (ยอดสินค้าที่เข้าเงื่อนไข)
  skus text[],                                                     -- null = ทุกสินค้า · เช่น {beta-oil:4,beta-oil:8}
  product_slugs text[],                                            -- null = ทุกสินค้า · เช่น {beta-oil}
  starts_at timestamptz not null default now(),
  ends_at timestamptz,                                             -- null = ไม่หมดอายุ (เช่นโค้ดวันเดียว: ตั้ง 00:00-23:59 เวลาไทย)
  usage_limit integer check (usage_limit > 0),                     -- ใช้ได้ทั้งหมดกี่ครั้ง (null = ไม่จำกัด)
  per_phone_limit integer check (per_phone_limit > 0),             -- ต่อเบอร์โทรลูกค้า
  used_count integer not null default 0,
  is_active boolean not null default true,
  note text,
  created_at timestamptz not null default now(),
  check (kind <> 'percent' or value between 1 and 100),
  check (ends_at is null or ends_at > starts_at)
);
alter table public.promo_codes enable row level security;   -- ไม่มี policy ให้ anon: อ่านตารางตรงๆ ไม่ได้

alter table public.orders add column promo_code text, add column discount numeric(10, 2) not null default 0;

-- คำนวณส่วนลดจากตะกร้า (ใช้ทั้ง check_promo และ place_order)
create function public.promo_quote(p_code text, p_items jsonb, p_phone text default null)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_code text := upper(btrim(coalesce(p_code, '')));
  v_p public.promo_codes;
  v_sub numeric := 0; v_elig numeric := 0; v_disc numeric := 0;
  v_item jsonb; v_pkg record;
begin
  if v_code !~ '^[A-Z0-9-]{3,20}$' then return jsonb_build_object('ok', false, 'reason', 'not_found'); end if;
  select * into v_p from public.promo_codes where code = v_code and is_active;
  if not found then return jsonb_build_object('ok', false, 'reason', 'not_found'); end if;
  if now() < v_p.starts_at then return jsonb_build_object('ok', false, 'reason', 'not_started'); end if;
  if v_p.ends_at is not null and now() >= v_p.ends_at then return jsonb_build_object('ok', false, 'reason', 'expired'); end if;
  if v_p.usage_limit is not null and v_p.used_count >= v_p.usage_limit then return jsonb_build_object('ok', false, 'reason', 'used_up'); end if;
  if p_phone is not null and v_p.per_phone_limit is not null and (
    select count(*) from public.orders o where o.promo_code = v_p.code and o.phone = p_phone and o.status <> 'cancelled') >= v_p.per_phone_limit
  then return jsonb_build_object('ok', false, 'reason', 'used_up'); end if;
  for v_item in select * from jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) loop
    select pk.box_count, pk.price, pr.slug into v_pkg
    from public.product_packages pk join public.products pr on pr.id = pk.product_id
    where pr.status = 'active' and pk.is_active and pr.slug || ':' || pk.box_count = (v_item ->> 'sku');
    continue when not found;
    v_sub := v_sub + v_pkg.price * least(greatest((v_item ->> 'qty')::int, 1), 20);
    if (v_p.skus is null or (v_pkg.slug || ':' || v_pkg.box_count) = any(v_p.skus))
       and (v_p.product_slugs is null or v_pkg.slug = any(v_p.product_slugs)) then
      v_elig := v_elig + v_pkg.price * least(greatest((v_item ->> 'qty')::int, 1), 20);
    end if;
  end loop;
  if v_elig = 0 then return jsonb_build_object('ok', false, 'reason', 'not_applicable'); end if;
  if v_elig < v_p.min_subtotal then return jsonb_build_object('ok', false, 'reason', 'min_subtotal', 'min_subtotal', v_p.min_subtotal); end if;
  v_disc := case v_p.kind
    when 'percent' then least(round(v_elig * v_p.value / 100), coalesce(v_p.max_discount, v_elig))
    when 'fixed' then least(v_p.value, v_elig)
    else 0 end;
  return jsonb_build_object('ok', true, 'code', v_p.code, 'kind', v_p.kind, 'value', v_p.value, 'discount', v_disc,
    'free_shipping', v_p.kind = 'free_shipping', 'min_subtotal', v_p.min_subtotal, 'ends_at', v_p.ends_at);
end $$;

-- หน้าเว็บเรียกอันนี้ (anon) ตอนลูกค้ากด "ใช้โค้ด"
create function public.check_promo(p_code text, p_items jsonb)
returns jsonb language sql stable security definer set search_path = '' as $$ select public.promo_quote(p_code, p_items, null) $$;
revoke all on function public.promo_quote(text, jsonb, text) from public, anon, authenticated;
revoke all on function public.check_promo(text, jsonb) from public;
grant execute on function public.check_promo(text, jsonb) to anon, authenticated;
-- TODO ตอนเปิดใช้: ใน place_order อ่าน p ->> 'promo_code' เรียก promo_quote(code, items, phone) หักส่วนลด
--   บันทึก orders.promo_code/discount และ update promo_codes set used_count = used_count + 1 (ล็อกแถวด้วย for update)
--   ควรจำกัดจำนวนครั้งที่ลองโค้ดต่อ IP (เช่น ผ่าน Edge Function) กันการสุ่มเดาโค้ด
