"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase, IMAGES_BUCKET } from "@/lib/supabase";
import { useAdmin } from "@/lib/useAdmin";
import { Product } from "@/lib/types";
import { normalizeArabic, num } from "@/lib/utils";
import Lightbox from "@/components/Lightbox";
import FullPageMessage from "@/components/FullPageMessage";

/** يستخرج مسار الملف داخل الـ bucket من الرابط العام (للصور المرفوعة على Storage فقط) */
function storagePathFromUrl(url: string | null): string | null {
  if (!url) return null;
  const marker = `/storage/v1/object/public/${IMAGES_BUCKET}/`;
  const i = url.indexOf(marker);
  return i === -1 ? null : decodeURIComponent(url.slice(i + marker.length));
}

export default function Admin() {
  const isAdmin = useAdmin();
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [filter, setFilter] = useState<"all" | "active" | "hidden">("all");
  const [search, setSearch] = useState("");
  const [newPass, setNewPass] = useState("");
  const [passMsg, setPassMsg] = useState("");
  const [showInventory, setShowInventory] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [lightbox, setLightbox] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const closeLightbox = useCallback(() => setLightbox(null), []);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    const { data, error } = await supabase.from("products").select("*").order("created_at", { ascending: false });
    if (error) setLoadError("تعذر تحميل المنتجات: " + error.message);
    setProducts((data as Product[]) || []);
    setLoading(false);
  }, []);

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
    const path = storagePathFromUrl(p.image_url);
    if (path) await supabase.storage.from(IMAGES_BUCKET).remove([path]);
    setProducts((prev) => prev.filter((x) => x.id !== p.id));
  }

  async function changePassword() {
    setPassMsg("");
    if (newPass.length < 8) {
      setPassMsg("كلمة المرور يجب أن تكون 8 أحرف على الأقل");
      return;
    }
    const { error } = await supabase.auth.updateUser({ password: newPass });
    if (error) {
      setPassMsg("تعذر تغيير كلمة المرور: " + error.message);
      return;
    }
    setPassMsg("تم تغيير كلمة المرور بنجاح");
    setNewPass("");
  }

  async function logout() {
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
      className={`px-2 sm:px-3 py-1 rounded-full text-[10px] sm:text-xs ${filter === key ? "bg-[#064a3c] text-white" : "bg-gray-100"}`}
    >
      {label}
    </button>
  );

  return (
    <div className="min-h-screen bg-[#faf8f5] p-3 sm:p-4 md:p-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-4 sm:mb-6">
          <div className="flex items-center gap-2 sm:gap-3">
            <Image src="/logo.svg" alt="وافي" width={32} height={32} className="sm:w-10 sm:h-10" />
            <h1 className="text-lg sm:text-xl md:text-2xl font-bold text-[#064a3c]">لوحة التحكم</h1>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/" className="text-gray-600 text-xs sm:text-sm">عرض المعرض</Link>
            <button onClick={logout} className="text-red-600 text-xs sm:text-sm">تسجيل الخروج</button>
          </div>
        </div>

        <div className="bg-white rounded-xl sm:rounded-2xl shadow mb-3 sm:mb-4 overflow-hidden">
          <button onClick={() => setShowInventory(!showInventory)} aria-expanded={showInventory} className="w-full p-3 sm:p-4 flex justify-between items-center text-right">
            <span className="font-bold text-[#064a3c] text-sm sm:text-base">المخزون والأرباح</span>
            <span className="text-gray-400">{showInventory ? "▲" : "▼"}</span>
          </button>
          {showInventory && (
            <div className="px-3 sm:px-4 pb-3 sm:pb-4 grid grid-cols-3 gap-2 sm:gap-4">
              <div className="text-center">
                <p className="text-lg sm:text-2xl font-bold text-[#064a3c]">{fmt(totalCapital)} ₪</p>
                <p className="text-xs sm:text-sm text-gray-500">رأس المال</p>
              </div>
              <div className="text-center">
                <p className="text-lg sm:text-2xl font-bold text-[#064a3c]">{fmt(totalProfit)} ₪</p>
                <p className="text-xs sm:text-sm text-gray-500">الأرباح المتوقعة</p>
              </div>
              <div className="text-center">
                <p className="text-lg sm:text-2xl font-bold text-[#064a3c]">{fmt(totalStock)}</p>
                <p className="text-xs sm:text-sm text-gray-500">المخزون</p>
              </div>
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl sm:rounded-2xl shadow mb-3 sm:mb-4 overflow-hidden">
          <button onClick={() => { setShowPassword(!showPassword); setPassMsg(""); }} aria-expanded={showPassword} className="w-full p-3 sm:p-4 flex justify-between items-center text-right">
            <span className="font-bold text-[#064a3c] text-sm sm:text-base">تغيير كلمة المرور</span>
            <span className="text-gray-400">{showPassword ? "▲" : "▼"}</span>
          </button>
          {showPassword && (
            <div className="px-3 sm:px-4 pb-3 sm:pb-4">
              <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
                <input type="password" autoComplete="new-password" placeholder="كلمة المرور الجديدة (8 أحرف على الأقل)" value={newPass} onChange={(e) => setNewPass(e.target.value)} className="flex-1 border rounded-xl px-3 sm:px-4 py-2 sm:py-3 text-sm" />
                <button onClick={changePassword} className="bg-[#064a3c] text-white px-4 sm:px-6 py-2 sm:py-3 rounded-xl text-sm">تغيير</button>
              </div>
              {passMsg && <p className="text-sm mt-2 text-gray-700" role="status">{passMsg}</p>}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl sm:rounded-2xl shadow overflow-hidden">
          <div className="p-3 sm:p-4 border-b flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <h2 className="font-bold text-[#064a3c] text-sm sm:text-base">المنتجات ({products.length})</h2>
            <div className="flex flex-wrap gap-2 items-center w-full sm:w-auto">
              <input
                type="search"
                placeholder="بحث..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full sm:w-36 md:w-48 border border-gray-200 rounded-full px-3 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-[#064a3c]/20"
              />
              <div className="flex gap-1 sm:gap-2">
                {filterBtn("all", "الكل")}
                {filterBtn("active", "متوفر")}
                {filterBtn("hidden", "مخفي")}
              </div>
            </div>
            <Link href="/admin/add" className="bg-[#064a3c] text-white px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm whitespace-nowrap">إضافة منتج</Link>
          </div>
          {loading ? (
            <div className="p-6 sm:p-8 text-center text-gray-500 text-sm">جاري التحميل...</div>
          ) : loadError ? (
            <div className="p-6 sm:p-8 text-center text-red-600 text-sm">
              {loadError}
              <button onClick={fetchProducts} className="block mx-auto mt-3 text-[#064a3c] underline">إعادة المحاولة</button>
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-6 sm:p-8 text-center text-gray-500 text-sm">{products.length === 0 ? "لا توجد منتجات بعد" : "لا توجد نتائج مطابقة"}</div>
          ) : (
            <div className="divide-y">
              {filtered.map((p) => {
                const details = `${p.color || ""}${p.size ? ` • ${p.size}` : ""}${p.number ? ` • ${p.number}` : ""}`;
                return (
                  <div key={p.id} className={`p-3 sm:p-4 flex flex-col sm:flex-row items-start sm:items-center gap-3 ${busyId === p.id ? "opacity-50 pointer-events-none" : ""}`}>
                    <div className="flex items-center gap-3 w-full sm:w-auto">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={p.image_url || "/logo.svg"}
                        alt={p.name}
                        loading="lazy"
                        className="w-12 h-12 sm:w-16 sm:h-16 object-contain rounded-lg bg-gray-50 cursor-pointer hover:opacity-80 transition-opacity"
                        onClick={() => p.image_url && setLightbox(p.image_url)}
                      />
                      <div className="flex-1 sm:hidden">
                        <p className="font-semibold text-sm">{p.name}</p>
                        <p className="text-xs text-gray-500">{details}</p>
                      </div>
                    </div>
                    <div className="hidden sm:block flex-1">
                      <p className="font-semibold">{p.name}</p>
                      <p className="text-sm text-gray-500">{details}</p>
                    </div>
                    <div className="flex gap-4 sm:gap-6 text-xs sm:text-sm w-full sm:w-auto justify-between sm:justify-start">
                      <div className="text-center">
                        <p className="text-gray-500">التكلفة</p>
                        <p className="font-medium">{num(p.cost_price)} ₪</p>
                      </div>
                      <div className="text-center">
                        <p className="text-gray-500">البيع</p>
                        <p className="font-medium text-[#064a3c]">{num(p.selling_price)} ₪</p>
                      </div>
                      <div className="text-center">
                        <p className="text-gray-500">الكمية</p>
                        <p className={`font-medium ${num(p.quantity) === 0 ? "text-red-600" : ""}`}>{num(p.quantity)}</p>
                      </div>
                    </div>
                    <div className="flex gap-2 sm:gap-3 items-center w-full sm:w-auto justify-end">
                      <Link href={`/admin/edit?id=${encodeURIComponent(p.id)}`} className="text-blue-600 text-xs sm:text-sm">تعديل</Link>
                      <button onClick={() => toggleActive(p)} className={`px-2 sm:px-3 py-1 rounded-full text-[10px] sm:text-xs ${p.is_active ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}>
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

      {lightbox && <Lightbox src={lightbox} onClose={closeLightbox} />}
    </div>
  );
}
