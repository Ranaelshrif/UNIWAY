# UNIWAY Brand Guidelines — الهوية البصرية

**التاريخ:** 2026-12-04 · **النوع:** اتفاقية هوية بصرية للمراجعة (لا تُنفَّذ في التطبيق — لم يُمسّ أي كود أو منطق عمل).

---

## 1. Inspection of the actual logo asset

الملف الرسمي المستخدم حاليًا في التطبيق (Navbar، MoreView، UniwayLogo.jsx):

- **المصدر:** `public/assets/aistudio/4b396b47-ab07-4a48-9372-b212aa9e3e5a-removebg-preview__1__8889eb42.png`
- **الحجم الأصلي:** 2676 × 1492 (نسبة عرض:ارتفاع ≈ 1.794:1) — صورة PNG مع قشرة RGBA؛ الظهور: نص «UNIWAY» بتنسيق مربع مائل + نمط طريق/ظلاً متدفق تحت الكلمة.

**مكونات التصميم (من الملف نفسه):**
- كتابة عربية وإن كسرت، حروف صُممت مربعًا معززًا — لا تبديل التنسيق.
- طريق/ظل متدفق أسفل كلمة الاسم (نمط "flow" يشبه الطريق ويميل عبر الواجهة).
- مجموعة ألوان ملتقطة تشبه **خلفية فاتحة مبهجة + بنفسجي/أرجواني** (رئيسي) مع لمسات خفيفة من أبيض وصفر، وطمس فاتح للخلفية.

**الألوان الفعلية المستخرجة من الـasset (تقريبية):**
- خلفية/تظليل كبير: إضاءة صفرية (0,0,0,0) في حدود الصورة؛ الألوان الأكثر انتشارًا على الصورة:
  - أبيض صادق (#FFFFFF) + كريم واطف (≈ #FFF9EF / #FFF7E6)
  - بنفسجي فاتح (≈ #C0B3F0 / #B9B5E8)
  - بنفسجي عميق (≈ #7772B5 / #635EA4)
- الألوان الدقيقة تختلف حسب المنبع (الأصلي يحتوي أنماطًا متعددة) لكن المخطط العام هو: **cream → lavender → lilac → soft pink/lilac/pink → peach → cream**.

---

## 2. Decision: النسخة الأساسية تُحتفظ

- لا يُستبدل الـlogo الحالي.
- الـassets الجديدة (في `brand/`) هي نسخ مصفوفة فقط للاستخدام اللاحق (بطاقة أيقونة 512، Splash 1280×640، نسخ 256/512/1024) — ليست تغييرًا نهائيًا.
- التصديرات:
  - `brand/uniway-logo-original.png` (النسخة الأصلية 2676×1492)
  - `brand/uniway-logo-1024.png` (1024)
  - `brand/uniway-logo-512.png` (512)
  - `brand/uniway-logo-256.png` (256)
  - `brand/uniway-app-icon-512.png` (512×512: خلفية cream + الـlogo مرسوم في المركز)
  - `brand/uniway-splash-1280.png` (1280×640: خلفية cream + الـlogo + خيار نص العنوان)
  - الملف الأصلي متاح أيضًا عند نفس المسار: `public/assets/aistudio/…` (لم يُعدَّل).

## 3. المعايير التقويمية (معايير اتساق)

| المعيار | القيمة |
|---|---|
| Primary (هوية) | Lavender `#7772B5` (مطابق `--color-lavender`) |
| Deep primary | `#635EA4` (`--color-lavender-dark`) |
| Lilac / soft primary | `#B9B5E8` (`--color-lilac`) |
| Sage / pink | `#B8D6C3` (`--color-sage`) |
| Butter / peach | `#F4DDA0` (`--color-butter`) |
| Warm cream bg | `#FFF9EF` |
| Ink (النص) | `#303247` light / `#F7F6FD` dark |
| Gradient (التوقيع الشعري) | فاتح: `linear-gradient(135deg, #B0AFD5, #CABED4, #DCC5D5, #EDDBC1, #FFEBB7, #FFF0C2)` · داكن للبطاقات: `#7772B5 → #635EA4` · بطاقة مميزة: `#6A65B0 → #5D58A2` |
| **لون الزر الأساسي المعتمد** | `#635EA4` (`--app-primary`) مع نص أبيض 5.73:1 AA — `#7772B5` يبقى للديكور والتدرجات والعناوين الكبيرة فقط |

## 4. الـpalettes الموصى

- **Primary palette:** lavender → lilac → ink.
- **Supporting palette:** soft pink `#F4D8E8`، peach `#F6D8A8`، warm cream `#FFF9EF`.
- **Neutral dark:** `#1B1C28` (bg)، `#242636` (surface)، `#373A52` (subtle)، `#3A3D56` (border)، `#F7F6FD` (text).
- **Semantic:** success `#7EA78E`، warning `#E8D092`، error (يتوافق مع هوية التطبيق الحالية).
- **Dark mode:** تكشف نفس الألوان مع lighten (`--app-primary: #8E89D0`) دون أي لون زاهٍ جديد.

## 5. Typography

- **العربية:** Tajawal (المعتمد — مُحمّل من Google Fonts في `index.html`).
- **اللاتينية:** Outfit (المعتمد — أول السلسلة `--sans: 'Outfit','Tajawal',…`؛ Outfit بلا محارف عربية فتسقط العربية إلى Tajawal تلقائيًا — RTL/LTR يُدار بعنصر `dir` القائم).

## 6. Iconography, shapes, borders, shadows

- أيقونات التطبيق مبنية من نفس المسار: gradient lilac/pink/cream (لا أزرار زاهٍ).
- Cards: border ناعم cream (`--app-border`)، radius 16px، shadow خفيف `0 1px 2px rgba(0,0,0,0.06)`.
- الخلفيات الرئيسية: gradient `135deg` من `#7772B5` إلى `#B9B5E8` مع cream text.

## 7. حالة القرارات (بعد الموافقة 2026-12-04)

1. ~~التصديرات في `brand/`~~ → **معتمدة ومتكاملة** (انظر `UNIWAY_BRAND_IMPLEMENTATION_REPORT.md`).
2. ~~معايير اللون~~ → **مستخرجة من بكسلات الشعار** وتوثق في §3.
3. ~~الـgradient كتوقيع~~ → **معتمد انتقائيًا**: البطاقات المميزة + البوسترات فقط، ليس كل زر/بطاقة.
4. ~~خط Latin~~ → **Outfit معتمد ومُطبّق**.
5. لون الزر الأساسي `#635EA4` → **معتمد ومُطبّق** (فوقه `--app-primary-text`: أبيض في الفاتح، Ink `#1B1C28` في الداكن 5.34:1).
6. ملاحظة تقنية موثقة: توليد Splash بـPIL يحتاج خط Amiri (PIL بلا raqm shaping)؛ الإصدار النهائي **Tajawal حقيقي** عبر تصيير Chromium headless (`brand/uniway-splash-1280.png`).

لم يُمسّ التطبيق — لا تغييرات كود أو منطق عمل.
