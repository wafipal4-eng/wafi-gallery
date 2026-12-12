"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useAdmin, markLoggingOut } from "@/lib/useAdmin";
import { Product, productImages, formatPrice } from "@/lib/types";
import { normalizeArabic, num, deleteStorageImage, refreshSite, thumbUrl } from "@/lib/utils";
import { useImageUpgrade } from "@/lib/useImageUpgrade";
import Lightbox from "@/components/Lightbox";
import FullPageMessage from "@/components/FullPageMessage";
import ChangePassword from "@/components/ChangePassword";
import ThemeToggle from "@/components/ThemeToggle";
import ColorDot from "@/components/ColorDot";

export default function Admin() {
  const isAdmin = useAdmin();
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [filter, setFilter] = useState<"all" | "active" | "hidden">("all");
  const [search, setSearch] = useState("");
  const [showInventory, setShowInventory] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [lightbox, setLightbox] = useState<string[] | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const closeLightbox = useCallback(() => setLightbox(null), []);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    const { data, error } = await supabase.from("products").select("*").order("created_at", { ascending: false });
    if (error) setLoadError("تعذر تحميل المنتجات: " + error.message);
    setProducts((data as Product[]) || []);
    setLoading(false);
    if (!error) setLoaded(true);
  }, []);

  const upgrade = useImageUpgrade(products, loaded, fetchProducts);

  useEffect(() => {
    if (isAdmin) fetchProducts();
  }, [isAdmin, fetchProducts]);

  async function toggleActive(p: Product) {
    setBusyId(p.id);
    const { data, error } = await supabase.from("products").update({ is_active: !p.is_active }).eq("id", p.id).select("id");
    setBusyId(null);
    if (error || !data?.length) {
      alert("تعذر تغيير حالة المنتج" + (error ? ": " + error.message : ""));
      return;
    }
    setProducts((prev) => prev.map((x) => (x.id === p.id ? { ...x, is_active: !p.is_active } : x)));
    refreshSite();
  }

  async function deleteProduct(p: Product) {
    if (!confirm(`هل تريد حذف "${p.name}"؟`)) return;
    setBusyId(p.id);
    const { data, error } = await supabase.from("products").delete().eq("id", p.id).select("id");
    setBusyId(null);
    if (error || !data?.length) {
      alert("تعذر حذف المنتج" + (error ? ": " + error.message : ""));
      return;
    }
    for (const url of productImages(p)) await deleteStorageImage(url);
    setProducts((prev) => prev.filter((x) => x.id !== p.id));
    refreshSite();
  }

  async function logout() {
    markLoggingOut(); // حتى لا يحوّلنا مراقب الجلسة إلى صفحة الدخول بدل الرئيسية
    await supabase.auth.signOut();
    router.replace("/");
  }

  const q = normalizeArabic(search);
  const filtered = products.filter((p) => {
    const matchesSearch = !q || normalizeArabic(p.name).includes(q) || normalizeArabic(p.color).includes(q);
    const matchesFilter = filter === "all" || (filter === "active" ? p.is_active : !p.is_active);
    return matchesSearch && matchesFilter;
  });

  const totalCapital = products.reduce((s, p) => s + num(p.cost_price) * num(p.quantity), 0);
  const totalProfit = products.reduce((s, p) => s + (num(p.selling_price) - num(p.cost_price)) * num(p.quantity), 0);
  const totalStock = products.reduce((s, p) => s + num(p.quantity), 0);
  const fmt = (n: number) => Math.round(n).toLocaleString("en-US");

  if (!isAdmin) return <FullPageMessage>جاري التحميل...</FullPageMessage>;

  const filterBtn = (key: typeof filter, label: string) => (
    <button
      onClick={() => setFilter(key)}
      aria-pressed={filter === key}
      className={`px-2 sm:px-3 py-1 rounded-full text-[10px] sm:text-xs ${filter === key ? "bg-[#064a3c] dark:bg-gradient-to-l dark:from-[#c9a24a] dark:to-[#e3c477] dark:text-[#0a1411] text-white" : "bg-gray-100 dark:bg-white/10"}`}
    >
      {label}
    </button>
  );

  return (
    <div className="min-h-screen bg-[#faf8f5] dark:bg-[#0a1411] p-3 sm:p-4 md:p-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-wrap justify-between items-center gap-3 mb-4 sm:mb-6">
          <div className="flex items-center gap-2 sm:gap-3">
            <Image src="/logo.svg" alt="وافي" width={32} height={32} className="sm:w-10 sm:h-10" />
            <h1 className="text-lg sm:text-xl md:text-2xl font-bold text-[#064a3c] dark:text-[#d9b65d]">لوحة التحكم</h1>
          </div>
          <div className="flex items-center gap-3 sm:gap-4">
            <ThemeToggle />
            <Link href="/" className="text-gray-600 dark:text-gray-300 text-xs sm:text-sm">عرض المعرض</Link>
            <button onClick={logout} className="text-red-600 text-xs sm:text-sm">تسجيل الخروج</button>
          </div>
        </div>

        {upgrade && (
          <div className="bg-amber-50 dark:bg-[#d9b65d]/10 text-amber-900 dark:text-[#d9b65d] rounded-xl p-3 mb-3 sm:mb-4 text-xs sm:text-sm text-center" role="status">
            جاري تسريع صور المنتجات القديمة ({upgrade.done} من {upgrade.total})... ابقَ في هذه الصفحة حتى ينتهي
          </div>
        )}

        <div className="bg-white dark:bg-[#11201b] rounded-xl sm:rounded-2xl shadow dark:shadow-black/40 mb-3 sm:mb-4 overflow-hidden">
          <button onClick={() => setShowInventory(!showInventory)} aria-expanded={showInventory} className="w-full p-3 sm:p-4 flex justify-between items-center text-right">
            <span className="font-bold text-[#064a3c] dark:text-[#d9b65d] text-sm sm:text-base">المخزون والأرباح</span>
            <span className="text-gray-400 dark:text-gray-500">{showInventory ? "▲" : "▼"}</span>
          </button>
          {showInventory && (
            <div className="px-3 sm:px-4 pb-3 sm:pb-4 grid grid-cols-3 gap-2 sm:gap-4">
              <div className="text-center">
                <p className="text-lg sm:text-2xl font-bold text-[#064a3c] dark:text-[#d9b65d]">{fmt(totalCapital)} ₪</p>
                <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">رأس المال</p>
              </div>
              <div className="text-center">
                <p className="text-lg sm:text-2xl font-bold text-[#064a3c] dark:text-[#d9b65d]">{fmt(totalProfit)} ₪</p>
                <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">الأرباح المتوقعة</p>
              </div>
              <div className="text-center">
                <p className="text-lg sm:text-2xl font-bold text-[#064a3c] dark:text-[#d9b65d]">{fmt(totalStock)}</p>
                <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">المخزون</p>
              </div>
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-[#11201b] rounded-xl sm:rounded-2xl shadow dark:shadow-black/40 mb-3 sm:mb-4 overflow-hidden">
          <button onClick={() => setShowPassword(!showPassword)} aria-expanded={showPassword} className="w-full p-3 sm:p-4 flex justify-between items-center text-right">
            <span className="font-bold text-[#064a3c] dark:text-[#d9b65d] text-sm sm:text-base">تغيير كلمة المرور</span>
            <span className="text-gray-400 dark:text-gray-500">{showPassword ? "▲" : "▼"}</span>
          </button>
          {showPassword && (
            <div className="px-3 sm:px-4 pb-3 sm:pb-4 border-t dark:border-white/10 pt-3">
              <ChangePassword />
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-[#11201b] rounded-xl sm:rounded-2xl shadow dark:shadow-black/40 overflow-hidden">
          <div className="p-3 sm:p-4 border-b dark:border-white/10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <h2 className="font-bold text-[#064a3c] dark:text-[#d9b65d] text-sm sm:text-base">المنتجات ({products.length})</h2>
            <div className="flex flex-wrap gap-2 items-center w-full sm:w-auto">
              <input
                type="search"
                placeholder="بحث..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full sm:w-36 md:w-48 border dark:border-white/10 border-gray-200 rounded-full px-3 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm bg-white dark:bg-[#11201b] shadow-sm focus:outline-none focus:ring-2 focus:ring-[#064a3c]/20 dark:focus:ring-[#d9b65d]/25"
              />
              <div className="flex gap-1 sm:gap-2">
                {filterBtn("all", "الكل")}
                {filterBtn("active", "متوفر")}
                {filterBtn("hidden", "مخفي")}
              </div>
            </div>
            <Link href="/admin/add" className="bg-[#064a3c] dark:bg-gradient-to-l dark:from-[#c9a24a] dark:to-[#e3c477] dark:text-[#0a1411] text-white px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm whitespace-nowrap">إضافة منتج</Link>
          </div>
          {loading ? (
            <div className="p-6 sm:p-8 text-center text-gray-500 dark:text-gray-400 text-sm">جاري التحميل...</div>
          ) : loadError ? (
            <div className="p-6 sm:p-8 text-center text-red-600 text-sm">
              {loadError}
              <button onClick={fetchProducts} className="block mx-auto mt-3 text-[#064a3c] dark:text-[#d9b65d] underline">إعادة المحاولة</button>
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-6 sm:p-8 text-center text-gray-500 dark:text-gray-400 text-sm">{products.length === 0 ? "لا توجد منتجات بعد" : "لا توجد نتائج مطابقة"}</div>
          ) : (
            <div className="divide-y dark:divide-white/10">
              {filtered.map((p) => {
                const imgCount = productImages(p).length;
                const details = `${p.color || ""}${p.size ? ` • ${p.size}` : ""}${p.number ? ` • ${p.number}` : ""}${imgCount > 1 ? ` • ${imgCount} صور` : ""}`;
                return (
                  <div key={p.id} className={`p-3 sm:p-4 flex flex-col sm:flex-row items-start sm:items-center gap-3 ${busyId === p.id ? "opacity-50 pointer-events-none" : ""}`}>
                    <div className="flex items-center gap-3 w-full sm:w-auto">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={thumbUrl(productImages(p)[0]) || "/logo.svg"}
                        alt={p.name}
                        loading="lazy"
                        decoding="async"
                        onError={(e) => {
                          const img = e.currentTarget;
                          if (!img.dataset.fallback) { img.dataset.fallback = "1"; img.src = p.image_url || "/logo.svg"; }
                        }}
                        className="w-12 h-12 sm:w-16 sm:h-16 object-contain rounded-lg bg-gray-50 dark:bg-white/5 cursor-pointer hover:opacity-80 transition-opacity"
                        onClick={() => imgCount > 0 && setLightbox(productImages(p))}
                      />
                      <div className="flex-1 sm:hidden">
                        <p className="font-semibold text-sm">{p.name}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1.5"><ColorDot color={p.color} className="w-3 h-3" />{details}</p>
                      </div>
                    </div>
                    <div className="hidden sm:block flex-1">
                      <p className="font-semibold">{p.name}</p>
                      <p className="text-sm text-gray-500 dark:text-gray-400 flex items-center gap-1.5"><ColorDot color={p.color} className="w-3 h-3" />{details}</p>
                    </div>
                    <div className="flex gap-4 sm:gap-6 text-xs sm:text-sm w-full sm:w-auto justify-between sm:justify-start">
                      <div className="text-center">
                        <p className="text-gray-500 dark:text-gray-400">التكلفة</p>
                        <p className="font-medium">{num(p.cost_price)} ₪</p>
                      </div>
                      <div className="text-center">
                        <p className="text-gray-500 dark:text-gray-400">البيع</p>
                        <p className="font-medium text-[#064a3c] dark:text-[#d9b65d]">{formatPrice(num(p.selling_price), p.unit)}</p>
                      </div>
                      <div className="text-center">
                        <p className="text-gray-500 dark:text-gray-400">الكمية</p>
                        <p className={`font-medium ${num(p.quantity) === 0 ? "text-red-600" : ""}`}>{num(p.quantity)}{p.unit ? ` ${p.unit}` : ""}</p>
                      </div>
                    </div>
                    <div className="flex gap-2 sm:gap-3 items-center w-full sm:w-auto justify-end">
                      <Link href={`/admin/edit?id=${encodeURIComponent(p.id)}`} className="text-blue-600 dark:text-sky-400 text-xs sm:text-sm">تعديل</Link>
                      <button onClick={() => toggleActive(p)} className={`px-2 sm:px-3 py-1 rounded-full text-[10px] sm:text-xs ${p.is_active ? "bg-green-100 dark:bg-emerald-900/40 text-green-700 dark:text-emerald-300" : "bg-gray-100 dark:bg-white/10 text-gray-500 dark:text-gray-400"}`}>
                        {p.is_active ? "نشط" : "مخفي"}
                      </button>
                      <button onClick={() => deleteProduct(p)} className="text-red-500 text-xs sm:text-sm">حذف</button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {lightbox && <Lightbox images={lightbox} onClose={closeLightbox} />}
    </div>
  );
}
