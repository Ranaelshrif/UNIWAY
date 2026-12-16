-- ============================================================
-- UNIWAY — Migration 20: أعمدة الملف الأكاديمي الكاملة (تجهيز فقط — لم تُطبَّق)
--
-- ⚠️ لا تُشغِّل هذا الملف على Production قبل موافقة صريحة ومراجعة.
-- لا يغيّر الأدوار أو الحسابات الحالية. لا يغيّر RLS أو Auth أو Triggers.
-- يضيف أعمدة nullable فقط ويوسّع GRANT UPDATE لأعمدة أكاديمية محددة.
--
-- الاعتماد: لا شيء إلزامي (يضيف academic_level إن لم يكن موجودًا).
-- ملاحظة: migration-18/19 ما زالت BLOCKED وغير مطبّقة.
-- ============================================================

BEGIN;

-- 0) Preflight (قراءة فقط)
DO $$
BEGIN
  IF to_regclass('public.profiles') IS NULL THEN
    RAISE EXCEPTION 'M20_PREFLIGHT: public.profiles غير موجود';
  END IF;
  IF EXISTS (
    SELECT 1 FROM pg_policies
     WHERE schemaname = 'public' AND tablename = 'profiles' AND cmd = 'UPDATE'
       AND policyname = 'profiles_update_own'
  ) THEN
    -- سياسة التحديث الذاتي موجودة؛ لا نغيّرها
    NULL;
  ELSE
    RAISE EXCEPTION 'M20_PREFLIGHT: policy profiles_update_own مفقودة — راجع migration-12 أولًا';
  END IF;
END;
$$;

-- 1) أعمدة أكاديمية nullable (بلا DEFAULT وبلا NOT NULL)
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS academic_college      TEXT NULL;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS academic_branch       TEXT NULL;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS academic_department   TEXT NULL;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS academic_section      TEXT NULL;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS academic_level        TEXT NULL;

-- 2) السماح للمستخدم المصادق بتحديث الأعمدة الأكاديمية لصفه فقط
--    (RLS profiles_update_own تضبط الصف؛ الحماية الداخلية للحقول الحساسة تبقى في الـ Trigger)
GRANT UPDATE (
  academic_college,
  academic_branch,
  academic_department,
  academic_section,
  academic_level
) ON public.profiles TO authenticated;

-- 3) تحقق
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.column_privileges
     WHERE table_schema = 'public' AND table_name = 'profiles'
       AND grantee = 'authenticated' AND privilege_type = 'UPDATE'
       AND column_name = 'academic_section'
  ) THEN
    RAISE EXCEPTION 'M20_VERIFY: GRANT UPDATE على academic_section غير موجود';
  END IF;
END;
$$;

COMMIT;

-- Rollback (يدوي — لا حذف بيانات):
-- REVOKE UPDATE (academic_college, academic_branch, academic_department, academic_section, academic_level)
--   ON public.profiles FROM authenticated;
-- الأعمدة يمكن إبقاؤها (NULL/بيانات) دون حذف.
