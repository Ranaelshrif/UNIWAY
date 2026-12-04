/**
 * بوابة الوصول للبيانات التفصيلية (schedules/rooms/indoor nav).
 * تُضبط من App حسب جلسة الدور (معتمد فقط) — الفرض الحقيقي على السيرفر RLS،
 * وهنا منع الإجراء الأمامي لعدم إرسال أي استعلام لغير المعتمدين.
 */
let approved = false;

export function setDataAccessApproved(v) {
  approved = Boolean(v);
}

export function isApprovedDataAccess() {
  return approved;
}
