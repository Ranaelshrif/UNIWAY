-- Migration 08: تأمين RPC أداة تنظيف البيانات — سحب التنفيذ عن anon
-- (التطبيق لا يستخدمها — أُنشئت لتشغيل إعادة التنظيم من ADMIN فقط)
revoke execute on function public.apply_schedule_data_fixes(jsonb) from anon;
-- keep grant to authenticated (dashboard/admin usage only)
