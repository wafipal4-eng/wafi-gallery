import { supabase, IMAGES_BUCKET } from "./supabase";

/** توحيد النص العربي للبحث: الهمزات، التاء المربوطة، الألف المقصورة، التشكيل */
export function normalizeArabic(text: string | null | undefined): string {
  return (text || "")
    .toLowerCase()
    .replace(/[ً-ٰٟـ]/g, "") // تشكيل وتطويل
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .trim();
}

export function num(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

/** تصغير الصورة وضغطها في المتصفح قبل الرفع (أقصى بُعد 1200px) */
export async function compressImage(file: Blob, maxSize = 1200, quality = 0.82): Promise<Blob> {
  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error("تعذر قراءة الصورة"));
      i.src = bitmapUrl;
    });
    const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
    const w = Math.round(img.width * scale);
    const h = Math.round(img.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.fillStyle = "#ffffff"; // خلفية بيضاء للصور الشفافة
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    return blob || file;
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

/** يستخرج مسار الملف داخل الـ bucket من الرابط العام (للصور المرفوعة على Storage فقط) */
export function storagePathFromUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const marker = `/storage/v1/object/public/${IMAGES_BUCKET}/`;
  const i = url.indexOf(marker);
  return i === -1 ? null : decodeURIComponent(url.slice(i + marker.length).split("?")[0]);
}

/** مسار الصورة المصغّرة لصورة مرفوعة: thumbs/<اسم الملف>.jpg */
export function thumbPathFor(path: string): string {
  const file = path.split("/").pop() || path;
  return `thumbs/${file.replace(/\.[a-z0-9]+$/i, "")}.jpg`;
}

/**
 * رابط الصورة المصغّرة (حوالي 20-30KB بدل 80KB+) لعرضها في شبكة المنتجات.
 * الصور القديمة غير المرفوعة على Storage تُعاد كما هي.
 */
export function thumbUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const path = storagePathFromUrl(url);
  if (!path || path.startsWith("thumbs/")) return url;
  const marker = `/storage/v1/object/public/${IMAGES_BUCKET}/`;
  return url.slice(0, url.indexOf(marker) + marker.length) + thumbPathFor(path);
}

/** هل الصورة محفوظة نصّاً داخل قاعدة البيانات (base64)؟ هذه تثقل الموقع جداً */
export function isInlineImage(url: string | null | undefined): boolean {
  return Boolean(url && url.startsWith("data:"));
}

/** حذف صورة من Storage مع نسختها المصغّرة (يتجاهل الصور القديمة المحفوظة داخل قاعدة البيانات) */
export async function deleteStorageImage(url: string | null | undefined): Promise<void> {
  const path = storagePathFromUrl(url);
  if (!path) return;
  const { error } = await supabase.storage.from(IMAGES_BUCKET).remove([path, thumbPathFor(path)]);
  if (error) console.warn("تعذر حذف الصورة القديمة:", error.message);
}

/** إنشاء ورفع النسخة المصغّرة لصورة موجودة على Storage */
export async function uploadThumb(source: Blob, path: string): Promise<void> {
  const thumb = await compressImage(source, 480, 0.72);
  const { error } = await supabase.storage
    .from(IMAGES_BUCKET)
    .upload(thumbPathFor(path), thumb, { contentType: "image/jpeg", upsert: true, cacheControl: "31536000" });
  if (error) throw new Error(error.message);
}

/** رفع صورة إلى Supabase Storage (نسخة كاملة + نسخة مصغّرة) وإرجاع رابطها العام */
export async function uploadProductImage(file: Blob): Promise<string> {
  const blob = await compressImage(file);
  const path = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}.jpg`;
  const { error } = await supabase.storage
    .from(IMAGES_BUCKET)
    .upload(path, blob, { contentType: "image/jpeg", upsert: false, cacheControl: "31536000" });
  if (error) throw new Error(error.message);
  try {
    await uploadThumb(file, path);
  } catch (e) {
    console.warn("تعذر رفع الصورة المصغّرة، ستُعرض الصورة الكاملة:", e);
  }
  return supabase.storage.from(IMAGES_BUCKET).getPublicUrl(path).data.publicUrl;
}

/** يطلب من الموقع تحديث صفحة المعرض فوراً بعد أي تعديل من لوحة التحكم */
export async function refreshSite(): Promise<void> {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;
    await fetch("/api/revalidate", { method: "POST", headers: { Authorization: `Bearer ${session.access_token}` } });
  } catch {
    // غير مهم: الصفحة تتحدّث تلقائياً كل دقيقة على أي حال
  }
}
