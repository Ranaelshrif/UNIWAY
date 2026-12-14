/**
 * عرض مخطط الدور مع طبقة المناطق التفاعلية ومسار الملاحة الداخلية
 */

import React, { useState, useRef, useEffect, useLayoutEffect, useMemo } from 'react';
import { ZoomIn, ZoomOut, RotateCcw, Radio, Layers, MapPin, Eye, Move, CheckCircle2, AlertCircle, ArrowLeft, ShieldCheck, Compass, Info, Building, ArrowRight } from 'lucide-react';
import { CAMPUS_FLOORS } from '../../data/floorsData.js';
import { ANNEX_LOCATIONS } from '../../data/annexLocationsData.js';
import { getZonesForFloor } from '../../data/annexFloorZones.js';
import { getGenericZonesForFloor, ESTIMATED_GEOMETRY } from '../../data/campusFloorZones.js';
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
import { getFloorMap, ROOM_TYPE_LABELS } from '../../data/floorMapData.js';
import FloorMapScreen from '../map/FloorMapScreen.jsx';

// وضع المخططات الساكنة: تُعرض ملفات الخرائط كما هي بلا تكبير أو تحريك أو لمس.
// للعودة إلى العرض التفاعلي: اجعل القيمة false.
// ═══════════════ المرحلة 1: نافذة مخطط تفاعلية معزولة ═══════════════
// تعرض ملف الـ SVG كما هو: نفس الهندسة ونفس نسبة الأبعاد.
// تُلائم الرسم كاملًا داخل الإطار بلا اقتطاع ولا تشويه، وتوسّطه أفقيًا ورأسيًا.
// تكبير/تصغير بأزرار +، − وبإصبعين (نقطة الارتكاز = مركز الإصبعين أو مركز الإطار).
// تحريك بإصبع واحد عند التكبير فقط. لا اختيار قاعات ولا تظليل ولا أسماء ولا مسارات.
// ——— طبقة أسماء القاعات (المرحلة 2) ———
// تُحسب من بيانات المناطق الموجودة فقط (points/bounds/center/name) ولا تُخمّن أي موضع جديد.
// حجم الخط ثابت على الشاشة (11px): بوحدات الخريطة = 11px × (عرض الإطار ÷ عرض العرض).
const LABEL_FONT_PX = 11;
const LABEL_BOX_PX = 13;
const LABEL_MAX_TEXT_PX = 150;
const LABEL_PAD_PX = 3;

let labelMeasureCtx = null;
function measureLabelWidth(text) {
  if (typeof document === 'undefined') return text.length * 6;
  if (!labelMeasureCtx) {
    try {
      const canvas = document.createElement('canvas');
      labelMeasureCtx = canvas.getContext('2d');
      if (labelMeasureCtx) {
        labelMeasureCtx.font = `700 ${LABEL_FONT_PX}px system-ui, -apple-system, "Segoe UI", "Noto Sans Arabic", Cairo, Tajawal, sans-serif`;
      }
    } catch {
      labelMeasureCtx = null;
    }
  }
  if (!labelMeasureCtx) return text.length * 6;
  return labelMeasureCtx.measureText(text).width;
}

// مضلع القاعة من بياناتها: points كما هي، وإلا مستطيل bounds
function zonePolygon(zone) {
  const pts = String(zone?.points || '')
    .trim()
    .split(/\s+/)
    .map((p) => p.split(',').map(Number))
    .filter((p) => p.length === 2 && Number.isFinite(p[0]) && Number.isFinite(p[1]));
  if (pts.length >= 3) return pts;
  const b = zone?.bounds;
  if (b && Number.isFinite(b.x) && Number.isFinite(b.y) && b.width > 0 && b.height > 0) {
    return [
      [b.x, b.y],
      [b.x + b.width, b.y],
      [b.x + b.width, b.y + b.height],
      [b.x, b.y + b.height]
    ];
  }
  return null;
}

// حدود معتمدة فقط: مضلع من نقاط القاعة الحقيقية، غير تقديري، وحالته verified
// مستطيلات bounds التقديرية (edrawmax_wall_bounds) لا تُرسم أبدًا كحدود قاعة
function zoneVerifiedPolygon(zone) {
  if (!zone) return null;
  if (zone.wallExtractionMethod === 'edrawmax_wall_bounds') return null;
  if (zone.verificationStatus !== 'verified') return null;
  const pts = String(zone.points || '')
    .trim()
    .split(/\s+/)
    .map((p) => p.split(',').map(Number))
    .filter((p) => p.length === 2 && Number.isFinite(p[0]) && Number.isFinite(p[1]));
  return pts.length >= 3 ? pts : null;
}

function pointInPolygon(poly, x, y) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];
    const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

// الصندوق كله داخل المضلع: الزوايا + منتصفات الأضلاع + المركز
function boxInsidePolygon(poly, x, y, w, h) {
  const xs = [x, x + w / 2, x + w];
  const ys = [y, y + h / 2, y + h];
  for (const px of xs) {
    for (const py of ys) {
      if (!pointInPolygon(poly, px, py)) return false;
    }
  }
  return true;
}

const MAP_MIN_ZOOM = 1;
const MAP_MAX_ZOOM = 4;
const MAP_BUTTON_STEP = 1.35;

function clampNumber(n, min, max) {
  return Math.min(Math.max(n, min), max);
}

function MapViewport({ floorInfo, svgContent, svgUrl, svgCoordScale = 1, onBackToBuilding, zones = [] }) {
  const frameRef = useRef(null);
  const layerRef = useRef(null);
  const stateRef = useRef({});
  const pointers = useRef(new Map());
  const gesture = useRef(null);

  const [frame, setFrame] = useState({ w: 0, h: 0 });
  const [content, setContent] = useState(null); // إطار الرسم الفعلي بوحدات المرحلة
  const [view, setView] = useState(null);       // { cx, cy, w, h } بوحدات المرحلة
  const [grabbing, setGrabbing] = useState(false);
  const [selectedRoomId, setSelectedRoomId] = useState(null);
  const listRef = useRef(null);
  const rowRefs = useRef(new Map());
  const panRafRef = useRef(null);

  // تغيير الدور يصفّر الاختيار (القاعة المختارة تخص دورًا آخر)
  useEffect(() => {
    setSelectedRoomId(null);
    if (panRafRef.current) {
      cancelAnimationFrame(panRafRef.current);
      panRafRef.current = null;
    }
  }, [floorInfo?.dbId]);

  // قياس إطار العرض
  useLayoutEffect(() => {
    const el = frameRef.current;
    if (!el) return undefined;
    const apply = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      setFrame((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
    };
    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // قياس حدود الرسم الفعلي (getBBox) — الإطار يحتوي الرسم كله بلا اقتطاع
  useLayoutEffect(() => {
    setContent(null);
    setView(null);
    if (!svgContent) return undefined;
    const measure = () => {
      const g = layerRef.current;
      if (!g) return;
      let bb = null;
      try { bb = g.getBBox(); } catch { bb = null; }
      if (!bb || !bb.width || !bb.height) return;
      const pad = Math.max(bb.width, bb.height) * 0.01;
      const next = {
        x: (bb.x - pad) * svgCoordScale,
        y: (bb.y - pad) * svgCoordScale,
        w: (bb.width + pad * 2) * svgCoordScale,
        h: (bb.height + pad * 2) * svgCoordScale
      };
      next.cx = next.x + next.w / 2;
      next.cy = next.y + next.h / 2;
      setContent(next);
    };
    measure();
    const t = setTimeout(measure, 120);
    return () => clearTimeout(t);
  }, [svgContent, svgCoordScale, floorInfo?.dbId]);

  // الملاءمة: نوسّع إطار الرسم إلى نسبة إطار العرض مع الحفاظ على نسبة أبعاد الرسم
  const fit = useMemo(() => {
    if (!content || !frame.w || !frame.h) return null;
    const aspect = frame.w / frame.h;
    let w = content.w;
    let h = content.h;
    if (w / h > aspect) h = w / aspect;
    else w = h * aspect;
    return { cx: content.cx, cy: content.cy, w, h };
  }, [content, frame]);

  useEffect(() => {
    setView(fit);
  }, [fit]);

  stateRef.current = { frame, content, view, fit };

  // القاعة المختارة: المركز من بياناتها كما هي، والحدود فقط إن كانت معتمدة
  const selectedRoom = useMemo(() => {
    if (!selectedRoomId) return null;
    const zone = zones.find((z) => (z.id || z.legacyId) === selectedRoomId);
    if (!zone) return null;
    const b = zone.bounds;
    const cx = Number.isFinite(zone.center?.x)
      ? zone.center.x
      : b && Number.isFinite(b.x) && Number.isFinite(b.width) ? b.x + b.width / 2 : null;
    const cy = Number.isFinite(zone.center?.y)
      ? zone.center.y
      : b && Number.isFinite(b.y) && Number.isFinite(b.height) ? b.y + b.height / 2 : null;
    const hasCenter = Number.isFinite(cx) && Number.isFinite(cy);
    return {
      id: zone.id || zone.legacyId,
      cx: hasCenter ? cx : null,
      cy: hasCenter ? cy : null,
      poly: zoneVerifiedPolygon(zone),
      estimated: zone.wallExtractionMethod === 'edrawmax_wall_bounds' || zone.verificationStatus === ESTIMATED_GEOMETRY
    };
  }, [selectedRoomId, zones]);

  const toggleRoom = (id) => setSelectedRoomId((prev) => (prev === id ? null : id));

  const reduceMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const markerVisible =
    view &&
    selectedRoom &&
    selectedRoom.cx !== null &&
    selectedRoom.cx >= view.cx - view.w / 2 &&
    selectedRoom.cx <= view.cx + view.w / 2 &&
    selectedRoom.cy >= view.cy - view.h / 2 &&
    selectedRoom.cy <= view.cy + view.h / 2;

  const panToSelectedRoom = () => {
    if (!view || !content || !selectedRoom || selectedRoom.cx === null) return;
    if (panRafRef.current) return;
    const target = clampView(
      { cx: selectedRoom.cx, cy: selectedRoom.cy, w: view.w, h: view.h },
      content
    );
    if (reduceMotion) {
      setView(target);
      return;
    }
    const start = performance.now();
    const startView = { cx: view.cx, cy: view.cy };
    const duration = 250;
    let rafId = null;
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased =
        t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const cx = startView.cx + (target.cx - startView.cx) * eased;
      const cy = startView.cy + (target.cy - startView.cy) * eased;
      setView(clampView({ cx, cy, w: view.w, h: view.h }, content));
      if (t < 1) rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    panRafRef.current = rafId;
  };

  const clampView = (next, c) => {
    if (!c) return next;
    const hw = next.w / 2;
    const hh = next.h / 2;
    const cx = c.w >= next.w ? clampNumber(next.cx, c.x + hw, c.x + c.w - hw) : c.cx;
    const cy = c.h >= next.h ? clampNumber(next.cy, c.y + hh, c.y + c.h - hh) : c.cy;
    return { cx, cy, w: next.w, h: next.h };
  };

  const zoomAt = (factor, focal) => {
    if (panRafRef.current) {
      cancelAnimationFrame(panRafRef.current);
      panRafRef.current = null;
    }
    const s = stateRef.current;
    if (!s.view || !s.fit || !s.content || !s.frame.w || !s.frame.h) return;
    const px = focal ? focal.x : s.frame.w / 2;
    const py = focal ? focal.y : s.frame.h / 2;
    const fx = s.view.cx - s.view.w / 2 + (px / s.frame.w) * s.view.w;
    const fy = s.view.cy - s.view.h / 2 + (py / s.frame.h) * s.view.h;
    const minW = s.fit.w / MAP_MAX_ZOOM;
    const nw = clampNumber(s.view.w / factor, minW, s.fit.w);
    const nh = nw * (s.fit.h / s.fit.w);
    const ncx = fx - (px / s.frame.w - 0.5) * nw;
    const ncy = fy - (py / s.frame.h - 0.5) * nh;
    setView(clampView({ cx: ncx, cy: ncy, w: nw, h: nh }, s.content));
  };

  const pointOf = (e) => {
    const el = frameRef.current;
    if (!el) return { x: 0, y: 0 };
    const r = el.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const beginPan = (pt) => {
    gesture.current = { type: 'pan', startX: pt.x, startY: pt.y, view: stateRef.current.view };
  };

  const handlePointerDown = (e) => {
    if (panRafRef.current) {
      cancelAnimationFrame(panRafRef.current);
      panRafRef.current = null;
    }
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const el = frameRef.current;
    if (!el) return;
    try { el.setPointerCapture(e.pointerId); } catch { /* تجاهل */ }
    const pt = pointOf(e);
    pointers.current.set(e.pointerId, pt);
    if (pointers.current.size === 1) {
      beginPan(pt);
      const s = stateRef.current;
      if (s.view && s.fit && s.view.w < s.fit.w - 0.001) setGrabbing(true);
    } else if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      gesture.current = {
        type: 'pinch',
        startDist: Math.hypot(a.x - b.x, a.y - b.y),
        view: stateRef.current.view
      };
    }
  };

  const handlePointerMove = (e) => {
    if (!pointers.current.has(e.pointerId)) return;
    const pt = pointOf(e);
    pointers.current.set(e.pointerId, pt);
    const g = gesture.current;
    const s = stateRef.current;
    if (!g || !s.view || !s.fit || !s.content || !s.frame.w || !s.frame.h) return;

    if (g.type === 'pinch' && pointers.current.size >= 2 && g.startDist > 0) {
      const [a, b] = [...pointers.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const factor = clampNumber(dist / g.startDist, 0.2, 5);
      const minW = s.fit.w / MAP_MAX_ZOOM;
      const nw = clampNumber(g.view.w / factor, minW, s.fit.w);
      const nh = nw * (g.view.h / g.view.w);
      const fx = g.view.cx - g.view.w / 2 + (mid.x / s.frame.w) * g.view.w;
      const fy = g.view.cy - g.view.h / 2 + (mid.y / s.frame.h) * g.view.h;
      const ncx = fx - (mid.x / s.frame.w - 0.5) * nw;
      const ncy = fy - (mid.y / s.frame.h - 0.5) * nh;
      setView(clampView({ cx: ncx, cy: ncy, w: nw, h: nh }, s.content));
      return;
    }

    if (g.type === 'pan' && pointers.current.size === 1) {
      // التحريك بإصبع واحد عند التكبير فقط — عند الملاءمة الكاملة لا تتحرك الخريطة
      if (s.view.w >= s.fit.w - 0.001) return;
      const dx = pt.x - g.startX;
      const dy = pt.y - g.startY;
      const ncx = g.view.cx - (dx / s.frame.w) * g.view.w;
      const ncy = g.view.cy - (dy / s.frame.h) * g.view.h;
      setView(clampView({ cx: ncx, cy: ncy, w: g.view.w, h: g.view.h }, s.content));
    }
  };

  const endPointer = (e) => {
    pointers.current.delete(e.pointerId);
    const el = frameRef.current;
    if (el) {
      try { el.releasePointerCapture(e.pointerId); } catch { /* تجاهل */ }
    }
    if (pointers.current.size === 0) {
      gesture.current = null;
      setGrabbing(false);
    } else if (pointers.current.size === 1) {
      const [pt] = [...pointers.current.values()];
      beginPan(pt);
    }
  };

  // عجلة الماوس: تكبير عند التكبير المسبق أو مع Ctrl (قرصة التاتش باد) — وتمرير الصفحة عند الملاءمة
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return undefined;
    const onWheel = (ev) => {
      const s = stateRef.current;
      if (!s.view || !s.fit) return;
      const zoomed = s.view.w < s.fit.w - 0.001;
      if (!ev.ctrlKey && !zoomed) return;
      ev.preventDefault();
      const r = el.getBoundingClientRect();
      zoomAt(ev.deltaY < 0 ? 1.12 : 1 / 1.12, { x: ev.clientX - r.left, y: ev.clientY - r.top });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  // أسماء القاعات: تُحسب من بيانات المناطق وتُعاد بعد كل تكبير/تحريك/تغيير إطار/تغيير دور
  const labels = useMemo(() => {
    if (!view || !frame.w || !frame.h || !content || !zones.length) return [];
    const unitsPerPx = view.w / frame.w;
    const fontUnits = LABEL_FONT_PX * unitsPerPx;
    const boxH = (LABEL_BOX_PX + LABEL_PAD_PX) * unitsPerPx;
    const pad = LABEL_PAD_PX * unitsPerPx;
    const boxes = [];
    const placed = [];
    const candidates = zones
      .filter((z) => z && (z.name || z.nameAr))
      .sort((a, b) => (b.bounds?.width || 0) * (b.bounds?.height || 0) - (a.bounds?.width || 0) * (a.bounds?.height || 0));

    for (const zone of candidates) {
      const name = zone.name || zone.nameAr;
      const poly = zonePolygon(zone);
      if (!poly) continue;

      const xs = poly.map((p) => p[0]);
      const ys = poly.map((p) => p[1]);
      const bx = Math.min(...xs);
      const by = Math.min(...ys);
      const bw = Math.max(...xs) - bx;
      const bh = Math.max(...ys) - by;
      if (!(bw > 0) || !(bh > 0)) continue;

      // الاسم الطويل لا يُقصّ خطه ولا يُعرض
      const textPx = measureLabelWidth(name);
      if (!(textPx > 0) || textPx > LABEL_MAX_TEXT_PX) continue;

      const w = textPx * unitsPerPx + pad * 2;
      if (w > bw - pad * 2 || boxH > bh - pad * 2) continue;

      const cx = Number.isFinite(zone.center?.x) ? zone.center.x : bx + bw / 2;
      const cy = Number.isFinite(zone.center?.y) ? zone.center.y : by + bh / 2;
      const x = clampNumber(cx - w / 2, bx + pad, bx + bw - w - pad);
      const y = clampNumber(cy - boxH / 2, by + pad, by + bh - boxH - pad);

      // كامل الصندوق داخل القاعة: لا يعبر جدارًا أو ممرًا
      if (!boxInsidePolygon(poly, x, y, w, boxH)) continue;
      // وداخل حدود المخطط
      if (x < content.x || y < content.y || x + w > content.x + content.w || y + boxH > content.y + content.h) continue;
      // ولا يتقاطع مع اسم آخر
      if (boxes.some((o) => x < o.x + o.w && x + w > o.x && y < o.y + o.h && y + boxH > o.y)) continue;

      boxes.push({ x, y, w, h: boxH });
      placed.push({ id: zone.id, name, x: x + w / 2, y: y + boxH / 2, fontUnits, halo: 2 * unitsPerPx });
    }
    return placed;
  }, [zones, view, frame, content]);

  // قائمة القاعات والمرافق أسفل المخطط — أسماء وأنواع من بيانات المناطق نفسها
  const rooms = useMemo(() => {
    const seen = new Set();
    const list = [];
    for (const zone of zones) {
      const name = zone?.name || zone?.nameAr;
      if (!name) continue;
      const id = zone.id || zone.legacyId || name;
      if (seen.has(id)) continue;
      seen.add(id);
      list.push({ id, name, type: ROOM_TYPE_LABELS[zone.type] || null });
    }
    return list;
  }, [zones]);

  // تمرير القائمة وحدها لإظهار الصف المختار (لا يحرّك الصفحة)
  useEffect(() => {
    const ul = listRef.current;
    const row = selectedRoomId ? rowRefs.current.get(selectedRoomId) : null;
    if (!ul || !row) return;
    const ur = ul.getBoundingClientRect();
    const rr = row.getBoundingClientRect();
    if (rr.top < ur.top) ul.scrollTop -= ur.top - rr.top;
    else if (rr.bottom > ur.bottom) ul.scrollTop += rr.bottom - ur.bottom;
  }, [selectedRoomId]);

  const zoomPct = view && fit ? Math.round((fit.w / view.w) * 100) : 100;
  const canZoomIn = Boolean(view && fit && view.w > fit.w / MAP_MAX_ZOOM + 0.001);
  const canZoomOut = Boolean(view && fit && view.w < fit.w - 0.001);
  const canPan = canZoomOut;

  const fallbackVb = floorInfo?.viewBox || '0 0 3646 1390';
  const [fbX, fbY, fbW, fbH] = String(fallbackVb).split(' ').map(Number);
  const viewBoxAttr = view
    ? `${view.cx - view.w / 2} ${view.cy - view.h / 2} ${view.w} ${view.h}`
    : `${fbX * svgCoordScale} ${fbY * svgCoordScale} ${fbW * svgCoordScale} ${fbH * svgCoordScale}`;

  const btnClass = 'grid h-7 w-7 place-items-center rounded-lg border border-[var(--app-border)] bg-[var(--app-surface)] text-[var(--app-text)] shadow-xs transition-colors disabled:opacity-40 disabled:cursor-default cursor-pointer';

  return (
    <div className="space-y-3">
      {onBackToBuilding && (
        <div className="flex">
          <button
            onClick={onBackToBuilding}
            className="min-h-[40px] px-3.5 py-2 rounded-xl text-[11px] font-bold flex items-center gap-1.5 bg-[var(--app-surface)] border border-[var(--app-border)] text-[var(--app-text)] cursor-pointer active:scale-95 shadow-xs"
          >
            <ArrowRight size={14} />
            <span>طوابق المبنى</span>
          </button>
        </div>
      )}

      <div className="bg-[var(--app-surface)] rounded-2xl border border-[var(--app-border)] shadow-xs overflow-hidden">
        <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-[var(--app-border)]">
          <div className="min-w-0">
            <div className="truncate text-[11px] font-bold text-[var(--app-text)]">
              {floorInfo?.name || 'الخريطة'}
            </div>
            <div className="truncate text-[10px] text-[var(--app-text-muted)]">{floorInfo?.building}</div>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <span className="w-9 text-center text-[10px] font-bold tabular-nums text-[var(--app-text-muted)]">{zoomPct}%</span>
            <button type="button" onClick={() => zoomAt(1 / MAP_BUTTON_STEP)} disabled={!canZoomOut} aria-label="تصغير المخطط" className={btnClass}>
              <ZoomOut size={13} />
            </button>
            <button type="button" onClick={() => zoomAt(MAP_BUTTON_STEP)} disabled={!canZoomIn} aria-label="تكبير المخطط" className={btnClass}>
              <ZoomIn size={13} />
            </button>
            <button type="button" onClick={() => setView(fit)} disabled={!canZoomOut} aria-label="إعادة ضبط العرض" className={btnClass}>
              <RotateCcw size={12} />
            </button>
          </div>
        </div>

        <div
          ref={frameRef}
          className="relative w-full overflow-hidden"
          style={{
            height: 'min(56vh, 460px)',
            touchAction: 'none',
            cursor: grabbing ? 'grabbing' : canPan ? 'grab' : 'default'
          }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={endPointer}
          onPointerCancel={endPointer}
          onLostPointerCapture={endPointer}
        >
          {svgContent ? (
            <svg
              viewBox={viewBoxAttr}
              preserveAspectRatio="xMidYMid meet"
              className="absolute inset-0 block h-full w-full select-none"
              role="img"
              aria-label={`مخطط ${floorInfo?.name || ''} - ${floorInfo?.building || ''}`}
            >
              <g
                ref={layerRef}
                id="base-architectural-blueprint"
                data-zoom={zoomPct > 160 ? 'detail' : 'fit'}
                className={svgCoordScale !== 1 ? 'scaled-blueprint' : undefined}
                transform={svgCoordScale !== 1 ? `matrix(${svgCoordScale},0,0,${svgCoordScale},0,0)` : undefined}
                dangerouslySetInnerHTML={{ __html: svgContent }}
              />

              {labels.length > 0 && (
                <g aria-hidden="true" style={{ pointerEvents: 'none' }}>
                  {labels.map((label) => (
                    <text
                      key={label.id}
                      className="room-label"
                      x={label.x}
                      y={label.y}
                      textAnchor="middle"
                      dominantBaseline="central"
                      style={{
                        fontFamily: 'system-ui, -apple-system, "Segoe UI", "Noto Sans Arabic", Cairo, Tajawal, sans-serif',
                        fontSize: `${label.fontUnits}px`,
                        fontWeight: 700,
                        fill: 'var(--app-text)',
                        stroke: 'var(--app-surface)',
                        strokeWidth: label.halo,
                        paintOrder: 'stroke',
                        direction: 'rtl'
                      }}
                    >
                      {label.name}
                    </text>
                  ))}
                </g>
              )}

              {selectedRoom && selectedRoom.cx !== null && (
                <g
                  className="room-selection"
                  data-room-id={selectedRoom.id}
                  data-center="metadata"
                  data-boundary={selectedRoom.poly ? 'verified' : selectedRoom.estimated ? 'estimated-not-drawn' : 'none'}
                  style={{ pointerEvents: 'none' }}
                >
                  {selectedRoom.poly && (
                    <polygon
                      className="room-highlight"
                      points={selectedRoom.poly.map((p) => `${p[0]},${p[1]}`).join(' ')}
                      fill="var(--brand-muted-lavender)"
                      fillOpacity={0.22}
                      stroke="var(--brand-muted-lavender)"
                      strokeOpacity={0.9}
                      strokeWidth={1.5 * (view && frame.w ? view.w / frame.w : 1)}
                      strokeLinejoin="round"
                    />
                  )}
                  <circle
                    className="room-marker-halo"
                    cx={selectedRoom.cx}
                    cy={selectedRoom.cy}
                    r={11 * (view && frame.w ? view.w / frame.w : 1)}
                    fill="var(--brand-muted-lavender)"
                    fillOpacity={0.18}
                  />
                  <circle
                    className="room-marker"
                    cx={selectedRoom.cx}
                    cy={selectedRoom.cy}
                    r={4.5 * (view && frame.w ? view.w / frame.w : 1)}
                    fill="var(--brand-muted-lavender)"
                    stroke="var(--app-surface)"
                    strokeWidth={1.5 * (view && frame.w ? view.w / frame.w : 1)}
                  />
                </g>
              )}
            </svg>
          ) : svgUrl ? (
            <img
              src={svgUrl}
              alt={`مخطط ${floorInfo?.name || ''}`}
              className="pointer-events-none absolute inset-0 h-full w-full select-none object-contain"
              draggable={false}
            />
          ) : (
            <div className="grid h-full place-items-center p-6 text-center text-[11px] text-[var(--app-text-muted)]">
              لا يوجد مخطط لهذا الدور.
            </div>
          )}

          {svgContent && !canPan && (
            <div className="pointer-events-none absolute inset-x-0 bottom-2 flex justify-center">
              <span className="rounded-lg border border-[var(--app-border)] bg-[var(--app-surface)] px-2 py-1 text-[10px] text-[var(--app-text-muted)] shadow-xs">
                قرّب بإصبعين أو بزر + للتكبير
              </span>
            </div>
          )}

          {selectedRoomId &&
            selectedRoom &&
            selectedRoom.cx !== null &&
            view &&
            content &&
            !markerVisible && (
              <button
                type="button"
                onClick={panToSelectedRoom}
                className="absolute bottom-3 right-3 z-10 flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-[var(--app-border)] bg-[var(--app-surface)] text-[10px] font-bold text-[var(--app-text)] shadow-xs transition-colors cursor-pointer active:scale-95"
                aria-label="إظهار القاعة على الخريطة"
                title="إظهار القاعة على الخريطة"
              >
                <Move size={11} />
                <span>إظهار القاعة على الخريطة</span>
              </button>
            )}
        </div>
      </div>

      {/* قائمة القاعات والمرافق: تتيح قراءة كل الأسماء حتى لو لم يظهر الاسم على المخطط */}
      {rooms.length > 0 && (
        <div className="bg-[var(--app-surface)] rounded-2xl border border-[var(--app-border)] shadow-xs overflow-hidden">
          <div className="flex items-center justify-between gap-2 border-b border-[var(--app-border)] px-3 py-2">
            <span className="flex items-center gap-1.5 text-[11px] font-bold text-[var(--app-text)]">
              <Building size={13} className="text-[var(--brand-muted-lavender)]" />
              <span>قاعات ومرافق {floorInfo?.name || ''}</span>
            </span>
            <span className="shrink-0 text-[10px] text-[var(--app-text-muted)]">{rooms.length}</span>
          </div>
          <ul
            ref={listRef}
            className="max-h-[40vh] overflow-y-auto overscroll-contain divide-y divide-[var(--app-border)]"
            style={{ touchAction: 'pan-y' }}
          >
            {rooms.map((room) => {
              const isSelected = room.id === selectedRoomId;
              return (
                <li
                  key={room.id}
                  ref={(el) => {
                    if (el) rowRefs.current.set(room.id, el);
                    else rowRefs.current.delete(room.id);
                  }}
                >
                  <button
                    type="button"
                    onClick={() => toggleRoom(room.id)}
                    aria-pressed={isSelected}
                    className={`flex min-h-[40px] w-full items-start justify-between gap-2 border-s-[3px] px-3 py-2 text-right transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-[var(--brand-muted-lavender)] bg-[var(--app-surface-muted)]'
                        : 'border-transparent hover:bg-[var(--app-surface-muted)]'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-1.5">
                      <MapPin
                        size={12}
                        className={`shrink-0 ${isSelected ? 'text-[var(--brand-muted-lavender)]' : 'opacity-0'}`}
                      />
                      <span className={`text-[11px] leading-snug text-[var(--app-text)] ${isSelected ? 'font-extrabold' : 'font-bold'}`}>
                        {room.name}
                      </span>
                    </span>
                    {room.type && (
                      <span className="shrink-0 rounded-md bg-[var(--app-surface-muted)] px-1.5 py-0.5 text-[10px] text-[var(--app-text-muted)]">
                        {room.type}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

const STATIC_MAPS = false;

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
 const roomStripRef = useRef(null);
 // ابدأ من بداية القائمة (يمين RTL) عند تغيير الدور فقط، دون قفز مع كل تحديد
 useLayoutEffect(() => {
   const el = roomStripRef.current;
   if (el) el.scrollLeft = el.scrollWidth;
 }, [selectedFloor]);
 const baseRef = useRef(null);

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
    // لا تأكيد بدون تطابق صريح للرقم (غياب الرقم في أحد الطرفين لا يُعد تطابقاً)
    const numberMatches = expectedNumber === actualNumber;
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


   // بعض المخططات (المبنى الرئيسي) مرسومة بمقياس 1:50 داخل الـ viewBox — نطبّق نفس المقياس
 // على طبقة المخطط الأساسية حتى تنطبق تمامًا على مضلعات القاعات وخطوط المسار
 const svgCoordScale = currentFloorInfo?.svgCoordScale || 1;

 // حدود الرسم الفعلية لا حدود ورقة الـCAD: viewBox الطابق يقتطع أجزاء من الرسم
 // (المبنى الرئيسي يقتطع ~157 وحدة يسارًا) فنقيس bbox طبقة المخطط بعد تحميلها ونستخدمه كإطار.
 // القياس لا يغيّر الهندسة — يغيّر الإطار المعروض فقط.
 const [drawingBox, setDrawingBox] = useState(null);
 // نافذة المخطط المرئية فعليًا بعد التكبير/التحريك (بوحدات المرحلة) — تُقاس بعد commit
 const [visibleStage, setVisibleStage] = useState(null);
 useLayoutEffect(() => {
   if (!inlineSvgContent) {
     setDrawingBox(null);
     return undefined;
   }
   const g = baseRef.current;
   if (!g) return undefined;
   const measure = () => {
     try {
       const bb = g.getBBox();
       if (!bb || !bb.width || !bb.height) return;
       const pad = Math.max(bb.width, bb.height) * 0.012;
       const next = {
         x: bb.x * svgCoordScale - pad * svgCoordScale,
         y: bb.y * svgCoordScale - pad * svgCoordScale,
         w: bb.width * svgCoordScale + pad * 2 * svgCoordScale,
         h: bb.height * svgCoordScale + pad * 2 * svgCoordScale
       };
       setDrawingBox((prev) => (
         prev && Math.abs(prev.x - next.x) < 0.5 && Math.abs(prev.y - next.y) < 0.5 &&
         Math.abs(prev.w - next.w) < 0.5 && Math.abs(prev.h - next.h) < 0.5
           ? prev
           : next
       ));
     } catch (err) {
       // getBBox يفشل لو الطبقة غير مرسومة بعد — نستخدم viewBox الاحتياطي
     }
   };
   measure();
   const timer = setTimeout(measure, 150);
   return () => clearTimeout(timer);
 }, [inlineSvgContent, svgCoordScale, selectedFloor]);

 // التحقق من أبعاد viewBox للطابق (احتياطي قبل قياس الرسم)
 const viewBox = currentFloorInfo?.viewBox || '0 0 3646 1390';
 const [vbX, vbY, vbW, vbH] = viewBox.split(' ').map(Number);

 // نظام إحداثيات المرحلة: إحداثيات CAD (المستخدمة في مناطق القاعات ونقاط الملاحة)
 // بعض مناطق الملحق (الدور 3 و4) تقع خارج الرسم المعماري — نوسّع الإطار ليشملها حتى تظهر
 // (التظليل الأحمر)، دون تعديل الرسم أو هندسة المناطق. إن كانت كل المناطق داخل الرسم فالإطار لا يتغير.
 const zoneExtent = useMemo(() => {
   let minX = Infinity; let minY = Infinity; let maxX = -Infinity; let maxY = -Infinity;
   const take = (x, y) => {
     if (!Number.isFinite(x) || !Number.isFinite(y)) return;
     minX = Math.min(minX, x); minY = Math.min(minY, y);
     maxX = Math.max(maxX, x); maxY = Math.max(maxY, y);
   };
   for (const z of interactiveZones) {
     String(z.points || '').trim().split(/\s+/).forEach((p) => {
       const [x, y] = p.split(',').map(Number);
       if (p.includes(',')) take(x, y);
     });
     if (z.center) take(Number(z.center.x), Number(z.center.y));
   }
   if (!Number.isFinite(minX)) return null;
   return { minX, minY, maxX, maxY, pad: Math.max(maxX - minX, maxY - minY) * 0.012 };
 }, [interactiveZones]);
 const baseX = drawingBox ? drawingBox.x : vbX * svgCoordScale;
 const baseY = drawingBox ? drawingBox.y : vbY * svgCoordScale;
 const baseW = drawingBox ? drawingBox.w : vbW * svgCoordScale;
 const baseH = drawingBox ? drawingBox.h : vbH * svgCoordScale;
 const stageX = zoneExtent && zoneExtent.minX < baseX ? zoneExtent.minX - zoneExtent.pad : baseX;
 const stageY = zoneExtent && zoneExtent.minY < baseY ? zoneExtent.minY - zoneExtent.pad : baseY;
 const stageW = (zoneExtent && zoneExtent.maxX > baseX + baseW ? zoneExtent.maxX + zoneExtent.pad : baseX + baseW) - stageX;
 const stageH = (zoneExtent && zoneExtent.maxY > baseY + baseH ? zoneExtent.maxY + zoneExtent.pad : baseY + baseH) - stageY;
 const stageViewBox = `${stageX} ${stageY} ${stageW} ${stageH}`;

 // قياس النافذة المرئية: لازم بعد تعريف إحداثيات المرحلة (deps تُقيّم وقت الرندر)
 useLayoutEffect(() => {
   const svg = svgRef.current;
   const box = containerRef.current;
   if (!svg || !box || !stageW) return undefined;
   const measure = () => {
     const sr = svg.getBoundingClientRect();
     const cr = box.getBoundingClientRect();
     if (!sr.width || !sr.height) return;
     const k = stageW / sr.width;
     const next = {
       x1: stageX + (Math.max(sr.left, cr.left) - sr.left) * k,
       x2: stageX + (Math.min(sr.right, cr.right) - sr.left) * k,
       y1: stageY + (Math.max(sr.top, cr.top) - sr.top) * k,
       y2: stageY + (Math.min(sr.bottom, cr.bottom) - sr.top) * k
     };
     setVisibleStage((prev) => (
       prev && Math.abs(prev.x1 - next.x1) < 0.5 && Math.abs(prev.x2 - next.x2) < 0.5 &&
       Math.abs(prev.y1 - next.y1) < 0.5 && Math.abs(prev.y2 - next.y2) < 0.5
         ? prev
         : next
     ));
   };
   measure();
   // التكبير متحرك (transition 75ms) — نعيد القياس بعد ما يثبت التحويل
   const timer = setTimeout(measure, 180);
   box.addEventListener('transitionend', measure);
   return () => {
     clearTimeout(timer);
     box.removeEventListener('transitionend', measure);
   };
 }, [scale, position.x, position.y, stageX, stageY, stageW, stageH, selectedFloor]);

 // ── قياس كثافة البكسل للخريطة (بكسل شاشة لكل وحدة مرحلة) ──
 // نحتاجه لكتابة أسماء القاعات بحجم قابل للقراءة فعلًا على الهاتف.
 // نص CAD الأصلي ≈ 1–3 بكسل عند العرض الكامل، فيبقى مخفيًا حتى التكبير.
 const [pxPerStageUnit, setPxPerStageUnit] = useState(0);
 useEffect(() => {
   const el = svgRef.current;
   if (!el) return undefined;
   const measure = () => {
     const rect = el.getBoundingClientRect();
     // getBoundingClientRect يضم تكبير العنصر الأب — نقسمه لنحصل على كثافة الرسم نفسها
     const k = rect.width > 0 ? rect.width / (stageW * (scale || 1)) : 0;
     setPxPerStageUnit((prev) => (Math.abs(prev - k) > 0.0005 ? k : prev));
   };
   measure();
   const timer = setTimeout(measure, 150);
   window.addEventListener('resize', measure);
   return () => {
     clearTimeout(timer);
     window.removeEventListener('resize', measure);
   };
 }, [stageW, selectedFloor, scale]);

 const isEstimatedZone = (z) => z?.wallExtractionMethod === 'edrawmax_wall_bounds';
 const estimatedZoneCount = useMemo(() => interactiveZones.filter(isEstimatedZone).length, [interactiveZones]);
   const activeZoneIsEstimated = isEstimatedZone(activeZone);

  // اسم عقدة الباب في نهاية المسار (بعض العقد اسمها يبدأ بـ"باب" أصلًا، فلا نكررها)
  const routeDoorLabel = useMemo(() => {
    const door = routeToActive?.nodes?.[routeToActive.nodes.length - 1];
    if (door?.labelAr) return door.labelAr;
    return activeZone?.name ? `باب ${activeZone.name}` : null;
  }, [routeToActive, activeZone]);

 // أسماء القاعات بحجم ثابت على الشاشة، داخل إطار الرسم فقط، وبإزاحة رأسية محدودة
 // (سطرين كحد أقصى) عن مركز القاعة. لو مفيش مكان بدون تراكب، ما يُرسمش الاسم
 // ويفضل متاحًا كشريحة قاعة تحت المخطط — فالاسم لا يخرج عن المخطط ولا يغطي اسمًا آخر.
 const zoneLabelLayout = useMemo(() => {
   if (!pxPerStageUnit) return [];
   const unitsPerPx = 1 / (pxPerStageUnit * scale);
   const boxes = [];
   const placed = [];

   const zoneRect = (zone) => {
     if (zone.bounds && zone.bounds.width > 0 && zone.bounds.height > 0) return zone.bounds;
     if (!zone.points) return null;
     const nums = String(zone.points).trim().split(/\s+/).map((p) => p.split(',').map(Number));
     if (!nums.length) return null;
     const xs = nums.map((p) => p[0]).filter(Number.isFinite);
     const ys = nums.map((p) => p[1]).filter(Number.isFinite);
     if (!xs.length || !ys.length) return null;
     const x = Math.min(...xs), y = Math.min(...ys);
     return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
   };

   // قياس العرض الفعلي للنص بدل التقدير التقريبي (الحروف العربية أوسع من المتوسط اللاتيني)
   const svgEl = svgRef.current;
   let measurer = null;
   const measureWidth = (name, fontUnits) => {
     if (!svgEl) return name.length * fontUnits * 0.56;
     if (!measurer) {
       measurer = document.createElementNS('http://www.w3.org/2000/svg', 'text');
       // نفس خط الأسماء المرسومة بالظبط — أي اختلاف في المقياس يخلي حساب التراكب غلط
       measurer.setAttribute('font-family', 'Tajawal, Cairo, system-ui, sans-serif');
       measurer.setAttribute('font-weight', '700');
       measurer.setAttribute('visibility', 'hidden');
       svgEl.appendChild(measurer);
     }
     measurer.setAttribute('font-size', String(fontUnits));
     measurer.textContent = name;
     const len = measurer.getComputedTextLength();
     return len > 0 ? len : name.length * fontUnits * 0.56;
   };

   // حدود المخطط المعروض فعليًا على الشاشة: إطار الرسم ∩ نافذة الخريطة بعد التكبير/التحريك.
   // أي اسم مش داخل الحدود دي بالكامل ما يُرسمش، فلا يظهر نص مقصوص عند حواف الخريطة.
   const edge = 3 * unitsPerPx;
   let minX = stageX + edge;
   let maxX = stageX + stageW - edge;
   let minY = stageY + edge;
   let maxY = stageY + stageH - edge;
   if (visibleStage) {
     minX = Math.max(minX, visibleStage.x1 + edge);
     maxX = Math.min(maxX, visibleStage.x2 - edge);
     minY = Math.max(minY, visibleStage.y1 + edge);
     maxY = Math.min(maxY, visibleStage.y2 - edge);
   }
   try {
     [...interactiveZones]
       .sort((a, b) => ((b.bounds?.width || 0) * (b.bounds?.height || 0)) - ((a.bounds?.width || 0) * (a.bounds?.height || 0)))
       .forEach((zone) => {
         const name = zone.name || zone.nameAr;
         if (!name || !zone.center) return;
         const rect = zoneRect(zone);
         if (!rect) return;

         const fontPx = 10.5;
         const fontUnits = fontPx * unitsPerPx;
         const textW = measureWidth(name, fontUnits);
         const textH = fontUnits * 1.35;
         const padUnits = 3 * unitsPerPx;
         const w = textW + padUnits * 2;
         const h = textH + padUnits * 1.4;

         // الاسم يُرسم داخل مستطيل القاعة نفسها وبهامش، ولا يُعرض إن لم يتسع (بدل أن يعبر الجدران والممرات)
         const innerX = rect.x + padUnits;
         const innerY = rect.y + padUnits;
         const innerW = rect.width - padUnits * 2;
         const innerH = rect.height - padUnits * 2;
         if (w > innerW || h > innerH) return;

         // متمركز على القاعة، ومثبّت داخل حدودها
         const x = Math.min(Math.max(zone.center.x - w / 2, innerX), innerX + innerW - w);
         const rawY = Math.min(Math.max(zone.center.y - h / 2, innerY), innerY + innerH - h);
         if (x < minX || x + w > maxX || rawY < minY || rawY + h > maxY) return;
         const hits = boxes.some((o) => x < o.x + o.w && x + w > o.x && rawY < o.y + o.h && rawY + h > o.y);
         if (hits) return;
         const spot = { x, y: rawY };
         boxes.push({ x: spot.x, y: spot.y, w, h });
         placed.push({
           id: zone.id,
           name,
           x: spot.x,
           y: spot.y,
           w,
           h,
           textW,
           fontPx,
           estimated: isEstimatedZone(zone)
         });
       });
   } finally {
     if (measurer && measurer.parentNode) measurer.parentNode.removeChild(measurer);
   }
   return placed;
 }, [interactiveZones, pxPerStageUnit, scale, stageX, stageY, stageW, stageH, visibleStage]);

  // ————— المرحلة 1: نافذة المخطط التفاعلية الجديدة —————
  if (!STATIC_MAPS) {
    return (
      <MapViewport
        floorInfo={currentFloorInfo}
        svgContent={inlineSvgContent}
        svgUrl={currentFloorInfo?.svgUrl}
        svgCoordScale={svgCoordScale}
        onBackToBuilding={onBackToBuilding}
        zones={interactiveZones}
      />
    );
  }

  // ————— وضع المخططات الساكنة —————
  if (STATIC_MAPS) {
    const staticViewBox = `${vbX * svgCoordScale} ${vbY * svgCoordScale} ${vbW * svgCoordScale} ${vbH * svgCoordScale}`;
    return (
      <div className="space-y-3">
        {onBackToBuilding && (
          <div className="flex">
            <button
              onClick={onBackToBuilding}
              className="min-h-[40px] px-3.5 py-2 rounded-xl text-[11px] font-bold flex items-center gap-1.5 bg-[var(--app-surface)] border border-[var(--app-border)] text-[var(--app-text)] cursor-pointer active:scale-95 shadow-xs"
            >
              <ArrowRight size={14} />
              <span>طوابق المبنى</span>
            </button>
          </div>
        )}

        <div className="bg-[var(--app-surface)] rounded-2xl border border-[var(--app-border)] shadow-xs overflow-hidden">
          {currentFloorInfo?.hasArchitecturalSvg && currentFloorInfo?.svgUrl ? (
            inlineSvgContent ? (
              <svg
                viewBox={staticViewBox}
                preserveAspectRatio="xMidYMid meet"
                className="block w-full h-auto select-none"
                role="img"
                aria-label={`مخطط ${currentFloorInfo?.name || ''} - ${currentFloorInfo?.building || ''}`}
              >
                <g
                  id="base-architectural-blueprint"
                  data-zoom="fit"
                  className={svgCoordScale !== 1 ? 'scaled-blueprint' : undefined}
                  transform={svgCoordScale !== 1 ? `matrix(${svgCoordScale},0,0,${svgCoordScale},0,0)` : undefined}
                  dangerouslySetInnerHTML={{ __html: inlineSvgContent }}
                />
              </svg>
            ) : (
              <img
                src={currentFloorInfo.svgUrl}
                alt={`مخطط ${currentFloorInfo?.name || ''}`}
                className="block w-full h-auto select-none"
                draggable={false}
              />
            )
          ) : (
            <div className="p-6 text-center text-[11px] text-[var(--app-text-muted)]">
              لا يوجد مخطط لهذا الدور.
            </div>
          )}
        </div>
      </div>
    );
  }

  // ————— المرحلة 2: الدور الذي له بيانات خريطة جديدة يُعرض بمحرك MapCanvas —————
  const newFloorMap = getFloorMap(currentFloorInfo?.dbId);
  if (newFloorMap) {
    return (
      <FloorMapScreen
        floorInfo={currentFloorInfo}
        map={newFloorMap}
        selectedLocationId={selectedLocationId}
        onSelectLocation={onSelectLocation}
        onClearSelection={onClearSelection}
        onBackToBuilding={onBackToBuilding}
        onSetActiveNavPath={onSetActiveNavPath}
        onSwitchToSchedule={onSwitchToSchedule}
        activeNavPath={activeNavPath}
        schedule={schedule}
        getLiveSessionInRoom={getLiveSessionInRoom}
        locationFix={locationFix}
      />
    );
  }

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
            <span>{interactiveZones.length > 0
              ? `${interactiveZones.length} قاعة ومرفق${estimatedZoneCount === 0
                ? ' • حدود معتمدة هندسيًا'
                : estimatedZoneCount === interactiveZones.length
                  ? ' • كل الحدود تقديرية'
                  : ` • ${estimatedZoneCount} بحدود تقديرية`}`
              : visibleLocations.length > 0 ? `${visibleLocations.length} قاعة ومرفق` : 'بيانات القاعات قيد الربط (المرحلة 4)'}</span>
          </p>
        </div>

        {/* شارة حالة الحدود: لا نقول «معتمد» لو أي منطقة حدودها تقديرية */}
        {estimatedZoneCount === 0 ? (
          <div className="flex items-center gap-1.5 bg-[#B8D6C3]/20 text-[#244b33] dark:text-[#B8D6C3] px-3 py-1.5 rounded-xl text-[11px] font-bold border border-[#B8D6C3]/40 shrink-0">
            <ShieldCheck size={14} className="text-[var(--brand-sage-green)]" />
            <span>حدود معتمدة هندسيًا</span>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 bg-[#F4DDA0]/25 text-[#634c11] dark:text-[#F4DDA0] px-3 py-1.5 rounded-xl text-[11px] font-bold border border-[#F4DDA0]/40 shrink-0">
            <Info size={14} />
            <span>حدود تقديرية</span>
          </div>
        )}
      </div>

      {/* Map Canvas Area */}
      {currentFloorInfo?.hasArchitecturalSvg && currentFloorInfo?.svgUrl ? (
        <div className="bg-[var(--app-surface)] rounded-2xl border border-[var(--app-border)] shadow-xs relative overflow-hidden transition-colors">
          {/* شريط التكبير والشارات — خارج مساحة المخطط، فلا يغطي أسماء القاعات */}
          <div
            id="map-zoom-bar"
            className="flex items-center justify-between gap-2 px-3 py-2 border-b border-[var(--app-border)] bg-[var(--app-surface)]"
          >
            <div className="flex items-center gap-1">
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
              <span className="min-w-[44px] text-center text-[11px] font-mono font-bold text-[var(--app-text)]">
                {Math.round(scale * 100)}%
              </span>
              <button
                onClick={handleZoomIn}
                className="w-10 h-10 rounded-xl hover:bg-[var(--app-surface-muted)] text-[var(--app-text)] flex items-center justify-center transition-colors active:scale-95 cursor-pointer"
                title="تكبير"
                aria-label="تكبير"
              >
                <ZoomIn size={18} />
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
            <div className="flex items-center gap-1.5 flex-wrap justify-end">
              {locationStatus === 'active' && locationFix && (
                <div className="bg-green-500/15 text-green-700 dark:text-green-300 border border-green-500/40 px-2.5 py-1 rounded-xl text-[10px] font-bold shadow-xs flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                  <span>موقع حي ±{Math.round(locationFix.accuracy)}م</span>
                </div>
              )}
              {floorZones.length > 0 && (
                <div className="bg-[var(--brand-muted-lavender)] text-[var(--app-primary-text)] px-2.5 py-1 rounded-xl text-[10px] font-bold shadow-xs flex items-center gap-1">
                  <CheckCircle2 size={12} />
                  <span>{estimatedZoneCount > 0 ? 'أسماء تفاعلية' : 'تفاعلي مباشر'}</span>
                </div>
              )}
            </div>
          </div>

          {/* Active Navigation Route Indicator — داخل التدفق، خارج المخطط */}
          {activeNavPath && (
            <div className="m-3 bg-[var(--app-surface)]/95 backdrop-blur-md p-3 rounded-2xl border border-[var(--brand-soft-lilac)] shadow-xl flex items-center justify-between gap-3">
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
                {/* 0. خلفية المخطط: تغطي حدود الرسم كاملة، فالإطار الجديد أوسع من ورقة الـCAD */}
                <rect x={stageX} y={stageY} width={stageW} height={stageH} style={{ fill: 'var(--app-surface)' }} />

                {/* 1. Base Blueprint Layer: Inline SVG ensures 100% native font rendering of Cairo/Tajawal */}
                {inlineSvgContent ? (
                  <g
                    ref={baseRef}
                    id="base-architectural-blueprint"
                    data-zoom={scale > 1.6 ? 'detail' : 'fit'}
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

                    // الوجهة النهائية للمسار الملاحي النشط تُبرز بالأحمر الصريح
                    const isNavDestination = !!activeNavPath && (
                      activeNavPath.destinationRoomId === zone.id ||
                      activeNavPath.destinationRoomId === zone.legacyId ||
                      activeNavPath.nodes[activeNavPath.nodes.length - 1]?.roomId === zone.id
                    );

                    // سماكات الخطوط بوحدات المرحلة (العرض 6562 وحدة = 89 م) — أي ~73 وحدة/متر
                    let fillColor = 'rgba(0, 0, 0, 0.001)';
                    let strokeColor = 'transparent';
                    let strokeWidth = 14;
                    let strokeDasharray = 'none';

                    if (isNavDestination) {
                      // الوجهة الحالية: أخضر التحديد (الأحمر محجوز لحالة القاعة المشغولة)
                      fillColor = 'rgba(79, 107, 87, 0.22)';
                      strokeColor = '#4F6B57';
                      strokeWidth = 30;
                    } else if (isSelected) {
                      fillColor = 'rgba(220, 38, 38, 0.20)';
                      strokeColor = '#dc2626';
                      strokeWidth = 26;
                      strokeDasharray = 'none';
                    } else if (isHovered) {
                      fillColor = 'rgba(79, 107, 87, 0.12)';
                      strokeColor = '#4F6B57';
                      strokeWidth = 20;
                      strokeDasharray = '30,16';
                    } else if (zone.type === 'stairs') {
                      strokeColor = 'rgba(184, 214, 195, 0.7)';
                      strokeWidth = 12;
                    }

                    // مناطق مولّدة من مقاسات خطة قديمة (ليست جدران CAD):
                    // مستطيلها لا يطابق الجدران، فلا نرسمه كحدود غرفة — علامة مركز فقط
                    const zoneIsEstimated = isEstimatedZone(zone);
                    if (zoneIsEstimated) {
                      fillColor = 'rgba(0, 0, 0, 0.001)';
                      strokeColor = 'transparent';
                      strokeWidth = 0;
                      strokeDasharray = 'none';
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
                            scale={4}
                          />
                        )}

                        {/* مؤشر مرئي إضافي للمكان المختار */}
                        {zoneIsEstimated && isHovered && !isSelected && zone.center && (
                          <circle
                            cx={zone.center.x}
                            cy={zone.center.y}
                            r="70"
                            fill="none"
                            stroke="#4F6B57"
                            strokeWidth="20"
                          />
                        )}

                        {isSelected && zone.center && (
                          <g transform={`translate(${zone.center.x}, ${zone.center.y})`}>
                            <circle
                              r="150"
                              fill="#ef4444"
                              opacity="0.25"
                              className="animate-ping"
                              style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
                            />
                            <circle
                              r="90"
                              fill="#dc2626"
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

                {/* 2b. طبقة أسماء القاعات: حجم ثابت على الشاشة + تفادي التراكب */}
                {zoneLabelLayout.length > 0 && (
                  <g id="zone-label-layer" pointerEvents="none">
                    {zoneLabelLayout.map((l) => (
                      <g key={l.id} opacity={l.estimated ? 0.96 : 1} style={{ pointerEvents: 'none' }}>
                        {/* شريحة الاسم: خلفية صريحة بدل هالة بيضاء تاكل خطوط المخطط */}
                        <rect
                          x={l.x}
                          y={l.y}
                          width={l.w}
                          height={l.h}
                          rx={3 / (pxPerStageUnit * scale)}
                          ry={3 / (pxPerStageUnit * scale)}
                          fill="var(--app-surface)"
                          stroke="var(--app-border)"
                          strokeWidth={0.7 / (pxPerStageUnit * scale)}
                          opacity="0.94"
                        />
                        <text
                          x={l.x + l.w / 2}
                          y={l.y + l.h / 2 + (l.fontPx / (pxPerStageUnit * scale)) * 0.35}
                          textAnchor="middle"
                          fontFamily="Tajawal, Cairo, system-ui, sans-serif"
                          fontSize={l.fontPx / (pxPerStageUnit * scale)}
                          fontWeight="700"
                          fill="var(--app-text)"
                        >
                          {l.name}
                        </text>
                      </g>
                    ))}
                  </g>
                )}

                {/* 3. Indoor Navigation Path Layer (مسار الملاحة المعماري النشط) */}
                {navPathOnThisFloor && activeNavPath.polylinePoints && (
                  <g id="architectural-navigation-path-layer" pointerEvents="none">
                    {/* هالة توهج للمسار */}
                    <polyline
                      points={activeNavPath.polylinePoints}
                      fill="none"
                      stroke="#4F6B57"
                      strokeWidth="16"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      opacity="0.25"
                    />
                    {/* مسار الحركة المتقطع الواضح */}
                    <polyline
                      points={activeNavPath.polylinePoints}
                      fill="none"
                      stroke="#3D5545"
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
                            <UserPuck x={0} y={0} color="#22c55e" scale={4} />
                          </g>
                        );
                      }
                      if (isEnd) {
                        return (
                          <g key={node.id} transform={`translate(${node.x}, ${node.y})`}>
                            <DestinationPin x={0} y={0} scale={4} />
                          </g>
                        );
                      }
                      return (
                        <circle
                          key={node.id}
                          cx={node.x}
                          cy={node.y}
                          r="5"
                          fill="#4F6B57"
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
                      scale={4}
                      color="#22c55e"
                      label="موقعك الآن"
                    />
                  </g>
                )}
              </svg>
            </div>
          </div>

          {/* تنبيه صريح: حدود القاعات على هذا الدور تقديرية ولا تُرسم كجدران */}
          {estimatedZoneCount > 0 && (
            <div className="px-3.5 py-2 border-t border-[var(--app-border)] bg-[var(--app-surface-muted)] text-[10px] leading-relaxed text-[var(--app-text-muted)] flex items-start gap-1.5">
              <Info size={12} className="shrink-0 mt-0.5" />
              <span>
                أسماء القاعات ({estimatedZoneCount}) موضوعة على مراكز تقديرية من مقاسات خطة قديمة. لا تُرسم لها حدود جدران، لأنها غير معتمدة معماريًا.
              </span>
            </div>
          )}

          {/* Fast Navigation Room Carousel (Touch targets >= 44px) */}
          <div className="p-3.5 border-t border-[var(--app-border)] bg-[var(--app-surface-muted)]">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-bold text-[var(--app-text)] flex items-center gap-1.5">
                <MapPin size={14} className="text-[var(--brand-muted-lavender)]" />
                <span>قاعات ومرافق {currentFloorInfo.name}:</span>
              </span>
              <span className="text-[10px] text-[var(--app-text-muted)] font-medium">اختر لتظليل موقعها بالمخطط</span>
            </div>

            {/* سكرول أفقي LTR لضمان التمرير لليمين في WebView القديم؛ الترتيب داخلي RTL */}
            <div ref={roomStripRef} dir="ltr" className="overflow-x-auto pb-1" style={{ touchAction: 'pan-x' }}>
            <div dir="rtl" className="flex gap-2 w-max">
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

      {/* قاعة من الجدول غير مرسومة/غير معروضة على هذا الطابق: لا نعرض تأكيداً */}
      {focusContext && !(activeZone && activeLocation) && (
        <div className="p-3 rounded-xl border bg-[var(--app-surface-muted)] border-[var(--app-border)] text-[var(--app-text)] flex items-start gap-2 text-[11px] leading-relaxed">
          <Info size={15} className="shrink-0 mt-0.5" />
          <div className="min-w-0">
            <div className="font-extrabold">لم يتم تأكيد الموقع على الخريطة</div>
            <div className="mt-0.5">القاعة «{focusContext.expectedName}» غير مرسومة على هذا الطابق — راجع الجدول.</div>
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
              {activeZoneIsEstimated && (
                <span className="text-[10px] font-bold px-2.5 py-1 rounded-xl bg-[#F4DDA0]/25 text-[#634c11] dark:text-[#F4DDA0] border border-[#F4DDA0]/40 flex items-center gap-1 shrink-0">
                  <Info size={12} />
                  <span>حدود تقديرية</span>
                </span>
              )}
              {activeLocation.verificationStatus === 'verified' && !activeZoneIsEstimated && (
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
                                             <span>{Math.round(routeToActive.totalDistance)} وحدة هندسية حتى {routeDoorLabel}</span>
                    </div>
                  )}

                  {focusVerification && (
                    <div
                      className={`p-3 rounded-xl border flex items-start gap-2 text-[11px] leading-relaxed ${
                        focusVerification.ok
                          ? 'bg-[#B8D6C3]/20 border-[#B8D6C3]/50 text-[#1f4a33] dark:text-[#c7e5d2]'
                          : 'bg-[var(--app-surface-muted)] border-[var(--app-border)] text-[var(--app-text)]'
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
                            : 'لم يتم تأكيد الموقع: اسم القاعة أو رقمها لا يطابق الجدول'}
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