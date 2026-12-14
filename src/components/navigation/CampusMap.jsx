/**
 * خريطة الحرم العامة — بنمط Google Maps (إعادة بناء 2026-12-06)
 * مبانٍ رمادية مصمتة (بصماتها الحقيقية من الكروكي الهندسي) بأسمائها فقط،
 * وضغطة على مبنى = زوم متحرك عليه ثم الانتقال لعرض طوابقه.
 *
 * تسلسل التنقل: خريطة الحرم (هذا المكوّن) → زوم متحرك → طوابق المبنى (App/FloorSelector)
 *
 * علامة GPS: تُسقط من الإحداثيات الجغرافية المعايرة إلى الكروكي عبر مطابقة
 * تقاطية (Least-squares Affine) مبنية على مراكز المباني الخمسة — بلا أي تخمين يدوي.
 */

import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  MapPin, LocateFixed, Building2, AlertTriangle, ShieldAlert, Info
} from 'lucide-react';
import { CAMPUS_OVERVIEW, isInsideCampus } from '../../data/campusOverviewData.js';
import { getFootprint } from '../../data/campusFootprints.js';
import { geoToOverviewSvg } from '../../utils/geoService.js';

// إحداثيات الكروكي الحقيقية (وحدات المخطط الهندسي) — بصمات المباني الفعلية
const CROQUI_VIEWBOX = '0 0 26361 17020';

/**
 * بصمات المباني من طبقة البيانات المستقلة (campusFootprints.js) — مربوطة بـ buildingId ومصدرها الكروكي المعتمد.
 * لا شكل مخترع ولا حدود غرف — Level 1 فقط بصمات خارجية.
 */
const BUILDING_REGIONS = {
  'bld-annex': [
    [[420, 2500], [4560, 5060], [4460, 2320], [6800, 2450], [6550, 3670], [5950, 4700], [5400, 6000], [380, 3700]]
  ],
  'bld-main': [
    [[6250, 300], [13700, 300], [13700, 4650], [6850, 4650], [6850, 2300], [6250, 2300]],
    [[6650, 4650], [13450, 4650], [13450, 9700], [6650, 9700]],
    [[13700, 2200], [17800, 2200], [17800, 4650], [13700, 4650]]
  ],
  'bld-labs': [
    [[13720, 1100], [18300, 0], [17800, 1720], [14630, 2160], [13720, 2130]]
  ],
  'bld-city': [
    [[17850, 1400], [18950, 1400], [18950, 3550], [17850, 3550]]
  ],
  'bld-literary': [
    [[18500, 9500], [25400, 9500], [25400, 16900], [18500, 16900]]
  ]
};

// ————— مطابقة تقاطية overview(1200×800) → كروكي(26361×17020) —————
// عناصر التحكم: مركز كل مبنى في النظرة العامة ↔ مركز بصمته في الكروكي.
// حلّ أقل تربيعات لمحورين مستقلين (بلا دوران): x' = a·x + c ، y' = d·y + f
function _lsq(pairs) {
  const n = pairs.length;
  const sx = pairs.reduce((t, p) => t + p[0], 0);
  const sy = pairs.reduce((t, p) => t + p[1], 0);
  const sxx = pairs.reduce((t, p) => t + p[0] * p[0], 0);
  const sxy = pairs.reduce((t, p) => t + p[0] * p[1], 0);
  const a = (n * sxy - sx * sy) / (n * sxx - sx * sx);
  const c = (sy - a * sx) / n;
  return { a, c };
}

const OVERVIEW_TO_CROQUI = (() => {
  const pairs = CAMPUS_OVERVIEW.buildings.map(b => {
    const regions = BUILDING_REGIONS[b.id] || [];
    let pts = [];
    regions.forEach(r => { pts = pts.concat(r); });
    if (!pts.length || !b.rect) return null;
    const cx = pts.reduce((t, p) => t + p[0], 0) / pts.length;
    const cy = pts.reduce((t, p) => t + p[1], 0) / pts.length;
    return [b.rect.x + b.rect.w / 2, b.rect.y + b.rect.h / 2, cx, cy];
  }).filter(Boolean);
  const fx = _lsq(pairs.map(p => [p[0], p[2]]));
  const fy = _lsq(pairs.map(p => [p[1], p[3]]));
  return (x, y) => ({ x: fx.a * x + fx.c, y: fy.a * y + fy.c });
})();

function buildingBBox(id) {
  let pts = [];
  (BUILDING_REGIONS[id] || []).forEach(r => { pts = pts.concat(r); });
  const xs = pts.map(p => p[0]); const ys = pts.map(p => p[1]);
  return { x: Math.min(...xs), y: Math.min(...ys),
           w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
}

// —— تموضع اسم المبنى: نقطة داخل البصمة أبعد ما يمكن عن حوافها (pole of inaccessibility)
// لا يغيّر الشكل — يختار فقط نقطة كتابة الاسم داخل نفس المضلع المعتمد.
const LABEL_CACHE = {};

/**
 * موضع وحجم اسم المبنى:
 * - نقطة الارتكاز تبقى هى المختارة بصريًا في الكروكي المعتمد (لا نغيّر مكانها عشوائيًا).
 * - حجم الخط يُحسب من عرض المبنى حتى لا يغطي اسم مبنى آخر.
 * - المبنى الضيق جدًا (مبنى المدينة) يُكتب اسمه بجانبه بخط إشارة بدل أن يغطي جاره.
 */
function labelLayoutFor(id, name, preferred) {
  if (LABEL_CACHE[id]) return LABEL_CACHE[id];
  const bb = buildingBBox(id);
  const anchor = preferred && typeof preferred.x === 'number'
    ? preferred
    : { x: bb.x + bb.w / 2, y: bb.y + bb.h / 2 };
  const fitFont = Math.round((bb.w * 0.95) / (Math.max(name.length, 1) * 0.54));
  let layout;
  if (fitFont < 300) {
    const fs = 440;
    const width = name.length * fs * 0.54;
    layout = { x: bb.x + bb.w + 420 + width / 2, y: anchor.y, fs, leaderFrom: bb.x + bb.w + 100 };
  } else {
    layout = { x: anchor.x, y: anchor.y, fs: Math.max(400, Math.min(620, fitFont)), leaderFrom: null };
  }
  LABEL_CACHE[id] = layout;
  return layout;
}

// حدود الحرم التقريبية على الكروكي (صندوق يحيط بكل البصمات + هامش)
const CAMPUS_BBOX = (() => {
  const bs = Object.keys(BUILDING_REGIONS).map(buildingBBox);
  const x = Math.min(...bs.map(b => b.x)) - 900;
  const y = Math.min(...bs.map(b => b.y)) - 700;
  const w = Math.max(...bs.map(b => b.x + b.w)) + 900 - x;
  const h = Math.max(...bs.map(b => b.y + b.h)) + 700 - y;
  return { x, y, w, h };
})();

export default function CampusMap({
  locationStatus,
  locationFix,
  locationError,
  onToggleLiveLocation,
  onSelectBuilding,
  destinationBuildingId
}) {
  const [focus, setFocus] = useState(null);        // {tx,ty,s,id} زوم متحرك
  const [zooming, setZooming] = useState(false);   // أثناء الحركة (يمنع النقر المزدوج)
  const [hoveredBuilding, setHoveredBuilding] = useState(null);
  const [pressedBuilding, setPressedBuilding] = useState(null);
  const zoomTimerRef = useRef(null);

  useEffect(() => () => { if (zoomTimerRef.current) clearTimeout(zoomTimerRef.current); }, []);

  /* Level 1: خريطة الحرم بلا أي مخطط CAD داخلي — بصمات رمادية مصمتة فقط */

  // الموقع الحي: إسقاط معاير → نظرة عامة → كروكي (المطابقة التقاطية)
  const userCroquiPos = useMemo(() => {
    if (!locationFix) return null;
    if (!isInsideCampus(locationFix.lat, locationFix.lng)) return null;
    const o = geoToOverviewSvg(locationFix.lat, locationFix.lng);
    return OVERVIEW_TO_CROQUI(o.x, o.y);
  }, [locationFix]);
  const outsideCampus = useMemo(
    () => Boolean(locationFix && isInsideCampus(locationFix.lat, locationFix.lng) === false),
    [locationFix]
  );

  // أقرب مبنى (حساب مسافة من GPS — مستقل عن العرض)
  const nearestBuildingLabel = useMemo(() => {
    if (!locationFix) return null;
    if (!isInsideCampus(locationFix.lat, locationFix.lng)) return null;
    const o = geoToOverviewSvg(locationFix.lat, locationFix.lng);
    let best = null;
    CAMPUS_OVERVIEW.buildings.forEach(b => {
      const cx = b.rect.x + b.rect.w / 2;
      const cy = b.rect.y + b.rect.h / 2;
      const dist = Math.hypot(o.x - cx, o.y - cy);
      if (!best || dist < best.d) best = { d: dist, name: b.nameAr };
    });
    return best ? { name: best.name, dist: Math.round(best.d) } : null;
  }, [locationFix]);

  // زوم متحرك على مبنى ثم فتح طوابقه
  const handleBuildingTap = (id) => {
    if (zooming) return;
    const bb = buildingBBox(id);
    const pad = 0.16; // هامش رؤية حول المبنى
    const bw = bb.w * (1 + pad * 2);
    const bh = bb.h * (1 + pad * 2);
    const [vw, vh] = CROQUI_VIEWBOX.split(' ').slice(2).map(Number);
    const s = Math.min(4, Math.max(1.6, Math.min(vw / bw, vh / bh)));
    const cx = bb.x + bb.w / 2;
    const cy = bb.y + bb.h / 2;
    setFocus({ id, s, tx: vw / 2 - s * cx, ty: vh / 2 - s * cy });
    setPressedBuilding(id);
    setZooming(true);
    if (zoomTimerRef.current) clearTimeout(zoomTimerRef.current);
    zoomTimerRef.current = setTimeout(() => {
      setZooming(false);
      setPressedBuilding(null);
      onSelectBuilding(id);
    }, 780);
  };

  const gpsStatusChip = () => {
    if (locationStatus === 'active' && locationFix) {
      return {
        icon: <LocateFixed size={13} className="text-green-600 dark:text-green-400" />,
        text: `موقع حي • دقة ±${Math.round(locationFix.accuracy)}م`,
        cls: 'bg-green-500/15 text-green-700 dark:text-green-300 border-green-500/40'
      };
    }
    if (locationStatus === 'starting') {
      return { icon: <LocateFixed size={13} className="animate-pulse" />, text: 'جارٍ تحديد موقعك...', cls: 'bg-[var(--brand-soft-lilac)]/20 text-[var(--brand-deep-ink)] dark:text-[var(--brand-soft-lilac)] border-[var(--brand-soft-lilac)]/40' };
    }
    if (locationStatus === 'denied') {
      return { icon: <ShieldAlert size={13} />, text: 'إذن الموقع مرفوض', cls: 'bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/40' };
    }
    if (locationStatus === 'unsupported') {
      return { icon: <AlertTriangle size={13} />, text: 'غير مدعوم بالمتصفح', cls: 'bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/40' };
    }
    if (locationStatus === 'error') {
      return { icon: <AlertTriangle size={13} />, text: 'تعذر تحديد الموقع', cls: 'bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/40' };
    }
    return { icon: <LocateFixed size={13} />, text: 'الموقع الحي: متوقف', cls: 'bg-[var(--app-surface-muted)] text-[var(--app-text-muted)] border-[var(--app-border)]' };
  };
  const chip = gpsStatusChip();

  const focusTransform = focus
    ? `translate(${focus.tx}px, ${focus.ty}px) scale(${focus.s})`
    : 'translate(0px, 0px) scale(1)';

  return (
    <div className="space-y-3">

      {/* ترويسة الخريطة العامة */}
      <div className="bg-[var(--app-surface)] rounded-2xl p-3.5 border border-[var(--app-border)] shadow-xs flex items-center justify-between gap-2 transition-colors">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-[var(--app-primary-text)] bg-[#303247] px-2.5 py-0.5 rounded-lg shadow-xs">
              نظرة عامة
            </span>
            <h2 className="text-xs font-black text-[var(--app-text)]">خريطة الحرم</h2>
          </div>
          <p className="text-[11px] text-[var(--app-text-muted)] mt-1 flex items-center gap-1.5">
            <span>شارع أسماء فهمي • كلية البنات للآداب والعلوم والتربية</span>
          </p>
        </div>
        <button
          onClick={onToggleLiveLocation}
          className={`min-h-[40px] px-3.5 py-2 rounded-xl text-[11px] font-bold flex items-center gap-1.5 shrink-0 transition-all cursor-pointer active:scale-95 border ${
            locationStatus === 'active' || locationStatus === 'starting'
              ? 'bg-green-600 text-[var(--app-primary-text)] border-green-600 shadow-md'
              : 'bg-[var(--brand-muted-lavender)] text-[var(--app-primary-text)] border-transparent hover:opacity-95'
          }`}
          title="تشغيل/إيقاف تتبع موقعك الحي"
        >
          <LocateFixed size={15} />
          <span>{locationStatus === 'active' ? 'موقعي مفعّل' : 'تفعيل الموقع الحي'}</span>
        </button>
      </div>

      {/* لوحة الخريطة */}
      <div className="bg-[var(--app-surface)] rounded-2xl border border-[var(--app-border)] shadow-xs relative overflow-hidden transition-colors">
        {/* شارة حالة GPS — لا تظهر أصلًا عندما يكون التتبع متوقفًا (توفير مساحة الخريطة) */}
        {locationStatus !== 'off' && (
          <div className={`absolute top-3 left-3 z-20 px-2 py-0.5 rounded-lg text-[10px] font-bold border backdrop-blur-md flex items-center gap-1 ${chip.cls}`}>
            {chip.icon}
            <span>{chip.text}</span>
          </div>
        )}

        {/* رسالة أقرب مبنى */}
        {nearestBuildingLabel && (
          <div className="absolute bottom-3 left-3 right-3 z-20 bg-[var(--app-surface)]/95 backdrop-blur-md px-3 py-2 rounded-xl border border-[var(--app-border)] text-[11px] font-bold text-[var(--app-text)] shadow-lg flex items-center gap-2">
            <MapPin size={13} className="text-green-600 dark:text-green-400 shrink-0" />
            <span>أنت الآن على بُعد حوالي <strong>{nearestBuildingLabel.dist}م</strong> من <strong>{nearestBuildingLabel.name}</strong></span>
          </div>
        )}

        {/* رسالة خطأ GPS */}
        {locationError && locationStatus !== 'off' && (
          <div className="absolute top-14 left-3 right-3 z-30 bg-red-50 dark:bg-red-950/60 border border-red-300 dark:border-red-800 text-red-700 dark:text-red-200 px-3 py-2 rounded-xl text-[11px] font-bold flex items-center gap-2 shadow-lg">
            <AlertTriangle size={14} className="shrink-0" />
            <span>{locationError}</span>
          </div>
        )}

        {/* نباه خارج الحرم */}
        {outsideCampus && (
          <div className="absolute bottom-16 left-3 right-3 z-20 bg-[var(--app-surface)]/95 backdrop-blur-md px-3 py-2 rounded-xl border border-[var(--brand-butter-yellow)]/60 text-[11px] font-bold text-[var(--app-text)] shadow-lg flex items-center gap-2">
            <MapPin size={13} className="text-[#9A7620] shrink-0" />
            <span>أنت خارج حدود الحرم الجامعي — علامة موقعك تظهر داخل الحرم فقط.</span>
          </div>
        )}

        {/* لافتة الزوم */}
        <div
          className={`absolute top-3 left-1/2 -translate-x-1/2 z-30 px-3.5 py-2 rounded-xl bg-[var(--app-surface)]/95 backdrop-blur-md border border-[var(--app-border)] shadow-lg text-[11px] font-black text-[var(--app-text)] flex items-center gap-1.5 transition-all duration-300 ${zooming && focus ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2 pointer-events-none'}`}
        >
          <Building2 size={13} className="text-[var(--brand-muted-lavender)]" />
          <span>{focus ? CAMPUS_OVERVIEW.buildings.find(b => b.id === focus.id)?.nameAr : ''} — جارٍ فتح الطوابق…</span>
        </div>

        {/* الخريطة (Google-style) */}
        <div className="w-full h-[380px] sm:h-[460px] bg-[var(--map-canvas-bg)] overflow-hidden relative">
          <svg
            viewBox={CROQUI_VIEWBOX}
            className="w-full h-full select-none"
            xmlns="http://www.w3.org/2000/svg"
            preserveAspectRatio="xMidYMid meet"
          >
            {/* الخلفية: أرض الحرم (فجوات الشوارع تظهر منها طبيعيًا) */}
            <rect x={0} y={0} width={26361} height={17020} fill="var(--map-canvas-bg)" />

            <g
              style={{
                transform: focusTransform,
                transition: 'transform 700ms cubic-bezier(.4,0,.2,1)',
                transformOrigin: '0 0'
              }}
            >
              {/* الشوارع المحيطة (مُسقطة بالمطابقة التقاطية) */}
              {CAMPUS_OVERVIEW.streets && CAMPUS_OVERVIEW.streets.map(st => {
                const pts = st.points.split(' ').map(p => p.split(',').map(Number));
                const mapped = pts.map(p => OVERVIEW_TO_CROQUI(p[0], p[1]));
                const d = mapped.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(0)},${p.y.toFixed(0)}`).join(' ');
                const labelAt = mapped[0];
                return (
                  <g key={st.id} pointerEvents="none">
                    {/* حد الشارع: خط رفيع فقط — لا نرسم سطح طريق قد يقطع المباني أو الأسماء */}
                    <path d={d} stroke="var(--map-road-edge)" strokeWidth={90} strokeLinecap="round" fill="none" strokeDasharray="420,180" opacity={0.9} />
                    <text x={labelAt.x + 1400} y={labelAt.y - 260} fontSize={320} fontWeight={700}
                      fill="var(--app-text-subtle)" textAnchor="start"
                      style={{ fontFamily: 'Tajawal, Cairo, sans-serif' }}>
                      {st.nameAr}
                    </text>
                  </g>
                );
              })}

              {/* المباني: بصمات خارجية رمادية مصمتة (Google-style) — بلا أي تفاصيل داخلية */}
              {/* 1) بصمات المباني — تُرسم كلها أولًا حتى لا يغطي مبنى اسم جاره */}
              {CAMPUS_OVERVIEW.buildings.map(b => {
                const regions = BUILDING_REGIONS[b.id];
                if (!regions) return null;
                const isDest = destinationBuildingId === b.id;
                const isFocus = focus && focus.id === b.id;
                const isHovered = hoveredBuilding === b.id;
                const isActive = isDest || isFocus || isHovered || pressedBuilding === b.id;
                const dimmed = focus && !isFocus;
                return (
                  <g
                    key={b.id}
                    className={zooming ? '' : 'cursor-pointer'}
                    style={{
                      pointerEvents: zooming ? 'none' : 'all',
                      opacity: dimmed ? 0.28 : 1,
                      transition: 'opacity 400ms ease'
                    }}
                    onClick={() => handleBuildingTap(b.id)}
                    onMouseEnter={() => setHoveredBuilding(b.id)}
                    onMouseLeave={() => setHoveredBuilding(null)}
                  >
                    {regions.map((region, ri) => {
                      const pts = region.map(p => p.join(',')).join(' ');
                      return (
                        <g key={ri}>
                          {/* ظل خفيف للفصل عن الأرض — نفس المضلع بإزاحة فقط */}
                          <polygon points={pts} fill="rgba(25,28,40,0.10)" stroke="none" transform="translate(90,120)" pointerEvents="none" />
                          <polygon
                            points={pts}
                            fill={isDest ? 'rgba(79,107,87,0.28)' : 'var(--map-bld-fill)'}
                            fillOpacity={isActive ? 1 : 0.92}
                            stroke={isDest || isActive ? '#4F6B57' : 'var(--map-bld-stroke)'}
                            strokeWidth={isActive ? 120 : 70}
                            strokeLinejoin="round"
                            className="transition-all duration-200"
                          />
                        </g>
                      );
                    })}
                  </g>
                );
              })}

              {/* 2) أسماء المباني فوق كل البصمات */}
              {CAMPUS_OVERVIEW.buildings.map(b => {
                if (!BUILDING_REGIONS[b.id]) return null;
                const fp = getFootprint(b.id);
                const isDest = destinationBuildingId === b.id;
                const isFocus = focus && focus.id === b.id;
                const isHovered = hoveredBuilding === b.id;
                const isActive = isDest || isFocus || isHovered || pressedBuilding === b.id;
                const lay = labelLayoutFor(b.id, b.nameAr, fp?.labelPos);
                return (
                  <g key={`label-${b.id}`} pointerEvents="none" style={{ opacity: focus && !isFocus ? 0.28 : 1, transition: 'opacity 400ms ease' }}>
                    {/* اسم جانبي للمباني الضيقة: خط إشارة + خلفية صغيرة حتى لا يختلط بالطرق */}
                    {lay.leaderFrom != null && (
                      <g>
                        <line
                          x1={lay.leaderFrom} y1={lay.y} x2={lay.x - lay.fs * 0.9} y2={lay.y}
                          stroke="var(--app-text-subtle)" strokeWidth={34}
                          strokeDasharray="80,60"
                        />
                        <rect
                          x={lay.x - (lay.fs * 0.54 * b.nameAr.length) / 2 - 90}
                          y={lay.y - lay.fs * 0.78}
                          width={lay.fs * 0.54 * b.nameAr.length + 180}
                          height={lay.fs * 1.35}
                          rx={lay.fs * 0.35}
                          fill="var(--app-surface)"
                          stroke="var(--app-border)"
                          strokeWidth={26}
                        />
                      </g>
                    )}

                    <text
                      x={lay.x}
                      y={lay.y + lay.fs * 0.35}
                      fontSize={lay.fs}
                      fontWeight={800}
                      textAnchor="middle"
                      fill={isDest ? '#3D5545' : 'var(--app-text)'}
                      stroke="var(--app-surface)"
                      strokeWidth={90}
                      style={{ paintOrder: 'stroke', fontFamily: 'Tajawal, Cairo, sans-serif' }}
                    >
                      {b.nameAr}
                    </text>

                    {/* السطر الثاني يظهر فقط للمبنى النشط حتى لا تتراكم الأسطر */}
                    {isActive && (
                      <text
                        x={lay.x}
                        y={lay.y + lay.fs * 1.32}
                        fontSize={lay.fs * 0.54}
                        fontWeight={700}
                        textAnchor="middle"
                        fill={isDest ? '#3D5545' : 'var(--app-text-muted)'}
                        stroke="var(--app-surface)"
                        strokeWidth={90}
                        style={{ paintOrder: 'stroke', fontFamily: 'Tajawal, Cairo, sans-serif' }}
                      >
                        {isDest ? 'وجهتك — اضغط للدخول' : `${b.totalFloors} أدوار — اضغط للدخول`}
                      </text>
                    )}
                  </g>
                );
              })}

              {/* علامة موقعك الحي (إسقاط معاير مُطابَق تقاطيًا) */}
              {userCroquiPos && (
                <g pointerEvents="none">
                  <circle cx={userCroquiPos.x} cy={userCroquiPos.y} r={950} fill="#22c55e" fillOpacity={0.18} className="animate-pulse" />
                  <circle cx={userCroquiPos.x} cy={userCroquiPos.y} r={300} fill="#ffffff" stroke="#16a34a" strokeWidth={95} />
                </g>
              )}
            </g>
          </svg>

        </div>

        {/* شريط المباني السريع */}
        <div className="p-3.5 border-t border-[var(--app-border)] bg-[var(--app-surface-muted)]">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-bold text-[var(--app-text)] flex items-center gap-1.5">
              <Building2 size={14} className="text-[var(--brand-muted-lavender)]" />
              <span>مباني الكلية:</span>
            </span>
            <span className="text-[10px] text-[var(--app-text-muted)]">اختر مبنى لعرض طوابقه فقط</span>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
            {CAMPUS_OVERVIEW.buildings.map(b => (
              <button
                key={b.id}
                onClick={() => handleBuildingTap(b.id)}
                className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 transition-all flex items-center gap-2 cursor-pointer ${
                  destinationBuildingId === b.id
                    ? 'bg-[#4F6B57] text-[var(--app-primary-text)] shadow-md ring-2 ring-[#4F6B57]/30'
                    : 'bg-[var(--app-surface)] text-[var(--app-text)] border border-[var(--app-border)] hover:border-[var(--brand-muted-lavender)]'
                }`}
              >
                <span className={`w-2.5 h-2.5 rounded-full ${b.mapStatus === 'mapped' ? 'bg-[var(--brand-sage-green)]' : 'bg-[var(--app-text-muted)] opacity-50'}`} />
                <span>{b.nameAr}</span>
                {destinationBuildingId === b.id && <span className="text-[10px] bg-white/25 px-1.5 py-0.5 rounded">وجهة</span>}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* سطر واحد بدل بطاقة الدليل الطويلة */}
      <p className="px-1 text-[10px] leading-relaxed text-[var(--app-text-muted)] flex items-start gap-1.5">
        <Info size={12} className="shrink-0 mt-0.5 text-[var(--brand-muted-lavender)]" />
        <span>
          حدود المباني من المخطط الهندسي المعتمد. الموقع الحي تقديري بحدود دقة GPS ويحتاج تفعيلًا.
          اضغط أي مبنى لعرض طوابقه.
        </span>
      </p>
    </div>
  );
}
