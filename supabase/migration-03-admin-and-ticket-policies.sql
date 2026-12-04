-- ============================================================
-- UNIWAY — Migration 03: Admin support-ticket management (v36)
-- ============================================================
-- Migration 03 — v36
-- مبنية على v35 بتعديل وحيد (بلا إعادة تصميم أو تحسينات أخرى):
--
-- 1) تشديد التحقق من كون auth.uid() دالة عادية (scalar):
--    أُضيف شرطان إلى استعلام pg_proc الذي يتحقق من auth.uid()
--    في C8 وM وN بالضبط:
--      AND p.prokind = 'f'      -- دالة عادية (ليست
--                               -- aggregate/procedure/window)
--      AND p.proretset = false  -- لا ترجع مجموعة (لا SETOF)
--    مع الإبقاء على كل التحققات الحالية: وجود schema auth
--    (to_regnamespace في C8 / pg_namespace في M وN)،
--    proname='uid'، pronargs=0، نوع الإرجاع uuid (v35)،
--    وترتيب فحوص C8: التحقق من وجود الدالة وصحتها، ثم
--    auth.uid() IS NULL، ثم public.is_admin() IS FALSE.
--    الأثر: أي auth.uid بصيغة aggregate أو procedure أو window
--    أو دالة تُرجع SETOF لن يُقبل حلها كمصدر القيمة — فشل مغلق
--    برسالة واضحة (وتغطيها قبل C8 وM وN).
--
-- محفوظ من v35 بلا تغيير: تحقق نوع الإرجاع uuid في C8، توضيح
-- N (EXECUTE = صلاحية تنفيذ الدالة؛ USAGE = شرط مبدئي محافظ
-- للوصول/حل الأسماء يفحصه المقرر صراحةً، ولا ادعاء إعادة
-- فحصه زمنياً)، فحوص M بكل مراحلها، كل A–N و0د، سياسات RLS
-- الأربع، كل GRANT/REVOKE، استثناءات صفوف المالك في G/H،
-- فحوص العضويات في K، وكل الفشل المغلق. لا تنفيذ أو اختبار
-- فعلي.
-- ============================================================
-- Migration 03 — v35
-- مبنية على v34 بتعديل وحيد (بلا إضعاف أو حذف أي فحص):
--
-- 1) C8: بعد التأكد من وجود auth.uid() ذات الوسائط الصفرية
--    في schema auth (المحلولة عبر to_regnamespace ثم بالمعرف
--    الفعلي)، يُضاف تحقق صريح من نوع الإرجاع:
--    pg_proc.prorettype = 'uuid'::regtype (مقارنة آمنة وواضحة
--    بالـ OID). إن كانت الدالة غير موجودة أو نوع إرجاعها غير
--    uuid → توقف فوري برسالة خطأ واضحة (فشل مغلق).
--    ترتيب C8 محفوظ كما هو: (1) فحص وجود schema auth،
--    (2) إيجاد auth.uid() والتحقق من توقيعها (الوسائط الصفرية
--    + نوع الإرجاع uuid — v35)، (3) فحص auth.uid() IS NULL،
--    (4) فحص public.is_admin() IS FALSE.
--    ملاحظة (v35): بما أن C8 تسبق M وN في المعاملة، فتوقّفها
--    عند نوع إرجاع غير uuid يلغي المعاملة قبل أي فحص لاحق —
--    فلا يمرّ أي مسار باستدعاء auth.uid() من نوع خاطئ.
--
-- محفوظ من v34 بلا تغيير: توضيح N (EXECUTE = صلاحية تنفيذ
-- الدالة؛ USAGE = شرط مبدئي محافظ للوصول/حل الأسماء يفحصه
-- المقرر صراحةً، ولا ادعاء إعادة فحصه زمنياً)، فحوص N الفعلية
-- (USAGE على auth + EXECUTE على الدالة المحلولة بالمعرف)،
-- فحوص M بكل مراحلها (USAGE على public وauth لمالك الدالة +
-- EXECUTE بالمعرف + فحص وجود schema auth أولاً)، كل A–N و0د،
-- سياسات RLS الأربع، كل GRANT/REVOKE، استثناءات صفوف المالك
-- في G/H، فحوص العضويات في K، وكل الفشل المغلق. لا تنفيذ
-- أو اختبار فعلي.
-- ============================================================
-- Migration 03 — v34
-- مبنية على v33 مع تعديلين محددين فقط (بلا إضعاف أو حذف):
--
-- 1) إصلاح C8: فحص وجود schema auth عبر to_regnamespace قبل
--    أي استعلام يحل 'auth'::regnamespace (الذي كان قد يرفع
--    خطأ غير مضبوط قبل رسالة الفشل المغلق المقصودة) — ثم
--    حل auth.uid() ذات الوسائط الصفرية بالمعرف الفعلي
--    للـ schema المحلول (لا اسماً نصياً). تسلسل C8 محفوظ
--    كاملاً: (1) التحقق من وجود auth.uid()، (2) فحص فوري أن
--    auth.uid() IS NULL، (3) فحص فوري أن public.is_admin()
--    IS FALSE بال المقارنة المغلقة القائمة — لم يُحذف أي من
--    الفحصين الزمنيين.
--
-- 2) توضيح توثيق N فقط: التمييز بين EXECUTE (صلاحية تنفيذ
--    الدالة) وUSAGE على schema (شرط مبدئي محافظ للوصول إلى
--    الـ schema/حل الأسماء — يفحصه هذا المقرر صراحةً). لا
--    ادعاء أن USAGE على الـ schema يُعاد فحصه عند كل تقييم
--    زمني لتعبير سياسة محلول مسبقاً. فحوص N الفعلية بلا
--    تغيير: USAGE على auth + EXECUTE على auth.uid() ذات
--    الوسائط الصفرية المحلولة بالمعرف — بلا GRANT تلقائي.
--
-- محفوظ من v33 بلا تغيير: M بفحوصها (USAGE على public وauth
-- لمالك الدالة + EXECUTE بالمعرف، وفحص وجود schema auth قبل
-- الحل)، كل A–N و0د، سياسات RLS الأربع، كل GRANT/REVOKE،
-- استثناءات صفوف المالك في G/H، فحوص العضويات في K، وكل
-- الفشل المغلق. لا تنفيذ أو اختبار فعلي.
-- ============================================================
-- Migration 03 — v33
-- مبنية على v32 مع إضافات محدودة (بلا إضعاف أو حذف أي فحص):
--
-- 1) تعزيز M: فحص فاشل-مغلق بأن مالك public.is_admin() يمتلك
--    USAGE على schema public (إضافة إلى فحص SELECT على
--    public.profiles وتجاوز RLS القائمين) — بلا GRANT تلقائي.
--
-- 2) تعزيز M: فحص صريح لوجود schema auth قبل محاولة حل أي
--    كائن داخله؛ وحل الدالة auth.uid() ذات الوسائط الصفرية
--    بالضبط عبر الكتالوج (uid_oid) وفشل واضح إن لم توجد؛ وفحص
--    EXECUTE لمالك الدالة بالمعرف uid_oid المحلول مباشرة عبر
--    has_function_privilege — بدلاً من إعادة الحل النصي
--    'auth.uid()'::regprocedure. كل الفحوص قراءة-فقط، بلا
--    GRANT تلقائي.
--
-- 3) تعزيز C8: فحص صريح فوراً قبل فحص نتيجة is_admin() بأن
--    auth.uid() IS NULL — هذا يثبت أن السياق لا يحتوي هوية
--    مصادق معترفاً بها فقط. لا يثبت سلوك المستخدم المصادق
--    العادي، ولا سلوك الإدمن، ولا تدفق الإدمن الكامل.
--
-- 4) N جديدة (فحص فقط، بلا GRANT تلقائي): اعتماد دور
--    authenticated المباشر على auth.uid() — تقيَّم تعبيرات
--    السياسات بصلاحيات الدور المنفذ، فلا تغطيها فحوص مالك
--    is_admin() (M) ولا السياق داخل SECURITY DEFINER. الفحص:
--    USAGE على schema auth + EXECUTE على الدالة الفعلية
--    (المحلولة بالمعرف) المستخدمة في USING لسياسة
--    profiles_select_own.
--
-- 5) اتساق التوثيق: النتيجة المتوقعة في 5ب وتذييل COMMIT تشير
--    إلى الـ Assertions A–N (شاملة 0د). ترويسة v33 وPreflight
--    متسقتان على v33. استثناءات صفوف المالك في G/H محفوظة
--    كما هي وبتوصيفها الدقيق (منح مباشرة لغير المالك حصراً).
--
-- محفوظ من v32 بلا تغيير: صيغة S3-d المقبولة الإضافية، فحوص L
-- (USAGE على public)، كل Assertions السياسات وACL، ضوابط
-- الأدوار، وعدم أي GRANT تلقائي.
-- لا تنفيذ أو اختبار فعلي على قاعدة البيانات.
-- ============================================================
-- Migration 03 — v32
-- مبنية على v31 مع إضافات محدودة (بلا إضعاف أو حذف أي فحص):
--
-- 1) إصلاح S3-d: إضافة صيغة أقواس إضافية لتعريف قيد message
--    إلى القائمة البيضاء فقط:
--    check((char_length(message)>=5)and(char_length(message)<=2000))
--    — الصيغتان القديمتان بقيتا، ولا توسيع للقبول إلى تعبيرات
--    مختلفة منطقياً.
--
-- 2) Assertion L جديدة (فحص فقط، بلا GRANT تلقائي):
--    anon وauthenticated يمتلكان USAGE على schema public.
--
-- 3) Assertion M جديدة (فحص فقط، بلا GRANT تلقائي):
--    مالك public.is_admin() (مستخرج من الكتالوج، بلا افتراض
--    اسم دور) يمتلك USAGE على schema auth وEXECUTE على auth.uid().
--
-- 4) توضيح C8 صريحاً: فحص الجلسة الخالية من JWT فقط —
--    لا يثبت سلوك is_admin() مع مستخدم عادي أو إدمن حقيقي
--    ولا يغني عن اختبار المستخدمين الفعليين مستقبلاً.
--
-- 5) منطق G/H كما هو: فحص المنح المباشرة لغير المالك حصراً،
--    وصفوف مالك الكائن مستثناة وفق التصميم (توضيح v31 محفوظ).
--
-- لا تغيير في أسماء السياسات أو شروطها أو المنح المطلوبة.
-- لا تغيير في بنية الجداول أو جسم is_admin().
-- لا CASCADE، ولا منح عضويات، ولا DELETE.
-- لا تنفيذ أو اختبار فعلي على قاعدة البيانات.
-- ============================================================
-- Migration 03 — v31
-- مبنية على v30 مع إصلاحات محدودة:
--
-- 1) إصلاح قراءة pg_policies.qual وwith_check:
--    استخدام النصوص الجاهزة مباشرة بدلاً من pg_get_expr.
--
-- 2) إصلاح مقارنة pg_policies.permissive:
--    المقارنة النصية مع 'PERMISSIVE' بدلاً من Boolean true.
--
-- 3) إضافة Assertion تنفيذية:
--    anon وauthenticated يجب أن يكونا موجودين،
--    rolsuper=false وrolbypassrls=false.
--
-- 4) توضيح حدود استثناء صفوف مالك الكائن في G/H.
--
-- لا تغيير في أسماء السياسات أو شروطها أو المنح المطلوبة.
-- لا تغيير في بنية الجداول أو جسم is_admin().
-- لا CASCADE، ولا منح عضويات، ولا DELETE.
-- لا تنفيذ أو اختبار فعلي على قاعدة البيانات.
-- ============================================================
-- ⛔ شرط التشغيل: لا يُشغَّل هذا الملف إلا بعد إرسال نتائج
--    migration-03-preflight.sql كاملة واجتياز الحكم الآلي
--    للبوابات الخمس (PASS، مع PASS-مشروط ممكن للبوابة 3 —
--    وأي STOP يمنع التنفيذ كلياً) وموافقة صريحة.
--
-- مبادئ: أقل صلاحية • بلا DELETE • بلا تحديث ذاتي للـ profiles
-- • إرسال التذاكر: anon + authenticated — INSERT عمودي محصور
--   بخمسة أعمدة فقط (لا id ولا status ولا created_at من العميل)
-- • إدارة التذاكر: الإدمن فقط (SELECT جدولي + UPDATE محصور بـ status)
-- • إغلاق قناة PUBLIC صراحةً — تنظيف الأعمدة بفرع مخصص للكلمة
--   المحجوزة PUBLIC وبصياغة العمود الرسمية: ALL (col) ON TABLE
--
-- ⚠️ المانح المسجل (v28/v30): فحوص grantor تتطلب المانح = مالك
--   الكائن حصراً. الأساس:
--   • ضابط G0 يسمح بمنفذين فقط: superuser أو مالك الكائن.
--   • القاعدة الموثقة: المنفذ superuser ينفذ GRANT كأنه صادر
--     عن مالك الكائن → المسجل = المالك. والمنفذ مالك → المسجل
--     = المنفذ = المالك.
--   • توضيح v30: لا يُفترض أن *كل* منفذ يملك صلاحية GRANT أو
--     REVOKE يتصرف مثل مالك الكائن. «التصرف كالمالك» موثق
--     للـ superuser حصراً. منفذ آخر يملك GRANT OPTION يسجّل
--     *نفسه* مانحاً وليس المالك — ولأن هذه الحالة غير محسومة
--     الموثوقية يوقفها G0 إلزامياً.
--   ⇒ قبول أي مانح آخر (بمن فيهم تسجيل اسم المنفذ superuser)
--     يناقض القاعدة الموثقة = إلغاء المعاملة ومراجعة يدوية.
--     لا GRANTED BY تلقائي، ولا سحب من أدوار أخرى دون موافقة
--     صريحة، ولا CASCADE. الاختبار المعزول (Preflight 🧪)
--     وسادة تحقق قبل الاعتماد.
--
-- ⚠️ service_role (v29/v30): لا تُفترض ولا تُسحب تلقائياً —
--   أي صف ACL لها على الجدولين يوقف G1/H3 — لا استثناء تلقائي
--   ولا سحب تلقائي ولا CASCADE، والقرار يدوي حصراً.
--
-- ⚠️ بنية الجدولين (v28/v30): Assertions 0د داخل المعاملة تعيد
--   إثبات بنية support_tickets (كما عُرِّفت في migration-02)
--   وبنية profiles بتطابق تام (v30: الستة بالضبط) — لأن
--   Preflight قراءة-فقط وقد تتغير البنية بين تشغيله وتشغيل
--   هذا الملف. لا إنشاء أو تعديل أي قيد — أي انحراف = إلغاء.
--
-- ⚠️ تثبيت التوقيع (v24-v28) + فحص مبكر (v30): ضابط 0ج يوقف
-- عند أي overload، وفحص 2أ المبكر يتحقق قبل CREATE OR REPLACE
-- من وجود الدالة/توقيعها/مالكها (الاستبدال يتطلب superuser أو
-- ملكية الدالة القائمة وفق قاعدة PostgreSQL؛ والإنشاء الأول
-- مسار صريح آمن). ثم يعيد ضابط المالك بعد الإنشاء التحقق
-- (طبقة دفاع ثانية) وAssertion C تثبت: دالة واحدة بالضبط +
-- التوقيع + SECURITY DEFINER + search_path فارغ + LANGUAGE sql
-- + STABLE + الجسم (ثنائي المسار) + سلوك false بلا JWT
-- (v33/v34/v35/v36: بفحص مسبق لوجود schema auth ثم auth.uid()
-- IS NULL — محدود السياق).
--
-- ⚠️ السياسات (v25/v26/v30/v31): ضابط 0ب بأزواج (جدول، اسم)
-- على الجدولين المستهدفين فقط + العدد ≤ 4 + سمات كل سياسة
-- موجودة (command/roles/permissive/USING/WITH CHECK — v31:
-- قراءة النص الأصلي ومقارنة permissive نصية) قبل أي حذف.
-- Assertion B بمقارنة دقيقة بقائمة بيضاء — أي انحراف = إيقاف.
-- نطاق فحص السياسات = الجدولان فقط؛ ولا يُحذف أي سياسة خارج
-- الجدولين، وبلا CASCADE.
--
-- ⚠️ قواعد REVOKE الموثقة (v23 — لا افتراضات):
--   • REVOKE العادي يسحب المنح التي يستطيع المنفذ سحبها وفق
--     هوية المانح الفعلية — superuser ينفذ REVOKE كأنه مالك
--     الكائن (موثق).
--   • GRANTED BY يحدد المانح المقصود صراحة.
--   • منح لنفس (grantee, privilege) من مانحين مختلفين قد تُبقي
--     الصلاحية الفعلية بعد سحب إحداها — البقايا ترصدها
--     Assertions G3/H3 وتُبطل المعاملة.
--
-- ⚠️ effective grantor (v23): ضابط G0 في أول المعاملة.
-- ⚠️ اكتشاف صلاحيات الأعمدة (v23): من pg_attribute.attacl مع
-- aclexplode() — وليس information_schema.column_privileges.
--
-- ⚠️ صلاحيات الـ schema والدوال (v32/v33 — فحص فقط، بلا GRANT
--   تلقائي): L يثبت USAGE على public لـ anon وauthenticated؛
--   M يثبت لمالك is_admin: USAGE على public (v33) + USAGE على
--   auth + EXECUTE على auth.uid() (حلها بالمعرف — v33)؛ N
--   يثبت لـ authenticated: USAGE على auth (شرط مبدئي محافظ
--   للوصول/حل الأسماء — v34 توضيحاً) + EXECUTE على auth.uid()
--   (v33) — اعتمادها المباشر في USING لـ profiles_select_own.
--   كل فشل = إلغاء المعاملة.
--
-- • الأدوار الإضافية (service_role وأي دور آخر): لا تُفترض ولا
--   تُسحب تلقائياً — قرار صريح منفصل بعد المراجعة.
-- • مالكو الجداول والدالة: مستثنون من التصنيف والسحب
-- • بلا CASCADE • بلا تغيير ملكية
-- • التنفيذ كله داخل معاملة واحدة + Assertions تنفيذية
-- ============================================================

BEGIN;

-- ------------------------------------------------------------
-- 0) ضوابط ما قبل التنفيذ
-- ------------------------------------------------------------
-- 0أ) ضابط effective grantor — إلغاء فوري إن تعذر تحديد
--     المانح الفعلي بصورة موثوقة
DO $$
DECLARE
  is_super boolean;
  prof_owner oid;
  tick_owner oid;
  executor_oid oid;
BEGIN
  SELECT rolsuper INTO is_super
  FROM pg_roles WHERE rolname = current_user;

  SELECT relowner INTO prof_owner
  FROM pg_class
  WHERE relnamespace = 'public'::regnamespace AND relname = 'profiles';

  SELECT relowner INTO tick_owner
  FROM pg_class
  WHERE relnamespace = 'public'::regnamespace AND relname = 'support_tickets';

  SELECT oid INTO executor_oid
  FROM pg_roles WHERE rolname = current_user;

  IF prof_owner IS NULL OR tick_owner IS NULL THEN
    RAISE EXCEPTION 'STOP: جدول profiles أو support_tickets غير موجود — لا يمكن التنفيذ';
  END IF;

  IF NOT is_super AND (executor_oid <> prof_owner OR executor_oid <> tick_owner) THEN
    RAISE EXCEPTION 'STOP: المنفذ % ليس superuser ولا مالك الجدولين (profiles=% / support_tickets=%) — تعذر تحديد effective grantor بصورة موثوقة (منفذ يملك GRANT OPTION عبر عضوية = حالة غير محسومة) — توقف كامل بلا تخمين',
      current_user, pg_get_userbyid(prof_owner), pg_get_userbyid(tick_owner);
  END IF;

  RAISE NOTICE 'Grantor guard PASS: executor=% is_super=% expected_recorded_grantor=owner=%',
    current_user, is_super, pg_get_userbyid(prof_owner);
END $$;
-- ملاحظة (v26): استعلامات INTO أحادية الصف أعلاه لا يمكن أن
-- ترجع أكثر من صف — pg_roles.rolname و(pg_class.relnamespace,
-- relname) مفتاحان فريدان في الكتالوج.

-- 0أ-1) فحص مبكر (v31): أدوار anon وauthenticated موجودة ولا
--       تتجاوز RLS ولا تمتلك SUPERUSER. سياسات RLS لا تحمي من
--       دور يمتلك BYPASSRLS، وPreflight وحده لا يكفي لإثبات أن
--       الحالة سليمة لحظة التنفيذ. service_role غير مشمول عمداً:
--       دور مختلف في Supabase ولا يصح افتراض تطابق خصائصه مع
--       anon/authenticated.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM (VALUES ('anon'::name), ('authenticated'::name)) expected(role_name)
    LEFT JOIN pg_roles r
      ON r.rolname = expected.role_name
    WHERE r.oid IS NULL
       OR r.rolsuper IS DISTINCT FROM false
       OR r.rolbypassrls IS DISTINCT FROM false
  ) THEN
    RAISE EXCEPTION
      'PRECONDITION FAILED: anon/authenticated must exist and must have rolsuper=false and rolbypassrls=false — STOP for manual review';
  END IF;
END $$;

-- 0ب) ضابط السياسات — بأزواج (جدول، اسم) على الجدولين
--     المستهدفين حصراً + العدد الإجمالي ≤ 4 (v26) — وموسّع في
--     v30/v31: فحص سمات كل سياسة موجودة (command/roles/
--     permissive/USING/WITH CHECK) قبل أي حذف — v31: qual
--     وwith_check تُقرأ كنص أصلي من pg_policies (بلا
--     pg_get_expr)، وpermissive تُقارن نصياً بـ 'PERMISSIVE'.
--     profiles: profiles_select_own فقط
--     support_tickets: users_can_submit_new_tickets /
--       admins_can_read_tickets / admins_can_update_tickets
DO $$
DECLARE
  bad text;
  total int;
BEGIN
  FOR bad IN
    SELECT tablename || '.' || policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN ('profiles', 'support_tickets')
      AND NOT (
        (tablename = 'profiles'
         AND policyname = 'profiles_select_own')
        OR (tablename = 'support_tickets'
            AND policyname IN (
              'users_can_submit_new_tickets',
              'admins_can_read_tickets',
              'admins_can_update_tickets'))
      )
  LOOP
    RAISE EXCEPTION 'STOP: سياسة غير متوقعة % على الجدولين المستهدفين (باسم خارج القائمة أو على جدول غير متوقع) — مراجعة يدوية إلزامية قبل التنفيذ (لا حذف تلقائي لسياسات خارج القائمة المعروفة)', bad;
  END LOOP;

  SELECT count(*) INTO total
  FROM pg_policies
  WHERE schemaname = 'public'
    AND tablename IN ('profiles', 'support_tickets');

  IF total > 4 THEN
    RAISE EXCEPTION 'STOP: عدد السياسات على الجدولين المستهدفين (%) يتجاوز الحد المتوقع (4 حصراً بعد التنفيذ) — مراجعة يدوية إلزامية', total;
  END IF;

  -- (v30/v31) فحص السمات الكاملة لكل سياسة موجودة — فشل مغلق:
  -- أي سياسة موجودة بسمات لا تطابق التعريف المعتمد = توقف
  -- قبل أي حذف. (إنشاء أول: غياب سياسات الإدمن = طبيعي؛ وغياب
  -- users_can_submit_new_tickets رغم أن migration-02 منفَّذ
  -- لا يوقف هنا — يُعاد بناؤه — لكنه يستحق انتباهاً يدوياً.)
  FOR bad IN
    SELECT p.tablename || '.' || p.policyname
    FROM pg_policies p
    WHERE p.schemaname = 'public'
      AND p.tablename IN ('profiles', 'support_tickets')
      AND NOT (
        (
          p.tablename = 'profiles'
          AND p.policyname = 'profiles_select_own'
          AND p.cmd = 'SELECT'
          AND p.permissive = 'PERMISSIVE'
          AND p.roles @> ARRAY['authenticated'::name]
          AND cardinality(p.roles) = 1
          AND p.with_check IS NULL
          AND p.qual IS NOT NULL
          AND regexp_replace(
                regexp_replace(
                  lower(p.qual),
                  '[[:space:]]+', '', 'g'),
                '::(pg_catalog\.)?text', '', 'g')
              IN ('id=auth.uid()', '(id=auth.uid())')
        )
        OR (
          p.tablename = 'support_tickets'
          AND p.policyname = 'users_can_submit_new_tickets'
          AND p.cmd = 'INSERT'
          AND p.permissive = 'PERMISSIVE'
          AND p.roles @> ARRAY['anon'::name, 'authenticated'::name]
          AND cardinality(p.roles) = 2
          AND p.qual IS NULL
          AND p.with_check IS NOT NULL
          AND regexp_replace(
                regexp_replace(
                  lower(p.with_check),
                  '[[:space:]]+', '', 'g'),
                '::(pg_catalog\.)?text', '', 'g')
              IN ('status=''new''', '(status=''new'')')
        )
        OR (
          p.tablename = 'support_tickets'
          AND p.policyname = 'admins_can_read_tickets'
          AND p.cmd = 'SELECT'
          AND p.permissive = 'PERMISSIVE'
          AND p.roles @> ARRAY['authenticated'::name]
          AND cardinality(p.roles) = 1
          AND p.with_check IS NULL
          AND p.qual IS NOT NULL
          AND regexp_replace(
                regexp_replace(
                  lower(p.qual),
                  '[[:space:]]+', '', 'g'),
                '::(pg_catalog\.)?text', '', 'g')
              IN ('is_admin()', '(is_admin())',
                  'public.is_admin()', '(public.is_admin())')
        )
        OR (
          p.tablename = 'support_tickets'
          AND p.policyname = 'admins_can_update_tickets'
          AND p.cmd = 'UPDATE'
          AND p.permissive = 'PERMISSIVE'
          AND p.roles @> ARRAY['authenticated'::name]
          AND cardinality(p.roles) = 1
          AND p.qual IS NOT NULL
          AND p.with_check IS NOT NULL
          AND regexp_replace(
                regexp_replace(
                  lower(p.qual),
                  '[[:space:]]+', '', 'g'),
                '::(pg_catalog\.)?text', '', 'g')
              IN ('is_admin()', '(is_admin())',
                  'public.is_admin()', '(public.is_admin())')
          AND regexp_replace(
                regexp_replace(
                  lower(p.with_check),
                  '[[:space:]]+', '', 'g'),
                '::(pg_catalog\.)?text', '', 'g')
              IN ('is_admin()', '(is_admin())',
                  'public.is_admin()', '(public.is_admin())')
        )
      )
  LOOP
    RAISE EXCEPTION 'STOP (v30/v31): سياسة % على الجدولين المستهدفين بسمات (command/roles/permissive/USING/WITH CHECK) لا تطابق التعريف المعتمد — توقف قبل أي حذف — راجع استعلام تفاصيل السياسات في Preflight وأرسل النتائج للمراجعة اليدوية', bad;
  END LOOP;

  RAISE NOTICE 'Policy guard PASS: % policies on the two target tables, all within the allowed (table, name) pairs and matching approved attributes (v31)', total;
END $$;

-- 0ج) ضابط الـ overload — قبل CREATE OR REPLACE FUNCTION:
--     أي دالة باسم is_admin في public لا تطابق التوقيع المثبت
--     = إلغاء فوري
DO $$
DECLARE
  bad text;
BEGIN
  FOR bad IN
    SELECT 'is_admin(' || pg_get_function_identity_arguments(oid)
           || ') -> ' || pg_get_function_result(oid)
    FROM pg_proc
    WHERE proname = 'is_admin'
      AND pronamespace = 'public'::regnamespace
      AND NOT (pronargs = 0 AND prorettype = 'boolean'::regtype)
  LOOP
    RAISE EXCEPTION 'STOP: توجد دالة is_admin بتوقيع مختلف في المخطط public: % — مراجعة يدوية إلزامية قبل التنفيذ (لا إنشاء فوق overload)', bad;
  END LOOP;
END $$;

-- ------------------------------------------------------------
-- 0د) Assertions بنية الجدولين (v28/v30):
--     تُعاد إثباتها هنا داخل المعاملة. لا إنشاء أو تعديل أي
--     قيد — أي انحراف = إلغاء المعاملة (توقف، لا إصلاح
--     تلقائي). كل الجدولين مثبتان بـ regclass + relkind='r' +
--     relnamespace='public'، وقيود CHECK مثبتة بعمودها عبر
--     conkey (وليس بالاسم).
--     S1/S2/S3: support_tickets كما عُرِّفت في migration-02.
--     S4: profiles — تطابق تام (v30): الأعمدة الستة بالضبط
--       وبلا أعمدة إضافية (انظر S4 أدناه).
-- ------------------------------------------------------------

-- S1: أعمدة support_tickets الثمانية — الوجود والنوع و
--     NULL/NOT NULL ووجود DEFAULT — كما عُرِّفت في migration-02،
--     وبلا أعمدة إضافية، وبلا أعمدة identity/generated
DO $$
DECLARE
  tid oid;
  cnt int;
  bad text;
BEGIN
  SELECT c.oid INTO tid
  FROM pg_class c
  WHERE c.oid = 'public.support_tickets'::regclass
    AND c.relkind = 'r'
    AND c.relnamespace = 'public'::regnamespace;
  IF tid IS NULL THEN
    RAISE EXCEPTION 'STOP: public.support_tickets ليس جدولاً عادياً في المخطط public';
  END IF;

  FOR bad IN
    SELECT e.col
    FROM (VALUES
      ('id',          'uuid',        true,  true),
      ('kind',        'text',        true,  false),
      ('message',     'text',        true,  false),
      ('contact',     'text',        false, false),
      ('user_agent',  'text',        false, false),
      ('app_version', 'text',        false, false),
      ('status',      'text',        true,  true),
      ('created_at',  'timestamptz', true,  true)
    ) e(col, typ, must_be_not_null, must_have_default)
    LEFT JOIN pg_attribute a
      ON a.attrelid = tid
     AND a.attname = e.col
     AND a.attnum > 0
     AND NOT a.attisdropped
    WHERE a.attname IS NULL
       OR a.atttypid <> e.typ::regtype
       OR a.attnotnull <> e.must_be_not_null
       OR a.atthasdef <> e.must_have_default
       OR a.attidentity <> ''
       OR a.attgenerated <> ''
  LOOP
    RAISE EXCEPTION 'ASSERTION FAILED (بنية support_tickets): عمود بخاصية غير مطابقة لتعريف migration-02 (الاسم/النوع/NULL-NOT NULL/وجود DEFAULT/identity/generated): %', bad;
  END LOOP;

  SELECT count(*) INTO cnt
  FROM pg_attribute
  WHERE attrelid = tid AND attnum > 0 AND NOT attisdropped;
  IF cnt <> 8 THEN
    RAISE EXCEPTION 'ASSERTION FAILED (بنية support_tickets): عدد الأعمدة = % والمتوقع 8 بالضبط (أعمدة إضافية أو ناقصة) — مراجعة يدوية', cnt;
  END IF;

  RAISE NOTICE 'Schema guard S1 PASS: support_tickets has exactly the 8 expected columns with expected types/nullability/defaults';
END $$;

-- S2: قيم DEFAULT الثلاث المفروضة — مقارنة مطبَّعة بمساواة
--     كاملة ضد قائمة بيضاء (بلا LIKE): id → gen_random_uuid()،
--     status → 'new'، created_at → now()
--     ⚠️ (v31) pg_get_expr هنا صحيحة الاستخدام (pg_node_tree
--     في pg_attrdef.adbin) — لا تُمس.
DO $$
DECLARE
  tid oid;
  d_raw text;
  d_norm text;
BEGIN
  SELECT c.oid INTO tid
  FROM pg_class c
  WHERE c.oid = 'public.support_tickets'::regclass
    AND c.relkind = 'r'
    AND c.relnamespace = 'public'::regnamespace;

  SELECT pg_get_expr(ad.adbin, ad.adrelid) INTO d_raw
  FROM pg_attrdef ad
  WHERE ad.adrelid = tid
    AND ad.adnum = (SELECT attnum FROM pg_attribute
                    WHERE attrelid = tid AND attname = 'id');
  IF d_raw IS NULL THEN
    RAISE EXCEPTION 'ASSERTION FAILED (بنية support_tickets): DEFAULT لعمود id مفقود';
  END IF;
  d_norm := regexp_replace(
              regexp_replace(
                regexp_replace(
                  lower(d_raw),
                  '[[:space:]]+', '', 'g'),
                '::(pg_catalog\.)?text(\[\])?', '', 'g'),
              ';+$', '');
  IF d_norm NOT IN ('gen_random_uuid()', '(gen_random_uuid())',
                    'gen_random_uuid()::uuid') THEN
    RAISE EXCEPTION 'ASSERTION FAILED (بنية support_tickets): DEFAULT لعمود id غير مطابق للمتوقع gen_random_uuid(). الفعلي: % (المطبَّع: %) — توقف للمراجعة اليدوية',
      d_raw, d_norm;
  END IF;

  SELECT pg_get_expr(ad.adbin, ad.adrelid) INTO d_raw
  FROM pg_attrdef ad
  WHERE ad.adrelid = tid
    AND ad.adnum = (SELECT attnum FROM pg_attribute
                    WHERE attrelid = tid AND attname = 'status');
  IF d_raw IS NULL THEN
    RAISE EXCEPTION 'ASSERTION FAILED (بنية support_tickets): DEFAULT لعمود status مفقود';
  END IF;
  d_norm := regexp_replace(
              regexp_replace(
                regexp_replace(
                  lower(d_raw),
                  '[[:space:]]+', '', 'g'),
                '::(pg_catalog\.)?text(\[\])?', '', 'g'),
              ';+$', '');
  IF d_norm NOT IN ('''new''', '(''new'')') THEN
    RAISE EXCEPTION 'ASSERTION FAILED (بنية support_tickets): DEFAULT لعمود status غير مطابق للمتوقع ''new''. الفعلي: % (المطبَّع: %) — توقف للمراجعة اليدوية',
      d_raw, d_norm;
  END IF;

  SELECT pg_get_expr(ad.adbin, ad.adrelid) INTO d_raw
  FROM pg_attrdef ad
  WHERE ad.adrelid = tid
    AND ad.adnum = (SELECT attnum FROM pg_attribute
                    WHERE attrelid = tid AND attname = 'created_at');
  IF d_raw IS NULL THEN
    RAISE EXCEPTION 'ASSERTION FAILED (بنية support_tickets): DEFAULT لعمود created_at مفقود';
  END IF;
  d_norm := regexp_replace(
              regexp_replace(
                regexp_replace(
                  lower(d_raw),
                  '[[:space:]]+', '', 'g'),
                '::(pg_catalog\.)?text(\[\])?', '', 'g'),
              ';+$', '');
  IF d_norm NOT IN ('now()', '(now())') THEN
    RAISE EXCEPTION 'ASSERTION FAILED (بنية support_tickets): DEFAULT لعمود created_at غير مطابق للمتوقع now(). الفعلي: % (المطبَّع: %) — توقف للمراجعة اليدوية',
      d_raw, d_norm;
  END IF;

  RAISE NOTICE 'Schema guard S2 PASS: defaults for id/status/created_at match expected';
END $$;

-- S3: قيود support_tickets كما عُرِّفت في migration-02:
--     PK واحد على id + قيود CHECK الثلاثة، مثبتة بعمودها عبر
--     conkey ومُفعَّلة (convalidated = true) وتعريفاتها مطابقة
--     بقوائم بيضاء مغلقة — لا قيود CHECK أخرى (المجموع 3 بالضبط)
--     ⚠️ (v31) pg_get_constraintdef هنا صحيحة الاستخدام — لا تُمس.
--     ⚠️ (v32) قائمة بيضاء message وسّعت صيغة أقواس واحدة
--     (اختلاف أشكال الأقواس في pg_get_constraintdef) — القيد
--     المنطقي نفسه، ولا توسيع إلى تعبيرات مختلفة منطقياً.
DO $$
DECLARE
  tid oid;
  k_attnum smallint;
  m_attnum smallint;
  s_attnum smallint;
  i_attnum smallint;
  cnt int;
  def_raw text;
  def_norm text;
BEGIN
  SELECT c.oid INTO tid
  FROM pg_class c
  WHERE c.oid = 'public.support_tickets'::regclass
    AND c.relkind = 'r'
    AND c.relnamespace = 'public'::regnamespace;

  SELECT attnum INTO k_attnum FROM pg_attribute
  WHERE attrelid = tid AND attname = 'kind'
    AND attnum > 0 AND NOT attisdropped;
  SELECT attnum INTO m_attnum FROM pg_attribute
  WHERE attrelid = tid AND attname = 'message'
    AND attnum > 0 AND NOT attisdropped;
  SELECT attnum INTO s_attnum FROM pg_attribute
  WHERE attrelid = tid AND attname = 'status'
    AND attnum > 0 AND NOT attisdropped;
  SELECT attnum INTO i_attnum FROM pg_attribute
  WHERE attrelid = tid AND attname = 'id'
    AND attnum > 0 AND NOT attisdropped;

  IF k_attnum IS NULL OR m_attnum IS NULL OR s_attnum IS NULL
     OR i_attnum IS NULL THEN
    RAISE EXCEPTION 'ASSERTION FAILED (بنية support_tickets): أعمدة kind/message/status/id مطلوبة لفحص القيود وغير موجودة';
  END IF;

  -- S3-a: PK واحد بالضبط على id
  SELECT count(*) INTO cnt
  FROM pg_constraint
  WHERE conrelid = tid AND contype = 'p' AND conkey = ARRAY[i_attnum];
  IF cnt <> 1 THEN
    RAISE EXCEPTION 'ASSERTION FAILED (بنية support_tickets): PRIMARY KEY على id = % والمتوقع 1 بالضبط (كما عُرِّف في migration-02)', cnt;
  END IF;

  -- S3-b: لا قيود CHECK أخرى غير الثلاثة المتوقعة
  SELECT count(*) INTO cnt
  FROM pg_constraint
  WHERE conrelid = tid AND contype = 'c';
  IF cnt <> 3 THEN
    RAISE EXCEPTION 'ASSERTION FAILED (بنية support_tickets): عدد قيود CHECK = % والمتوقع 3 بالضبط (kind/message/status كما عُرِّفت في migration-02) — مراجعة يدوية', cnt;
  END IF;

  -- S3-c: قيد kind — واحد بالضبط على العمود kind وحده، مُفعَّل
  SELECT count(*) INTO cnt
  FROM pg_constraint
  WHERE conrelid = tid AND contype = 'c'
    AND convalidated = true AND conkey = ARRAY[k_attnum];
  IF cnt <> 1 THEN
    RAISE EXCEPTION 'ASSERTION FAILED (بنية support_tickets): قيد CHECK على العمود kind (وحده، مُفعَّل convalidated) = % والمتوقع 1 بالضبط', cnt;
  END IF;
  SELECT pg_get_constraintdef(o.oid) INTO def_raw
  FROM pg_constraint o
  WHERE o.conrelid = tid AND o.contype = 'c' AND o.conkey = ARRAY[k_attnum];
  def_norm := regexp_replace(
                regexp_replace(
                  regexp_replace(
                    lower(def_raw),
                    '[[:space:]]+', '', 'g'),
                  '::(pg_catalog\.)?text(\[\])?', '', 'g'),
                ';+$', '');
  IF def_norm NOT IN (
    'check(kind=any(array[''bug'',''idea'']))',
    'check((kind)=any(array[''bug'',''idea'']))',
    'check(kind=any((array[''bug'',''idea''])))',
    'check((kind=any(array[''bug'',''idea''])))',
    'check((kind)=any((array[''bug'',''idea''])))',
    'check(kind=''bug''orkind=''idea'')',
    'check((kind=''bug''orkind=''idea''))'
  ) THEN
    RAISE EXCEPTION 'ASSERTION FAILED (بنية support_tickets): تعريف قيد kind غير مطابق للمتوقع (kind IN (''bug'',''idea'')). الفعلي: % (المطبَّع: %) — توقف للمراجعة اليدوية (بلا أي تعديل للقيد)',
      def_raw, def_norm;
  END IF;

  -- S3-d: قيد message — واحد بالضبط على العمود message وحده، مُفعَّل
  --       (v32: قائمة بيضاء موسّعة بصيغة الأقواس الإضافية —
  --       التعبير المنطقي نفسه — محفوظة في v33–v36)
  SELECT count(*) INTO cnt
  FROM pg_constraint
  WHERE conrelid = tid AND contype = 'c'
    AND convalidated = true AND conkey = ARRAY[m_attnum];
  IF cnt <> 1 THEN
    RAISE EXCEPTION 'ASSERTION FAILED (بنية support_tickets): قيد CHECK على العمود message (وحده، مُفعَّل convalidated) = % والمتوقع 1 بالضبط', cnt;
  END IF;
  SELECT pg_get_constraintdef(o.oid) INTO def_raw
  FROM pg_constraint o
  WHERE o.conrelid = tid AND o.contype = 'c' AND o.conkey = ARRAY[m_attnum];
  def_norm := regexp_replace(
                regexp_replace(
                  regexp_replace(
                    lower(def_raw),
                    '[[:space:]]+', '', 'g'),
                  '::(pg_catalog\.)?text(\[\])?', '', 'g'),
                ';+$', '');
  IF def_norm NOT IN (
    'check(char_length(message)>=5andchar_length(message)<=2000)',
    'check((char_length(message)>=5andchar_length(message)<=2000))',
    'check((char_length(message)>=5)and(char_length(message)<=2000))'
  ) THEN
    RAISE EXCEPTION 'ASSERTION FAILED (بنية support_tickets): تعريف قيد message غير مطابق للمتوقع (char_length BETWEEN 5 AND 2000). الفعلي: % (المطبَّع: %) — توقف للمراجعة اليدوية (بلا أي تعديل للقيد)',
      def_raw, def_norm;
  END IF;

  -- S3-e: قيد status — واحد بالضبط على العمود status وحده، مُفعَّل
  SELECT count(*) INTO cnt
  FROM pg_constraint
  WHERE conrelid = tid AND contype = 'c'
    AND convalidated = true AND conkey = ARRAY[s_attnum];
  IF cnt <> 1 THEN
    RAISE EXCEPTION 'ASSERTION FAILED (بنية support_tickets): قيد CHECK على العمود status (وحده، مُفعَّل convalidated) = % والمتوقع 1 بالضبط', cnt;
  END IF;
  SELECT pg_get_constraintdef(o.oid) INTO def_raw
  FROM pg_constraint o
  WHERE o.conrelid = tid AND o.contype = 'c' AND o.conkey = ARRAY[s_attnum];
  def_norm := regexp_replace(
                regexp_replace(
                  regexp_replace(
                    lower(def_raw),
                    '[[:space:]]+', '', 'g'),
                  '::(pg_catalog\.)?text(\[\])?', '', 'g'),
                ';+$', '');
  IF def_norm NOT IN (
    'check(status=any(array[''new'',''in_review'',''resolved'']))',
    'check((status)=any(array[''new'',''in_review'',''resolved'']))',
    'check(status=any((array[''new'',''in_review'',''resolved''])))',
    'check((status=any(array[''new'',''in_review'',''resolved''])))',
    'check((status)=any((array[''new'',''in_review'',''resolved''])))',
    'check(status=''new''orstatus=''in_review''orstatus=''resolved'')',
    'check((status=''new''orstatus=''in_review''orstatus=''resolved''))'
  ) THEN
    RAISE EXCEPTION 'ASSERTION FAILED (بنية support_tickets): تعريف قيد status غير مطابق للمتوقع (status IN (''new'',''in_review'',''resolved'')). الفعلي: % (المطبَّع: %) — توقف للمراجعة اليدوية (بلا أي تعديل للقيد)',
      def_raw, def_norm;
  END IF;

  RAISE NOTICE 'Schema guard S3 PASS: PK on id + exactly the 3 expected CHECK constraints (kind/message/status), validated, column-pinned';
END $$;

-- S4: profiles — تطابق تام موثق (v30 — السلوك بلا تغيير):
--     الفحص يشترط الأعمدة الستة المعروفة بالضبط (id, role,
--     created_at, updated_at, department, display_name) وبلا
--     أعمدة إضافية ولا ناقصة — أي عمود إضافي أو ناقص = إلغاء
--     المعاملة (توقف، لا تعديل تلقائي). السبب: ملف إنشاء
--     profiles غير موجود في المستودع، فما وراء هذا الحد لا
--     تُدَّعى أنواع/قيود غير مؤكدة من المصدر. الاستثناء
--     التصميمي الوحيد المؤكد بالاستخدام: id = uuid NOT NULL —
--     يشترطه جسم is_admin وسياسات id = auth.uid()
DO $$
DECLARE
  prid oid;
  cnt int;
  bad text;
BEGIN
  SELECT c.oid INTO prid
  FROM pg_class c
  WHERE c.oid = 'public.profiles'::regclass
    AND c.relkind = 'r'
    AND c.relnamespace = 'public'::regnamespace;
  IF prid IS NULL THEN
    RAISE EXCEPTION 'STOP: public.profiles ليس جدولاً عادياً في المخطط public';
  END IF;

  FOR bad IN
    SELECT e.col
    FROM (VALUES ('id'), ('role'), ('created_at'),
                 ('updated_at'), ('department'), ('display_name')) e(col)
    LEFT JOIN pg_attribute a
      ON a.attrelid = prid
     AND a.attname = e.col
     AND a.attnum > 0
     AND NOT a.attisdropped
    WHERE a.attname IS NULL
  LOOP
    RAISE EXCEPTION 'ASSERTION FAILED (بنية profiles): عمود متوقع مفقود: %', bad;
  END LOOP;

  IF NOT EXISTS (
    SELECT 1 FROM pg_attribute
    WHERE attrelid = prid
      AND attname = 'id'
      AND attnum > 0
      AND NOT attisdropped
      AND atttypid = 'uuid'::regtype
      AND attnotnull = true
  ) THEN
    RAISE EXCEPTION 'ASSERTION FAILED (بنية profiles): العمود id ليس uuid NOT NULL كما يتطلب التصميم (id = auth.uid() في السياسات و is_admin) — راجع البنية الفعلية';
  END IF;

  SELECT count(*) INTO cnt
  FROM pg_attribute
  WHERE attrelid = prid AND attnum > 0 AND NOT attisdropped;
  IF cnt <> 6 THEN
    RAISE EXCEPTION 'ASSERTION FAILED (بنية profiles): عدد الأعمدة = % والمتوقع 6 بالضبط (تطابق تام v30: بلا أعمدة إضافية أو ناقصة) — مراجعة يدوية (الأنواع/القيود الإضافية لـ profiles غير مثبتة من مصدر محلي: ملف الإنشاء غير موجود في المستودع)', cnt;
  END IF;

  RAISE NOTICE 'Schema guard S4 PASS: profiles matches exactly the 6 expected columns; id is uuid NOT NULL; role present';
END $$;

-- ------------------------------------------------------------
-- 1) profiles: تفعيل RLS + تنظيف السياسات ثم الحد الأدنى الآمن
-- ------------------------------------------------------------
-- 1أ) تفعيل RLS صريح داخل المقرر (idempotent)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- 1ب) حذف السياسات المعروفة القائمة على profiles حصراً
--     (بعد ضابط 0ب الموسّع فلا يبقى سواها — وبلا سياسات خارج
--     الجدولين وبلا CASCADE)
DO $$
DECLARE
  p record;
BEGIN
  FOR p IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'profiles'
  LOOP
    RAISE NOTICE 'Removing existing policy on profiles: %', p.policyname;
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.profiles', p.policyname);
  END LOOP;
END $$;

-- 1ج) سياسة القراءة الوحيدة: المصادق يقرأ صفه فقط
DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
CREATE POLICY "profiles_select_own"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (id = auth.uid());

-- ❌ لا سياسة INSERT ولا UPDATE ولا DELETE لأي دور — صف الإدمن يدوي من SQL Editor
-- ❌ لا يستطيع أي مستخدم إنشاء أو تعديل صف profiles بنفسه —
--    بلا سياسات كتابة، وبلا صلاحيات INSERT/UPDATE/DELETE

-- 1د) الصلاحيات بالترتيب الآمن: سحب (بما فيهم PUBLIC) ← تنظيف أعمدة ← منح
-- ⚠️ قواعد REVOKE: هذه السحوبات تسحب المنح التي يستطيع المنفذ
-- سحبها وفق هوية المانح الفعلية — منحات من مانحين آخرين قد تبقى —
-- والبقايا ترصدها Assertions G3/H3 وتُبطل المعاملة.
REVOKE ALL ON TABLE public.profiles FROM authenticated;
REVOKE ALL ON TABLE public.profiles FROM anon;
REVOKE ALL ON TABLE public.profiles FROM PUBLIC;

-- تنظيف أعمدة profiles — المصدر: pg_attribute.attacl مع
-- aclexplode() (المصدر الكامل) — بفرع مخصص للكلمة المحجوزة
-- PUBLIC (حرفياً بلا اقتباس) وبصياغة العمود الرسمية:
--   REVOKE ALL ( column_name ) ON [ TABLE ] table_name FROM ...
-- ⚠️ يستهدف anon وauthenticated وPUBLIC حصراً — صفوف المالك
-- مستثناة وصلاحيات أي دور آخر (بما فيهم service_role) تُترك —
-- بلا CASCADE ولا تغيير ملكية. وإن وُجد صف ACL لـ service_role
-- فسيوقف G1/H3 لاحقاً في المعاملة (قرار يدوي) — لا استثناء
-- تلقائي ولا سحب تلقائي.
DO $$
DECLARE
  c record;
BEGIN
  FOR c IN
    SELECT DISTINCT
      c2.relname AS table_name,
      att.attname AS column_name,
      CASE WHEN a.grantee = 0 THEN 'PUBLIC' ELSE a.grantee::regrole::text END AS grantee
    FROM pg_class c2
    JOIN pg_attribute att ON att.attrelid = c2.oid AND att.attacl IS NOT NULL
    CROSS JOIN LATERAL aclexplode(att.attacl) a
    WHERE c2.relnamespace = 'public'::regnamespace
      AND c2.relname = 'profiles'
      AND (CASE WHEN a.grantee = 0 THEN 'PUBLIC' ELSE a.grantee::regrole::text END)
            IN ('anon', 'authenticated', 'PUBLIC')
  LOOP
    RAISE NOTICE 'Revoking column privilege on profiles.% from %',
      c.column_name, c.grantee;
    IF c.grantee = 'PUBLIC' THEN
      EXECUTE format(
        'REVOKE ALL (%I) ON TABLE public.%I FROM PUBLIC',
        c.column_name, c.table_name
      );
    ELSE
      EXECUTE format(
        'REVOKE ALL (%I) ON TABLE public.%I FROM %I',
        c.column_name, c.table_name, c.grantee
      );
    END IF;
  END LOOP;
END $$;

-- المنحة النهائية الوحيدة (بعد التنظيف — لا تُمس بالأقسام التالية)
GRANT SELECT ON TABLE public.profiles TO authenticated;

-- ------------------------------------------------------------
-- 2) is_admin(): SECURITY DEFINER + search_path مقفل + EXECUTE مقفل
--    (التوقيع المثبت: () RETURNS boolean)
--    ⚠️ جسم الدالة أدناه هو المرجع الحرفي لمقارنة Assertion C7
--    — أي تعديل هنا يستلزم تحديث المرجع هناك.
-- ------------------------------------------------------------
-- 2أ) فحص مبكر (v30): وجود الدالة الحالية وتوقيعها ومالكها —
--     قبل CREATE OR REPLACE. القاعدة الصحيحة في PostgreSQL:
--     استبدال دالة قائمة يتطلب أن يكون المنفذ مالكها (أو
--     superuser)؛ وإن كانت الدالة غير موجودة فالإنشاء الأول
--     يتطلب صلاحية CREATE على المخطط ويصبح المنفذ مالكاً لها —
--     ويبقى خاضعاً لضابط المالك بعد الإنشاء وAssertion E
--     (تجاوز RLS) وتُلغى المعاملة عند الفشل. (0ج أعلاه يغطي
--     الـ overload قبل هذا الفحص).
DO $$
DECLARE
  is_super boolean;
  f_owner oid;
BEGIN
  SELECT rolsuper INTO is_super
  FROM pg_roles WHERE rolname = current_user;

  SELECT proowner INTO f_owner
  FROM pg_proc
  WHERE proname = 'is_admin'
    AND pronamespace = 'public'::regnamespace
    AND pronargs = 0
    AND prorettype = 'boolean'::regtype;

  IF f_owner IS NOT NULL THEN
    IF NOT is_super
       AND (SELECT oid FROM pg_roles WHERE rolname = current_user) <> f_owner THEN
      RAISE EXCEPTION 'STOP (فحص مبكر v30): المنفذ % ليس superuser ولا مالك الدالة public.is_admin() القائمة (المالك %) — استبدال الدالة يتطلب ملكيتها أو superuser وفق قاعدة PostgreSQL — توقف قبل CREATE OR REPLACE',
        current_user, pg_get_userbyid(f_owner);
    END IF;
    RAISE NOTICE 'Pre-CREATE check PASS (v30): الدالة موجودة بالتوقيع المثبت والمنفذ % مالكها (أو superuser)', current_user;
  ELSE
    IF NOT has_schema_privilege(current_user, 'public', 'CREATE') THEN
      RAISE EXCEPTION 'STOP (فحص مبكر v30): الدالة غير موجودة (إنشاء أول) والمنفذ % لا يملك صلاحية CREATE على المخطط public — سيُرفض الإنشاء لاحقاً — توقف مبكر بصورة آمنة',
        current_user;
    END IF;
    RAISE NOTICE 'Pre-CREATE check (v30): إنشاء أول — الدالة غير موجودة؛ المنفذ % يملك CREATE على المخطط public وسيمتلك الدالة — يبقى خاضعاً لضابط المالك بعد الإنشاء وAssertion E (تجاوز RLS) وتُلغى المعاملة عند الفشل',
      current_user;
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'admin'
  );
$$;

-- 🔒 ضابط effective grantor للدالة بعد CREATE (v30: طبقة دفاع
-- ثانية بعد الفحص المبكر 2أ): CREATE OR REPLACE يحفظ المالك
-- القديم والـ ACL القديمة — إن لم يكن المنفذ superuser فيجب أن
-- يكون مالك الدالة وإلا تعذر تحديد المانح الفعلي
-- (v26: SELECT INTO أحادي — التوقيع المثبت فريد بضمان قيد
-- التفرد (proname, pronamespace, proargtypes) في pg_proc)
DO $$
DECLARE
  is_super boolean;
  f_owner oid;
BEGIN
  SELECT rolsuper INTO is_super
  FROM pg_roles WHERE rolname = current_user;

  SELECT proowner INTO f_owner
  FROM pg_proc
  WHERE proname = 'is_admin'
    AND pronamespace = 'public'::regnamespace
    AND pronargs = 0
    AND prorettype = 'boolean'::regtype;

  IF NOT is_super
     AND (SELECT oid FROM pg_roles WHERE rolname = current_user) <> f_owner THEN
    RAISE EXCEPTION 'STOP: المنفذ % ليس superuser ولا مالك الدالة public.is_admin() (المالك %) — تعذر تحديد effective grantor للدالة — توقف كامل',
      current_user, pg_get_userbyid(f_owner);
  END IF;
END $$;

-- ⚠️ CREATE OR REPLACE يحفظ الـ ACL القديمة للدالة — سحب كامل
-- ثم مسح شامل لأي منح متبقية لدور غير authenticated وغير المالك.
-- (لا DROP/CREATE لتفادي اعتمادات السياسات؛ لا GRANT للمالك —
-- الاستثناء من السحب كافٍ والملكية قائمة بذاتها)

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.is_admin() FROM anon;
REVOKE ALL ON FUNCTION public.is_admin() FROM authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

-- المسح الشامل: EXECUTE من كل grantee آخر غير authenticated
-- وغير مالك الدالة — المالك مستثنى صراحةً بـ proowner
DO $$
DECLARE
  a record;
  r text;
BEGIN
  FOR a IN
    SELECT grantee
    FROM pg_proc p, LATERAL aclexplode(p.proacl)
    WHERE p.proname = 'is_admin'
      AND p.pronamespace = 'public'::regnamespace
      AND p.pronargs = 0
      AND p.prorettype = 'boolean'::regtype
      AND grantee <> 0
      AND grantee <> p.proowner          -- ⚠️ استثناء المالك من السحب
  LOOP
    r := a.grantee::regrole::text;
    IF r <> 'authenticated' THEN
      RAISE NOTICE 'Revoking EXECUTE on is_admin() from %', r;
      EXECUTE format('REVOKE ALL ON FUNCTION public.is_admin() FROM %I', r);
    END IF;
  END LOOP;
END $$;

-- ------------------------------------------------------------
-- 3) support_tickets: تفعيل RLS + تنظيف السياسات القديمة
-- ------------------------------------------------------------
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  p record;
BEGIN
  FOR p IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'support_tickets'
  LOOP
    RAISE NOTICE 'Removing policy on support_tickets for rebuild: %', p.policyname;
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.support_tickets', p.policyname);
  END LOOP;
END $$;

DROP POLICY IF EXISTS "users_can_submit_new_tickets" ON public.support_tickets;
CREATE POLICY "users_can_submit_new_tickets"
  ON public.support_tickets
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (status = 'new');

-- ------------------------------------------------------------
-- 4) support_tickets: الصلاحيات النهائية (منح عمودية كلها للكتابة)
-- ------------------------------------------------------------
REVOKE ALL ON TABLE public.support_tickets FROM authenticated;
REVOKE ALL ON TABLE public.support_tickets FROM anon;
REVOKE ALL ON TABLE public.support_tickets FROM PUBLIC;

DO $$
DECLARE
  c record;
BEGIN
  FOR c IN
    SELECT DISTINCT
      c2.relname AS table_name,
      att.attname AS column_name,
      CASE WHEN a.grantee = 0 THEN 'PUBLIC' ELSE a.grantee::regrole::text END AS grantee
    FROM pg_class c2
    JOIN pg_attribute att ON att.attrelid = c2.oid AND att.attacl IS NOT NULL
    CROSS JOIN LATERAL aclexplode(att.attacl) a
    WHERE c2.relnamespace = 'public'::regnamespace
      AND c2.relname = 'support_tickets'
      AND (CASE WHEN a.grantee = 0 THEN 'PUBLIC' ELSE a.grantee::regrole::text END)
            IN ('anon', 'authenticated', 'PUBLIC')
  LOOP
    RAISE NOTICE 'Revoking column privilege on support_tickets.% from %',
      c.column_name, c.grantee;
    IF c.grantee = 'PUBLIC' THEN
      EXECUTE format(
        'REVOKE ALL (%I) ON TABLE public.%I FROM PUBLIC',
        c.column_name, c.table_name
      );
    ELSE
      EXECUTE format(
        'REVOKE ALL (%I) ON TABLE public.%I FROM %I',
        c.column_name, c.table_name, c.grantee
      );
    END IF;
  END LOOP;
END $$;

-- 4أ-3) إعادة منح محددة (بعد كل التنظيف) — الكتابة عمودية بالكامل
--       وبلا GRANT OPTION. المانح المسجل لكل منحة = مالك الجدول
--       وفق القاعدة الموثقة — وترصده الـ Assertions وترفض كل
--       مانح آخر:
GRANT INSERT (kind, message, contact, user_agent, app_version)
  ON public.support_tickets TO anon;
GRANT INSERT (kind, message, contact, user_agent, app_version)
  ON public.support_tickets TO authenticated;
GRANT SELECT ON TABLE public.support_tickets TO authenticated;
GRANT UPDATE (status) ON TABLE public.support_tickets TO authenticated;

-- ❌ لا GRANT DELETE ولا سياسة DELETE

-- 4ب) سياسات الإدمن — الوحيدة للقراءة/التحديث بعد التنظيف
DROP POLICY IF EXISTS "admins_can_read_tickets" ON public.support_tickets;
CREATE POLICY "admins_can_read_tickets"
  ON public.support_tickets
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "admins_can_update_tickets" ON public.support_tickets;
CREATE POLICY "admins_can_update_tickets"
  ON public.support_tickets
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ------------------------------------------------------------
-- 5) تحقق نهائي — Assertions تنفيذية + استعلامات عرض معلوماتية
-- ------------------------------------------------------------
-- 5أ) ⚠️ ASSERTIONS تنفيذية — كل فشل يرفع EXCEPTION فتُلغى
--     المعاملة تلقائياً ولا يصل التنفيذ إلى COMMIT.
--     ⚠️ حدود الضمان (v27): نجاح الـ Assertions يثبت الشروط
--     التي تفحصها فقط — على الجدولين المستهدفين — وفي لحظة
--     تنفيذ المعاملة. لا يثبت: بقية جداول public، إعدادات
--     Auth أو Dashboard، الصلاحيات المستقبلية (DEFAULT
--     PRIVILEGES)، سلوك التطبيق، أو حالة ما بعد المعاملة.
--     (v28) فحوص grantor تتطلب المانح = مالك الكائن حصراً.
--     (v31) فحوص السياسات (B) تقرأ qual وwith_check كنص أصلي
--     من pg_policies وتقارن permissive نصياً بـ 'PERMISSIVE'.
--     (v32/v33) L وM وN إضافية (فحص صلاحيات الـ schema والدالة
--     auth.uid() — بلا GRANT تلقائي).

-- A) RLS مفعّل على الجدولين
DO $$
BEGIN
  IF (SELECT count(*) FROM pg_tables
      WHERE schemaname = 'public'
        AND tablename IN ('profiles', 'support_tickets')
        AND rowsecurity = true) <> 2 THEN
    RAISE EXCEPTION 'ASSERTION FAILED: RLS غير مفعّل على الجدولين كما يجب';
  END IF;
END $$;

-- B) السياسات النهائية: التوزيع + الأوامر + الأدوار + USING و
--    WITH CHECK — بمقارنة دقيقة بقائمة بيضاء (بلا LIKE) —
--    أي انحراف = إيقاف برسالة تعرض الصيغة الفعلية والمطبَّعة.
--    (v31) qual وwith_check أعمدة text في pg_policies — تُقرأ
--    من rec مباشرة (بلا pg_get_expr)، وpermissive تُقارن نصياً.
DO $$
DECLARE
  total int;
  expr_norm text;
  expr_raw text;
  rec record;
BEGIN
  -- B1: الإجمالي 4 بالضبط على الجدولين
  SELECT count(*) INTO total
  FROM pg_policies
  WHERE schemaname = 'public'
    AND tablename IN ('profiles', 'support_tickets');
  IF total <> 4 THEN
    RAISE EXCEPTION 'ASSERTION FAILED: عدد السياسات على الجدولين = % والمتوقع 4 بالضبط', total;
  END IF;

  -- B2: لا أي زوج (جدول، سياسة) خارج القائمة المسموحة لكل جدول
  IF EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN ('profiles', 'support_tickets')
      AND NOT (
        (tablename = 'profiles'
         AND policyname = 'profiles_select_own')
        OR (tablename = 'support_tickets'
            AND policyname IN (
              'users_can_submit_new_tickets',
              'admins_can_read_tickets',
              'admins_can_update_tickets'))
      )
  ) THEN
    RAISE EXCEPTION 'ASSERTION FAILED: سياسة باسم أو على جدول خارج القائمة المتوقعة';
  END IF;

  -- B3: profiles_select_own على profiles
  --     SELECT / {authenticated} / PERMISSIVE / USING (id = auth.uid()) / WITH CHECK = NULL
  IF (SELECT count(*) FROM pg_policies p
      WHERE p.schemaname = 'public'
        AND p.tablename = 'profiles'
        AND p.policyname = 'profiles_select_own') <> 1 THEN
    RAISE EXCEPTION 'ASSERTION FAILED: policy profiles_select_own على profiles غير موجودة أو مكررة';
  END IF;
  SELECT * INTO rec FROM pg_policies p
  WHERE p.schemaname = 'public' AND p.tablename = 'profiles'
    AND p.policyname = 'profiles_select_own';
  IF rec.cmd <> 'SELECT'
     OR NOT (rec.roles @> ARRAY['authenticated'::name]
             AND cardinality(rec.roles) = 1)
     OR rec.permissive <> 'PERMISSIVE' THEN
    RAISE EXCEPTION 'ASSERTION FAILED: policy profiles_select_own — cmd=% roles=% permissive=% والمتوقع SELECT/{authenticated}/PERMISSIVE',
      rec.cmd, rec.roles, rec.permissive;
  END IF;
  IF rec.with_check IS NOT NULL THEN
    RAISE EXCEPTION 'ASSERTION FAILED: policy profiles_select_own — WITH CHECK يجب أن يكون NULL';
  END IF;
  IF rec.qual IS NULL THEN
    RAISE EXCEPTION 'ASSERTION FAILED: policy profiles_select_own — USING مفقود';
  END IF;
  expr_raw := coalesce(rec.qual, 'NULL');
  expr_norm := regexp_replace(
                 regexp_replace(
                   lower(rec.qual),
                   '[[:space:]]+', '', 'g'),
                 '::(pg_catalog\.)?text', '', 'g');
  IF expr_norm NOT IN ('id=auth.uid()', '(id=auth.uid())') THEN
    RAISE EXCEPTION 'ASSERTION FAILED: policy profiles_select_own — USING غير مطابق للتعريف المقصود id = auth.uid(). الصيغة الفعلية: % (المطبَّعة: %) — توقف للمراجعة اليدوية',
      expr_raw, expr_norm;
  END IF;

  -- B4: users_can_submit_new_tickets على support_tickets
  --     INSERT / {anon, authenticated} / PERMISSIVE / USING = NULL / WITH CHECK (status = 'new')
  IF (SELECT count(*) FROM pg_policies p
      WHERE p.schemaname = 'public'
        AND p.tablename = 'support_tickets'
        AND p.policyname = 'users_can_submit_new_tickets') <> 1 THEN
    RAISE EXCEPTION 'ASSERTION FAILED: policy users_can_submit_new_tickets على support_tickets غير موجودة أو مكررة';
  END IF;
  SELECT * INTO rec FROM pg_policies p
  WHERE p.schemaname = 'public' AND p.tablename = 'support_tickets'
    AND p.policyname = 'users_can_submit_new_tickets';
  IF rec.cmd <> 'INSERT'
     OR NOT (rec.roles @> ARRAY['anon'::name, 'authenticated'::name]
             AND cardinality(rec.roles) = 2)
     OR rec.permissive <> 'PERMISSIVE' THEN
    RAISE EXCEPTION 'ASSERTION FAILED: policy users_can_submit_new_tickets — cmd=% roles=% permissive=% والمتوقع INSERT/{anon,authenticated}/PERMISSIVE',
      rec.cmd, rec.roles, rec.permissive;
  END IF;
  IF rec.qual IS NOT NULL THEN
    RAISE EXCEPTION 'ASSERTION FAILED: policy users_can_submit_new_tickets — USING يجب أن يكون NULL (لا USING لسياسة INSERT)';
  END IF;
  IF rec.with_check IS NULL THEN
    RAISE EXCEPTION 'ASSERTION FAILED: policy users_can_submit_new_tickets — WITH CHECK مفقود';
  END IF;
  expr_raw := coalesce(rec.with_check, 'NULL');
  expr_norm := regexp_replace(
                 regexp_replace(
                   lower(rec.with_check),
                   '[[:space:]]+', '', 'g'),
                 '::(pg_catalog\.)?text', '', 'g');
  IF expr_norm NOT IN ('status=''new''', '(status=''new'')') THEN
    RAISE EXCEPTION 'ASSERTION FAILED: policy users_can_submit_new_tickets — WITH CHECK غير مطابق للتعريف المقصود status = ''new''. الصيغة الفعلية: % (المطبَّعة: %) — توقف للمراجعة اليدوية',
      expr_raw, expr_norm;
  END IF;

  -- B5: admins_can_read_tickets على support_tickets
  --     SELECT / {authenticated} / PERMISSIVE / USING (public.is_admin()) / WITH CHECK = NULL
  IF (SELECT count(*) FROM pg_policies p
      WHERE p.schemaname = 'public'
        AND p.tablename = 'support_tickets'
        AND p.policyname = 'admins_can_read_tickets') <> 1 THEN
    RAISE EXCEPTION 'ASSERTION FAILED: policy admins_can_read_tickets على support_tickets غير موجودة أو مكررة';
  END IF;
  SELECT * INTO rec FROM pg_policies p
  WHERE p.schemaname = 'public' AND p.tablename = 'support_tickets'
    AND p.policyname = 'admins_can_read_tickets';
  IF rec.cmd <> 'SELECT'
     OR NOT (rec.roles @> ARRAY['authenticated'::name]
             AND cardinality(rec.roles) = 1)
     OR rec.permissive <> 'PERMISSIVE' THEN
    RAISE EXCEPTION 'ASSERTION FAILED: policy admins_can_read_tickets — cmd=% roles=% permissive=% والمتوقع SELECT/{authenticated}/PERMISSIVE',
      rec.cmd, rec.roles, rec.permissive;
  END IF;
  IF rec.with_check IS NOT NULL THEN
    RAISE EXCEPTION 'ASSERTION FAILED: policy admins_can_read_tickets — WITH CHECK يجب أن يكون NULL';
  END IF;
  IF rec.qual IS NULL THEN
    RAISE EXCEPTION 'ASSERTION FAILED: policy admins_can_read_tickets — USING مفقود';
  END IF;
  expr_raw := coalesce(rec.qual, 'NULL');
  expr_norm := regexp_replace(
                 regexp_replace(
                   lower(rec.qual),
                   '[[:space:]]+', '', 'g'),
                 '::(pg_catalog\.)?text', '', 'g');
  IF expr_norm NOT IN ('is_admin()', '(is_admin())',
                       'public.is_admin()', '(public.is_admin())') THEN
    RAISE EXCEPTION 'ASSERTION FAILED: policy admins_can_read_tickets — USING غير مطابق للتعريف المقصود public.is_admin(). الصيغة الفعلية: % (المطبَّعة: %) — توقف للمراجعة اليدوية',
      expr_raw, expr_norm;
  END IF;

  -- B6: admins_can_update_tickets على support_tickets
  --     UPDATE / {authenticated} / PERMISSIVE / USING وWITH CHECK = public.is_admin()
  IF (SELECT count(*) FROM pg_policies p
      WHERE p.schemaname = 'public'
        AND p.tablename = 'support_tickets'
        AND p.policyname = 'admins_can_update_tickets') <> 1 THEN
    RAISE EXCEPTION 'ASSERTION FAILED: policy admins_can_update_tickets على support_tickets غير موجودة أو مكررة';
  END IF;
  SELECT * INTO rec FROM pg_policies p
  WHERE p.schemaname = 'public' AND p.tablename = 'support_tickets'
    AND p.policyname = 'admins_can_update_tickets';
  IF rec.cmd <> 'UPDATE'
     OR NOT (rec.roles @> ARRAY['authenticated'::name]
             AND cardinality(rec.roles) = 1)
     OR rec.permissive <> 'PERMISSIVE' THEN
    RAISE EXCEPTION 'ASSERTION FAILED: policy admins_can_update_tickets — cmd=% roles=% permissive=% والمتوقع UPDATE/{authenticated}/PERMISSIVE',
      rec.cmd, rec.roles, rec.permissive;
  END IF;
  IF rec.qual IS NULL OR rec.with_check IS NULL THEN
    RAISE EXCEPTION 'ASSERTION FAILED: policy admins_can_update_tickets — USING وWITH CHECK مطلوبان';
  END IF;
  expr_raw := coalesce(rec.qual, 'NULL');
  expr_norm := regexp_replace(
                 regexp_replace(
                   lower(rec.qual),
                   '[[:space:]]+', '', 'g'),
                 '::(pg_catalog\.)?text', '', 'g');
  IF expr_norm NOT IN ('is_admin()', '(is_admin())',
                       'public.is_admin()', '(public.is_admin())') THEN
    RAISE EXCEPTION 'ASSERTION FAILED: policy admins_can_update_tickets — USING غير مطابق للتعريف المقصود public.is_admin(). الصيغة الفعلية: % (المطبَّعة: %) — توقف للمراجعة اليدوية',
      expr_raw, expr_norm;
  END IF;
  expr_raw := coalesce(rec.with_check, 'NULL');
  expr_norm := regexp_replace(
                 regexp_replace(
                   lower(rec.with_check),
                   '[[:space:]]+', '', 'g'),
                 '::(pg_catalog\.)?text', '', 'g');
  IF expr_norm NOT IN ('is_admin()', '(is_admin())',
                       'public.is_admin()', '(public.is_admin())') THEN
    RAISE EXCEPTION 'ASSERTION FAILED: policy admins_can_update_tickets — WITH CHECK غير مطابق للتعريف المقصود public.is_admin(). الصيغة الفعلية: % (المطبَّعة: %) — توقف للمراجعة اليدوية',
      expr_raw, expr_norm;
  END IF;
END $$;

-- C) الدالة public.is_admin() — خصائص أمنية كاملة:
--    C1: دالة واحدة بالضبط باسم is_admin في public (بلا overload)
--    C2: التوقيع المثبت () RETURNS boolean
--    C3: SECURITY DEFINER (prosecdef = true)
--    C4: search_path فارغ (proconfig: عنصر search_path= بقيمة
--        فارغة أو "" — الصيغتان الموثقتان فقط)
--    C5: LANGUAGE sql (pg_language.lanname = 'sql')
--    C6: STABLE (provolatile = 's')
--    C7: الجسم — ثنائي المسار (v28):
--        • إن كان prosrc غير فارغ (nullif يزيل النص الفارغ ''
--          الذي يخزنه الكتالوج عند صيغة الجسم القياسية): مقارنة
--          نصية مطبَّعة بمساواة كاملة ضد المرجع الحرفي من القسم 2
--        • إن كان prosrc فارغاً/NULL وprosqlbody غير NULL (جسم
--          SQL مخزَّن محلولاً في PG14+): لا يمكن إثبات مطابقة
--          شجرة الإعراب نصياً بضمان → فشل مغلق بمراجعة يدوية
--          إلزامية عبر pg_get_functiondef — لا مطابقة جزئية أبداً
--        • كلاهما فارغ/NULL → فشل مغلق
--    C8: سلوكي محدود السياق (v28/v32/v33/v34/v35/v36): يثبت
--        نتيجة الدالة في سياق جلسة لا يحتوي هوية مصادق معترفاً
--        بها فقط. تسلسل v36 المضمون: (1) فحص وجود schema auth
--        عبر to_regnamespace (بلا أي حل اسمي غير مضمون)؛ (2) حل
--        auth.uid() بشرط التوقيع الكامل: بلا وسائط + نوع إرجاع
--        uuid (v35) + دالة عادية scalar (v36: prokind='f'
--        وproretset=false)؛ (3) فحص فوري أن auth.uid() IS NULL —
--        السياق لا يحتوي هوية معترفاً بها؛ (4) فحص فوري أن
--        public.is_admin() IS FALSE بال المقارنة المغلقة. لا
--        يثبت سلوك المستخدم المصادق العادي، ولا سلوك الإدمن،
--        ولا تدفق الإدمن الكامل، ولا يغني عن اختبار سلوك
--        المستخدمين الفعليين مستقبلاً. إن فشل الفحص المسبق:
--        قد يكون السبب سياق الجلسة (وجود request.jwt.claims
--        مثلاً) وليس جسم الدالة — راجع السياق قبل أي قرار.
--        لا تجاوز تلقائي للفشل.
DO $$
DECLARE
  cnt int;
  rec record;
  expr_norm text;
  lang_name text;
  auth_ns oid;    -- (v34) معرف schema auth المحلول بأمان
  uid_oid oid;    -- (v34) معرف auth.uid() المحلولة بالمعرف
  uid_rettype oid; -- (v35) نوع إرجاع auth.uid() المُتحقق منه
BEGIN
  -- C1: التفرد
  SELECT count(*) INTO cnt
  FROM pg_proc
  WHERE proname = 'is_admin'
    AND pronamespace = 'public'::regnamespace;
  IF cnt <> 1 THEN
    RAISE EXCEPTION 'ASSERTION FAILED: عدد الدوال المسماة is_admin في public = % والمتوقع 1 بالضبط (overload أو غياب)', cnt;
  END IF;

  -- جلب الصف الوحيد (مضمون أحادي الصف بـ C1)
  SELECT * INTO rec
  FROM pg_proc
  WHERE proname = 'is_admin'
    AND pronamespace = 'public'::regnamespace;

  -- C2: التوقيع المثبت
  IF NOT (rec.pronargs = 0 AND rec.prorettype = 'boolean'::regtype) THEN
    RAISE EXCEPTION 'ASSERTION FAILED: الدالة الوحيدة is_admin في public لا تطابق التوقيع المثبت () RETURNS boolean (pronargs=% prorettype=%)',
      rec.pronargs, rec.prorettype;
  END IF;

  -- C3: SECURITY DEFINER
  IF rec.prosecdef <> true THEN
    RAISE EXCEPTION 'ASSERTION FAILED: public.is_admin() ليست SECURITY DEFINER (prosecdef=%)', rec.prosecdef;
  END IF;

  -- C4: search_path فارغ — الصيغتان الموثقتان فقط
  IF rec.proconfig IS NULL OR NOT EXISTS (
    SELECT 1 FROM unnest(rec.proconfig) AS pc(g)
    WHERE pc.g ~ '^search_path=(""|)$'
  ) THEN
    RAISE EXCEPTION 'ASSERTION FAILED: proconfig=% — search_path الفارغ غير مضبوط كما يجب (المتوقع عنصر search_path= بقيمة فارغة)',
      coalesce(rec.proconfig::text, 'NULL');
  END IF;

  -- C5: LANGUAGE sql
  SELECT l.lanname INTO lang_name
  FROM pg_language l
  WHERE l.oid = rec.prolang;
  IF lang_name IS NULL OR lang_name <> 'sql' THEN
    RAISE EXCEPTION 'ASSERTION FAILED: لغة public.is_admin() = % والمتوقع sql', coalesce(lang_name, 'NULL');
  END IF;

  -- C6: STABLE
  IF rec.provolatile <> 's' THEN
    RAISE EXCEPTION 'ASSERTION FAILED: تقلب public.is_admin() = % والمتوقع s (STABLE)', rec.provolatile;
  END IF;

  -- C7: الجسم — ثنائي المسار (v28: nullif يميّز النص الفارغ)
  IF nullif(rec.prosrc, '') IS NOT NULL THEN
    expr_norm := regexp_replace(
                   regexp_replace(
                     regexp_replace(
                       lower(rec.prosrc),
                       '[[:space:]]+', '', 'g'),
                     ';+$', ''),
                   '::(pg_catalog\.)?text', '', 'g');
    IF expr_norm <> 'selectexists(select1frompublic.profileswhereid=auth.uid()androle=''admin'')' THEN
      RAISE EXCEPTION 'ASSERTION FAILED: جسم public.is_admin() (prosrc) غير مطابق للمرجع. المخزَّن: % (المطبَّع: %) — توقف للمراجعة اليدوية',
        rec.prosrc, expr_norm;
    END IF;
  ELSIF rec.prosqlbody IS NOT NULL THEN
    RAISE EXCEPTION 'ASSERTION FAILED (فشل مغلق): جسم دالة SQL مخزَّن محلولاً في prosqlbody (prosrc فارغ/NULL) ولا يمكن إثبات مطابقته نصياً بضمان على هذا الإصدار — راجع يدوياً عبر SELECT pg_get_functiondef(oid) FROM pg_proc WHERE proname=''is_admin'' AND pronamespace=''public''::regnamespace وأرسل الناتج قبل الاعتماد';
  ELSE
    RAISE EXCEPTION 'ASSERTION FAILED (فشل مغلق): لا جسم قابل للفحص (prosrc فارغ/NULL وprosqlbody كلاهما NULL) — مراجعة يدوية إلزامية';
  END IF;

  -- C8: فحص سلوكي محدود السياق — جلسة بلا هوية معترف بها.
  --     (v34) فحص وجود schema auth عبر to_regnamespace أولاً —
  --     بلا أي حل اسمي غير مضمون:
  auth_ns := to_regnamespace('auth');
  IF auth_ns IS NULL THEN
    RAISE EXCEPTION
      'ASSERTION FAILED (C8): schema auth does not exist — manual review required';
  END IF;
  --     (v34/v35/v36) حل auth.uid() بشرط التوقيع الكامل —
  --     بالمعرف الفعلي للـ schema المحلول (لا اسماً نصياً)،
  --     مع جلب نوع الإرجاع (v35)، وتشديد v36: دالة عادية
  --     scalar فقط (prokind='f' وليست aggregate/procedure/
  --     window؛ وproretset=false بلا SETOF):
  SELECT p.oid, p.prorettype INTO uid_oid, uid_rettype
  FROM pg_proc p
  WHERE p.proname = 'uid'
    AND p.pronamespace = auth_ns
    AND p.pronargs = 0
    AND p.prokind = 'f'
    AND p.proretset = false;
  IF uid_oid IS NULL THEN
    RAISE EXCEPTION 'ASSERTION FAILED (فشل مغلق، فحص C8 المسبق): الدالة auth.uid() (بلا وسائط، دالة عادية scalar لا ترجع SETOF) غير موجودة في schema auth — مراجعة يدوية إلزامية';
  END IF;
  --     (v35) تحقق صريح من نوع الإرجاع — مقارنة آمنة وواضحة
  --     بالـ OID: prorettype = 'uuid'::regtype. توقيع غير مطابق
  --     (أي دالة auth.uid() بلا وسائط لا ترجع uuid) = توقف فوري
  --     برسالة واضحة (فشل مغلق) — بما أن C8 تسبق M وN فلا يمرّ
  --     أي مسار لاحق باستدعاء auth.uid() من نوع خاطئ:
  IF uid_rettype <> 'uuid'::regtype THEN
    RAISE EXCEPTION 'ASSERTION FAILED (فشل مغلق، v35): الدالة auth.uid() (بلا وسائط، المعرف %) نوع إرجاعها % وليس uuid كما يتطلبه جسم is_admin وسياسات id = auth.uid() — مراجعة يدوية إلزامية',
      uid_oid, uid_rettype;
  END IF;
  --     (v33) فحص موري: السياق لا يحتوي هوية مصادق معترفاً
  --     بها — auth.uid() يجب أن تكون NULL. إن لم تكن: السياق
  --     يحمل JWT/claims والنتيجة لا تصدق عن جسم الدالة — توقف
  --     بلا تجاوز تلقائي. هذا يثبت حالة «لا هوية معترفاً بها»
  --     فقط: لا يثبت سلوك المستخدم المصادق العادي ولا سلوك
  --     الإدمن ولا تدفق الإدمن الكامل.
  IF (SELECT auth.uid()) IS NOT NULL THEN
    RAISE EXCEPTION 'ASSERTION FAILED (C8/v33): سياق الجلسة يحتوي هوية معترف بها — auth.uid() ليست NULL — فحص C8 يخص جلسة بلا JWT فقط: راجع سياق الجلسة (request.jwt.claims) قبل أي استنتاج عن جسم الدالة';
  END IF;
  --     (v33) الفحص الزمني الثاني — محفوظ كما هو:
  IF (SELECT public.is_admin()) IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'ASSERTION FAILED: استدعاء public.is_admin() أرجع قيمة غير false في جلسة بلا هوية JWT — المتوقع false (فحص محدود السياق: راجع أولاً هل الجلسة فعلاً بلا request.jwt.claims قبل الاستنتاج عن جسم الدالة)';
  END IF;

  RAISE NOTICE 'Assertion C PASS: unique/pinned signature/SECURITY DEFINER/empty search_path/sql/STABLE/body matched (prosrc path)/auth.uid() resolved (zero-arg, ordinary scalar function, returns uuid — v36)/no-identity context verified (auth.uid() IS NULL)/real-user behavior needs future testing';
END $$;

-- D) مالك الدالة (بالتوقيع المثبت) يمتلك SELECT فعلياً على profiles
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_proc p
    JOIN pg_roles r ON r.oid = p.proowner
    WHERE p.proname = 'is_admin'
      AND p.pronamespace = 'public'::regnamespace
      AND p.pronargs = 0
      AND p.prorettype = 'boolean'::regtype
      AND has_table_privilege(r.rolname, 'public.profiles', 'SELECT')
  ) THEN
    RAISE EXCEPTION 'ASSERTION FAILED: مالك is_admin لا يمتلك SELECT على profiles — SECURITY DEFINER سيفشل وقت التشغيل';
  END IF;
END $$;

-- E) مالك الدالة (بالتوقيع المثبت) يتجاوز RLS بشرطي القاعدة الآمنة
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_proc p
    JOIN pg_roles r ON r.oid = p.proowner
    WHERE p.proname = 'is_admin'
      AND p.pronamespace = 'public'::regnamespace
      AND p.pronargs = 0
      AND p.prorettype = 'boolean'::regtype
      AND (
        r.rolsuper OR r.rolbypassrls
        OR (r.oid = (SELECT relowner FROM pg_class
                     WHERE relnamespace = 'public'::regnamespace
                       AND relname = 'profiles')
            AND (SELECT relforcerowsecurity FROM pg_class
                 WHERE relnamespace = 'public'::regnamespace
                   AND relname = 'profiles') = false)
      )
  ) THEN
    RAISE EXCEPTION 'ASSERTION FAILED: مالك is_admin لا يتجاوز RLS بشرطي القاعدة الآمنة — راجع سياسات RLS (بلا GRANT أو تغيير ملكية تلقائي)';
  END IF;
END $$;

-- F) ACL الدالة مقفلة — بالتوقيع المثبت:
--    F1: لا PUBLIC ولا anon ولا أي دور آخر غير authenticated
--        وغير مالك الدالة
--    F2: منحة EXECUTE لـ authenticated **واحدة بالضبط** —
--        is_grantable=false وبمانح = مالك الدالة حصراً (v28) —
--        بلا GRANT OPTION ولا تكرار ولا أي مانح آخر
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_proc p, LATERAL aclexplode(p.proacl) a
    WHERE p.proname = 'is_admin'
      AND p.pronamespace = 'public'::regnamespace
      AND p.pronargs = 0
      AND p.prorettype = 'boolean'::regtype
      AND (a.grantee = 0
           OR a.grantee NOT IN (
             (SELECT oid FROM pg_roles WHERE rolname = 'authenticated'),
             p.proowner
           ))
  ) THEN
    RAISE EXCEPTION 'ASSERTION FAILED: ACL لدالة public.is_admin() تحتوي منحاً غير متوقعة (PUBLIC أو anon أو دور آخر)';
  END IF;
  IF (
    SELECT count(*)
    FROM pg_proc p, LATERAL aclexplode(p.proacl) a
    WHERE p.proname = 'is_admin'
      AND p.pronamespace = 'public'::regnamespace
      AND p.pronargs = 0
      AND p.prorettype = 'boolean'::regtype
      AND a.grantee = (SELECT oid FROM pg_roles WHERE rolname = 'authenticated')
      AND a.privilege_type = 'EXECUTE'
  ) <> 1
  OR NOT EXISTS (
    SELECT 1 FROM pg_proc p, LATERAL aclexplode(p.proacl) a
    WHERE p.proname = 'is_admin'
      AND p.pronamespace = 'public'::regnamespace
      AND p.pronargs = 0
      AND p.prorettype = 'boolean'::regtype
      AND a.grantee = (SELECT oid FROM pg_roles WHERE rolname = 'authenticated')
      AND a.privilege_type = 'EXECUTE'
      AND a.is_grantable = false
      AND a.grantor = p.proowner
  ) THEN
    RAISE EXCEPTION 'ASSERTION FAILED: منحة EXECUTE لـ authenticated على public.is_admin() مفقودة، أو مكررة، أو ممنوحة بـ GRANT OPTION، أو بمانح غير مالك الدالة — أرسل المانح الفعلي من استعلام العرض 5ب وقرار المراجعة اليدوية';
  END IF;
END $$;

-- ⚠️ (v29/v32/v33) G/H تقرأ relacl/attacl عبر aclexplode = المنح
-- المباشرة حصراً، ولفحص المنح المباشرة **لغير المالك** فقط؛
-- الصلاحيات الموروثة عبر عضوية الأدوار لا تظهر في ACL الكائن —
-- قناة الوراثة تُمنع بـ K (صفر عضويات، احترازياً) والأثر الفعلي
-- (مباشر + موروث + PUBLIC) يُقاس بـ I/J. صفوف مالك الكائن
-- مستثناة من هذا الجزء من الفحص وفق التصميم (v31 — نطاقها
-- كما هو: بلا توسيع ولا تضييق).

-- G) جدول ACL:
--    G1: لا صف ACL لغير المالك (لكل جدول على حدة) وغير
--        authenticated=SELECT — صفوف المالك مستثناة وفق التصميم
--    G2: منحة SELECT لـ authenticated بـ is_grantable=false على
--        الجدولين، ولا منحة SELECT له بـ is_grantable=true
--    G3: منحة SELECT لـ authenticated **واحدة بالضبط** لكل جدول —
--        بـ is_grantable=false وبمانح = مالك الجدول حصراً (v28)
--        — بلا تكرار ولا أي مانح آخر
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM (
      SELECT c.relname AS tbl, c.relowner AS own,
             a.grantee AS g, a.privilege_type AS pt
      FROM pg_class c
      LEFT JOIN LATERAL aclexplode(c.relacl) a ON true
      WHERE c.relnamespace = 'public'::regnamespace
        AND c.relname IN ('profiles', 'support_tickets')
    ) x
    WHERE x.g IS NOT NULL
      AND x.g <> x.own
      AND NOT (x.g = (SELECT oid FROM pg_roles WHERE rolname = 'authenticated')
               AND x.pt = 'SELECT')
  ) THEN
    RAISE EXCEPTION 'ASSERTION FAILED: جدول ACL يحتوي منحاً غير متوقعة (متوقع: authenticated=SELECT فقط + صفوف المالك لكل جدول على حدة)';
  END IF;
  IF EXISTS (
    SELECT 1 FROM (VALUES ('profiles'), ('support_tickets')) t(tbl)
    WHERE NOT EXISTS (
      SELECT 1 FROM pg_class c
      LEFT JOIN LATERAL aclexplode(c.relacl) a ON true
      WHERE c.relnamespace = 'public'::regnamespace
        AND c.relname = t.tbl
        AND a.grantee = (SELECT oid FROM pg_roles WHERE rolname = 'authenticated')
        AND a.privilege_type = 'SELECT'
        AND a.is_grantable = false
    )
    OR EXISTS (
      SELECT 1 FROM pg_class c
      LEFT JOIN LATERAL aclexplode(c.relacl) a ON true
      WHERE c.relnamespace = 'public'::regnamespace
        AND c.relname = t.tbl
        AND a.grantee = (SELECT oid FROM pg_roles WHERE rolname = 'authenticated')
        AND a.privilege_type = 'SELECT'
        AND a.is_grantable = true
    )
  ) THEN
    RAISE EXCEPTION 'ASSERTION FAILED: منحة SELECT لـ authenticated على أحد الجدولين مفقودة أو ممنوحة بـ GRANT OPTION';
  END IF;
  IF EXISTS (
    SELECT 1 FROM (VALUES ('profiles'), ('support_tickets')) t(tbl)
    WHERE (
      SELECT count(*)
      FROM pg_class c
      LEFT JOIN LATERAL aclexplode(c.relacl) a ON true
      WHERE c.relnamespace = 'public'::regnamespace
        AND c.relname = t.tbl
        AND a.grantee = (SELECT oid FROM pg_roles WHERE rolname = 'authenticated')
        AND a.privilege_type = 'SELECT'
    ) <> 1
    OR NOT EXISTS (
      SELECT 1
      FROM pg_class c
      LEFT JOIN LATERAL aclexplode(c.relacl) a ON true
      WHERE c.relnamespace = 'public'::regnamespace
        AND c.relname = t.tbl
        AND a.grantee = (SELECT oid FROM pg_roles WHERE rolname = 'authenticated')
        AND a.privilege_type = 'SELECT'
        AND a.is_grantable = false
        AND a.grantor = c.relowner
    )
  ) THEN
    RAISE EXCEPTION 'ASSERTION FAILED: منحة SELECT لـ authenticated على أحد الجدولين مكررة، أو بمانح غير مالك الجدول — أرسل المانح الفعلي من استعلام العرض 5ب وقرار المراجعة اليدوية';
  END IF;
END $$;

-- H) عمود ACL (فحص المنح المباشرة لغير المالك — صفوف المالك
--    مستثناة وفق التصميم):
--    H1: كل منحة INSERT من العشرة المتوقعة **واحدة بالضبط** —
--        is_grantable=false وبمانح = مالك support_tickets حصراً
--        (v28)
--    H2: UPDATE=status لـ authenticated **واحدة بالضبط** —
--        is_grantable=false وبمانح = مالك الجدول حصراً (v28)
--    H3 (v27/v28): يرفض أي صف عمودي على الجدولين المستهدفين
--        غير مطابق للنمط المسموح — تشمل المرفوضات:
--        (أ) أي صف على أعمدة profiles بغير المالك
--        (ب) أي صلاحية زائدة على أعمدة support_tickets: INSERT
--            على أعمدة غير الخمسة، أو UPDATE على أي عمود غير
--            status، أو SELECT/DELETE/REFERENCES/TRIGGER
--        (ج) أي منح لـ PUBLIC (grantee=0)
--        (د) أي دور آخر (service_role وأي دور إضافي)
--        (هـ) أي صف بـ is_grantable=true (GRANT OPTION)
--        (و) أي صف بمانح غير مالك الجدول (بمن فيهم تسجيل اسم
--            المنفذ superuser، بما يناقض القاعدة الموثقة)
--        الاستثناء الوحيد: صفوف grantee = مالك الجدول نفسه
--        (لكل جدول على حدة) — وفق التصميم (v31: مالك الجدول له
--        صلاحيات ضمنية أصلاً وقد تظهر له إدخالات ACL خاصة به —
--        فاستثناء صفوفه من H3 مقصود، ولا يُدَّعى فحصها)
DO $$
BEGIN
  -- H1: INSERT عمودي: واحدة بالضبط لكل (دور، عمود) من العشرة
  IF EXISTS (
    SELECT 1 FROM (VALUES
      ('anon', 'kind'), ('anon', 'message'), ('anon', 'contact'),
      ('anon', 'user_agent'), ('anon', 'app_version'),
      ('authenticated', 'kind'), ('authenticated', 'message'),
      ('authenticated', 'contact'), ('authenticated', 'user_agent'),
      ('authenticated', 'app_version')
    ) e(rol, col)
    WHERE (
      SELECT count(*)
      FROM pg_class c
      JOIN pg_attribute att ON att.attrelid = c.oid AND att.attacl IS NOT NULL
      CROSS JOIN LATERAL aclexplode(att.attacl) a
      WHERE c.relnamespace = 'public'::regnamespace
        AND c.relname = 'support_tickets'
        AND att.attname = e.col
        AND a.privilege_type = 'INSERT'
        AND a.grantee = (SELECT oid FROM pg_roles WHERE rolname = e.rol)
    ) <> 1
    OR NOT EXISTS (
      SELECT 1
      FROM pg_class c
      JOIN pg_attribute att ON att.attrelid = c.oid AND att.attacl IS NOT NULL
      CROSS JOIN LATERAL aclexplode(att.attacl) a
      WHERE c.relnamespace = 'public'::regnamespace
        AND c.relname = 'support_tickets'
        AND att.attname = e.col
        AND a.privilege_type = 'INSERT'
        AND a.is_grantable = false
        AND a.grantor = c.relowner
        AND a.grantee = (SELECT oid FROM pg_roles WHERE rolname = e.rol)
    )
  ) THEN
    RAISE EXCEPTION 'ASSERTION FAILED: منحة INSERT عمودية متوقعة مفقودة، أو مكررة، أو بـ GRANT OPTION، أو بمانح غير مالك الجدول';
  END IF;
  -- H2: UPDATE=status لـ authenticated: واحدة بالضبط
  IF (
    SELECT count(*)
    FROM pg_class c
    JOIN pg_attribute att ON att.attrelid = c.oid AND att.attacl IS NOT NULL
    CROSS JOIN LATERAL aclexplode(att.attacl) a
    WHERE c.relnamespace = 'public'::regnamespace
      AND c.relname = 'support_tickets'
      AND att.attname = 'status'
      AND a.privilege_type = 'UPDATE'
      AND a.grantee = (SELECT oid FROM pg_roles WHERE rolname = 'authenticated')
  ) <> 1
  OR NOT EXISTS (
    SELECT 1
    FROM pg_class c
    JOIN pg_attribute att ON att.attrelid = c.oid AND att.attacl IS NOT NULL
    CROSS JOIN LATERAL aclexplode(att.attacl) a
    WHERE c.relnamespace = 'public'::regnamespace
      AND c.relname = 'support_tickets'
      AND att.attname = 'status'
      AND a.privilege_type = 'UPDATE'
      AND a.is_grantable = false
      AND a.grantor = c.relowner
      AND a.grantee = (SELECT oid FROM pg_roles WHERE rolname = 'authenticated')
  ) THEN
    RAISE EXCEPTION 'ASSERTION FAILED: منحة UPDATE(status) لـ authenticated مفقودة، أو مكررة، أو بـ GRANT OPTION، أو بمانح غير مالك الجدول';
  END IF;
  -- H3: لا أي صف عمودي خارج النمط المسموح — استثناء المالك فقط
  --     (a.grantee = c.relowner لكل جدول على حدة)؛ النمط المسموح:
  --     support_tickets + grantor = مالك الجدول + إحدى الصيغ
  --     الإحدى عشرة المتوقعة بـ is_grantable=false
  IF EXISTS (
    SELECT 1
    FROM pg_class c
    JOIN pg_attribute att ON att.attrelid = c.oid AND att.attacl IS NOT NULL
    CROSS JOIN LATERAL aclexplode(att.attacl) a
    WHERE c.relnamespace = 'public'::regnamespace
      AND c.relname IN ('profiles', 'support_tickets')
      AND a.grantee <> c.relowner
      AND NOT (
        c.relname = 'support_tickets'
        AND a.grantor = c.relowner
        AND (
          (att.attname = 'status'
           AND a.privilege_type = 'UPDATE'
           AND a.is_grantable = false
           AND a.grantee = (SELECT oid FROM pg_roles WHERE rolname = 'authenticated'))
          OR (att.attname IN ('kind', 'message', 'contact', 'user_agent', 'app_version')
           AND a.privilege_type = 'INSERT'
           AND a.is_grantable = false
           AND a.grantee IN ((SELECT oid FROM pg_roles WHERE rolname = 'anon'),
                             (SELECT oid FROM pg_roles WHERE rolname = 'authenticated')))
        )
      )
  ) THEN
    RAISE EXCEPTION 'ASSERTION FAILED: صف عمودي خارج النمط المسموح (profiles أو صلاحية زائدة على support_tickets أو PUBLIC أو دور آخر أو grant-option أو بمانح غير مالك الجدول)';
  END IF;
END $$;

-- I) has_table_privilege النهائية: anon كلها false؛
--    authenticated: SELECT=true فقط
--    ⚠️ has_table_privilege تقيس الصلاحية الفعلية (تشمل منح
--    PUBLIC والوراثة) — اتساقها مضمون بـ F1/G1 وK في اللحظة
--    نفسها. (v29) I/J هما فحص الأثر الشامل: المباشر + الموروث
--    + PUBLIC.
DO $$
DECLARE
  bad text;
BEGIN
  FOR bad IN
    SELECT 'anon.' || t.tbl || '.' || p.pt
    FROM (VALUES ('profiles'), ('support_tickets')) t(tbl)
    CROSS JOIN (VALUES ('SELECT'), ('INSERT'), ('UPDATE'), ('DELETE')) p(pt)
    WHERE has_table_privilege('anon', 'public.' || t.tbl, p.pt)
  LOOP
    RAISE EXCEPTION 'ASSERTION FAILED: has_table_privilege غير متوقعة لـ anon: %', bad;
  END LOOP;
  FOR bad IN
    SELECT 'authenticated.' || t.tbl || '.' || p.pt
    FROM (VALUES ('profiles'), ('support_tickets')) t(tbl)
    CROSS JOIN (VALUES ('SELECT'), ('INSERT'), ('UPDATE'), ('DELETE')) p(pt)
    WHERE has_table_privilege('authenticated', 'public.' || t.tbl, p.pt)
          <> (p.pt = 'SELECT')
  LOOP
    RAISE EXCEPTION 'ASSERTION FAILED: has_table_privilege غير متوقعة لـ authenticated: %', bad;
  END LOOP;
END $$;

-- J) has_column_privilege النهائية
DO $$
DECLARE
  bad text;
BEGIN
  FOR bad IN
    SELECT r.rolname || '.' || c.col || '.INSERT'
    FROM (VALUES ('anon'), ('authenticated')) r(rolname)
    CROSS JOIN (VALUES ('id'), ('kind'), ('message'), ('contact'),
                      ('user_agent'), ('app_version'),
                      ('status'), ('created_at')) c(col)
    WHERE has_column_privilege(r.rolname, 'public.support_tickets', c.col, 'INSERT')
          <> (c.col IN ('kind', 'message', 'contact', 'user_agent', 'app_version'))
  LOOP
    RAISE EXCEPTION 'ASSERTION FAILED: has_column_privilege(INSERT) غير متوقعة: %', bad;
  END LOOP;
  FOR bad IN
    SELECT r.rolname || '.' || c.col || '.UPDATE'
    FROM (VALUES ('anon'), ('authenticated')) r(rolname)
    CROSS JOIN (VALUES ('id'), ('kind'), ('message'), ('contact'),
                      ('user_agent'), ('app_version'),
                      ('status'), ('created_at')) c(col)
    WHERE has_column_privilege(r.rolname, 'public.support_tickets', c.col, 'UPDATE')
          <> (r.rolname = 'authenticated' AND c.col = 'status')
  LOOP
    RAISE EXCEPTION 'ASSERTION FAILED: has_column_privilege(UPDATE) غير متوقعة: %', bad;
  END LOOP;
END $$;

-- K) لا عضويات لـ anon/authenticated (احترازي حتى للغير الوارثة)
DO $$
BEGIN
  IF EXISTS (
    WITH RECURSIVE role_chain AS (
      SELECT am.member AS member_oid, am.roleid AS granted_oid, 1 AS depth
      FROM pg_auth_members am
      JOIN pg_roles m ON m.oid = am.member
      WHERE m.rolname IN ('anon', 'authenticated')
      UNION ALL
      SELECT am.member, am.roleid, rc.depth + 1
      FROM pg_auth_members am
      JOIN role_chain rc ON am.member = rc.granted_oid
    )
    SELECT 1 FROM role_chain
  ) THEN
    RAISE EXCEPTION 'ASSERTION FAILED: توجد عضوية لـ anon/authenticated (احترازي: حتى غير الوارثة تُوقف — الوراثة قد تُقلب لاحقاً وset_option يسمح بانتحال الدور) — STOP ومراجعة يدوية (بلا حذف تلقائي)';
  END IF;
END $$;

-- L) (v32 — فحص فقط، بلا GRANT تلقائي — محفوظ كما هو):
--    USAGE على schema public لـ anon وauthenticated — شرط
--    قابلية الوصول للجدولين عبر عناوين public.*؛ غيابها يجعل
--    كل منح الجداول بلا أثر فعلي لهذين الدورين. الفشل = إلغاء
--    المعاملة والقرار يدوي.
DO $$
DECLARE
  bad text;
BEGIN
  FOR bad IN
    SELECT r.rolname
    FROM (VALUES ('anon'::name), ('authenticated'::name)) r(rolname)
    WHERE NOT has_schema_privilege(r.rolname, 'public', 'USAGE')
  LOOP
    RAISE EXCEPTION 'ASSERTION FAILED: الدور % لا يمتلك USAGE على schema public — لا GRANT تلقائي: أوقف واتخذ قراراً يدوياً (راجع منح الـ schema في Preflight)', bad;
  END IF;
  RAISE NOTICE 'Assertion L PASS: anon and authenticated have USAGE on schema public';
END $$;

-- M) (v32/v33 — فحص فقط، بلا GRANT تلقائي — محفوظ كما هو مع
--    تشديد v36):
--    مالك public.is_admin()
--    (مستخرج من الكتالوج بالتوقيع المثبت — بلا افتراض اسم دور)
--    يملك الشروط اللازمة لعمل الدالة وقت التشغيل داخل
--    SECURITY DEFINER مع search_path مقفل:
--    • (v33) USAGE على schema public — للوصول إلى public.profiles
--    • USAGE على schema auth
--    • EXECUTE على auth.uid() — الدالة ذات الوسائط الصفرية
--      بالضبط، المحلولة بالمعرف الفعلي uid_oid من الكتالوج
--      (v33: لا إعادة حل نصي 'auth.uid()'::regprocedure)
--      (v36: بشرط دالة عادية scalar — prokind='f' وproretset=false
--      — والنوع uuid مُثبت مسبقاً في C8 التي تسبق هذه الفحوص)
--    ⚠️ (v33) فحص وجود schema auth صريح أولاً قبل حل أي كائن
--    داخله (pg_namespace بلا أي حل اسمي غير مضمون)، وغيابه =
--    فشل مغلق برسالة واضحة. غياب auth.uid() نفسها = فشل مغلق
--    (المراجع في جسم الدالة وسياسات id = auth.uid() ستُخفق
--    وقت التشغيل).
DO $$
DECLARE
  rec record;
  f_owner text;
  uid_oid oid;
BEGIN
  SELECT * INTO rec
  FROM pg_proc
  WHERE proname = 'is_admin'
    AND pronamespace = 'public'::regnamespace
    AND pronargs = 0
    AND prorettype = 'boolean'::regtype;
  IF rec.proname IS NULL THEN
    RAISE EXCEPTION 'ASSERTION FAILED: public.is_admin() بالتوقيع المثبت غير موجودة (تسبقها Assertion C — هذه رسالة وقاية)';
  END IF;
  f_owner := pg_get_userbyid(rec.proowner);

  -- (v33) USAGE على schema public لمالك الدالة — فشل مغلق
  IF NOT has_schema_privilege(f_owner, 'public', 'USAGE') THEN
    RAISE EXCEPTION 'ASSERTION FAILED: مالك public.is_admin() (%) لا يمتلك USAGE على schema public — الوصول إلى public.profiles داخل الدالة سيفشل وقت التشغيل — لا GRANT تلقائي: أوقف واتخذ قراراً يدوياً',
      f_owner;
  END IF;

  -- (v33) فحص صريح لوجود schema auth قبل حل أي كائن داخله
  -- (pg_namespace بالاسم — بلا أي حل اسمي غير مضمون)
  IF NOT EXISTS (
    SELECT 1 FROM pg_namespace WHERE nspname = 'auth'
  ) THEN
    RAISE EXCEPTION 'ASSERTION FAILED (فشل مغلق): schema auth غير موجود — مراجعة يدوية إلزامية (جسم is_admin وسياسات id = auth.uid() غير قابلة للتشغيل دونه)';
  END IF;

  IF NOT has_schema_privilege(f_owner, 'auth', 'USAGE') THEN
    RAISE EXCEPTION 'ASSERTION FAILED: مالك public.is_admin() (%) لا يمتلك USAGE على schema auth — استدعاء auth.uid() داخل الدالة سيفشل وقت التشغيل — لا GRANT تلقائي: أوقف واتخذ قراراً يدوياً',
      f_owner;
  END IF;

  -- (v33/v36) حل الدالة auth.uid() ذات الوسائط الصفرية بالضبط —
  -- دالة عادية scalar فقط (v36: prokind='f' وproretset=false) —
  -- فشل واضح إن لم توجد (بلا إعادة حل نصي regprocedure)
  -- (v35: نوع إرجاعها uuid مُثبت مسبقاً في C8)
  SELECT p.oid INTO uid_oid
  FROM pg_proc p
  WHERE p.proname = 'uid'
    AND p.pronamespace = 'auth'::regnamespace
    AND p.pronargs = 0
    AND p.prokind = 'f'
    AND p.proretset = false;
  IF uid_oid IS NULL THEN
    RAISE EXCEPTION 'ASSERTION FAILED (فشل مغلق): الدالة auth.uid() (بلا وسائط، دالة عادية scalar لا ترجع SETOF) غير موجودة في الكتالوج — مراجعة يدوية إلزامية (غيابها يجعل جسم is_admin وسياسات id = auth.uid() غير قابلة للتشغيل)';
  END IF;

  -- (v33) EXECUTE لمالك الدالة — بالمعرف uid_oid المحلول مباشرة
  IF NOT has_function_privilege(f_owner, uid_oid, 'EXECUTE') THEN
    RAISE EXCEPTION 'ASSERTION FAILED: مالك public.is_admin() (%) لا يمتلك EXECUTE على auth.uid() (المحلولة بالمعرف %) — استدعاؤها داخل الدالة سيفشل وقت التشغيل — لا GRANT تلقائي: أوقف واتخذ قراراً يدوياً',
      f_owner, uid_oid;
  END IF;

  RAISE NOTICE 'Assertion M PASS: is_admin owner (%) has USAGE on public, USAGE on auth, and EXECUTE on auth.uid() (resolved by oid, ordinary scalar function)', f_owner;
END $$;

-- N) (v33 — فحص فقط، بلا GRANT تلقائي — التوثيق محسّن v34،
--    محفوظ كما هو مع تشديد v36؛ لا تغيير سلوك أو صلاحيات):
--    اعتماد دور authenticated المباشر على auth.uid() في USING
--    لسياسة profiles_select_own: تعبيرات السياسات تقيَّم
--    بصلاحيات الدور المنفذ — فلا تغطيها فحوص مالك is_admin()
--    (M) ولا السياق داخل SECURITY DEFINER.
--
--    توضيح v34 للتمييز بين الصلاحيتين المفحوصتين:
--    • EXECUTE = صلاحية تنفيذ الدالة ذاتها — شرط مباشر لاستدعاء
--      auth.uid() داخل تعبير السياسة.
--    • USAGE على schema auth = شرط مبدئي محافظ للوصول إلى
--      الـ schema وحل أسمائه، يفحصه هذا المقرر صراحةً كخط
--      دفاع إضافي (بما أن أسماء داخل تعبيرات السياسات تُحل
--      في سياق الدور المنفذ). لا يُدَّعى أن USAGE على الـ
--      schema يُعاد فحصه بالضرورة عند كل تقييم زمني لتعبير
--      سياسة محلول مسبقاً — الفحص هنا = إثبات حالته في لحظة
--      المعاملة فقط.
--
--    الفحوص الفعلية: USAGE على auth + EXECUTE على الدالة
--    الفعلية ذات الوسائط الصفرية (المحلولة بالمعرف) —
--    (v36: بشرط دالة عادية scalar — prokind='f' وproretset=false)
--    — والفشل = إلغاء المعاملة بلا أي GRANT تلقائي.
DO $$
DECLARE
  uid_oid oid;
  bad text;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_namespace WHERE nspname = 'auth'
  ) THEN
    RAISE EXCEPTION 'ASSERTION FAILED (فشل مغلق): schema auth غير موجود — مراجعة يدوية إلزامية (اعتماد سياسة profiles_select_own على auth.uid())';
  END IF;

  SELECT p.oid INTO uid_oid
  FROM pg_proc p
  WHERE p.proname = 'uid'
    AND p.pronamespace = 'auth'::regnamespace
    AND p.pronargs = 0
    AND p.prokind = 'f'
    AND p.proretset = false;
  IF uid_oid IS NULL THEN
    RAISE EXCEPTION 'ASSERTION FAILED (فشل مغلق): الدالة auth.uid() (بلا وسائط، دالة عادية scalar لا ترجع SETOF) غير موجودة — مراجعة يدوية إلزامية';
  END IF;

  FOR bad IN
    SELECT r.rolname
    FROM (VALUES ('authenticated'::name)) r(rolname)
    WHERE NOT has_schema_privilege(r.rolname, 'auth', 'USAGE')
       OR NOT has_function_privilege(r.rolname, uid_oid, 'EXECUTE')
  LOOP
    RAISE EXCEPTION 'ASSERTION FAILED: الدور % لا يملك متطلبات اعتماده المباشر على auth.uid() (EXECUTE على الدالة الفعلية + USAGE على schema auth كشرط مبدئي محافظ) — USING لسياسة profiles_select_own سيفشل وقت التشغيل للمستخدم المصادق — لا GRANT تلقائي: أوقف واتخذ قراراً يدوياً', bad;
  END LOOP;

  RAISE NOTICE 'Assertion N PASS: authenticated has EXECUTE on the exact auth.uid() (ordinary scalar function) and USAGE on auth (conservative prerequisite check)';
END $$;

-- 5ب) استعلامات عرض معلوماتية — للمطابقة اليدوية فقط.
--     ⚠️ حدود الضمان (v27): كما هي — على الجدولين وفي لحظة
--     تنفيذ المعاملة، ولا تثبت ما خارج فحوص الـ Assertions.
--     (v28) المطابقة المتوقعة: المانح المسجل لكل منحة جديدة
--     = مالك الكائن حصراً (وليس المنفذ superuser).

SELECT tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN ('profiles', 'support_tickets');

-- السياسات النهائية — (v31) qual وwith_check تُقرأ كنص أصلي
SELECT
  p.tablename,
  p.policyname,
  p.permissive,
  p.roles,
  p.cmd,
  p.qual AS using_expr,
  p.with_check AS with_check_expr
FROM pg_policies p
WHERE p.schemaname = 'public'
  AND p.tablename IN ('profiles', 'support_tickets')
ORDER BY p.tablename, p.policyname;

SELECT
  c.relname AS table_name,
  CASE WHEN a.grantee = 0 THEN 'PUBLIC' ELSE a.grantee::regrole::text END AS grantee,
  pg_get_userbyid(a.grantor) AS grantor,
  a.privilege_type,
  a.is_grantable
FROM pg_class c
LEFT JOIN LATERAL aclexplode(c.relacl) a ON true
WHERE c.relnamespace = 'public'::regnamespace
  AND c.relname IN ('profiles', 'support_tickets')
ORDER BY c.relname, grantee, a.privilege_type;

SELECT
  c.relname AS table_name,
  att.attname AS column_name,
  CASE WHEN a.grantee = 0 THEN 'PUBLIC' ELSE a.grantee::regrole::text END AS grantee,
  pg_get_userbyid(a.grantor) AS grantor,
  a.privilege_type,
  a.is_grantable
FROM pg_class c
JOIN pg_attribute att ON att.attrelid = c.oid AND att.attacl IS NOT NULL
CROSS JOIN LATERAL aclexplode(att.attacl) a
WHERE c.relnamespace = 'public'::regnamespace
  AND c.relname IN ('profiles', 'support_tickets')
ORDER BY c.relname, att.attname, grantee, a.privilege_type;

-- الدالة public.is_admin() بالتوقيع المثبت: المالك + الخصائص
-- الأمنية + الجسم + مؤشر طريقة التخزين (prosrc/prosqlbody — v28)
SELECT r.rolname AS function_owner,
       p.prosecdef AS security_definer,
       p.proconfig::text AS settings,
       l.lanname AS language,
       p.provolatile AS volatility,
       p.prosrc AS body_source,
       (p.prosqlbody IS NOT NULL) AS parsed_body_stored,
       has_table_privilege(r.rolname, 'public.profiles', 'SELECT')
         AS owner_can_select_profiles
FROM pg_proc p
JOIN pg_roles r ON r.oid = p.proowner
JOIN pg_language l ON l.oid = p.prolang
WHERE p.proname = 'is_admin'
  AND p.pronamespace = 'public'::regnamespace
  AND p.pronargs = 0
  AND p.prorettype = 'boolean'::regtype;

SELECT
  pg_get_userbyid(p.proowner) AS function_owner,
  (SELECT pg_get_userbyid(c.relowner)
     FROM pg_class c
     WHERE c.relnamespace = 'public'::regnamespace
       AND c.relname = 'profiles') AS profiles_owner,
  (r.rolsuper OR r.rolbypassrls) AS bypasses_rls_by_role,
  has_table_privilege(r.rolname, 'public.profiles', 'SELECT')
    AS owner_can_select_profiles,
  (SELECT c.relforcerowsecurity
     FROM pg_class c
     WHERE c.relnamespace = 'public'::regnamespace
       AND c.relname = 'profiles') AS profiles_rls_forced
FROM pg_proc p
JOIN pg_roles r ON r.oid = p.proowner
WHERE p.proname = 'is_admin'
  AND p.pronamespace = 'public'::regnamespace
  AND p.pronargs = 0
  AND p.prorettype = 'boolean'::regtype;

SELECT r.rolname AS role_name, t.tbl AS table_name,
  has_table_privilege(r.rolname, 'public.' || t.tbl, 'SELECT') AS can_select,
  has_table_privilege(r.rolname, 'public.' || t.tbl, 'INSERT') AS can_insert,
  has_table_privilege(r.rolname, 'public.' || t.tbl, 'UPDATE') AS can_update,
  has_table_privilege(r.rolname, 'public.' || t.tbl, 'DELETE') AS can_delete
FROM (VALUES ('anon'), ('authenticated')) AS r(rolname)
CROSS JOIN (VALUES ('profiles'), ('support_tickets')) AS t(tbl)
ORDER BY r.rolname, t.tbl;

SELECT r.rolname AS role_name, c.col AS column_name,
  has_column_privilege(r.rolname, 'public.support_tickets', c.col, 'INSERT') AS can_insert,
  has_column_privilege(r.rolname, 'public.support_tickets', c.col, 'UPDATE') AS can_update
FROM (VALUES ('anon'), ('authenticated')) AS r(rolname)
CROSS JOIN (VALUES ('id'), ('kind'), ('message'), ('contact'),
                   ('user_agent'), ('app_version'), ('status'), ('created_at')) AS c(col)
ORDER BY r.rolname, c.col;

-- ACL لدالة public.is_admin() بعد القفل — بالتوقيع المثبت
-- المتوقع: authenticated=EXECUTE واحدة بالضبط (is_grantable=false،
-- بمانح = مالك الدالة) + المالك فقط إن كانت له منحة
SELECT
  CASE WHEN a.grantee = 0 THEN 'PUBLIC' ELSE a.grantee::regrole::text END AS grantee,
  pg_get_userbyid(a.grantor) AS grantor,
  a.privilege_type,
  a.is_grantable
FROM pg_proc p
LEFT JOIN LATERAL aclexplode(p.proacl) a ON true
WHERE p.proname = 'is_admin'
  AND p.pronamespace = 'public'::regnamespace
  AND p.pronargs = 0
  AND p.prorettype = 'boolean'::regtype;

-- نتيجة متوقعة كاملة (يثبتها نجاح الـ Assertions A–N و0د ضمن
-- حدودها الموثقة أعلاها — على الجدولين وفي لحظة المعاملة):
-- بنية الجدولين:     0د S1-S4 PASS (NOTICE) — كما في
--                    migration-02 (وprofiles بتطابق تام: الستة
--                    بالضبط — v30)
-- الأدوار (0أ-1):    anon وauthenticated موجودان وrolsuper=false
--                    وrolbypassrls=false لحظة التنفيذ (v31)
-- pg_tables:         profiles=true، support_tickets=true
-- السياسات (4 فقط):  بأزواج (جدول، اسم) المسموحة وبأوامرها
--                    وأدوارها وشروطها الصحيحة (Assertion B)
-- جدول ACL:
--   جميع المنح المباشرة لغير المالك مطابقة للنمط المحدد.
--   صفوف مالك الكائن مستثناة من فحوص G1/H3 وفق التصميم.
-- عمود ACL:
--   جميع المنح المباشرة لغير المالك مطابقة للنمط المحدد.
--   صفوف مالك الكائن مستثناة من فحوص H3 وفق التصميم.
-- العضويات:          صفر صفوف (Assertion K — احترازي)
-- صلاحيات الـ schema: anon وauthenticated يمتلكان USAGE على
--                    public (Assertion L — فحص فقط)
-- auth لمالك الدالة: مالك is_admin يمتلك USAGE على public
--                    (v33) + USAGE على auth + EXECUTE على
--                    auth.uid() المحلولة بالمعرف (v33/v36:
--                    دالة عادية scalar)
--                    (Assertion M — فحص فقط، بلا GRANT تلقائي)
-- auth للمصادق:      authenticated يمتلك EXECUTE على الدالة
--                    الفعلية auth.uid() (v33/v36: دالة عادية
--                    scalar) + USAGE على auth (v34: شرط مبدئي
--                    محافظ للوصول/حل الأسماء — يفحصه المقرر
--                    صراحةً ولا يُدَّعى إعادة فحصه زمنياً) —
--                    اعتماده المباشر في USING لـ
--                    profiles_select_own (Assertion N — فحص
--                    فقط، بلا GRANT تلقائي)
-- is_admin:          دالة واحدة بالتوقيع المثبت، SECURITY
--                    DEFINER، search_path فارغ، sql، STABLE،
--                    جسم مطابق (مسار prosrc غير الفارغ) أو
--                    إيقاف يدوي (مسار prosqlbody)، وسياق بلا
--                    هوية معترف بها مؤكد صراحةً (فحص وجود
--                    schema auth أولاً عبر to_regnamespace
--                    — v34 — ثم auth.uid() IS NULL) ثم نتيجة
--                    false — فحص محدود السياق: لا يثبت سلوك
--                    المستخدم المصادق العادي ولا الإدمن ولا
--                    تدفق الإدمن الكامل، ولا يغني عن اختبار
--                    المستخدمين الفعليين مستقبلاً (Assertion C
--                    + v36: توقيع auth.uid() مُثبت مسبقاً:
--                    بلا وسائط، دالة عادية scalar، ترجع uuid)
--                    + ACL: authenticated=EXECUTE
--                    واحدة بـ is_grantable=false وبمانح = مالك
--                    الدالة + المالك فقط (Assertion F)
-- مالك الدالة:       SELECT على profiles + تجاوز RLS بالقاعدة
--                    الآمنة (Assertions D وE)
-- has_table_privilege: anon كلها false؛ authenticated SELECT فقط
--                    (Assertion I)
-- has_column_privilege: INSERT×5 للدورين؛ UPDATE=status فقط لـ
--                    authenticated (Assertion J)

COMMIT;
-- عند نجاح كل الـ Assertions (A–N) يصل التنفيذ إلى COMMIT ويُثبت
-- كل شيء ضمن حدود الضمان الموثقة أعلاها.
--
-- ⚠️ المعالجة اليدوية عند أي فشل (v27/v32): المعاملة تُلغى كاملة
-- تلقائياً. لا توجد معالجة وحيدة أو تلقائية — الإجراء المناسب
-- يعتمد على سبب الفشل وهوية المانح الباقي وهوية المالك
-- وصلاحيات المنفذ وقواعد REVOKE (GRANTED BY أداة ممكنة في بعض
-- الحالات فقط). كل الإجراءات = قرار يدوي بعد مراجعة، وبلا
-- CASCADE ولا أي إجراء يمس أدواراً أو منحاً أو قيوداً أو
-- صلاحيات schema أخرى إلا بموافقة صريحة ومراجعة مستقلة. أرسل
-- رسالة الخطأ كاملة مع نتائج القسم 5ب قبل أي إجراء.
