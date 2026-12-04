import React, { useState, useMemo } from 'react';
import { Search, X, MapPin, Calendar, BookOpen, User, Building, ArrowLeft } from 'lucide-react';
import { CAMPUS_LOCATIONS } from '../../data/campusLocations.js';
import { ANNEX_LOCATIONS } from '../../data/annexLocationsData.js';

export default function UnifiedSearchModal({
  isOpen,
  onClose,
  schedule = [],
  onSelectLocationOnMap
}) {
  const [searchTerm, setSearchTerm] = useState('');

  // دمج كافة الأماكن المسجلة في الكلية مع إزالة التكرار
  const allLocations = useMemo(() => {
    const combined = [...CAMPUS_LOCATIONS];
    ANNEX_LOCATIONS.forEach(annexLoc => {
      // استبعاد الغرف الإدارية والمكاتب غير التفاعلية من نتائج البحث الطلابي
      if (annexLoc.isInteractive === false || annexLoc.isStaffOnly || annexLoc.accessibleToStudents === false) {
        return;
      }
      if (!combined.some(c => c.id === annexLoc.id || c.name === annexLoc.nameAr)) {
        combined.push({
          id: annexLoc.id,
          legacyId: annexLoc.legacyId,
          name: annexLoc.nameAr,
          building: 'المبنى الملحق',
          floor: annexLoc.floorNameAr,
          code: annexLoc.code,
          type: annexLoc.type
        });
      }
    });
    return combined;
  }, []);

  // نتائج البحث في الأماكن
  const matchingLocations = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return allLocations.slice(0, 6); // اقتراحات سريعة أولية
    return allLocations.filter(loc =>
      loc.name?.toLowerCase().includes(q) ||
      loc.code?.toLowerCase().includes(q) ||
      loc.building?.toLowerCase().includes(q) ||
      loc.floor?.toLowerCase().includes(q)
    ).slice(0, 8);
  }, [searchTerm, allLocations]);

  // نتائج البحث في الحصص والمحاضرات
  const matchingSessions = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return [];
    return schedule.filter(s =>
      s.subject?.toLowerCase().includes(q) ||
      s.doctor?.toLowerCase().includes(q) ||
      s.dept?.toLowerCase().includes(q) ||
      s.room?.toLowerCase().includes(q)
    ).slice(0, 6);
  }, [searchTerm, schedule]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[#303247]/60 backdrop-blur-xs flex items-start justify-center p-3 sm:p-6 overflow-y-auto animate-in fade-in duration-150">
      <div className="w-full max-w-md bg-[var(--app-surface)] text-[var(--app-text)] rounded-2xl shadow-2xl border border-[var(--app-border)] overflow-hidden my-auto sm:my-8 transition-colors">
        
        {/* Search Input Bar */}
        <div className="p-3.5 border-b border-[var(--app-border)] flex items-center gap-2.5 bg-[var(--app-surface-muted)]">
          <Search size={20} className="text-[var(--brand-muted-lavender)] shrink-0" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="ابحث عن قاعة، معمل، مادة، أو دكتور..."
            autoFocus
            className="w-full bg-transparent text-sm font-bold text-[var(--app-text)] placeholder-[var(--app-text-muted)] outline-none"
          />
          {searchTerm ? (
            <button
              onClick={() => setSearchTerm('')}
              className="w-8 h-8 rounded-full hover:bg-[var(--app-surface)] text-[var(--app-text-muted)] hover:text-[var(--app-text)] flex items-center justify-center transition-colors cursor-pointer"
              aria-label="مسح البحث"
            >
              <X size={16} />
            </button>
          ) : (
            <button
              onClick={onClose}
              className="text-xs font-bold text-[var(--app-text-muted)] hover:text-[var(--app-text)] px-3 py-1.5 rounded-xl hover:bg-[var(--app-surface)] transition-colors cursor-pointer"
            >
              إلغاء
            </button>
          )}
        </div>

        {/* Results Container */}
        <div className="max-h-[65vh] overflow-y-auto p-3.5 space-y-4 divide-y divide-[var(--app-border)]">
          
          {/* قسم الأماكن والقاعات */}
          <div>
            <div className="text-[11px] font-bold text-[var(--app-text-muted)] uppercase tracking-wider mb-2.5 flex items-center justify-between">
              <span>القاعات والمعامل ({matchingLocations.length})</span>
              {!searchTerm && <span className="text-[10px] text-[var(--brand-muted-lavender)] font-bold">أماكن مقترحة</span>}
            </div>

            {matchingLocations.length === 0 ? (
              <p className="text-xs text-[var(--app-text-muted)] py-2">لا توجد قاعات مطابقة لبحثك</p>
            ) : (
              <div className="space-y-2">
                {matchingLocations.map((loc) => (
                  <button
                    key={loc.id}
                    onClick={() => {
                      onSelectLocationOnMap(loc.id);
                      onClose();
                    }}
                    className="w-full min-h-[48px] p-2.5 rounded-xl hover:bg-[var(--brand-soft-lilac)]/15 border border-transparent hover:border-[var(--brand-soft-lilac)]/40 flex items-center justify-between transition-colors text-right group cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-[var(--brand-muted-lavender)]/15 text-[var(--brand-muted-lavender)] flex items-center justify-center shrink-0 group-hover:bg-[var(--brand-muted-lavender)] group-hover:text-[var(--app-primary-text)] transition-colors">
                        <MapPin size={17} />
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-xs font-bold text-[var(--app-text)] truncate group-hover:text-[var(--brand-muted-lavender)]">
                          {loc.name}
                        </h4>
                        <p className="text-[11px] text-[var(--app-text-muted)] truncate">
                          {loc.building} • {loc.floor}
                        </p>
                      </div>
                    </div>
                    <span className="text-[11px] font-bold text-[var(--brand-muted-lavender)] shrink-0 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <span>عرض</span>
                      <ArrowLeft size={13} />
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* قسم المحاضرات في الجدول */}
          {searchTerm && (
            <div className="pt-3.5">
              <div className="text-[11px] font-bold text-[var(--app-text-muted)] uppercase tracking-wider mb-2.5">
                الحصص والسكاشن في الجدول ({matchingSessions.length})
              </div>

              {matchingSessions.length === 0 ? (
                <p className="text-xs text-[var(--app-text-muted)] py-2">لا توجد محاضرات مطابقة لكلمة البحث</p>
              ) : (
                <div className="space-y-2.5">
                  {matchingSessions.map((session) => (
                    <div
                      key={session.id}
                      className="p-3 rounded-xl bg-[var(--app-surface-muted)] border border-[var(--app-border)] space-y-2"
                    >
                      <div className="flex justify-between items-start gap-2">
                        <h4 className="text-xs font-bold text-[var(--app-text)]">{session.subject}</h4>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[var(--brand-soft-lilac)]/25 text-[var(--brand-deep-ink)] dark:text-[var(--brand-soft-lilac)] shrink-0 font-mono">
                          {session.day} {session.start}
                        </span>
                      </div>
                      <p className="text-[11px] text-[var(--app-text-muted)]">
                        {session.dept} • {session.doctor}
                      </p>
                      <div className="pt-2 flex items-center justify-between border-t border-[var(--app-border)]">
                        <span className="text-[11px] text-[var(--app-text)] font-medium flex items-center gap-1.5">
                          <MapPin size={13} className="text-[var(--brand-muted-lavender)]" />
                          <span>{session.room}</span>
                        </span>
                        <button
                          onClick={() => {
                            onSelectLocationOnMap(session.locationId);
                            onClose();
                          }}
                          className="min-h-[36px] px-2.5 py-1 text-[11px] font-bold text-[var(--brand-muted-lavender)] hover:underline flex items-center gap-1 cursor-pointer"
                        >
                          <span>تحديد الموقع</span>
                          <span>📍</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* حالة عدم وجود أي نتائج */}
          {searchTerm && matchingLocations.length === 0 && matchingSessions.length === 0 && (
            <div className="text-center py-8">
              <div className="w-12 h-12 rounded-2xl bg-[var(--app-surface-muted)] text-[var(--app-text-muted)] flex items-center justify-center mx-auto mb-2.5">
                <Search size={22} className="text-[var(--brand-soft-lilac)]" />
              </div>
              <h4 className="text-xs font-bold text-[var(--app-text)]">لم نجد أي نتائج مطابقة</h4>
              <p className="text-[11px] text-[var(--app-text-muted)] mt-1">
                تأكد من كتابة اسم القاعة أو المادة بشكل صحيح
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
