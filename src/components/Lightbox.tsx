"use client";

import { useEffect, useRef, useState } from "react";

/** عرض صورة أو عدة صور بحجم كامل، مع التنقل بالأسهم أو السحب على الهاتف */
export default function Lightbox({
  src,
  images,
  startIndex = 0,
  onClose,
}: {
  src?: string;
  images?: string[];
  startIndex?: number;
  onClose: () => void;
}) {
  const list = images && images.length ? images : src ? [src] : [];
  const [index, setIndex] = useState(Math.min(Math.max(startIndex, 0), Math.max(list.length - 1, 0)));
  const touchX = useRef<number | null>(null);
  const many = list.length > 1;

  const next = () => setIndex((i) => (i + 1) % list.length);
  const prev = () => setIndex((i) => (i - 1 + list.length) % list.length);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      // الصفحة باتجاه RTL: "التالي" يكون لليسار
      if (list.length > 1 && e.key === "ArrowLeft") setIndex((i) => (i + 1) % list.length);
      if (list.length > 1 && e.key === "ArrowRight") setIndex((i) => (i - 1 + list.length) % list.length);
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose, list.length]);

  if (list.length === 0) return null;

  const arrowCls =
    "absolute top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/90 text-gray-800 text-2xl leading-none flex items-center justify-center hover:bg-white shadow-lg";

  return (
    <div
      className="fixed inset-0 bg-black/85 flex flex-col items-center justify-center z-50 p-4"
      onClick={onClose}
      onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => {
        if (!many || touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (Math.abs(dx) < 40) return;
        if (dx > 0) next(); else prev(); // سحب لليمين = التالي في الاتجاه العربي
      }}
      role="dialog"
      aria-modal="true"
      aria-label="عرض الصورة"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="إغلاق"
        className="absolute top-4 left-4 w-10 h-10 rounded-full bg-white/90 text-gray-800 text-2xl leading-none flex items-center justify-center hover:bg-white z-10"
      >
        ×
      </button>
      {many && (
        <span className="absolute top-5 right-4 text-white/90 text-sm bg-black/40 px-3 py-1 rounded-full z-10" dir="ltr">
          {index + 1} / {list.length}
        </span>
      )}
      <div className="relative flex-1 w-full flex items-center justify-center min-h-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={list[index]}
          src={list[index]}
          alt=""
          onClick={(e) => e.stopPropagation()}
          className="max-w-full max-h-full object-contain rounded-2xl shadow-2xl"
        />
        {many && (
          <>
            <button type="button" aria-label="الصورة السابقة" onClick={(e) => { e.stopPropagation(); prev(); }} className={`${arrowCls} right-1 sm:right-4`}>›</button>
            <button type="button" aria-label="الصورة التالية" onClick={(e) => { e.stopPropagation(); next(); }} className={`${arrowCls} left-1 sm:left-4`}>‹</button>
          </>
        )}
      </div>
      {many && (
        <div className="flex gap-2 mt-3 overflow-x-auto max-w-full pb-1" onClick={(e) => e.stopPropagation()}>
          {list.map((u, i) => (
            <button
              key={u}
              type="button"
              aria-label={`الصورة ${i + 1}`}
              onClick={() => setIndex(i)}
              className={`shrink-0 w-12 h-12 sm:w-14 sm:h-14 rounded-lg overflow-hidden bg-white ${i === index ? "ring-2 ring-[#d9b65d]" : "opacity-60 hover:opacity-100"}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={u} alt="" className="w-full h-full object-contain" loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
