import React, { useEffect, useMemo, useState } from 'react';
import { Search, MapPin, Navigation, Calendar, Clock, Layers, ArrowLeft, Building2, User, ChevronLeft, CalendarDays, Loader2, RefreshCw } from 'lucide-react';
import { facultyAssignedSessions, getRoleBanner } from '../../utils/roleAccess.js';
import { findNextLecture } from '../../utils/nextLecture.js';

/**
 * HomeView — «Calm Campus» (إعادة تركيب هرمية، 2026-12-04)
 * البنية: تحية نصية → بحث → Hero المحاضرة (الوحيدة الثقيلة) → أدوات سريعة خفيفة → أماكن بارزة chips.
 * نفس البيانات والدوال تمامًا — تركيب بصري فقط.
 */
export default function HomeView({
  schedule = [],
  selectedYear,
  selectedDept,
  scheduleStatus = 'ready',
  onRetrySchedule,
  onShowOnMap,
  onSwitchTab,
  onOpenProfile,
  onOpenSearch,
  roleSession,
  authProfile
}) {
  const banner = getRoleBanner(roleSession);
  // الوقت الحالي يتحدّث كل دقيقة ليبقى اختيار المحاضرة القادمة صحيحًا
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60 * 1000);
    return () => clearInterval(timer);
  }, []);
  // المحاضرة القادمة (أو الجارية) للقسم والفرقة المختارين فقط، حسب التاريخ والوقت الفعليين
  const currentOrNextSession = useMemo(
    () => findNextLecture(schedule, { year: selectedYear, dept: selectedDept, now }),
    [schedule, selectedYear, selectedDept, now]
  );

  const displayName = (authProfile?.full_name || '').trim();
  const greetingName = displayName ? displayName.split(' ')[0] : null;
  const roleLabel = ({ student: 'طالب', faculty: 'عضو هيئة تدريس', employee: 'موظف', admin: 'إدارة' })[roleSession?.role] || null;

  return (
    <div className="space-y-5">

      {/* تحية نصية — بلا بطاقة: أول عنصر في الصفحة يعطي سياقًا إنسانيًا */}
      <div className="flex items-end justify-between pt-1">
        <div>
          <h1 className="t-page">{greetingName ? `أهلًا، ${greetingName} 👋` : 'أهلًا بك في UNIWAY 👋'}</h1>
          <p className="t-meta mt-0.5">
            {roleLabel ? `${roleLabel} · ` : 'زائر · '}كلية البنات للآداب والعلوم والتربية
          </p>
        </div>
        {roleSession?.role === 'student' && roleSession?.status === 'approved' && (
          <button
            onClick={onOpenProfile}
            aria-label="فتح ملف حسابي"
            className="min-h-[44px] min-w-[44px] rounded-full bg-[var(--app-surface)] border border-[var(--app-border)] flex items-center justify-center text-[var(--app-primary)] font-black text-sm active-press cursor-pointer shrink-0"
          >
            {(displayName || '؟').slice(0, 1)}
          </button>
        )}
      </div>

      {/* شريط هوية التجربة حسب الدور — بنر حالة فقط */}
      {banner && (
        <div className={`rounded-xl px-3 py-2.5 text-[11.5px] font-medium border flex items-start gap-2 ${banner.tone === 'warn' ? 'bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-500/10 dark:border-amber-500/30 dark:text-amber-300' : banner.tone === 'info' ? 'bg-[var(--brand-muted-lavender)]/10 border-[var(--brand-muted-lavender)]/30 text-[var(--brand-deep-ink)] dark:text-[var(--brand-muted-lavender)]' : 'bg-[var(--app-surface)] border-[var(--app-border)] text-[var(--app-text-muted)]'}`}>
          {banner.tone === 'warn' ? <AlertTriangle size={14} className="mt-0.5 shrink-0" /> : banner.tone === 'info' ? <Info size={14} className="mt-0.5 shrink-0" /> : <Clock3 size={14} className="mt-0.5 shrink-0" />}
          <span>{banner.text}</span>
        </div>
      )}

      {/* هدية عضو هيئة التدريس: محاضراتي المسندة — لا بيانات وهمية */}
      {roleSession?.role === 'faculty' && (
        <FacultyLecturesCard schedule={schedule} scheduleStatus={scheduleStatus} profile={authProfile} onSwitchTab={onSwitchTab} onShowOnMap={onShowOnMap} />
      )}

      {/* نظرة حساب الطالب: صف واحد نحيف بدل شبكة صناديق */}
      {roleSession?.role === 'student' && roleSession?.approved && (
        <StudentAccountRow profile={authProfile} onOpenProfile={onOpenProfile} onSwitchTab={onSwitchTab} />
      )}

      {/* البحث — الحاوية الأهم بعد الترحيب: كبسولة كبيرة واضحة */}
      <button
        onClick={onOpenSearch}
        className="w-full min-h-[56px] bg-[var(--app-surface)] rounded-2xl border border-[var(--app-border)] shadow-xs flex items-center gap-3 px-4 cursor-pointer hover:border-[var(--app-primary)]/60 hover:shadow-sm transition-all group active-press text-right"
        aria-label="بحث شامل في القاعات والجدول"
      >
        <span className="w-10 h-10 rounded-xl bg-[var(--app-primary-light)] text-[var(--app-primary)] flex items-center justify-center group-hover:bg-[var(--app-primary)] group-hover:text-[var(--app-primary-text)] transition-colors shrink-0">
          <Search size={19} />
        </span>
        <span className="flex-1 min-w-0">
          <span className="block text-[13px] font-bold text-[var(--app-text)]">إلى أين تريد الذهاب اليوم؟</span>
          <span className="block t-micro truncate">ابحث عن قاعة، معمل، مدرج، أو دكتور...</span>
        </span>
        <ChevronLeft size={16} className="text-[var(--app-text-subtle)] shrink-0" />
      </button>

      {/* ===== Hero المحاضرة القادمة — البطاقة الثقيلة الوحيدة (للمستخدم المسجّل فقط؛ الزائر لا وعد له بجدول) ===== */}
      {roleSession?.isSignedIn && (
      <section>
        <div className="flex items-center justify-between mb-2">
          <h2 className="t-section">المحاضرة القادمة</h2>
        </div>
        {scheduleStatus === 'loading' ? (
          <div className="panel p-6 text-center" role="status" aria-live="polite">
            <Loader2 size={24} className="mx-auto text-[var(--app-primary)] mb-2 animate-spin" />
            <p className="text-[13px] font-bold text-[var(--app-text)]">جارٍ تحميل الجدول…</p>
            <p className="t-meta mt-1">نجهّز المحاضرة القادمة لقسمك من الجدول الرسمي.</p>
          </div>
        ) : scheduleStatus === 'error' ? (
          <div className="panel p-6 text-center" role="alert">
            <p className="text-[13px] font-bold text-[var(--app-text)]">تعذّر تحميل الجدول الآن</p>
            <p className="t-meta mt-1">لا نعرض بيانات غير مؤكدة. تحقق من الاتصال ثم أعد المحاولة.</p>
            <button
              onClick={() => onRetrySchedule?.()}
              className="mt-3 min-h-[44px] px-4 rounded-xl bg-[var(--app-primary)] text-[var(--app-primary-text)] text-[12px] font-bold inline-flex items-center gap-1.5 active-press cursor-pointer"
            >
              <RefreshCw size={14} />
              <span>إعادة المحاولة</span>
            </button>
          </div>
        ) : currentOrNextSession ? (
          <div
            className="panel panel-hero p-5 relative overflow-hidden transition-all"
            style={{
              background: 'var(--hero-card-bg)',
              border: '1px solid var(--hero-card-border)',
              color: 'var(--hero-card-text)'
            }}
          >
            {/* Ambient Radial Glow */}
            <div
              className="absolute top-0 left-0 w-44 h-44 rounded-full blur-3xl pointer-events-none"
              style={{ background: 'radial-gradient(circle, rgba(255,255,255,0.15) 0%, transparent 70%)' }}
            />

            <div className="flex justify-between items-start mb-3 relative z-10">
              <span className="flex items-center gap-2 text-[11.5px] font-bold text-[var(--app-primary-text)]/90">
                <span className="w-2 h-2 rounded-full bg-[#B8D6C3] ring-2 ring-[#B8D6C3]/40" />
                {currentOrNextSession.day}
              </span>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-white/20 text-[#F4DDA0] border border-white/20">
                {currentOrNextSession.type || 'محاضرة'}
              </span>
            </div>

            <h3 className="text-[17px] font-extrabold text-[var(--app-primary-text)] tracking-tight relative z-10 leading-snug">
              {currentOrNextSession.subject}
            </h3>

            {/* الوقت أكبر عنصر — أهم معلومة قرار للطالب */}
            <div className="flex items-baseline gap-2 mt-2.5 relative z-10" dir="ltr">
              <Clock size={16} className="text-[#F4DDA0] self-center" />
              <span className="font-mono text-[22px] font-bold text-[var(--app-primary-text)] tracking-tight">
                {currentOrNextSession.start}
              </span>
              <span className="text-[var(--app-primary-text)]/50 text-sm">→</span>
              <span className="font-mono text-[15px] font-bold text-[var(--app-primary-text)]/85">
                {currentOrNextSession.end}
              </span>
            </div>

            {currentOrNextSession.doctor && (
              <p className="flex items-center gap-1 text-xs text-[var(--app-primary-text)]/85 mt-2 relative z-10">
                <User size={13} className="text-[var(--app-primary-text)]/70" />
                <span>{currentOrNextSession.doctor}</span>
              </p>
            )}

            <div className="mt-4 pt-3.5 border-t border-white/15 flex items-center justify-between gap-3 relative z-10">
              <div className="flex items-center gap-1.5 text-xs text-[var(--app-primary-text)] min-w-0">
                <MapPin size={15} className="text-[#B8D6C3] shrink-0" />
                <span className="font-bold truncate">{currentOrNextSession.room}</span>
                {currentOrNextSession.building && (
                  <span className="text-[11px] text-[var(--app-primary-text)]/75 truncate">· {currentOrNextSession.building}</span>
                )}
              </div>
              <button
                onClick={() => onShowOnMap(currentOrNextSession.locationId, { roomId: currentOrNextSession.locationId, expectedName: currentOrNextSession.room, expectedBuilding: currentOrNextSession.building, expectedFloor: currentOrNextSession.floor })}
                className="px-4 py-2 min-h-[38px] rounded-xl bg-white/20 hover:bg-white/30 text-[var(--app-primary-text)] text-xs font-bold flex items-center gap-1.5 border border-white/30 transition-all active-press cursor-pointer shrink-0"
              >
                <span>التوجه للقاعة</span>
                <ArrowLeft size={13} />
              </button>
            </div>
          </div>
        ) : (
          /* حالة فراغ حقيقية — بلا ادعاء */
          <div className="panel p-6 text-center">
            <CalendarDays size={28} className="mx-auto text-[var(--app-text-subtle)] mb-2" />
            <p className="text-[13px] font-bold text-[var(--app-text)]">لا توجد محاضرة قادمة</p>
            <p className="t-meta mt-1">لم نجد حصصًا مطابقة للقسم والفرقة المختارين في الجدول الرسمي.</p>
          </div>
        )}
      </section>
      )}

      {/* ===== الأدوات السريعة — بلا حدود: أخف من Hero درجة ===== */}
      <section>
        <h2 className="t-section mb-2">استكشف الجامعة</h2>
        <div className="grid grid-cols-4 gap-2">
          {[
            { id: 'map', label: 'الطوابق', sub: 'المخططات', Icon: Layers, tint: 'var(--app-primary-light)', fg: 'var(--app-primary)' },
            { id: 'navigation', label: 'الملاحة', sub: 'مسارات داخلية', Icon: Navigation, tint: 'var(--brand-soft-lilac)', fg: 'var(--app-primary)' },
            { id: 'schedule', label: 'الجدول', sub: !roleSession?.isSignedIn ? 'بحساب معتمد' : scheduleStatus === 'loading' ? 'جارٍ التحميل' : scheduleStatus === 'error' ? 'تعذّر التحميل' : `${schedule.length} حصة`, Icon: Calendar, tint: 'rgba(244,221,160,0.35)', fg: '#303247' },
            { id: 'more', label: 'المباني', sub: 'الدليل', Icon: Building2, tint: 'rgba(184,214,195,0.35)', fg: '#2c533c' },
          ].map(({ id, label, sub, Icon, tint, fg }) => (
            <button
              key={id}
              onClick={() => onSwitchTab(id)}
              className="min-h-[84px] rounded-2xl bg-[var(--app-surface)] border border-[var(--app-border)] p-2 flex flex-col items-center justify-center gap-1.5 hover:border-[var(--app-primary)]/50 hover:shadow-sm transition-all active-press cursor-pointer"
              aria-label={label}
            >
              <span
                className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                style={{ backgroundColor: tint, color: fg }}
              >
                <Icon size={17} />
              </span>
              <span className="text-[11px] font-bold text-[var(--app-text)] leading-none">{label}</span>
              <span className="text-[9.5px] text-[var(--app-text-muted)] leading-none truncate max-w-full">{sub}</span>
            </button>
          ))}
        </div>
      </section>

      {/* ===== الأماكن البارزة — chips أفقية بدل شبكة صناديق ===== */}
      <section>
        <div className="flex items-center justify-between mb-2">
          <h2 className="t-section">أماكن بارزة في المبنى الملحق</h2>
          <button
            onClick={() => onSwitchTab('map')}
            className="text-[11px] font-bold text-[var(--app-primary)] hover:underline flex items-center gap-0.5 min-h-[36px] px-1 active-press cursor-pointer"
          >
            <span>كل الطوابق</span>
            <ArrowLeft size={12} />
          </button>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1.5 -mx-4 px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {[
            { id: 'bld-annex-f3-room-37', name: 'حجرة 37', floor: 'د3', desc: 'قاعة محاضرات' },
            { id: 'bld-annex-f3-lab-zoo-a1', name: 'معمل A1', floor: 'د3', desc: 'علم حيوان' },
            { id: 'bld-annex-f2-room-33', name: 'حجرة 33', floor: 'د2', desc: 'مدرج رئيسي' },
            { id: 'bld-annex-f1-modaraj-4', name: 'مدرج 4', floor: 'د1', desc: 'المدرج الكبير' },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => onShowOnMap(item.id)}
              className="shrink-0 min-h-[52px] px-3.5 py-2 rounded-2xl bg-[var(--app-surface)] border border-[var(--app-border)] flex items-center gap-2 hover:border-[var(--app-primary)]/60 transition-colors active-press cursor-pointer text-right"
            >
              <MapPin size={14} className="text-[var(--app-primary)] shrink-0" />
              <span>
                <span className="block text-[12px] font-bold text-[var(--app-text)] leading-tight">{item.name}</span>
                <span className="block t-micro leading-tight">{item.floor} · {item.desc}</span>
              </span>
            </button>
          ))}
        </div>
      </section>

    </div>
  );
}

function AlertTriangle({ size = 14, className = '' }) {
  return <span className={className} style={{ width: size, height: size, display: 'inline-block' }}>⚠️</span>;
}
function Info({ size = 14, className = '' }) {
  return <span className={className} style={{ width: size, height: size, display: 'inline-block' }}>ℹ️</span>;
}
function Clock3({ size = 14, className = '' }) {
  return <span className={className} style={{ width: size, height: size, display: 'inline-block' }}>⏳</span>;
}

/** صف حساب الطالب — معلومتان أساسيتان في صف واحد، بلا شبكة صناديق */
function StudentAccountRow({ profile, onOpenProfile, onSwitchTab }) {
  const dept = (profile?.department || '').trim();
  const level = (profile?.academic_level || '').trim();
  const linked = Boolean(dept && level);
  return (
    <div className="panel p-3 flex items-center gap-3">
      <div className="min-w-0 flex-1">
        <p className="text-[12px] font-bold text-[var(--app-text)] truncate">
          {dept || 'القسم غير موثق'}{level ? ` · ${level}` : ''}
        </p>
        <p className="t-micro truncate mt-0.5">
          {linked ? 'ملفك موثوق — جدولك الشخصي متاح في تبويب الجدول.' : 'حدّثي القسم والفرقة من «حسابي» لتتوفر الجداول الشخصية.'}
        </p>
        {!linked && (
          <button
            onClick={() => (onOpenProfile ? onOpenProfile() : onSwitchTab('more'))}
            className="mt-1.5 min-h-[32px] px-3 rounded-lg bg-[var(--app-primary-light)] text-[var(--app-primary)] text-[11px] font-bold active-press cursor-pointer"
          >
            تحديث بياناتي
          </button>
        )}
      </div>
      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--brand-sage-green)]/25 text-[var(--brand-sage-text)] dark:text-[var(--brand-sage-green)] border border-[var(--brand-sage-green)]/40 shrink-0">
        مقبول
      </span>
    </div>
  );
}

/** بطاقة محاضرات هيئة التدريس (exclusive matching — لا data) */
const STATUS_AR = { On: 'قائمة', Cancelled: 'ملغاة', Rescheduled: 'مؤجلة' };
function FacultyLecturesCard({ schedule, scheduleStatus = 'ready', profile, onSwitchTab, onShowOnMap }) {
  const matches = useMemo(() => facultyAssignedSessions(schedule, profile), [schedule, profile]);
  const [showAll, setShowAll] = React.useState(false);

  if (scheduleStatus === 'loading' || scheduleStatus === 'error') {
    return (
      <div className="rounded-xl p-3.5 border border-amber-200 bg-amber-50/60 dark:bg-amber-500/10 dark:border-amber-500/30">
        <p className="text-[12px] font-black text-amber-800 dark:text-amber-300 mb-1">محاضراتي المسندة</p>
        <p className="t-meta">
          {scheduleStatus === 'loading' ? 'جارٍ تحميل الجدول لعرض محاضراتك…' : 'تعذّر تحميل الجدول الآن، لذلك لا نعرض محاضراتك. أعد المحاولة من بطاقة المحاضرة القادمة.'}
        </p>
      </div>
    );
  }

  if (matches === null) {
    return (
      <div className="rounded-xl p-3.5 border border-amber-200 bg-amber-50/60 dark:bg-amber-500/10 dark:border-amber-500/30">
        <p className="text-[12px] font-black text-amber-800 dark:text-amber-300 mb-1">محاضراتي المسندة</p>
        <p className="t-meta">
          لا يمكن عرض محاضراتك — حسابك لا يحتوي اسم كامل موثّق يطابق سجلات الجدول. حدّث اسمك في «حسابي» أو راجع الإدارة.
        </p>
      </div>
    );
  }
  if (matches.length === 0) {
    return (
      <div className="panel p-4">
        <p className="text-[12px] font-black text-[var(--app-text)] mb-1">محاضراتي المسندة</p>
        <p className="t-meta">لا توجد محاضرات مسندة موثوقة تحمل اسمك في جدول هذا الفصل. راجع الإدارة أو استخدم البحث العام.</p>
      </div>
    );
  }
  const shown = showAll ? matches : matches.slice(0, 4);
  return (
    <section>
      <div className="flex items-center justify-between mb-2">
        <h2 className="t-section">محاضراتي المسندة</h2>
        <button
          onClick={() => onSwitchTab('schedule')}
          className="min-h-[36px] text-[11px] font-bold text-[var(--app-primary)] hover:underline cursor-pointer"
        >{matches.length} حصة · الجدول ←</button>
      </div>
      <div className="panel p-3 space-y-2">
        <p className="t-micro">إسنادك مُطابق بالاسم الموثّق — حصصك أنت فقط؛ الجدول العام كامل في تبويبه.</p>
        {shown.map(s => (
          <div key={s.id} className="rounded-xl bg-[var(--app-surface-muted)] border border-[var(--app-border)] p-2.5">
            <div className="flex items-start justify-between gap-2">
              <p className="text-[12px] font-black text-[var(--app-text)] truncate">{s.subject}</p>
              <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded shrink-0 ${
                s.status === 'Cancelled' ? 'bg-red-500/15 text-red-700 dark:text-red-300' :
                s.status === 'Rescheduled' ? 'bg-[var(--brand-butter-yellow)]/30 text-[var(--brand-butter-text)] dark:text-[var(--brand-butter-yellow)]' :
                'bg-[var(--brand-sage-green)]/25 text-[var(--brand-sage-text)] dark:text-[var(--brand-sage-green)]'}`}>
                {STATUS_AR[s.status] || s.status || '—'}
              </span>
            </div>
            <p className="t-micro mt-0.5">
              {s.day} · {s.start}–{s.end} · {s.type && s.type !== 'غير محدد' ? s.type + ' · ' : ''}{s.room || 'قاعة قيد المراجعة'}{s.building && s.building !== 'غير محدد' ? ` (${s.building})` : ''}
            </p>
            {s.locationId && s.locationId !== 'online' && s.locationId !== 'unmatched' && (
              <button
                onClick={() => onShowOnMap(s.locationId, { roomId: s.locationId, expectedName: s.room, expectedBuilding: s.building, expectedFloor: s.floor })}
                className="mt-1.5 min-h-[30px] px-2.5 rounded-lg bg-[var(--app-primary-light)] text-[var(--app-primary)] text-[10px] font-bold active-press cursor-pointer"
              >تحديد على الخريطة</button>
            )}
          </div>
        ))}
        {matches.length > 4 && (
          <button
            onClick={() => setShowAll(v => !v)}
            className="w-full min-h-[36px] rounded-xl bg-[var(--app-surface-muted)] border border-[var(--app-border)] text-[11px] font-bold text-[var(--app-text-muted)] cursor-pointer"
          >{showAll ? 'إخفاء التفاصيل' : `عرض كل الحصص (${matches.length})`}</button>
        )}
      </div>
    </section>
  );
}
