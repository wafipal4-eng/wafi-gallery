"use client";

import { useEffect, useId, useState } from "react";

const STORAGE_KEY = "theme";

function applyTheme(dark: boolean, animate: boolean) {
  const root = document.documentElement;
  if (animate) {
    root.classList.add("theme-transition");
    window.setTimeout(() => root.classList.remove("theme-transition"), 700);
  }
  root.classList.toggle("dark", dark);
  root.style.colorScheme = dark ? "dark" : "light";
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#0a1411" : "#064a3c");
}

/**
 * زر الوضع الليلي والنهاري: شمس ذهبية تتحول إلى قمر فضي.
 * كل الشكل مبني على كلاس dark في <html> لذلك لا يوجد وميض ولا اختلاف بين الخادم والمتصفح.
 */
export default function ThemeToggle({ className = "" }: { className?: string }) {
  const [dark, setDark] = useState<boolean | null>(null);
  const uid = useId().replace(/:/g, "");

  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onSystemChange = (e: MediaQueryListEvent) => {
      if (localStorage.getItem(STORAGE_KEY)) return; // المستخدم اختار بنفسه
      applyTheme(e.matches, true);
      setDark(e.matches);
    };
    mq.addEventListener("change", onSystemChange);
    return () => mq.removeEventListener("change", onSystemChange);
  }, []);

  function toggle() {
    const next = !document.documentElement.classList.contains("dark");
    applyTheme(next, true);
    try { localStorage.setItem(STORAGE_KEY, next ? "dark" : "light"); } catch {}
    setDark(next);
  }

  const label = dark ? "التبديل إلى الوضع النهاري" : "التبديل إلى الوضع الليلي";

  return (
    <button
      type="button"
      dir="ltr"
      onClick={toggle}
      role="switch"
      aria-checked={dark ?? false}
      aria-label={label}
      title={label}
      className={`group relative inline-flex h-9 w-[4.5rem] shrink-0 items-center rounded-full overflow-hidden
        bg-gradient-to-br from-[#fff4d6] via-[#f6dc94] to-[#e2b54f]
        dark:from-[#0b1626] dark:via-[#12233a] dark:to-[#1d3352]
        ring-1 ring-[#c9a24a]/70 dark:ring-[#d9b65d]/40
        shadow-[inset_0_1px_3px_rgba(0,0,0,0.25),0_6px_18px_-4px_rgba(201,162,74,0.55)]
        dark:shadow-[inset_0_1px_4px_rgba(0,0,0,0.6),0_6px_20px_-4px_rgba(120,150,220,0.35)]
        transition-[background,box-shadow] duration-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#d9b65d] ${className}`}
    >
      {/* سحب النهار */}
      <span aria-hidden className="pointer-events-none absolute inset-0 transition-all duration-700 opacity-100 translate-y-0 dark:opacity-0 dark:translate-y-3">
        <span className="absolute right-2 top-2 h-2 w-5 rounded-full bg-white/80 blur-[1px]" />
        <span className="absolute right-4 top-[1.15rem] h-1.5 w-4 rounded-full bg-white/70 blur-[1px]" />
      </span>

      {/* نجوم الليل */}
      <span aria-hidden className="pointer-events-none absolute inset-0 transition-all duration-700 opacity-0 -translate-y-2 dark:opacity-100 dark:translate-y-0">
        <span className="absolute left-3 top-2 h-[3px] w-[3px] rounded-full bg-white shadow-[0_0_4px_#fff] animate-twinkle" />
        <span className="absolute left-6 top-[1.35rem] h-[2px] w-[2px] rounded-full bg-white/90 animate-twinkle [animation-delay:0.7s]" />
        <span className="absolute left-[2.1rem] top-[0.6rem] h-[2px] w-[2px] rounded-full bg-[#f3e3b3] animate-twinkle [animation-delay:1.4s]" />
        <span className="absolute left-2 top-[1.55rem] h-[2px] w-[2px] rounded-full bg-white/80 animate-twinkle [animation-delay:2.1s]" />
      </span>

      {/* المقبض: شمس ← قمر */}
      <span
        aria-hidden
        className="absolute left-1 top-1 h-7 w-7 rounded-full transition-transform duration-700 ease-[cubic-bezier(0.68,-0.3,0.27,1.3)]
          translate-x-0 rotate-0 dark:translate-x-[2.25rem] dark:rotate-[360deg] group-active:scale-90"
      >
        {/* الشمس */}
        <span className="absolute inset-0 transition-all duration-500 opacity-100 scale-100 dark:opacity-0 dark:scale-50">
          <svg viewBox="0 0 32 32" className="h-full w-full drop-shadow-[0_0_6px_rgba(255,190,60,0.9)]">
            <defs>
              <radialGradient id={`sun-${uid}`} cx="40%" cy="35%" r="70%">
                <stop offset="0%" stopColor="#fffbe8" />
                <stop offset="45%" stopColor="#ffd666" />
                <stop offset="100%" stopColor="#e09a1b" />
              </radialGradient>
            </defs>
            <g className="origin-center animate-[spin_14s_linear_infinite]" stroke="#f2b733" strokeWidth="1.6" strokeLinecap="round">
              {Array.from({ length: 8 }).map((_, i) => (
                <line key={i} x1="16" y1="2" x2="16" y2="5.2" transform={`rotate(${i * 45} 16 16)`} />
              ))}
            </g>
            <circle cx="16" cy="16" r="8.6" fill={`url(#sun-${uid})`} />
          </svg>
        </span>
        {/* القمر */}
        <span className="absolute inset-0 transition-all duration-500 opacity-0 scale-50 dark:opacity-100 dark:scale-100">
          <svg viewBox="0 0 32 32" className="h-full w-full drop-shadow-[0_0_7px_rgba(220,230,255,0.75)]">
            <defs>
              <radialGradient id={`moon-${uid}`} cx="35%" cy="30%" r="75%">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="55%" stopColor="#e4e8f2" />
                <stop offset="100%" stopColor="#a9b3c9" />
              </radialGradient>
            </defs>
            <circle cx="16" cy="16" r="12.5" fill={`url(#moon-${uid})`} />
            <circle cx="11.5" cy="12" r="2.4" fill="#c5cbe0" opacity="0.8" />
            <circle cx="19.5" cy="19.5" r="3.2" fill="#c5cbe0" opacity="0.7" />
            <circle cx="20" cy="10.5" r="1.4" fill="#c5cbe0" opacity="0.8" />
            <circle cx="12" cy="21" r="1.1" fill="#c5cbe0" opacity="0.7" />
          </svg>
        </span>
      </span>
    </button>
  );
}
