import type { Metadata, Viewport } from "next";
import { Cairo } from "next/font/google";
import "./globals.css";

// الخط يُحمَّل من نفس موقعنا (بدل Google Fonts) فلا ينتظر الزائر اتصالاً خارجياً
const cairo = Cairo({ subsets: ["arabic", "latin"], weight: ["400", "500", "600", "700"], display: "swap", variable: "--font-cairo" });

export const metadata: Metadata = {
  title: "وافي - معرض المنتجات",
  description: "وافي - معرض المنتجات الفاخر",
  icons: { icon: "/logo.svg" },
};

export const viewport: Viewport = {
  themeColor: "#064a3c",
};

// يعمل قبل ظهور الصفحة: يطبّق الوضع المحفوظ أو وضع الجهاز، فلا يحدث وميض
const themeScript = `(function(){try{var t=localStorage.getItem("theme");var d=t?t==="dark":window.matchMedia("(prefers-color-scheme: dark)").matches;var r=document.documentElement;if(d)r.classList.add("dark");r.style.colorScheme=d?"dark":"light";}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className={cairo.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="font-cairo">{children}</body>
    </html>
  );
}
