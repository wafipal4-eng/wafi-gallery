-- تحديث صغير لمن شغّل supabase-setup.sql سابقاً: شغّله مرة واحدة من SQL Editor
-- السبب: حذف الصور من Storage يحتاج صلاحية قراءة، وبدونها تبقى صور المنتجات المحذوفة مخزّنة
drop policy if exists "product images admin select" on storage.objects;
create policy "product images admin select" on storage.objects
  for select to authenticated using (bucket_id = 'product-images' and public.is_admin());
