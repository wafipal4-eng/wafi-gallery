-- =====================================================================
-- إعداد قاعدة بيانات معرض وافي على Supabase
-- شغّل هذا الملف كاملاً مرة واحدة من: Supabase > SQL Editor > New query
-- آمن لإعادة التشغيل (لن يحذف منتجاتك)
-- =====================================================================

-- 1) جدول المنتجات (يُنشأ فقط إذا لم يكن موجوداً)
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  color text default 'بلا',
  size text,
  number text,
  selling_price numeric not null default 0 check (selling_price >= 0),
  cost_price numeric not null default 0 check (cost_price >= 0),
  quantity integer not null default 0 check (quantity >= 0),
  image_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- اللون الافتراضي "بلا" بدل "أسود"
alter table public.products alter column color set default 'بلا';

-- أعمدة v7: الوحدة، الملاحظات، الصور المتعددة
alter table public.products add column if not exists unit text;
alter table public.products add column if not exists notes text;
alter table public.products add column if not exists images text[];

-- 2) جدول المسؤولين: فقط من يُضاف هنا يستطيع التعديل
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;

drop policy if exists "admins read own row" on public.admins;
create policy "admins read own row" on public.admins
  for select to authenticated using (user_id = auth.uid());

create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- 3) تفعيل الحماية (RLS) على المنتجات وحذف أي سياسات قديمة مفتوحة
alter table public.products enable row level security;

do $$
declare pol record;
begin
  for pol in select policyname from pg_policies where schemaname = 'public' and tablename = 'products' loop
    execute format('drop policy %I on public.products', pol.policyname);
  end loop;
end $$;

-- الزوار يرون المنتجات النشطة فقط، والمسؤول يرى الكل
create policy "products public read" on public.products
  for select to anon, authenticated
  using (is_active = true or public.is_admin());

-- الإضافة والتعديل والحذف للمسؤول فقط
create policy "products admin insert" on public.products
  for insert to authenticated with check (public.is_admin());
create policy "products admin update" on public.products
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "products admin delete" on public.products
  for delete to authenticated using (public.is_admin());

-- 4) إخفاء سعر التكلفة عن الزوار (صلاحيات على مستوى العمود)
revoke all on public.products from anon;
grant select (id, name, color, size, number, selling_price, quantity, image_url, is_active, created_at, unit, notes, images)
  on public.products to anon;
grant select, insert, update, delete on public.products to authenticated;

-- 5) مخزن الصور (Storage)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update
  set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "product images admin select" on storage.objects;
drop policy if exists "product images admin insert" on storage.objects;
drop policy if exists "product images admin update" on storage.objects;
drop policy if exists "product images admin delete" on storage.objects;

-- الحذف من Storage يحتاج صلاحية القراءة أيضاً، وبدونها يفشل حذف الصور بصمت
create policy "product images admin select" on storage.objects
  for select to authenticated using (bucket_id = 'product-images' and public.is_admin());
create policy "product images admin insert" on storage.objects
  for insert to authenticated with check (bucket_id = 'product-images' and public.is_admin());
create policy "product images admin update" on storage.objects
  for update to authenticated using (bucket_id = 'product-images' and public.is_admin());
create policy "product images admin delete" on storage.objects
  for delete to authenticated using (bucket_id = 'product-images' and public.is_admin());

-- =====================================================================
-- 6) بعد إنشاء حساب المسؤول من Authentication > Users > Add user
--    غيّر البريد في السطر التالي ثم شغّله وحده:
-- =====================================================================
-- insert into public.admins (user_id)
-- select id from auth.users where email = 'ضع_بريدك_هنا@example.com'
-- on conflict do nothing;
