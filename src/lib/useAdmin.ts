"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "./supabase";

/**
 * يتحقق أن المستخدم مسجّل دخول عبر Supabase Auth وأنه مدرج في جدول admins.
 * الحماية الحقيقية في قاعدة البيانات (RLS)، وهذا للتوجيه وتحسين التجربة فقط.
 */
export function useAdmin() {
  const router = useRouter();
  const [status, setStatus] = useState<"checking" | "ok">("checking");

  useEffect(() => {
    let cancelled = false;

    async function check() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.replace("/login");
        return;
      }
      const { data, error } = await supabase
        .from("admins")
        .select("user_id")
        .eq("user_id", session.user.id)
        .maybeSingle();
      if (error || !data) {
        await supabase.auth.signOut();
        router.replace("/login?denied=1");
        return;
      }
      if (!cancelled) setStatus("ok");
    }

    check();
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") router.replace("/login");
    });
    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, [router]);

  return status === "ok";
}
