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
export async function compressImage(file: File, maxSize = 1200, quality = 0.82): Promise<Blob> {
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

/** حذف صورة من Storage (يتجاهل الصور القديمة المحفوظة داخل قاعدة البيانات) */
export async function deleteStorageImage(url: string | null | undefined): Promise<void> {
  const path = storagePathFromUrl(url);
  if (!path) return;
  const { error } = await supabase.storage.from(IMAGES_BUCKET).remove([path]);
  if (error) console.warn("تعذر حذف الصورة القديمة:", error.message);
}

/** رفع صورة إلى Supabase Storage وإرجاع رابطها العام */
export async function uploadProductImage(file: File): Promise<string> {
  const blob = await compressImage(file);
  const path = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}.jpg`;
  const { error } = await supabase.storage
    .from(IMAGES_BUCKET)
    .upload(path, blob, { contentType: "image/jpeg", upsert: false });
  if (error) throw new Error(error.message);
  return supabase.storage.from(IMAGES_BUCKET).getPublicUrl(path).data.publicUrl;
}
