-- ============================================================
-- UNIWAY — Migration 13: تفعيل نظام الحسابات وتنظيف نظام Auth القديم
-- ============================================================
-- الهدف: استبدال نظام Auth القديم (trigger 'on_auth_user_created_uniway' / "create_uniway_profile"
--        الذي يعيّن role='guest' دائمًا) بنظام المعتمد: student/faculty/employee + email_confirmed_at
-- + حاجز منع الترقية الذاتية (profiles_guard_update) + أعمدة الملف الإضافية.
-- ============================================================

BEGIN;

-- 1) إزالة نظام Auth القديم (Trigger/الدالة القديمة)
DROP TRIGGER IF EXISTS on_auth_user_created_uniway ON auth.users;
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.create_uniway_profile();
DROP FUNCTION IF EXISTS public.is_uniway_admin();  -- استبدالها بـ is_admin() الموجودة أصلًا

-- حذف السياسات القديمة (بأسماء مختلفة) لإعادة تعريفها بقياس موحّد
DROP POLICY IF EXISTS "profiles_admin_manage"      ON public.profiles;
DROP POLICY IF EXISTS "profiles_read_own_or_admin" ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_own"        ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_admin"      ON public.profiles;

-- 2) أعمدة profiles (id, role, display_name, department, timestamps أصلية تُحفظ)
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS full_name      TEXT NOT NULL DEFAULT '';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS email          TEXT NULL;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS phone          TEXT NOT NULL DEFAULT '';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS student_code   TEXT NULL;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS employee_code  TEXT NULL;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS account_status TEXT NOT NULL DEFAULT 'pending'
  CHECK (account_status IN ('pending','approved','rejected'));

CREATE UNIQUE INDEX IF NOT EXISTS uq_profiles_student_code   ON public.profiles(student_code)  WHERE student_code IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_profiles_employee_code  ON public.profiles(employee_code) WHERE employee_code IS NOT NULL;

ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_role_check
  CHECK (role IN ('student','faculty','employee','guest','admin'));

-- 3) Trigger إنشاء الملف تلقائياً عند التسجيل (Supabase Auth) — من التوقيعة المستخدمة
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_role TEXT;
BEGIN
  -- الدور من بيانات التسجيل، ويُمنع admin إطلاقًا
  v_role := lower(coalesce(new.raw_user_meta_data->>'requested_role', 'student'));
  IF v_role NOT IN ('student','faculty','employee') THEN v_role := 'guest'; END IF;

  INSERT INTO public.profiles
    (id, role, display_name, full_name, email, phone,
     student_code, employee_code, account_status, academic_level, created_at, updated_at)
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
     new.raw_user_meta_data->>'academic_level',
     now(), now())
  ON CONFLICT (id) DO UPDATE
    SET email      = excluded.email,
        full_name  = excluded.full_name,
        phone      = excluded.phone,
        updated_at = now();

  RETURN new;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 4) RLS: قراءة صفي الشخصي + قراءة الإدمن + تحديث بيئه
CREATE POLICY "profiles_select_own"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (id = auth.uid());

CREATE POLICY "profiles_select_admin"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

CREATE POLICY "profiles_update_own"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

REVOKE ALL ON TABLE public.profiles FROM authenticated, anon;
GRANT SELECT ON TABLE public.profiles TO authenticated;
GRANT UPDATE (full_name, phone, display_name, department) ON public.profiles TO authenticated;

-- 5) Trigger احتياطي يحجب الترقية الذاتية (role/account_status/email/الأكواد)
CREATE OR REPLACE FUNCTION public.profiles_guard_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  -- postgres/SQL-Editor (auth.uid() IS NULL): مسموح — مسار الإدارة
  IF auth.uid() IS NULL THEN
    NEW.updated_at := now();
    RETURN NEW;
  END IF;

  -- مصادقات: لا يغير حقولاً حساسة في صفه Own (الإدمن يشملها حتى لا يرقّي نفسه)
  IF NEW.role IS DISTINCT FROM OLD.role
     OR NEW.account_status IS DISTINCT FROM OLD.account_status
     OR NEW.email IS DISTINCT FROM OLD.email
     OR NEW.student_code IS DISTINCT FROM OLD.student_code
     OR NEW.employee_code IS DISTINCT FROM OLD.employee_code THEN
    RAISE EXCEPTION 'UNIWAY_AUTH: لا يصلح تعديل role/account_status/email/الأكواد من الحساب الشخصي';
  END IF;

  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_guard_update ON public.profiles;
CREATE TRIGGER trg_profiles_guard_update
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.profiles_guard_update();

-- 6) Sync البريد: لو غيّر المستخدم بريده من حسابه (supabase.auth.updateUser) → ينعكس على profiles
CREATE OR REPLACE FUNCTION public.sync_profile_email()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.email IS DISTINCT FROM OLD.email THEN
    UPDATE public.profiles
       SET email = NEW.email, updated_at = now()
     WHERE id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_email_synced
  AFTER UPDATE ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.sync_profile_email();

-- 7) إصلاح المستخدم الحالي (المؤكد) — الدور من بيانات التسجيل
UPDATE public.profiles
   SET role = coalesce((select lower(u.raw_user_meta_data->>'requested_role') from auth.users u where u.id = profiles.id),
                        'guest'),
       email = (select u.email from auth.users u where u.id = profiles.id),
       full_name = coalesce((select u.raw_user_meta_data->>'full_name' from auth.users u where u.id = profiles.id), full_name),
       display_name = coalesce(nullif(btrim(display_name),''), (select u.raw_user_meta_data->>'full_name' from auth.users u where u.id = profiles.id), display_name),
       account_status = CASE WHEN coalesce((select lower(u.raw_user_meta_data->>'requested_role') from auth.users u where u.id = profiles.id), 'student') = 'student' THEN 'approved' ELSE account_status END
 WHERE id = (select id from auth.users where email = 'uniway.test.student1@gmail.com');

COMMIT;
