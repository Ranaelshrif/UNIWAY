/**
 * FloorMapScreen — شاشة الدور بنمط الخرائط (المرحلة 2)
 *
 * تُستخدم فقط للأدوار التي لها ملف بيانات في src/data/maps/.
 * باقي الأدوار تبقى على FloorMapView القديم بلا تغيير.
 */
import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight, ShieldCheck, Compass, X, MapPin, Radio, CheckCircle2, ChevronLeft
} from 'lucide-react';
import MapCanvas from './MapCanvas.jsx';
import { roomTypeLabel } from '../../data/floorMapData.js';
import { getZonesForFloor } from '../../data/annexFloorZones.js';
import { computeFloorNavigationRoute, getGraphForFloor } from '../../services/navigationService.js';
import { routeThroughCorridors } from '../../services/corridorRouting';

const clamp = (v, a, b) => Math.min(Math.max(v, a), b);

export default function FloorMapScreen({
  floorInfo,
  map,
  selectedLocationId,
  onSelectLocation,
  onClearSelection,
  onBackToBuilding,
  onSetActiveNavPath,
  onSwitchToSchedule,
  activeNavPath,
  schedule,
  getLiveSessionInRoom,
  locationFix = null
}) {
  const [focus, setFocus] = useState(null);

  const rooms = map.rooms;
  const activeRoom = useMemo(
    () => rooms.find((r) => r.id === selectedLocationId || r.legacyId === selectedLocationId) || null,
    [rooms, selectedLocationId]
  );

  const liveSession = selectedLocationId ? getLiveSessionInRoom(schedule, selectedLocationId) : null;

  const graph = useMemo(
    () => getGraphForFloor(floorInfo?.id) || getGraphForFloor(floorInfo?.dbId) || null,
    [floorInfo?.id, floorInfo?.dbId]
  );

  // مسار من مدخل الدور إلى باب القاعة (نفس منطق الخريطة القديمة)
  const route = useMemo(() => {
    if (!activeRoom || !graph) return null;
    const entrance = Object.values(graph.nodes).find(
      (n) => n.type === 'BUILDING_ENTRANCE' && n.accessStatus === 'STUDENT_ACCESS'
    );
    const startId = entrance ? entrance.id : 'node-f1-entrance-main';
    const base = computeFloorNavigationRoute(startId, activeRoom.id, graph.floorId);
    if (!base || base.nodes.length < 2) return null;

    const first = base.nodes[0];
    const door = base.nodes[base.nodes.length - 1];
    const zones = getZonesForFloor(floorInfo?.id);
    const corridor = routeThroughCorridors(
      [first.x, first.y], [door.x, door.y], zones, activeRoom.id
    );
    if (corridor && corridor.length > 1) {
      const nodes = corridor.map(([x, y], i) => ({
        id: `w-${i}`, type: 'CORRIDOR', labelAr: 'ممر', x, y
      }));
      nodes[nodes.length - 1] = door;
      return { ...base, nodes, polylinePoints: nodes.map((n) => `${n.x},${n.y}`).join(' ') };
    }
    return base;
  }, [activeRoom, graph, floorInfo?.id]);

  const selectRoom = (room) => {
    if (!room) return;
    onSelectLocation(room.id);
  };

  // أي اختيار (من الخريطة أو الشريط أو شاشة أخرى) يوسّط القاعة ويقرّبها
  useEffect(() => {
    if (!activeRoom) return;
    const xs = activeRoom.polygon.map((p) => p[0]);
    const ys = activeRoom.polygon.map((p) => p[1]);
    const w = Math.max(...xs) - Math.min(...xs);
    const h = Math.max(...ys) - Math.min(...ys);
    const z = clamp(Math.min(3600 / Math.max(w, 1), 1750 / Math.max(h, 1)) / 3, 1.6, 3.2);
    setFocus({ x: activeRoom.labelPoint[0], y: activeRoom.labelPoint[1], z, nonce: Date.now() });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeRoom?.id]);

  const clear = () => onClearSelection?.();

  const navOnThisFloor = activeNavPath && graph && activeNavPath.floorId === graph.floorId;

  return (
    <div className="space-y-3">
      {/* رأس الشاشة */}
      <div className="flex items-center gap-2">
        <button
          onClick={onBackToBuilding}
          className="min-h-[40px] px-3 py-2 rounded-xl text-[11px] font-bold flex items-center gap-1.5 bg-[var(--app-surface)] border border-[var(--app-border)] text-[var(--app-text)] active:scale-95 cursor-pointer"
        >
          <ArrowRight size={14} />
          <span>المبنى</span>
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <h2 className="text-sm font-black text-[var(--app-text)] truncate">{floorInfo?.name}</h2>
            <span className="text-[10px] font-bold text-[var(--app-text-muted)] truncate">
              {floorInfo?.building}
            </span>
          </div>
          <p className="text-[10px] text-[var(--app-text-muted)] mt-0.5">
            {rooms.length} قاعة ومرفق • حدود جدران من المخطط الهندسي
          </p>
        </div>
        <span className="shrink-0 text-[10px] font-bold px-2 py-1 rounded-lg bg-[#B8D6C3]/25 text-[#244b33] dark:text-[#B8D6C3] border border-[#B8D6C3]/40 flex items-center gap-1">
          <ShieldCheck size={12} />
          معتمد
        </span>
      </div>

      {/* الخريطة */}
      <div className="rounded-2xl overflow-hidden border border-[var(--app-border)] shadow-xs bg-[var(--app-surface)]">
        <MapCanvas
          map={map}
          selectedId={activeRoom?.id || null}
          onSelect={(id) => selectRoom(rooms.find((r) => r.id === id))}
          onClear={clear}
          busyRoomId={liveSession ? activeRoom?.id : null}
          focus={focus}
          routePoints={navOnThisFloor ? activeNavPath.polylinePoints : null}
          className="h-[52vh] min-h-[330px] max-h-[520px] w-full"
        />
        {navOnThisFloor && (
          <div className="px-3 py-2 bg-[var(--app-surface-muted)] border-t border-[var(--app-border)] text-[10px] font-bold text-[var(--app-text-muted)] flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <Compass size={12} className="text-[#4F6B57]" />
              مسار نشط إلى {activeRoom?.name_ar || 'الوجهة'}
            </span>
            <button onClick={() => onSetActiveNavPath?.(null)} className="text-[#b91c1c] underline cursor-pointer">إلغاء</button>
          </div>
        )}
      </div>

      {/* البطاقة */}
      {activeRoom ? (
        <div className="bg-[var(--app-surface)] rounded-2xl border border-[var(--app-border)] p-4 shadow-sm space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#DCE8D2] text-[#2F4A39] border border-[#4F6B57]/25">
                  {roomTypeLabel(activeRoom.type)}
                </span>
                {activeRoom.verificationStatus === 'verified' && (
                  <span className="text-[10px] font-bold text-[#4F6B57] flex items-center gap-1">
                    <ShieldCheck size={11} /> حدود معتمدة
                  </span>
                )}
              </div>
              <h3 className="text-base font-black text-[var(--app-text)] mt-1.5 leading-snug">
                {activeRoom.name_ar}
              </h3>
              <p className="text-[11px] text-[var(--app-text-muted)] font-medium mt-1">
                {floorInfo?.building} • {floorInfo?.name}
                {activeRoom.wing && ` • ${activeRoom.wing === 'east' ? 'الجناح الشرقي' : activeRoom.wing === 'west' ? 'الجناح الغربي' : activeRoom.wing}`}
              </p>
            </div>
            <button
              onClick={clear}
              className="w-9 h-9 rounded-xl bg-[var(--app-surface-muted)] border border-[var(--app-border)] flex items-center justify-center text-[var(--app-text-muted)] shrink-0 cursor-pointer"
              aria-label="إغلاق"
            ><X size={16} /></button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {route && onSetActiveNavPath ? (
              <button
                onClick={() => onSetActiveNavPath(route)}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-[#4F6B57] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm active:scale-95 cursor-pointer"
              >
                <Compass size={14} />
                ابدأ المسار
              </button>
            ) : (
              <span className="text-[10px] font-bold px-2.5 py-1.5 rounded-xl bg-[var(--app-surface-muted)] text-[var(--app-text-muted)] border border-[var(--app-border)]">
                المسار غير متاح لهذا المكان بعد
              </span>
            )}
            <button
              onClick={onSwitchToSchedule}
              className="min-h-[40px] px-3 py-2 rounded-xl bg-[var(--app-surface-muted)] border border-[var(--app-border)] text-[var(--app-text)] text-xs font-bold cursor-pointer"
            >
              عرض بالجدول
            </button>
          </div>

          {liveSession ? (
            <div className="p-3 rounded-xl bg-[#F4DDA0]/20 border border-[#F4DDA0]/50 text-[11px] space-y-1">
              <div className="font-bold flex items-center gap-1.5 text-[#5e4912] dark:text-[#f8e7b9]">
                <Radio size={13} className="text-red-500 animate-pulse" />
                مشغولة الآن: {liveSession.subject}
              </div>
              <div className="flex justify-between text-[var(--app-text-muted)]">
                <span>{liveSession.doctor}</span>
                <span className="font-mono font-bold">{liveSession.start} - {liveSession.end}</span>
              </div>
            </div>
          ) : (
            <div className="p-2.5 rounded-xl bg-[#B8D6C3]/20 border border-[#B8D6C3]/50 text-[11px] font-bold text-[#224b31] dark:text-[#c7e5d2] flex items-center gap-2">
              <CheckCircle2 size={14} className="text-[#2d6a4f]" />
              المكان شاغر الآن
            </div>
          )}
        </div>
      ) : (
        <div className="p-3 rounded-2xl bg-[var(--app-surface)] border border-[var(--app-border)] text-[11px] text-[var(--app-text-muted)] text-center">
          اضغط أي قاعة على المخطط، أو اختر من الشريط بالأسفل.
        </div>
      )}

      {/* شريط القاعات */}
      <div className="bg-[var(--app-surface)] rounded-2xl border border-[var(--app-border)] p-3">
        <div className="flex items-center justify-between mb-2 px-0.5">
          <span className="text-[11px] font-bold text-[var(--app-text)] flex items-center gap-1.5">
            <MapPin size={13} className="text-[#4F6B57]" />
            قاعات ومرافق الدور ({rooms.length})
          </span>
          <span className="text-[10px] text-[var(--app-text-muted)] flex items-center gap-0.5">
            اسحب <ChevronLeft size={11} />
          </span>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1 pl-2 pr-1 scrollbar-none [scrollbar-width:none]">
          {rooms.map((r) => {
            const isSel = r.id === activeRoom?.id;
            return (
              <button
                key={r.id}
                onClick={() => selectRoom(r)}
                className={`min-h-[42px] px-3 py-2 rounded-xl text-[11px] font-bold shrink-0 flex items-center gap-1.5 border transition-colors cursor-pointer ${
                  isSel
                    ? 'bg-[#4F6B57] text-white border-[#4F6B57]'
                    : 'bg-[var(--app-surface-muted)] text-[var(--app-text)] border-[var(--app-border)]'
                }`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${isSel ? 'bg-white' : 'bg-[#4F6B57]/50'}`} />
                {r.name_ar}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
