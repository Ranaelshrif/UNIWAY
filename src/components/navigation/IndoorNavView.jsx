import React, { useState, useMemo } from 'react';

import { 
  Navigation, 
  MapPin, 
  Compass, 
  Layers, 
  Info, 
  ArrowLeft, 
  CheckCircle2, 
  AlertTriangle, 
  Play, 
  ShieldCheck, 
  ListOrdered,
  Footprints,
  CornerDownLeft
} from 'lucide-react';
import { 
  getAvailableStartPoints, 
  getConfirmedStudentDestinations, 
  computeFloorNavigationRoute 
} from '../../services/navigationService.js';

// أدوات الاختبار الداخلي: لا تظهر للطالب في نسخة الإصدار.
// للمطورين فقط: وضع التطوير، أو الرابط ?devtools=1، أو localStorage 'uniway.devtools' = '1'.
const SHOW_INTERNAL_TOOLS = (() => {
  try {
    if (import.meta.env && import.meta.env.DEV) return true;
    if (typeof window === 'undefined') return false;
    if (new URLSearchParams(window.location.search).get('devtools') === '1') return true;
    return window.localStorage.getItem('uniway.devtools') === '1';
  } catch {
    return false;
  }
})();
import { ANNEX_FLOOR_1_GRAPH } from '../../data/navigation/annexFloor1Graph.js';

export default function IndoorNavView({
  onSelectLocationOnMap,
  onSwitchTab,
  activeNavPath,
  onSetActiveNavPath,
  setSelectedFloor,
  setSelectedLocationId,
  // C2 fix: يفتح المسار على الخريطة مع ضبط الحالة الهرمية (مبنى + طابق + قاعة) بشكل متسق
  onOpenRoute
}) {
  // ⚠️ C3: الملاحة الداخلية مدعومة حاليًا للمبنى الملحق فقط (319 عقدة/300 حافة مركزية على الملحق)
  const SUPPORTED_BUILDINGS = ['المبنى الملحق'];

  // نقاط البداية المعتمدة للدور الأول
  const availableStarts = useMemo(() => getAvailableStartPoints('annex-f1'), []);

  // الوجهات الطلابية المعتمدة المؤكدة فقط بالدور الأول
  const confirmedDestinations = useMemo(() => getConfirmedStudentDestinations('annex-f1'), []);

  const [startNodeId, setStartNodeId] = useState(availableStarts[0]?.id || 'node-f1-entrance-main');
  const [destinationRoomId, setDestinationRoomId] = useState(confirmedDestinations[0]?.roomId || 'bld-annex-f1-modaraj-4');
  const [isCalculated, setIsCalculated] = useState(false);

  // حساب المسار مباشرة عند تغيير الاختيار
  const currentRoute = useMemo(() => {
    return computeFloorNavigationRoute(startNodeId, destinationRoomId, 'annex-f1');
  }, [startNodeId, destinationRoomId]);

  // إرسال المسار للخريطة (C2: مضبوط على مبنى الملحق + طابق الدور 1)
  const handleShowRouteOnMap = () => {
    if (currentRoute) {
      onSetActiveNavPath(currentRoute);
      // C2 fix: حالة هرمية متسقة — مبنى الملحق + طابق 1 + القاعة الهدف
      if (onOpenRoute) {
        onOpenRoute({
          destinationFloorId: 'الدور 1',
          destinationRoomId: currentRoute.destinationRoomId || null
        });
      } else {
        // fallback للحفاظ على التوافق الخلفي (مش هيُستخدم في مسارestr現场)
        setSelectedFloor('الدور 1');
        if (currentRoute.destinationRoomId) {
          setSelectedLocationId(currentRoute.destinationRoomId);
        }
      }
      onSwitchTab('map');
    }
  };

  // تشغيل اختبار قبول سريع بنقرة واحدة
  const runQuickAcceptanceTest = (targetRoomOrNodeId, startId = 'node-f1-entrance-main') => {
    setStartNodeId(startId);
    setDestinationRoomId(targetRoomOrNodeId);
    setIsCalculated(true);
    const route = computeFloorNavigationRoute(startId, targetRoomOrNodeId, 'annex-f1');
    if (route) {
      onSetActiveNavPath(route);
      if (onOpenRoute) {
        onOpenRoute({ destinationFloorId: 'الدور 1', destinationRoomId: route.destinationRoomId || null });
      } else {
        setSelectedFloor('الدور 1');
        if (route.destinationRoomId) setSelectedLocationId(route.destinationRoomId);
      }
    }
  };

  // بيانات الوجهة المختارة
  const selectedDestNode = confirmedDestinations.find(d => d.roomId === destinationRoomId) || confirmedDestinations[0];

  return (
    <div className="space-y-4">

      {/* C3: تحذير واضح — الملاحة مدعومة للمبنى الملحق فقط */}
      <div className="p-3.5 bg-[#F4DDA0]/25 border border-[#F4DDA0]/60 rounded-2xl flex items-start gap-3 text-xs text-[#5e4912] dark:text-[#f8e7b9]">
        <AlertTriangle size={18} className="text-[var(--brand-butter-yellow)] shrink-0 mt-0.5" />
        <div className="space-y-1">
          <h5 className="font-bold text-[13px] text-[var(--app-text)]">
            الملاحة الداخلية متاحة حاليًا في المبنى الملحق فقط
          </h5>
          <p className="text-[11px] text-[var(--app-text-muted)] leading-relaxed">
            شبكة الملاحة الداخلية مُثبّتة و مُتفحّصة على المخطط الهندسي المُعتمد للمبنى الملحق فقط.
            المباني الأخرى (الرئيسي، الأدبي، المعامل، مدينة) ستُتمها لاحقًا عند اكتمال شبكات الملاحة الخاصة بها.
          </p>
          <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
            <span className="text-[10px] font-bold text-[var(--app-text-muted)]">المباني المدعومة:</span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[var(--brand-sage-green)]/15 text-[var(--brand-sage-green)] font-bold text-[10px]">
              <CheckCircle2 size={12} /> المبنى الملحق
            </span>
            <span className="inline-flex items-center px-2 py-0.5 rounded-lg bg-[var(--app-surface-muted)] text-[var(--app-text-muted)] font-bold text-[10px] opacity-70">
              الرئيسي — قريبًا
            </span>
            <span className="inline-flex items-center px-2 py-0.5 rounded-lg bg-[var(--app-surface-muted)] text-[var(--app-text-muted)] font-bold text-[10px] opacity-70">
              الأدبي — قريبًا
            </span>
            <span className="inline-flex items-center px-2 py-0.5 rounded-lg bg-[var(--app-surface-muted)] text-[var(--app-text-muted)] font-bold text-[10px] opacity-70">
              المعامل — قريبًا
            </span>
            <span className="inline-flex items-center px-2 py-0.5 rounded-lg bg-[var(--app-surface-muted)] text-[var(--app-text-muted)] font-bold text-[10px] opacity-70">
              المدينة — قريبًا
            </span>
          </div>
        </div>
      </div>

      {/* Header Notice */}
      <div className="bg-gradient-to-r from-[#303247] via-[#484a63] to-[#7772B5] rounded-2xl p-4 text-[var(--app-primary-text)] shadow-sm flex items-center justify-between transition-colors">
        <div>
          <div className="flex items-center gap-1.5 text-[var(--brand-soft-lilac)] text-xs font-bold mb-1">
            <Compass size={16} />
            <span>محرك الملاحة الداخلية المعماري (UNIWAY Engine)</span>
          </div>
          <h2 className="text-base font-black text-[var(--app-primary-text)]">
            ملاحة الدور الأول التجريبية — المبنى الملحق
          </h2>
          <p className="text-[11px] text-[var(--app-primary-text)]/80 mt-1">
            توجيه هندسي واقعي عبر خطوط منتصف الممرات دون اختراق الجدران
          </p>
        </div>
        <div className="hidden sm:block text-left shrink-0">
          <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/10 text-[#B8D6C3] text-[11px] font-bold border border-white/15">
            <ShieldCheck size={14} />
            <span>مخطط معتمد</span>
          </span>
        </div>
      </div>

      {/* Navigation Controls Card */}
      <div className="bg-[var(--app-surface)] rounded-2xl p-4 border border-[var(--app-border)] shadow-xs space-y-3.5 transition-colors">
        <div className="flex items-center justify-between pb-2.5 border-b border-[var(--app-border)]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[var(--brand-muted-lavender)]/15 text-[var(--brand-muted-lavender)] flex items-center justify-center font-bold">
              <Navigation size={18} />
            </div>
            <div>
              <h3 className="text-xs font-bold text-[var(--app-text)]">تحديد مسار الملاحة</h3>
              <p className="text-[11px] text-[var(--app-text-muted)]">اختر نقطة الانطلاق والوجهة المطلوبة في الدور الأول</p>
            </div>
          </div>
        </div>

        {/* Start Point Selector */}
        <div className="space-y-1.5">
          <label className="text-[11px] font-bold text-[var(--app-text)] flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[var(--brand-sage-green)] inline-block ring-2 ring-[var(--brand-sage-green)]/30" />
            <span>نقطة الانطلاق (البداية):</span>
          </label>
          <select
            value={startNodeId}
            onChange={(e) => {
              setStartNodeId(e.target.value);
              setIsCalculated(true);
            }}
            className="w-full min-h-[44px] p-2.5 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-muted)] text-xs font-bold text-[var(--app-text)] outline-none focus:border-[var(--brand-muted-lavender)] transition-all cursor-pointer"
          >
            {availableStarts.map(st => (
              <option key={st.id} value={st.id}>
                📍 {st.labelAr}
              </option>
            ))}
          </select>
        </div>

        {/* Destination Selector */}
        <div className="space-y-1.5">
          <label className="text-[11px] font-bold text-[var(--app-text)] flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[var(--brand-muted-lavender)] inline-block ring-2 ring-[#7772B5]/30" />
            <span>الوجهة المستهدفة (القاعة أو المعمل):</span>
          </label>
          <select
            value={destinationRoomId}
            onChange={(e) => {
              setDestinationRoomId(e.target.value);
              setIsCalculated(true);
            }}
            className="w-full min-h-[44px] p-2.5 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-muted)] text-xs font-bold text-[var(--app-text)] outline-none focus:border-[var(--brand-muted-lavender)] transition-all cursor-pointer"
          >
            {confirmedDestinations.map(dest => (
              <option key={dest.roomId} value={dest.roomId}>
                🎯 {dest.labelAr}
              </option>
            ))}
          </select>
          <div className="flex items-center gap-1.5 text-[10px] text-[var(--app-text-muted)] mt-1">
            <ShieldCheck size={12} className="text-[#2d6a4f] dark:text-[#B8D6C3]" />
            <span>جميع الوجهات المعروضة مؤكدة معمارياً ومفتوحة للطلاب فقط.</span>
          </div>
        </div>

        {/* Action Button */}
        <button
          onClick={handleShowRouteOnMap}
          disabled={!currentRoute}
          className="w-full min-h-[48px] py-3 px-4 rounded-xl bg-[var(--app-primary)] hover:bg-[var(--app-primary-hover)] disabled:opacity-40 text-[var(--app-primary-text)] text-xs font-bold flex items-center justify-center gap-2 shadow-md shadow-black/15 transition-all active:scale-98 cursor-pointer"
        >
          <MapPin size={16} />
          <span>عرض المسار وتتبعه على الخريطة التفاعلية</span>
        </button>
      </div>

      {/* Calculated Route Brief & Step-by-Step Guidance */}
      {currentRoute && (
        <div className="bg-[var(--app-surface)] rounded-2xl p-4 border border-[var(--brand-soft-lilac)]/80 shadow-xs space-y-3 transition-colors">
          <div className="flex items-center justify-between pb-2 border-b border-[var(--app-border)]">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[var(--brand-muted-lavender)] animate-pulse" />
              <h4 className="text-xs font-black text-[var(--app-text)]">
                تفاصيل المسار المحسوب (خوارزمية ديكسترا)
              </h4>
            </div>
            <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-md bg-[var(--brand-soft-lilac)]/25 text-[var(--brand-deep-ink)] dark:text-[var(--brand-soft-lilac)] border border-[var(--brand-soft-lilac)]/40 font-mono">
              {currentRoute.nodes.length} نقاط مسار
            </span>
          </div>

          {/* Metrics Grid */}
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div className="bg-[var(--app-surface-muted)] p-2.5 rounded-xl border border-[var(--app-border)]">
              <span className="text-[var(--app-text-muted)] block text-[10px]">طول المسار داخل المبنى:</span>
              <span className="font-extrabold text-[var(--app-text)] text-xs">
                {currentRoute.totalDistance} <span className="text-[10px] font-normal text-[var(--app-text-muted)]">على المخطط</span>
              </span>
            </div>
            <div className="bg-[var(--app-surface-muted)] p-2.5 rounded-xl border border-[var(--app-border)]">
              <span className="text-[var(--app-text-muted)] block text-[10px]">سلامة المسار المعماري:</span>
              <span className="font-bold text-[#2d6a4f] dark:text-[#B8D6C3] text-xs flex items-center gap-1">
                <CheckCircle2 size={13} />
                <span>ممر خالٍ من الجدران 100%</span>
              </span>
            </div>
          </div>

          {/* Turn-by-turn guidance steps */}
          <div className="space-y-1.5 pt-1">
            <div className="text-[11px] font-bold text-[var(--app-text)] flex items-center gap-1 mb-1">
              <ListOrdered size={14} className="text-[var(--brand-muted-lavender)]" />
              <span>خطوات السير المعمارية:</span>
            </div>
            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
              {currentRoute.turnInstructions.map((inst, i) => (
                <div 
                  key={i}
                  className="flex items-start gap-2.5 p-2 rounded-xl bg-[var(--app-surface-muted)] border border-[var(--app-border)] text-[11px]"
                >
                  <span className="w-5 h-5 rounded-full bg-[var(--brand-muted-lavender)]/20 text-[var(--brand-muted-lavender)] font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                    {inst.stepNumber}
                  </span>
                  <span className="text-[var(--app-text)] leading-relaxed">
                    {inst.textAr}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* لوحة اختبارات داخلية — للمطورين فقط، لا تظهر للطالب */}
      {SHOW_INTERNAL_TOOLS && (
      <div className="bg-[var(--app-surface)] rounded-2xl p-4 border border-[var(--app-border)] shadow-xs space-y-3 transition-colors">
        <div className="flex items-center justify-between pb-2 border-b border-[var(--app-border)]">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#B8D6C3]/25 text-[#244b33] dark:text-[#B8D6C3] flex items-center justify-center font-bold">
              <Play size={14} />
            </div>
            <div>
              <h4 className="text-xs font-bold text-[var(--app-text)]">اختبارات القبول المطلوبة (Acceptance Tests)</h4>
              <p className="text-[10px] text-[var(--app-text-muted)]">فحص فوري للمسارات المحددة في توجيهات المراجعة</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
          <button
            onClick={() => runQuickAcceptanceTest('bld-annex-f1-modaraj-4')}
            className="min-h-[44px] p-3 rounded-xl border border-[var(--app-border)] hover:border-[var(--brand-muted-lavender)] hover:bg-[var(--brand-soft-lilac)]/15 text-right transition-all flex items-center justify-between group cursor-pointer bg-[var(--app-surface-muted)]"
          >
            <div>
              <span className="font-bold text-[var(--app-text)] block text-xs group-hover:text-[var(--brand-muted-lavender)]">1. المدخل ⬅️ مدرج 4</span>
              <span className="text-[10px] text-[var(--app-text-muted)]">عبر البهو والممر الشرقي</span>
            </div>
            <ArrowLeft size={14} className="text-[var(--app-text-muted)] group-hover:text-[var(--brand-muted-lavender)] group-hover:-translate-x-0.5 transition-all" />
          </button>

          <button
            onClick={() => runQuickAcceptanceTest('bld-annex-f1-lab-tech-a')}
            className="min-h-[44px] p-3 rounded-xl border border-[var(--app-border)] hover:border-[var(--brand-muted-lavender)] hover:bg-[var(--brand-soft-lilac)]/15 text-right transition-all flex items-center justify-between group cursor-pointer bg-[var(--app-surface-muted)]"
          >
            <div>
              <span className="font-bold text-[var(--app-text)] block text-xs group-hover:text-[var(--brand-muted-lavender)]">2. المدخل ⬅️ معمل تكنولوجيا A</span>
              <span className="text-[10px] text-[var(--app-text-muted)]">عبر الممر الأفقي الرئيسي</span>
            </div>
            <ArrowLeft size={14} className="text-[var(--app-text-muted)] group-hover:text-[var(--brand-muted-lavender)] group-hover:-translate-x-0.5 transition-all" />
          </button>

          <button
            onClick={() => runQuickAcceptanceTest('bld-annex-f1-lab-tech-b')}
            className="min-h-[44px] p-3 rounded-xl border border-[var(--app-border)] hover:border-[var(--brand-muted-lavender)] hover:bg-[var(--brand-soft-lilac)]/15 text-right transition-all flex items-center justify-between group cursor-pointer bg-[var(--app-surface-muted)]"
          >
            <div>
              <span className="font-bold text-[var(--app-text)] block text-xs group-hover:text-[var(--brand-muted-lavender)]">3. المدخل ⬅️ معمل تكنولوجيا B</span>
              <span className="text-[10px] text-[var(--app-text-muted)]">عبر الممر الأفقي الرئيسي</span>
            </div>
            <ArrowLeft size={14} className="text-[var(--app-text-muted)] group-hover:text-[var(--brand-muted-lavender)] group-hover:-translate-x-0.5 transition-all" />
          </button>

          <button
            onClick={() => runQuickAcceptanceTest('bld-annex-f1-unit-elearning')}
            className="min-h-[44px] p-3 rounded-xl border border-[var(--app-border)] hover:border-[var(--brand-muted-lavender)] hover:bg-[var(--brand-soft-lilac)]/15 text-right transition-all flex items-center justify-between group cursor-pointer bg-[var(--app-surface-muted)]"
          >
            <div>
              <span className="font-bold text-[var(--app-text)] block text-xs group-hover:text-[var(--brand-muted-lavender)]">4. المدخل ⬅️ التعليم الإلكتروني</span>
              <span className="text-[10px] text-[var(--app-text-muted)]">الممر الأفقي الرئيسي</span>
            </div>
            <ArrowLeft size={14} className="text-[var(--app-text-muted)] group-hover:text-[var(--brand-muted-lavender)] group-hover:-translate-x-0.5 transition-all" />
          </button>

          <button
            onClick={() => runQuickAcceptanceTest('bld-annex-f1-lab-genetics-1')}
            className="min-h-[44px] p-3 rounded-xl border border-[var(--app-border)] hover:border-[var(--brand-muted-lavender)] hover:bg-[var(--brand-soft-lilac)]/15 text-right transition-all flex items-center justify-between group cursor-pointer bg-[var(--app-surface-muted)]"
          >
            <div>
              <span className="font-bold text-[var(--app-text)] block text-xs group-hover:text-[var(--brand-muted-lavender)]">5. المدخل ⬅️ معمل وراثة 1</span>
              <span className="text-[10px] text-[var(--app-text-muted)]">الممر الأفقي ثم ممر الوراثة</span>
            </div>
            <ArrowLeft size={14} className="text-[var(--app-text-muted)] group-hover:text-[var(--brand-muted-lavender)] group-hover:-translate-x-0.5 transition-all" />
          </button>

          <button
            onClick={() => runQuickAcceptanceTest('bld-annex-f1-lab-genetics-2')}
            className="min-h-[44px] p-3 rounded-xl border border-[var(--app-border)] hover:border-[var(--brand-muted-lavender)] hover:bg-[var(--brand-soft-lilac)]/15 text-right transition-all flex items-center justify-between group cursor-pointer bg-[var(--app-surface-muted)]"
          >
            <div>
              <span className="font-bold text-[var(--app-text)] block text-xs group-hover:text-[var(--brand-muted-lavender)]">6. المدخل ⬅️ معمل وراثة 2</span>
              <span className="text-[10px] text-[var(--app-text-muted)]">الممر الأفقي ثم ممر الوراثة</span>
            </div>
            <ArrowLeft size={14} className="text-[var(--app-text-muted)] group-hover:text-[var(--brand-muted-lavender)] group-hover:-translate-x-0.5 transition-all" />
          </button>

          <button
            onClick={() => runQuickAcceptanceTest('bld-annex-f1-lab-genetics-3')}
            className="min-h-[44px] p-3 rounded-xl border border-[var(--app-border)] hover:border-[var(--brand-muted-lavender)] hover:bg-[var(--brand-soft-lilac)]/15 text-right transition-all flex items-center justify-between group cursor-pointer bg-[var(--app-surface-muted)]"
          >
            <div>
              <span className="font-bold text-[var(--app-text)] block text-xs group-hover:text-[var(--brand-muted-lavender)]">7. المدخل ⬅️ معمل وراثة 3</span>
              <span className="text-[10px] text-[var(--app-text-muted)]">نهاية ممر الوراثة الغربي</span>
            </div>
            <ArrowLeft size={14} className="text-[var(--app-text-muted)] group-hover:text-[var(--brand-muted-lavender)] group-hover:-translate-x-0.5 transition-all" />
          </button>

          <button
            onClick={() => runQuickAcceptanceTest('node-f1-stair-west')}
            className="min-h-[44px] p-3 rounded-xl border border-[var(--app-border)] hover:border-[var(--brand-muted-lavender)] hover:bg-[var(--brand-soft-lilac)]/15 text-right transition-all flex items-center justify-between group cursor-pointer bg-[var(--app-surface-muted)]"
          >
            <div>
              <span className="font-bold text-[var(--app-text)] block text-xs group-hover:text-[var(--brand-muted-lavender)]">8. المدخل ⬅️ السلم الغربي</span>
              <span className="text-[10px] text-[var(--app-text-muted)]">بسطة السلم الصاعد للأدوار 2 و 3</span>
            </div>
            <ArrowLeft size={14} className="text-[var(--app-text-muted)] group-hover:text-[var(--brand-muted-lavender)] group-hover:-translate-x-0.5 transition-all" />
          </button>

          <button
            onClick={() => runQuickAcceptanceTest('node-f1-stair-ne')}
            className="min-h-[44px] p-3 rounded-xl border border-[var(--app-border)] hover:border-[var(--brand-muted-lavender)] hover:bg-[var(--brand-soft-lilac)]/15 text-right transition-all flex items-center justify-between group cursor-pointer sm:col-span-2 bg-[var(--app-surface-muted)]"
          >
            <div>
              <span className="font-bold text-[var(--app-text)] block text-xs group-hover:text-[var(--brand-muted-lavender)]">9. المدخل ⬅️ السلم الشمالي الشرقي</span>
              <span className="text-[10px] text-[var(--app-text-muted)]">نهاية الممر الشرقي الصاعد للأدوار 2 و 3</span>
            </div>
            <ArrowLeft size={14} className="text-[var(--app-text-muted)] group-hover:text-[var(--brand-muted-lavender)] group-hover:-translate-x-0.5 transition-all" />
          </button>
        </div>
      </div>
      )}

      {/* Constraints & Exclusions Badge */}
      <div className="p-4 bg-[#F4DDA0]/20 border border-[#F4DDA0]/50 rounded-2xl flex items-start gap-3 text-xs text-[#5e4912] dark:text-[#f8e7b9]">
        <AlertTriangle size={18} className="text-[var(--brand-butter-yellow)] shrink-0 mt-0.5" />
        <div className="space-y-1">
          <h5 className="font-bold text-xs text-[var(--app-text)]">
            الضوابط والقيود المعمارية المفروضة على شبكة الملاحة:
          </h5>
          <ul className="text-[11px] text-[var(--app-text-muted)] space-y-1 list-disc list-inside">
            <li><strong>المصعد ومخرج الخدمة الغربي:</strong> مستبعدان تماماً وبشكل صارم من شبكة الطلاب.</li>
            <li><strong>متحف تربية الطفل:</strong> مصنف «قيد المراجعة» ومستبعد لحين التحقق الميداني.</li>
            <li><strong>المسافات:</strong> محسوبة على المخطط الهندسي المعتمد، ولا نحوّلها إلى أمتار أو دقائق بدون مقياس معتمد.</li>
          </ul>
        </div>
      </div>

    </div>
  );
}
