"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { PublicProduct as Product, productImages, formatPrice } from "@/lib/types";
import { normalizeArabic, num, thumbUrl } from "@/lib/utils";
import { fetchPublicProducts } from "@/lib/products";
import Lightbox from "@/components/Lightbox";
import ThemeToggle from "@/components/ThemeToggle";
import ColorDot from "@/components/ColorDot";

// عدد المنتجات المعروضة أول مرة، ثم يُضاف المزيد تلقائياً عند النزول في الصفحة
const PAGE_SIZE = 24;

export default function Gallery({ initialProducts, initialError }: { initialProducts: Product[]; initialError: boolean }) {
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [revealedId, setRevealedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(initialError);
  const [visible, setVisible] = useState(PAGE_SIZE);
  const sentinel = useRef<HTMLDivElement>(null);
  const [lightbox, setLightbox] = useState<{ images: string[]; index: number } | null>(null);
  const [stars, setStars] = useState<{id: number; x: number; y: number; delay: number}[]>([]);
  const [search, setSearch] = useState("");
  const [loadError, setLoadError] = useState("");
  const closeLightbox = useCallback(() => setLightbox(null), []);

  useEffect(() => {
    // في الحالة العادية تصل المنتجات جاهزة مع الصفحة، ونجلبها هنا فقط إن فشل ذلك
    if (initialError) fetchProducts();
    const newStars = Array.from({ length: 12 }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      y: Math.random() * 100,
      delay: Math.random() * 3,
    }));
    setStars(newStars);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function fetchProducts() {
    setLoading(true);
    setLoadError("");
    const { products, error } = await fetchPublicProducts();
    if (error) setLoadError("تعذر تحميل المنتجات، حاول مرة أخرى");
    setProducts(products);
    setLoading(false);
  }

  function toggleReveal(id: string) {
    setRevealedId(prev => prev === id ? null : id);
  }

  const q = normalizeArabic(search);
  const filtered = products.filter(p => !q || normalizeArabic(p.name).includes(q) || normalizeArabic(p.color).includes(q) || normalizeArabic(p.notes).includes(q));
  const shown = filtered.slice(0, visible);
  const hasMore = filtered.length > visible;

  // عند تغيير البحث نعود لأول دفعة
  useEffect(() => { setVisible(PAGE_SIZE); }, [q]);

  // تحميل الدفعة التالية قبل وصول الزائر لنهاية الصفحة
  useEffect(() => {
    const el = sentinel.current;
    if (!el || !hasMore) return;
    const io = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) setVisible(v => v + PAGE_SIZE);
    }, { rootMargin: "800px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [hasMore, shown.length]);

  return (
    <div className="min-h-screen bg-[#faf8f5] dark:bg-[#0a1411] relative overflow-x-hidden">
      {stars.map((star) => (
        <div
          key={star.id}
          className="absolute w-1 h-1 bg-[#22c55e] rounded-full animate-pulse hidden sm:block"
          style={{
            left: `${star.x}%`,
            top: `${star.y}%`,
            animationDelay: `${star.delay}s`,
            boxShadow: '0 0 6px #22c55e',
          }}
        />
      ))}

      <header className="relative bg-gradient-to-b from-[#064a3c] via-[#0a5c4a] to-[#0d6b56] dark:from-[#020b08] dark:via-[#051a14] dark:to-[#0a1411] text-white overflow-hidden">
        <div className="absolute top-4 left-4 sm:top-6 sm:left-6 z-20">
          <ThemeToggle />
        </div>
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-10 left-10 w-24 h-24 sm:w-32 sm:h-32 bg-white/20 rounded-full blur-3xl animate-float" />
          <div className="absolute bottom-16 right-16 w-28 h-28 sm:w-40 sm:h-40 bg-white/10 rounded-full blur-3xl animate-float" style={{ animationDelay: '1s' }} />
        </div>
        <div className="max-w-7xl mx-auto px-4 pt-6 sm:pt-8 pb-16 sm:pb-24 text-center relative z-10">
          <div className="flex justify-center mb-4 sm:mb-6 animate-fade-in">
            <div className="relative w-36 h-36 sm:w-52 sm:h-52 md:w-60 md:h-60 rounded-full overflow-hidden bg-gradient-to-br from-white/10 to-transparent shadow-2xl dark:ring-1 dark:ring-[#d9b65d]/30 dark:shadow-[0_0_80px_-10px_rgba(217,182,93,0.35)]">
              <Image src="/logo.svg" alt="وافي" fill priority className="object-contain p-3 sm:p-4 drop-shadow-2xl" />
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent animate-shine pointer-events-none" />
            </div>
          </div>
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-1 sm:mb-2 animate-fade-in dark:text-transparent dark:bg-clip-text dark:bg-gradient-to-b dark:from-[#f6e3a8] dark:to-[#c9a24a]" style={{ animationDelay: '0.2s' }}>وافي</h1>
          <p className="text-sm sm:text-base md:text-lg opacity-90 animate-fade-in" style={{ animationDelay: '0.4s' }}>معرض المنتجات الفاخر</p>
        </div>
        <svg className="absolute bottom-0 left-0 right-0 w-full" viewBox="0 0 1440 100" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M0 100L60 88C120 76 240 52 360 40C480 28 600 28 720 34C840 40 960 52 1080 58C1200 64 1320 64 1380 64L1440 64V100H0Z" className="fill-[#faf8f5] dark:fill-[#0a1411]"/>
        </svg>
      </header>

      <main className="max-w-7xl mx-auto px-3 sm:px-4 md:px-6 py-6 sm:py-8 relative z-10">
        <div className="flex flex-col sm:flex-row justify-between items-center gap-3 sm:gap-4 mb-6 sm:mb-8">
          <h2 className="text-xl sm:text-2xl md:text-3xl font-bold text-[#064a3c] dark:text-[#d9b65d]">تشكيلة المنتجات</h2>
          <div className="relative w-full sm:w-56 md:w-64">
            <input
              type="search"
              aria-label="بحث عن منتج"
              placeholder="بحث عن منتج..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full border dark:border-white/10 border-gray-200 rounded-full px-4 sm:px-5 py-2.5 sm:py-3 text-sm bg-white dark:bg-[#11201b] shadow-sm focus:outline-none focus:ring-2 focus:ring-[#064a3c]/20 dark:focus:ring-[#d9b65d]/25 focus:border-[#064a3c] dark:focus:border-[#d9b65d] transition-all"
            />
          </div>
        </div>
        {loading ? <div className="text-center py-12 sm:py-16 text-gray-500 dark:text-gray-400">جاري التحميل...</div> : loadError ? (
          <div className="text-center py-12 sm:py-16 bg-white dark:bg-[#11201b] rounded-3xl">
            <p className="text-red-600">{loadError}</p>
            <button onClick={fetchProducts} className="mt-3 text-[#064a3c] dark:text-[#d9b65d] underline">إعادة المحاولة</button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12 sm:py-16 bg-white dark:bg-[#11201b] rounded-3xl"><p className="text-gray-500 dark:text-gray-400">{products.length === 0 ? "لا توجد منتجات" : "لا توجد نتائج مطابقة لبحثك"}</p></div>
        ) : (
          <>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-5">
            {shown.map((product, i) => {
              const soldOut = num(product.quantity) <= 0;
              const imgs = productImages(product);
              return (
              <div key={product.id} className="bg-[#f5f0e8] dark:bg-[#14261f] rounded-2xl sm:rounded-3xl dark:ring-1 dark:ring-[#d9b65d]/15 shadow-md dark:shadow-black/40 overflow-hidden hover:shadow-xl hover:-translate-y-1 transition-all duration-300 animate-fade-in" style={{ animationDelay: `${(i % PAGE_SIZE < 12 ? i % PAGE_SIZE : 12) * 0.04}s` }}>
                <div
                  className={`relative h-36 sm:h-44 md:h-52 bg-white dark:bg-[#11201b] ${imgs.length ? "cursor-pointer" : ""}`}
                  onClick={() => imgs.length && setLightbox({ images: imgs, index: 0 })}
                >
                  {/* صورة مصغّرة خفيفة؛ الصورة الكاملة تُفتح فقط عند الضغط */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={thumbUrl(imgs[0]) || "/logo.svg"}
                    alt={product.name}
                    loading={i < 8 ? "eager" : "lazy"}
                    fetchPriority={i < 4 ? "high" : "auto"}
                    decoding="async"
                    onError={(e) => {
                      // إن لم تكن للصورة نسخة مصغّرة بعد نعرض الأصلية
                      const img = e.currentTarget;
                      const full = imgs[0] || "/logo.svg";
                      if (!img.dataset.fallback) { img.dataset.fallback = "1"; img.src = full; }
                    }}
                    className={`absolute inset-0 w-full h-full object-contain p-3 sm:p-4 ${soldOut ? "opacity-50" : ""}`}
                  />
                  {imgs.length > 1 && (
                    <span className="absolute bottom-2 left-2 bg-black/55 text-white text-[10px] sm:text-xs px-2 py-0.5 rounded-full flex items-center gap-1" aria-label={`${imgs.length} صور`}>
                      <svg aria-hidden="true" viewBox="0 0 24 24" className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-current"><path d="M4 5h3l2-2h6l2 2h3a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm8 3.5A4.5 4.5 0 1 0 12 17.5 4.5 4.5 0 0 0 12 8.5Zm0 2A2.5 2.5 0 1 1 12 15.5 2.5 2.5 0 0 1 12 10.5Z"/></svg>
                      <span dir="ltr">{imgs.length}</span>
                    </span>
                  )}
                  {soldOut && <span className="absolute top-2 right-2 bg-red-600 text-white text-[10px] sm:text-xs font-bold px-2 py-1 rounded-full">نفدت الكمية</span>}
                </div>
                <div className="p-3 sm:p-4 text-center">
                  <h3 className="font-bold text-sm sm:text-base mb-1 text-gray-800 dark:text-gray-100 line-clamp-2">{product.name}</h3>
                  <div className="h-5 mb-1 flex items-center justify-center gap-1.5 text-[11px] sm:text-xs text-gray-600 dark:text-gray-300">
                    {product.color && product.color !== "بلا" && (<><ColorDot color={product.color} /><span>{product.color}</span></>)}
                  </div>
                  <p className="mb-2 sm:mb-3 font-bold text-sm sm:text-base text-[#064a3c] dark:text-[#d9b65d]">
                    {num(product.selling_price)} ₪
                    {product.unit && <span className="font-medium text-xs sm:text-sm text-gray-500 dark:text-gray-400"> / {product.unit}</span>}
                  </p>
                  <button onClick={() => toggleReveal(product.id)} aria-expanded={revealedId === product.id} className="w-full border-2 border-[#064a3c] dark:border-[#d9b65d] text-[#064a3c] dark:text-[#d9b65d] rounded-full py-2 sm:py-3 text-sm sm:text-base font-semibold hover:bg-[#064a3c] dark:hover:bg-[#d9b65d] hover:text-white dark:hover:text-[#0a1411] transition-colors">
                    {revealedId === product.id ? "إخفاء" : "عرض"}
                  </button>
                  {revealedId === product.id && (
                    <div className="mt-2 sm:mt-3 p-2 sm:p-3 bg-white dark:bg-[#11201b] rounded-xl text-xs sm:text-sm space-y-1">
                      <div className="flex justify-between"><span className="text-gray-500 dark:text-gray-400">اللون:</span><span className="font-medium inline-flex items-center gap-1.5"><ColorDot color={product.color} className="w-3 h-3" />{product.color || "بلا"}</span></div>
                      {product.size && <div className="flex justify-between"><span className="text-gray-500 dark:text-gray-400">الحجم:</span><span className="font-medium">{product.size}</span></div>}
                      {product.number && <div className="flex justify-between"><span className="text-gray-500 dark:text-gray-400">النمرة:</span><span className="font-medium">{product.number}</span></div>}
                      <div className="flex justify-between"><span className="text-gray-500 dark:text-gray-400">الكمية:</span><span className="font-medium">{soldOut ? "نفدت" : `${num(product.quantity)}${product.unit ? ` ${product.unit}` : ""}`}</span></div>
                      <div className="flex justify-between items-baseline font-bold text-[#064a3c] dark:text-[#d9b65d]">
                        <span>السعر:</span>
                        <span>
                          {num(product.selling_price)} ₪
                          {product.unit && <span className="font-medium text-[11px] sm:text-xs text-gray-500 dark:text-gray-400"> / {product.unit}</span>}
                        </span>
                      </div>
                      {product.notes && (
                        <div className="pt-2 mt-1 border-t border-dashed border-gray-200 dark:border-white/10 text-right">
                          <span className="block text-gray-500 dark:text-gray-400 mb-0.5">ملاحظات:</span>
                          <p className="text-gray-700 dark:text-gray-200 whitespace-pre-line leading-relaxed break-words">{product.notes}</p>
                        </div>
                      )}
                      {imgs.length > 1 && (
                        <div className="flex gap-1.5 pt-2 overflow-x-auto">
                          {imgs.map((u, k) => (
                            <button key={u} type="button" onClick={() => setLightbox({ images: imgs, index: k })} aria-label={`عرض الصورة ${k + 1}`} className="shrink-0 w-10 h-10 sm:w-12 sm:h-12 rounded-lg overflow-hidden bg-[#faf8f5] dark:bg-white/5 ring-1 ring-black/5 dark:ring-white/10">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={thumbUrl(u) || u} alt="" loading="lazy" className="w-full h-full object-contain" onError={(e) => { const im = e.currentTarget; if (!im.dataset.fallback) { im.dataset.fallback = "1"; im.src = u; } }} />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
              );
            })}
          </div>
          {hasMore && (
            <div ref={sentinel} className="flex justify-center py-8">
              <button onClick={() => setVisible(v => v + PAGE_SIZE)} className="text-sm text-[#064a3c] dark:text-[#d9b65d] underline">عرض المزيد</button>
            </div>
          )}
          </>
        )}
      </main>

      <footer className="bg-[#064a3c] dark:bg-[#050d0b] dark:border-t dark:border-[#d9b65d]/20 text-white py-8 sm:py-10 text-center relative z-10">
        <svg className="absolute top-0 left-0 right-0 w-full -translate-y-full" viewBox="0 0 1440 60" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M0 60L60 52C120 44 240 28 360 22C480 16 600 16 720 20C840 24 960 32 1080 36C1200 40 1320 40 1380 40L1440 40V60H0Z" className="fill-[#064a3c] dark:fill-[#050d0b]"/>
        </svg>
        <Link href="/login" aria-label="دخول الإدارة" className="inline-block mb-3 sm:mb-4 hover:opacity-80 transition-opacity">
          <Image src="/logo.svg" alt="" width={32} height={32} className="mx-auto sm:w-10 sm:h-10" />
        </Link>
        <p className="text-xs sm:text-sm opacity-80 mb-1 sm:mb-2 dark:text-[#d9b65d]">معرض المنتجات الفاخر</p>
        <p className="text-[10px] sm:text-xs opacity-60 tracking-wider">جميع الحقوق محفوظة © {new Date().getFullYear()} وافي</p>
      </footer>

      {lightbox && <Lightbox images={lightbox.images} startIndex={lightbox.index} onClose={closeLightbox} />}
    </div>
  );
}
