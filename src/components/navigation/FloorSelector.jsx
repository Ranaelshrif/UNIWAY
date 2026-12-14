/**
 * محدد الطوابق الهرمي (Floor Selector)
 * المستوى الأول: خريطة الحرم → المستوى الثاني: طوابق المبنى المختار فقط → المستوى الثالث: مخطط الطابق
 * زر الرجوع من طابق معين يعيد لقائمة طوابق المبنى، وزر "خريطة الحرم" يعيد لخريطة الحرم الكاملة.
 */

import React from 'react';
import { Layers, Map, ArrowRight } from 'lucide-react';
import { CAMPUS_FLOORS } from '../../data/floorsData.js';
import { CAMPUS_BUILDINGS } from '../../data/buildingsData.js';
import { getZonesForFloor } from '../../data/annexFloorZones.js';
import { getGenericZonesForFloor } from '../../data/campusFloorZones.js';

export default function FloorSelector({
  selectedBuilding,   // معرف المبنى الحالي أو 'campus' لخريطة الحرم
  selectedFloor,      // معرف الطابق المختار أو null
  onSelectFloor,      // (floorId) => void
  onGoCampus,         // () => void الرجوع لخريطة الحرم
  onBackToBuilding,   // () => void الرجوع من الطابق لقائمة طوابق المبنى
  locations = []
}) {
  // حساب عدد القاعات في كل طابق مع أولوية المخطط المعماري المعتمد
  const getRoomCountForFloor = (floorId) => {
    // الملحق: مناطق معتمدة يدويًا — بقية المباني: مناطق مولدة من المخططات المعمارية
    const annexZones = getZonesForFloor(floorId);
    const floorInfo = CAMPUS_FLOORS.find(f => f.id === floorId);
    const genericZones = getGenericZonesForFloor(floorInfo?.dbId);
    const seen = new Set(annexZones.map(z => z.id));
    const count = annexZones.length + genericZones.filter(
      z => !seen.has(z.id) && !(z.roomId && annexZones.some(a => a.id === z.roomId))
    ).length;
    if (count > 0) return count;
    if (floorId === 'all') return locations.length;
    return locations.filter(loc => loc.floor === floorId || (floorId === 'الدور 2' && loc.floor === 'أدوار متعددة')).length;
  };

  const currentFloor = CAMPUS_FLOORS.find(f => f.id === selectedFloor);
  const currentBuilding = CAMPUS_BUILDINGS.find(b => b.id === selectedBuilding);
  // طوابق المبنى المختار فقط — لا تُعرض طوابق مبنى آخر إطلاقاً
  const buildingFloors = selectedBuilding && selectedBuilding !== 'campus'
    ? CAMPUS_FLOORS.filter(f => f.building === currentBuilding?.nameAr)
    : [];

  return (
    <div className="bg-[var(--app-surface)] rounded-2xl p-3.5 border border-[var(--app-border)] shadow-xs space-y-2.5 transition-colors">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-bold text-[var(--app-text)]">
          <div className="w-6 h-6 rounded-lg bg-[var(--brand-muted-lavender)]/15 text-[var(--brand-muted-lavender)] flex items-center justify-center">
            <Layers size={14} />
          </div>
          <span>
            {currentBuilding
              ? `طوابق ${currentBuilding.nameAr} (${buildingFloors.length} أدوار)`
              : 'خريطة الحرم الكاملة'}
          </span>
        </div>
        {selectedBuilding !== 'campus' && (
          <button
            onClick={onGoCampus}
            className="min-h-[40px] px-3 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1.5 bg-[#303247] text-[var(--app-primary-text)] shadow-md hover:opacity-90 transition-all cursor-pointer active:scale-95 shrink-0"
            title="الرجوع إلى خريطة الحرم"
          >
            <ArrowRight size={13} />
            <span>خريطة الحرم</span>
          </button>
        )}
      </div>

      {/* Segmented Floor Tabs (Google Maps inspired with >= 44px touch targets) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {selectedBuilding === 'campus' ? (
          /* مستوى الحرم: شريط نشط واحد — اختيار المبنى يتم من الكروكي نفسه */
          <span className="min-h-[32px] text-[11px] font-bold flex items-center gap-1.5 text-[var(--app-text-muted)]">
            <Map size={13} className="text-[var(--brand-muted-lavender)]" />
            <span>انقر أي مبنى على الكروكي لعرض طوابقه</span>
          </span>
        ) : (
          <React.Fragment>
            {/* زر الرجوع من الطابق المفتوح إلى قائمة طوابق المبنى */}
            {selectedFloor && (
              <button
                onClick={onBackToBuilding}
                className="min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold shrink-0 flex items-center gap-1.5 bg-[var(--app-surface-muted)] hover:bg-[var(--brand-soft-lilac)]/20 text-[var(--app-text)] border border-[var(--app-border)] transition-all cursor-pointer active:scale-95"
                title="الرجوع إلى طوابق المبنى"
              >
                <ArrowRight size={13} />
                <span>طوابق المبنى</span>
              </button>
            )}

            {/* طوابق المبنى المختار فقط */}
            {buildingFloors.map((floor) => {
              const isSelected = selectedFloor === floor.id;
              const count = getRoomCountForFloor(floor.id);

              return (
                <button
                  key={floor.id}
                  onClick={() => onSelectFloor(floor.id)}
                  className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 transition-all flex items-center gap-2 cursor-pointer ${
                    isSelected
                      ? 'bg-[var(--brand-muted-lavender)] text-[var(--app-primary-text)] shadow-md shadow-[#7772B5]/30 ring-2 ring-[#7772B5]/20'
                      : 'bg-[var(--app-surface-muted)] hover:bg-[var(--brand-soft-lilac)]/20 text-[var(--app-text)] border border-[var(--app-border)]'
                  }`}
                >
                  <span className="leading-none">{floor.shortName}</span>
                  {/* عرض فقط: عندما لا تكون بيانات القاعات مرتبطة بعد (مرحلة 4) لا نعرض صفرًا مضللًا */}
                  <span
                    title={count > 0 ? `${count} قاعة ومرفق (منها مناطق تقديرية)` : 'بيانات القاعات قيد الربط (المرحلة 4)'}
                    className={`text-[10px] px-2 py-0.5 rounded-full font-bold leading-none ${
                      isSelected
                        ? 'bg-white/25 text-[var(--app-primary-text)]'
                        : 'bg-[var(--app-surface)] text-[var(--app-text-muted)] border border-[var(--app-border)]'
                    }`}
                  >
                    {count > 0 ? count : 'قيد الربط'}
                  </span>
                </button>
              );
            })}
          </React.Fragment>
        )}
      </div>

      {/* Selected Floor Subtitle */}
      {currentFloor && (
        <div className="text-[11px] text-[var(--app-text-muted)] bg-[var(--app-surface-muted)] px-3 py-2 rounded-xl border border-[var(--app-border)] flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--brand-muted-lavender)]" />
            <span className="font-bold text-[var(--app-text)]">
              {currentFloor.name}:
            </span>
          </div>
          <span className="truncate text-left text-[11px] font-medium text-[var(--app-text-muted)]">
            {currentFloor.description}
          </span>
        </div>
      )}
    </div>
  );
}
