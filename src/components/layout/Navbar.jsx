import React from 'react';
import { Search, Plus } from 'lucide-react';
import UniwayLogo from '../common/UniwayLogo.jsx';

/**
 * Navbar — «Calm Campus» (2026-12-04)
 * - أُزيل زر المظهر (داكن/فاتح) من الشريط: مكانه الطبيعي «المزيد → المظهر والهوية».
 *   قرار تصميمي: الشريط العلوي هوية + إجراء سياقي واحد، لا إعدادات عامة.
 * - onToggleTheme بقي في الـprops للتوافق (غير مستخدم في العرض).
 */
export default function Navbar({
  onOpenSearch,
  activeTab,
  onOpenAddSession,
  theme = 'light',
  onToggleTheme
}) {
  return (
    <header className="sticky top-0 z-30 bg-[var(--app-bg-header)]/95 backdrop-blur-md border-b border-[var(--app-border)] transition-colors">
      <div className="max-w-md mx-auto px-4 h-[60px] flex items-center justify-between gap-2.5">
        {/* Brand Asset Lockup */}
        <div className="min-w-0 flex-1 overflow-hidden">
          <UniwayLogo size="md" showSubtitle={true} showFacultyBadge={true} />
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Search Trigger */}
          <button
            onClick={onOpenSearch}
            className="min-h-[44px] min-w-[44px] p-2.5 rounded-xl bg-[var(--app-surface)] hover:bg-[var(--app-surface-muted)] text-[var(--app-text)] flex items-center justify-center transition-colors border border-[var(--app-border)] active-press cursor-pointer"
            aria-label="بحث شامل في القاعات والجدول"
            title="بحث شامل في القاعات والجدول"
          >
            <Search size={17} className="text-[var(--app-primary)]" />
          </button>

          {/* Add Session Button on Schedule Tab */}
          {activeTab === 'schedule' && onOpenAddSession && (
            <button
              onClick={onOpenAddSession}
              className="min-h-[44px] px-3.5 rounded-xl bg-[var(--app-primary)] hover:bg-[var(--app-primary-hover)] text-[var(--app-primary-text)] text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all active-press cursor-pointer"
              aria-label="إضافة حصة دراسية جديدة"
              title="إضافة حصة دراسية جديدة"
            >
              <Plus size={16} />
              <span>إضافة</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
