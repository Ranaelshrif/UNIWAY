/**
 * المناطق التفاعلية المولدة آليًا للمباني الأربعة (الرئيسي / الأدبي / المعامل / المدينة)
 * مصدر الإحداثيات: نصوص أسماء القاعات داخل ملفات SVG المعمارية المعروضة فعلًا في التطبيق
 * (مطابقة نص-إلى-نص مع جدول rooms في قاعدة البيانات — 168 منطقة مربوطة بقاعة)
 *
 * ⚠️ هذه مناطق تقديرية (rect حول اسم القاعة) وليست حدود جدران هندسية معتمدة مثل الملحق.
 * القاعات الإدارية (هيئة تدريس/معاونة/حسابات/مكاتب) مستبعدة عمدًا.
 */
import rawZones from './campusFloorZones.json';

const ZONES_BY_FLOOR = {};
rawZones.forEach((z) => {
  (ZONES_BY_FLOOR[z.floorId] = ZONES_BY_FLOOR[z.floorId] || []).push(z);
});

export function getGenericZonesForFloor(floorDbId) {
  if (!floorDbId) return [];
  return ZONES_BY_FLOOR[floorDbId] || [];
}

/** البحث عن منطقة بمعرف قاعة القاعدة (room_id) — لربط "تحديد على الخريطة" من الجدول */
export function findGenericZoneByRoomId(roomId) {
  return rawZones.find((z) => z.id === roomId || z.roomId === roomId) || null;
}

export const GENERIC_FLOOR_ZONES = rawZones;
