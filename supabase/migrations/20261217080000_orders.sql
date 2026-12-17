-- ============================================================
-- Migration: คำสั่งซื้อ (orders) + รายการในคำสั่งซื้อ (order_items) + สลิปโอนเงิน
--
-- หลักความปลอดภัย
--  • หน้าเว็บ (anon) อ่าน/แก้ตาราง orders ตรงๆ ไม่ได้เลย (RLS เปิด ไม่มี policy)
--  • สั่งซื้อได้ผ่านฟังก์ชัน place_order() เท่านั้น ซึ่งตรวจข้อมูลทุกช่อง
--    และคิดราคาจากตาราง product_packages เอง ไม่เชื่อราคาที่ส่งมาจากเบราว์เซอร์
--  • สลิปเก็บใน bucket ส่วนตัว ลูกค้าอัปโหลดได้เฉพาะโฟลเดอร์ของออเดอร์ตัวเอง
--    (ต้องรู้ public_token ซึ่งเดาไม่ได้) และเปิดดูไฟล์ไม่ได้ (เฉพาะแอดมินใน Dashboard)
--  • PDPA: บันทึกเวลาที่ลูกค้ากดยินยอม + เวอร์ชันนโยบาย
-- ============================================================

-- 1) ค่าตั้งร้าน (แถวเดียว) แก้ใน Supabase > Table editor > shop_settings
create table public.shop_settings (
  id boolean primary key default true check (id),
  shipping_fee numeric(12, 2) not null default 0 check (shipping_fee >= 0),       -- ค่าส่งต่อออเดอร์
  free_shipping_min numeric(12, 2) check (free_shipping_min >= 0),                -- ยอดขั้นต่ำส่งฟรี (ว่าง = ไม่มีโปร)
  cod_fee numeric(12, 2) not null default 0 check (cod_fee >= 0),                 -- ค่าธรรมเนียมเก็บเงินปลายทาง
  accept_orders boolean not null default true,                                    -- ปิดรับออเดอร์ชั่วคราว
  card_enabled boolean not null default false,                                    -- เปิดเมื่อเชื่อม payment gateway แล้ว
  updated_at timestamptz not null default now()
);
insert into public.shop_settings default values;

-- 2) คำสั่งซื้อ
create sequence public.order_no_seq;

create table public.orders (
  id bigint generated always as identity primary key,
  order_no text not null unique,                                   -- เลขที่ลูกค้าเห็น เช่น BO261217-00001
  public_token uuid not null unique default gen_random_uuid(),     -- กุญแจลับของลูกค้าสำหรับแนบสลิป
  status text not null default 'new'
    check (status in ('new', 'confirmed', 'packing', 'shipped', 'delivered', 'cancelled')),
  payment_method text not null check (payment_method in ('promptpay', 'cod', 'line', 'card')),
  payment_status text not null default 'unpaid'
    check (payment_status in ('unpaid', 'slip_uploaded', 'paid', 'refunded', 'failed')),

  customer_name text not null,
  phone text not null check (phone ~ '^0[0-9]{8,9}$'),
  email text,
  address_line text not null,
  subdistrict text not null,
  district text not null,
  province text not null,
  postcode text not null check (postcode ~ '^[1-9][0-9]{4}$'),
  note text,

  subtotal numeric(12, 2) not null check (subtotal > 0),
  shipping_fee numeric(12, 2) not null default 0,
  cod_fee numeric(12, 2) not null default 0,
  total numeric(12, 2) not null check (total > 0),

  slip_path text,
  slip_uploaded_at timestamptz,
  tracking_no text,                                                -- เลขพัสดุ (แอดมินกรอก)
  admin_note text,

  pdpa_consent_at timestamptz not null,
  pdpa_version text not null,
  marketing_consent boolean not null default false,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index orders_created_at_idx on public.orders (created_at desc);
create index orders_phone_idx on public.orders (phone, created_at desc);

create table public.order_items (
  id bigint generated always as identity primary key,
  order_id bigint not null references public.orders (id) on delete cascade,
  package_id bigint not null references public.product_packages (id) on delete restrict,
  sku text not null,                       -- slug:จำนวนกล่อง เช่น beta-oil:4
  label text not null,
  box_count integer not null,
  unit_price numeric(12, 2) not null,
  qty integer not null check (qty between 1 and 20),
  line_total numeric(12, 2) not null
);
create index order_items_order_id_idx on public.order_items (order_id);
create index order_items_package_id_idx on public.order_items (package_id);

create trigger orders_set_updated_at before update on public.orders
for each row execute function public.set_updated_at();
create trigger shop_settings_set_updated_at before update on public.shop_settings
for each row execute function public.set_updated_at();

-- 3) สิทธิ์: หน้าเว็บแตะตารางเหล่านี้ตรงๆ ไม่ได้
revoke all on public.shop_settings, public.orders, public.order_items from anon, authenticated;
revoke all on sequence public.order_no_seq from anon, authenticated;
grant all on public.shop_settings, public.orders, public.order_items to service_role;
alter table public.shop_settings enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

-- 4) ค่าที่หน้าชำระเงินต้องใช้ (ค่าส่ง + ราคาปัจจุบัน) อ่านได้โดยไม่เปิดตาราง
create function public.checkout_config()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'shipping_fee', s.shipping_fee,
    'free_shipping_min', s.free_shipping_min,
    'cod_fee', s.cod_fee,
    'accept_orders', s.accept_orders,
    'card_enabled', s.card_enabled,
    'packages', coalesce((
      select jsonb_agg(jsonb_build_object('sku', p.slug || ':' || pk.box_count, 'price', pk.price, 'compare_at_price', pk.compare_at_price)
                       order by p.sort_order, pk.box_count)
      from public.product_packages pk
      join public.products p on p.id = pk.product_id
      where p.status = 'active' and pk.is_active
    ), '[]'::jsonb)
  )
  from public.shop_settings s;
$$;

-- 5) สั่งซื้อ: ตรวจทุกช่อง คิดราคาเอง บันทึก แล้วคืนสรุปให้หน้าเว็บ
create function public.place_order(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  s public.shop_settings;
  c jsonb := p -> 'customer';
  v_name text := btrim(coalesce(c ->> 'name', ''));
  v_phone text := regexp_replace(coalesce(c ->> 'phone', ''), '[^0-9]', '', 'g');
  v_email text := nullif(lower(btrim(coalesce(c ->> 'email', ''))), '');
  v_addr text := btrim(coalesce(c ->> 'address', ''));
  v_sub text := btrim(coalesce(c ->> 'subdistrict', ''));
  v_dist text := btrim(coalesce(c ->> 'district', ''));
  v_prov text := btrim(coalesce(c ->> 'province', ''));
  v_zip text := btrim(coalesce(c ->> 'postcode', ''));
  v_note text := nullif(btrim(coalesce(p ->> 'note', '')), '');
  v_method text := coalesce(p ->> 'payment_method', '');
  v_items jsonb := p -> 'items';
  v_item jsonb;
  v_pkg record;
  v_qty integer;
  v_subtotal numeric(12, 2) := 0;
  v_ship numeric(12, 2);
  v_cod numeric(12, 2) := 0;
  v_order public.orders;
  v_lines jsonb := '[]'::jsonb;
  v_seen bigint[] := '{}';
begin
  select * into s from public.shop_settings where id;
  if not s.accept_orders then raise exception 'orders_closed' using errcode = 'P0001'; end if;

  -- ยินยอม PDPA (บังคับ)
  if coalesce((p ->> 'pdpa_consent')::boolean, false) is not true then
    raise exception 'consent_required' using errcode = 'P0001';
  end if;

  -- ช่องลูกค้า
  if char_length(v_name) not between 2 and 100 then raise exception 'invalid_name' using errcode = 'P0001'; end if;
  if v_phone !~ '^0[0-9]{8,9}$' then raise exception 'invalid_phone' using errcode = 'P0001'; end if;
  if v_email is not null and (char_length(v_email) > 254 or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$') then
    raise exception 'invalid_email' using errcode = 'P0001';
  end if;
  if char_length(v_addr) not between 5 and 300 then raise exception 'invalid_address' using errcode = 'P0001'; end if;
  if char_length(v_sub) not between 2 and 100 then raise exception 'invalid_subdistrict' using errcode = 'P0001'; end if;
  if char_length(v_dist) not between 2 and 100 then raise exception 'invalid_district' using errcode = 'P0001'; end if;
  if char_length(v_prov) not between 2 and 60 then raise exception 'invalid_province' using errcode = 'P0001'; end if;
  if v_zip !~ '^[1-9][0-9]{4}$' then raise exception 'invalid_postcode' using errcode = 'P0001'; end if;
  if v_note is not null and char_length(v_note) > 500 then raise exception 'invalid_note' using errcode = 'P0001'; end if;
  if v_method not in ('promptpay', 'cod', 'line', 'card') then raise exception 'invalid_method' using errcode = 'P0001'; end if;
  if v_method = 'card' and not s.card_enabled then raise exception 'method_unavailable' using errcode = 'P0001'; end if;

  -- กันยิงออเดอร์รัวๆ: เบอร์เดียวกันไม่เกิน 3 ออเดอร์ใน 10 นาที, ทั้งร้านไม่เกิน 60 ออเดอร์ต่อนาที
  if (select count(*) from public.orders where phone = v_phone and created_at > now() - interval '10 minutes') >= 3
     or (select count(*) from public.orders where created_at > now() - interval '1 minute') >= 60 then
    raise exception 'rate_limited' using errcode = 'P0001';
  end if;

  -- รายการสินค้า: 1–10 บรรทัด, ชุดต้องเปิดขายอยู่, จำนวน 1–20
  if jsonb_typeof(v_items) <> 'array' or jsonb_array_length(v_items) not between 1 and 10 then
    raise exception 'invalid_items' using errcode = 'P0001';
  end if;
  for v_item in select * from jsonb_array_elements(v_items) loop
    begin
      v_qty := (v_item ->> 'qty')::integer;
    exception when others then
      raise exception 'invalid_items' using errcode = 'P0001';
    end;
    if v_qty is null or v_qty not between 1 and 20 then raise exception 'invalid_items' using errcode = 'P0001'; end if;
    -- sku = slug ของสินค้า : จำนวนกล่องของชุด เช่น beta-oil:4 (รองรับสินค้าหลายตัว)
    select pk.id, pk.box_count, pk.price, pr.name_th, pr.slug into v_pkg
    from public.product_packages pk join public.products pr on pr.id = pk.product_id
    where pr.status = 'active' and pk.is_active
      and pr.slug || ':' || pk.box_count = (v_item ->> 'sku');
    if not found or v_pkg.id = any(v_seen) then raise exception 'invalid_items' using errcode = 'P0001'; end if;
    v_seen := v_seen || v_pkg.id;
    v_subtotal := v_subtotal + v_pkg.price * v_qty;
    v_lines := v_lines || jsonb_build_object('package_id', v_pkg.id, 'sku', v_pkg.slug || ':' || v_pkg.box_count, 'name', v_pkg.name_th, 'box_count', v_pkg.box_count, 'price', v_pkg.price, 'qty', v_qty);
  end loop;

  v_ship := case when s.free_shipping_min is not null and v_subtotal >= s.free_shipping_min then 0 else s.shipping_fee end;
  if v_method = 'cod' then v_cod := s.cod_fee; end if;

  insert into public.orders (
    order_no, payment_method, customer_name, phone, email, address_line, subdistrict, district, province, postcode, note,
    subtotal, shipping_fee, cod_fee, total, pdpa_consent_at, pdpa_version, marketing_consent
  ) values (
    'BO' || to_char(now() at time zone 'Asia/Bangkok', 'YYMMDD') || '-' || lpad((nextval('public.order_no_seq') % 100000)::text, 5, '0'),
    v_method, v_name, v_phone, v_email, v_addr, v_sub, v_dist, v_prov, v_zip, v_note,
    v_subtotal, v_ship, v_cod, v_subtotal + v_ship + v_cod, now(),
    left(coalesce(p ->> 'pdpa_version', 'unknown'), 40), coalesce((p ->> 'marketing_consent')::boolean, false)
  ) returning * into v_order;

  insert into public.order_items (order_id, package_id, sku, label, box_count, unit_price, qty, line_total)
  select v_order.id, (l ->> 'package_id')::bigint, l ->> 'sku', (l ->> 'name') || ' ' || (l ->> 'box_count') || ' กล่อง',
         (l ->> 'box_count')::integer, (l ->> 'price')::numeric, (l ->> 'qty')::integer,
         (l ->> 'price')::numeric * (l ->> 'qty')::integer
  from jsonb_array_elements(v_lines) l;

  return jsonb_build_object(
    'order_no', v_order.order_no,
    'token', v_order.public_token,
    'payment_method', v_order.payment_method,
    'subtotal', v_order.subtotal,
    'shipping_fee', v_order.shipping_fee,
    'cod_fee', v_order.cod_fee,
    'total', v_order.total,
    'items', (select jsonb_agg(jsonb_build_object('sku', sku, 'label', label, 'qty', qty, 'unit_price', unit_price, 'line_total', line_total) order by id)
              from public.order_items where order_id = v_order.id),
    'created_at', v_order.created_at
  );
end;
$$;

-- 6) สลิปโอนเงิน: bucket ส่วนตัว รับเฉพาะรูป ไม่เกิน 5 MB
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('payment-slips', 'payment-slips', false, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']);

-- ใช้ใน policy: ไฟล์ต้องอยู่ในโฟลเดอร์ {public_token}/ ของออเดอร์พร้อมเพย์ที่ยังไม่ชำระ อายุไม่เกิน 7 วัน
create function public.can_upload_slip(object_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.orders o
    where o.public_token::text = split_part(object_name, '/', 1)
      and object_name ~ '^[0-9a-f-]{36}/[A-Za-z0-9._-]{1,80}$'
      and o.payment_method = 'promptpay'
      and o.payment_status in ('unpaid', 'slip_uploaded')
      and o.created_at > now() - interval '7 days'
  );
$$;

create policy "Customers upload slip to own order folder"
on storage.objects for insert to anon, authenticated
with check (bucket_id = 'payment-slips' and public.can_upload_slip(name));

-- ผูกไฟล์สลิปกับออเดอร์ (เรียกหลังอัปโหลดสำเร็จ)
create function public.attach_slip(p_token uuid, p_path text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare v_no text;
begin
  if split_part(p_path, '/', 1) <> p_token::text
     or not exists (select 1 from storage.objects where bucket_id = 'payment-slips' and name = p_path) then
    raise exception 'invalid_slip' using errcode = 'P0001';
  end if;
  update public.orders
     set slip_path = p_path, slip_uploaded_at = now(), payment_status = 'slip_uploaded'
   where public_token = p_token and payment_method = 'promptpay' and payment_status in ('unpaid', 'slip_uploaded')
  returning order_no into v_no;
  if v_no is null then raise exception 'invalid_slip' using errcode = 'P0001'; end if;
  return jsonb_build_object('order_no', v_no, 'payment_status', 'slip_uploaded');
end;
$$;

-- 7) ใครเรียกฟังก์ชันไหนได้
revoke execute on function public.checkout_config(), public.place_order(jsonb), public.can_upload_slip(text), public.attach_slip(uuid, text) from public;
grant execute on function public.checkout_config(), public.place_order(jsonb), public.can_upload_slip(text), public.attach_slip(uuid, text) to anon, authenticated, service_role;
