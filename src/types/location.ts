/**
 * أنواع عقد الموقع الموحد (Location Contract) — الخطوة 1 من نظام الملاحة الهجين
 * فصل مصادر الموقع (GPS / QR / BLE / يدوي) عن محرك حساب المسارات
 *
 * القواعد المعتمدة من صاحبة المشروع:
 * - لا يُعد الموقع دقيقًا إلا بعد نجاح التحقق (QR/BLE) — GPS لا يمنح confidence = 'exact' مطلقًا.
 * - المحرك لا يعرف مصدر الموقع: يستقبل LocationFix فقط.
 * - لا تخمين إحداثيات: كل قيمة تأتي من مصدر حقيقي أو تبقى null.
 */

/** أنواع مصادر الموقع المدعومة */
export type LocationSourceKind = 'gps' | 'qr' | 'ble' | 'manual';

/** درجة الثقة في الموقع — تُحددها طبيعة المصدر لا المحرك */
export type LocationConfidence =
  | 'exact'    // بعد تحقق ناجح (QR/BLE مرتبط بعقدة موجودة في جراف الدور)
  | 'approx'   // GPS داخل حدود مبنى معروفة
  | 'coarse';  // GPS خارج الحرم أو بلا معايرة

/**
 * إصلاح الموقع الموحد — العقد الوحيد بين أي Provider ومحرك المسارات
 * كل الحقول الاختيارية تبقى null عند غياب مصدر حقيقي (لا قيم مختلقة)
 */
export interface LocationFix {
  kind: LocationSourceKind;
  /** معرف المبنى الموثوق (من QR مُتحقق منه أو استنتاج GPS بعد المعايرة) */
  buildingId?: string;
  /** معرف الدور الموثوق (مفاتيح CAMPUS_FLOORS / أدوار القاعدة) */
  floorKey?: string;
  /** عقدة الانطلاق المعتمدة — تُقبل فقط إذا وُجدت في جراف الدور ومتاحة للطلاب */
  nodeId?: string;
  /** موضع تقريبي على كروكي الحرم (بعد المعايرة فقط — null حاليًا) */
  campusPoint?: { x: number; y: number };
  /** الإحداثية الجغرافية الخام كما وردت من المصدر */
  geo?: { lat: number; lng: number };
  accuracyMeters?: number;
  confidence: LocationConfidence;
  /** معرف الـProvider الذي أنتج الإصلاح (للأرشفة والتشخيص فقط) */
  providerId: string;
  /** طابع زمني لالتقاط الإصلاح (epoch ms) */
  capturedAt: number;
}

/**
 * واجهة أي مزود موقع — جاهزة لتوسيع BLE مستقبلًا دون تغيير المحرك
 */
export interface LocationProvider {
  id: string;
  kind: LocationSourceKind;
  /** هل المزود مهيأ وفعّل الآن؟ */
  isReady(): boolean;
  /** آخر إصلاح موثوق من هذا المزود (null = لا موقع صالح بعد) */
  getFix(): LocationFix | null;
  /** اشتراك في الإصلاحات الجديدة — يعيد دالة إلغاء الاشتراك */
  subscribe?(listener: (fix: LocationFix | null) => void): () => void;
}

/** نتائج التحقق من رمز QR (لا يُفترض وجود جدول QR — الخطوة 2 بموافقة منفصلة) */
export type QrCheckpointStatus =
  | 'NOT_CONFIGURED'      // لا يوجد نظام QR بعد (الوضع الفعلي حاليًا)
  | 'INVALID'             // رمز غير موجود في المصدر الموثوق
  | 'DISABLED'            // رمز موجود لكنه معطل إداريًا
  | 'VALID_NO_NODE'       // صالح لكن غير مرتبط بعقدة جراف — يفتح المبنى/الدور فقط
  | 'VALID';              // صالح ومرتبط بعقدة متاحة — نقطة انطلاق دقيقة
