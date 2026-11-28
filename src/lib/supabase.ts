import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

/** هل تم ضبط متغيرات Supabase؟ إن لم تُضبط نعرض رسالة بدل أن ينهار الموقع */
export const supabaseConfigured = Boolean(supabaseUrl && supabaseKey);

if (!supabaseConfigured && typeof window !== "undefined") {
  console.error(
    "Supabase غير مُعد: أضف NEXT_PUBLIC_SUPABASE_URL و NEXT_PUBLIC_SUPABASE_ANON_KEY في ملف .env.local أو في إعدادات الاستضافة"
  );
}

export const supabase = createClient(
  supabaseUrl || "https://placeholder.supabase.co",
  supabaseKey || "placeholder-key"
);

export const IMAGES_BUCKET = "product-images";

/** الأعمدة المسموح عرضها للزوار (بدون سعر التكلفة) */
export const PUBLIC_PRODUCT_COLUMNS =
  "id,name,color,size,number,selling_price,quantity,image_url,is_active,created_at";
