/**
 * طبقة بيانات الخرائط الموحّدة (Map Data Layer) — المرحلة 0/1
 *
 * كل دور له ملف JSON واحد: rooms بمضلعات هندسية + labelPoint + type + importance + minZoom.
 * الملفات الأصلية للـ SVG لا تُعدّل؛ الهندسة هنا طبقة قراءة فوقها.
 *
 * حالياً: الدور الأرضي من المبنى الملحق فقط (نموذج المرحلة 2).
 * إضافة دور جديد = ملف JSON جديد في src/data/maps/ + سطر هنا.
 */
import annexF1 from './maps/annex-f1.json';

export const FLOOR_MAPS = {
  'annex-f1': annexF1
};

export function getFloorMap(dbId) {
  return (dbId && FLOOR_MAPS[dbId]) || null;
}

/** أنواع الأماكن — التسمية العربية للبطاقة */
export const ROOM_TYPE_LABELS = {
  lecture_hall: 'مدرج / قاعة محاضرات',
  lab: 'معمل',
  office: 'مكتب',
  toilet: 'دورة مياه',
  stairs: 'سلم',
  elevator: 'أسانسير',
  entrance: 'مدخل',
  corridor: 'ممر',
  admin: 'إدارة',
  library: 'مكتبة',
  facility: 'مرفق',
  service: 'خدمة'
};

export function roomTypeLabel(type) {
  return ROOM_TYPE_LABELS[type] || 'مكان';
}

/** أولوية عرض الاسم ليست ثابتة: تُقرأ من البيانات */
export function sortRoomsForLabels(rooms) {
  return [...rooms].sort((a, b) => (b.importance || 0) - (a.importance || 0));
}
