# رنين — التشغيل والنشر

## الحالة الحالية
- التطبيق المنشور: https://raneen-app.surge.sh (Surge، مجاني)
- قاعدة البيانات: Supabase، مشروع `raneen`، المرجع `nnajgpvmhuwevvoetglg`، منطقة أوروبا، خطة Free
- الحسابات حقيقية (Supabase Auth: إيميل + كلمة سر). العملات والهدايا والشحن تجريبية، ومفيش أي دفع حقيقي.
- صلاحية المشرف بتتمنح لحساب واحد بس: إيميل صاحب المشروع `ookemo399@gmail.com` (دالة `handle_new_user`). أي حساب تاني بيبقى مستخدم عادي، ومفيش طريقة ياخد الصلاحية من الواجهة.

## ملفات قاعدة البيانات
- `docs/supabase/schema.sql` — الجداول، RLS، دالة `send_gift`، الترحيب ١٠٠ عملة، المشرف الأول، الRealtime، والصلاحيات.
- `docs/supabase/schema2.sql` — اللعبة (`room_games`)، اللحظات (`moments`, `moment_likes`, `moment_comments`)، ودالة `demo_topup`.
شغّلهم بالترتيب في Supabase → SQL Editor.

## المتغيرات في العميل
`src/lib/supa.js` فيه:
- `SUPA_URL = https://nnajgpvmhuwevvoetglg.supabase.co`
- `SUPA_KEY = sb_publishable_...` (المفتاح العام، آمن في المتصفح، والحماية الحقيقية في RLS)

المفتاح السري (service role) **مش** مستخدم في التطبيق ولا في المستودع.

## البناء والنشر
```bash
npm run build
./node_modules/.bin/surge ./dist --domain raneen-app.surge.sh
```

## البديل: سيرفر خاص
`server/` فيه باك إند Node مستقل بدون أي مكتبة خارجية (اختباراته: `node --experimental-sqlite test.mjs`، ٢٩ اختبار). مناسب لو المشروع احتاج سيرفر خاص لاحقاً.
