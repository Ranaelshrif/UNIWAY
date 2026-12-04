-- ============================================================
-- UNIWAY — Migration 12: نظام الحسابات (Supabase Auth + profiles + RLS)
-- ============================================================
-- الأهداف:
--   * جدول profiles مرتبط بالـ auth.uid() ويحمل بيانات الطالب/هيئة التدريس/الموظف.
--   * 4 أنواع مستخدمين: student / faculty / employee / guest (guest بلا صف profile إطلاقاً).
--   * account_status: pending / approved / rejected (الموضَّع بالترتيب).
--   * الطالب: approved منذ التسجيل؛ الحاجز الحقيقي هو عدم تأكيد البريد (Supabase Auth نفسه يمنع تسجيل الدخول).
--   * faculty / employee: pending حتى الموافقة الإدارية (عبر SQL من SQL-Editor/postgres فقط؛ لا RPC مفتوحة لأي روول عادي).
--   * المستخدم لا يستطيع ترقية نفسه: Trigger يحجب تغيير role/account_status/email/student_code/employee_code.
--   * لا سياسات INSERT/DELETE: الصف يُنشأ حصراً عبر Trigger on_auth_user_created (SECURITY DEFINER owner postgres).
--   * ملاحظة معمارية: migration-03 صمّم رفض أي تحديث ذاتي (لا سیاسات UPDATE نهائياً). هذا الملف يعلن صراحةً
--     أنه *يصحّح* ذلك بحاجة المهمة: يضيف سياسة UPDATE-own مقيدة الأعمدة + Trigger حراسة يمنع ترقية النفس.
--     أي إعادة تشغيل لملف migration-03 ستحذف سياسة التحديث هذه (by design) — مطلوب إعادة تطبيق migration-12 بعدها.
-- ============================================================

BEGIN;

-- 1) توسيع profiles (بدون تخريب عمودي الأصل: role / display_name / department / timestamps)
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS full_name      TEXT NOT NULL DEFAULT '';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS email          TEXT NULL;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS phone          TEXT NOT NULL DEFAULT '';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS student_code   TEXT NULL;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS employee_code  TEXT NULL;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS account_status TEXT NOT NULL DEFAULT 'pending'
  CHECK (account_status IN ('pending','approved','rejected'));

-- منع الأكواد الجامعية/الوظيفية المكررة
CREATE UNIQUE INDEX IF NOT EXISTS uq_profiles_student_code
  ON public.profiles(student_code) WHERE student_code IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_profiles_employee_code
  ON public.profiles(employee_code) WHERE employee_code IS NOT NULL;

-- تقييد قيم role (يشمل admin للتعامل الداخلي فقط — لا يختاره مستخدم من الواجهة)
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_role_check
  CHECK (role IN ('student','faculty','employee','admin'));

-- ============================================================
-- 2) Trigger إنشاء الملف تلقائياً عند التسجيل (Supabase Auth)
-- ============================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role TEXT;
BEGIN
  -- الدور يُختار وقت التسجيل فقط، ولا يجوز أن يكون admin من الواجهة إطلاقاً
  v_role := lower(coalesce(new.raw_user_meta_data->>'requested_role', 'student'));
  IF v_role NOT IN ('student','faculty','employee') THEN
    v_role := 'student';
  END IF;

  INSERT INTO public.profiles
    (id, role, display_name, full_name, email, phone,
     student_code, employee_code, account_status, created_at, updated_at)
  VALUES
    (new.id,
     v_role,
     coalesce(new.raw_user_meta_data->>'full_name',''),
     coalesce(new.raw_user_meta_data->>'full_name',''),
     new.email,
     coalesce(new.raw_user_meta_data->>'phone',''),
     coalesce(nullif(btrim(new.raw_user_meta_data->>'student_code',''),'' ), null),
     coalesce(nullif(btrim(new.raw_user_meta_data->>'employee_code',''),'' ), null),
     CASE WHEN v_role = 'student' THEN 'approved' ELSE 'pending' END,
     now(), now())
  ON CONFLICT (id) DO UPDATE
    SET email       = excluded.email,
        full_name   = excluded.full_name,
        phone       = excluded.phone,
        updated_at  = now();

  RETURN new;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================
-- 3) RLS: UPDATE للصف الشخصي فقط + سياسة قراءة للإدارة
-- ============================================================
DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

DROP POLICY IF EXISTS "profiles_select_admin" ON public.profiles;
CREATE POLICY "profiles_select_admin"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

-- سحب أعمق ثم منح تحديث مقيد الأعمدة فقط (لا role ولا account_status لا email ولا الأكواد)
REVOKE ALL ON TABLE public.profiles FROM authenticated, anon;
GRANT SELECT  ON TABLE public.profiles  TO authenticated;
GRANT UPDATE (full_name, phone, display_name, department) ON public.profiles TO authenticated;

COMMENT ON POLICY "profiles_update_own" ON public.profiles IS
  'الطالب/هيئة/موظف يُحدّث بياناته الشخصية فقط؛ الحجب الداخلي للحقول الحساسة في Trigger profiles_guard_update.';

-- ============================================================
-- 4) Trigger الحراسة: منع ترقية النفس
-- ============================================================
CREATE OR REPLACE FUNCTION public.profiles_guard_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  -- غير مسجّل الدخول (postgres/SQL-Editor): مسموح — مسار الإدارة/الصيانة فقط
  IF auth.uid() IS NULL THEN
    NEW.updated_at := now();
    RETURN NEW;
  END IF;

  -- المستخدم مصادق:
  IF public.is_admin() AND NEW.id = OLD.id AND auth.uid() = OLD.id THEN
    -- الإدمن يدير نفسه محدوداً كالمستخدم العادي (لا ترقية ذاتية)
    IF NEW.role IS DISTINCT FROM OLD.role
       OR NEW.account_status IS DISTINCT FROM OLD.account_status
       OR NEW.email IS DISTINCT FROM OLD.email
       OR NEW.student_code IS DISTINCT FROM OLD.student_code
       OR NEW.employee_code IS DISTINCT FROM OLD.employee_code THEN
      RAISE EXCEPTION
        'UNIWAY_AUTH: لا يصلح تعديل role/account_status/email/الأكواد من الحساب الشخصي';
    END IF;
  ELSIF NOT public.is_admin() THEN
    -- غير الإدمن: لا يغير حقولاً حساسة في صفه Own (ولا صف غيره إطلاقاً بسبب RLS)
    IF NEW.role IS DISTINCT FROM OLD.role
       OR NEW.account_status IS DISTINCT FROM OLD.account_status
       OR NEW.email IS DISTINCT FROM OLD.email
       OR NEW.student_code IS DISTINCT FROM OLD.student_code
       OR NEW.employee_code IS DISTINCT FROM OLD.employee_code THEN
      RAISE EXCEPTION
        'UNIWAY_AUTH: لا يصلح تعديل role/account_status/email/الأكواد من الحساب الشخصي';
    END IF;
  END IF;

  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_guard_update ON public.profiles;
CREATE TRIGGER trg_profiles_guard_update
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.profiles_guard_update();

COMMENT ON FUNCTION public.profiles_guard_update() IS
  'UNIWAY Auth: يحجب ترقية الذات (role/account_status/email/الأكواد). postgres/SQL-Editor فقط يغيّر الموافقة الإدارية.';

COMMIT;
