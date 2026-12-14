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
  canAddSession = false,
  theme = 'light',
  onToggleTheme
}) {
  return (
    <header className="sticky top-0 z-30 bg-[var(--app-bg-header)] backdrop-blur-md border-b border-black/20 transition-colors">
      <div className="max-w-md mx-auto px-4 h-[60px] flex items-center justify-between gap-2.5">
        {/* Brand Asset Lockup */}
        <div className="min-w-0 flex-1 overflow-hidden text-[var(--bar-fg)]">
          <UniwayLogo size="md" showSubtitle={true} showFacultyBadge={true} />
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Search Trigger */}
          <button
            onClick={onOpenSearch}
            className="min-h-[44px] min-w-[44px] p-2.5 rounded-xl bg-[var(--bar-search-bg)] hover:bg-white/20 text-[var(--bar-search-fg)] flex items-center justify-center transition-colors border border-white/15 active-press cursor-pointer"
            aria-label="بحث شامل في القاعات والجدول"
            title="بحث شامل في القاعات والجدول"
          >
            <Search size={17} className="text-[var(--bar-search-fg)]" />
          </button>

          {/* Add Session Button on Schedule Tab — للأدمن فقط (canAdminPanel) */}
          {activeTab === 'schedule' && onOpenAddSession && canAddSession && (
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
