# سجل تنفيذ Migration 04 — navigation_checkpoints (v3.3) — المعتمد النهائي

**التاريخ:** 2026-11-22 — **الحالة: منفذة بنجاح على الحية، والتحقق الـ12 بندًا ناجح.**

## 1. النسخة المعتمدة والمنفذة
- Migration: `supabase/migration-04-navigation-checkpoints.sql`
- Version: **v3.3** — عدد الأسطر: 554
- SHA256: `7cf0de4b9983a218ec1c2af73524a3403ac8992333afd58dee4d2f98d2b70c46`
- v3.2 مؤرشفة في `_phase_mig04_v32_backup/` (SHA256 `d0e5ae8139ade06a223955593153a2ecb6fe73782ad3c445cbad06dd9789b721`) ولم تعد النسخة المعتمدة للتنفيذ.
- إصلاح v3.3 الأساسي: REVOKE EXECUTE للدالتين `enforce_cp_node_student()` و`enforce_node_demotion_guard()` من `PUBLIC, anon, authenticated, service_role` (مع بقاء postgres) — سبب الإصلاح: default privileges في Supabase تمنح EXECUTE للدوال الجديدة وأوقف ذلك تنفيذ v3.2 الأولى (`GUARD و توقف: 6 منحة EXECUTE`).
- سجل المقارنة: diff محصور في 3 مواضع (الترويسة، سطرا REVOKE + تعليقهما، تعليق الحالة) — موثق في رسائل الإعداد.

## 2. التنفيذ
- عبر Supabase SQL Editor بيد المستخدم (المسار أ) — النتيجة الظاهرة: `Success. No rows returned`.
- تحقق قرائي مستقل فوري عبر PostgREST: الجدول 200 بصفر صفوف، الأعمدة الممنوحة SELECT ينجح، `id` و`select=*` يرفضان بـ401/42501، `navigation_nodes` سليم بعيناته.

## 3. نتائج التحقق النهائي (كتلة الـ12 بندًا — SELECT فقط)
| البند | النتيجة |
|---|---|
| 1. جدول navigation_checkpoints | موجود |
| 2. RLS | `true/false` — مفعّلة وFORCE RLS غير مفعّل |
| 3. Policies | `cp_admin_insert:INSERT`, `cp_admin_update:UPDATE`, `cp_select_public:SELECT` |
| 4. Constraints (9) | `ck_cp_floor_in_building`, `ck_cp_node_in_floor`, `ck_cp_node_requires_floor`, `ck_cp_status`, `fk_cp_building`, `fk_cp_floor`, `fk_cp_node`, `navigation_checkpoints_pkey`, `uq_cp_code` |
| 5. Indexes (3) | `idx_cp_node_id`, `navigation_checkpoints_pkey`, `uq_cp_code` |
| 6. Triggers | `trg_cp_node_access_guard`, `trg_node_demotion_guard` |
| 7. Event Trigger | `trg_cp_rls_force_veto` |
| 8. Guard Function ACL | الدالتان: EXECUTE لـpostgres فقط |
| 9. Column Grants | anon: SELECT×7؛ authenticated: SELECT×7 + INSERT×7 + UPDATE×7+`updated_at`؛ لا صلاحيات على أعمدة غير متوقعة |
| 10. Checkpoint rows | 0 |
| 11. Navigation nodes | 37 |
| 12. is_uniway_admin() | نسخة واحدة بدون معاملات |

### حدود تفسير النتائج (موثقة كما اعتمدت)
- صفر صفوف متوقع — لم تُنشأ QR checkpoints بعد.
- 37 عقدة يثبت ثبات العدد، لا مقارنة كاملة لمحتوى كل عقدة.
- البند 12 يثبت وجود النسخة وحدها، لا فحص تعريفها الكامل.
- أثناء التحقق ظهر خطأ `contype` (نوع `"char"`) وأصلِح بالتحويل `contype::text` — **تصحيح لاستعلام التحقق فقط**، ليس Migration جديدة ولا إعادة تشغيل.
- الاستعادة الكاملة من النسخ الاحتياطي (30 نوفمبر 2026) **لم تُختبر بنجاح** محليًا (غياب `supabase_vault` محليًا)؛ أُثبت فقط: قراءة الأرشيف وفهرسته وتوليد SQL منه. النسخة الاحتياطية لا تشمل ملفات Storage الفعلية.

## 4. القرار النهائي
**Migration 04 v3.3: منفذة بنجاح وفق الأدلة المتاحة — تُغلق مراجعة ما بعد التنفيذ.**

## 5. قيود العمل المعمول بها من الآن
- لا إعادة تشغيل Migration 04.
- لا Migration جديدة أو إصدار جديد من تلقاء النفس — موافقة مستقلة وصريحة لكل تغيير DB.
- لا تعديل `profiles` أو سياسات RLS الحالية أو `is_uniway_admin()`.
- لا حساب أدمن.
- لا QR checkpoints أو بيانات تجريبية.
- الاحتفاظ بـ: v3.3، أرشيف v3.2، SHA256SUMS.txt، سجلات الاختبار المحلي `_t14_sync_tests/results/`، وسجل الـdiff، ونتائج التحقق.

## 6. ما بعد التنفيذ (خارج النطاق حتى توجيه جديد)
snapshot الكاش، إنشاء نقاط حقيقية واحدة واحدة بمراجعة المستخدم، ربط QrProvider في التطبيق.
