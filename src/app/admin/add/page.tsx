"use client";

import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { refreshSite } from "@/lib/utils";
import { useAdmin } from "@/lib/useAdmin";
import ProductForm, { emptyProduct, ProductPayload } from "@/components/ProductForm";
import FullPageMessage from "@/components/FullPageMessage";

export default function AddProduct() {
  const isAdmin = useAdmin();
  const router = useRouter();

  async function save(payload: ProductPayload) {
    const { error } = await supabase.from("products").insert({ ...payload, is_active: true });
    if (error) return "خطأ: " + error.message;
    await refreshSite();
    router.push("/admin");
    return null;
  }

  if (!isAdmin) return <FullPageMessage>جاري التحميل...</FullPageMessage>;
  return <ProductForm title="إضافة منتج" submitLabel="إضافة المنتج" initial={emptyProduct} onSubmit={save} />;
}
