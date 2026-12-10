"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useAdmin } from "@/lib/useAdmin";
import { DEFAULT_COLOR } from "@/lib/types";
import { deleteStorageImage, refreshSite } from "@/lib/utils";
import ProductForm, { ProductFormValues, ProductPayload } from "@/components/ProductForm";
import FullPageMessage from "@/components/FullPageMessage";

function EditForm() {
  const isAdmin = useAdmin();
  const router = useRouter();
  const id = useSearchParams().get("id");
  const [initial, setInitial] = useState<ProductFormValues | null>(null);
  const [loadError, setLoadError] = useState("");
  const [originalImage, setOriginalImage] = useState<string | null>(null);

  useEffect(() => {
    if (!isAdmin) return;
    if (!id) {
      setLoadError("رابط غير صحيح: لم يتم تحديد المنتج");
      return;
    }
    supabase.from("products").select("*").eq("id", id).maybeSingle().then(({ data, error }) => {
      if (error) return setLoadError("تعذر تحميل المنتج: " + error.message);
      if (!data) return setLoadError("المنتج غير موجود، ربما تم حذفه");
      setOriginalImage(data.image_url || null);
      setInitial({
        name: data.name || "",
        color: data.color || DEFAULT_COLOR,
        size: data.size || "",
        number: data.number || "",
        sellingPrice: data.selling_price?.toString() ?? "",
        costPrice: data.cost_price?.toString() ?? "",
        quantity: data.quantity?.toString() ?? "",
        imageUrl: data.image_url || "",
      });
    });
  }, [id, isAdmin]);

  async function save(payload: ProductPayload) {
    const { data, error } = await supabase.from("products").update(payload).eq("id", id).select("id");
    if (error) return "خطأ: " + error.message;
    if (!data || data.length === 0) return "لم يتم الحفظ: المنتج غير موجود أو لا تملك الصلاحية";
    // إذا تغيّرت الصورة نحذف القديمة من Storage حتى لا تتراكم ملفات بلا فائدة
    if (originalImage && originalImage !== payload.image_url) await deleteStorageImage(originalImage);
    await refreshSite();
    router.push("/admin");
    return null;
  }

  if (loadError) {
    return (
      <FullPageMessage>
        <p className="mb-4">{loadError}</p>
        <Link href="/admin" className="text-[#064a3c] underline">العودة للوحة التحكم</Link>
      </FullPageMessage>
    );
  }
  if (!isAdmin || !initial) return <FullPageMessage>جاري التحميل...</FullPageMessage>;
  return <ProductForm title="تعديل المنتج" submitLabel="حفظ التعديلات" initial={initial} onSubmit={save} />;
}

export default function EditProduct() {
  return (
    <Suspense fallback={<FullPageMessage>جاري التحميل...</FullPageMessage>}>
      <EditForm />
    </Suspense>
  );
}
