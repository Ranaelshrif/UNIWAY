# UNIWAY — تقرير تكامل الهوية البصرية (Brand Implementation Report)

**التاريخ:** 2026-12-04 · **الحالة:** مكتمل (تكامل متحكَّم بعد الموافقة الصريحة)

> **حدود هذا التقرير:** فحوص المتصفح تمت على Vite dev/build عبر متصفح آلي — **ليست اختبار جهاز حقيقي**. لم يُبنَ APK جديد بعد تغييرات أندرويد الموارد (انظر §6).

---

## 1. نطاق التنفيذ (ما تغيّر وما لم يتغيّر)

**لم يتغيّر (مطابقة للقيود):**
- منطق المصادقة/الأدوار/الموافقات، Supabase/RLS/الصلاحيات، قاعدة البيانات — بلا أي لمسة.
- منطق التنقل، `CampusMap`، `IndoorNavView`، `navigationService`، بيانات الخرائط — بلا تغيير.
- الشعار الأصلي `public/assets/aistudio/…8889eb42.png` — **بلا استبدال**؛ يظهر كما هو في Navbar وMoreView عبر `UniwayLogo.jsx` (المسار نفسه، نفس الأبعاد h-40px).
- لا إعادة تصميم تخطيطات؛ لا دالة حُذفت.

**تغيّر (tokens + CSS + موردان):**

| الملف | التغيير |
|---|---|
| `src/index.css` | `--app-primary: #635EA4`، `--app-primary-hover: #524D8F` (فاتح) · `--app-primary-text: #1B1C28` (داكن — إصلاح تباين من 3.16 إلى 5.34) · `--hero-card-bg: #7772B5→#635EA4` · tokenان جديدان: `--brand-gradient-signature` (تدرّج الشعار المستخرج، فاتح/داكن) و`--card-primary-highlight-bg` (`#6A65B0→#5D58A2` فاتح / `#8E89D0` داكن) · `--sans/--heading` تبدأ بـ Outfit |
| `index.html` | إضافة `Outfit:wght@400..800` إلى رابط Google Fonts |
| `src/utils/themeManager.js` | لوحة accent «خزامى هادئ»: `primary: #635EA4`، `primaryHover: #524D8F` (كانت تُطبّق inline وتتجاوز CSS) — بقية اللوحات (Sage/Deep Ink) لم تُمس |
| `src/components/auth/AuthFlow.jsx` | بطاقة «إنشاء حساب جديد» في AuthHome: خلفية `var(--card-primary-highlight-bg)` + `text-[var(--app-primary-text)]` (كانت `text-white` مثبتة = 3.16:1 في الداكن) — كل بقية الأزرار تورث `--app-primary` تلقائيًا |
| `src/components/more/MoreView.jsx` | شريحة `#7772B5` الصغيرة (نص أبيض 10px) → خلفية `#635EA4` (نفس النص المعروض، تباين 5.73) |

**أصول أندرويد المحدّثة (موارد فقط):**
- `android/app/src/main/res/mipmap-{mdpi,hdpi,xhdpi,xxhdpi,xxxhdpi}/ic_launcher.png` + `ic_launcher_round.png` + `ic_launcher_foreground.png` — من `brand/uniway-app-icon-512.png`.
- `android/app/src/main/res/drawable/splash.png` + `drawable-port-*` + `drawable-land-*` — من `brand/uniway-splash-1280.png` (بخط Tajawal حقيقي).

## 2. الأصول المتكاملة (مسارات وأبعاد دقيقة)

| الأصل | الأبعاد | أين استُخدم |
|---|---|---|
| `brand/uniway-app-icon-512.png` | 512×512 | mipmaps الأندرويد (48–192px) |
| `brand/uniway-app-icon-512-dark.png` | 512×512 | احتياطي معتمد (غير مدمج) |
| `brand/uniway-splash-1280.png` | 1280×640 | splash drawables (480–1600px) |
| `brand/uniway-logo-{1024,512,256}.png` | 1024×571 / 512×285 / 256×143 | معتمدة، غير مدمجة بعد (الشعار الأصلي هو المعروض) |
| `brand/uniway-logo-original.png` | 2676×1492 | Master — مرجع فقط |

**فحوص الأصول:** شفافية ✓ (لا خلفيات غير مقصودة) · النسبة 1.794:1 محفوظة ✓ · التمركز وحاشية الأمان في الأيقونة ~33% ✓ · Splash بمركزية رأسية مضبوطة (الشعار مرفوع 20px ليوازن سطر النص).

## 3. الخطوط (RTL/LTR)

- `--sans: 'Outfit','Tajawal','Cairo',…` — اللاتينية Outfit، والعربية Tajawal (Outfit لا يحوي محارف عربية، فالسقوط تلقائي داخل نفس العنصر — مُتحقق بصريًا: «Theme & Identity» و«v2.0» Outfit، والنص العربي Tajawal).
- RTL/LTR: يُدار بـ`dir="rtl"` على `<html>` + `dir="ltr"` على حقول البريد/كلمة المرور (قائم، لم يُمس).

## 4. نتائج البناء وQA

| الفحص | النتيجة |
|---|---|
| `npx tsc --noEmit` | **PASS** |
| `npm run lint` (= tsc) | **PASS** |
| `npx vite build` | **PASS** (2.4s؛ تحذير chunk >500KB معروف مسبقًا) |
| ‎`--app-primary` فعلية في DOM | `#635EA4` ✓ |
| font-family فعلي | يبدأ بـOutfit ✓ |
| overflow أفقي 390/768/1024 (AuthHome، فاتح+داكن، iframes same-origin) | **0px** في الستة ✓ |
| الوضع الداكن | بطاقة AuthHome: Ink على `#8E89D0` = 5.34:1 ✓ (قبل: أبيض 3.16:1) |
| الوضع الفاتح | بطاقة AuthHome: أبيض على `#6A65B0→#5D58A2` ≥ 5.1:1 ✓ (قبل: 4.32:1 AA-large) |
| تباين كل الاقترانات | جدول WCAG في `UNIWAY_BRAND_REVIEW.md` §4 (لم يتغير) |
| شعار Navbar/MoreView | كما هو (نفس الأصل) ✓ |
| Splash | Tajawal حقيقي، تناسب 1280×640 ✓ |

**المقارنة البصرية قبل/بعد:** `brand/qa/UNIWAY_BRAND_QA_COMPARISON.html` (+ لقطات `brand/qa/before-*.png` و`after-*.png`).

## 5. ما لم يُختبر (صدق كامل)

- **جهاز حقيقي:** NOT TESTED — لا اختبار جهاز في هذه الجولة؛ الأيقونة/Splash في موارد أندرويد لم تُبنَ في APK جديد.
- **قارئ شاشة (a11y):** NOT TESTED.
- خطوط Outfit داخل WebView الأندرويد (يتطلب اتصالًا بشبكة لجلب Google Fonts أو تضمين الخطوط محليًا لاحقًا).

## 6. تبعيات ونواقص معلقة

1. **إعادة بناء APK** (`npx cap sync android` + `assembleDebug`) لنشر الأيقونة/الـSplash الجديدة — **انتبه:** `vite build` يُفرغ `dist/` فيجب إعادة ملفات `dist/walkmap/` (5 ملفات من `_walkmap_prototype/`) قبل أي sync (أُعيدت بالفعل في هذه الجولة، ومُنسوخة أيضًا إلى `android/app/src/main/assets/public/walkmap/`).
2. تضمين خطوط Outfit/Tajawal محليًا (woff2) بدل Google Fonts ليعمل التطبيق offline بنفس الخط.
3. تباين AA-large فقط يبقى في ترويسات gradient داكنة قائمة (SupportModal، IndoorNavView، MoreView hero) — نصوصها عناوين bold كبيرة؛ إن طُلب AA كامل تُدارق لاحقًا.
4. `--brand-gradient-signature` معرّف لكنه غير مستخدم بعد في مكونات (جاهز للبوسترات/الهيدرات المستقبلية).

## 7. الملفات المعدّلة (قائمة نهائية)

```
src/index.css                      (tokens: primary, primary-text, hero, gradient tokens, fonts)
index.html                          (Outfit font link)
src/utils/themeManager.js           (lavender accent primary/hover)
src/components/auth/AuthFlow.jsx    (AuthHome highlight card bg + text token)
src/components/more/MoreView.jsx    (#635EA4 chip bg)
android/.../mipmap-*/ic_launcher*.png, ic_launcher_foreground.png
android/.../drawable*/splash.png
brand/*                             (assets + QA comparison)
dist/walkmap/                       (مُعادة — 5 ملفات)
android/.../assets/public/walkmap/  (مُضافة — 5 ملفات)
UNIWAY_BRAND_GUIDELINES.md          (محدّث بحالة القرارات)
UNIWAY_BRAND_IMPLEMENTATION_REPORT.md (هذا التقرير)
```

## 8. تحقق الجهاز الحقيقي (2026-12-04 — بعد التكامل)

**تم** على جهاز Android حقيقي. الخلاصة:
- APK نهائي SHA-256 `47768bf6…cf50a13` (شهادة debug المعروفة)، install -r Success، known-good محفوظ.
- Splash بخط Tajawal ✓ · أيقونة الهوية داخل APK ✓ · دخول طالب حقيقي PASS ✓ · فاتح/داكن PASS ✓
- إصلاح `text-white` (52 موضعًا) مُتحقق بصريًا على الجهاز في الداكن ✓
- Walk-to-Map يفتح ويعمل على الجهاز ✓ — **الجلسة الميدانية (المشي) بانتظار المستخدمة**.
- اختبار الجهاز تم على جهاز حقيقي متاح للاستخدام.
