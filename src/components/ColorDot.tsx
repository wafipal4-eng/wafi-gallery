import { colorHex } from "@/lib/types";

// دائرة صغيرة تعرض لون المنتج
export default function ColorDot({ color, className = "w-3.5 h-3.5" }: { color?: string | null; className?: string }) {
  const hex = colorHex(color);
  if (!hex) return null;
  return (
    <span
      aria-hidden="true"
      className={`inline-block shrink-0 rounded-full ring-1 ring-black/15 dark:ring-white/25 align-middle ${className}`}
      style={{ background: hex }}
    />
  );
}
