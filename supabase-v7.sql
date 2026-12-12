-- =====================================================================
-- تحديث v7 لمعرض وافي: الوحدة + الملاحظات + صور متعددة للمنتج
-- شغّله مرة واحدة من: Supabase > SQL Editor > New query > الصق > Run
-- آمن تماماً: لا يحذف ولا يغيّر أي منتج، ويمكن تشغيله أكثر من مرة
-- =====================================================================

-- الوحدة (قطعة، حبة، كيلو...) والملاحظات وقائمة الصور
alter table public.products add column if not exists unit text;
alter table public.products add column if not exists notes text;
alter table public.products add column if not exists images text[];

-- السماح للزوار برؤية الأعمدة الجديدة (سعر التكلفة يبقى مخفياً عنهم)
grant select (unit, notes, images) on public.products to anon;

-- تحديث ذاكرة Supabase حتى تتعرّف على الأعمدة الجديدة فوراً
notify pgrst, 'reload schema';
