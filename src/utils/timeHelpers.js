import { LEGACY_ID_MAP, REVERSE_LEGACY_MAP } from './roomHelpers.js';

// كاشف المحاضرة الشغالة حالياً في القاعة
export const getLiveSessionInRoom = (schedule, locId) => {
  if (!locId) return null;
  const daysMap = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const now = new Date();
  const currentDay = daysMap[now.getDay()];
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  const toMinutes = (timeStr) => {
    if (!timeStr) return 0;
    const [h, m] = timeStr.split(':').map(Number);
    return h * 60 + m;
  };

  // دعم التطابق بين المعرف القديم والمعرف المعماري الكامل
  const fullLocId = LEGACY_ID_MAP[locId] || locId;
  const legacyLocId = REVERSE_LEGACY_MAP[locId] || locId;

  return schedule.find(item => {
    if (!item.locationId) return false;
    const matchesRoom = (
      item.locationId === locId ||
      item.locationId === fullLocId ||
      item.locationId === legacyLocId
    );

    if (!matchesRoom) return false;
    // H1: الحصص الملغاة والمؤجلة لا تُعد شغالة في القاعة
    if (item.status === 'Cancelled' || item.status === 'Rescheduled') return false;
    if (item.day !== currentDay) return false;

    const startMin = toMinutes(item.start);
    const endMin = toMinutes(item.end);

    return currentMinutes >= startMin && currentMinutes <= endMin;
  });
};
