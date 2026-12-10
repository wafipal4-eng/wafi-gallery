"use client";

import { useEffect, useRef, useState } from "react";
import { supabase, IMAGES_BUCKET } from "./supabase";
import { Product } from "./types";
import { isInlineImage, refreshSite, storagePathFromUrl, thumbPathFor, uploadProductImage, uploadThumb } from "./utils";

/**
 * يعمل تلقائياً عند فتح لوحة التحكم، مرة واحدة فقط لكل صورة:
 * 1) ينقل الصور القديمة المحفوظة نصّاً داخل قاعدة البيانات إلى Storage (كانت تثقل الموقع بعدة ميغابايت).
 * 2) ينشئ نسخة مصغّرة لكل صورة ليس لها نسخة مصغّرة بعد.
 */
export function useImageUpgrade(products: Product[], loaded: boolean, onDone: () => void) {
  const started = useRef(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);

  useEffect(() => {
    if (!loaded || started.current) return;
    started.current = true;

    (async () => {
      const inline = products.filter((p) => isInlineImage(p.image_url));

      const { data: thumbs, error: listError } = await supabase.storage
        .from(IMAGES_BUCKET)
        .list("thumbs", { limit: 10000 });
      const haveThumb = new Set((thumbs || []).map((f) => `thumbs/${f.name}`));
      const missingThumbs = listError
        ? []
        : products.filter((p) => {
            const path = storagePathFromUrl(p.image_url);
            return path && !haveThumb.has(thumbPathFor(path));
          });

      const total = inline.length + missingThumbs.length;
      if (total === 0) return;
      let done = 0;
      let changed = false;
      setProgress({ done, total });

      for (const p of inline) {
        try {
          const blob = await (await fetch(p.image_url as string)).blob();
          const url = await uploadProductImage(blob);
          const { data } = await supabase.from("products").update({ image_url: url }).eq("id", p.id).select("id");
          if (data?.length) changed = true;
        } catch (e) {
          console.warn("تعذر نقل صورة المنتج", p.name, e);
        }
        setProgress({ done: ++done, total });
      }

      for (const p of missingThumbs) {
        try {
          const path = storagePathFromUrl(p.image_url) as string;
          const blob = await (await fetch(p.image_url as string)).blob();
          await uploadThumb(blob, path);
          changed = true;
        } catch (e) {
          console.warn("تعذر إنشاء صورة مصغّرة للمنتج", p.name, e);
        }
        setProgress({ done: ++done, total });
      }

      setProgress(null);
      if (changed) {
        await refreshSite();
        onDone();
      }
    })();
  }, [loaded, products, onDone]);

  return progress;
}
