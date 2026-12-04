import React, { useState } from 'react';
import { X, Calendar, Plus } from 'lucide-react';

export default function AddSessionModal({
  isOpen,
  onClose,
  onAddSession,
  locations,
  selectedYear,
  selectedDept
}) {
  const [newSession, setNewSession] = useState({
    type: 'محاضرة',
    subject: '',
    doctor: '',
    locationId: 'modaraj-4',
    day: 'السبت',
    start: '09:00',
    end: '10:30',
    notes: ''
  });

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onAddSession(newSession, () => {
      setNewSession({
        type: 'محاضرة',
        subject: '',
        doctor: '',
        locationId: 'modaraj-4',
        day: 'السبت',
        start: '09:00',
        end: '10:30',
        notes: ''
      });
    });
  };

  return (
    <div className="fixed inset-0 bg-[#303247]/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
      <div className="bg-[var(--app-surface)] rounded-2xl border border-[var(--app-border)] p-5 w-full max-w-sm shadow-2xl space-y-3.5 transition-colors">
        <div className="flex items-center justify-between pb-2.5 border-b border-[var(--app-border)]">
          <div className="flex items-center gap-2 text-xs font-black text-[var(--app-text)]">
            <div className="w-6 h-6 rounded-lg bg-[var(--brand-muted-lavender)]/15 text-[var(--brand-muted-lavender)] flex items-center justify-center">
              <Calendar size={15} />
            </div>
            <span>إضافة حصة دراسية جديدة</span>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg text-[var(--app-text-muted)] hover:text-[var(--app-text)] hover:bg-[var(--app-surface-muted)] flex items-center justify-center transition-colors cursor-pointer"
            aria-label="إغلاق"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[11px] font-bold text-[var(--app-text-muted)] block mb-1">نوع الحصة</label>
              <select
                className="w-full min-h-[44px] p-2 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-muted)] text-[var(--app-text)] text-xs font-bold outline-none focus:border-[var(--brand-muted-lavender)] cursor-pointer"
                value={newSession.type}
                onChange={(e) => setNewSession({ ...newSession, type: e.target.value })}
              >
                <option value="محاضرة">محاضرة نظرية</option>
                <option value="سكشن">سكشن عملي</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] font-bold text-[var(--app-text-muted)] block mb-1">يوم الأسبوع</label>
              <select
                className="w-full min-h-[44px] p-2 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-muted)] text-[var(--app-text)] text-xs font-bold outline-none focus:border-[var(--brand-muted-lavender)] cursor-pointer"
                value={newSession.day}
                onChange={(e) => setNewSession({ ...newSession, day: e.target.value })}
              >
                <option>السبت</option>
                <option>الأحد</option>
                <option>الاثنين</option>
                <option>الثلاثاء</option>
                <option>الأربعاء</option>
                <option>الخميس</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-[11px] font-bold text-[var(--app-text-muted)] block mb-1">اسم المادة الدراسية</label>
            <input
              type="text"
              placeholder="مثال: هندسة تحليلية"
              required
              className="w-full min-h-[44px] p-2.5 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-muted)] text-[var(--app-text)] text-xs font-bold outline-none focus:border-[var(--brand-muted-lavender)]"
              value={newSession.subject}
              onChange={(e) => setNewSession({ ...newSession, subject: e.target.value })}
            />
          </div>

          <div>
            <label className="text-[11px] font-bold text-[var(--app-text-muted)] block mb-1">المحاضر أو المعيد</label>
            <input
              type="text"
              placeholder="د/ أستاذ المادة"
              className="w-full min-h-[44px] p-2.5 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-muted)] text-[var(--app-text)] text-xs font-bold outline-none focus:border-[var(--brand-muted-lavender)]"
              value={newSession.doctor}
              onChange={(e) => setNewSession({ ...newSession, doctor: e.target.value })}
            />
          </div>

          <div>
            <label className="text-[11px] font-bold text-[var(--app-text-muted)] block mb-1">القاعة أو المدرج</label>
            <select
              className="w-full min-h-[44px] p-2.5 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-muted)] text-[var(--app-text)] text-xs font-bold outline-none focus:border-[var(--brand-muted-lavender)] cursor-pointer"
              value={newSession.locationId}
              onChange={(e) => setNewSession({ ...newSession, locationId: e.target.value })}
            >
              {locations.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.name} [{loc.building}]
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[11px] font-bold text-[var(--app-text-muted)] block mb-1">وقت البداية</label>
              <input
                type="text"
                placeholder="09:00"
                required
                className="w-full min-h-[44px] p-2.5 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-muted)] text-[var(--app-text)] text-xs font-bold outline-none focus:border-[var(--brand-muted-lavender)] font-mono"
                value={newSession.start}
                onChange={(e) => setNewSession({ ...newSession, start: e.target.value })}
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-[var(--app-text-muted)] block mb-1">وقت النهاية</label>
              <input
                type="text"
                placeholder="10:30"
                required
                className="w-full min-h-[44px] p-2.5 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-muted)] text-[var(--app-text)] text-xs font-bold outline-none focus:border-[var(--brand-muted-lavender)] font-mono"
                value={newSession.end}
                onChange={(e) => setNewSession({ ...newSession, end: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="text-[11px] font-bold text-[var(--app-text-muted)] block mb-1">ملاحظات (اختياري)</label>
            <input
              type="text"
              placeholder="مثال: قاعة مشتركة مع شعبة أخرى"
              className="w-full min-h-[44px] p-2.5 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-muted)] text-[var(--app-text)] text-xs font-bold outline-none focus:border-[var(--brand-muted-lavender)]"
              value={newSession.notes}
              onChange={(e) => setNewSession({ ...newSession, notes: e.target.value })}
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--app-border)]">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 text-xs text-[var(--app-text-muted)] hover:text-[var(--app-text)] font-bold rounded-xl hover:bg-[var(--app-surface-muted)] transition-colors cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2 text-xs bg-[var(--app-primary)] hover:bg-[var(--app-primary-hover)] text-[var(--app-primary-text)] font-bold rounded-xl shadow-md shadow-black/15 transition-all active:scale-95 cursor-pointer"
            >
              حفظ الحصة
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
