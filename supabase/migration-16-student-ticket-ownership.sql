-- ============================================================
-- UNIWAY — Migration 16: ملكية التذاكر للطالب (SELECT for own tickets)
-- الفرض من التدقيق الحي (قبل التنفيذ):
--   • لا يوجد عمود user_id في support_tickets
--   • سياسات: users_can_submit_new_tickets فقط (INSERT, status='new')
--   • لا سياسة SELECT إطلاقًا (الإدارة تقرأ عبر RPC محمي فقط)
--   • GRANT: INSERT لـ anon/authenticated فقط
-- الهدف:
--   • ربط التذكرة بمستخدم الجلسة الحي تلقائيًا (DEFAULT auth.uid())
--   • اختيار تذاكر المستخدم نفسه فقط عبر RLS (user_id = auth.uid())
--   • الحفاظ على إرسال الزائر (user_id NULL) ومنع تعيين مالك آخر
--   • عدم توسيع صلاحيات الإدارة أو إضعاف أي سياسة
-- ============================================================
BEGIN;

ALTER TABLE public.support_tickets
  ADD COLUMN IF NOT EXISTS user_id uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE public.support_tickets
  ALTER COLUMN user_id SET DEFAULT auth.uid();

-- إعادة صياغة سياسة الإدخال: منع تعيين مالك آخر مع الحفاظ على إرسال الزائر
DROP POLICY IF EXISTS "users_can_submit_new_tickets" ON public.support_tickets;
CREATE POLICY "users_can_submit_new_tickets"
  ON public.support_tickets FOR INSERT
  TO anon, authenticated
  WITH CHECK (status = 'new' AND (user_id IS NULL OR user_id = auth.uid()));

-- قراءة تذاكر المستخدم نفسه فقط (بلا رؤية لغيره، والزائر بلا قراءة)
DROP POLICY IF EXISTS "users_select_own_tickets" ON public.support_tickets;
CREATE POLICY "users_select_own_tickets"
  ON public.support_tickets FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

GRANT SELECT (id, kind, message, contact, user_agent, app_version, status, created_at, admin_reply, updated_at, user_id)
  ON public.support_tickets TO authenticated;

COMMIT;
