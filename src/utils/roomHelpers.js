
/**
 * أدوات مطابقة وتحديد معرّفات القاعات – كلية التربية جامعة عين شمس
 * تعتمد على المطابقة الصريحة المباشرة (Direct Exact Matching) دون مطابقة جزئية
 */

// قاموس المطابقة الدقيق والصريح
export const EXACT_ROOM_LOOKUP = {
  // المبنى الملحق (معمارياً مؤكد 100%)
  'مدرج 4': 'bld-annex-f1-modaraj-4',
  'حجرة 33': 'bld-annex-f2-room-33',
  'حجرة 34': 'bld-annex-f2-room-34',
  'حجرة 35': 'bld-annex-f2-room-35',
  'حجرة 36': 'bld-annex-f2-room-36',
  'حجرة 37': 'bld-annex-f3-room-37',
  'حجرة 38': 'bld-annex-f3-room-38',
  'حجرة 39': 'bld-annex-f3-room-39',
  'حجرة 40': 'bld-annex-f3-room-40',
  'حجرة 15': 'bld-annex-f3-room-15',

  // المبنى الرئيسي (محفوظ للتوافق بانتظار المخططات)
  'مدرج 1': 'bld-main-f1-modaraj-1',
  'مدرج 3': 'bld-main-f1-modaraj-3',
  'مدرج 6': 'bld-main-f2-modaraj-6',
  'حجرة 1': 'bld-main-f1-room-1',
  'حجرة 7': 'bld-main-f1-room-7',
  'حجرة 9': 'bld-main-f1-room-9',
  'حجرة 10': 'bld-main-f2-room-10',
  'حجرة 11': 'bld-main-f2-room-11',

  // حصص الدراسة عن بعد
  'دراسة عن بعد': 'online',
  'أونلاين': 'online'
};

// قاموس دعم المعرفات القديمة لضمان استقرار الخريطة والواجهة الحالية
export const LEGACY_ID_MAP = {
  'modaraj-4': 'bld-annex-f1-modaraj-4',
  'room-33': 'bld-annex-f2-room-33',
  'room-34': 'bld-annex-f2-room-34',
  'room-35': 'bld-annex-f2-room-35',
  'room-36': 'bld-annex-f2-room-36',
  'room-37': 'bld-annex-f3-room-37',
  'room-38': 'bld-annex-f3-room-38',
  'room-39': 'bld-annex-f3-room-39',
  'room-40': 'bld-annex-f3-room-40',
  'room-15': 'bld-annex-f3-room-15',
  'modaraj-1': 'bld-main-f1-modaraj-1',
  'modaraj-3': 'bld-main-f1-modaraj-3',
  'modaraj-6': 'bld-main-f2-modaraj-6',
  'room-1': 'bld-main-f1-room-1',
  'room-7': 'bld-main-f1-room-7',
  'room-9': 'bld-main-f1-room-9',
  'room-10': 'bld-main-f2-room-10',
  'room-11': 'bld-main-f2-room-11'
};

// قاموس عكسي للتحويل من المعرف المعماري للمعرف القديم
export const REVERSE_LEGACY_MAP = Object.entries(LEGACY_ID_MAP).reduce(
  (acc, [legacy, full]) => {
    acc[full] = legacy;
    return acc;
  },
  {}
);

/**
 * دالة تحديد ID المكان بناءً على اسم القاعة في الجدول
 * مطابقة دقيقة وصريحة دون استخدام .includes() أو تخمين
 */
export const mapRoomToId = (roomName) => {
  if (!roomName) return 'unmatched';

  const cleanName = roomName.trim();

  // 1. فحص القاموس الصريح المباشر
  if (EXACT_ROOM_LOOKUP[cleanName]) {
    return EXACT_ROOM_LOOKUP[cleanName];
  }

  // 2. إذا لم تكن القاعة بالقاموس (مثل "معمل" عام)، تُسجل كـ unmatched
  return 'unmatched';
};
