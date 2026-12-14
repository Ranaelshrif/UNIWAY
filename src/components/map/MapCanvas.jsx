/**
 * MapCanvas — محرك عرض الخريطة (vector) الموحّد
 *
 * المبدأ: المخطط SVG يُعرض كطبقة أساس، فوقه مضلعات القاعات من بيانات JSON.
 * كل التحويلات تُحسب في إحداثيات المخطط ثم تُسقط على الشاشة، فالخطوط تبقى حادة
 * والأسماء تُرسم HTML بحجم ثابت وتُختفي عند التراكب (LOD).
 *
 * الميزات: pan/zoom (ماوس + لمس + pinch)، wheel zoom at cursor، camera flyTo،
 * hover highlight، تحديد أحمر + تعتيم الباقي، وأسماء حسب التكبير.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Plus, Minus, RotateCcw } from 'lucide-react';

const MIN_Z = 1;
const MAX_Z = 6;
const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);

// قياس عرض النص بخط الصفحة الفعلي (canvas قد يستخدم خطًا بديلًا فيقل العرض)
const WIDTH_CACHE = new Map();
let measureEl = null;
function textWidth(text, fontPx) {
  const key = `${fontPx}|${text}`;
  if (WIDTH_CACHE.has(key)) return WIDTH_CACHE.get(key);
  if (!measureEl) {
    measureEl = document.createElement('span');
    measureEl.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;top:-9999px;left:-9999px;font-weight:700;font-family:Tajawal, Cairo, system-ui, sans-serif;';
    document.body.appendChild(measureEl);
  }
  measureEl.style.fontSize = `${fontPx}px`;
  measureEl.textContent = text;
  const w = measureEl.getBoundingClientRect().width || 0;
  WIDTH_CACHE.set(key, w);
  return w;
}

const PLAN_STYLE = `
  .uw-plan path, .uw-plan line, .uw-plan polyline, .uw-plan polygon,
  .uw-plan circle, .uw-plan ellipse, .uw-plan rect { vector-effect: non-scaling-stroke; }
  .uw-plan path, .uw-plan line, .uw-plan polyline, .uw-plan polygon, .uw-plan circle {
    stroke: #454B5A !important;
    stroke-width: 1.35px !important;
    stroke-linecap: round; stroke-linejoin: round;
  }
  .uw-plan path[fill]:not([fill="none"]):not([fill="transparent"]) { fill: none !important; }
  .uw-plan rect[fill="#ffffff"], .uw-plan rect[fill="#fff"], .uw-plan rect[fill="white"] {
    fill: transparent !important; stroke: none !important;
  }
  .uw-plan text, .uw-plan tspan { display: none; }
`;

function parsePoints(pts) {
  return String(pts).trim().split(/\s+/).map((p) => p.split(',').map(Number));
}

export default function MapCanvas({
  map,                 // { image, viewBox, rooms[] }
  selectedId = null,
  onSelect,
  onClear,
  busyRoomId = null,
  focus = null,        // { x, y, z, nonce } طلب تحريك الكاميرا
  initialView = null,  // { x, y, z } عرض ابتدائي (للمعاينة والاختبار)
  routePoints = null,  // "x,y x,y ..."
  userPoint = null,    // { x, y } موقع حي
  className = ''
}) {
  const boxRef = useRef(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [planSvg, setPlanSvg] = useState(null);
  const [hovered, setHovered] = useState(null);
  const [fontTick, setFontTick] = useState(0);

  // قياس عرض النص قبل تحميل الخط يعطي عرضًا أصغر — نعيد القياس بعد جاهزية الخطوط
  useEffect(() => {
    let dead = false;
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (dead) return;
        WIDTH_CACHE.clear();
        setFontTick((t) => t + 1);
      });
    }
    return () => { dead = true; };
  }, []);

  // إطار الرسم: viewBox المعلن ثم حدود المحتوى الفعلية (بعض الملفات تقتطع أجزاء)
  const declared = useMemo(() => {
    const v = String(map?.viewBox || '0 0 1 1').split(' ').map(Number);
    return { x: v[0], y: v[1], w: v[2], h: v[3] };
  }, [map?.viewBox]);
  const [stage, setStage] = useState(declared);
  const centeredRef = useRef(false);

  const [cam, setCam] = useState(() => (initialView
    ? { x: initialView.x, y: initialView.y, z: initialView.z }
    : { x: declared.x + declared.w / 2, y: declared.y + declared.h / 2, z: 1 }));
  const camRef = useRef(cam);
  camRef.current = cam;

  // قياس مساحة العرض
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return undefined;
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // تحميل المخطط مرة واحدة وتحويله لطبقة inline
  useEffect(() => {
    let dead = false;
    setPlanSvg(null);
    fetch(map.image)
      .then((r) => r.text())
      .then((text) => {
        if (dead) return;
        const inner = text
          .replace(/<\?xml[\s\S]*?\?>/g, '')
          .replace(/<!DOCTYPE[\s\S]*?>/g, '')
          .replace(/<!--[\s\S]*?-->/g, '')
          .replace(/<svg[^>]*>/, '')
          .replace(/<\/svg>\s*$/, '');
        setPlanSvg(inner);
      })
      .catch(() => { if (!dead) setPlanSvg(''); });
    return () => { dead = true; };
  }, [map.image]);

  const planGroupRef = useRef(null);
  useEffect(() => {
    if (!planSvg) return undefined;
    const id = requestAnimationFrame(() => {
      try {
        const bb = planGroupRef.current?.getBBox();
        if (!bb || !bb.width || !bb.height) return;
        // هامش يسمح بتوسيط القاعات الطرفية عند التكبير
        const padX = bb.width * 0.14;
        const padY = bb.height * 0.09;
        setStage({ x: bb.x - padX, y: bb.y - padY, w: bb.width + padX * 2, h: bb.height + padY * 2 });
      } catch (err) { /* getBBox غير متاح — نبقى على viewBox */ }
    });
    return () => cancelAnimationFrame(id);
  }, [planSvg]);

  // توسيط أول مرة بعد قياس الإطار
  useEffect(() => {
    if (centeredRef.current) return;
    centeredRef.current = true;
    setCam((c) => ({ ...c, x: stage.x + stage.w / 2, y: stage.y + stage.h / 2 }));
  }, [stage]);

  const k = size.w && size.h ? Math.min(size.w / stage.w, size.h / stage.h) : 0;

  const toScreen = useCallback((x, y, c = camRef.current, kk = k) => ({
    x: size.w / 2 + (x - c.x) * kk * c.z,
    y: size.h / 2 + (y - c.y) * kk * c.z
  }), [size.w, size.h, k]);

  // ————— قيود الكاميرا: لا تخرج عن المخطط —————
  const clampCam = useCallback((c) => {
    // نسمح بتوسيط أي قاعة حتى الطرفية: مركز الكاميرا يتحرك داخل المخطط نفسه
    const marginX = (stage.w / (2 * c.z)) * 0.35;
    const marginY = (stage.h / (2 * c.z)) * 0.35;
    return {
      z: c.z,
      x: clamp(c.x, stage.x + marginX, stage.x + stage.w - marginX),
      y: clamp(c.y, stage.y + marginY, stage.y + stage.h - marginY)
    };
  }, [stage]);

  // ————— تحريك ناعم للكاميرا —————
  const animRef = useRef(null);
  const flyTo = useCallback((target, ms = 420) => {
    if (animRef.current) cancelAnimationFrame(animRef.current);
    const from = camRef.current;
    const to = clampCam(target);
    // احترام تقليل الحركة (أيضًا يجعل لقطات الاختبار حتمية)
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setCam(to);
      return;
    }
    const t0 = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - t0) / ms);
      const e = easeOut(t);
      setCam({
        x: from.x + (to.x - from.x) * e,
        y: from.y + (to.y - from.y) * e,
        z: from.z + (to.z - from.z) * e
      });
      if (t < 1) animRef.current = requestAnimationFrame(step);
    };
    animRef.current = requestAnimationFrame(step);
  }, [clampCam]);

  useEffect(() => () => { if (animRef.current) cancelAnimationFrame(animRef.current); }, []);

  useEffect(() => {
    if (!focus || !focus.nonce || !k) return;
    flyTo({ x: focus.x, y: focus.y, z: focus.z });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus?.nonce, k]);

  // ————— إيماءات اللمس/الماوس —————
  const pointers = useRef(new Map());
  const dragRef = useRef(null);
  const pinchRef = useRef(null);

  const zoomAt = useCallback((factor, px, py) => {
    setCam((c) => {
      const z = clamp(c.z * factor, MIN_Z, MAX_Z);
      if (!k) return c;
      const sx = c.x + (px - size.w / 2) / (k * c.z);
      const sy = c.y + (py - size.h / 2) / (k * c.z);
      return clampCam({
        z,
        x: sx - (px - size.w / 2) / (k * z),
        y: sy - (py - size.h / 2) / (k * z)
      });
    });
  }, [size.w, size.h, k, clampCam]);

  const onPointerDown = (e) => {
    const el = boxRef.current;
    if (!el) return;
    el.setPointerCapture?.(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 1) {
      dragRef.current = { x: e.clientX, y: e.clientY, cam: camRef.current };
      pinchRef.current = null;
    } else if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinchRef.current = {
        dist: Math.hypot(a.x - b.x, a.y - b.y),
        cam: camRef.current,
        mx: (a.x + b.x) / 2,
        my: (a.y + b.y) / 2
      };
      dragRef.current = null;
    }
  };

  const onPointerMove = (e) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointers.current.size === 2 && pinchRef.current && k) {
      const [a, b] = [...pointers.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const p = pinchRef.current;
      const z = clamp(p.cam.z * (dist / Math.max(p.dist, 1)), MIN_Z, MAX_Z);
      const rect = boxRef.current.getBoundingClientRect();
      const mx = (a.x + b.x) / 2 - rect.left;
      const my = (a.y + b.y) / 2 - rect.top;
      const sx = p.cam.x + (mx - size.w / 2) / (k * p.cam.z);
      const sy = p.cam.y + (my - size.h / 2) / (k * p.cam.z);
      setCam(clampCam({
        z,
        x: sx - (mx - size.w / 2) / (k * z),
        y: sy - (my - size.h / 2) / (k * z)
      }));
      return;
    }

    const d = dragRef.current;
    if (!d || !k) return;
    const dx = (e.clientX - d.x) / (k * d.cam.z);
    const dy = (e.clientY - d.y) / (k * d.cam.z);
    setCam(clampCam({ z: d.cam.z, x: d.cam.x - dx, y: d.cam.y - dy }));
  };

  const endPointer = (e) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size === 0) {
      dragRef.current = null;
      pinchRef.current = null;
    }
  };

  const onWheel = (e) => {
    e.preventDefault();
    const rect = boxRef.current.getBoundingClientRect();
    zoomAt(e.deltaY < 0 ? 1.16 : 1 / 1.16, e.clientX - rect.left, e.clientY - rect.top);
  };

  // ————— الأسماء: LOD + منع التراكب —————
  const labels = useMemo(() => {
    if (!k) return [];
    const rooms = [...(map.rooms || [])].sort((a, b) => (b.importance || 0) - (a.importance || 0));
    // مساحات محجوزة: أزرار التكبير (يسار أعلى) وشارة النسبة (يمين أعلى)
    const boxes = [
      { x: 0, y: 0, w: 56, h: 152 },
      { x: Math.max(0, size.w - 70), y: 0, w: 70, h: 34 }
    ];
    const out = [];
    for (const room of rooms) {
      const isSel = room.id === selectedId;
      if (!isSel && cam.z + 0.001 < (room.minZoom || 1)) continue;
      const lp = room.labelPoint;
      if (!lp) continue;
      const p = toScreen(lp[0], lp[1]);
      // Mobile-first: larger base for Arabic readability on small screens
      // 11px Arabic is below the readability threshold on 320-390px viewports
      const fontPx = room.importance >= 3 ? 15 : 13;
      const textW = textWidth(room.name_ar || '', fontPx);
      if (!textW) continue;
      const w = textW + 24;
      const h = fontPx + 6;
      // حجم القاعة على الشاشة: الاسم ما يتعداش حجم القاعة
      const xs = room.polygon.map((pt) => toScreen(pt[0], pt[1]).x);
      const ys = room.polygon.map((pt) => toScreen(pt[0], pt[1]).y);
      const roomW = Math.max(...xs) - Math.min(...xs);
      const roomH = Math.max(...ys) - Math.min(...ys);
      const fitsWidth = roomW >= w;
      if (roomH < h * 1.1) continue;
      // عند التكبير يُسمح للاسم بالخروج قليلًا عن حدود الغرفة (الأسماء العربية أطول من الغرف الصغيرة)
      if (!fitsWidth && cam.z < 1.8 && !isSel) continue;
      // الاسم لا يخرج عن حدود الخريطة: لو مش لاقي مكان كامل يُخفى ويظهر في شريط القاعات
      const bx = p.x - w / 2;
      const box = { x: bx, y: p.y - h / 2, w, h };
      if (box.x < 4 || box.x + w > size.w - 4) continue;
      if (box.y < 3 || box.y + h > size.h - 3) continue;
      if (boxes.some((o) => box.x < o.x + o.w + 3 && box.x + w + 3 > o.x && box.y < o.y + o.h + 3 && box.y + h + 3 > o.y)) continue;
      boxes.push(box);
      out.push({ id: room.id, name: room.name_ar, x: bx + w / 2, y: p.y, fontPx, dot: room.importance >= 2 ? room.type : null });
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map.rooms, cam, size.w, size.h, k, selectedId, fontTick]);

  const selected = useMemo(
    () => (map.rooms || []).find((r) => r.id === selectedId) || null,
    [map.rooms, selectedId]
  );
  const selectedPts = selected ? selected.polygon.map((p) => p.join(',')).join(' ') : null;

  const planW = stage.w * k * cam.z;
  const planH = stage.h * k * cam.z;
  const planLeft = size.w / 2 - (cam.x - stage.x) * k * cam.z;
  const planTop = size.h / 2 - (cam.y - stage.y) * k * cam.z;

  return (
    <div
      ref={boxRef}
      className={`relative overflow-hidden touch-none select-none ${className}`}
      style={{ touchAction: 'none', cursor: 'grab', backgroundColor: 'var(--map-ground, #F3EEE2)' }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endPointer}
      onPointerCancel={endPointer}
      onWheel={onWheel}
      onClick={(e) => {
        if (e.target?.dataset?.room) return;
        onClear?.();
      }}
    >
      <style>{PLAN_STYLE}</style>

      <svg
        className="uw-plan absolute"
        style={{
          left: planW && planH ? planLeft : -9999,
          top: planW && planH ? planTop : -9999,
          width: planW || 1,
          height: planH || 1
        }}
        viewBox={`${stage.x} ${stage.y} ${stage.w} ${stage.h}`}
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        {planSvg ? <g ref={planGroupRef} dangerouslySetInnerHTML={{ __html: planSvg }} /> : null}

        {/* مضلعات القاعات */}
        <g>
          {(map.rooms || []).map((room) => {
            const isSel = room.id === selectedId;
            const isHov = room.id === hovered;
            const busy = busyRoomId && busyRoomId === room.id;
            const pts = room.polygon.map((p) => p.join(',')).join(' ');
            let fill = 'rgba(0,0,0,0)';
            let stroke = 'transparent';
            if (isSel) {
              fill = busy ? 'rgba(220,38,38,0.35)' : 'rgba(220,38,38,0.35)';
              stroke = '#b91c1c';
            } else if (isHov) {
              fill = 'rgba(79,107,87,0.14)';
              stroke = '#4F6B57';
            }
            return (
              <polygon
                key={room.id}
                points={pts}
                data-room={room.id}
                fill={fill}
                stroke={stroke}
                strokeWidth={isSel ? 2 : 1.5}
                strokeLinejoin="round"
                style={{ cursor: 'pointer', transition: 'fill 120ms linear' }}
                onClick={(e) => { e.stopPropagation(); onSelect?.(room.id); }}
                onMouseEnter={() => setHovered(room.id)}
                onMouseLeave={() => setHovered(null)}
              />
            );
          })}
        </g>

        {/* تعتيم الباقي عند التحديد */}
        {selectedPts && (
          <>
            <defs>
              <mask id="uw-dim-mask" maskUnits="userSpaceOnUse"
                x={stage.x} y={stage.y} width={stage.w} height={stage.h}>
                <rect x={stage.x} y={stage.y} width={stage.w} height={stage.h} fill="#fff" />
                <polygon points={selectedPts} fill="#000" />
              </mask>
            </defs>
            <rect
              x={stage.x} y={stage.y} width={stage.w} height={stage.h}
              fill="var(--app-surface)" opacity="0.5"
              mask="url(#uw-dim-mask)" pointerEvents="none"
            />
          </>
        )}

        {/* المسار */}
        {routePoints && (
          <g pointerEvents="none">
            <polyline points={routePoints} fill="none" stroke="#4F6B57" strokeWidth="7" opacity="0.22" strokeLinecap="round" />
            <polyline points={routePoints} fill="none" stroke="#3C5344" strokeWidth="2.4" strokeDasharray="7,5" strokeLinecap="round" />
          </g>
        )}

        {/* الموقع الحي */}
        {userPoint && (
          <g pointerEvents="none">
            <circle cx={userPoint.x} cy={userPoint.y} r="14" fill="#22c55e" opacity="0.2" />
            <circle cx={userPoint.x} cy={userPoint.y} r="5" fill="#fff" stroke="#16a34a" strokeWidth="3" />
          </g>
        )}
      </svg>

      {/* الأسماء (HTML) */}
      <div className="absolute inset-0 pointer-events-none">
        {labels.map((l) => (
          <span
            key={l.id}
            className="absolute whitespace-nowrap font-bold text-[#2F3340] dark:text-[#EDE9DF] flex items-center gap-1 rtl"
            dir="rtl"
            style={{
              left: l.x, top: l.y,
              transform: 'translate(-50%, -50%)',
              fontSize: l.fontPx,
              lineHeight: 1,
              fontFamily: 'Tajawal, Cairo, system-ui, sans-serif',
              textShadow: '0 0 3px var(--app-surface), 0 0 3px var(--app-surface), 0 0 5px var(--app-surface)'
            }}
          >
            {l.dot && (
              <span
                className="inline-block rounded-full shrink-0"
                style={{ width: 6, height: 6, backgroundColor: l.dot === 'lab' ? '#4F6B57' : '#2F3340' }}
              />
            )}
            {l.name}
          </span>
        ))}
      </div>

      {/* أزرار التكبير */}
      <div className="absolute top-2 left-2 flex flex-col gap-1" onClick={(e) => e.stopPropagation()}>
        <button
          onClick={() => zoomAt(1.35, size.w / 2, size.h / 2)}
          className="w-9 h-9 rounded-xl bg-[var(--app-surface)]/95 backdrop-blur border border-[var(--app-border)] shadow-md flex items-center justify-center text-[var(--app-text)] active:scale-95 cursor-pointer"
          aria-label="تكبير"
        ><Plus size={16} /></button>
        <button
          onClick={() => zoomAt(1 / 1.35, size.w / 2, size.h / 2)}
          className="w-9 h-9 rounded-xl bg-[var(--app-surface)]/95 backdrop-blur border border-[var(--app-border)] shadow-md flex items-center justify-center text-[var(--app-text)] active:scale-95 cursor-pointer disabled:opacity-40"
          disabled={cam.z <= MIN_Z + 0.001}
          aria-label="تصغير"
        ><Minus size={16} /></button>
        <button
          onClick={() => flyTo({ x: stage.x + stage.w / 2, y: stage.y + stage.h / 2, z: 1 })}
          className="w-9 h-9 rounded-xl bg-[var(--app-surface)]/95 backdrop-blur border border-[var(--app-border)] shadow-md flex items-center justify-center text-[var(--app-text)] active:scale-95 cursor-pointer"
          aria-label="إعادة ضبط"
        ><RotateCcw size={14} /></button>
      </div>

      <div className="absolute top-2 right-2 px-2 py-1 rounded-lg bg-[var(--app-surface)]/90 backdrop-blur border border-[var(--app-border)] text-[10px] font-bold text-[var(--app-text-muted)]">
        {Math.round(cam.z * 100)}%
      </div>
    </div>
  );
}

export { parsePoints };
