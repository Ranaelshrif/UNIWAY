# UNIWAY — متطلبات التوقيع والإصدار الأول

**التاريخ:** 2026-12-14 · **الحالة:** لا يوجد إصدار موقّع. لا يوجد مفتاح في المستودع.
لم يُنشأ مفتاح، ولم يُبنَ release، ولم يُنشر شيء.

## 1. نتيجة الفحص الحالية

| العنصر | القيمة | ملاحظة |
| --- | --- | --- |
| `applicationId` | `com.uniway.app` | نفس `namespace` |
| اسم التطبيق | `UNIWAY` | `res/values/strings.xml` |
| `versionCode` / `versionName` | `1` / `"1.0"` | في `android/app/build.gradle` |
| `minSdk` / `compileSdk` / `targetSdk` | 26 / 37 / 37 | أندرويد 8.0+ |
| `buildTypes.release` | `minifyEnabled true` + proguard | **بلا `signingConfig`** |
| `android/keystore.properties` | غير موجود | |
| ملف `.jks` / `.keystore` | غير موجود | وممنوع في `.gitignore` |
| `android/app/google-services.json` | غير موجود | لا يمنع البناء |
| مخرجات البناء | `outputs/apk/debug` فقط | لا يوجد `release` |
| APK الحالي | debug، 22,436,676 بايت | SHA-256 `1cf95c1f…98aed7` |

**مشكلة إضافية للبناء:** `src/lib/supabase.js` يرمي استثناءً إذا غابت
`VITE_SUPABASE_URL` و`VITE_SUPABASE_PUBLISHABLE_KEY` وقت `npm run build`.
القيم موجودة محليًا في `.env.local` (غير مرفوع)، ويجب توفيرها في أي جهاز أو
بيئة بناء رسمية. هي مفاتيح publishable تظهر داخل التطبيق، لكن لا تُوضع في
المحادثة ولا في المستودع.

## 2. المطلوب من مالك المشروع (بدون كلمات مرور في المحادثة)

1. **مفتاح التوقيع الرسمي** `uniway-release.jks`، يُنشأ على جهاز المالك فقط:
   ```bash
   keytool -genkeypair -v -keystore uniway-release.jks -alias uniway \
     -keyalg RSA -keysize 4096 -validity 10000
   ```
2. **اسم الـalias** فقط (مثال `uniway`) — يُكتب في المستندات.
3. **كلمتا المرور** (المخزن والمفتاح) تُكتبان في `android/keystore.properties`
   على جهاز البناء فقط. هذا الملف مُستثنى في `.gitignore`. لا ترسله في المحادثة.
4. **قرار مسار التوزيع:** توقيع محلي (APK مباشر) أو Google Play مع Play App
   Signing. القرار يحدد من يحفظ المفتاح ومن يوقّع التحديثات.
5. **تأكيد معرّف الحزمة النهائي** قبل أول نشر (انظر §4).
6. **مسؤول يحفظ نسخة احتياطية آمنة** من المفتاح وكلماته. فقدانه يمنع أي تحديث
   لاحق للتطبيق.
7. **قيم Supabase** لبيئة البناء الرسمية (اسم المتغيرين فقط مذكور أعلاه).
8. **مراجعة قواعد ProGuard.** الملف `android/app/proguard-rules.pro` فارغ
   تقريبًا، والـrelease يفعّل `minifyEnabled true`. يجب اختبار نسخة release على
   جهاز قبل النشر، لأن التصغير قد يكسر جسر WebView أو ARCore.

## 3. الإعداد المطلوب في Gradle (لا يُطبّق الآن)

يُضاف في `android/app/build.gradle` بعد استلام المفتاح:

```gradle
def keystorePropsFile = rootProject.file("keystore.properties")
def keystoreProps = new Properties()
if (keystorePropsFile.exists()) {
    keystoreProps.load(new FileInputStream(keystorePropsFile))
}

android {
    signingConfigs {
        release {
            if (keystorePropsFile.exists()) {
                storeFile file(keystoreProps['storeFile'])
                storePassword keystoreProps['storePassword']
                keyAlias keystoreProps['keyAlias']
                keyPassword keystoreProps['keyPassword']
            }
        }
    }
    buildTypes {
        release {
            minifyEnabled true
            proguardFiles getDefaultProguardFile('proguard-android-optimize.txt'), 'proguard-rules.pro'
            if (keystorePropsFile.exists()) signingConfig signingConfigs.release
        }
    }
}
```

`android/keystore.properties` (محلي فقط، غير مرفوع):

```properties
storeFile=../uniway-release.jks
storePassword=<عند المالك>
keyAlias=uniway
keyPassword=<عند المالك>
```

## 4. هل الإصدار ومعرّف الحزمة مناسبان لأول نشر؟

- **`versionCode 1` و`versionName "1.0"`:** مناسبان لأول إصدار عام. ارفع
  `versionCode` بمقدار 1 مع كل نشر، وحدّث `versionName` و`releaseDate` في
  `site/download/release.json`.
- **`minSdk 26`:** مناسب، ويطابق «أندرويد 8.0+» على الموقع.
- **`targetSdk 37`:** حديث جدًا، لا مشكلة لتوزيع APK مباشر.
- **`com.uniway.app`:** صالح تقنيًا وفريد عمليًا، لكنه عام. إن كانت الكلية أو
  الجامعة ستنشر التطبيق رسميًا، فالمعرّف الأنسب يُختار **الآن** قبل أول نشر،
  مثل `eg.edu.asl.uniway` أو `eg.asu.uniway`. بعد أول نشر لا يتغير المعرّف
  إلا بتطبيق جديد ويفقد المستخدمون التحديثات. **لم أغيّره.** القرار للمالك.
- **حجم التطبيق (22MB debug):** طبيعي بسبب ARCore + WebView. نسخة release
  ستكون أصغر بعد التصغير.

## 5. خطوات البناء بعد استلام المفتاح

```bash
cd /path/to/UNIWAY
npm ci
VITE_SUPABASE_URL=... VITE_SUPABASE_PUBLISHABLE_KEY=... npm run build
npx cap sync android
cd android
./gradlew clean bundleRelease assembleRelease
```

ثم التحقق:

```bash
apksigner verify --print-certs app/build/outputs/apk/release/app-release.apk
sha256sum app/build/outputs/apk/release/app-release.apk
```

ثم: انسخ الملف إلى `site/download/`، وضع اسمه وبصمته وحجمه في
`site/download/release.json` تحت `channels.official` مع `available: true`،
وأنشئ QR من الدومين المعتمد.

## 6. قواعد ثابتة

- لا كلمات مرور ولا ملفات مفتاح في git أو في المحادثة أو على الموقع.
- لا يُنشأ المفتاح الرسمي بمعرفة المساعد؛ ملكيته للمالك.
- نسخة debug تبقى موسومة «نسخة اختبار» حتى يوجد release موقّع.
