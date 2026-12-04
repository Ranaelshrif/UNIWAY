import React from 'react';
import {
  Building,
  RefreshCw,
  MapPin,
  Sun,
  Moon,
  Palette,
  Check,
  LifeBuoy,
  Footprints,
  UserCircle,
  UserPlus,
  LogIn,
  ChevronLeft,
  Smartphone,
  ShieldCheck,
  Layers
} from 'lucide-react';
import { CAMPUS_BUILDINGS } from '../../data/buildingsData.js';
import { getRoleBanner } from '../../utils/roleAccess.js';
import UniwayLogo from '../common/UniwayLogo.jsx';
import AdminDashboardView from '../admin/AdminDashboardView.jsx';
import { ACCENT_PALETTES } from '../../utils/themeManager.js';
import { resolveRoleSession as resolveRoleSessionLite } from '../../utils/roleAccess.js';

/**
 * MoreView — «Calm Campus» (إعادة تركيب، 2026-12-04)
 * قبل: 9 بطاقات متساوية الوزن (منها أدوات مطوّر وادعاءات غير مثبتة).
 * بعد: رأس ملف شخصي (تدرّج الهوية) + أقسام بعناوين نصية وحاوية واحدة لكل قسم.
 * حُذف: رقاقات HEX (أدوات مطوّر)، بطاقة «مواصفات» بادعاءات غير مثبتة (مزامنة حية)، فقرة الهوية الطويلة.
 * حُفظ: كل الوظائف — المظهر/التمييز/Walk-to-Map/الدعم/المباني/تحديث الجدول/الأدمن.
 */
export default function MoreView({
  onResetSchedule,
  scheduleCount = 126,
  theme = 'light',
  onSetTheme,
  accent = 'lavender',
  onSetAccent,
  onOpenSupport,
  authUser,
  authProfile,
  onOpenLogin,
  onOpenSignup,
  onOpenProfile
}) {
  const banner = authProfile ? getRoleBanner(resolveRoleSessionLite(authUser, authProfile)) : null;
  const ROLE_AR = { student: 'طالب', faculty: 'عضو هيئة تدريس', employee: 'موظف', admin: 'إدارة' };
  const STATUS_AR = { pending: 'بانتظار موافقة', approved: 'مقبول', rejected: 'مرفوض' };
  const email = authUser?.email || '';
  const initial = email ? email[0].toUpperCase() : null;
  const roleAr = authProfile ? (ROLE_AR[authProfile.role] || authProfile.role) : null;
  const statusAr = authProfile?.account_status ? (STATUS_AR[authProfile.account_status] || '') : '';

  return (
    <div className="space-y-5">

      {/* شريط حالة الحساب (pending / rejected) */}
      {banner && (banner.tone === 'warn') && (
        <div className="rounded-xl px-3 py-2.5 text-[11.5px] font-bold border bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-500/10 dark:border-amber-500/30 dark:text-amber-300">
          {banner.text}
        </div>
      )}

      {/* ===== رأس الحساب — بطاقة الهوية الوحيدة الثقيلة في هذه الشاشة ===== */}
      <div
        className="panel panel-hero p-4 relative overflow-hidden"
        style={{
          background: 'var(--hero-card-bg)',
          border: '1px solid var(--hero-card-border)',
          color: 'var(--hero-card-text)'
        }}
      >
        <div
          className="absolute top-0 left-0 w-40 h-40 rounded-full blur-3xl pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(255,255,255,0.15) 0%, transparent 70%)' }}
        />
        <div className="relative z-10">
          {authUser ? (
            <>
              <div className="flex items-center gap-3">
                <span className="w-12 h-12 rounded-2xl bg-white/20 border border-white/25 flex items-center justify-center text-lg font-black text-[var(--app-primary-text)] shrink-0">
                  {initial || '؟'}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-extrabold truncate" dir="ltr">{email}</p>
                  <p className="text-[11px] text-[var(--app-primary-text)]/85 mt-0.5">
                    {roleAr}{statusAr ? ` · ${statusAr}` : ''}
                  </p>
                </div>
              </div>
              <button
                onClick={onOpenProfile}
                className="w-full min-h-[44px] mt-3.5 py-2.5 rounded-xl bg-white/20 hover:bg-white/30 border border-white/30 text-[var(--app-primary-text)] text-xs font-bold flex items-center justify-center gap-2 transition-all active-press cursor-pointer"
              >
                <UserCircle size={15} />
                <span>فتح ملف حسابي</span>
              </button>
            </>
          ) : (
            <>
              <div className="flex items-center gap-3">
                <span className="w-12 h-12 rounded-2xl bg-white/20 border border-white/25 flex items-center justify-center text-[var(--app-primary-text)] shrink-0">
                  <UserCircle size={24} />
                </span>
                <div className="min-w-0">
                  <p className="text-[14px] font-extrabold">أنت تصفحين كزائرة</p>
                  <p className="text-[11px] text-[var(--app-primary-text)]/85 mt-0.5">أنشئي حسابًا لجدولك وخرائطك المخصصة</p>
                </div>
              </div>
              <div className="flex gap-2 mt-3.5">
                <button
                  onClick={onOpenSignup}
                  className="flex-1 min-h-[44px] py-2.5 rounded-xl bg-white text-[#303247] text-xs font-bold flex items-center justify-center gap-1.5 active-press cursor-pointer"
                >
                  <UserPlus size={15} />
                  <span>إنشاء حساب</span>
                </button>
                <button
                  onClick={onOpenLogin}
                  className="flex-1 min-h-[44px] py-2.5 rounded-xl bg-white/20 hover:bg-white/30 border border-white/30 text-[var(--app-primary-text)] text-xs font-bold flex items-center justify-center gap-1.5 active-press cursor-pointer"
                >
                  <LogIn size={15} />
                  <span>تسجيل الدخول</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* لوحة الأدمن (approved admin فقط — الحجب الحقيقي على السيرفر) */}
      {authProfile?.role === 'admin' && authProfile?.account_disabled !== true && authProfile?.account_status === 'approved' && <AdminDashboardView />}
      {authProfile?.role === 'admin' && (authProfile?.account_disabled === true || authProfile?.account_status !== 'approved') && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-[11px] font-bold text-amber-800">
          لوحة الإدارة معلّقة: حسابك الإداري غير مُفعّل/معطّل.
        </div>
      )}

      {/* ===== المظهر والهوية ===== */}
      <section>
        <h2 className="t-section mb-2">المظهر والهوية</h2>
        <div className="panel p-4 space-y-4">
          {/* وضع العرض */}
          <div>
            <p className="t-label mb-2">وضع العرض</p>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => onSetTheme && onSetTheme('light')}
                aria-pressed={theme === 'light'}
                className={`min-h-[44px] px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  theme === 'light'
                    ? 'bg-[var(--app-primary)] text-[var(--app-primary-text)] shadow-sm ring-1 ring-[var(--app-primary)]/40'
                    : 'bg-[var(--app-surface-muted)] text-[var(--app-text)] border border-[var(--app-border)] hover:bg-[var(--brand-soft-lilac)]/15'
                }`}
              >
                <Sun size={15} />
                <span>فاتح (Warm Cream)</span>
              </button>
              <button
                onClick={() => onSetTheme && onSetTheme('dark')}
                aria-pressed={theme === 'dark'}
                className={`min-h-[44px] px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  theme === 'dark'
                    ? 'bg-[var(--app-primary)] text-[var(--app-primary-text)] shadow-sm ring-1 ring-[var(--app-primary)]/40'
                    : 'bg-[var(--app-surface-muted)] text-[var(--app-text)] border border-[var(--app-border)] hover:bg-[var(--brand-soft-lilac)]/15'
                }`}
              >
                <Moon size={15} />
                <span>داكن (Deep Ink)</span>
              </button>
            </div>
          </div>

          {/* لوحة التمييز */}
          <div>
            <p className="t-label mb-2">لون التمييز</p>
            <div className="grid grid-cols-3 gap-2">
              {Object.entries(ACCENT_PALETTES).map(([key, pal]) => {
                const isSelected = accent === key;
                return (
                  <button
                    key={key}
                    onClick={() => onSetAccent && onSetAccent(key)}
                    aria-pressed={isSelected}
                    className={`min-h-[52px] p-2 rounded-xl text-xs font-bold transition-all flex flex-col items-center justify-center gap-1 cursor-pointer border ${
                      isSelected
                        ? 'border-[var(--app-primary)] bg-[var(--app-primary-light)]'
                        : 'border-[var(--app-border)] bg-[var(--app-surface-muted)] hover:bg-[var(--brand-soft-lilac)]/10'
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-white/40 shadow-xs inline-block"
                        style={{ backgroundColor: pal.primary }}
                      />
                      <span className="text-[11px] text-[var(--app-text)]">{pal.nameAr.split(' (')[0]}</span>
                    </span>
                    {isSelected && (
                      <span className="text-[9px] text-[var(--app-primary)] font-bold flex items-center gap-0.5">
                        <Check size={10} />
                        <span>مفعلة</span>
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-3 border-t border-[var(--app-border)] flex items-center justify-between">
            <span className="t-meta">اتجاه الواجهة وخطوطها</span>
            <span className="text-[11.5px] font-bold text-[var(--app-text)]">العربية (RTL) · Tajawal + Outfit</span>
          </div>
        </div>
      </section>

      {/* ===== الأدوات ===== */}
      <section>
        <h2 className="t-section mb-2">أدوات</h2>
        <div className="panel divide-y divide-[var(--app-border)]">
          {/* Walk-to-Map (PoC معزول) */}
          <button
            onClick={() => {
              // داخل Capacitor WebView: الأصول مدمجة على /walkmap/ (مسار معزول). متصفح التطوير: _walkmap_prototype/.
              const isNative = !!(window.Capacitor && (window.Capacitor.isNative || window.Capacitor.isNativePlatform));
              window.location.href = isNative ? '/walkmap/index.html' : '/_walkmap_prototype/index.html';
            }}
            className="w-full min-h-[64px] p-3.5 flex items-center gap-3 text-right hover:bg-[var(--app-surface-muted)] transition-colors active-press cursor-pointer rounded-t-[17px]"
          >
            <span className="w-9 h-9 rounded-xl bg-[var(--brand-soft-lilac)]/25 text-[var(--brand-muted-lavender)] flex items-center justify-center shrink-0">
              <Footprints size={17} />
            </span>
            <span className="flex-1 min-w-0">
              <span className="flex items-center gap-2">
                <span className="text-[13px] font-bold text-[var(--app-text)]">Walk-to-Map</span>
                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-md bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 shrink-0">تجريبي</span>
              </span>
              <span className="block t-micro truncate">سجّل مسار مشيك داخل المبنى — معزول تمامًا عن الخرائط الرسمية</span>
            </span>
            <ChevronLeft size={16} className="text-[var(--app-text-subtle)] shrink-0" />
          </button>

          {/* الدعم الفني */}
          <button
            onClick={onOpenSupport}
            className="w-full min-h-[64px] p-3.5 flex items-center gap-3 text-right hover:bg-[var(--app-surface-muted)] transition-colors active-press cursor-pointer rounded-b-[17px]"
          >
            <span className="w-9 h-9 rounded-xl bg-[var(--brand-soft-lilac)]/25 text-[var(--brand-muted-lavender)] flex items-center justify-center shrink-0">
              <LifeBuoy size={17} />
            </span>
            <span className="flex-1 min-w-0">
              <span className="flex items-center gap-2">
                <span className="text-[13px] font-bold text-[var(--app-text)]">الدعم الفني</span>
                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-md bg-green-500/15 text-green-700 dark:text-green-300 border border-green-500/30 shrink-0">الأحد–الخميس</span>
              </span>
              <span className="block t-micro truncate">مشكلة في الخريطة أو الجدول؟ أسئلة شائعة وتذاكر دعم</span>
            </span>
            <ChevronLeft size={16} className="text-[var(--app-text-subtle)] shrink-0" />
          </button>
        </div>
      </section>

      {/* ===== عن الكلية والتطبيق ===== */}
      <section>
        <h2 className="t-section mb-2">عن الكلية والتطبيق</h2>
        <div className="panel p-4 space-y-4">
          {/* الحقائق القابلة للتحقق فقط — بلا ادعاءات */}
          <div className="grid grid-cols-2 gap-2">
            <div className="p-3 rounded-xl bg-[var(--app-surface-muted)] border border-[var(--app-border)]">
              <span className="t-micro block mb-0.5">الجدول الرسمي</span>
              <span className="text-[12px] font-bold text-[var(--app-text)] font-mono">{scheduleCount} حصة</span>
            </div>
            <div className="p-3 rounded-xl bg-[var(--app-surface-muted)] border border-[var(--app-border)]">
              <span className="t-micro block mb-0.5">مخططات CAD</span>
              <span className="text-[12px] font-bold text-[var(--app-text)]">المبنى الملحق (4 أدوار)</span>
            </div>
            <div className="p-3 rounded-xl bg-[var(--app-surface-muted)] border border-[var(--app-border)] col-span-2">
              <span className="t-micro block mb-0.5 flex items-center gap-1"><Smartphone size={11} /> وضع العمل</span>
              <span className="text-[12px] font-bold text-[var(--app-text)]">يعمل دون إنترنت بعد التحميل الأول</span>
            </div>
          </div>

          {/* دليل المباني */}
          <div className="space-y-2">
            <p className="t-label">دليل مباني الكلية — حرم روكسي</p>
            {CAMPUS_BUILDINGS.map((bld) => (
              <div key={bld.id} className="p-3 rounded-xl bg-[var(--app-surface-muted)] border border-[var(--app-border)]">
                <div className="flex justify-between items-start gap-2">
                  <h3 className="text-[12px] font-bold text-[var(--app-text)] flex items-center gap-1.5 min-w-0">
                    <MapPin size={13} className="text-[var(--app-primary)] shrink-0" />
                    <span className="truncate">{bld.nameAr}</span>
                  </h3>
                  <span className="t-micro font-mono shrink-0">{bld.totalFloors} طوابق</span>
                </div>
                <p className="t-micro mt-1 leading-relaxed">{bld.description}</p>
              </div>
            ))}
          </div>

          {onResetSchedule && (
            <button
              onClick={onResetSchedule}
              className="w-full min-h-[44px] py-2.5 px-3 rounded-xl bg-[var(--app-surface-muted)] hover:bg-[var(--brand-soft-lilac)]/25 text-[var(--app-text)] text-xs font-bold flex items-center justify-center gap-2 transition-colors border border-[var(--app-border)] cursor-pointer"
            >
              <RefreshCw size={14} />
              <span>تحديث الجدول من قاعدة البيانات</span>
            </button>
          )}
        </div>
      </section>

      {/* تذييل مختصر — سطر واحد بدل بطاقة */}
      <div className="text-center py-4 t-micro flex items-center justify-center gap-1.5">
        <Layers size={12} className="text-[var(--app-primary)]" />
        <span className="font-bold text-[var(--app-text)]">UNIWAY v2.0</span>
        <span>·</span>
        <span className="font-bold" dir="ltr">Ain Shams University</span>
      </div>
    </div>
  );
}
