"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { supabase, supabaseConfigured } from "@/lib/supabase";

function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (searchParams.get("denied")) setError("هذا الحساب ليس لديه صلاحية الإدارة");
    // إذا كان مسجلاً مسبقاً ننقله للوحة التحكم
    supabase.auth.getSession().then(({ data }) => {
      if (data.session && !searchParams.get("denied")) router.replace("/admin");
    });
  }, [router, searchParams]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!supabaseConfigured) {
      setError("الموقع غير متصل بقاعدة البيانات (إعدادات Supabase ناقصة)");
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setLoading(false);
    if (error) {
      setError("بيانات الدخول غير صحيحة");
    } else {
      router.replace("/admin");
    }
  }

  return (
    <div className="min-h-screen bg-[#faf8f5] flex items-center justify-center px-4">
      <div className="bg-white rounded-3xl shadow-xl p-8 w-full max-w-md">
        <div className="flex justify-center mb-4">
          <Image src="/logo.svg" alt="وافي" width={80} height={80} />
        </div>
        <h1 className="text-2xl font-bold text-[#064a3c] text-center mb-6">تسجيل الدخول</h1>
        <form onSubmit={handleLogin} className="space-y-4">
          <input type="email" dir="ltr" autoComplete="username" placeholder="البريد الإلكتروني" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full border rounded-xl px-4 py-3 text-base text-right placeholder:text-right" required />
          <input type="password" autoComplete="current-password" placeholder="كلمة المرور" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full border rounded-xl px-4 py-3 text-base" required />
          {error && <p className="text-red-500 text-sm text-center" role="alert">{error}</p>}
          <button type="submit" disabled={loading} className="w-full bg-[#064a3c] text-white rounded-xl py-3 font-semibold hover:bg-[#053d32] transition-colors disabled:opacity-50">
            {loading ? "جاري الدخول..." : "دخول"}
          </button>
        </form>
        <div className="text-center mt-4">
          <Link href="/" className="text-sm text-gray-500 hover:text-[#064a3c]">العودة للمعرض</Link>
        </div>
      </div>
    </div>
  );
}

export default function Login() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
