"use client";

import { useState } from "react";
import Link from "next/link";
import { COLORS, DEFAULT_COLOR, SIZES, colorHex } from "@/lib/types";
import { uploadProductImage } from "@/lib/utils";
import ThemeToggle from "@/components/ThemeToggle";

export interface ProductFormValues {
  name: string;
  color: string;
  size: string;
  number: string;
  sellingPrice: string;
  costPrice: string;
  quantity: string;
  imageUrl: string;
}

export const emptyProduct: ProductFormValues = {
  name: "",
  color: DEFAULT_COLOR,
  size: "",
  number: "",
  sellingPrice: "",
  costPrice: "",
  quantity: "",
  imageUrl: "",
};

export interface ProductPayload {
  name: string;
  color: string;
  size: string | null;
  number: string | null;
  selling_price: number;
  cost_price: number;
  quantity: number;
  image_url: string | null;
}

interface Props {
  title: string;
  submitLabel: string;
  initial: ProductFormValues;
  onSubmit: (payload: ProductPayload) => Promise<string | null>; // يرجع رسالة خطأ أو null
}

export default function ProductForm({ title, submitLabel, initial, onSubmit }: Props) {
  const [v, setV] = useState<ProductFormValues>(initial);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  // إذا كان لون المنتج القديم غير موجود في القائمة نضيفه حتى لا يضيع
  const colorOptions = COLORS.includes(v.color) || !v.color ? COLORS : [...COLORS, v.color];

  function set<K extends keyof ProductFormValues>(key: K, value: ProductFormValues[K]) {
    setV((prev) => ({ ...prev, [key]: value }));
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("الملف المختار ليس صورة");
      return;
    }
    setError("");
    setUploading(true);
    try {
      const url = await uploadProductImage(file);
      set("imageUrl", url);
    } catch (err) {
      setError("تعذر رفع الصورة: " + (err as Error).message);
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    const name = v.name.trim();
    const selling = Number(v.sellingPrice);
    const cost = Number(v.costPrice);
    const qty = Number(v.quantity);

    if (!name) return setError("اسم المنتج مطلوب");
    if (!Number.isFinite(selling) || selling < 0) return setError("سعر البيع يجب أن يكون رقماً موجباً");
    if (!Number.isFinite(cost) || cost < 0) return setError("سعر التكلفة يجب أن يكون رقماً موجباً");
    if (!Number.isInteger(qty) || qty < 0) return setError("الكمية يجب أن تكون عدداً صحيحاً (0 أو أكثر)");

    setSaving(true);
    const err = await onSubmit({
      name,
      color: v.color || DEFAULT_COLOR,
      size: v.size || null,
      number: v.number.trim() || null,
      selling_price: selling,
      cost_price: cost,
      quantity: qty,
      image_url: v.imageUrl || null,
    });
    setSaving(false);
    if (err) setError(err);
  }

  const inputCls = "w-full border dark:border-white/10 rounded-xl px-4 py-3";

  return (
    <div className="min-h-screen bg-[#faf8f5] dark:bg-[#0a1411] p-4 sm:p-6">
      <div className="max-w-xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-[#064a3c] dark:text-[#d9b65d]">{title}</h1>
          <div className="flex items-center gap-3"><ThemeToggle /><Link href="/admin" className="text-[#064a3c] dark:text-[#d9b65d] text-sm">رجوع</Link></div>
        </div>
        <form onSubmit={handleSubmit} className="bg-white dark:bg-[#11201b] rounded-3xl shadow-lg dark:shadow-black/40 p-6 space-y-4">
          <label className="block">
            <span className="block text-sm text-gray-600 dark:text-gray-300 mb-1">اسم المنتج</span>
            <input type="text" value={v.name} onChange={(e) => set("name", e.target.value)} className={inputCls} required />
          </label>
          <div className="block">
            <span className="block text-sm text-gray-600 dark:text-gray-300 mb-2">
              اللون: <span className="font-semibold text-[#064a3c] dark:text-[#d9b65d]">{v.color || DEFAULT_COLOR}</span>
            </span>
            <div role="radiogroup" aria-label="اللون" className="grid grid-cols-4 sm:grid-cols-6 gap-2">
              {colorOptions.map((c) => {
                const hex = colorHex(c);
                const selected = v.color === c;
                return (
                  <button
                    key={c}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => set("color", c)}
                    className={`flex flex-col items-center gap-1 rounded-xl p-1.5 text-[11px] leading-tight border transition-colors ${selected ? "border-[#064a3c] dark:border-[#d9b65d] bg-[#064a3c]/5 dark:bg-[#d9b65d]/10 font-semibold" : "border-transparent hover:bg-gray-50 dark:hover:bg-white/5"}`}
                  >
                    <span
                      className={`w-7 h-7 rounded-full ring-1 ring-black/15 dark:ring-white/25 flex items-center justify-center ${selected ? "ring-2 ring-offset-2 ring-[#064a3c] dark:ring-[#d9b65d] dark:ring-offset-[#11201b]" : ""}`}
                      style={{ background: hex || "transparent" }}
                    >
                      {!hex && <span className="text-gray-400 text-xs">—</span>}
                    </span>
                    <span className="text-gray-700 dark:text-gray-200 text-center">{c}</span>
                  </button>
                );
              })}
            </div>
          </div>
          <label className="block">
            <span className="block text-sm text-gray-600 dark:text-gray-300 mb-1">الحجم (اختياري)</span>
            <select value={v.size} onChange={(e) => set("size", e.target.value)} className={inputCls}>
              <option value="">بدون</option>
              {SIZES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="block text-sm text-gray-600 dark:text-gray-300 mb-1">النمرة (اختياري)</span>
            <input type="text" value={v.number} onChange={(e) => set("number", e.target.value)} className={inputCls} />
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="block">
              <span className="block text-sm text-gray-600 dark:text-gray-300 mb-1">سعر البيع ₪</span>
              <input type="number" inputMode="decimal" min="0" step="0.01" value={v.sellingPrice} onChange={(e) => set("sellingPrice", e.target.value)} className={inputCls} required />
            </label>
            <label className="block">
              <span className="block text-sm text-gray-600 dark:text-gray-300 mb-1">سعر التكلفة ₪</span>
              <input type="number" inputMode="decimal" min="0" step="0.01" value={v.costPrice} onChange={(e) => set("costPrice", e.target.value)} className={inputCls} required />
            </label>
            <label className="block">
              <span className="block text-sm text-gray-600 dark:text-gray-300 mb-1">الكمية</span>
              <input type="number" inputMode="numeric" min="0" step="1" value={v.quantity} onChange={(e) => set("quantity", e.target.value)} className={inputCls} required />
            </label>
          </div>
          <div>
            <label className="block text-sm text-gray-600 dark:text-gray-300 mb-2" htmlFor="product-image">رفع صورة من الهاتف</label>
            <input id="product-image" type="file" accept="image/*" onChange={handleFileUpload} disabled={uploading} className={inputCls} />
            {uploading && <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">جاري رفع الصورة...</p>}
          </div>
          {v.imageUrl && (
            <div className="text-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={v.imageUrl} alt="" className="w-32 h-32 object-contain mx-auto rounded-lg" />
              <button type="button" onClick={() => set("imageUrl", "")} className="text-red-500 text-xs mt-1">إزالة الصورة</button>
            </div>
          )}
          {error && <p className="text-red-600 text-sm text-center" role="alert">{error}</p>}
          <button type="submit" disabled={saving || uploading} className="w-full bg-[#064a3c] dark:bg-gradient-to-l dark:from-[#c9a24a] dark:to-[#e3c477] dark:text-[#0a1411] text-white rounded-xl py-3 font-semibold hover:bg-[#053d32] dark:hover:from-[#d9b65d] dark:hover:to-[#f0d590] disabled:opacity-50">
            {saving ? "جاري الحفظ..." : submitLabel}
          </button>
        </form>
      </div>
    </div>
  );
}
