# UNIWAY — نموذج Walk-to-Map (مسار المشي ← تحسين الخرائط)

**التاريخ:** 2026-12-04 · **مرحلة:** تَقصٍّ + نموذج معزول OFFLINE — **صفر** تعديل على الإنتاج، Supabase/RLS، الخرائط الموجودة (SVG/جرافات)، خريطة الملحق، ملفات CAD أو PoC.

---

## 1. فحص الكود والتوافق الحاضر (قبل أي تعديل — بلا تغيير ملفات)

| فحص | النتيجة | الحكم |
|---|---|---|
| `@capacitor/android 9.0.0` + `@capacitor/core 9.0.0` | موجود (ركّن اضمحلال الحصان) | سلامة |
| minSdk 26 / targetSdk 37 (`vars.gradle`) | يدعم ARCore الحدّ (24+؛ 26 أفضل) | ✅ متوافقة شرط النسخة |
| `@capacitor/geolocation` (مكان حي) | مسجّل بالملك تشغيل ع cheer؛ لا يعتمد على GPS داخل دوري | مطابق لمتطلب (3) |
| **ARCore dependencies** (com.google.ar:core) في gradle/manifests | **صفر** — غير موجود | يُضاف لاحقًا فقط بعد تفادي القيود (انظر §3) |
| إذن `CAMERA` في AndroidManifest | **غير موجود** — نحتاجه للـARCore | ⛔ **حاجز (blocker)** — يتطلب تعديل manifest (لن أقوم به هذه المرحلة) |
| إذن `ACTIVITY_RECOGNITION` (لِخطوة/StepCounter) | غير موجود | ⛔ حاجز — العمل الحالي في النموذج يستبدل بـ DeviceMotion (موجود بلا إذن إضافي) |
| عقد إذن المستخدم (runtime) | — | ال النموذج الأسلِع بدأ الطلب؛ نتيجة أن طلب الحكم في بيئة test (Chromium headless): **denied** → النموذج توقف بأمان (وفرنا مسارًا آمنًا) |
| توافق **الجهاز** الحقيقي | **NOT TESTED** — كل فحص الجهاز (دعم Play Services for AR ودعم المستشعرات) يتطلب هذا المستعمل تشغيل النموذج على جهازه | مسطر الدور |

## 2. الجدوى: ARCore & VIO

### الحكم الأولي
- **ARCore متوافق مرشّحًا تقنيًا** مع تكوين المشروع 100% **بعد** حلّ 3 حواجز (پرائح: dependency في gradle، إذن CAMERA، والتثبيت/تحديث خدمات AR (Google Play Services for AR) على الجهاز).
- **VIO عبر ARCore هو الحل الأمثل لملاحة داخلية** (tracking state + longitude camera-based pose، drift معتدل 1-2% عادةً لل) — بقواعد معروفة من الأدبيات: **توثِثَ في النموذج أولًا ثم تقِس الميداني**. لا نُقرّar بأن الجهاز يعمل حتى مسَ المستخدم.

### مسار التكامل الموسصّى (Recommended integration approach)
1. **إضافة إذن CAMERA** في AndroidManifest (تعديل ملف manifest — سيُدرَج لاحقًا فقط بموافقتك).
2. **إضافة `com.google.ar:core:1.4x` + `compileOptions`/Java 8+** في `app/build.gradle`.
3. **Capacitor Plugin سكّر (Java)** باسم مثلي `@uniway/arcore-pose`:
   ```
   // AndrPlugin.java: opens ARCore Session, forwards ARFrame camera pose
   // each frame poll: pose(translation+rotation), tracking state (TRACKING/PAUSED/STOPPED),
   // light estimate, camera intrinsics — exposed to JS via plugin listeners.
   ```
   JS API: `startSession()`, `stopSession()`, `onPose(cb)`، `getTrackingState()` — تحوى `raw pose`.
4. **opts الطريق الآمن:** مَرات إذن الكاميرا ممنوعة ⇒ fallback إلى المستشعرات فقط كما في النموذج. tracking loss ⇒ حفظ نقطة unpuntual + "relocalization" ووضع علامة `tracking_lost`.
5. **مقياس:** إحداثيات ARCore بالأمتار أصلًا (VIO scale محدّد) ⇒ يعالِج مشكلة معايرة مقياس DXF؛ ومع تومان على `scale_calibration` تحجب الإجمالية معايرة اندماج ممرر (do not invent).

### الإغلاق بديل (المستشعرات فقط — بدون كاميرا) — النموذج الحالي
- devicemotion + deviceorientation: تسمح بِنسخًا أولية (بدون GPS داخلية) — لكن drift عالي (بدون تصحيح Visually Inertial)، **لذا النموذج يُسجِّل `confidence=LOW`** ويُطالِب المستخدم سنّ قياس ميجا (من تقرير سابق؛ يُنصح أن يكون لنشر مسودة تمهيدية لا ملاحة).
- هذا الحل أولَ شمول: `_walkmap_prototype/index.html` (بدون أذونات كاميرا؛ زرّه يعمل في WebView الحالي بلا تعديل تكوين).

## 3. الحواجز (Blockers) — قبل إدخال الاعتماديات أو تعديل تكوين المشروع

| # | الحجم | التأثير إن لم يُحلّ |
|---|---|---|
| B1 | يتطلب Google Play Services for AR مُثبَتًا (أو سوق) على جهاز المستخدم — **فحص الجهاز غير مُتحقق من هنا** | ARCore لن يمثلرك؛ VIO مستحيل على الأجهزة غير المدعومة |
| B2 | إذن `CAMERA` runtime + تعديل `AndroidManifest.xml` | الكاميرا لا تُدخل؛ ARCore لا يبدأ |
| B3 | إضافة dependency `com.google.ar:core` إلى gradle (تغيير بنية) | وأثناء tab الأمان، أي إدخالها الآن يضاهي قيود المرحلة |
| B4 | عمل `ACTIVITY_RECOGNITION` للـSensorManager-based step counter — بديل `devicemotion` يعمل بلا هذا الإذن | ليس حاجزًا للأداة الراهنة |
| B5 | فحص GPU/الجهاز الحقيقي من البيئة HERE غير مُمكن — الجهاز الفعلي فحصًا الوحيد | تقييم الأداء الحيّ يترتب على المستخدم |

**لا نُدخل أي dependency والتغيير الآن** — المخاطر على التعامل Chromium preview: (deny إذن) الحقل بnaنيات أمان تعمل (إيقاف بأمان، لا جلسة زائفة).

## 4. النموذج الجاهز (Isolated prototype) — `_walkmap_prototype/`

| الملف | الغرض |
|---|---|
| `index.html` | **المُسجِّل** — start/pause/resume/stop + علامات يدوية + JSON export + حفظ محلي (localStorage). حاليًا يعمل بمستشعرات WebView (devicemotion/orientation) **بلا GPS ولا ARCore**. |
| `overlay_viewer.html` | **عارض مساراتُ فوق SVG** — يستقبل SVG + JSON جلسة؛ يرسم العلامات (entrance/door/corridor/stairs/elevator) كطبقة تحقق بشرية. **لا يرسم المسارَ تلقائيًا** إلّا بعد معايرة مقياس (scale_factor_meters_per_unit) لأن القاعدة تتفادى False precision. |
| `session_schema.json` | الأطر الموثّقة (fields + قيود) |
| `session_template_empty.json` | نموذج تطبيق ممَثل فارغ حقيقي |
| `example_session_SYNTHETIC_DEMO.json` | **عيّنة UI فقط، مُعلَّمة صراحةً SYNTHETIC_DEMO — ليست قياسات حقيقية ولا تُنقل للقاعدة والتجارب الميدانية** |

### تشديد الصوضعي المنفذ في اختبار الويب (Chromium headless):
- الـUI فُتح حيًّا: أزرار التشغيل (ابدأ→ إيقاف مؤقت → استئناف → إيقاف) تعمل مع مسار ذهاب-إياب:
  - `requestPermission()` → **denied** ⇒ `confidence = DENIED` + issue `motion_permission_denied` + **لا جلسة زَائفة** (سلوك مأمون حُقيقي في عدم الإذن).
  - `mark()` (باب/مدخل/ممر/سلم/مصعد) يُسجّل إحداثية/ثقة "ASSUMED_POSITION" — كما فُحص به على front.
  - **Pause → Resume → Stop** والحالة، حفظ localStorage (uniwalk_session_*) و stated summary JSON output.
  - screenShots (معاينة): `browser-artifacts/browser-screenshot-127-0-0-1-mx84hrs2-28ab35f6.png`

## 5. الإخراج الحسّي (accuracy & drift — تصريف مُدقق)

- **النموذج Al сейчас sensors_only_v1:** الانجذابتر E-000 (بلا تصحيح Visually Inertial). نصف دورة السير بسجّل: مساحة إصلاح دقيقة لا يُحرَّك مقابل أي drifting لكل خطوة – الرس三级 التصريف في المؤقتات:
  - `scale_calibration = UNVERIFIED`
  - `confidence = LOW (مستشعرات فقط, بلا ARCore)`
  - إنشاء `raw_observations` (بلا تحُّشيم) وتثبيت علامات `ASSUMED_POSITION` بدلاً من ادعاء لحظة دقيقة.
- **ARCore (عند تطبيقه لاحقًا واستعمال جهاز يدعمه):** المقياس متريًا (VIO)؛ drift النموذجي <2% بشرادة مسافات قصيرة. التقرير ينفّذ عرض `tracking_state` و `light_estimate` — إذا صعُب البُارد (low-light) أو فقد التتبع، يُنفَّذ `pause` + تسجيل `tracking_lost` (اختياري) وإعادة التحويل بدقة الحالة (state) مُثعَرة من المستخدم.
- **وفق القاعدة:** لا نُعلى غرفة/جدار/باب إلا بقرار مرجع ميداني. الرسم لا يحرك أي شيء تلقائيًا.

## 6. القيود (Limitations)

1. لا يعمل الجهاز غير المُدرج في whitelist ARCore (فحص الجهاز حتمي على الحدث الحقيقي).
2. بدون كاميرا، drift العالي: النموذج الحالي يوثّق الإحداثيات كحُكل، لا كأصداء موثقة — يجب أن تُسحبها الأدوات مراجعةً يدويًا (Overlay).
3. التسجّل بو comprehension السماء داخلية فقط (بدون GPS) — ✔ متطلب رقم 3.
4. الـoverlay يعمل بإخراج ملفات محلي — لا ربط بالقاعدة، لا تعديل بالأصول.
5. السّلم والمهبط: الحقول النائبة الأولية في sessions (حسّاسية) أقل دقة؛ يُنصح ببدء ARCore بأسرع ما يمكن.

## 7. الخطوات التالية (Next steps)

1. **المستخدم يشغّل النموذج أولًا على جهاز حقيقي** (هاتف Android) ويقيس مسافة معروفة (مثل قاعة) للتحقق من الصدع الّي نحسبه.
2. الموافقة على تغيير المشروع (إذن الكاميرا + dependency ARCore — مع أخذ درجة maturities)` + تشبيه المستخدم المتطلب Play Services for AR بالإجراءات المعتادة.
3. بناء Capacitor plugin `@uniway/arcore-pose` بحد أقصى: تشغيل/إيقاف/tene Tracking pose/camera.
4. ملائم عميقة: دمج مسار مُحسَّن (ARCore coords + step counter) للخريطة SVG subnet المسيحية.
5. تصدير جميع obs إلى جسيمات `walkmap_observations.json` على `{marks, thresholds}` فقط ثم مقارنة بيدويًا بالملف CAD.

## الحالة النهائية (Summary)

| البند | الحالة |
|---|---|
| نموذج مُسجِّل (بدون ARCore، UserMotion-safe) | **سليم** — يعمل ويُصدّر JSON |
| عارض overlay فوق SVG | **سليم** — بطبقة علامات بشرية (لا رباط خريطة أوتوماتيكي) |
| توثيق Integration ARCore Capacitor Plugin | **وُثِّق** (بحاجة موافقتك قبل أي تكوين) |
| تجربة الجهاز الحقيقي | **BLOCKED — يحتاج أجهزتك (جهاز Android حقيقي)** |
| تحقق مقياس جيّم الحقيقي | **NOT TESTED** (بحاجة معايرة ميدانية) |
