import React, { useState, useEffect, useMemo } from 'react';
import { Building2, Lock } from 'lucide-react';
import { CAMPUS_LOCATIONS } from './data/campusLocations.js';
import { ANNEX_LOCATIONS } from './data/annexLocationsData.js';
import { CAMPUS_FLOORS } from './data/floorsData.js';
import { findGenericZoneByRoomId } from './data/campusFloorZones.js';
import { CAMPUS_BUILDINGS } from './data/buildingsData.js';
import {
  fetchSchedules,
  fetchRooms
} from './services/supabaseDataService.js';
import { supabase } from './lib/supabase.js';
import { hydrateGraphsFromDatabase } from './services/navigationService.js';
import { LEVEL_ORDER } from './utils/academicNormalizer.js';
import { getLiveSessionInRoom } from './utils/timeHelpers.js';
import { getInitialTheme, getInitialAccent, applyTheme, applyAccent } from './utils/themeManager.js';
import Navbar from './components/layout/Navbar.jsx';
import BottomNav from './components/layout/BottomNav.jsx';
import HomeView from './components/home/HomeView.jsx';
import FloorSelector from './components/navigation/FloorSelector.jsx';
import FloorMapView from './components/navigation/FloorMapView.jsx';
import CampusMap from './components/navigation/CampusMap.jsx';
import IndoorNavView from './components/navigation/IndoorNavView.jsx';
import ScheduleView from './components/schedule/ScheduleView.jsx';
import MoreView from './components/more/MoreView.jsx';
import AddSessionModal from './components/schedule/AddSessionModal.jsx';
import UnifiedSearchModal from './components/common/UnifiedSearchModal.jsx';
import SupportModal from './components/common/SupportModal.jsx';
import useLiveLocation from './hooks/useLiveLocation.js';
import { AuthFlow, AuthCallbackScreen } from './components/auth/AuthFlow.jsx';
import { resolveRoleSession } from './utils/roleAccess.js';
import { setDataAccessApproved } from './utils/dataAccess.js';
import { fetchProfile, initNativeAuthCallbacks } from './auth/authService.js';

// ===== UNIWAY Auth: حالة الحساب (زائر افتراضيًا) =====
function useAuthState() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const userIdRef = React.useRef(null);

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      const u = data?.session?.user || null;
      if (!active) return;
      userIdRef.current = u?.id || null;
      setUser(u);
      if (u) fetchProfile(u.id).then(p => { if (active) setProfile(p); });
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      const u = session?.user || null;
      userIdRef.current = u?.id || null;
      setUser(u);
      if (!u) { setProfile(null); return; }
      fetchProfile(u.id).then(p => { if (active && userIdRef.current === u.id) setProfile(p); });
    });
    return () => { active = false; sub?.subscription?.unsubscribe(); };
  }, []);

  // إعادة قراءة الملف الشخصي بعد اختيار الصفة لأول مرة
  const refreshProfile = React.useCallback(async () => {
    const uid = userIdRef.current;
    if (!uid) return;
    const p = await fetchProfile(uid);
    if (p && userIdRef.current === uid) setProfile(p);
  }, []);

  return { user, profile, refreshProfile };
}

export default function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [schedule, setSchedule] = useState([]); // تُملأ فقط للمستخدمين المعتمدين (بوابة dataAccess)
  const [rooms, setRooms] = useState([]);
  const [scheduleStatus, setScheduleStatus] = useState('loading'); // 'loading' | 'ready' | 'error'
  const [selectedLocationId, setSelectedLocationId] = useState(null);
  // التسلسل الهرمي للخريطة: حرم ('campus') ← مبنى ← طابق
  const [selectedBuilding, setSelectedBuilding] = useState('campus');
  const [selectedFloor, setSelectedFloor] = useState(null);
  const [activeNavPath, setActiveNavPath] = useState(null);
 // سياق القاعة القادمة من الجدول للتحقق من تطابق الاسم والرقم على المخطط
 const [mapFocus, setMapFocus] = useState(null);

 // ⚠️ C1 fix: اختيار الطابق يجب أن يضبط المبنى الصحيح تلقائيًا من بيانات CAMPUS_FLOORS
 // (المبنى والطابق يتحركان مع بعض — لا يمكن أن يبقى عنوان مبنى قديم بعد اختيار طابق مبنى آخر)
 const handleSelectFloor = (floorId) => {
   const floor = CAMPUS_FLOORS.find(f => f.id === floorId);
   if(!floor){
     setSelectedFloor(null);
     return;
   }
   // استخراج معرف المبنى الحقيقي من بيانات الأدوار المعتمدة
   const correctBuildingId = CAMPUS_BUILDINGS.find(b => b.id === floor.buildingId || b.nameAr === floor.building)?.id || null;
   if (correctBuildingId) setSelectedBuilding(correctBuildingId);
   setSelectedFloor(floorId);
   // إن كان selectedLocationId قديم من طابق آخر — نشيله
   setSelectedLocationId(null);
   setMapFocus(null);
 };

  // الموقع الحي (Live GPS) + الدعم الفني
  const liveLocation = useLiveLocation();
  const [isSupportOpen, setIsSupportOpen] = useState(false);

  // ===== UNIWAY Auth: الحساب الحالي + شاشة الحساب المرئية =====
  const { user: authUser, profile: authProfile, refreshProfile: refreshAuthProfile } = useAuthState();
  // حساب Google جديد لم يختر صفته بعد (role_chosen_at = NULL). الحسابات القديمة قبل migration-18 لا تملك العمود فتبقى بلا بوابة
  const needsRoleChoice = !!authUser && !!authProfile && authProfile.role_chosen_at === null;
  const [authFlow, setAuthFlow] = useState(null); // null | 'auth-home' | 'login' | 'choose' | 'signup:role' | 'forgot' | 'reset-password' | {type:'profile'} | {type:'confirm',email}
  const [authCallback, setAuthCallback] = React.useState(null); // {status, type?, message?} | null

  // ===== نظام الرجوع الموحد (Browser history + Android back) =====
  // كل فتح لشاشة Auth يدفع سجلًا واحدًا، والإغلاق يعود للخلف — بلا تكرار أو حلقات.
  // ملاحظة: في WebView (Android) الزر الرجوع للنظام يطلق history.back تلقائيًا عندما
  // يوجد سجل WebView (وهو الحال هنا) ⇒ نفس مسار popstate دون حاجة ل@capacitor/app.
  const flowKey = (f) => (f === null ? null : typeof f === 'string' ? f : f.type);
  const authFlowRef = React.useRef(null);
  const openAuthFlow = React.useCallback((f) => {
    const prevKey = flowKey(authFlowRef.current);
    const nextKey = flowKey(f);
    authFlowRef.current = f;
    setAuthFlow(f);
    // كومة الشاشات (لزر Android back)
    if (nextKey !== null) {
      const st = authStackRef.current;
      if (st.length === 0 || st[st.length - 1].key !== nextKey) {
        st.push({ key: nextKey, flow: f });
      }
    } else {
      authStackRef.current = [];
    }
    try {
      const histKey = window.history.state && window.history.state.auth;
      if (nextKey !== null && histKey !== nextKey) {
        window.history.pushState({ auth: nextKey, email: f && f.email ? f.email : '' }, '');
      }
      // الإغلاق اليدوي (nextKey=null): لا نستدعي history.back هنا
      // لأن المستخدم قد يكون وصل بتدفق خارج history (تحديث صفحة) — popstate سيتولى الرجوع الحقيقي.
    } catch (e) { /* تجاهل */ }
    if (prevKey === null && nextKey !== null) {
      // فتح أول شاشة auth — لا شيء إضافي
    }
  }, []);

  React.useEffect(() => {
    const onPopState = (e) => {
      const key = (e.state && e.state.auth) || null;
      const reconstructed = key === null ? null
        : key === 'confirm' ? { type: 'confirm', email: e.state.email || '' }
        : key === 'forgot' ? { type: 'forgot', email: e.state.email || '' }
        : key === 'profile' ? { type: 'profile' }
        : key;
      // منع التكرار: لا نعيد الضبط إذا نفس القيمة الحالية
      if (flowKey(authFlowRef.current) !== key) {
        authFlowRef.current = reconstructed;
        setAuthFlow(reconstructed);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // ===== Android hardware back: معالجة صريحة عبر @capacitor/app =====
  // إصلاح خلل مؤكد على الجهاز (Realme RMX3491 / Android 13): زر النظام كان يخرج من التطبيق
  // بدل الرجوع بين شاشات Auth — لأن pushState وحده لا يلتقطه الـWebView هنا.
  const authStackRef = React.useRef([]); // كومة شاشات Auth [{key, flow}]
  const goBackAuth = React.useCallback(() => {
    const stack = authStackRef.current;
    if (authFlowRef.current === null || stack.length === 0) return; // سلوك النظام الافتراضي
    stack.pop();
    const prev = stack[stack.length - 1];
    const target = prev ? prev.flow : null;
    authFlowRef.current = target;
    setAuthFlow(target);
    try {
      if (window.history.state && window.history.state.auth) window.history.back();
    } catch (e) { /* تجاهل */ }
  }, []);

  // زر Android الرجوع: Auth ← داخل مبنى/طابق يعود إلى نظرة الحرم ← غير ذلك: الرئيسية ← الخروج من الرئيسية.
  // backRef يُحدَّث في كل عرض ليقرأ أحدث الحالة دون إعادة تسجيل المستمع.
  const capAppRef = React.useRef(null);
  const backRef = React.useRef(null);
  backRef.current = () => {
    if (authFlowRef.current !== null) { goBackAuth(); return; }
    if (activeTab === 'map' && (selectedBuilding !== 'campus' || selectedFloor)) {
      setSelectedBuilding('campus');
      setSelectedFloor(null);
      setSelectedLocationId(null);
      setMapFocus(null);
      return;
    }
    if (activeTab !== 'home') { setActiveTab('home'); return; }
    capAppRef.current?.exitApp?.();
  };

  React.useEffect(() => {
    let sub = null;
    let cancelled = false;
    try {
      import('@capacitor/app').then((m) => {
        capAppRef.current = m.App;
        return m.App.addListener('backButton', () => backRef.current && backRef.current());
      }).then((h) => { if (cancelled) { h?.remove?.(); } else { sub = h; } }).catch(() => {});
    } catch (e) { /* على الويب البلاجن غير مثبت */ }
    return () => { cancelled = true; try { sub && sub.remove && sub.remove(); } catch (e) {} };
  }, []);

  // ===== حماية الجلسة: مستخدم لديه جلسة نشطة لا يرى شاشات الدخول/التسجيل =====
  // الرجوع من Auth في هذه الحالة يعيده إلى Home داخل التطبيق (وليس Login).
  React.useEffect(() => {
    const isEntry = authFlow === 'login' || authFlow === 'auth-home' || authFlow === 'choose'
      || (typeof authFlow === 'string' && authFlow.startsWith('signup:'));
    if (authUser && isEntry) {
      authFlowRef.current = null;
      setAuthFlow(null);
    }
    // إصلاح خلل الجهاز (RMX3491): شاشة «حسابي» لا معنى لها بعد تسجيل الخروج
    // (user صار null) — تُغلق تلقائيًا حتى لا يبقى غلافها المعتم فوق التطبيق بشاشة فارغة.
    const needsUser = authFlow !== null && typeof authFlow === 'object' && authFlow.type === 'profile';
    if (!authUser && needsUser) {
      authFlowRef.current = null;
      authStackRef.current = [];
      setAuthFlow(null);
    }
  }, [authUser?.id, authFlow]);

  // جلسة الدور — تُقرأ من profiles دائمًا (لا اعتماد على واجهة) بعد
  const roleSession = resolveRoleSession(authUser, authProfile);

  // بوابة البيانات التفصيلية: الزائر (والمعلّقت الحالة) لا يجلبون جدول/قاعات/ملاحظ الداخلية إطلاقًا
  // — فرض السيرفر (RLS) هو الحيز الحقيقي، وهنا منع الإجراء الأمامي الذروع
  const dataAccessAllowed = roleSession.isSignedIn && roleSession.approved && roleSession.role !== 'guest';
  useEffect(() => { setDataAccessApproved(dataAccessAllowed); }, [dataAccessAllowed]);

  // توجيه الدور بعد الدخول: كل دور يذهب إلى تجربته (Admin → لوحة الإدارة)
  const lastUserIdRef = React.useRef(null);
  React.useEffect(() => {
    const uid = authUser?.id || null;
    const profileReady = !!authProfile;
    if (uid && uid !== lastUserIdRef.current && profileReady && authFlow === null) {
      lastUserIdRef.current = uid;
      if (roleSession.role === 'admin') setActiveTab('more');
      else if (roleSession.waitingApproval || roleSession.rejected) setActiveTab('more'); // إشعار الحالة بارز في قسم الحساب
      else setActiveTab('home');
    }
    if (!uid && lastUserIdRef.current) {
      lastUserIdRef.current = null;
      setActiveTab('home'); // خروج → عودة لتجربة الزائر
    }
  }, [authUser?.id, !!authProfile, authFlow, roleSession.role, roleSession.waitingApproval, roleSession.rejected]);

  // رابط الاستعادة من البريد يحمل هاش تعافي كلمة المرور — Supabase يصدر حدث PASSWORD_RECOVERY
  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') openAuthFlow('reset-password');
      // إصلاح P0 (تقرير تجربة الطالب): بعد نجاح الدخول يجب إغلاق شاشة المصادقة — كانت تبقى مفتوحة فوق التطبيق
      if (event === 'SIGNED_IN') setAuthFlow(null);
    });
    return () => sub?.subscription?.unsubscribe();
  }, []);

  // رابط التأكيد/الاستعادة على الهاتف (com.uniway.app://auth-callback)
  useEffect(() => initNativeAuthCallbacks(() => openAuthFlow('reset-password'), setAuthCallback), [openAuthFlow]);

  // Web: detect Supabase auth callback in URL (confirmation/recovery links)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const hash = window.location.hash || '';
    const search = window.location.search || '';
    const combined = hash + '&' + search;
    const hasAuth = /access_token=|refresh_token=|code=|error=|error_description=/.test(combined);
    if (!hasAuth) return;
    // prevent duplicate handling
    if (window.__uniwayCallbackHandled) return;
    window.__uniwayCallbackHandled = true;
    setAuthCallback({ status: 'loading' });
    const params = new URLSearchParams(combined.replace(/^#/, ''));
    const typeParam = params.get('type');
    const isError = params.get('error') || params.get('error_description') || params.get('error_code');
    if (isError) {
      const msg = (params.get('error_description') || params.get('error') || '').replace(/\+/g, ' ');
      setAuthCallback({ status: 'error', message: msg || 'الرابط منتهي أو غير صالح.' });
      return;
    }
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setAuthCallback(null);
        openAuthFlow('reset-password');
        cleanup();
      } else if (event === 'SIGNED_IN') {
        const isRecovery = typeParam === 'recovery';
        if (isRecovery) {
          setAuthCallback(null);
          openAuthFlow('reset-password');
        } else {
          setAuthCallback({ status: 'success', type: 'signup', message: 'تم تأكيد بريدك الإلكتروني بنجاح.' });
        }
        cleanup();
      }
    });
    const cleanup = () => {
      try { sub?.subscription?.unsubscribe(); } catch {}
      if (window.location.hash || window.location.search) {
        window.history.replaceState({}, document.title, window.location.pathname);
      }
    };
    const timeout = setTimeout(() => {
      setAuthCallback((prev) => (prev && prev.status === 'loading' ? { status: 'error', message: 'تعذر التحقق من الرابط — اطلب رابطًا جديدًا.' } : prev));
      cleanup();
    }, 8000);
    return () => { clearTimeout(timeout); cleanup(); };
  }, []);

  // Theme & Accent customization system
  const [theme, setTheme] = useState(getInitialTheme);
  const [accent, setAccent] = useState(getInitialAccent);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    applyAccent(accent);
  }, [accent]);

  const handleToggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
  };

// إعادة محاولة تحميل الجدول من الرئيسية — تستخدم fetchSchedules نفسها بلا بيانات بديلة
const retryLoadSchedule = async () => {
  setScheduleStatus('loading');
  try {
    const remoteSchedule = await fetchSchedules();
    setSchedule(remoteSchedule);
    setScheduleStatus('ready');
  } catch (error) {
    console.error('UNIWAY: Could not load remote schedule (retry failed).', error);
    setScheduleStatus('error');
  }
};

// Load the latest schedule and searchable rooms from Supabase
// **Gated: لا استدعاء للبيانات التفصيلية إلا للمستخدم المعتمد** (لا إثبات خفي بعده)
useEffect(() => {
  let isActive = true;
  if (!dataAccessAllowed) {
    // زائر/معلّق: تفريغ الحالة بدل الإخفاء — بلا استدعاء شبكة إطلاقًا
    setSchedule([]);
    setRooms([]);
    setScheduleStatus('ready');
    return () => { isActive = false; };
  }

  const loadSchedule = async () => {
    try {
      const remoteSchedule = await fetchSchedules();

      if (isActive) {
        setSchedule(remoteSchedule);
        setScheduleStatus('ready');
        console.log(
          `UNIWAY: Loaded ${remoteSchedule.length} schedules from Supabase`
        );
      }
    } catch (error) {
      console.error('UNIWAY: Could not load remote schedule.', error);
      if (isActive) setScheduleStatus('error');
    }
  };

  const loadRooms = async () => {
    try {
      const remoteRooms = await fetchRooms();

      if (isActive) {
        setRooms(remoteRooms);
        console.log(
          `UNIWAY: Loaded ${remoteRooms.length} searchable rooms from Supabase`
        );
      }
    } catch (error) {
      console.error(
        'UNIWAY: Could not load remote rooms. Using local room data.',
        error
      );
    }
  };

  setScheduleStatus('loading');
  loadSchedule();
  loadRooms();

  // ترطيب جرافات الملاحة من الداتابيس (الكود المحلي يبقى fallback آمن)
  hydrateGraphsFromDatabase().then((result) => {
    console.log(`UNIWAY: Navigation graphs source = ${result.source} (${result.floors.join(', ') || 'local only'})`);
  });

  return () => {
    isActive = false;
  };
}, [dataAccessAllowed]);


  // Filters State
  const [selectedYear, setSelectedYear] = useState('الفرقة الأولى');
  const [selectedDept, setSelectedDept] = useState('رياضيات تربوي عربي');
  const [selectedDay, setSelectedDay] = useState('السبت');
  // فلاتر التقسيم الرسمي (فرع/قسم-شعبة) — للإدارة/الاختبار؛ الطالب هياخد تخصصه من حسابه
  const [selectedBranch, setSelectedBranch] = useState('الكل');
  const [selectedSection, setSelectedSection] = useState('الكل');
  // اختيار الطالبة: قسم الكلية (آداب / علوم / تربية) — أول تسلسل هرمي
  const [selectedCollege, setSelectedCollege] = useState('آداب');

  // تقسيم الكلية: كل قسم كلياته (فروع القاعدة) — كل حصة تظهر لقسمها فقط (05j)
  const COLLEGE_BRANCHES = {
    'آداب': ['آداب'],
    'علوم': ['علوم'],
    'تربية': ['تربية عام', 'تربية أساسي', 'تربية طفولة'],
  };
  const collegeBranches = useMemo(
    () => COLLEGE_BRANCHES[selectedCollege] || [],
    [selectedCollege]
  );

  // لو الفرع اتغير → رجّع الشعبة للكل (الشعبة تابعة للفرع)
  useEffect(() => {
    setSelectedSection('الكل');
  }, [selectedBranch]);

  // تغيير قسم الكلية → رجّع الشعبة للكل والفرقة لأول مستوى موجود فيه
  useEffect(() => {
    setSelectedSection('الكل');
    const inCollege = schedule.filter(s => collegeBranches.includes(s.branch));
    const years = LEVEL_ORDER.filter(lvl => inCollege.some(s => s.year === lvl));
    if (years.length && !years.includes(selectedYear)) setSelectedYear(years[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCollege, schedule]);

  // مفاتيح القسم/الشعبة (فرع — قسم — شعبة) المتاحة داخل الفرقة المختارة
  const secKeyOf = (item) => item.branch + ' — ' + item.officialDepartment + ' — ' + item.section;
  const sectionKeysForYear = useMemo(
    () => new Set(schedule.filter(s => s.year === selectedYear && collegeBranches.includes(s.branch)).map(secKeyOf)),
    [schedule, selectedYear, collegeBranches]
  );
  // لو الفرقة اتغيرت والشعبة المعلقة مش موجودة فيها → رجّعها للكل
  useEffect(() => {
    if (selectedSection !== 'الكل' && !sectionKeysForYear.has(selectedSection)) {
      setSelectedSection('الكل');
    }
  }, [selectedYear, sectionKeysForYear, selectedSection]);

  // Modals State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);

  // استخراج قائمة الأقسام المتاحة للمستوى المختار تلقائياً
  const availableDepts = useMemo(
    () => Array.from(new Set(schedule.filter(s => s.year === selectedYear).map(s => s.dept))),
    [schedule, selectedYear]
  );

  // تحديث القسم الافتراضي لو تغير المستوى أو وصلت داتا جديدة من Supabase
  // (بدون مراقبة availableDepts هنا، القسم كان بيفضل معلق على قيمة قديمة من الداتا التجريبية بعد تحميل الحية)
  useEffect(() => {
    if (availableDepts.length > 0 && !availableDepts.includes(selectedDept)) {
      setSelectedDept(availableDepts[0]);
    }
  }, [selectedYear, availableDepts, selectedDept]);

  // تطبيق تلقائي لفرقة/قسم الطالب — فقط عند تطابق موثوق في الجدول (لا افتراض)
  useEffect(() => {
    if (!authProfile || authProfile.role !== 'student') return;
    const lvl = (authProfile.academic_level || '').trim();
    const dept = (authProfile.department || '').trim();
    if (lvl && LEVEL_ORDER.includes(lvl)) {
      const levelExists = schedule.some((s) => s.year === lvl);
      if (levelExists) setSelectedYear(lvl);
    }
    if (dept) {
      const levelDepts = Array.from(new Set(schedule.filter((s) => s.year === (lvl || selectedYear)).map((s) => s.dept)));
      if (levelDepts.includes(dept)) setSelectedDept(dept);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authProfile?.id, authProfile?.academic_level, authProfile?.department, schedule.length]);

  // إظهار المكان على الخريطة
 // إظهار المكان على الخريطة — من الجدول أو البحث أو دليل الأماكن
 // context (اختياري): { roomId, expectedName, expectedFloorId, expectedBuildingId }
 // يُستخدم للتحقق من أن القاعة التي فُتحت هي نفس القاعة المكتوبة في الجدول (الاسم والرقم)
 // رقم الطابق من نص حر (الدور 2 / الدور الثاني / الأرضي) — null إن تعذّر
 const floorNumber = (text) => {
 const s = String(text || '')
 .replace(/[\u064B-\u0652\u0640]/g, '')
 .replace(/[\u0623\u0625\u0622]/g, '\u0627')
 .replace(/\u0649/g, '\u064A')
 .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660));
 const digits = s.match(/\d+/);
 if (digits) return Number(digits[0]);
 const word = [['ارضي', 0], ['اول', 1], ['ثاني', 2], ['ثالث', 3], ['رابع', 4], ['خامس', 5], ['سادس', 6], ['سابع', 7], ['ثامن', 8], ['تاسع', 9], ['عاشر', 10]].find(([k]) => s.includes(k));
 return word ? word[1] : null;
 };

 const handleShowOnMap = (locId, context = null) => {
 if (locId === 'online') {
 alert('🌐 محاضرة أونلاين: هذه المحاضرة تعقد عبر منصة التعلم الإلكتروني وليست في قاعة فعلية.');
 return;
 }
 if (locId === 'unmatched' || locId === 'building-only') {
 // معهد البناء/المبنى فقط أو قاعة غير محددة: نفتح مبنى الجدول ودوره إن أمكن بدل التنبيه الأعمى
 const bld = context?.expectedBuilding
 ? CAMPUS_BUILDINGS.find(b => b.id === context.expectedBuildingId || b.nameAr === context.expectedBuilding)
 : null;
 if (bld) {
 setSelectedBuilding(bld.id);
 setSelectedFloor(null);
 setSelectedLocationId(null);
 setMapFocus(null);
 setActiveTab('map');
 return;
 }
 alert('⚠️ القاعة غير محددة في الجدول — تم تسجيل المبنى فقط دون رقم القاعة.');
 return;
 }

 // البحث في المواقع بدعم المعرف القديم والمعماري الجديد
 let targetLoc = CAMPUS_LOCATIONS.find(l => l.id === locId || l.fullId === locId) ||
 ANNEX_LOCATIONS.find(l => l.id === locId || l.legacyId === locId);

 // القاعات الجديدة (room_id من القاعدة) — عبر المناطق المولدة من المخططات المعمارية
 let resolvedZone = null;
 if (!targetLoc) {
 const zone = findGenericZoneByRoomId(locId);
 if (zone) {
 resolvedZone = zone;
 targetLoc = {
 id: zone.id,
 floor: (CAMPUS_FLOORS.find(f => f.dbId === zone.floorId)?.id) || null,
 buildingId: zone.buildingId,
 name: zone.name
 };
 }
 }

 if (targetLoc) {
 const floorName = targetLoc.floor || targetLoc.floorNameAr;
 // تحديد المبنى الهرمي: من buildingId إن وُجد، وإلا من مطابقة معرف الطابق في بيانات الأدوار المعتمدة
 // ⚠️ الحرس الملحق (C2/C3): الملاحة الداخلية مدعومة للمبنى الملحق فقط — عند الانتقال إلى مبنى آخر نقوم بإلغاء المسار الملاحي القديم السبب الفzikي للملحق
 {
   const buildingIdEarly = (targetLoc.buildingId) || null;
   const targetIsAnnex = (buildingIdEarly === 'bld-annex') ||
     (CAMPUS_FLOORS.find(f => f.id === (targetLoc.floor || targetLoc.floorNameAr))?.buildingId === 'bld-annex' || CAMPUS_FLOORS.find(f => f.id === (targetLoc.floor || targetLoc.floorNameAr))?.building === 'المبنى الملحق');
   if (!targetIsAnnex) {
     // مسار الملاحة القديم مركزيّ فرى على الملحق — مسحه لمنع عرضه على مبنى غير مدعوم
     setActiveNavPath(null);
   }
 }
 const matchedFloor = floorName ? CAMPUS_FLOORS.find(f => f.id === floorName) : null;
 let buildingId = targetLoc.buildingId || null;
 if (!buildingId && matchedFloor) {
 buildingId = CAMPUS_BUILDINGS.find(b => b.id === matchedFloor.buildingId || b.nameAr === matchedFloor.building)?.id || null;
 }
 // الطابق المتوقع من الجدول يجب أن يطابق طابق القاعة — وإلا نفتح المبنى فقط دون استبدال الطابق
 const expectedFloorText = context?.expectedFloor && context.expectedFloor !== '-' ? context.expectedFloor : null;
 const floorMismatch = !!expectedFloorText && (
 floorNumber(expectedFloorText) === null ||
 !matchedFloor ||
 floorNumber(expectedFloorText) !== floorNumber(`${matchedFloor.id} ${matchedFloor.name || ''}`)
 );
 if (floorMismatch) {
 setSelectedBuilding(buildingId || 'campus');
 setSelectedFloor(null);
 setSelectedLocationId(null);
 setMapFocus(null);
 setActiveTab('map');
 alert('⚠️ طابق القاعة في الجدول لا يطابق الخريطة — تم فتح المبنى فقط دون تحديد القاعة.');
 return;
 }
 setSelectedBuilding(buildingId || 'campus');
 // لا يُفتح مخطط طابق بمعرف غير معروف — يبقى المستخدم في مستوى الحرم/المبنى
 setSelectedFloor(matchedFloor ? matchedFloor.id : null);
 setSelectedLocationId(targetLoc.id || targetLoc.legacyId);
 // سياق التحقق: الاسم المتوقع من الجدول + الطابق/المبنى المتوقعان
 const expectedName = context?.expectedName || resolvedZone?.name || targetLoc.name || null;
 setMapFocus(
 expectedName
 ? {
 roomId: targetLoc.id || targetLoc.legacyId,
 expectedName,
 expectedFloorId: matchedFloor?.id || null,
 expectedBuildingId: buildingId || null
 }
 : null
 );
 } else {
 // قاعة غير معروفة: نمسح أي تحديد قديم (مبنى/طابق/قاعة) ولا نعرض الحرم كنجاح
 setSelectedBuilding('campus');
 setSelectedFloor(null);
 setSelectedLocationId(null);
 setMapFocus(null);
 setActiveNavPath(null);
 alert('⚠️ موقع هذه القاعة غير متاح على الخريطة بعد — لم يتم فتح المخطط.');
 return;
 }
 setActiveTab('map');
 };
  // تغيير حالة الحصة — H2: التغيير يُحفظ في القاعدة عبر RPC؛ مع الوافق في الواجهة
  const handleStatusChange = async (id, newStatus) => {
    let note = '';
    if (newStatus === 'Rescheduled') {
      note = prompt('أدخل الموعد الجديد:') || 'تم تأجيل المحاضرة';
    } else if (newStatus === 'Cancelled') {
      note = prompt('سبب الإلغاء:') || 'المحاضرة ملغاة اليوم';
    }
    // تحديث محلي فوري (optimistic)
    setSchedule(schedule.map(item => item.id === id ? { ...item, status: newStatus, notes: note || item.notes } : item));
    // حفظ فعلي في القاعدة عبر RPC (تجاوز RLS للـ anon بطريقة آمنة ومحددة الحقول)
    try {
      const { error } = await supabase.rpc('update_schedule_status', {
        p_schedule_id: id,
        p_status: newStatus,
        p_note: note || null
      });
      if (error) {
        console.error('UNIWAY: status save failed:', error.message);
        alert('⚠️ تعذر حفظ الحالة في قاعدة البيانات — التحديث محلي مؤقت فقط.');
      }
    } catch (e) {
      console.error('UNIWAY: status save error', e);
      alert('⚠️ خطأ شبكة في الحفظ — التحديث محلي مؤقت فقط.');
    }
  };

  // إضافة حصة مخصصة مع منع التكرار
  const handleAddSession = (newSession, resetForm) => {
    const isDuplicate = schedule.some(item => 
      item.dept === selectedDept &&
      item.year === selectedYear &&
      item.day === newSession.day &&
      item.subject.trim().toLowerCase() === newSession.subject.trim().toLowerCase() &&
      item.start === newSession.start
    );

    if (isDuplicate) {
      alert(`⚠️ خطأ تكرار:\nالمادة "${newSession.subject}" مسجلة بالفعل في نفس اليوم والتوقيت!`);
      return;
    }

    const loc = CAMPUS_LOCATIONS.find(l => l.id === newSession.locationId || l.fullId === newSession.locationId);
    // تنظيف أي وقت مكتوب داخل اسم المادة (الوقت حقه في start/end) + ربط الحصة بقطاعها وفرعها الصحيح
    const subjClean = newSession.subject.replace(/^\s*[\(\[]?\d{1,2}(?:[.,:\. ]\d{1,2})?\s*[-–—]\s*\d{1,2}(?:[.,:]\d{1,2})?[\)\]]?(?:\s*(?:مساء|مساءً))?\s*(?=[\u0621-\u064A(\[])/, '').trim() || newSession.subject.trim();
    const addedClass = {
      id: 'custom-' + Date.now(),
      year: selectedYear,
      dept: selectedDept,
      branch: collegeBranches[0] || 'مواد مشتركة',
      officialDepartment: selectedDept,
      section: 'مواد مشتركة',
      type: newSession.type,
      subject: subjClean,
      doctor: newSession.doctor || (newSession.type === 'سكشن' ? 'معيد المادة' : 'دكتور المادة'),
      day: newSession.day,
      start: newSession.start,
      end: newSession.end,
      locationId: newSession.locationId,
      room: loc ? loc.name : 'قاعة',
      building: loc ? loc.building : '',
      floor: loc ? loc.floor : '',
      status: 'On',
      notes: newSession.notes
    };

    setSchedule([...schedule, addedClass]);
    setIsAddModalOpen(false);
    alert('✓ تم حفظ الحصة بنجاح في جدول الكلية!');
    if (resetForm) resetForm();
  };

  // إعادة تحميل الجدول من قاعدة البيانات (القاعدة هي مصدر الحقيقة — مش الاستبدال المحلي القديم)
  const handleResetSchedule = async () => {
    try {
      const remote = await fetchSchedules();
      if (remote.length > 0) {
        setSchedule(remote);
        alert(`✓ تم تحديث الجدول من قاعدة البيانات (${remote.length} حصة)`);
      } else {
        alert('الجدول محدث بالفعل');
      }
    } catch (error) {
      console.error('UNIWAY: refresh failed', error);
      alert('تعذر الاتصال بقاعدة البيانات — الجدول الحالي سليم');
    }
  };

  // غلاف شاشات Auth لا يُرسم بلا محتوى: شاشة «حسابي» تحتاج مستخدمًا،
  // وبدون هذا الشرط يبقى الغلاف المعتم (bg=--app-bg) فوق التطبيق بعد الخروج ⇒ شاشة فارغة.
  const authFlowNeedsUser = authFlow !== null && typeof authFlow === 'object' && authFlow.type === 'profile';
  const showAuthOverlay = needsRoleChoice || (authFlow !== null && !(authFlowNeedsUser && !authUser));

  return (
    <div dir="rtl" className="min-h-screen bg-[var(--app-bg)] text-[var(--app-text)] pb-24 font-sans select-none antialiased transition-colors duration-200">
      
      {/* UNIWAY Header */}
      <Navbar
        onOpenSearch={() => (dataAccessAllowed ? setIsSearchModalOpen(true) : openAuthFlow('auth-home'))}
        activeTab={activeTab}
        onOpenAddSession={() => {
          // إضافة حصة = إجراء إداري فقط (canAdminPanel). الحجب هنا لا يغني عن حجب الزر نفسه في الشريط
          if (!roleSession.canAdminPanel) return;
          setIsAddModalOpen(true);
        }}
        canAddSession={roleSession.canAdminPanel}
        theme={theme}
        onToggleTheme={handleToggleTheme}
      />

      {/* Main Content Viewport */}
      <main className="max-w-md mx-auto px-4 py-3.5">
        {/* 1. تبويب الرئيسية Home */}
        {activeTab === 'home' && (
          <HomeView
            schedule={schedule}
            selectedYear={selectedYear}
            selectedDept={selectedDept}
            selectedDay={selectedDay}
            scheduleStatus={scheduleStatus}
            onRetrySchedule={retryLoadSchedule}
            onShowOnMap={handleShowOnMap}
            onSwitchTab={setActiveTab}
            onOpenProfile={() => openAuthFlow({ type: 'profile' })}
            onOpenSearch={() => setIsSearchModalOpen(true)}
            roleSession={roleSession}
            authProfile={authProfile}
          />
        )}

        {/* 2. تبويب الخريطة Map — هرمي: حرم ← مبنى ← طابق */}
        {activeTab === 'map' && (
          <div className="space-y-3">
            <FloorSelector
              selectedBuilding={selectedBuilding}
              selectedFloor={selectedFloor}
              onSelectFloor={handleSelectFloor}
              onGoCampus={() => {
                setSelectedBuilding('campus');
                setSelectedFloor(null);
                setSelectedLocationId(null);
                setMapFocus(null);
              }}
              onBackToBuilding={() => setSelectedFloor(null)}
              locations={CAMPUS_LOCATIONS}
            />

            {selectedBuilding === 'campus' ? (
              <CampusMap
                locationStatus={liveLocation.status}
                locationFix={liveLocation.fix}
                locationError={liveLocation.error}
                onToggleLiveLocation={() => (liveLocation.isRunning ? liveLocation.stop() : liveLocation.start())}
                onSelectBuilding={(bldId) => {
                  // اختيار المبنى: يفتح الدور الأرضي تلقائياً (أدنى level في أدوار المبنى)
                  // (الملحق: الدور الأول = الأرضي حسب قاعدة الترقيم المعتمدة، والمدينة تبدأ من الأول)
                  const b = CAMPUS_BUILDINGS.find(x => x.id === bldId);
                  const floors = b ? CAMPUS_FLOORS.filter(f => f.buildingId === b.id || f.building === b.nameAr) : [];
                  const ground = floors.length ? floors.reduce((m, f) => (f.level < m.level ? f : m)) : null;
                  setSelectedBuilding(bldId);
                  setMapFocus(null);
                  setSelectedFloor(ground ? ground.id : null);
                  setSelectedLocationId(null);
                }}
                destinationBuildingId={(() => {
                  if (!selectedLocationId) return null;
                  const loc =
                    CAMPUS_LOCATIONS.find(l => l.id === selectedLocationId || l.fullId === selectedLocationId) ||
                    ANNEX_LOCATIONS.find(l => l.id === selectedLocationId || l.legacyId === selectedLocationId);
                  if (loc?.buildingId) return loc.buildingId;
                  const bld = loc ? CAMPUS_BUILDINGS.find(b => b.id === loc.buildingId || b.nameAr === (loc.building || loc.buildingNameAr)) : null;
                  if (bld) return bld.id;
                  // fallback للمعرفات التي تحمل بادئة المبنى مباشرة
                  if (selectedLocationId.startsWith('bld-main')) return 'bld-main';
                  if (selectedLocationId.startsWith('bld-annex')) return 'bld-annex';
                  if (selectedLocationId.startsWith('bld-labs')) return 'bld-labs';
                  if (selectedLocationId.startsWith('bld-city')) return 'bld-city';
                  if (selectedLocationId.startsWith('bld-literary')) return 'bld-literary';
                  return null;
                })()}
              />
            ) : !dataAccessAllowed && selectedBuilding !== 'campus' ? (
              <GuestLocked
                title="تفاصيل المبنى الداخلية تحتاج حسابًا معتمدًا"
                desc="تفاصيل المباني والقاعات والمعامل متاحة للحسابات المعتمدة فقط. خريطة الحرم الخارجية تبقى متاحة للزائر."
                onLogin={() => openAuthFlow('auth-home')}
              />
            ) : selectedFloor ? (
              <FloorMapView
                selectedFloor={selectedFloor}
                locations={CAMPUS_LOCATIONS}
                selectedLocationId={selectedLocationId}
 onSelectLocation={(id) => { setSelectedLocationId(id); setMapFocus(null); }}
                onClearSelection={() => {
                  setSelectedLocationId(null);
                  setActiveNavPath(null);
                }}
                onSwitchToSchedule={() => setActiveTab('schedule')}
                getLiveSessionInRoom={getLiveSessionInRoom}
                schedule={schedule}
                activeNavPath={activeNavPath}
                onClearNavPath={() => setActiveNavPath(null)}
                onSetActiveNavPath={setActiveNavPath}
                locationFix={liveLocation.fix}
                locationStatus={liveLocation.status}
 focusContext={mapFocus}
                onBackToBuilding={() => setSelectedFloor(null)}
              />
            ) : (
              /* مستوى المبنى: ينتظر اختيار طابق من الشريط أعلاه */
              <div className="bg-[var(--app-surface)] rounded-2xl p-5 border border-[var(--app-border)] shadow-xs text-center space-y-2 transition-colors">
                <Building2 size={26} className="mx-auto text-[var(--brand-muted-lavender)]" />
                <p className="text-xs font-black text-[var(--app-text)]">
                  {CAMPUS_BUILDINGS.find(b => b.id === selectedBuilding)?.nameAr || 'المبنى'}
                </p>
                <p className="text-[11px] text-[var(--app-text-muted)] max-w-sm mx-auto leading-relaxed">
                  {CAMPUS_BUILDINGS.find(b => b.id === selectedBuilding)?.description ||
                    'اختر طابقًا من الشريط أعلاه لعرض مخططه المعماري.'}
                </p>
              </div>
            )}
          </div>
        )}

        {/* 3. تبويب الملاحة Navigation */}
        {activeTab === 'navigation' && !dataAccessAllowed && (
          <GuestLocked
            title="الملاحة الداخلية تحتاج حسابًا معتمدًا"
            desc="الملاحة الداخلية بين القاعات متاحة للحسابات المسجّلة المعتمدة فقط."
            onLogin={() => openAuthFlow('auth-home')}
          />
        )}
        {activeTab === 'navigation' && dataAccessAllowed && (
          <IndoorNavView
            onSelectLocationOnMap={handleShowOnMap}
            onSwitchTab={setActiveTab}
            activeNavPath={activeNavPath}
            onSetActiveNavPath={setActiveNavPath}
            setSelectedFloor={setSelectedFloor}
            setSelectedLocationId={setSelectedLocationId}
            // C2 fix: نسلم المُحدّد الكامل (مبنى+طابق+قاعة) بدل القسمة المنفصلة
            onOpenRoute={(navRoute) => {
              if (navRoute?.destinationFloorId) {
                // إتمام الحالة الهرمية بشكل متماسك: المبنى من الطابق، والطابق من الوجهة
                const matchedFloor = CAMPUS_FLOORS.find(f => f.id === navRoute.destinationFloorId);
                if (matchedFloor) {
                  const correctBld = CAMPUS_BUILDINGS.find(b => b.id === matchedFloor.buildingId || b.nameAr === matchedFloor.building)?.id || 'campus';
                  setSelectedBuilding(correctBld);
                  setSelectedFloor(matchedFloor.id);
                }
              }
              if (navRoute?.destinationRoomId) setSelectedLocationId(navRoute.destinationRoomId);
              setMapFocus(null);
            }}
          />
        )}

        {/* 4. تبويب الجدول الدراسي Schedule */}
        {activeTab === 'schedule' && !dataAccessAllowed && (
          <GuestLocked
            title="الجداول التفصيلية تحتاج حسابًا معتمدًا"
            desc="الجداول الرسمية التفصيلية (الحصص والقاعات) متاحة للحسابات المسجّلة المعتمدة فقط. الزائر يبقى وظائفه العامة متاحة."
            onLogin={() => openAuthFlow('auth-home')}
          />
        )}
        {activeTab === 'schedule' && dataAccessAllowed && (
          <ScheduleView
            schedule={schedule}
            roleSession={roleSession}
            authProfile={authProfile}
            selectedCollege={selectedCollege}
            setSelectedCollege={setSelectedCollege}
            collegeBranches={collegeBranches}
            selectedYear={selectedYear}
            setSelectedYear={setSelectedYear}
            selectedDept={selectedDept}
            setSelectedDept={setSelectedDept}
            selectedDay={selectedDay}
            setSelectedDay={setSelectedDay}
            availableDepts={availableDepts}
            selectedBranch={selectedBranch}
            setSelectedBranch={setSelectedBranch}
            selectedSection={selectedSection}
            setSelectedSection={setSelectedSection}
            onShowOnMap={handleShowOnMap}
            onStatusChange={handleStatusChange}
            onOpenAddModal={() => setIsAddModalOpen(true)}
          />
        )}

        {/* 5. تبويب المزيد More */}
        {activeTab === 'more' && (
          <MoreView
            onResetSchedule={handleResetSchedule}
            scheduleCount={schedule.length}
            theme={theme}
            onSetTheme={setTheme}
            accent={accent}
            onSetAccent={setAccent}
            onOpenSupport={() => setIsSupportOpen(true)}
            authUser={authUser}
            authProfile={authProfile}
            onOpenLogin={() => openAuthFlow('auth-home')}
            onOpenSignup={() => openAuthFlow('choose')}
            onOpenProfile={() => openAuthFlow({ type: 'profile' })}
          />
        )}
      </main>

      {/* UNIWAY 5-Tab Bottom Navigation Bar */}
      <BottomNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
      />

      {/* Unified Search Modal */}
      <UnifiedSearchModal
  isOpen={isSearchModalOpen}
  onClose={() => setIsSearchModalOpen(false)}
  schedule={schedule}
  rooms={rooms}
  onSelectLocationOnMap={handleShowOnMap}
/>

      {/* Add Session Modal */}
      <AddSessionModal
        isOpen={isAddModalOpen && roleSession.canAdminPanel}
        onClose={() => setIsAddModalOpen(false)}
        onAddSession={handleAddSession}
        locations={CAMPUS_LOCATIONS}
        selectedYear={selectedYear}
        selectedDept={selectedDept}
      />

      {/* Technical Support Modal */}
      <SupportModal isOpen={isSupportOpen} onClose={() => setIsSupportOpen(false)} />

      {/* ===== UNIWAY Auth: شاشات الحساب (fullscreen overlay) ===== */}
      {showAuthOverlay && (
        <div
          className="fixed inset-0 z-[60] overflow-y-auto bg-[var(--app-bg)]"
          role="dialog"
          aria-modal="true"
          dir="rtl"
        >
          <AuthFlow
            flow={needsRoleChoice ? 'role-choice' : authFlow}
            setFlow={(f) => openAuthFlow(f)}
            user={authUser}
            profile={authProfile}
            onProfileRefresh={refreshAuthProfile}
            onSignedOut={() => {
              // إغلاق شاشة «حسابي» بعد signOut — وإرجاع التنقل لحالة سليمة
              authFlowRef.current = null;
              authStackRef.current = [];
              setAuthFlow(null);
              setActiveTab('home');
            }}
            onOpenHelp={() => {
              openAuthFlow(null);
              setIsSupportOpen(true);
            }}
          />
        </div>
      )}

      {authCallback && (
        <div className="fixed inset-0 z-[60]" dir="rtl">
          <AuthCallbackScreen
            state={authCallback}
            onDismiss={() => { setAuthCallback(null); if (typeof window !== 'undefined') window.__uniwayCallbackHandled = false; }}
          />
        </div>
      )}
    </div>
  );
}

function GuestLocked({ title, desc, onLogin }) {
  return (
    <div className="bg-[var(--app-surface)] rounded-2xl p-5 border border-[var(--app-border)] shadow-xs text-center space-y-2 transition-colors">
      <Lock size={26} className="mx-auto text-[var(--brand-muted-lavender)]" />
      <p className="text-xs font-black text-[var(--app-text)]">{title}</p>
      <p className="text-[11px] text-[var(--app-text-muted)] max-w-sm mx-auto leading-relaxed">{desc}</p>
      <button
        onClick={onLogin}
        className="min-h-[40px] px-4 mt-1 rounded-xl bg-[var(--brand-muted-lavender)] text-white text-[11px] font-bold active:scale-95 transition-all cursor-pointer"
      >تسجيل الدخول</button>
      <p className="text-[10px] text-[var(--app-text-muted)]">الحسابات الجديدة تُعتمد من الإدارة بعد التسجيل وتأكيد البريد.</p>
    </div>
  );
}
