import { supabase, supabaseConfigured, PUBLIC_PRODUCT_COLUMNS, PUBLIC_PRODUCT_COLUMNS_V7 } from "./supabase";
import { PublicProduct } from "./types";

/**
 * جلب منتجات المعرض للزوار.
 * الصور القديمة المحفوظة نصّاً (base64) داخل قاعدة البيانات تُستبعد هنا لأنها كانت
 * تجعل الصفحة تحمّل عدة ميغابايت قبل أن يظهر أي منتج. تُنقل تلقائياً إلى Storage
 * عند فتح لوحة التحكم، ثم تظهر صورها من جديد.
 */
export async function fetchPublicProducts(): Promise<{ products: PublicProduct[]; error: boolean }> {
  if (!supabaseConfigured) return { products: [], error: true };
  const query = (columns: string) =>
    supabase.from("products").select(columns).eq("is_active", true).order("created_at", { ascending: false });
  let { data, error } = await query(PUBLIC_PRODUCT_COLUMNS_V7);
  // إن لم يُشغَّل supabase-v7.sql بعد، نعرض المنتجات بالأعمدة القديمة بدل أن يتوقف المعرض
  if (error) {
    console.warn("أعمدة الوحدة/الملاحظات/الصور غير متاحة للزوار، شغّل supabase-v7.sql:", error.message);
    ({ data, error } = await query(PUBLIC_PRODUCT_COLUMNS));
  }
  if (error) return { products: [], error: true };
  const isInline = (u: string | null | undefined) => Boolean(u && u.startsWith("data:"));
  const products = ((data as unknown as PublicProduct[]) || []).map((p) => ({
    ...p,
    image_url: isInline(p.image_url) ? null : p.image_url,
    images: p.images ? p.images.filter((u) => !isInline(u)) : null,
  }));
  return { products, error: false };
}
