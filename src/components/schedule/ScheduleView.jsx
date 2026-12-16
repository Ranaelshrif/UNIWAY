import React from 'react';
import { Clock, MapPin, User, Calendar, BookOpen, AlertCircle, Plus, ChevronDown } from 'lucide-react';
import { LEVEL_ORDER } from '../../utils/academicNormalizer.js';
import { studentPersonalSessions, facultyAssignedSessions } from '../../utils/roleAccess.js';

export default function ScheduleView({
  schedule,
  roleSession,
  authProfile,
  selectedCollege,
  setSelectedCollege,
  collegeBranches,
  selectedYear,
  setSelectedYear,
  selectedDept,
  setSelectedDept,
  selectedDay,
  setSelectedDay,
  availableDepts,
  selectedBranch,
  setSelectedBranch,
  selectedSection,
  setSelectedSection,
  onShowOnMap,
  onStatusChange,
  onOpenAddModal
}) {
  const daysOfWeek = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس'];
  // تغيير الحالة للإدارة فقط (canAdminPanel = admin غير موقوف) — الزائر والأدوار الأخرى لا ترى الـ selector
  const canChangeStatus = roleSession?.canAdminPanel === true;

  // التسلسل الهرمي: الكلية (آداب/علوم/تربية) → الفرقة → القسم/الشعبة → اليوم
  // مفتاح القسم/الشعبة يحمل الفرع كله داخل المفتاح الواحد (الفرع مش فلتر منفصل بعد كدة)
  const secKey = (item) =>
    item.branch + ' — ' + item.officialDepartment + ' — ' + item.section;
  // الليبل المختصر: لو الفرع = قسم الكلية المختار منعرضهوش تاني (تكرار مالوش لزمة)
  const secLabel = (item) =>
    item.branch === selectedCollege
      ? item.officialDepartment + ' — ' + item.section
      : secKey(item);
  const byCollege = schedule.filter(item => collegeBranches.includes(item.branch));
  const byYear = byCollege.filter(item => item.year === selectedYear);
  const bySection = selectedSection === 'الكل'
    ? byYear
    : byYear.filter(item => secKey(item) === selectedSection);
  const filteredSchedule = bySection.filter(
    item => item.day === selectedDay
  );

  // الأقسام/الشعب المتاحة داخل الفرقة المختارة (الليبل مختصر حسب قسم الكلية)
  const sectionLabelOf = {};
  byYear.forEach(item => {
    if (!sectionLabelOf[secKey(item)]) sectionLabelOf[secKey(item)] = secLabel(item);
  });
  const availableSections = [...new Set(byYear.map(secKey))]
    .sort((a, b) => (sectionLabelOf[a] || a).localeCompare(sectionLabelOf[b] || b, 'ar'));
  // الفرقات المتاحة: داخل الشعبة المختارة لو مختارة، وإلا كل الفرقات الموجودة في قسم الكلية
  const sectionLevels = selectedSection === 'الكل'
    ? null
    : new Set(byCollege.filter(item => secKey(item) === selectedSection).map(item => item.year));
  const availableYears = LEVEL_ORDER.filter(lvl =>
    sectionLevels ? sectionLevels.has(lvl) : byCollege.some(item => item.year === lvl)
  );

  return (
    <div className="space-y-3.5">

      <ScheduleModeBanner roleSession={roleSession} authProfile={authProfile} schedule={schedule} />

      {/* جدول الطالب الشخصي — فقط عند تطابق موثوق (dept+level) */}
      {roleSession?.role === 'student' && roleSession?.approved && (() => {
        const mine = studentPersonalSessions(schedule, authProfile);
        if (!mine || mine.length === 0) return null;
        return (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 dark:bg-emerald-500/10 dark:border-emerald-500/30 px-3 py-2.5 text-[11px] text-emerald-800 dark:text-emerald-300 font-medium">
            جدولك الشخصي: {mine.length} حصة مطابقة لقسمك وفرقتِك. عرضها في القائمة أدناه عند التصفية.
          </div>
        );
      })()}

      {/* محاضرات عضو هيئة التدريس المسندة */}
      {roleSession?.role === 'faculty' && roleSession?.approved && (() => {
        const mine = facultyAssignedSessions(schedule, authProfile);
        if (mine === null) return null;
        return (
          <div className="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-3 py-2.5 text-[11px] text-[var(--app-text-muted)] font-medium">
            محاضراتك المسندة: {mine.length} حصة في هذا الفصل (مطابقة بالاسم).
          </div>
        );
      })()}

      {/* Modern Filter Controls Card */}
      <div className="bg-[var(--app-surface)] rounded-2xl p-4 border border-[var(--app-border)] shadow-xs space-y-3.5 transition-colors">
        <div className="flex items-center justify-between pb-2.5 border-b border-[var(--app-border)]">
          <div className="flex items-center gap-2 text-xs font-black text-[var(--app-text)]">
            <div className="w-6 h-6 rounded-lg bg-[var(--brand-muted-lavender)]/15 text-[var(--brand-muted-lavender)] flex items-center justify-center">
              <Calendar size={15} />
            </div>
            <span>تصفية الجدول الدراسي</span>
          </div>
          <span className="text-[11px] font-bold text-[var(--app-text-muted)] bg-[var(--app-surface-muted)] px-2.5 py-0.5 rounded-full border border-[var(--app-border)] font-mono">
            {byCollege.length} حصة في {selectedCollege}
          </span>
        </div>

        {/* القطاع — أول تسلسل هرمي: 3 قطاعات مستقلة (التربية / الآداب / العلوم) كل قطاع بيظهر بياناته فقط */}
        <div>
          <label className="text-[11px] font-bold text-[var(--app-text-muted)] block mb-1.5">
            القطاع — اختاري القطاع بتاعك:
          </label>
          <div className="flex flex-wrap gap-2">
            {[
              { key: 'آداب', label: 'قطاع الآداب', branches: ['آداب'] },
              { key: 'علوم', label: 'قطاع العلوم', branches: ['علوم'] },
              { key: 'تربية', label: 'قطاع التربية', branches: ['تربية عام', 'تربية أساسي', 'تربية طفولة'] },
            ].map(({ key, label, branches }) => (
              <button
                key={key}
                onClick={() => setSelectedCollege(key)}
                className={`min-h-[44px] flex-1 min-w-[96px] px-2 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 ${
                  selectedCollege === key
                    ? 'bg-[var(--app-primary)] text-[var(--app-primary-text)] shadow-md shadow-black/15 ring-2 ring-[var(--app-primary)]/20'
                    : 'bg-[var(--app-surface-muted)] hover:bg-[var(--brand-soft-lilac)]/20 text-[var(--app-text)] border border-[var(--app-border)]'
                }`}
              >
                <span>{label}</span>
                <span className="text-[10px] font-mono opacity-80">
                  {schedule.filter(s => branches.includes(s.branch)).length} حصة
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* الفرقة (المستوى) — تاني تسلسل هرمي (touch targets >= 44px) */}
        <div>
          <label className="text-[11px] font-bold text-[var(--app-text-muted)] block mb-1.5">
            الفرقة (المستوى الدراسي):
          </label>
          <div className="flex flex-wrap gap-2">
            {availableYears.map((lvl) => (
              <button
                key={lvl}
                onClick={() => setSelectedYear(lvl)}
                className={`min-h-[44px] flex-1 min-w-[80px] px-2 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center ${
                  selectedYear === lvl
                    ? 'bg-[var(--app-primary)] text-[var(--app-primary-text)] shadow-md shadow-black/15 ring-2 ring-[var(--app-primary)]/20'
                    : 'bg-[var(--app-surface-muted)] hover:bg-[var(--brand-soft-lilac)]/20 text-[var(--app-text)] border border-[var(--app-border)]'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>

        {/* القسم والشعبة — تالت تسلسل هرمي (مبينة بالفرع داخل الاختيار) */}
        <div>
          <label className="text-[11px] font-bold text-[var(--app-text-muted)] block mb-1.5">
            القسم والشعبة (حسب تشعيب الكلية):
          </label>
          <div className="relative">
            <select
              className="w-full min-h-[44px] p-2.5 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-muted)] text-xs font-bold text-[var(--app-text)] outline-none focus:border-[var(--app-primary)] appearance-none pr-3 pl-8 transition-all cursor-pointer"
              value={selectedSection}
              onChange={(e) => setSelectedSection(e.target.value)}
            >
              <option value="الكل">كل الأقسام والشعب</option>
              {availableSections.map(s => <option key={s} value={s}>{sectionLabelOf[s] || s}</option>)}
            </select>
            <ChevronDown size={16} className="absolute left-3 top-3.5 text-[var(--app-text-muted)] pointer-events-none" />
          </div>
        </div>

        {/* Day Selector Tabs (touch targets >= 44px) */}
        <div>
          <label className="text-[11px] font-bold text-[var(--app-text-muted)] block mb-1.5">
            يوم الأسبوع:
          </label>
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
            {daysOfWeek.map((day) => (
              <button
                key={day}
                onClick={() => setSelectedDay(day)}
                className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 transition-all cursor-pointer flex items-center justify-center ${
                  selectedDay === day
                    ? 'bg-[var(--app-primary)] text-[var(--app-primary-text)] shadow-md shadow-black/15 ring-2 ring-[var(--app-primary)]/20'
                    : 'bg-[var(--app-surface-muted)] hover:bg-[var(--brand-soft-lilac)]/20 text-[var(--app-text)] border border-[var(--app-border)]'
                }`}
              >
                {day}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Schedule Summary Bar */}
      <div className="flex items-center justify-between px-1">
        <span className="text-xs font-bold text-[var(--app-text)]">
          حصص {selectedDay} ({filteredSchedule.length})
        </span>
        <button
          onClick={onOpenAddModal}
          className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[var(--brand-muted-lavender)]/15 hover:bg-[var(--brand-muted-lavender)]/25 text-[var(--brand-muted-lavender)] text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <Plus size={14} />
          <span>إضافة حصة مخصصة</span>
        </button>
      </div>

      {/* Sessions List Cards */}
      <div className="space-y-3">
        {filteredSchedule.length === 0 ? (
          <div className="text-center py-12 bg-[var(--app-surface)] rounded-2xl border border-[var(--app-border)] text-[var(--app-text-muted)] text-xs space-y-1 transition-colors">
            <Calendar size={28} className="mx-auto text-[var(--brand-soft-lilac)] mb-2" />
            <p className="font-bold text-[var(--app-text)]">لا توجد حصص مجدولة لهذا القسم في يوم {selectedDay}</p>
            <p className="text-[11px] text-[var(--app-text-muted)]">يمكنك اختيار يوم آخر أو إضافة حصة جديدة للجدول</p>
          </div>
        ) : (
          filteredSchedule.map((item) => (
            <div
              key={item.id}
              className={`bg-[var(--app-surface)] rounded-2xl p-4 border border-[var(--app-border)] shadow-xs space-y-3 transition-all ${
                item.status === 'Cancelled' ? 'opacity-60 bg-[var(--app-surface-muted)]' : ''
              }`}
            >
              {/* Header: Subject & Type */}
              <div className="flex justify-between items-start gap-2">
                <div>
                  <span
                    className={`text-[10px] font-bold px-2.5 py-0.5 rounded-md ${
                      item.type === 'سكشن'
                        ? 'bg-[var(--brand-soft-lilac)]/25 text-[var(--brand-deep-ink)] dark:text-[var(--brand-soft-lilac)] border border-[var(--brand-soft-lilac)]/50'
                        : item.type === 'غير محدد'
                        ? 'bg-[var(--app-surface-muted)] text-[var(--app-text-muted)] border border-[var(--app-border)]'
                        : 'bg-[var(--brand-muted-lavender)]/15 text-[var(--brand-muted-lavender)] border border-[var(--brand-muted-lavender)]/30'
                    }`}
                  >
                    {item.type === 'سكشن' ? 'سكشن عملي' : item.type === 'غير محدد' ? 'غير محدد' : 'محاضرة نظرية'}
                  </span>
                  <h3 className="font-black text-sm text-[var(--app-text)] mt-2 leading-snug">
                    {item.subject}
                  </h3>
                </div>

                {/* Status Indicator */}
                <span
                  className={`text-[10px] font-bold px-2.5 py-1 rounded-full shrink-0 flex items-center gap-1.5 ${
                    item.status === 'On'
                      ? 'bg-[#B8D6C3]/25 text-[#244b33] dark:text-[#B8D6C3] border border-[#B8D6C3]/50'
                      : item.status === 'Cancelled'
                      ? 'bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300 border border-red-200 dark:border-red-800'
                      : 'bg-[#F4DDA0]/30 text-[#634c11] dark:text-[#F4DDA0] border border-[#F4DDA0]/50'
                  }`}
                >
                  {item.status === 'On' ? '● قائمة' : item.status === 'Cancelled' ? '✕ ملغاة' : '▲ تأجلت'}
                </span>
              </div>

              {/* Time & Doctor Meta */}
              <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--app-text-muted)]">
                <span className="flex items-center gap-1 font-mono font-bold text-[var(--app-text)]">
                  <Clock size={13} className="text-[var(--brand-muted-lavender)]" />
                  <span>{item.start} - {item.end}</span>
                </span>
                {item.doctor && (
                  <span className="flex items-center gap-1 text-[var(--app-text-muted)]">
                    <User size={13} className="text-[var(--brand-soft-lilac)]" />
                    <span>{item.doctor}</span>
                  </span>
                )}
              </div>

              {/* Show On Map CTA Button (touch target >= 44px) */}
              
{/* Location Display */}
{item.locationId === 'online' ? (
  <div className="w-full min-h-[44px] py-2.5 px-3.5 rounded-xl bg-[var(--app-surface-muted)] border border-[var(--app-border)] flex items-center justify-between text-xs font-bold text-[var(--app-text)]">
    <span className="flex items-center gap-2">
      <MapPin size={15} className="text-[var(--brand-muted-lavender)]" />
      محاضرة أونلاين
    </span>
    <span className="text-[11px] text-[var(--brand-muted-lavender)]">
      دراسة عن بُعد
    </span>
  </div>
) : item.locationId === 'unmatched' || !item.locationId ? (
  <div className="w-full min-h-[44px] py-2.5 px-3.5 rounded-xl bg-[#F4DDA0]/15 border border-[#F4DDA0]/50 flex items-center gap-2 text-xs font-bold text-[var(--app-text)]">
    <AlertCircle size={15} className="text-[#9A7620] shrink-0" />
    <span>الموقع غير محدد — قيد المراجعة</span>
  </div>
) : (
  <button
    onClick={() => onShowOnMap(item.locationId, { roomId: item.locationId, expectedName: item.room, expectedBuilding: item.building, expectedFloor: item.floor })}
    className="w-full min-h-[44px] py-2.5 px-3.5 rounded-xl bg-[var(--app-surface-muted)] hover:bg-[var(--brand-soft-lilac)]/20 border border-[var(--app-border)] hover:border-[var(--brand-muted-lavender)] flex items-center justify-between text-xs font-bold text-[var(--app-text)] transition-colors group cursor-pointer"
  >
    <span className="flex items-center gap-2 truncate">
      <MapPin size={15} className="text-[var(--brand-muted-lavender)] shrink-0" />
      <span className="truncate">
        {item.room} {item.building ? `(${item.building})` : ''}
      </span>
    </span>

    <span className="text-[11px] font-bold text-[var(--brand-muted-lavender)] shrink-0 group-hover:translate-x-0.5 transition-transform">
      تحديد على الخريطة
    </span>
  </button>
)}

{/* Notes alert */}
              {item.notes && (
                <div className="text-[11px] p-2.5 rounded-xl bg-[#F4DDA0]/20 border border-[#F4DDA0]/50 text-[#5e4912] dark:text-[#f8e7b9] flex items-start gap-1.5">
                  <AlertCircle size={14} className="shrink-0 mt-0.5 text-[var(--brand-butter-yellow)]" />
                  <span>تنبيه: {item.notes}</span>
                </div>
              )}

              {/* Status Change Selector — للإدارة فقط */}
              {canChangeStatus && (
                <div className="pt-2 border-t border-[var(--app-border)] flex items-center justify-between text-[11px]">
                  <span className="text-[var(--app-text-muted)] font-medium">تغيير حالة الحصة:</span>
                  <select
                    className="bg-[var(--app-surface-muted)] border border-[var(--app-border)] rounded-lg px-2.5 py-1 text-[var(--app-text)] font-bold outline-none text-[11px] cursor-pointer"
                    value={item.status}
                    onChange={(e) => onStatusChange(item.id, e.target.value)}
                  >
                    <option value="On">قائمة (On)</option>
                    <option value="Rescheduled">تأجيل (Rescheduled)</option>
                    <option value="Cancelled">إلغاء (Cancelled)</option>
                  </select>
                </div>
              )}
            </div>
          ))
        )}
      </div>

    </div>
  );
}

function ScheduleModeBanner({ roleSession, authProfile, schedule }) {
  if (!roleSession) return null;
  if (roleSession.role === 'student' && roleSession.approved) {
    const dept = authProfile?.department, lvl = authProfile?.academic_level;
    if (dept && lvl) {
      const mine = studentPersonalSessions(schedule, authProfile);
      return (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 dark:bg-emerald-500/10 dark:border-emerald-500/30 px-3 py-2.5 text-[11px] text-emerald-800 dark:text-emerald-300 font-medium">
          مؤشر جدولك الشخصي: القسم “{dept}” والفرقة “{lvl}” في ملفك. الفلترة أدناه تبني على التسميات الموحدة داخل الجدول العام — تأكد من تطابق الأسماء قبل الاعتماد الكامل {mine && mine.length > 0 ? `(${mine.length} حصة مطابقة)` : ' (لا صفوف مطابقة حالياً — تسميات ملفك غير مووحدة مع الجدول، تُعرض الجداول العامة كلها)'}.
        </div>
      );
    }
    return (
      <div className="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-3 py-2.5 text-[11px] text-[var(--app-text-muted)] font-medium">
        جدولك الخاص غير مُربوط: ملفك لا يحتوي قسمًا وفرقة موثقة، ولا يوجد ارتباط تلقائي بالرقم الجامعي في بيانات الجداول. تُعرض الآن الجداول العامة — حدّث بياناتك في «حسابي».
      </div>
    );
  }
  if (roleSession.rejected) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 dark:bg-red-500/10 dark:border-red-500/30 px-3 py-2.5 text-[11px] text-red-700 dark:text-red-300 font-medium">
        حسابك مرفوض — تُعرض الجداول العامة فقط دون صلاحيات الدور.
      </div>
    );
  }
  if (roleSession.waitingApproval) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 dark:bg-amber-500/10 dark:border-amber-500/30 px-3 py-2.5 text-[11px] text-amber-800 dark:text-amber-300 font-medium">
        حسابك بانتظار موافقة الإدارة — تُعرض الجداول العامة فقط حتى الموافقة.
      </div>
    );
  }
  return null;
}

