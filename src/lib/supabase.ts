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

/** الأعمدة الجديدة في v7 (الوحدة، الملاحظات، الصور المتعددة). تحتاج تشغيل supabase-v7.sql مرة واحدة */
export const PUBLIC_PRODUCT_COLUMNS_V7 = PUBLIC_PRODUCT_COLUMNS + ",unit,notes,images";

/** هل الخطأ سببه أن أعمدة v7 غير موجودة بعد في قاعدة البيانات؟ */
export function isMissingV7Columns(error: { message?: string; code?: string } | null): boolean {
  if (!error) return false;
  const m = (error.message || "").toLowerCase();
  return /\b(unit|notes|images)\b/.test(m) && (m.includes("column") || m.includes("permission") || error.code === "PGRST204" || error.code === "42703" || error.code === "42501");
}

export const V7_SQL_HINT =
  "قاعدة البيانات تحتاج تحديثاً صغيراً: افتح Supabase > SQL Editor والصق محتوى الملف supabase-v7.sql ثم اضغط Run، وبعدها أعد الحفظ.";
