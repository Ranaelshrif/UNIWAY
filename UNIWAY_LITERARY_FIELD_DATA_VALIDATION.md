# UNIWAY — استقبال وتحقق بيانات المسح الميداني (المبنى الأدبي)

**التاريخ:** 2026-12-03 · **مرحلة تجهيز خط استقبل/تحقق فقط** — لا رسم ملاحة، لا تفعيل، صفر تعديل إنتاج/قاعدة/RLS/ملفات PoC/CAD الأصل/الملحق.

---

## 1. صيغ المدخلات لكل قالب (أصلًا في `_cad_poc/survey/`)

### `measurement_sheet.csv` (قياسات المقياس)
أعمدة: `floor · room_id · cad_label · suggested_wall · cad_candidate_length_dxf_units · measured_actual_meters · cad_reference_room · measured_actual_meters · method · date · notes · scale_factor_meters_per_unit`
- مطلوب لكل صف قياس مُدخل: `floor` صالح (`ground|f1|f2|f3|f4`)، `room_id` معروف في السجل، `measured_actual_meters` رقمًا > 0، `cad_candidate_length_dxf_units` رقمًا > 0.
- `scale_factor_meters_per_unit` يترك فارغًا — **لا يُدخل يدويًا**؛ يُحسب آليًا بعد التحقق.

### `room_verification_register.csv` (تحقق القاعات)
أعمدة: `room_id · floor · cad_label · label_distance_dxf · flagged_lt200_check · physical_label · confirmed_location · door_access_confirmed · verification_status · notes`
- `verification_status` لا يصبح `FIELD_CONFIRMED` إلا مع مملوء (`physical_label` أو `confirmed_location`) أو `door_access_confirmed` صريح.
- القيم الصالحة للحالة: `PENDING_FIELD` (افتراضي) · `FIELD_CONFIRMED` · `MISMATCH` · `UNREACHABLE`.

### `navigation_connectivity_checklist.csv`
أعمدة: `floor · feature_type · from_node_description · to_node_description · cad_reference_room · actual_observation · photo_ref · verified_by · date`
- رفع صِف بـ `actual_observation` مملوءة يعني **ادعاء قياس ميداني** — فيُشترط: `from`/`to` (نصًا وصفيًا) لأنواع `corridor_segment|door|stairs|elevator|accessible_route`، `verified_by`، و `date` منفذًا.
- الفائدة مكانها `actual_observation`: **وصف الواقع الملحوظ، ولا عبارة تحكيمية** (الوصف الواقعي الملاحظ) — لا «يظهر متسقًا على الرسم».

### `field_observations.csv` (ملاحظات حرة)
`date · floor · room_id_or_area · observation_type · description · physical_label_seen · door_seen · corridor_seen · entrance_seen · photo_ref · surveyor · verification_status · notes`
- الملصق الميداني الوحيد: `verification_status` بقيم: `CAD_ONLY` / `FIELD_CONFIRMED`.

**قاعدة الشوند ؛** القوالب المستقبلة توضع في مجلد تم (مثلاً `_cad_poc/survey/_completed_batch1/`) — **على زائدة أن يُشفَ لكل دفعة مجلدًا مستقلًا** لتُقارن دون تعديل مسبقات.

## 2. سكربت التحقق (قابل للتكرار)

`_cad_poc/survey/validate_field_data.py` — Python 3، dependency صفرية (csv/argparse فقط).

### التشغيل
```bash
# واقعي (بعد ملء القوالب في مجلد):
python validate_field_data.py --completed-dir _cad_poc/survey/_completed_batch1 --out validation_report_batch1.json

# توليد عيّنة تقرير ببيانات اصطناعية معلَّمة صراحةً (PASS متوقّع):
python validate_field_data.py --synthetic
```
الناتج: `validation_report.json` + ملخص قصير على stdout (`overall` / `errors` / `warnings` / `scale_status` / `flagged`).

**الناتج للعرض في التقرير:** يجمع 4 تحققات في مخرج JSON عمقًا `validation{room_register, observations, measurements, connectivity}` + `flagged_rooms_priority{count:35}` + `totals{overall}`.

## 3. قواعد التحقق المُطبَّقة

| القاعدة | تصريف |
|---|---|
| **1. الحقول المطلوبة** | error عند: `floor` فارغ/خارج النطاق؛ `measured` غير رقم؛ `status` غير صالح؛ إدخال `FIELD_CONFIRMED` بلا دليل نصّي/ملصق/باب؛ `corridor_segment/door/stairs/elevator/accessible_route` بلا `from`/`to`؛ بلا `verified_by`/`date`. |
| **2. طبقة/قاعة الصحيحة** | error عند: `room_id` غير موجود في `room_verification_register.csv` المرجعي؛ عيبر الطبق غير مطابق (لاحقته في الـID≠floor)؛ قياس بلا مرجع CAD. |
| **3. التكرار** | warning عند: صف بنفس `(room_id, physical_label, confirmed_location)`؛ ملاحظة مطابقة نصيًا بنفس `(floor, area, type, description)`. |
| **4. قياسات ناقصة** | warning عند: صف مرشح قياس بلا قياس متري (يبقى غير محسوم). |
| **5. قياس غير متسق/مشكوك** | warning عند: عامل `m/c` خارج النطاق المعقول (وحدات مضَاعِف 100/1000؟) أو قيمة ≤ 0 (error). |
| **6. اتصال غير مُثبت** | error عند `actual_observation` بدون `from`/`to`؛ warning عند بلا `verified_by`/`date`. **لا تُظام `node`/graph إطلاقًا** — تخزين نصّي تنويهي. |
| **7. انتقال الحالة بالقاعة** | لا تحوّل لـ`FIELD_CONFIRMED` إلا بدليل فعلٍ مُدخل؛ تحذير عند أدلة مُدخلة والحالة PENDING (يفضل التحديث). القياس الحال PENDING يهنّئ إلى عدم التغير آليًا. |

## 4. قاعدة قبول المقياس (والتطبيق العملي)

1. **قياسان مستقلان ضمن ±2%** على نفس الطابق ⇒ عامل مؤقت (provisional).
2. **قياس ثالث من طابق آخر** يقع كذلك داخل ±2% من المتوسط ⇒ `VERIFIED_PROVISIONAL_FIELD`.
3. **قبل ذلك: `UNVERIFIED`** — دائمًا القيمة الافتراضية.

التطبيق حي (اختبار الدالة بمصنوعات اصطناعية):
- زوج 0.079433 و0.079585 (فرق ≈0.2%) + ثالث من f1 0.080081 (فرق ≈0.8%) ⇒ **VERIFIED_PROVISIONAL_FIELD, factor=0.079433**.
- زوج بفرق >2% أو غياب الثالث ⇒ **UNVERIFIED** ويبقى ما هو عليه.

> **ملايح ذهبية:** `VERIFIED_PROVISIONAL_FIELD` ليَه مقياسًا واقعيًا مُصمتًا أمانًا؛ ما يزال مرتبطًا بداية مشاريع (حاسوبية). لا يُدرَج في القاعدة ولا في مخرجات الإنتاج في هذه المرحلة.

## 5. تقرير أولوية القاعات المرشحة يدويًا (FLAG_REVIEW — 35)

السكربت يُخرج في `flagged_rooms_priority.roms` كل الـ35 قاعة (id/floor/cad_label/dist) من السجل المرجعي. تُبقى كاللائحة القائمة بالكامل حتى تجرّ muedana فريق المسح مقابل أولوية سبيل تنفيذه ميدانيًا (لا حذف ولا إعادة فرز automée).

## 6. عينة تقرير التحقق من بيانات اصطناعية

**التشغيل:** `python validate_field_data.py --synthetic` ⇒ `sample_validation_report.json` **+ مجلد `_cad_poc/survey/_synthetic_sample/`** بمالع كامل من البيانات اصطناعية إلزاميًا **بيان مجموع مسُمّى `README_SYNTHETIC.txt`** (ترجمة: أب_Paragraph التفصيل أدناه).

```json
{
  "data_kind": "SYNTHETIC_TEST_DATA",
  "totals": { "errors": 0, "warnings": 0, "overall": "PASS" },
  "flagship": { "scale_status": "VERIFIED_PROVISIONAL_FIELD", "accepted_factor": 0.079433 },
  "validation": {
    "room_register": { "rows": 290, "errors": 0, "warnings": 1 },
    "measurements":  { "measurements": 3, "scale_status": "VERIFIED_PROVISIONAL_FIELD", "accepted_factor": 0.079433 },
    "connectivity":  { "filled": 3 },
    "observations":  { "rows": 1 }
  },
  "flagged_rooms_priority": { "count": 35 }
}
```

**اختبار عكسي (سلبي) حي:** أُنشئ مجلد `_synthetic_bad` مؤقتًا ببيانات مصابة قصديًا (قياس بلا مرجع CAD + قاعات بمعرّفات غير معروفة + `FIELD_CONFIRMED` بلا دليل + معرف لا يطابق لاحقة الطابق) ⇒ السكربت أعاد **overall=FAIL / errors=9** برسائل مثل «room_id غير معروف» و«FIELD_CONFIRMED بلا دليل» و«الطابق لا يطابق لاحقة المعرف» — ثم حُذف المجلد المؤقت. إثبات أن القواعد ترفض البدل إليه فعليًا.

> البيانات الاصطناعية موجودة فقط داخل `_synthetic_sample/` (بملف إعلان `README_SYNTHETIC.txt`)؛ ولا يُوزَع منها ولا تُخلط دفات مسح واقعية في `_completed_batch*`.

## 7. تعليمات استقبال المسح الممتلئ (Import instructions)

1. الفريق العودي نسخ بواسطة CSV (Excel بالتشفير UTF-8 BOM — القوالب جاهزة لـذلك).
2. **قواعد النقل:**
   - استعمل المجلد الفوّار آنيًا: `_cad_poc/survey/` — ثم انسخ القوالب إلى `_completed_batchN/` **دون تغيير أسماء الأعمدة أو الترتيب**.
   - في `measurement_sheet.csv`: أدخل رقمًا فقط في `measured_actual_meters` (بأرقام النقطة `.`)؛ **لا تُلملأ `scale_factor_meters_per_unit`**.
   - في `room_verification_register.csv`: لا تُغيّر `room_id/sys`؛ حدث فقط: `physical_label`, `confirmed_location`, `door_access_confirmed` (`نعم_الى_…`), `verification_status`, `notes`.
   - في `navigation_connectivity_checklist.csv`: ادخل السطرون بالوصف، بنوع فقط من قائمة feature_type؛ `verified_by` = اسمك الحقيقي؛ و `date =YYYY-MM-DD`.
   - طيًا: لا تحذف صفًا، ولا تُعدل حساب البريد «فوّرق لصيمة مسح».
3. شغّل التحقق (`--completed-dir …`)؛ **لا يُقبل أي دفعة منها `overall=PASS`** (asp/أي أي «FAIL ⇒ ترجع تصحيhawk»)؛ جميعية not worry the graph.
4. مُلَن (QC) الإدارة المراجعة، أي `batch` يُذعن في كل التقرير (audit trail) عن طريق الحفظ في `_cad_poc/survey/reports/batchN.json`.
5. **التركيمة إلى التطبيق/القاعدة: reserved** — لا يستيز في هذه المرحلة (قيود صريحة).

## 8. العيّنات/الأحداث التي سُجّلت في هذه الجلسة

| التحقق (تشغيل فعلي) | النتيجة |
|---|---|
| عينة اصطناعية (بيانات معلَّمة synthetic) إведения «PASS» | ✅ **overall=PASS**، بدون أخطاء، وscale=VERIFIED_PROVISIONAL_FIELD، flagged=35 |
| عكس الاختبار (بيانات اصطناعية خاطئة: بلا CAD ref + بلا دليل + IDs غير معروفة) تحدّث لـ fail spectacle | ✅ **overall=FAIL / errors=9** — ثم حُذف المجلد مؤقتًا |
| **بيانات ميدانية حقيقية (أول Dفعة)** | **NOT YET RECEIVED** — القالب جاهز؛ لا يقسه التحقق ولا الحالة التي تحث عيّنة حية |

## 9. ما لم يتغير (violations: لا شيء)

- الإنتاج/قاعدة/RLS/migrations/ملف SVG/جرافات/الملحق: صفر تعديل.
- ملفات CAD الأصل وكل مخرجات PoC [`poc_literary_*`] والنسخ الأولي الباقة البكيانة لم تُلمس.
- **لم يُبنَ أي Navigation graph ولا draft، ولم تُفعّل ملاحة الأدبي.**
