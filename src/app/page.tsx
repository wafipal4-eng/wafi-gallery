import Gallery from "@/components/Gallery";
import { fetchPublicProducts } from "@/lib/products";

// الصفحة تُجهَّز مسبقاً على خوادم Vercel وتُحدَّث كل دقيقة (وفوراً بعد أي تعديل من لوحة التحكم)،
// فيرى الزائر المنتجات مباشرة بدل انتظار تحميل الصفحة ثم الاتصال بقاعدة البيانات.
export const revalidate = 60;

export default async function Home() {
  const { products, error } = await fetchPublicProducts();
  return <Gallery initialProducts={products} initialError={error} />;
}
