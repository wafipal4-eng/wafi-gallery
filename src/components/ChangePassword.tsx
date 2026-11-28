"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";

const MIN_LENGTH = 8;

export default function ChangePassword({ onDone }: { onDone?: () => void }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: "error" | "success"; text: string } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);

    if (!current) return setMsg({ type: "error", text: "أدخل كلمة المرور الحالية" });
    if (next.length < MIN_LENGTH) return setMsg({ type: "error", text: `كلمة المرور الجديدة يجب أن تكون ${MIN_LENGTH} أحرف على الأقل` });
    if (next !== confirm) return setMsg({ type: "error", text: "كلمتا المرور الجديدتان غير متطابقتين" });
    if (next === current) return setMsg({ type: "error", text: "كلمة المرور الجديدة مطابقة للحالية" });

    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user?.email) {
        setMsg({ type: "error", text: "انتهت الجلسة، سجّل الدخول من جديد" });
        return;
      }

      // التحقق من كلمة المرور الحالية بإعادة تسجيل الدخول
      const { error: authError } = await supabase.auth.signInWithPassword({ email: user.email, password: current });
      if (authError) {
        setMsg({ type: "error", text: "كلمة المرور الحالية غير صحيحة" });
        return;
      }

      const { error } = await supabase.auth.updateUser({ password: next });
      if (error) {
        const text = /different|same/i.test(error.message)
          ? "كلمة المرور الجديدة يجب أن تختلف عن القديمة"
          : /weak|short|characters/i.test(error.message)
          ? "كلمة المرور الجديدة ضعيفة، استخدم أحرفاً وأرقاماً"
          : "تعذر تغيير كلمة المرور: " + error.message;
        setMsg({ type: "error", text });
        return;
      }

      setCurrent("");
      setNext("");
      setConfirm("");
      setMsg({ type: "success", text: "تم تغيير كلمة المرور بنجاح ✓ استخدمها في الدخول القادم" });
      onDone?.();
    } finally {
      setSaving(false);
    }
  }

  const inputCls = "w-full border dark:border-white/10 rounded-xl px-3 sm:px-4 py-2 sm:py-3 text-sm";
  const type = show ? "text" : "password";

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      {/* حقل مخفي يساعد مدير كلمات المرور في المتصفح على ربط الكلمة بالحساب */}
      <input type="text" name="username" autoComplete="username" className="hidden" readOnly tabIndex={-1} aria-hidden="true" />
      <label className="block">
        <span className="block text-xs sm:text-sm text-gray-600 dark:text-gray-300 mb-1">كلمة المرور الحالية</span>
        <input type={type} autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} className={inputCls} required />
      </label>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="block">
          <span className="block text-xs sm:text-sm text-gray-600 dark:text-gray-300 mb-1">كلمة المرور الجديدة</span>
          <input type={type} autoComplete="new-password" minLength={MIN_LENGTH} value={next} onChange={(e) => setNext(e.target.value)} className={inputCls} required />
        </label>
        <label className="block">
          <span className="block text-xs sm:text-sm text-gray-600 dark:text-gray-300 mb-1">تأكيد كلمة المرور الجديدة</span>
          <input type={type} autoComplete="new-password" minLength={MIN_LENGTH} value={confirm} onChange={(e) => setConfirm(e.target.value)} className={`${inputCls} ${confirm && confirm !== next ? "border-red-400" : ""}`} required />
        </label>
      </div>
      <p className="text-xs text-gray-500 dark:text-gray-400">{MIN_LENGTH} أحرف على الأقل.</p>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-xs sm:text-sm text-gray-600 dark:text-gray-300 cursor-pointer">
          <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />
          إظهار كلمات المرور
        </label>
        <button type="submit" disabled={saving} className="bg-[#064a3c] dark:bg-gradient-to-l dark:from-[#c9a24a] dark:to-[#e3c477] dark:text-[#0a1411] text-white px-5 sm:px-6 py-2 sm:py-3 rounded-xl text-sm disabled:opacity-50">
          {saving ? "جاري الحفظ..." : "تغيير كلمة المرور"}
        </button>
      </div>
      {msg && (
        <p role={msg.type === "error" ? "alert" : "status"} className={`text-sm ${msg.type === "error" ? "text-red-600" : "text-green-700 dark:text-emerald-300"}`}>
          {msg.text}
        </p>
      )}
    </form>
  );
}
