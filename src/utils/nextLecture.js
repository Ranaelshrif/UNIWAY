// اختيار المحاضرة القادمة (أو الجارية) للقسم والفرقة المحددين حسب التاريخ والوقت الفعليين.
// لا يعود إلى أقسام أخرى ولا إلى بيانات احتياطية: إن لم توجد حصة مطابقة يُرجع null.

// فهرس يطابق Date.getDay(): 0 = الأحد ... 6 = السبت
export const WEEK_DAYS_AR = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

function toMinutes(time) {
  const match = /^(\d{1,2}):(\d{2})/.exec(String(time || ''));
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;
  return hours * 60 + minutes;
}

/**
 * @param {Array} schedule  صفوف الجدول (year, dept, day, start, end, status)
 * @param {{year: string, dept: string, now?: Date}} options
 * @returns {object|null}
 */
export function findNextLecture(schedule, { year, dept, now = new Date() } = {}) {
  if (!Array.isArray(schedule) || !year || !dept) return null;

  const todayIndex = now.getDay();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  const candidates = schedule.filter(
    (s) => s.year === year && s.dept === dept && s.status !== 'Cancelled'
  );

  // اليوم الحالي، ثم الأيام التالية حتى التكرار القادم لنفس اليوم (8 خانات)
  for (let offset = 0; offset <= 7; offset++) {
    const dayName = WEEK_DAYS_AR[(todayIndex + offset) % 7];
    const eligible = candidates
      .filter((s) => s.day === dayName)
      .map((s) => ({ session: s, start: toMinutes(s.start), end: toMinutes(s.end) }))
      .filter((x) => x.start !== null && x.end !== null && x.end > x.start)
      // اليوم الحالي: الحصة لم تنتهِ بعد (الجارية تُعد "حالية")؛ الأيام التالية: كل حصصها
      .filter((x) => offset > 0 || x.end > nowMinutes)
      .sort((a, b) => a.start - b.start);

    if (eligible.length > 0) return eligible[0].session;
  }

  return null;
}
