-- ============================================================
-- UNIWAY — Migration 15 (Hotfix): إصلاح admin_set_account_status
-- الخطأ: "p_prior" was referenced instead of "v_prior" in the deployed
--        version on the live DB (fk: 42703 column "p_prior" does not exist).
-- التقييد: idempotent (CREATE OR REPLACE) ولا يحذف بيانات أو جداول.
-- ملاحظة: admin_set_account_disabled لم يكن معطّلًا (تعريفه صحيح)؛ يُعاد
--           نشره هنا كذلك لضمان التطابق الكامل مع النسخة المرجعية (migration-14).
-- ============================================================

CREATE OR REPLACE FUNCTION public.admin_set_account_status(
  p_target uuid, p_status text, p_reason text DEFAULT NULL
)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $fn$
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
  IF p_status = v_prior THEN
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
END; $fn$;

CREATE OR REPLACE FUNCTION public.admin_set_account_disabled(
  p_target uuid, p_disabled boolean, p_reason text DEFAULT NULL
)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $fn$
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
END; $fn$;
