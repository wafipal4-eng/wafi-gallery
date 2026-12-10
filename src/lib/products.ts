import { supabase, supabaseConfigured, PUBLIC_PRODUCT_COLUMNS } from "./supabase";
import { PublicProduct } from "./types";

/**
 * جلب منتجات المعرض للزوار.
 * الصور القديمة المحفوظة نصّاً (base64) داخل قاعدة البيانات تُستبعد هنا لأنها كانت
 * تجعل الصفحة تحمّل عدة ميغابايت قبل أن يظهر أي منتج. تُنقل تلقائياً إلى Storage
 * عند فتح لوحة التحكم، ثم تظهر صورها من جديد.
 */
export async function fetchPublicProducts(): Promise<{ products: PublicProduct[]; error: boolean }> {
  if (!supabaseConfigured) return { products: [], error: true };
  const { data, error } = await supabase
    .from("products")
    .select(PUBLIC_PRODUCT_COLUMNS)
    .eq("is_active", true)
    .order("created_at", { ascending: false });
  if (error) return { products: [], error: true };
  const products = ((data as unknown as PublicProduct[]) || []).map((p) =>
    p.image_url && p.image_url.startsWith("data:") ? { ...p, image_url: null } : p
  );
  return { products, error: false };
}
