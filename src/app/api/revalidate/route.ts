import { revalidatePath } from "next/cache";
import { createClient } from "@supabase/supabase-js";

/** تحديث صفحة المعرض فوراً بعد تعديل من لوحة التحكم (للمسؤول فقط) */
export async function POST(req: Request) {
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!token || !url || !key) return Response.json({ ok: false }, { status: 401 });

  const client = createClient(url, key, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: { user } } = await client.auth.getUser(token);
  if (!user) return Response.json({ ok: false }, { status: 401 });
  const { data } = await client.from("admins").select("user_id").eq("user_id", user.id).maybeSingle();
  if (!data) return Response.json({ ok: false }, { status: 403 });

  revalidatePath("/");
  return Response.json({ ok: true });
}
