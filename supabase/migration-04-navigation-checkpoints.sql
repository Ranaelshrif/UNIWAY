-- =============================================================================
-- Migration 04 — navigation_checkpoints (نقاط تحقق QR لنظام الملاحة الهجين)
-- الإصدار: v3.3 (تصحيح ACL لدوال الحماية ضد منح default privileges في Supabase) — حالة الملف: للمراجعة فقط، غير منفذ
-- لا يُشغّل إلا بموافقة صريحة منفصلة، واختبارات T1–T4 تظل غير منفذة، ولا يُوصف
-- ضمان التزامن بأنه مثبت عمليًا قبل تنفيذها في بيئة اختبار منفصلة وبموافقة مستقلة.
-- المرجع الأدمن المعتمد (بحسم صاحبة المشروع من فحص SQL Editor الحي):
--   public.is_uniway_admin()
--     OID = 17796 | owner = postgres | LANGUAGE sql | STABLE | SECURITY DEFINER
--     search_path = 'public' | الجسم: فحص profiles عبر auth.uid() و role='admin'
--     EXECUTE حاليًا: PUBLIC + anon + authenticated + service_role (لا يُعدَّل هنا)
--     public.is_admin(): غير موجودة في القاعدة الحية — محسومة خارج الاعتماد
-- -----------------------------------------------------------------------------

BEGIN;

-- =============================================================================
-- القسم أ 【تحقق فقط — لا يُنشئ شيئًا】 حراس المرجع الأدمن
-- =============================================================================

-- A1: خصائص public.is_uniway_admin() الحية + مقارنة الجسم بالتعريف المرجعي المعتمد
-- 🔴 حدود المطابقة المرجعية (موثقة): التطبيع والمقارنة النصية هنا حارس
--    fail-closed للتعريف المعتمد حرفيًا — وليس تحليلًا دلاليًا عامًا لكل SQL.
--    التكافؤ المقبول = صياغتا المرجع المرخص فقط؛ أي صياغة حية أخرى = توقف
--    ومراجعة يدوية (الحارس يطبع الجسم الحي المطبّع لتحديث المرجع خطوة واحدة).
--    المساواة التامة تمنع أي منطق إضافي (مثل OR true) لكنها لا تكتشف بدائل
--    دلالية مكتوبة بنص مختلف عن المرجع المرخص.
-- 🔴 المرجع المرجَّح أدناه يفترض صياغة حية يجب تأكيدها أثناء المراجعة من مخرجات
--    SQL Editor؛ عند عدم التطابق يطبع الحارس الجسم الحي المطبَّع كاملًا لتحديث
--    المرجع المرخص خطوة واحدة — المساواة تامة بعد التطبيع (تمنع أي منطق إضافي
--    مثل OR true أو شروط منح صلاحية أخرى).
DO $$
DECLARE
  v_owner text; v_lang text; v_definer boolean; v_volat "char";
  v_settings text[]; v_body text; v_norm text; v_args text; v_rettype text;
BEGIN
  SELECT pg_get_userbyid(p.proowner), l.lanname, p.prosecdef, p.provolatile,
         p.proconfig, coalesce(p.prosrc, ''), pg_get_function_identity_arguments(p.oid),
         format_type(p.prorettype, NULL)
  INTO v_owner, v_lang, v_definer, v_volat, v_settings, v_body, v_args, v_rettype
  FROM pg_proc p
  JOIN pg_language l ON l.oid = p.prolang
  WHERE p.pronamespace = 'public'::regnamespace
    AND p.proname = 'is_uniway_admin' AND p.pronargs = 0;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'GUARD A1 توقف: public.is_uniway_admin() غير موجودة — المرجع الأدمن مفقود';
  END IF;
  IF v_owner <> 'postgres' THEN
    RAISE EXCEPTION 'GUARD A1 توقف: مالك الدالة % وليس postgres', v_owner;
  END IF;
  IF v_lang <> 'sql' THEN
    RAISE EXCEPTION 'GUARD A1 توقف: لغة الدالة % وليست sql', v_lang;
  END IF;
  IF v_volat <> 's' THEN
    RAISE EXCEPTION 'GUARD A1 توقف: الدالة ليست STABLE';
  END IF;
  IF v_definer IS NOT TRUE THEN
    RAISE EXCEPTION 'GUARD A1 توقف: الدالة ليست SECURITY DEFINER';
  END IF;
  IF v_args <> '' THEN
    RAISE EXCEPTION 'GUARD A1 توقف: توقيع الدالة ليس صفر وسائط (%)', v_args;
  END IF;
  -- مقارنة باسم النوع المعروض format_type (prorettype) — الاسم الداخلي pg_type.typname
  -- هو 'bool' وليس 'boolean'، والمرجع 'boolean' هو الاسم النهائي الصحيح.
  IF v_rettype <> 'boolean' THEN
    RAISE EXCEPTION 'GUARD A1 توقف: الدالة لا تُعيد boolean';
  END IF;

  -- proconfig: عنصر واحد بالكامل وقيمته 'search_path=public' حرفيًا
  -- (لا تُقبل أي إعدادات إضافية إطلاقًا — مطابق للحالة الحية المعتمدة)
  IF coalesce(array_length(v_settings, 1), 0) <> 1 OR v_settings[1] IS DISTINCT FROM 'search_path=public' THEN
    RAISE EXCEPTION 'GUARD A1 توقف: proconfig يجب أن يتكون من عنصر واحد بالضبط: search_path=public — الحالة: %', v_settings;
  END IF;

  -- تطبيع الجسم: إزالة التعليقات (كتل + أسطر) ثم كل المسافات ثم الفاصلة
  -- الختامية ثم بادئة public. — ثم المساواة التامة مع المرجع المرخص.
  v_norm := lower(v_body);
  v_norm := regexp_replace(v_norm, '/\*.*?\*/', '', 'gs');
  v_norm := regexp_replace(v_norm, '--[^\n]*', '', 'g');
  v_norm := regexp_replace(v_norm, '\s+', '', 'g');
  v_norm := regexp_replace(v_norm, ';+$', '');
  v_norm := regexp_replace(v_norm, 'public\.', '', 'g');

  -- المرجع المرخص (بعد نفس التطبيع) — صياغتان متكافئتان دلاليًا فقط:
  IF v_norm <> 'selectexists(select1fromprofileswhereprofiles.id=auth.uid()androle=''admin'')'
     AND v_norm <> 'selectexists(select1fromprofileswhereid=auth.uid()androle=''admin'')' THEN
    RAISE EXCEPTION
      'GUARD A1 توقف: الجسم الحي لا يطابق التعريف المرجعي المعتمد بعد التطبيع. الجسم الحي المطبَّع: % — أكّده من SQL Editor وحدّث المرجع المرخص في الحارس (بدون تعديل الدالة الحية)',
      v_norm;
  END IF;
END $$;

-- A2: الدالة مستخدمة فعليًا في سياسات RLS لـprofiles (الاستخدام الحي المعتمد)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    WHERE pol.polrelid = 'public.profiles'::regclass
      AND ( position('is_uniway_admin' in lower(pg_get_expr(pol.polqual, pol.polrelid))) > 0
         OR position('is_uniway_admin' in lower(pg_get_expr(pol.polwithcheck, pol.polrelid))) > 0 )
  ) THEN
    RAISE EXCEPTION 'GUARD A2 توقف: الدالة غير مستخدمة في سياسات profiles كما تم التحقق — الحالة تغيرت';
  END IF;
END $$;

-- A3: منع تظليل الكائنات عبر search_path='public' للمرجع:
--     anon وauthenticated لا يملكان CREATE على public
DO $$
BEGIN
  IF has_schema_privilege('anon', 'public', 'CREATE') THEN
    RAISE EXCEPTION 'GUARD A3 توقف: anon يملك CREATE على public — خطر تظليل search_path';
  END IF;
  IF has_schema_privilege('authenticated', 'public', 'CREATE') THEN
    RAISE EXCEPTION 'GUARD A3 توقف: authenticated يملك CREATE على public — خطر تظليل search_path';
  END IF;
END $$;

-- A4: 🔒 لا تعديل ACL للدالة المرجعية (قيد صاحبة المشروع):
--     EXECUTE الواسع الحالي يبقى كما هو — الدالة تُعيد boolean فقط وتستخدم
--     فعليًا في سياسات profiles الحية. أي تضييق لاحق يمر بمراجعة أثر
--     مستقلة على سياسات profiles — خارج نطاق هذه الـMigration.

-- =============================================================================
-- القسم ب 【تحقق فقط】 ملكية الجداول الأب وغياب FORCE RLS
-- =============================================================================

-- B1: ملكية postgres لـnavigation_nodes وfloors (لا تُعدَّل — تحقق فقط)
DO $$
DECLARE v_owner text;
BEGIN
  SELECT pg_get_userbyid(c.relowner) INTO v_owner
  FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public' AND c.relname = 'navigation_nodes';
  IF v_owner IS NULL OR v_owner <> 'postgres' THEN
    RAISE EXCEPTION 'GUARD B1 توقف: navigation_nodes مملوكة لـ% وليس postgres', coalesce(v_owner,'؟');
  END IF;
  SELECT pg_get_userbyid(c.relowner) INTO v_owner
  FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public' AND c.relname = 'floors';
  IF v_owner IS NULL OR v_owner <> 'postgres' THEN
    RAISE EXCEPTION 'GUARD B1 توقف: floors مملوكة لـ% وليس postgres', coalesce(v_owner,'؟');
  END IF;
END $$;

-- B2: لا FORCE RLS على navigation_nodes (شرط نافذة رؤية حراس التزامن)
DO $$
BEGIN
  IF (SELECT relforcerowsecurity FROM pg_class
      WHERE oid = 'public.navigation_nodes'::regclass) THEN
    RAISE EXCEPTION 'GUARD B2 توقف: FORCE RLS مفعّل على navigation_nodes — يُعمى حراس التزامن';
  END IF;
END $$;

-- =============================================================================
-- القسم ج 【إنشاء مشروط】 فهارس التفرد المركبة على الجداول الأب
-- التشديد: الفهرس المطابق يجب أن يكون unique + valid + ready + immediate
-- وبلا تعبيرات/شرط جزئي — وإلا يُعامل كغير مطابق وتُطبق قاعدة تعارض الاسم
-- =============================================================================

DO $$
DECLARE v_count int;
BEGIN
  -- ج: فهرس فريد صالح على floors (id, building_id)
  SELECT count(*) INTO v_count
  FROM pg_index i
  JOIN pg_class c ON c.oid = i.indrelid
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public' AND c.relname = 'floors'
    AND i.indisunique AND i.indisvalid AND i.indisready AND i.indimmediate
    AND i.indpred IS NULL AND i.indexprs IS NULL
    AND i.indnkeyatts = 2   -- أعمدة مفتاح = 2 بالضبط
    AND i.indnatts = 2      -- إجمالي أعمدة الفهرس = 2 بالضبط (يستبعد INCLUDE)
    AND array_length(i.indkey::int2[], 1) = 2
    AND (SELECT string_agg(a.attname, ',' ORDER BY o.ord)
         FROM unnest(i.indkey::int2[]) WITH ORDINALITY AS o(attnum, ord)
         JOIN pg_attribute a ON a.attrelid = i.indrelid AND a.attnum = o.attnum) = 'id,building_id';
  IF v_count = 0 THEN
    IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
               WHERE n.nspname = 'public' AND c.relname = 'uq_cp_floors_id_building') THEN
      RAISE EXCEPTION 'GUARD ج توقف: اسم uq_cp_floors_id_building موجود بتعريف مختلف أو فهرس غير صالح — توقف بأمان';
    END IF;
    CREATE UNIQUE INDEX uq_cp_floors_id_building ON public.floors (id, building_id);
  END IF;

  -- ج: فهرس فريد صالح على navigation_nodes (id, floor_id)
  SELECT count(*) INTO v_count
  FROM pg_index i
  JOIN pg_class c ON c.oid = i.indrelid
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public' AND c.relname = 'navigation_nodes'
    AND i.indisunique AND i.indisvalid AND i.indisready AND i.indimmediate
    AND i.indpred IS NULL AND i.indexprs IS NULL
    AND i.indnkeyatts = 2   -- أعمدة مفتاح = 2 بالضبط
    AND i.indnatts = 2      -- إجمالي أعمدة الفهرس = 2 بالضبط (يستبعد INCLUDE)
    AND array_length(i.indkey::int2[], 1) = 2
    AND (SELECT string_agg(a.attname, ',' ORDER BY o.ord)
         FROM unnest(i.indkey::int2[]) WITH ORDINALITY AS o(attnum, ord)
         JOIN pg_attribute a ON a.attrelid = i.indrelid AND a.attnum = o.attnum) = 'id,floor_id';
  IF v_count = 0 THEN
    IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
               WHERE n.nspname = 'public' AND c.relname = 'uq_cp_nav_nodes_id_floor') THEN
      RAISE EXCEPTION 'GUARD ج توقف: اسم uq_cp_nav_nodes_id_floor موجود بتعريف مختلف أو فهرس غير صالح — توقف بأمان';
    END IF;
    CREATE UNIQUE INDEX uq_cp_nav_nodes_id_floor ON public.navigation_nodes (id, floor_id);
  END IF;
END $$;

-- =============================================================================
-- القسم د 【إنشاء】 جدول navigation_checkpoints
-- 🔴 بنية v3: كل قيود الـFK (البسيطة والمركبة) تُضاف بعد حرس د-2 (تحقق
--    وجود الأعمدة وتوافق الأنواع أولًا) — لا FK داخل CREATE TABLE.
-- =============================================================================

-- (إنشاء صريح بلا IF NOT EXISTS — إعادة التشغيل تفشل بصوت عالٍ، فشل-مغلق)
CREATE TABLE public.navigation_checkpoints (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  -- الرمز عشوائي فقط — لا يحمل node_id أو أي بيانات (قاعدة معتمدة)
  code          text NOT NULL CONSTRAINT uq_cp_code UNIQUE,
  building_id   text NOT NULL,
  floor_id      text,
  node_id       text,
  label_ar      text NOT NULL,
  location_desc text,
  status        text NOT NULL DEFAULT 'active'
                CONSTRAINT ck_cp_status CHECK (status IN ('active','disabled')),
  -- أرشفة إدارية فقط — بلا FK (لا يُنشأ حساب أدمن هنا)
  created_by    uuid,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now(),
  -- سلسلة الاتساق التعريفية (FK NO ACTION الافتراضي = حذف العقدة المرتبطة ممنوع)
  CONSTRAINT ck_cp_node_requires_floor CHECK (node_id IS NULL OR floor_id IS NOT NULL)
);

COMMENT ON TABLE public.navigation_checkpoints IS
  'نقاط تحقق QR للنظام الهجين: الرمز عشوائي فقط؛ البيانات (المبنى/الدور/العقدة) تُجلب من هنا بعد التحقق';

-- RLS على مستوى الصف (لا FORCE — شرط نافذة رؤية الحراس، مؤكد أدناه)
ALTER TABLE public.navigation_checkpoints ENABLE ROW LEVEL SECURITY;

CREATE POLICY cp_select_public ON public.navigation_checkpoints
  FOR SELECT USING (true);

CREATE POLICY cp_admin_insert ON public.navigation_checkpoints
  FOR INSERT WITH CHECK (public.is_uniway_admin());

CREATE POLICY cp_admin_update ON public.navigation_checkpoints
  FOR UPDATE USING (public.is_uniway_admin()) WITH CHECK (public.is_uniway_admin());

-- لا سياسة DELETE إطلاقًا → الحذف عبر API مستحيل (سجل التدقيق محفوظ)

-- 🔒 تأكيد عدم FORCE بعد الإنشاء
DO $$
BEGIN
  IF (SELECT relforcerowsecurity FROM pg_class
      WHERE oid = 'public.navigation_checkpoints'::regclass) THEN
    RAISE EXCEPTION 'GUARD د توقف: FORCE RLS مفعل على navigation_checkpoints بعد الإنشاء';
  END IF;
END $$;

-- فهرس دعم فحص الحراس والـFK
CREATE INDEX idx_cp_node_id ON public.navigation_checkpoints (node_id);

-- =============================================================================
-- القسم د-2 【تحقق ثم إنشاء】 وجود الأعمدة + توافق الأنواع لكل أزواج الـFK
-- (البسيطة والمركبة) ثم إضافة القيود كلها بعد التحقق
-- =============================================================================

DO $$
DECLARE
  v_missing text;
  v_mismatch text;
BEGIN
  -- د-2 أ: وجود كل عمود مطلوب (أعمدة الأب + أعمدة checkpoints المعنية)
  --        — وجود كل عمود يُثبت أولًا برسالة تسميه صراحة
  SELECT string_agg(p.lbl, ' ; ') INTO v_missing
  FROM (VALUES
    ('public.navigation_checkpoints','building_id','checkpoints.building_id'),
    ('public.navigation_checkpoints','floor_id','checkpoints.floor_id'),
    ('public.navigation_checkpoints','node_id','checkpoints.node_id'),
    ('public.buildings','id','buildings.id'),
    ('public.floors','id','floors.id'),
    ('public.floors','building_id','floors.building_id'),
    ('public.navigation_nodes','id','navigation_nodes.id'),
    ('public.navigation_nodes','floor_id','navigation_nodes.floor_id')
  ) p(rel, col, lbl)
  WHERE NOT EXISTS (
    SELECT 1 FROM pg_attribute a
    WHERE a.attrelid = p.rel::regclass AND a.attname = p.col
      AND a.attnum > 0 AND NOT a.attisdropped
  );
  IF v_missing IS NOT NULL THEN
    RAISE EXCEPTION 'GUARD د-2 توقف: أعمدة مفقودة قبل بناء الـFK — %', v_missing;
  END IF;

  -- د-2 ب: توافق الأنواع لكل أزواج الـFK — البسيطة والمركبة — بمقارنة
  --        NULL-safe (IS DISTINCT FROM على atttypid وatttypmod) ورسالة لكل زوج.
  --        (مضمون التغطية: خطوة أ أثبتت وجود الأعمدة، فلا يمكن لـCROSS JOIN
  --        LATERAL أن يحذف زوجًا فيخفيه بصمت)
  SELECT string_agg(p.lbl, ' ; ') INTO v_mismatch
  FROM (VALUES
    ('building_id','public.buildings','id',
     'buildings.id ↔ checkpoints.building_id (FK بسيطة)'),
    ('floor_id','public.floors','id',
     'floors.id ↔ checkpoints.floor_id (FK بسيطة)'),
    ('node_id','public.navigation_nodes','id',
     'navigation_nodes.id ↔ checkpoints.node_id (FK بسيطة)'),
    ('building_id','public.floors','building_id',
     'floors.building_id ↔ checkpoints.building_id (FK مركبة)'),
    ('floor_id','public.navigation_nodes','floor_id',
     'navigation_nodes.floor_id ↔ checkpoints.floor_id (FK مركبة)')
  ) p(cp_col, rel, pcol, lbl)
  CROSS JOIN LATERAL (
    SELECT a.atttypid, a.atttypmod FROM pg_attribute a
    WHERE a.attrelid = 'public.navigation_checkpoints'::regclass
      AND a.attname = p.cp_col AND a.attnum > 0 AND NOT a.attisdropped
  ) c
  CROSS JOIN LATERAL (
    SELECT a.atttypid, a.atttypmod FROM pg_attribute a
    WHERE a.attrelid = p.rel::regclass AND a.attname = p.pcol
      AND a.attnum > 0 AND NOT a.attisdropped
  ) f
  WHERE c.atttypid IS DISTINCT FROM f.atttypid
     OR c.atttypmod IS DISTINCT FROM f.atttypmod;
  IF v_mismatch IS NOT NULL THEN
    RAISE EXCEPTION 'GUARD د-2 توقف: عدم توافق أنواع أزواج الـFK — %', v_mismatch;
  END IF;
END $$;

-- د-2 ج: إضافة كل قيود الـFK بعد اجتياز الحرس (NO ACTION الافتراضي)
ALTER TABLE public.navigation_checkpoints
  ADD CONSTRAINT fk_cp_building FOREIGN KEY (building_id) REFERENCES public.buildings (id);

ALTER TABLE public.navigation_checkpoints
  ADD CONSTRAINT fk_cp_floor FOREIGN KEY (floor_id) REFERENCES public.floors (id);

ALTER TABLE public.navigation_checkpoints
  ADD CONSTRAINT fk_cp_node FOREIGN KEY (node_id) REFERENCES public.navigation_nodes (id);

ALTER TABLE public.navigation_checkpoints
  ADD CONSTRAINT ck_cp_floor_in_building FOREIGN KEY (floor_id, building_id)
    REFERENCES public.floors (id, building_id);

ALTER TABLE public.navigation_checkpoints
  ADD CONSTRAINT ck_cp_node_in_floor FOREIGN KEY (node_id, floor_id)
    REFERENCES public.navigation_nodes (id, floor_id);

-- =============================================================================
-- القسم هـ 【إنشاء】 صلاحيات الأعمدة (REVOKE ثم GRANT — إلزامي ضد المنح الافتراضية)
-- =============================================================================

REVOKE ALL ON public.navigation_checkpoints FROM PUBLIC, anon, authenticated;
-- (service_role يُترك كما هو عمدًا — ثقافة migration-03: لا يُفترض ولا يُسحب تلقائيًا)

-- قراءة عامة: أقل الأعمدة اللازمة فقط — created_by/created_at/updated_at مخفية عن API
GRANT SELECT (code, status, building_id, floor_id, node_id, label_ar, location_desc)
  ON public.navigation_checkpoints TO anon, authenticated;

-- كتابة إدارية (تقصرها RLS فعليًا على is_uniway_admin):
GRANT INSERT (code, building_id, floor_id, node_id, label_ar, location_desc, status),
      UPDATE (code, building_id, floor_id, node_id, label_ar, location_desc, status, updated_at)
  ON public.navigation_checkpoints TO authenticated;

-- =============================================================================
-- القسم و 【إنشاء】 دالتا الحماية (PL/pgSQL حصريًا — SECURITY DEFINER — search_path='')
-- =============================================================================

-- W1: حارس ربط/إعادة تفعيل checkpoint بعقدة طلابية + قفل صف العقدة (حسم السباق)
-- 🔴 يغطي مسار إعادة التفعيل: يُطلق أيضًا عند تغيير status، ويعيد فحص
--    الحالة الحية للعقدة المرتبطة وقت الإعادة (وليس وقت الربط الأصلي).
CREATE OR REPLACE FUNCTION public.enforce_cp_node_student()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_status text;
BEGIN
  IF NEW.node_id IS NULL THEN
    RETURN NEW;  -- نقطة بلا عقدة: VALID_NO_NODE — لا تُعد نقطة انطلاق دقيقة (قاعدة معتمدة)
  END IF;
  -- قفل FOR UPDATE: نقطة التسلسل مع أي UPDATE تخفيض متزامن على نفس العقدة.
  -- يعيد أحدث إصدار مُثبت للصف بعد الانتظار (سلوك موثق تحت READ COMMITTED)،
  -- لذا فحص الحالة هنا يرى التخفيض الذي مُثبت قبل هذا الحارس حتى لو بدأ بعده.
  SELECT access_status INTO v_status
  FROM public.navigation_nodes
  WHERE id = NEW.node_id
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'CP GUARD: العقدة % غير موجودة — الربط مرفوض', NEW.node_id;
  END IF;
  -- 🔴 NULL-safe: v_status IS DISTINCT FROM يرفض أيضًا NULL صريحًا في العمود
  --    (لا يُفترض NOT NULL دون حرس يثبته — والدخول بNULL مرفوض من فشل-مغلق)
  IF v_status IS DISTINCT FROM 'STUDENT_ACCESS' THEN
    RAISE EXCEPTION 'CP GUARD: العقدة % حالتها % وليست STUDENT_ACCESS — الربط/الإعادة مرفوضان', NEW.node_id, coalesce(v_status, 'NULL');
  END IF;
  RETURN NEW;
END $$;

-- W2: حارس تخفيض العقدة — ممنوع ما دامت checkpoints نشطة مرتبطة بها
CREATE OR REPLACE FUNCTION public.enforce_node_demotion_guard()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_count integer;
BEGIN
  SELECT count(*) INTO v_count
  FROM public.navigation_checkpoints
  WHERE node_id = NEW.id AND status = 'active';
  IF v_count > 0 THEN
    RAISE EXCEPTION 'NODE GUARD: العقدة % مرتبطة بـ % نقطة نشطة — عطّلها أولًا ثم خفّض', NEW.id, v_count;
  END IF;
  RETURN NEW;
END $$;

-- 🔴 تغطية إعادة التفعيل: status ضمن أعمدة الإطلاق — أي تغيير نحو 'active'
--    يُطلق W1 الذي يعيد فحص العقدة الحية بقفل FOR UPDATE (يتزامن بأمان مع W2).
CREATE TRIGGER trg_cp_node_access_guard
BEFORE INSERT OR UPDATE OF node_id, floor_id, status ON public.navigation_checkpoints
FOR EACH ROW WHEN (NEW.node_id IS NOT NULL)
EXECUTE FUNCTION public.enforce_cp_node_student();

-- 🔒 🔒 🔒 التحذير الحاسم: EXECUTE على الدالتين يُفحص وقت إنشاء الـTrigger فقط
-- (بواسطة المنفذ = postgres المالك)، لا عند كل تشغيل — لذا لا GRANT لأي دور.
CREATE TRIGGER trg_node_demotion_guard
BEFORE UPDATE OF access_status ON public.navigation_nodes
FOR EACH ROW WHEN (OLD.access_status = 'STUDENT_ACCESS'
                    AND NEW.access_status IS DISTINCT FROM 'STUDENT_ACCESS')
EXECUTE FUNCTION public.enforce_node_demotion_guard();

-- 🔒 تأكيد ACL الدالتين: لا EXECUTE لأي دور غير المالك (يشمل service_role)
-- 🔴 v3.3: Supabase يضبط ALTER DEFAULT PRIVILEGES يمنح EXECUTE على كل دالة جديدة
--    لـanon/authenticated/service_role — وREVOKE FROM PUBLIC وحده لا يزيل تلك المنح
--    الصريحة (كشفها حرس و في المحاولة الأولى على الحية: 6 منحات = دالتان × 3 أدوار).
--    لا حاجة لأي GRANT: EXECUTE على دوال الـTrigger يُفحص وقت إنشاء الـTrigger
--    بواسطة المنفذ (postgres المالك) لا عند كل تشغيل.
REVOKE EXECUTE ON FUNCTION public.enforce_cp_node_student()
  FROM PUBLIC, anon, authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.enforce_node_demotion_guard()
  FROM PUBLIC, anon, authenticated, service_role;
DO $$
DECLARE v_bad int;
BEGIN
  -- فحص صريح لكل منح EXECUTE في الـACL: المقبول الوحيد = المالك (postgres)
  SELECT count(*) INTO v_bad
  FROM pg_proc p
  JOIN LATERAL aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a ON true
  WHERE p.pronamespace = 'public'::regnamespace
    AND p.proname IN ('enforce_cp_node_student','enforce_node_demotion_guard')
    AND a.privilege_type = 'EXECUTE'
    AND a.grantee <> (SELECT oid FROM pg_roles WHERE rolname = 'postgres');
  IF v_bad > 0 THEN
    RAISE EXCEPTION 'GUARD و توقف: % منحة EXECUTE لأدوار غير المالك على دوال الحماية', v_bad;
  END IF;
  -- فحص فعلي للدورين الخطرين (يشمل وراثة العضويات): يجب أن يكونا بلا EXECUTE
  IF has_function_privilege('anon', 'public.enforce_cp_node_student()'::regprocedure, 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.enforce_cp_node_student()'::regprocedure, 'EXECUTE')
     OR has_function_privilege('service_role', 'public.enforce_cp_node_student()'::regprocedure, 'EXECUTE')
     OR has_function_privilege('anon', 'public.enforce_node_demotion_guard()'::regprocedure, 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.enforce_node_demotion_guard()'::regprocedure, 'EXECUTE')
     OR has_function_privilege('service_role', 'public.enforce_node_demotion_guard()'::regprocedure, 'EXECUTE') THEN
    RAISE EXCEPTION 'GUARD و توقف: EXECUTE فعّال لغير المالك على دوال الحماية';
  END IF;
END $$;

-- =============================================================================
-- القسم ز 【إنشاء — طبقة إنفاذ اختيارية معتمدة مبدئيًا】 منع FORCE RLS مستقبلًا
-- (event trigger يرفض أي ALTER يفعّل FORCE على الجدولين — لا يقيّد إدارة RLS الأخرى)
-- =============================================================================

CREATE OR REPLACE FUNCTION public.veto_cp_force_rls()
RETURNS event_trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  rec record;
  v_force boolean;
  v_cp regclass;
  v_node regclass;
BEGIN
  -- 🔴 حصن المطابقة: مرجع الجدولين يُحسم مرة واحدة قبل الحلقة، وكل ناتج
  --    to_regclass() NULL (جدول غير موجود) يُعالج صراحة أدناه — فلا تتحول
  --    المطابقة إلى ناتج NULL غير محسوم عبر IN مع عناصر NULL.
  v_cp   := to_regclass('public.navigation_checkpoints');
  v_node := to_regclass('public.navigation_nodes');
  FOR rec IN SELECT * FROM pg_event_trigger_ddl_commands()
  LOOP
    -- نقطة الدخول: أوامر DDL على جدولينا فقط — بمطابقة objid (oid موثوق)
    -- مع بوابة object_type='table'. لا اعتماد على object_identity وحده:
    -- صياغته تتفاوت (تأهيل/اقتباس)، لذا فهو دليل عرض في الرسالة لا شرط مطابقة.
    -- فحص صريح: rec.objid IS NOT NULL — أمر جدول بلا oid لا يمكن أن يكون
    -- هدفًا محسومًا، ويُتخطى صراحةً (لا مطابقة غامضة).
    CONTINUE WHEN rec.object_type IS DISTINCT FROM 'table';
    CONTINUE WHEN rec.objid IS NULL;
    IF (v_cp IS NOT NULL AND rec.objid = v_cp)
       OR (v_node IS NOT NULL AND rec.objid = v_node) THEN
      SELECT relforcerowsecurity INTO v_force FROM pg_class WHERE oid = rec.objid;
      -- فشل-مغلق: FORCE مفعل أو الحالة غير قابلة للتحديد (NULL) → رفض الأمر
      IF v_force IS DISTINCT FROM false THEN
        RAISE EXCEPTION
          'CP VETO: FORCE RLS مفعّل أو حالة غير قابلة للتحديد على الجدول المستهدف (oid=%, identity=%) — الأمر مرفوض (وثيقة التصميم)',
          rec.objid, rec.object_identity;
      END IF;
    END IF;
  END LOOP;
END $$;

-- 🔒 تأكيد وجود الجدولين قبل إنشاء الـEvent Trigger (توقف برسالة واضحة)
DO $$
BEGIN
  IF to_regclass('public.navigation_checkpoints') IS NULL THEN
    RAISE EXCEPTION 'GUARD ز توقف: public.navigation_checkpoints غير موجود — لا يُنشأ الـEvent Trigger';
  END IF;
  IF to_regclass('public.navigation_nodes') IS NULL THEN
    RAISE EXCEPTION 'GUARD ز توقف: public.navigation_nodes غير موجود — لا يُنشأ الـEvent Trigger';
  END IF;
END $$;

CREATE EVENT TRIGGER trg_cp_rls_force_veto ON ddl_command_end
  EXECUTE FUNCTION public.veto_cp_force_rls();

COMMIT;

-- =============================================================================
-- 🔴 اختبار المعاملتين المتزامنتين المطلوب قبل الاعتماد النهائي (لم يُنفذ بعد):
-- ---------------------------------------------------------------------------
-- (هذا تعهد اختبار، لا ادعاء إنجاز — لا يُعتبر التصميم مُثبتًا دون تنفيذه)
-- التسلسل المطلوب (بجلستين حقيقيتين، READ COMMITTED الافتراضي):
--   T1 «الربط أولًا»: A: BEGIN; INSERT checkpoint(node=N) — B: BEGIN; UPDATE node
--      demote N. المتوقع: A يثبت أولًا → B ينتظر قفل الصف → بعد تثبت A يرى حارس
--      B نقطة نشطة → فشل B بخطأ NODE GUARD.
--   T2 «التخفيض أولًا»: B يخفّض ويُثبت → حارس A (FOR UPDATE) يعيد القراءة
--      بعد الانتظار فيرى الحالة المخفَّضة → فشل A بخطأ CP GUARD.
--   T3 «إعادة التفعيل المتزامنة»: checkpoint معطلة + عقدة سليمة؛ A: تفعيل،
--      B: تخفيض — المتوقع في الترتيبين: أحدهما يفشل بضمانة القفل نفسها.
--   T4 «إعادة تفعيل بعد تخفيض مكتمل»: متوقع فشل فوري بـCP GUARD.
-- 🔴 ضمان الرؤية الموثق أدناه تحليل نظري فقط — لا يُوصف بأنه مثبت عمليًا
--    قبل تنفيذ T1–T4 في بيئة اختبار منفصلة وبموافقة مستقلة.
-- 🔴 ضمان الرؤية (تحليل): حارس W2 ينتظر قفل صف العقدة «قبل» تنفيذ أمره
--    الداخلي، وأمر EXISTS داخل PL/pgSQL يأخذ snapshot جديدًا لحظة تنفيذه
--    تحت READ COMMITTED → يرى تثبيت A الحاصل أثناء انتظاره. الضمان مرتبط
--    بـREAD COMMITTED تحديدًا (الافتراضي) — تغيير مستوى العزل يبطل التحليل.
-- =============================================================================

-- =============================================================================
-- 🔴 حالة هذا الملف: v3.3 — مُصحّح ومُجهَّز للمراجعة — غير منفذ — لا يُشغل إلا بموافقة
-- منفصلة، وقبله اختبارات T1–T4 الحية أعلاه (بإذن وصول إداري وبيئة منفصلة).
-- ما بعد التنفيذ (خارج هذا الملف): توليد snapshot الكاش، إنشاء نقاط حقيقية
-- واحدة واحدة بمراجعة صاحبة المشروع، وربط QrProvider في التطبيق.
-- =============================================================================
