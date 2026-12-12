export interface PublicProduct {
  id: string;
  name: string;
  color: string | null;
  size?: string | null;
  number?: string | null;
  selling_price: number | null;
  quantity: number | null;
  image_url: string | null;
  /** كل صور المنتج بالترتيب (الأولى هي الرئيسية). المنتجات القديمة قد لا تملك هذا الحقل */
  images?: string[] | null;
  /** وحدة البيع: قطعة، حبة، كيلو... (اختيارية) */
  unit?: string | null;
  /** ملاحظات تظهر للزوار في المعرض (اختيارية) */
  notes?: string | null;
  is_active: boolean;
  created_at?: string;
}

export interface Product extends PublicProduct {
  cost_price: number | null;
}

// قائمة الألوان مع كود اللون لعرض دائرة اللون في الموقع ولوحة التحكم
export const COLOR_SWATCHES: { name: string; hex: string }[] = [
  { name: "بلا", hex: "" },
  { name: "أسود", hex: "#111111" },
  { name: "أبيض", hex: "#ffffff" },
  { name: "سكني", hex: "#8a8d91" },
  { name: "فضي", hex: "#c0c0c0" },
  { name: "ذهبي", hex: "#d4af37" },
  { name: "أصفر", hex: "#f5c518" },
  { name: "برتقالي", hex: "#f57c00" },
  { name: "أحمر", hex: "#d32f2f" },
  { name: "برغندي", hex: "#800020" },
  { name: "زهري", hex: "#f48fb1" },
  { name: "بنفسجي", hex: "#7b1fa2" },
  { name: "أزرق", hex: "#1e63d6" },
  { name: "سماوي", hex: "#64b5f6" },
  { name: "كحلي", hex: "#1a2a5a" },
  { name: "تركواز", hex: "#1abc9c" },
  { name: "أخضر", hex: "#2e7d32" },
  { name: "زيتي", hex: "#6b7a2a" },
  { name: "بني", hex: "#6d4c41" },
  { name: "بيج", hex: "#d8c3a5" },
  { name: "كريمي", hex: "#f3e9d2" },
  { name: "متعدد الألوان", hex: "conic-gradient(#d32f2f, #f5c518, #2e7d32, #1e63d6, #7b1fa2, #d32f2f)" },
];
export const COLORS = COLOR_SWATCHES.map((c) => c.name);
export function colorHex(name?: string | null): string {
  if (!name) return "";
  return COLOR_SWATCHES.find((c) => c.name === name.trim())?.hex || "";
}
export const DEFAULT_COLOR = "بلا";
export const SIZES = ["XS", "S", "M", "L", "XL", "XXL"];

// وحدات البيع المقترحة (يمكن أيضاً كتابة وحدة أخرى يدوياً)
export const UNITS = ["قطعة", "حبة", "كيلو", "غرام", "لتر", "متر", "علبة", "كرتونة", "دزينة", "طقم", "زوج"];

/** أقصى عدد صور للمنتج الواحد */
export const MAX_IMAGES = 8;

/** كل صور المنتج: من حقل images إن وُجد، وإلا الصورة الوحيدة القديمة image_url */
export function productImages(p: { images?: string[] | null; image_url?: string | null }): string[] {
  const list = p.images && p.images.length ? p.images : p.image_url ? [p.image_url] : [];
  return list.filter((u) => typeof u === "string" && u.length > 0);
}

/** تنسيق السعر مع الوحدة: "10 ₪ / كيلو" أو "10 ₪" إن لم تُحدد وحدة */
export function formatPrice(price: number, unit?: string | null): string {
  const u = (unit || "").trim();
  return u ? `${price} ₪ / ${u}` : `${price} ₪`;
}
