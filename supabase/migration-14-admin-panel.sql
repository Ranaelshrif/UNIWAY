-- ============================================================
-- UNIWAY — Migration 14: أساس لوحة الإدارة + سجل إداري + RPC محميّة
-- ============================================================
-- يعتمد على: migration-13 (profiles موسّعة) + is_uniway_admin() + support_tickets.
-- الأهداف:
--  1) email_confirmed متزامن على profiles (قراءة بدون auth.users مباشرة).
--  2) أعمدة تعطيل الحساب (account_disabled / disabled_reason) وتضمينها في الحاجز.
--  3) admin_activity_log (سجل إداري محمي: لا SELECT/INSERT/UPDATE/DELETE لأي دور).
--  4) RPCs SECURITY DEFINER محمية بواسطة is_uniway_admin() لكل عمليات الإدارة،
--     وتكتب في سجل النشاط تلقائياً.
--  5) توسيع support_tickets بحقل admin_reply و updated_at + منح UPDATE للمصادق
--     (تحت سياسة is_uniway_admin() القائمة من migration-03) + فهرسة.
-- ============================================================

BEGIN;

-- 1) أعمدة إضافية على profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS email_confirmed   BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS account_disabled  BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS disabled_reason   TEXT    NULL;

-- مزامنة email_confirmed مع auth.users (نفس مستمحّم sync_profile_email)
CREATE OR REPLACE FUNCTION public.sync_profile_email()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.profiles
     SET email           = NEW.email,
         email_confirmed = (NEW.email_confirmed_at IS NOT NULL),
         updated_at      = now()
   WHERE id = NEW.id;

  IF NEW.email_confirmed_at IS NOT NULL AND (OLD.email_confirmed_at IS NULL OR OLD.email_confirmed_at <> NEW.email_confirmed_at) THEN
    -- عند أكمال تأكيد البريد: الطالب يُعتمد تلقائيًا (سياسة سرعة القبول)
    UPDATE public.profiles
       SET account_status = CASE WHEN role = 'student' AND account_status = 'pending' THEN 'approved' ELSE account_status END
     WHERE id = NEW.id AND role = 'student';
  END IF;

  RETURN NEW;
END;
$$;

-- للمستخدم الحالي (المؤكد سابقاً)
UPDATE public.profiles
   SET email_confirmed = true,
       account_status  = CASE WHEN role='student' THEN 'approved' ELSE account_status END
 WHERE email_confirmed = false
   AND id IN (SELECT id FROM auth.users WHERE email_confirmed_at IS NOT NULL);

-- 2) حاجز الترقية الذاتية — يتراجع عن منع admin للعمليات الإدارية للحقول المسموحة فقط
CREATE OR REPLACE FUNCTION public.profiles_guard_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_cols_changed TEXT[];
BEGIN
  IF NEW.updated_at IS DISTINCT FROM OLD.updated_at THEN
    v_cols_changed := array_append(v_cols_changed, 'updated_at');
  END IF;
  IF NEW.role IS DISTINCT FROM OLD.role                     THEN v_cols_changed := array_append(v_cols_changed,'role');                 END IF;
  IF NEW.account_status IS DISTINCT FROM OLD.account_status THEN v_cols_changed := array_append(v_cols_changed,'account_status');       END IF;
  IF NEW.email IS DISTINCT FROM OLD.email                   THEN v_cols_changed := array_append(v_cols_changed,'email');                END IF;
  IF NEW.student_code IS DISTINCT FROM OLD.student_code     THEN v_cols_changed := array_append(v_cols_changed,'student_code');         END IF;
  IF NEW.employee_code IS DISTINCT FROM OLD.employee_code   THEN v_cols_changed := array_append(v_cols_changed,'employee_code');        END IF;
  IF NEW.account_disabled IS DISTINCT FROM OLD.account_disabled THEN v_cols_changed := array_append(v_cols_changed,'account_disabled'); END IF;
  IF NEW.disabled_reason IS DISTINCT FROM OLD.disabled_reason THEN v_cols_changed := array_append(v_cols_changed,'disabled_reason');     END IF;

  IF auth.uid() IS NULL THEN
    -- مسار postgres (SQL Editor / دالة DEFINER) — مسموح
    RETURN NEW;
  END IF;

  IF public.is_uniway_admin() AND
     v_cols_changed <@ ARRAY['account_status','account_disabled','disabled_reason','updated_at'] THEN
    -- الإدمن مسموح له فقط بقبول/رفض/تعطيل عبر RPC SECURITY DEFINER
    RETURN NEW;
  END IF;

  IF v_cols_changed <@ ARRAY['updated_at'] THEN
    RETURN NEW; -- لا تغيير جوهري
  END IF;

  RAISE EXCEPTION 'UNIWAY_AUTH: تغيير الحقول إدارياً يُمنع من الحساب شخصياً (الحقول: %)', array_to_string(v_cols_changed, ',');
END;
$$;

-- 3) جدول السجل الإداري
CREATE TABLE IF NOT EXISTS public.admin_activity_log (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id        uuid NOT NULL REFERENCES public.profiles(id),
  action          TEXT NOT NULL CHECK (action IN
                    ('approve','reject','disable','enable','promote_admin','demote_admin','status_change','other')),
  target_user_id  uuid REFERENCES public.profiles(id),
  details         JSONB NOT NULL DEFAULT '{}',
  created_at      timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.admin_activity_log ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.admin_activity_log FROM anon, authenticated, PUBLIC;
GRANT SELECT ON TABLE public.admin_activity_log TO authenticated;

CREATE POLICY "admins_read_activity_log"
  ON public.admin_activity_log
  FOR SELECT
  TO authenticated
  USING (public.is_uniway_admin());
-- لا INSERT/UPDATE/DELETE policies — الكتابة حصراً عبر RPC (SECURITY DEFINER owner postgres)

-- 4) دوال الإدارة (SECURITY DEFINER + is_uniway_admin())
CREATE OR REPLACE FUNCTION public.admin_guard()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_uniway_admin() OR auth.uid() IS NULL THEN
    RAISE EXCEPTION 'UNIWAY_ADMIN: غير مصرح';
  END IF;
END; $$;

CREATE OR REPLACE FUNCTION public.admin_log(p_action text, p_target uuid, p_details jsonb DEFAULT '{}')
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.admin_activity_log (admin_id, action, target_user_id, details)
  VALUES (auth.uid(), p_action, p_target, coalesce(p_details,'{}'::jsonb));
END; $$;

-- 4أ) إحصائيات Overview
CREATE OR REPLACE FUNCTION public.admin_get_stats()
RETURNS json LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.admin_guard();
  RETURN (
    SELECT json_build_object(
      'total_users',        (SELECT count(*) FROM public.profiles),
      'students',           (SELECT count(*) FROM public.profiles WHERE role='student'),
      'faculty',            (SELECT count(*) FROM public.profiles WHERE role='faculty'),
      'employees',          (SELECT count(*) FROM public.profiles WHERE role='employee'),
      'pending',            (SELECT count(*) FROM public.profiles WHERE account_status='pending' AND NOT account_disabled),
      'approved',           (SELECT count(*) FROM public.profiles WHERE account_status='approved' AND NOT account_disabled),
      'rejected',           (SELECT count(*) FROM public.profiles WHERE account_status='rejected' AND NOT account_disabled),
      'disabled',           (SELECT count(*) FROM public.profiles WHERE account_disabled),
      'open_tickets',       (SELECT count(*) FROM public.support_tickets WHERE status IN ('new','in_review'))
    )
  );
END; $$;

-- 4ب) قائمة المستخدمين (بحث/فلترة)
DROP FUNCTION IF EXISTS public.admin_list_profiles(text,text,text);
CREATE OR REPLACE FUNCTION public.admin_list_profiles(
  p_search text DEFAULT NULL, p_role text DEFAULT NULL, p_status text DEFAULT NULL
)
RETURNS TABLE(
  id uuid, user_role text, display_name text, full_name text, email text,
  phone text, student_code text, employee_code text, department text,
  account_status text, email_confirmed boolean, account_disabled boolean,
  disabled_reason text, created_at timestamptz
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.admin_guard();
  RETURN QUERY
  SELECT p.id, p.role, p.display_name, p.full_name, p.email,
         p.phone, p.student_code, p.employee_code, p.department,
         p.account_status, p.email_confirmed, p.account_disabled,
         p.disabled_reason, p.created_at
  FROM public.profiles p
  WHERE p.role <> 'admin'
    AND (p_search IS NULL OR p_search = ''
         OR p.full_name ILIKE '%'||p_search||'%'
         OR p.display_name ILIKE '%'||p_search||'%'
         OR p.email ILIKE '%'||p_search||'%'
         OR coalesce(p.student_code,'') ILIKE '%'||p_search||'%'
         OR coalesce(p.employee_code,'') ILIKE '%'||p_search||'%')
    AND (p_role IS NULL OR p_role = '' OR p.role = p_role)
    AND (p_status IS NULL OR p_status = '' OR p.account_status = p_status)
  ORDER BY p.created_at DESC
  LIMIT 300;
END; $$;

-- 4ج) قبول/رفض حساب — سجل قرار الإدمن والتاريخ والسبب
CREATE OR REPLACE FUNCTION public.admin_set_account_status(
  p_target uuid, p_status text, p_reason text DEFAULT NULL
)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_prior text;
BEGIN
  PERFORM public.admin_guard();
  IF p_status NOT IN ('pending','approved','rejected') THEN
    RAISE EXCEPTION 'UNIWAY_ADMIN: حالة غير صحيحة';
  END IF;
  SELECT account_status INTO v_prior FROM public.profiles WHERE id = p_target;
  IF v_prior IS NULL THEN RAISE EXCEPTION 'UNIWAY_ADMIN: المستخدم غير موجود'; END IF;
  IF p_status = 'approved' AND v_prior = 'approved' THEN
    RAISE EXCEPTION 'UNIWAY_ADMIN: الحساب مقبول مسبقاً (لا تكرار موافقة)';
  END IF;
  IF p_status = p_prior THEN
    RAISE EXCEPTION 'UNIWAY_ADMIN: الحساب بنفس الحالة بالفعل';
  END IF;
  UPDATE public.profiles
     SET account_status = p_status, updated_at = now()
   WHERE id = p_target;
  PERFORM public.admin_log(
    CASE WHEN p_status='approved' THEN 'approve'
         WHEN p_status='rejected' THEN 'reject'
         ELSE 'status_change' END,
    p_target,
    jsonb_build_object('from', v_prior, 'to', p_status,
                       'reason', p_reason, 'admin', auth.uid())
  );
END; $$;

-- 4د) تعطيل/تفعيل الحساب
CREATE OR REPLACE FUNCTION public.admin_set_account_disabled(
  p_target uuid, p_disabled boolean, p_reason text DEFAULT NULL
)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_prior boolean;
BEGIN
  PERFORM public.admin_guard();
  SELECT account_disabled INTO v_prior FROM public.profiles WHERE id = p_target;
  IF v_prior IS NULL THEN RAISE EXCEPTION 'UNIWAY_ADMIN: المستخدم غير موجود'; END IF;
  IF v_prior = p_disabled THEN RAISE EXCEPTION 'UNIWAY_ADMIN: الحساب بنفس حالة التعطيل بالفعل'; END IF;
  UPDATE public.profiles
     SET account_disabled = p_disabled,
         disabled_reason = CASE WHEN p_disabled THEN coalesce(p_reason,'') ELSE null END,
         updated_at = now()
   WHERE id = p_target;
  PERFORM public.admin_log(CASE WHEN p_disabled THEN 'disable' ELSE 'enable' END,
                           p_target, jsonb_build_object('reason', p_reason, 'admin', auth.uid()));
END; $$;

-- 4هـ) قراءة السجل الإداري
CREATE OR REPLACE FUNCTION public.admin_list_activity(p_limit integer DEFAULT 100)
RETURNS TABLE(
  id uuid, admin_id uuid, action text, target_user_id uuid, details jsonb, created_at timestamptz,
  admin_name text, target_name text
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.admin_guard();
  RETURN QUERY
  SELECT l.id, l.admin_id, l.action, l.target_user_id, l.details, l.created_at,
         (SELECT p.display_name FROM public.profiles p WHERE p.id = l.admin_id) AS admin_name,
         (SELECT p.display_name FROM public.profiles p WHERE p.id = l.target_user_id) AS target_name
  FROM public.admin_activity_log l
  ORDER BY l.created_at DESC
  LIMIT GREATEST(1, LEAST(500, p_limit));
END; $$;

-- 4و) تذاكر الدعم (قائمة كاملة + تحديث حالة/رد إداري)
CREATE OR REPLACE FUNCTION public.admin_list_tickets()
RETURNS TABLE(
  id uuid, kind text, message text, contact text, user_agent text,
  app_version text, status text, admin_reply text, created_at timestamptz, updated_at timestamptz
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.admin_guard();
  RETURN QUERY
  SELECT t.id, t.kind, t.message, t.contact, t.user_agent, t.app_version,
         t.status, t.admin_reply, t.created_at, t.updated_at
  FROM public.support_tickets t
  ORDER BY t.created_at DESC
  LIMIT 300;
END; $$;

CREATE OR REPLACE FUNCTION public.admin_update_ticket(p_ticket uuid, p_status text, p_reply text DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.admin_guard();
  IF p_status NOT IN ('new','in_review','resolved') THEN
    RAISE EXCEPTION 'UNIWAY_ADMIN: حالة تذكرة غير صحيحة';
  END IF;
  UPDATE public.support_tickets
     SET status = p_status, admin_reply = coalesce(p_reply, admin_reply), updated_at = now()
   WHERE id = p_ticket;
  IF NOT FOUND THEN RAISE EXCEPTION 'UNIWAY_ADMIN: التذكرة غير موجودة'; END IF;
END; $$;

-- 5) توسيع support_tickets
ALTER TABLE public.support_tickets ADD COLUMN IF NOT EXISTS admin_reply TEXT NULL;
ALTER TABLE public.support_tickets ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();
CREATE OR REPLACE FUNCTION public.bump_ticket_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS trg_tickets_updated_at ON public.support_tickets;
CREATE TRIGGER trg_tickets_updated_at
  BEFORE UPDATE ON public.support_tickets
  FOR EACH ROW EXECUTE FUNCTION public.bump_ticket_updated_at();

COMMIT;
SQLEOF
