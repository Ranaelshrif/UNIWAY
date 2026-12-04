/**
 * عرض مخطط الدور مع طبقة المناطق التفاعلية ومسار الملاحة الداخلية
 */

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { ZoomIn, ZoomOut, RotateCcw, Radio, Layers, MapPin, Eye, Move, CheckCircle2, AlertCircle, ArrowLeft, ShieldCheck, Compass, Info, Building, ArrowRight } from 'lucide-react';
import { CAMPUS_FLOORS } from '../../data/floorsData.js';
import { ANNEX_LOCATIONS } from '../../data/annexLocationsData.js';
import { getZonesForFloor } from '../../data/annexFloorZones.js';
import { getGenericZonesForFloor } from '../../data/campusFloorZones.js';
import { computeFloorNavigationRoute, getGraphForFloor } from '../../services/navigationService.js';
import { isInsideAnnex } from '../../data/campusOverviewData.js';
import { snapToNearestNode } from '../../utils/geoService.js';

// قاعدة الوصول الطلابي الموحدة (بأمر المستخدم):
// المتاح = القاعات/المدرجات/المعامل/المكتبة/الحجرات الدراسية/السلالم فقط
// المحجوب = البوفيه، مكاتب هيئة التدريس والمعاونة، رؤساء الأقسام والمجالس، الكنترولات، الحسابات، الخدمات
const ACCESS_NAME_DENY = [
  /بوفيه/, /هيئة/, /اعضاء/, /أعضاء/, /حسابات/, /سكرتاري/, /رئيس/, /عميد/,
  /مراقب/, /شؤون/, /لجنة/, /إدارة/, /ادارة/, /مدير/, /كنترول/, /الكنترولات/,
  /مستشفى/, /عيادة/, /ورشة/, /مخزن/, /صوبة/, /دوره مياه/, /دورة مياه/, /دورات مياه/, /دولاب/,
  /مكتب\s/, /مكاتب/,
  // الأقسام: حجب الاسم اللي بيبدأ بكلمة قسم فقط (مثل «قسم الفيزياء» = مكاتب القسم)
  // لكن لا نحجب «معمل X قسم Y» — القاعة نفسها تدرسيه
  /^(قسم|أقسام)\s/,
  // إداري/خدمات إضافية بأمر المستخدم (كل حاجة مش قاعة/مدرج/معمل/مكتبة/حجرة للطلاب)
  /الاستحقاقات/, /البريول/, /التسويات/, /ضمان الجودة/, /وحدة الوافدين/,
  /مجلس الكلية/, /الكارنيهات/, /كبار الزوار/, /تكافل/, /الازمات/,
  /الشهر العقاري/, /الحاضنة/, /مشروع/, /اعتماد/,
  // خدمات وخلايا فنية
  /غرفة الكهرباء/, /غرفة صيانة/, /غرفة تحضير/, /داتا ستر|data center/i,
  /دولاب/, /تسويات/,
  // وحدات إدارية
  /وحدة الخريجات/, /وحدة القياس/, /تنمية الامكانات/, /الازمات والكوارث/,
  /دراسة ذكية|دراسة الذكية/, /مناقشات/, /كبار الزوار/,
  // دورات المياه والسلم للبدروم مش وجهات طلابية
  /دوره المياه/, /دورة المياه/, /للبدروم/, /مغلق/,
  // مكاتب ومكتبات أعضاء (استثناء: المكتبة العامة والمكتبات الطلابية تفضل ظاهرة)
  /حجرة معيدات/,
  // استوديو/مرسم/وحدات إدارية
  /استوديو/, /مرسم/, /نظم المعلومات/,
  // حجرات ملابس/تكاليف خاصة بقسم اقتصاد منزلي
  /حجرة الملابس/, /حجرة Cad/,
  // أسماء تالفة/غامضة من مصدر الرسمة
  /^2 ج$/, /^مغلق$/, /^مكتبه$/, /^طرقة/,
  // وحدات محددة: مركز كمبيوتر إداري/تدريبي + وحدة تعليم إلكتروني مش قاعات
  /مركز أ\.د\. سعد شهاب/, /وحدة التعليم الإلكتروني/,
  // قاعة ا.د = قاعة مكتب أستاذ مش قاعة تدريس عامة — لكن دي معتمدة كقاعات تدريس فعلاً في الكلية، هنبقيها
  // معامل مرتبطة بقسم إداري (ابحاث/تطوير) مش تدريس للطلاب
  /معمل التطوير/, /معمل الابحاث/, /معمل أبحاث/, /معمل ابحاث/
];
function isStudentAccessibleZone(z) {
  if (!z) return false;
  if (z.isInteractive === false) return false;
  if (z.isStaffOnly === true || z.accessibleToStudents === false) return false;
  if (ACCESS_NAME_DENY.some(r => r.test(z.name || z.nameAr || ''))) return false;
  return true;
}
import { routeThroughCorridors } from '../../services/corridorRouting';

// مناطق القاعات على كل الطوابق — تُستخدم لتجنّب المرور عبر القاعات أثناء رسم المسار
const ALL_FLOOR_ZONES = CAMPUS_FLOORS.flatMap((f) => getGenericZonesForFloor(f.dbId));
import { UserPuck, DestinationPin } from '../common/mapMarkers.jsx';

export default function FloorMapView({
  selectedFloor,
  locations,
  selectedLocationId,
  onSelectLocation,
  onClearSelection,
  onSwitchToSchedule,
  getLiveSessionInRoom,
  schedule,
  activeNavPath,
  onClearNavPath,
  onSetActiveNavPath,
  locationFix = null,        // {lat,lng,accuracy} الموقع الحي (اختياري)
  locationStatus = 'off',    // حالة الموقع الحي
 onBackToBuilding, // () => void الرجوع من الطابق إلى قائمة طوابق المبنى
 focusContext = null // { roomId, expectedName } سياق القاعة القادمة من الجدول للتحقق من تطابق الاسم والرقم
}) {
  const currentFloorInfo = CAMPUS_FLOORS.find(f => f.id === selectedFloor);

  // حالة التكبير والتحريك (Pan & Zoom State)
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [initialPinchDist, setInitialPinchDist] = useState(null);
  const [hoveredZoneId, setHoveredZoneId] = useState(null);

  // محتوى SVG المعماري المحمّل مباشرة كـ Inline SVG لضمان ربط الخطوط العربية Tajawal وCairo
  const [inlineSvgContent, setInlineSvgContent] = useState(null);
  const [isLoadingSvg, setIsLoadingSvg] = useState(false);

  const containerRef = useRef(null);
 const zoomRef = useRef(null);
 const svgRef = useRef(null);

  // استخراج المناطق التفاعلية المعتمدة لهذا الطابق
  // الملحق: مناطق معتمدة هندسيًا يدويًا — بقية المباني: مناطق مولدة من نصوص المخطط (تقديرية)
  const floorZones = useMemo(() => {
    const annexZones = getZonesForFloor(selectedFloor);
    const genericZones = getGenericZonesForFloor(currentFloorInfo?.dbId);
    const seen = new Set(annexZones.map(z => z.id));
    return [...annexZones, ...genericZones.filter(z => !seen.has(z.id) && !(z.roomId && annexZones.some(a => a.id === z.roomId)))];
  }, [selectedFloor, currentFloorInfo?.dbId]);

  // تحميل المخطط المعماري الأصلي كـ Inline SVG لتمكين خطوط الويب العربية الحقيقية
  useEffect(() => {
    handleResetZoom();
    if (currentFloorInfo?.hasArchitecturalSvg && currentFloorInfo?.svgUrl) {
      setIsLoadingSvg(true);
      fetch(currentFloorInfo.svgUrl)
        .then(res => res.text())
        .then(text => {
          // استخراج المحتوى الداخلي مع إزالة ترويسة XML لتضمينه بأمان
          const inner = text
            .replace(/<\?xml[\s\S]*?\?>/g, '')
            .replace(/<!DOCTYPE[\s\S]*?>/g, '')
            .replace(/<!--[\s\S]*?-->/g, '')
            .replace(/<svg[^>]*>/, '')
            .replace(/<\/svg>\s*$/, '');
          setInlineSvgContent(inner);
          setIsLoadingSvg(false);
        })
        .catch(err => {
          console.error("Failed to inline SVG:", err);
          setIsLoadingSvg(false);
        });
    } else {
      setInlineSvgContent(null);
      setIsLoadingSvg(false);
    }
  }, [selectedFloor, currentFloorInfo?.svgUrl]);

  const handleResetZoom = () => {
    setScale(1);
    setPosition({ x: 0, y: 0 });
  };

  const handleZoomIn = () => {
    setScale(prev => Math.min(prev + 0.35, 3.5));
  };

  const handleZoomOut = () => {
    setScale(prev => {
      const next = Math.max(prev - 0.35, 1);
      if (next === 1) setPosition({ x: 0, y: 0 });
      return next;
    });
  };

  // معالجة السحب بالفأرة
  const handleMouseDown = (e) => {
    if (scale <= 1) return;
    setIsDragging(true);
    setDragStart({ x: e.clientX - position.x, y: e.clientY - position.y });
  };

  const handleMouseMove = (e) => {
    if (!isDragging) return;
    setPosition({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // معالجة اللمس والتكبير بالأصابع
  const handleTouchStart = (e) => {
    if (e.touches.length === 1 && scale > 1) {
      setIsDragging(true);
      setDragStart({
        x: e.touches[0].clientX - position.x,
        y: e.touches[0].clientY - position.y
      });
    } else if (e.touches.length === 2) {
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      setInitialPinchDist(dist);
    }
  };

  const handleTouchMove = (e) => {
    if (e.touches.length === 1 && isDragging && scale > 1) {
      setPosition({
        x: e.touches[0].clientX - dragStart.x,
        y: e.touches[0].clientY - dragStart.y
      });
    } else if (e.touches.length === 2 && initialPinchDist) {
      const currentDist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      const factor = currentDist / initialPinchDist;
      setScale(prev => Math.min(Math.max(prev * (factor > 1 ? 1.03 : 0.97), 1), 3.5));
    }
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
    setInitialPinchDist(null);
  };

  // تصفية الغرف وفقاً للطابق المختار
  const isAllFloors = selectedFloor === 'all';
  const visibleLocations = isAllFloors
    ? locations.filter(l => l.isInteractive !== false && !l.isStaffOnly && l.accessibleToStudents !== false)
    : locations.filter(loc => (loc.floor === selectedFloor || (selectedFloor === 'الدور 2' && loc.floor === 'أدوار متعددة')) && loc.isInteractive !== false && !loc.isStaffOnly && loc.accessibleToStudents !== false);
  // نفس مرشّح الأسماء المحظورة (بوفيه/كنترول/مكاتب...) على مواقع الملحق اليدوية
  const visibleLocationsSafe = useMemo(() => visibleLocations.filter(isStudentAccessibleZone), [visibleLocations]);

  // حصر المناطق التفاعلية المخصصة للطلاب فقط واستبعاد الغرف الإدارية تماماً
  const interactiveZones = useMemo(() => {
    return floorZones.filter(isStudentAccessibleZone);
  }, [floorZones]);

  // البحث عن بيانات المكان النشط المختار مع حظر فتح أي بطاقة للغرف الإدارية
  const activeLocation = useMemo(() => {
    if (!selectedLocationId) return null;
    const found = (
      floorZones.find(z => z.id === selectedLocationId || z.legacyId === selectedLocationId) ||
      locations.find(l => l.id === selectedLocationId || l.fullId === selectedLocationId) ||
      ANNEX_LOCATIONS.find(l => l.id === selectedLocationId || l.legacyId === selectedLocationId)
    );
    // الغرف الإدارية لا تفتح بطاقة تفاصيل نهائياً (بأمر المستخدم)
    if (found && !isStudentAccessibleZone(found)) {
      return null;
    }
    return found;
  }, [selectedLocationId, floorZones, locations]);

  const liveSession = selectedLocationId ? getLiveSessionInRoom(schedule, selectedLocationId) : null;

  // موقع المستخدم الحي داخل المبنى (Snap لأقرب عقدة معتمدة فقط لو فعلاً جوّه الملحق)
  const indoorUserPosition = useMemo(() => {
    if (!locationFix) return null;
    if (!isInsideAnnex(locationFix.lat, locationFix.lng)) return null;
    const graph = getGraphForFloor(selectedFloor);
    return snapToNearestNode(locationFix, graph);
  }, [locationFix, selectedFloor]);

  // جراف الدور: المفتاح العربي (كود محلي) أو معرف القاعدة (مُرطّب من Supabase)
  const thisFloorGraph = useMemo(() => {
    return getGraphForFloor(selectedFloor) || getGraphForFloor(currentFloorInfo?.dbId) || null;
  }, [selectedFloor, currentFloorInfo?.dbId]);

  // المسار يُرسم فقط على الدور الذي حُسب عليه، ولا يظهر فوق خريطة دور آخر
  const navPathOnThisFloor = !!activeNavPath &&
    thisFloorGraph?.floorId === activeNavPath.floorId;

  // هل يوجد مسار معتمد للمكان المختار في الدور الحالي؟ (وإلا لا نعرض زر التوجيه)
  const routeToActive = useMemo(() => {
    if (!activeLocation || activeLocation.verificationStatus === 'needs_review') return null;
    const graph = thisFloorGraph;
    if (!graph) return null;
    // بداية المسار: مدخل الدور الحالي (BUILDING_ENTRANCE) بدل تقسيد مدخل الملحق
    const entrance = Object.values(graph.nodes).find(n => n.type === 'BUILDING_ENTRANCE' && n.accessStatus === 'STUDENT_ACCESS');
    const startId = entrance ? entrance.id : 'node-f1-entrance-main';
    const base = computeFloorNavigationRoute(startId, activeLocation.id, graph.floorId);
    if (!base || base.nodes.length < 2) return base;

    // المسار على عقد الرسم يمرّ عبر منتصف القاعات؛ نعيد رسمه داخل الممرات الفعلية
    // (المساحة الحرة بين حدود القاعات) من مدخل الدور حتى باب القاعة
    const first = base.nodes[0];
    const door = base.nodes[base.nodes.length - 1];
    const floorZonesForRoute = ALL_FLOOR_ZONES.filter((z) => z.floorId === graph.floorId);
    const corridor = routeThroughCorridors(
      [first.x, first.y],
      [door.x, door.y],
      floorZonesForRoute,
      activeLocation.id
    );
    if (!corridor || corridor.length < 2) return base;

    const nodes = corridor.map(([x, y], idx) => ({
      id: `corridor-${idx}`,
      type: 'CORRIDOR_WAYPOINT',
      labelAr: 'ممر',
      x,
      y,
      accessStatus: 'STUDENT_ACCESS'
    }));
    nodes[nodes.length - 1] = door;
    let total = 0;
    for (let i = 1; i < nodes.length; i += 1) {
      total += Math.hypot(nodes[i].x - nodes[i - 1].x, nodes[i].y - nodes[i - 1].y);
    }
    return {
      ...base,
      nodes,
      polylinePoints: nodes.map((n) => `${n.x},${n.y}`).join(' '),
      totalDistance: Math.round(total * 10) / 10
    };
  }, [activeLocation, thisFloorGraph]);

  // منطقة القاعة المرسومة (مضلع كامل) للقاعة المختارة على هذا الطابق
  const activeZone = useMemo(() => {
    if (!selectedLocationId) return null;
    return floorZones.find(z => z.id === selectedLocationId || z.legacyId === selectedLocationId) || null;
  }, [selectedLocationId, floorZones]);

  // تطبيع الأسماء العربية للمقارنة: تشكيل/همزات/تاء مربوطة/أرقام عربية + مسافات
  const normalizeName = (value) =>
    String(value || '')
      .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
      .replace(/[\u0623\u0625\u0622]/g, '\u0627')
      .replace(/\u0649/g, '\u064A')
      .replace(/\u0629/g, '\u0647')
      .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
      .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06F0))
      // مصادر الرسمة sometimes تلزق الأرقام بالكلمة (حجرة65) — نوحّد بإزالة كل الفراغات
      .replace(/\s+/g, '')
      .trim();

  // التحقق من تطابق اسم القاعة ورقمها بين الجدول والمخطط المعماري
  const focusVerification = useMemo(() => {
    if (!focusContext || !activeZone) return null;
    const expected = normalizeName(focusContext.expectedName);
    const actual = normalizeName(activeZone.name || activeZone.nameAr);
    const numbers = (txt) => {
      const m = txt.match(/\d+/g);
      return m ? m.join('-') : null;
    };
    // تعويض تباين المصادر: الجدول يقول «حجرة 60» والمخطط «قاعة 60» — نفس الرقم والمعنى
    // القاعدة: تطابق تام، أو احتواء نصي، أو تطابق الرقم مع كلمة مفاتيح متكافئة (حجرة/قاعة/معمل)
    // التعريب: ۹ ته → ه، فالكلمة المفتاحية تُزال قبل المقارنة والرقم هو الدليل الحاسم
    const stripKind = (s) => s.replace(/^(حجرة|قاعة|حجره|قاعه|معمل|مدرج)/, '').replace(/\D/g, '');
    const kindOf = (s) => (s.match(/^(حجرة|قاعة|حجره|قاعه|معمل|مدرج)/) || [])[1] || null;
    const isRoomWord = (k) => k === 'حجرة' || k === 'قاعة' || k === 'حجره' || k === 'قاعه';
    const ek = kindOf(expected), ak = kindOf(actual);
    const en = stripKind(expected), an = stripKind(actual);
    const kindEquivalent = ek && ak && (ek === ak || (isRoomWord(ek) && isRoomWord(ak)));
    const sameRoomNumber = en && an && en === an;
    const nameMatches = !!expected && (expected === actual || expected.includes(actual) || actual.includes(expected) || (kindEquivalent && sameRoomNumber));
    const expectedNumber = numbers(expected);
    const actualNumber = numbers(actual);
    const numberMatches = !expectedNumber || !actualNumber ? true : expectedNumber === actualNumber;
    return {
      expectedName: focusContext.expectedName,
      actualName: activeZone.name || activeZone.nameAr,
      nameMatches,
      numberMatches,
      ok: nameMatches && numberMatches,
      expectedFloorId: focusContext.expectedFloorId,
      expectedBuildingId: focusContext.expectedBuildingId
    };
  }, [focusContext, activeZone]);

  // تقريب الخريطة على القاعة القادمة من الجدول (لدور كامل الحدود في الشاشة)
  useEffect(() => {
    if (!focusContext || !activeZone || !activeZone.bounds) return;
    const svgEl = svgRef.current;
    const zoomEl = zoomRef.current;
    if (!svgEl || !zoomEl) return;
    const timer = setTimeout(() => {
      const svgRect = svgEl.getBoundingClientRect();
      const zRect = zoomEl.getBoundingClientRect();
      if (!svgRect.width || !zRect.width) return;
      const k = Math.min(svgRect.width / stageW, svgRect.height / stageH);
      const b = activeZone.bounds;
      // مقياس يكفي لعرض القاعة بكامل حدودها مع هامش
      const fitScale = Math.min(
        2.2,
        Math.max(1.2, Math.min(stageW / (b.width * 4), stageH / (b.height * 4)))
      );
      const targetX = svgRect.left + (b.x + b.width / 2 - stageX) * k;
      const targetY = svgRect.top + (b.y + b.height / 2 - stageY) * k;
      // مركز العنصر قبل التحويل = المركز المرئي ناقص الإزاحة الحالية
      const centerX = zRect.left + zRect.width / 2 - position.x;
      const centerY = zRect.top + zRect.height / 2 - position.y;
      const container = containerRef.current?.getBoundingClientRect();
      if (!container) return;
      const nextScale = fitScale;
      setScale(nextScale);
      setPosition({
        x: container.left + container.width / 2 - centerX - (targetX - centerX) * nextScale,
        y: container.top + container.height / 2 - centerY - (targetY - centerY) * nextScale
      });
    }, 60);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusContext?.roomId, focusContext?.expectedName, activeZone?.id, selectedFloor]);


  // التحقق من أبعاد viewBox للطابق
  const viewBox = currentFloorInfo?.viewBox || '0 0 3646 1390';
  const [vbX, vbY, vbW, vbH] = viewBox.split(' ').map(Number);

 // بعض المخططات (المبنى الرئيسي) مرسومة بمقياس 1:50 داخل الـ viewBox — نطبّق نفس المقياس
 // على طبقة المخطط الأساسية حتى تنطبق تمامًا على مضلعات القاعات وخطوط المسار
 const svgCoordScale = currentFloorInfo?.svgCoordScale || 1;
 // نظام إحداثيات المرحلة: إحداثيات CAD (المستخدمة في مناطق القاعات ونقاط الملاحة)
 // مع تصغير مخطط الأساس بنفس المقياس حتى يتطابق الاثنان
 const stageX = vbX * svgCoordScale;
 const stageY = vbY * svgCoordScale;
 const stageW = vbW * svgCoordScale;
 const stageH = vbH * svgCoordScale;
 const stageViewBox = `${stageX} ${stageY} ${stageW} ${stageH}`;

  return (
    <div className="space-y-3">
      {/* زر الرجوع إلى قائمة طوابق المبنى (هرمي: طابق ← مبنى) */}
      {onBackToBuilding && (
        <div className="flex">
          <button
            onClick={onBackToBuilding}
            className="min-h-[40px] px-3.5 py-2 rounded-xl text-[11px] font-bold flex items-center gap-1.5 bg-[var(--app-surface)] border border-[var(--app-border)] text-[var(--app-text)] hover:border-[var(--brand-muted-lavender)] transition-all cursor-pointer active:scale-95 shadow-xs"
            title="الرجوع إلى طوابق المبنى"
          >
            <ArrowRight size={14} />
            <span>طوابق المبنى</span>
          </button>
        </div>
      )}

      {/* Top Map Controls Header */}
      <div className="bg-[var(--app-surface)] rounded-2xl p-3.5 border border-[var(--app-border)] shadow-xs flex items-center justify-between gap-2 transition-colors">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-[var(--app-primary-text)] bg-[var(--brand-muted-lavender)] px-2.5 py-0.5 rounded-lg shadow-xs">
              {currentFloorInfo?.shortName || 'الخريطة'}
            </span>
            <h2 className="text-xs font-black text-[var(--app-text)]">
              {currentFloorInfo?.name}
            </h2>
          </div>
          <p className="text-[11px] text-[var(--app-text-muted)] mt-1 flex items-center gap-1.5">
            <span>{currentFloorInfo?.building}</span>
            <span>•</span>
            <span>{interactiveZones.length > 0 ? `${interactiveZones.length} قاعة ومرفق طلابي معتمد` : visibleLocations.length > 0 ? `${visibleLocations.length} قاعة ومرفق` : 'بيانات القاعات قيد الربط (المرحلة 4)'}</span>
          </p>
        </div>

        {/* شارة الاعتماد المعماري الموحد */}
        <div className="flex items-center gap-1.5 bg-[#B8D6C3]/20 text-[#244b33] dark:text-[#B8D6C3] px-3 py-1.5 rounded-xl text-[11px] font-bold border border-[#B8D6C3]/40 shrink-0">
          <ShieldCheck size={14} className="text-[var(--brand-sage-green)]" />
          <span>مخطط CAD معتمد</span>
        </div>
      </div>

      {/* Map Canvas Area */}
      {currentFloorInfo?.hasArchitecturalSvg && currentFloorInfo?.svgUrl ? (
        <div className="bg-[var(--app-surface)] rounded-2xl border border-[var(--app-border)] shadow-xs relative overflow-hidden transition-colors">
          {/* Floating Zoom & Pan Controls (touch targets >= 44px) */}
          <div className="absolute top-3 right-3 z-20 flex flex-col gap-1.5 bg-[var(--app-surface)]/95 backdrop-blur-md p-1.5 rounded-2xl shadow-lg border border-[var(--app-border)]">
            <button
              onClick={handleZoomIn}
              className="w-10 h-10 rounded-xl hover:bg-[var(--app-surface-muted)] text-[var(--app-text)] flex items-center justify-center transition-colors active:scale-95 cursor-pointer"
              title="تكبير"
              aria-label="تكبير"
            >
              <ZoomIn size={18} />
            </button>
            <button
              onClick={handleZoomOut}
              disabled={scale <= 1}
              className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors active:scale-95 cursor-pointer ${
                scale <= 1 ? 'text-[var(--app-text-muted)] opacity-40 cursor-not-allowed' : 'hover:bg-[var(--app-surface-muted)] text-[var(--app-text)]'
              }`}
              title="تصغير"
              aria-label="تصغير"
            >
              <ZoomOut size={18} />
            </button>
            <button
              onClick={handleResetZoom}
              className="w-10 h-10 rounded-xl hover:bg-[var(--app-surface-muted)] text-[var(--app-text)] flex items-center justify-center transition-colors active:scale-95 cursor-pointer"
              title="إعادة ضبط العرض"
              aria-label="إعادة ضبط العرض"
            >
              <RotateCcw size={16} />
            </button>
          </div>

          {/* Scale & CAD Layer Badges */}
          <div className="absolute top-3 left-3 z-20 flex items-center gap-1.5">
            <div className="bg-[var(--app-surface)]/95 backdrop-blur-md px-2.5 py-1 rounded-xl border border-[var(--app-border)] text-[10px] font-mono font-bold text-[var(--app-text)] shadow-xs">
              {Math.round(scale * 100)}%
            </div>
            {locationStatus === 'active' && locationFix && (
              <div className="bg-green-500/15 text-green-700 dark:text-green-300 border border-green-500/40 px-2.5 py-1 rounded-xl text-[10px] font-bold shadow-xs flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                <span>موقع حي ±{Math.round(locationFix.accuracy)}م</span>
              </div>
            )}
            {floorZones.length > 0 && (
              <div className="bg-[var(--brand-muted-lavender)] text-[var(--app-primary-text)] px-2.5 py-1 rounded-xl text-[10px] font-bold shadow-xs flex items-center gap-1">
                <CheckCircle2 size={12} />
                <span>تفاعلي مباشر</span>
              </div>
            )}
          </div>

          {/* Active Navigation Route Floating Indicator */}
          {activeNavPath && (
            <div className="absolute top-14 left-3 right-3 sm:right-auto sm:max-w-md z-30 bg-[var(--app-surface)]/95 backdrop-blur-md p-3 rounded-2xl border border-[var(--brand-soft-lilac)] shadow-xl flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 overflow-hidden">
                <div className="w-8 h-8 rounded-xl bg-[var(--brand-muted-lavender)] text-[var(--app-primary-text)] flex items-center justify-center shrink-0 shadow-xs">
                  <Compass size={17} className="animate-spin" style={{ animationDuration: '6s' }} />
                </div>
                <div className="text-[11px] truncate">
                  <div className="font-extrabold text-[var(--app-text)] truncate">
                    مسار ملاحي نشط: {activeNavPath.nodes[activeNavPath.nodes.length - 1]?.labelAr || 'الوجهة'}
                  </div>
                  {!navPathOnThisFloor && (
                  <div className="text-[10px] font-bold text-[var(--brand-muted-lavender)] mt-0.5">
                  المسار محسوب على {CAMPUS_FLOORS.find(f => f.dbId === activeNavPath.floorId)?.name || 'دور آخر'} — افتح هذا الدور لعرض المسار
                  </div>
                  )}
                  <div className="text-[var(--app-text-muted)] text-[10px] flex items-center gap-2 mt-0.5">
                    <span>{activeNavPath.nodes.length} نقاط توجيه</span>
                    <span>•</span>
                    <span>مسافة: {activeNavPath.totalDistance} وحدة هندسية</span>
                  </div>
                </div>
              </div>
              <button
                onClick={onClearNavPath}
                className="min-h-[36px] px-3 py-1.5 bg-[var(--app-surface-muted)] hover:bg-[var(--brand-soft-lilac)]/25 text-[var(--app-text)] rounded-xl text-[11px] font-bold shrink-0 transition-colors border border-[var(--app-border)] cursor-pointer"
              >
                إلغاء المسار
              </button>
            </div>
          )}

          {/* Interactive Blueprint Canvas with Synchronized Dual Layers */}
          <div
            ref={containerRef}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            className={`w-full h-[340px] sm:h-[440px] flex items-center justify-center bg-[var(--map-canvas-bg)] overflow-hidden relative ${
              scale > 1 ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-default'
            }`}
            style={{ touchAction: 'none' }}
          >
            <div
 ref={zoomRef}
              className="w-full h-full flex items-center justify-center transition-transform duration-75 origin-center"
              style={{
                transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
              }}
            >
              {/* Dual-Layer SVG: Base Architectural Blueprint + Overlay Interactive Polygons */}
              <svg
 ref={svgRef}
              viewBox={stageViewBox}
                className="w-full h-auto max-h-[420px] select-none"
                style={{ filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.03))' }}
              >
                {/* 1. Base Blueprint Layer: Inline SVG ensures 100% native font rendering of Cairo/Tajawal */}
                {inlineSvgContent ? (
                  <g
                    id="base-architectural-blueprint"
                    className={svgCoordScale !== 1 ? 'scaled-blueprint' : undefined}
                    transform={svgCoordScale !== 1 ? `matrix(${svgCoordScale},0,0,${svgCoordScale},0,0)` : undefined}
                    dangerouslySetInnerHTML={{ __html: inlineSvgContent }}
                  />
                ) : (
                  <image
                    href={currentFloorInfo.svgUrl}
                    x={vbX}
                    y={vbY}
                    width={vbW}
                    height={vbH}
                    preserveAspectRatio="xMidYMid meet"
                  />
                )}

                {/* 2. Interactive Semantic Overlay: Vector Zones mapped to exact CAD coordinates (Student Only) */}
                <g id="interactive-architectural-zones">
                  {interactiveZones.map((zone) => {
                    const isSelected = selectedLocationId === zone.id || selectedLocationId === zone.legacyId;
                    const isHovered = hoveredZoneId === zone.id;
                    const isRoomBusy = getLiveSessionInRoom(schedule, zone.id) || getLiveSessionInRoom(schedule, zone.legacyId);

                    // الوجهة النهائية للمسار الملاحي النشط تُبرز بالأحمر الصريح
                    const isNavDestination = !!activeNavPath && (
                      activeNavPath.destinationRoomId === zone.id ||
                      activeNavPath.destinationRoomId === zone.legacyId ||
                      activeNavPath.nodes[activeNavPath.nodes.length - 1]?.roomId === zone.id
                    );

                    let fillColor = 'rgba(0, 0, 0, 0.001)';
                    let strokeColor = 'transparent';
                    let strokeWidth = 2;
                    let strokeDasharray = 'none';

                    if (isNavDestination) {
                      // الوجهة الحالية: أحمر بارز
                      fillColor = 'rgba(239, 68, 68, 0.35)';
                      strokeColor = '#dc2626';
                      strokeWidth = 7;
                    } else if (isSelected) {
                      fillColor = isRoomBusy ? 'rgba(239, 68, 68, 0.28)' : 'rgba(119, 114, 181, 0.35)';
                      strokeColor = isRoomBusy ? '#dc2626' : '#7772B5';
                      strokeWidth = 6;
                      strokeDasharray = 'none';
                    } else if (isHovered) {
                      fillColor = 'rgba(185, 181, 232, 0.25)';
                      strokeColor = '#7772B5';
                      strokeWidth = 4;
                      strokeDasharray = '8,4';
                    } else if (zone.type === 'stairs') {
                      strokeColor = 'rgba(184, 214, 195, 0.7)';
                      strokeWidth = 2.5;
                    }

                    return (
                      <g
                        key={zone.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectLocation(zone.id);
                        }}
                        onMouseEnter={() => setHoveredZoneId(zone.id)}
                        onMouseLeave={() => setHoveredZoneId(null)}
                        className="cursor-pointer transition-all duration-150"
                      >
                        {/* مضلع المنطقة التفاعلية المطابق للجدران */}
                        <polygon
                          points={zone.points}
                          fill={fillColor}
                          stroke={strokeColor}
                          strokeWidth={strokeWidth}
                          strokeDasharray={strokeDasharray}
                          strokeLinejoin="round"
                          className={isSelected || isNavDestination ? 'animate-pulse' : ''}
                        />

                        {/* دبوس الوجهة الحمراء فوق المنطقة المعنية */}
                        {isNavDestination && zone.center && (
                          <DestinationPin
                            x={zone.center.x}
                            y={zone.center.y}
                            label={zone.name || zone.nameAr || 'الوجهة'}
                          />
                        )}

                        {/* مؤشر مرئي إضافي للمكان المختار */}
                        {isSelected && zone.center && (
                          <g transform={`translate(${zone.center.x}, ${zone.center.y})`}>
                            <circle
                              r="36"
                              fill={isRoomBusy ? '#ef4444' : '#7772B5'}
                              opacity="0.25"
                              className="animate-ping"
                              style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
                            />
                            <circle
                              r="18"
                              fill={isRoomBusy ? '#dc2626' : '#7772B5'}
                              stroke="#ffffff"
                              strokeWidth="4"
                            />
                            <text
                              y="5"
                              fill="#ffffff"
                              fontSize="14"
                              fontWeight="bold"
                              textAnchor="middle"
                            >
                              📍
                            </text>
                          </g>
                        )}
                      </g>
                    );
                  })}
                </g>

                {/* 3. Indoor Navigation Path Layer (مسار الملاحة المعماري النشط) */}
                {navPathOnThisFloor && activeNavPath.polylinePoints && (
                  <g id="architectural-navigation-path-layer" pointerEvents="none">
                    {/* هالة توهج للمسار */}
                    <polyline
                      points={activeNavPath.polylinePoints}
                      fill="none"
                      stroke="#7772B5"
                      strokeWidth="16"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      opacity="0.25"
                    />
                    {/* مسار الحركة المتقطع الواضح */}
                    <polyline
                      points={activeNavPath.polylinePoints}
                      fill="none"
                      stroke="#575294"
                      strokeWidth="7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeDasharray="14,8"
                    />

                    {/* نقاط المفاصل وتغيير الاتجاه */}
                    {activeNavPath.nodes.map((node, idx) => {
                      const isStart = idx === 0;
                      const isEnd = idx === activeNavPath.nodes.length - 1;
                      // نقطة البداية (المدخل) تظهر كشخص أخضر — أو كعلامة الموقع الحي لو مفعّل
                      if (isStart) {
                        if (indoorUserPosition) return null; // العلامة الحية بترسم أسفل بطبقة منفصلة
                        return (
                          <g key={node.id} transform={`translate(${node.x}, ${node.y})`}>
                            <UserPuck x={0} y={0} color="#22c55e" label="نقطة الانطلاق" />
                          </g>
                        );
                      }
                      if (isEnd) {
                        return (
                          <g key={node.id} transform={`translate(${node.x}, ${node.y})`}>
                            <DestinationPin x={0} y={0} label="الوجهة" />
                          </g>
                        );
                      }
                      return (
                        <circle
                          key={node.id}
                          cx={node.x}
                          cy={node.y}
                          r="5"
                          fill="#7772B5"
                          stroke="#ffffff"
                          strokeWidth="2"
                        />
                      );
                    })}
                  </g>
                )}
                {/* 4. علامة الموقع الحي للمستخدم داخل المبنى (تقدير مقفول على أقرب عقدة) */}
                {indoorUserPosition && (
                  <g id="live-user-position-layer" pointerEvents="none">
                    <UserPuck
                      x={indoorUserPosition.x}
                      y={indoorUserPosition.y}
                      color="#22c55e"
                      label="موقعك الآن"
                    />
                  </g>
                )}
              </svg>
            </div>
          </div>

          {/* Fast Navigation Room Carousel (Touch targets >= 44px) */}
          <div className="p-3.5 border-t border-[var(--app-border)] bg-[var(--app-surface-muted)]">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-bold text-[var(--app-text)] flex items-center gap-1.5">
                <MapPin size={14} className="text-[var(--brand-muted-lavender)]" />
                <span>قاعات ومرافق {currentFloorInfo.name}:</span>
              </span>
              <span className="text-[10px] text-[var(--app-text-muted)] font-medium">اختر لتظليل موقعها بالمخطط</span>
            </div>

            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
              {(interactiveZones.length > 0 ? interactiveZones : visibleLocationsSafe).map(loc => {
                const isSelected = selectedLocationId === loc.id || selectedLocationId === loc.legacyId || selectedLocationId === loc.fullId;
                const isBusy = getLiveSessionInRoom(schedule, loc.id) || (loc.legacyId && getLiveSessionInRoom(schedule, loc.legacyId));

                return (
                  <button
                    key={loc.id}
                    onClick={() => onSelectLocation(loc.id)}
                    className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 transition-all flex items-center gap-2 cursor-pointer ${
                      isSelected
                        ? 'bg-[var(--app-primary)] text-[var(--app-primary-text)] shadow-md shadow-black/15 ring-2 ring-[var(--app-primary)]/20'
                        : 'bg-[var(--app-surface)] text-[var(--app-text)] border border-[var(--app-border)] hover:border-[var(--brand-soft-lilac)]'
                    }`}
                  >
                    <span>{loc.name || loc.nameAr}</span>
                    <span
                      className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                        isBusy ? 'bg-red-500 ring-2 ring-red-300' : 'bg-[var(--brand-sage-green)] ring-2 ring-[var(--brand-sage-green)]/30'
                      }`}
                      title={isBusy ? 'مشغولة' : 'شاغرة'}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        /* الحالة المعتمدة عند عدم توفر مخطط معماري حقيقي معتمد */
        <div className="bg-[var(--app-surface)] rounded-2xl border border-[var(--app-border)] p-8 text-center shadow-xs space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-[var(--app-surface-muted)] text-[var(--app-text-muted)] flex items-center justify-center mx-auto">
            <Building size={28} className="text-[var(--brand-muted-lavender)]" />
          </div>
          <div className="max-w-xs mx-auto space-y-1">
            <h3 className="text-sm font-bold text-[var(--app-text)]">
              المخطط المعماري قيد الإعداد
            </h3>
            <p className="text-xs text-[var(--app-text-muted)] leading-relaxed">
              الخريطة المعمارية لهذا الطابق غير متاحة حاليًا، وسيتم إضافتها بعد اعتماد المخطط الهندسي.
            </p>
          </div>
          <div className="pt-2">
            <button
              onClick={() => onSelectLocation('bld-annex-f3-room-37')}
              className="min-h-[44px] px-4 py-2 bg-[var(--brand-muted-lavender)] text-[var(--app-primary-text)] hover:opacity-90 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-xs"
            >
              الانتقال إلى الدور الثالث المعتمد
            </button>
          </div>
        </div>
      )}

      {/* Place Details Bottom Sheet Card */}
      {activeLocation ? (
        <div className="bg-[var(--app-surface)] rounded-2xl border border-[var(--app-border)] p-4 shadow-sm space-y-3.5 animate-in fade-in slide-in-from-bottom-2 duration-150 transition-colors">
          <div className="flex justify-between items-start gap-2">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[var(--brand-soft-lilac)]/25 text-[var(--brand-deep-ink)] dark:text-[var(--brand-soft-lilac)] border border-[var(--brand-soft-lilac)]/50">
                  {activeLocation.floor || activeLocation.floorNameAr || currentFloorInfo?.name}
                </span>
                <h3 className="text-base font-black text-[var(--app-text)]">
                  {activeLocation.name || activeLocation.nameAr}
                </h3>
              </div>
              <p className="text-xs text-[var(--app-text-muted)] font-medium mt-1">
                📍 {activeLocation.building || currentFloorInfo?.building}
                {activeLocation.wing && ` • الجناح: ${activeLocation.wing}`}
              </p>
            </div>
            
            <div className="flex items-center gap-2 flex-wrap justify-end">
              {activeLocation.verificationStatus === 'verified' && (
                <span className="text-[10px] font-bold px-2.5 py-1 rounded-xl bg-[#B8D6C3]/20 text-[#244b33] dark:text-[#B8D6C3] border border-[#B8D6C3]/40 flex items-center gap-1 shrink-0">
                  <ShieldCheck size={12} />
                  <span>معتمد هندسيًا</span>
                </span>
              )}
              {activeLocation.verificationStatus === 'needs_review' && (
                <span className="text-[10px] font-bold px-2.5 py-1 rounded-xl bg-[#F4DDA0]/25 text-[#634c11] dark:text-[#F4DDA0] border border-[#F4DDA0]/40 flex items-center gap-1 shrink-0">
                  <AlertCircle size={12} />
                  <span>يحتاج مراجعة</span>
                </span>
              )}
              {routeToActive && onSetActiveNavPath ? (
                <button
                  onClick={() => onSetActiveNavPath(routeToActive)}
                  className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[var(--brand-muted-lavender)] hover:opacity-95 text-[var(--app-primary-text)] text-xs font-bold transition-all flex items-center gap-1.5 shadow-xs cursor-pointer active:scale-95"
                  title="احسب أقصر مسار ملاحي آمن من المدخل الرئيسي إلى باب هذه القاعة"
                >
                  <Compass size={14} />
                  <span>وجّهني إلى هنا</span>
                </button>
              ) : (
                <span className="text-[10px] font-bold px-2.5 py-1 rounded-xl bg-[var(--app-surface-muted)] text-[var(--app-text-muted)] border border-[var(--app-border)] flex items-center gap-1 shrink-0">
                  <Info size={12} />
                  <span>الملاحة الداخلية غير متاحة لهذا المكان بعد</span>
                </span>
              )}
              <button
                onClick={onSwitchToSchedule}
                className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[var(--app-surface-muted)] hover:bg-[var(--brand-soft-lilac)]/25 text-[var(--app-text)] border border-[var(--app-border)] text-xs font-bold transition-colors cursor-pointer"
              >
                عرض بالجدول
              </button>
              </div>
            </div>

                  {/* مسار داخلي صالح: من مدخل الدور إلى باب القاعة المختارة */}
                  {routeToActive && (
                    <div className="text-[10px] font-bold text-[var(--app-text-muted)] flex items-center gap-1.5 flex-wrap">
                      <Compass size={12} className="text-[var(--brand-muted-lavender)] shrink-0" />
                      <span>المسار يبدأ من مدخل {currentFloorInfo?.name}</span>
                      <span>•</span>
                      <span>{Math.round(routeToActive.totalDistance)} وحدة هندسية حتى باب {routeToActive.nodes[routeToActive.nodes.length - 1]?.labelAr || activeZone?.name}</span>
                    </div>
                  )}

                  {focusVerification && (
                    <div
                      className={`p-3 rounded-xl border flex items-start gap-2 text-[11px] leading-relaxed ${
                        focusVerification.ok
                          ? 'bg-[#B8D6C3]/20 border-[#B8D6C3]/50 text-[#1f4a33] dark:text-[#c7e5d2]'
                          : 'bg-[#F4DDA0]/20 border-[#F4DDA0]/60 text-[#5e4912] dark:text-[#f8e7b9]'
                      }`}
                    >
                      {focusVerification.ok ? (
                        <ShieldCheck size={15} className="shrink-0 mt-0.5" />
                      ) : (
                        <AlertCircle size={15} className="shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0">
                        <div className="font-extrabold">
                          {focusVerification.ok
                            ? 'تحقق ✓ اسم القاعة ورقمها مطابقان للجدول'
                            : 'تحذير: اسم القاعة لا يطابق ما في الجدول'}
                        </div>
                        <div className="mt-0.5 truncate">
                          الجدول: {focusVerification.expectedName} • المخطط: {focusVerification.actualName}
                        </div>
                        {!focusVerification.numberMatches && (
                          <div className="mt-0.5 font-bold">
                            رقم القاعة مختلف — راجع تخصيص القاعة قبل الاعتماد.
                          </div>
                        )}
                      </div>
                    </div>
                  )}

          {activeLocation.description && (
            <p className="text-[11px] text-[var(--app-text-muted)] bg-[var(--app-surface-muted)] p-3 rounded-xl border border-[var(--app-border)] leading-relaxed">
              {activeLocation.description}
            </p>
          )}

          {/* Live Occupancy Status */}
          {liveSession ? (
            <div className="p-3.5 rounded-xl bg-[#F4DDA0]/20 border border-[#F4DDA0]/50 text-[#5e4912] dark:text-[#f8e7b9] space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-bold">
                <Radio size={14} className="text-red-500 animate-pulse" />
                <span>القاعة مشغولة حاليًا بمحاضرة</span>
              </div>
              <p className="text-xs font-extrabold text-[var(--app-text)] mt-1">
                {liveSession.subject} ({liveSession.dept})
              </p>
              <div className="flex items-center justify-between text-[11px] text-[var(--app-text-muted)] pt-1">
                <span>المحاضر: {liveSession.doctor}</span>
                <span className="font-mono font-bold bg-[var(--app-surface)] text-[var(--app-text)] px-2.5 py-0.5 rounded border border-[var(--app-border)]">
                  {liveSession.start} - {liveSession.end}
                </span>
              </div>
            </div>
          ) : (
            <div className="p-3.5 rounded-xl bg-[#B8D6C3]/20 border border-[#B8D6C3]/50 text-[#224b31] dark:text-[#c7e5d2] flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold">
                <CheckCircle2 size={16} className="text-[#2d6a4f] dark:text-[#B8D6C3]" />
                <span>المكان متاح وشاغر الآن</span>
              </div>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-[#B8D6C3]/30">متاحة للطلاب</span>
            </div>
          )}
        </div>
      ) : (
        <div className="p-4 text-center text-xs text-[var(--app-text-muted)] bg-[var(--app-surface)] rounded-2xl border border-[var(--app-border)] shadow-xs">
          انقر مباشرة على أي قاعة أو معمل أو سلم بالمخطط أو من الشريط أعلاه لعرض بياناته وحالة إشغاله!
        </div>
      )}
    </div>
  );
}