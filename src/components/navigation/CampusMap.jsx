/**
 * خريطة الحرم العامة (Campus Overview Map)
 * الكروكي الرقمي الحقيقي: overview-ground.svg المستخرج من المخطط الهندسي (صفحة الحرم – الدور الأرضي)
 * + طبقة تفاعلية للمباني الخمسة بنطاقات اختيار مطابقة لموضع كل مبنى في الكروكي.
 *
 * التسلسل الهرمي: خريطة الحرم → (اختيار مبنى) → طوابق المبنى → (اختيار طابق) → مخطط الطابق
 * ملاحظة: علامة GPS الشخصية لا تُرسم على الكروكي بعد — ربط الإحداثيات الجغرافية بالكروكي
 * يحتاج معايرة ميدانية (المرحلة 3) ولا يجوز التخمين. أقرب مبنى/المسافات تعمل من GPS مباشرة.
 */

import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  MapPin, LocateFixed, ZoomIn, ZoomOut, Building2, AlertTriangle,
  Compass, ShieldAlert, Info
} from 'lucide-react';
import { CAMPUS_OVERVIEW, isInsideCampus } from '../../data/campusOverviewData.js';
import { geoToOverviewSvg } from '../../utils/geoService.js';
import { DestinationPin } from '../common/mapMarkers.jsx';

// الكروكي الأصلي: viewBox من المخطط الهندسي كما هو (دون أي تغيير في الأبعاد أو الاتجاه)
const CROQUI_VIEWBOX = '0 0 26361 17020';
const CROQUI_URL = '/maps/campus/overview-ground.svg';

// تعارض مسجل (غير محسوم — بانتظار مراجعة صاحبة المشروع):
// غرفة «معمل ابحاث الفيزياء» عند (11836, 4082) مصدر تسميتها صفحة 10 (مبنى مجمع المعامل)
// لكن موضعتها داخل نطاق المبنى الرئيسي لأن تسميات صفحة 5 تسيطر على هذا الجناح.
// الإسناد النهائي لهذه الغرفة معلق — لا تحسم ولا تعدّل النطاقات قبل مراجعة صاحبة المشروع.

/**
 * نطاقات اختيار المباني الخمسة بإحداثيات الكروكي الأصلية (وحدات المخطط).
 * مشتقة من حدود جدران المباني الظاهرة في المخطط + مطابقة تسميات الغرف المعتمدة،
 * ثم تحقق بصري بطبقة فوقية فوق الكروكي. المباني متجاورة دون تداخل.
 */
// المبنى الواحد قد يمتد لأكثر من كتلة (الرئيسي: الجناح الغربي + الكتلة الجنوبية + جناح الفيزياء)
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

// موضع بطاقة اسم كل مبنى فوق الكروكي (مركز تقريبي لكتلة المبنى)
const BUILDING_LABEL_POS = {
  'bld-annex': { x: 2600, y: 4300 },
  'bld-main': { x: 9700, y: 6700 },
  'bld-labs': { x: 15600, y: 1000 },
  'bld-city': { x: 18400, y: 2800 },
  'bld-literary': { x: 21700, y: 13300 }
};

export default function CampusMap({
  locationStatus,       // حالة الموقع الحي من useLiveLocation
  locationFix,          // {lat,lng,accuracy} الموقع الحي
  locationError,
  onToggleLiveLocation,
  onSelectBuilding,     // (buildingId) => void الانتقال لمستوى المبنى
  destinationBuildingId // المبنى الوجهة الحالي إن وجد
}) {
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [hoveredBuilding, setHoveredBuilding] = useState(null);
  const containerRef = useRef(null);

  // محتوى الكروكي محمّل كـ Inline SVG (الملف يستخدم بادئة ed: غير معرّفة فلا يصلح كوثيقة مستقلة أو <img>)
  const [croquiContent, setCroquiContent] = useState(null);
  const [croquiError, setCroquiError] = useState(false);

  useEffect(() => {
    let isActive = true;
    fetch(CROQUI_URL)
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.text();
      })
      .then(text => {
        if (!isActive) return;
        let inner = text
          .replace(/<\?xml[\s\S]*?\?>/g, '')
          .replace(/<!DOCTYPE[\s\S]*?>/g, '')
          .replace(/<!--[\s\S]*?-->/g, '')
          .replace(/<svg[^>]*>/, '')
          .replace(/<\/svg>\s*$/, '');
        // حجب الـ labels الإدارية في الكروكي (الحرم) — قاعدة معتمدة بأمر صاحبة المشروع:
        // المتاح للطلاب فقط: القاعات/المدرجات/المعامل/المكتبة/الحجرات الدراسية/المصلّى
        const ADMIN_DENY = ['متحف','مكتب','هيئة','اعضاء','أعضاء','بوفيه','مراقب','شؤون','استحقاق','التسويات','وحدة الخريجات','مجلس','المدير','وكيل الكلية','سكرتاري','مدير','رئيس','الحسابات','اكتروني','القانونية'];
        const filtered = inner.replace(/<text[^>]*>[\s\S]*?<\/text>/g, (match) => {
          if (ADMIN_DENY.some(b => match.includes(b))) return '<text></text>';
          return match;
        });
        setCroquiContent(filtered);
      })
      .catch(() => {
        if (isActive) setCroquiError(true);
      });
    return () => { isActive = false; };
  }, []);

  // الموقع الحي: إسقاط إلى الإحداثيات المعايرة للكروكي (+ عدسة خارجه للحرم بنباه صادق)
  const userOverviewPos = useMemo(() => {
    if (!locationFix) return null;
    if (!isInsideCampus(locationFix.lat, locationFix.lng)) return null;
    return geoToOverviewSvg(locationFix.lat, locationFix.lng);
  }, [locationFix]);
  const outsideCampus = useMemo(
    () => Boolean(locationFix && isInsideCampus(locationFix.lat, locationFix.lng) === false),
    [locationFix]
  );

  // تمركز تلقائي مرة واحدة عند تثبيت أول موقع داخل الحرم
  const centeredOnceRef = useRef(false);
  useEffect(() => {
    if (userOverviewPos && !centeredOnceRef.current) {
      centeredOnceRef.current = true;
      setScale(s => Math.max(s, 1.8));
    }
    if (!locationFix) centeredOnceRef.current = false;
  }, [userOverviewPos, locationFix, setScale]);

  // المبنى الأقرب للمستخدم حالياً (حساب مسافة من GPS — مستقل عن عرض الكروكي)
  const nearestBuildingLabel = useMemo(() => {
    if (!locationFix || !userOverviewPos) return null;
    let best = null;
    CAMPUS_OVERVIEW.buildings.forEach(b => {
      const cx = b.rect.x + b.rect.w / 2;
      const cy = b.rect.y + b.rect.h / 2;
      const dist = Math.hypot(userOverviewPos.x - cx, userOverviewPos.y - cy);
      if (!best || dist < best.d) best = { d: dist, name: b.nameAr };
    });
    return best ? { name: best.name, dist: Math.round(best.d) } : null;
  }, [locationFix, userOverviewPos]);

  const handleZoomIn = () => setScale(p => Math.min(p + 0.5, 5));
  const handleZoomOut = () => {
    setScale(p => {
      const next = Math.max(p - 0.5, 1);
      if (next === 1) setPosition({ x: 0, y: 0 });
      return next;
    });
  };
  const handleReset = () => { setScale(1); setPosition({ x: 0, y: 0 }); };

  const handleMouseDown = (e) => {
    if (scale <= 1) return;
    setIsDragging(true);
    setDragStart({ x: e.clientX - position.x, y: e.clientY - position.y });
  };
  const handleMouseMove = (e) => {
    if (!isDragging) return;
    setPosition({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
  };
  const handleMouseUp = () => setIsDragging(false);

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

  return (
    <div className="space-y-3">

      {/* ترويسة الخريطة العامة */}
      <div className="bg-[var(--app-surface)] rounded-2xl p-3.5 border border-[var(--app-border)] shadow-xs flex items-center justify-between gap-2 transition-colors">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-[var(--app-primary-text)] bg-[#303247] px-2.5 py-0.5 rounded-lg shadow-xs">
              نظرة عامة
            </span>
            <h2 className="text-xs font-black text-[var(--app-text)]">كروكي الحرم</h2>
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

      {/* لوحة الكروكي */}
      <div className="bg-[var(--app-surface)] rounded-2xl border border-[var(--app-border)] shadow-xs relative overflow-hidden transition-colors">
        {/* أدوات التكبير */}
        <div className="absolute top-3 right-3 z-20 flex flex-col gap-1.5 bg-[var(--app-surface)]/95 backdrop-blur-md p-1.5 rounded-2xl shadow-lg border border-[var(--app-border)]">
          <button onClick={handleZoomIn} className="w-10 h-10 rounded-xl hover:bg-[var(--app-surface-muted)] text-[var(--app-text)] flex items-center justify-center transition-colors active:scale-95 cursor-pointer" title="تكبير" aria-label="تكبير"><ZoomIn size={17} /></button>
          <button onClick={handleZoomOut} disabled={scale <= 1} className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors active:scale-95 cursor-pointer ${scale <= 1 ? 'text-[var(--app-text-muted)] opacity-40 cursor-not-allowed' : 'hover:bg-[var(--app-surface-muted)] text-[var(--app-text)]'}`} title="تصغير"><ZoomOut size={17} /></button>
          <button onClick={handleReset} className="w-10 h-10 rounded-xl hover:bg-[var(--app-surface-muted)] text-[var(--app-text)] flex items-center justify-center transition-colors active:scale-95 cursor-pointer" title="إعادة ضبط"><Compass size={16} /></button>
        </div>

        {/* شارة حالة GPS */}
        <div className={`absolute top-3 left-3 z-20 px-2.5 py-1 rounded-xl text-[10px] font-bold border backdrop-blur-md flex items-center gap-1 ${chip.cls}`}>
          {chip.icon}
          <span>{chip.text}</span>
        </div>

        {/* رسالة أقرب مبنى للمستخدم */}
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

        {/* نطاق خارج الحرم — نباه صادق (لا إسقاط مزيف) */}
        {outsideCampus && (
          <div className="absolute bottom-16 left-3 right-3 z-20 bg-[var(--app-surface)]/95 backdrop-blur-md px-3 py-2 rounded-xl border border-[var(--brand-butter-yellow)]/60 text-[11px] font-bold text-[var(--app-text)] shadow-lg flex items-center gap-2">
            <MapPin size={13} className="text-[#9A7620] shrink-0" />
            <span>أنت خارج حدود الحرم الجامعي — حدود الكروكي تُعرض owly داخل الحرم.</span>
          </div>
        )}

        {/* لوحة الرسم: الكروكي الأصلي + طبقة المباني */}
        <div
          ref={containerRef}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          className={`w-full h-[360px] sm:h-[460px] flex items-center justify-center bg-[var(--map-canvas-bg)] overflow-hidden relative ${scale > 1 ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-default'}`}
          style={{ touchAction: 'none' }}
        >
          <div
            className="w-full h-full flex items-center justify-center transition-transform duration-75 origin-center"
            style={{ transform: `translate(${position.x}px, ${position.y}px) scale(${scale})` }}
          >
            {croquiError ? (
              <div className="text-center text-[var(--app-text-muted)] text-xs font-bold p-6">
                <AlertTriangle size={22} className="mx-auto mb-2 opacity-60" />
                تعذر تحميل الكروكي — تأكد من تشغيل الخادم المحلي ثم أعد المحاولة
              </div>
            ) : !croquiContent ? (
              <div className="text-[var(--app-text-muted)] text-xs font-bold animate-pulse">جارٍ تحميل الكروكي...</div>
            ) : (
              <svg viewBox={CROQUI_VIEWBOX} className="w-full h-auto max-h-[440px] select-none" xmlns="http://www.w3.org/2000/svg">
                {/* الكروكي الأصلي (inline) */}
                <g dangerouslySetInnerHTML={{ __html: croquiContent }} />

                {/* طبقة المباني الخمسة التفاعلية */}
                {CAMPUS_OVERVIEW.buildings.map(b => {
                  const regions = BUILDING_REGIONS[b.id];
                  if (!regions) return null;
                  const isDest = destinationBuildingId === b.id;
                  const isHovered = hoveredBuilding === b.id;
                  const pos = BUILDING_LABEL_POS[b.id] || { x: 0, y: 0 };
                  return (
                    <g key={b.id}>
                      {regions.map((region, ri) => (
                        <polygon
                          key={ri}
                          points={region.map(p => p.join(',')).join(' ')}
                          fill={b.color}
                          fillOpacity={isDest ? 0.38 : isHovered ? 0.25 : 0.10}
                          stroke={isDest ? '#dc2626' : b.color}
                          strokeWidth={isDest ? 140 : 60}
                          className="transition-all duration-200 cursor-pointer"
                          style={{ pointerEvents: 'all' }}
                          onClick={() => onSelectBuilding(b.id)}
                          onMouseEnter={() => setHoveredBuilding(b.id)}
                          onMouseLeave={() => setHoveredBuilding(null)}
                        />
                      ))}
                      {/* اسم المبنى + عدد الأدوار (فوق الكروكي) */}
                      <g
                        className="cursor-pointer"
                        style={{ pointerEvents: 'all' }}
                        onClick={() => onSelectBuilding(b.id)}
                        onMouseEnter={() => setHoveredBuilding(b.id)}
                        onMouseLeave={() => setHoveredBuilding(null)}
                      >
                        <text
                          x={pos.x}
                          y={pos.y}
                          fontSize="800"
                          fontWeight="900"
                          textAnchor="middle"
                          fill="var(--app-text)"
                          stroke="#ffffff"
                          strokeWidth="130"
                          style={{ paintOrder: 'stroke', fontFamily: 'Tajawal, Cairo, sans-serif' }}
                        >
                          {b.nameAr}
                        </text>
                        <text
                          x={pos.x}
                          y={pos.y + 560}
                          fontSize="460"
                          fontWeight="700"
                          textAnchor="middle"
                          fill={isDest ? '#dc2626' : 'var(--app-text-muted)'}
                          stroke="#ffffff"
                          strokeWidth="80"
                          style={{ paintOrder: 'stroke', fontFamily: 'Tajawal, Cairo, sans-serif' }}
                        >
                          {b.totalFloors} أدوار — انقر للدخول
                        </text>
                      </g>
                    </g>
                  );
                })}

                {/* علامة الوجهة الحمراء فوق المبنى الوجهة */}
                {CAMPUS_OVERVIEW.buildings.filter(b => b.id === destinationBuildingId).map(b => {
                  const pos = BUILDING_LABEL_POS[b.id];
                  if (!pos) return null;
                  return (
                    <DestinationPin
                      key={`dest-${b.id}`}
                      x={pos.x}
                      y={pos.y - 700}
                      label={b.nameAr}
                    />
                  );
                })}

                {/* علامة موقعك (GPS) — إسقاط خارجي معتمد على الإحداثيات المعايرة للكروكي
                    (موقع الجهاز فقط — لا يُستخدم لتحديد الطابق أو القاعة داخل المبنى) */}
                {userOverviewPos && (
                  <g pointerEvents="none">
                    <circle cx={userOverviewPos.x} cy={userOverviewPos.y} r="900" fill="#22c55e" fillOpacity="0.18" className="animate-pulse" />
                    <circle cx={userOverviewPos.x} cy={userOverviewPos.y} r="280" fill="#ffffff" stroke="#16a34a" strokeWidth="90" />
                  </g>
                )}
              </svg>
            )}
          </div>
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
                onClick={() => onSelectBuilding(b.id)}
                className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 transition-all flex items-center gap-2 cursor-pointer ${
                  destinationBuildingId === b.id
                    ? 'bg-[#dc2626] text-[var(--app-primary-text)] shadow-md ring-2 ring-red-300'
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

      {/* بطاقة الدليل السريع للخريطة العامة */}
      <div className="p-3.5 bg-[var(--app-surface)] rounded-2xl border border-[var(--app-border)] shadow-xs text-[11px] text-[var(--app-text-muted)] space-y-2 transition-colors">
        <div className="flex items-center gap-1.5 font-bold text-[var(--app-text)]">
          <Info size={13} />
          <span>دليل كروكي الحرم السريع:</span>
        </div>
        <ul className="list-disc list-inside space-y-1 leading-relaxed pr-2">
          <li>الكروكي المعروض هو <strong className="text-[var(--app-text)]">المخطط الهندسي الأصلي للحرم</strong> (الدور الأرضي) بأبعاده واتجاهه كما هو.</li>
          <li><strong className="text-[var(--app-text)]">انقر على أي مبنى</strong> من الخمسة (من الكروكي أو من الشريط السفلي) لعرض طوابقه هو فقط.</li>
          <li><strong className="text-red-500">العلامة الحمراء</strong> تشير إلى مبنى الوجهة الحالي في الملاحة.</li>
          <li>عند تفعيل الموقع الحي: يظهر <strong className="text-green-600 dark:text-green-400">حساب المسافة لأقرب مبنى</strong> أسفل الكروكي + شارة حالة الدقة — <strong className="text-[var(--app-text)]">ولا يظهر شخصك على الكروكي</strong>؛ رسم العلامة الشخصية يحتاج معايرة ميدانية معتمدة (المرحلة 3) ولا يجوز التخمين قبلها.</li>
        </ul>
      </div>
    </div>
  );
}
