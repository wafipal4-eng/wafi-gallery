# معرض وافي: خطوات التشغيل بعد الإصلاحات

## 1. إعداد Supabase (مرة واحدة)
1. افتح مشروعك في Supabase، ثم **SQL Editor > New query**، والصق محتوى `supabase-setup.sql` كاملاً واضغط **Run**.
2. من **Authentication > Users > Add user > Create new user**: أنشئ حساب المسؤول (بريد + كلمة مرور قوية) وفعّل **Auto Confirm User**.
3. ارجع إلى SQL Editor وشغّل السطر الأخير في الملف (`insert into public.admins ...`) بعد وضع بريدك.
4. **مهم:** من **Authentication > Sign In / Providers** أوقف خيار **Allow new users to sign up** حتى لا يسجل أحد حساباً جديداً.

## 2. متغيرات البيئة
انسخ `.env.example` إلى `.env.local` (وعلى Vercel: Settings > Environment Variables) وضع:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

القيمتان موجودتان في Supabase > Project Settings > API.

## 3. التشغيل
```
npm install
npm run dev
```

## ملاحظات
- الدخول للوحة التحكم أصبح بالبريد الإلكتروني وكلمة المرور، ولم تعد هناك كلمة مرور `wafi2026`.
- الصور الجديدة تُضغط وتُرفع إلى Supabase Storage. الصور القديمة المحفوظة داخل قاعدة البيانات ستبقى تعمل، ويُستحسن إعادة رفعها من صفحة التعديل لتسريع الموقع.
