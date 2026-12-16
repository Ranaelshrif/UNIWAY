// ============================================================
// UNIWAY — AuthFlow: شاشات الحسابات (تسجيل/دخول/تأكيد/استعادة/ملف شخصي)
// ============================================================
import React, { useState, useEffect, useRef } from 'react';
import { Eye, EyeOff, UserPlus, LogIn, GraduationCap, Briefcase, Presentation, User } from 'lucide-react';
import {
 supabase
} from '../../lib/supabase.js';
import {
  ROLE_LABELS, STATUS_LABELS, fetchProfile, updateOwnProfile,
  translateAuthError, signUpWithRole, resendConfirmation, sendPasswordReset,
  signInWithGoogle, chooseAccountRole,
} from '../../auth/authService.js';
import {
  ACADEMIC_LEVELS,
  COLLEGES,
  branchesForCollege, departmentsForBranch, specializationsFor,
  resolveAcademicProfile, buildAcademicSave,
} from '../../data/profileOptions.js';

/* ============ زر Google (بديل لتسجيل البريد وكلمة المرور) ============ */
function GoogleSignInButton({ onError }) {
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true); onError('');
    const res = await signInWithGoogle();
    setBusy(false);
    if (!res.ok) onError(translateAuthError(res.error || ''));
    // عند النجاح: الويب يعيد التوجيه، والهاتف يعود عبر deep link ويكمل onAuthStateChange
  };
  return (
    <button
      type="button"
      onClick={go}
      disabled={busy}
      aria-busy={busy}
      aria-label="المتابعة بحساب Google"
      className="w-full min-h-[48px] rounded-xl py-3 px-4 font-bold text-sm text-[var(--app-text)] bg-white border border-[var(--app-border)] flex items-center justify-center gap-2 hover:brightness-95 transition disabled:opacity-50 disabled:pointer-events-none active-press cursor-pointer"
    >
      <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
        <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/>
        <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>
        <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 36 24.7 39 24 39c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/>
        <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.3 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/>
      </svg>
      {busy ? 'جاري التحويل إلى Google…' : 'المتابعة بحساب Google'}
    </button>
  );
}

/* ============ عناصر مُشتركة صغيرة ============ */
function AuthShell({ title, subtitle, children, onBack }) {
  return (
    <div className="min-h-screen bg-[var(--app-bg)] text-[var(--app-text)] px-4 py-8 flex items-start justify-center">
      <div className="w-full max-w-sm">
        {onBack && (
          <button
            onClick={onBack}
            className="mb-4 inline-flex min-h-[36px] items-center gap-1 rounded-xl px-3 py-2 text-sm font-semibold text-[var(--app-primary)] bg-[var(--app-primary-light)] hover:bg-[var(--app-primary)]/10 transition-colors active-press cursor-pointer"
          >
            رجوع
            <span aria-hidden="true">←</span>
          </button>
        )}
        <div className="rounded-2xl bg-[var(--app-surface)] border border-[var(--app-border)] shadow-xs p-5">
        <h1 className="text-xl font-extrabold mb-1">{title}</h1>
        {subtitle && <p className="text-sm text-[var(--app-text-muted)] mb-5">{subtitle}</p>}
        {children}
        </div>
      </div>
    </div>
  );
}

const inputCls = 'w-full min-h-[46px] rounded-xl px-4 py-3 bg-[var(--app-bg)] border border-[var(--app-border)] text-sm mb-3 transition-colors focus:outline-none focus:border-[var(--app-primary)] focus:ring-2 focus:ring-[var(--app-primary)]/20 placeholder:text-[var(--app-text-subtle)]';
const btnCls = 'w-full min-h-[48px] rounded-xl py-3 font-bold text-[var(--app-primary-text)] bg-[var(--app-primary)] hover:bg-[var(--app-primary-hover)] transition-colors disabled:opacity-50 disabled:pointer-events-none active-press cursor-pointer';
const errMsg = (m) => m && (
  <div role="alert" aria-live="assertive" className="rounded-xl bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-300 px-4 py-3 text-sm mb-3">{m}</div>
);
const okMsg = (m) => m && (
  <div role="status" aria-live="polite" className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 px-4 py-3 text-sm mb-3">{m}</div>
);

/* حقل كلمة مرور مع إظهار/إخفاء */
function PasswordInput({ value, onChange, placeholder = 'كلمة المرور', autoComplete = 'current-password' }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative mb-3">
      <input
        className={`${inputCls} pe-12 mb-0`} // mb-0 لأن الحاوية تحمل الهامش
        placeholder={placeholder}
        type={show ? 'text' : 'password'}
        value={value}
        onChange={onChange}
        dir="ltr"
        autoComplete={autoComplete}
        aria-label={placeholder}
      />
      <button
        type="button"
        onClick={() => setShow(!show)}
        className="absolute end-3 top-1/2 -translate-y-1/2 text-[var(--app-text-muted)] hover:text-[var(--app-text)] transition-colors p-1 cursor-pointer"
        aria-label={show ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
      >
        {show ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}

/* ============ Authentication Home — بوابة الحسابات ============ */
export function AuthHomeScreen({ onGoLogin, onGoCreate, onBack }) {
  const [gError, setGError] = useState('');
  return (
    <AuthShell
      title={<>مرحبًا بك في <span dir="ltr" className="inline-block">UNIWAY</span></>}
      subtitle="سجّل دخولك للوصول إلى جدولك وخرائط الكلية، أو أنشئ حسابًا جديدًا"
      onBack={onBack}
    >
      <div className="space-y-3">
        <button
          onClick={onGoCreate}
          aria-label="إنشاء حساب جديد"
          className="w-full min-h-[92px] rounded-2xl p-4 text-[var(--app-primary-text)] flex items-center gap-3 justify-start active:scale-[0.99] transition cursor-pointer shadow-sm hover:brightness-110"
          style={{ background: 'var(--card-primary-highlight-bg)' }}
        >
          <span className="w-11 h-11 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
            <UserPlus size={22} />
          </span>
          <span className="text-right">
            <span className="block font-extrabold text-sm">إنشاء حساب جديد</span>
            <span className="block text-[11px] opacity-90">طالب · موظف · عضو هيئة تدريس</span>
          </span>
        </button>
        <button
          onClick={onGoLogin}
          aria-label="تسجيل الدخول"
          className="w-full min-h-[92px] rounded-2xl p-4 bg-[var(--app-surface)] border border-[var(--app-border)] flex items-center gap-3 justify-start hover:border-[var(--app-primary)]/50 active:scale-[0.99] transition cursor-pointer"
        >
          <span className="w-11 h-11 rounded-xl bg-[var(--brand-soft-lilac)]/25 text-[var(--brand-muted-lavender)] flex items-center justify-center shrink-0">
            <LogIn size={22} />
          </span>
          <span className="text-right">
            <span className="block font-extrabold text-sm text-[var(--app-text)]">تسجيل الدخول</span>
            <span className="block text-[11px] text-[var(--app-text-muted)]">لديك حساب بالفعل؟ أهلًا بعودتك</span>
          </span>
        </button>
        {errMsg(gError)}
        <GoogleSignInButton onError={setGError} />
        <button
          onClick={onBack}
          className="w-full text-center text-xs text-[var(--app-text-muted)] py-2 hover:text-[var(--app-text)] transition-colors cursor-pointer"
        >
          المتابعة كـ<span className="font-bold">زائر</span> بدون حساب — عرض محدود
        </button>
      </div>
    </AuthShell>
  );
}

/* ============ شاشة اختيار نوع الحساب (Grid 2×2) ============ */
const ROLE_CARDS = [
  { id: 'student', ar: 'طالب', en: 'Student', Icon: GraduationCap },
  { id: 'employee', ar: 'موظف', en: 'Employee', Icon: Briefcase },
  { id: 'faculty', ar: 'عضو هيئة تدريس', en: 'Faculty', Icon: Presentation },
  { id: 'guest', ar: 'ضيف', en: 'Guest', Icon: User },
];

export function ChooseAccountTypeScreen({ onPick, onBack }) {
  const [selected, setSelected] = useState(null);
  return (
    <AuthShell
      title="إنشاء حساب جديد"
      subtitle="اختر نوع الحساب المناسب لك"
      onBack={onBack}
    >
      <div className="grid grid-cols-2 gap-3" role="group" aria-label="أنواع الحسابات">
        {ROLE_CARDS.map(({ id, ar, en, Icon }) => (
          <button
            key={id}
            onClick={() => { setSelected(id); onPick(id); }}
            aria-label={id === 'guest' ? 'المتابعة كضيف بدون حساب' : `إنشاء حساب ${ar}`}
            aria-pressed={selected === id}
            className={`rounded-2xl p-4 min-h-[112px] flex flex-col items-center justify-center gap-1.5 transition cursor-pointer border-2 active:scale-[0.97] hover:border-[var(--app-primary)]/60 hover:bg-[var(--brand-soft-lilac)]/10 ${
              selected === id
                ? 'border-[var(--app-primary)] bg-[var(--brand-soft-lilac)]/20 ring-2 ring-[var(--app-primary)]/20'
                : 'border-[var(--app-border)] bg-[var(--app-surface)]'
            }`}
          >
            <span className="w-11 h-11 rounded-xl bg-[var(--brand-soft-lilac)]/25 text-[var(--brand-muted-lavender)] flex items-center justify-center">
              <Icon size={22} />
            </span>
            <span className="font-extrabold text-sm text-[var(--app-text)] text-center leading-tight">{ar}</span>
            <span className="text-[10px] text-[var(--app-text-muted)] font-semibold tracking-wide" dir="ltr">{en}</span>
          </button>
        ))}
      </div>
      <p className="text-[11px] text-[var(--app-text-muted)] text-center leading-relaxed mt-3">
        حسابات الطالب تُقبَل بعد تأكيد البريد، وحسابات الموظف وهيئة التدريس تُفعَّل بعد مراجعة الإدارة.
      </p>
    </AuthShell>
  );
}

/* ============ نموذج تسجيل موحّد لكل دور (بيانات محفوظة بين المراحل) ============ */
export function SignupScreen({ role, onDone, onBack, draft, onDraftChange }) {
  const fullName = draft.fullName; const setFullName = (v) => onDraftChange('fullName', v);
  const phone = draft.phone; const setPhone = (v) => onDraftChange('phone', v);
  const email = draft.email; const setEmail = (v) => onDraftChange('email', v);
  const password = draft.password; const setPassword = (v) => onDraftChange('password', v);
  const code = draft.code; const setCode = (v) => onDraftChange('code', v);
  const dept = draft.dept; const setDept = (v) => onDraftChange('dept', v);
  const [loading, setLoading] = useState(false); // زر الإرسال معلق — يمنع النقر المكرر
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [done, setDone] = useState(false);
  const submittingRef = useRef(false);

  const submit = async (e) => {
    e.preventDefault();
    if (done || submittingRef.current) return;
    setError(''); setInfo('');
    if (!email.trim() || !password) { setError('أدخل البريد وكلمة المرور.'); return; }
    if (password.length < 6) { setError('كلمة المرور يجب ألا تقل عن 6 أحرف.'); return; }
    if (!fullName.trim()) { setError('أدخل الاسم الكامل.'); return; }
    submittingRef.current = true;
    setLoading(true);
    try {
      const { data, error: err } = await signUpWithRole({
        email, password, role, fullName, phone,
        studentCode: role === 'student' ? code : '',
        employeeCode: role === 'employee' ? code : '',
        department: (role === 'faculty' || role === 'employee') ? dept : '',
      });
      if (err) { setError(translateAuthError(err.message)); return; }
      const user = data?.user;
      if (!user || !user.id) {
        setError('تعذر إنشاء الحساب — لم يُنشأ مستخدم. حاول مرة أخرى.');
        return;
      }
      // Supabase يُعيد identities فارغة إذا كان البريد مسجَّلاً مسبقًا (بدون خطأ)
      if (Array.isArray(user.identities) && user.identities.length === 0) {
        setError('هذا البريد مسجَّل بالفعل — سجّل الدخول أو اطلب إعادة إرسال رابط التأكيد.');
        return;
      }
      setInfo(role === 'student'
        ? 'تم إنشاء حسابك — أرسلنا رابط تأكيد إلى بريدك؛ افتحه ثم سجّل الدخول.'
        : 'تم إنشاء حسابك — أرسلنا رابط تأكيد إلى بريدك. بعد تأكيد البريد سيكون حسابك بانتظار موافقة الإدارة، وسنعلمك بحالته.');
      setDone(true); // رسالة النجاح تبقى حتى ينتقل المستخدم يدويًا
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title={`حساب جديد — ${ROLE_LABELS[role]}`}
      subtitle="سيُرسل رابط تأكيد إلى بريدك الإلكتروني"
      onBack={onBack}
    >
      <form onSubmit={submit}>
        <input className={inputCls} placeholder="الاسم الكامل" value={fullName} onChange={(e) => onDraftChange('fullName', e.target.value)} autoComplete="name" aria-label="الاسم الكامل" />
        {role === 'student' && (
          <input className={inputCls} placeholder="الرقم الجامعي (اختياري)" value={code} onChange={(e) => onDraftChange('code', e.target.value)} inputMode="numeric" />
        )}
        {role === 'employee' && (
          <input className={inputCls} placeholder="الرقم الوظيفي (اختياري)" value={code} onChange={(e) => onDraftChange('code', e.target.value)} inputMode="numeric" />
        )}
        {(role === 'faculty' || role === 'employee') && (
          <input className={inputCls} placeholder="القسم/الإدارة (اختياري)" value={dept} onChange={(e) => onDraftChange('dept', e.target.value)} />
        )}
        <input className={inputCls} placeholder="رقم الموبايل (اختياري)" value={phone} onChange={(e) => onDraftChange('phone', e.target.value)} inputMode="tel" autoComplete="tel" aria-label="رقم الموبايل" />
        <input className={inputCls} placeholder="البريد الإلكتروني" type="email" value={email} onChange={(e) => onDraftChange('email', e.target.value)} dir="ltr" autoComplete="email" aria-label="البريد الإلكتروني" autoFocus />
        <PasswordInput value={password} onChange={(e) => onDraftChange('password', e.target.value)} placeholder="كلمة المرور (6 أحرف على الأقل)" autoComplete="new-password" />
        {errMsg(error)}
        {okMsg(info)}
        {!done ? (
          <button type="submit" disabled={loading} aria-busy={loading} className={`${btnCls} bg-[var(--app-primary)]`}>
            {loading ? 'جاري التسجيل…' : 'إنشاء الحساب'}
          </button>
        ) : (
          <button type="button" onClick={() => onDone(email.trim())} className={btnCls}>
            الانتقال لتسجيل الدخول
          </button>
        )}
        <p className="text-xs text-[var(--app-text-muted)] mt-3 text-center leading-relaxed">
          التسجيل لا يمنح صلاحيات فورية — تُقبل الحسابات بعد تأكيد البريد، وتُقبل حسابات الموظفين وهيئة التدريس بعد موافقة الإدارة أيضًا.
        </p>
      </form>
    </AuthShell>
  );
}

/* ============ شاشة تسجيل الدخول ============ */
export function LoginScreen({ onBack, onNeedConfirmation, onForgot, onNeedSignup }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setLoading(true);
    const { error: err } = await supabase.auth.signInWithPassword({
      email: email.trim(), password,
    });
    setLoading(false);
    if (!err) return; // سيكتشفه onAuthStateChange في App
    if ((err.message || '').toLowerCase().includes('email not confirmed')) {
      onNeedConfirmation(email.trim()); return;
    }
    setError(translateAuthError(err.message));
  };

  return (
    <AuthShell
      title="أهلًا بعودتك 👋"
      subtitle="سجّل دخولك للوصول إلى جدولك وخرائط الكلية"
      onBack={onBack}
    >
      <form onSubmit={submit}>
        <label className="block text-xs font-bold text-[var(--app-text)] mb-1.5" htmlFor="login-email">البريد الإلكتروني</label>
        <input id="login-email" className={inputCls} placeholder="name@example.com" type="email" value={email} onChange={(e) => setEmail(e.target.value)} dir="ltr" autoComplete="email" aria-label="البريد الإلكتروني" autoFocus />
        <label className="block text-xs font-bold text-[var(--app-text)] mb-1.5" htmlFor="login-password">كلمة المرور</label>
        <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
        {errMsg(error)}
        <button type="submit" disabled={loading} aria-busy={loading} className={`${btnCls} bg-[var(--app-primary)]`}>
          {loading ? 'جاري الدخول…' : 'دخول'}
        </button>
        <div className="flex justify-between mt-4">
          <button
            type="button"
            className="text-sm text-[var(--app-primary)] py-2"
            onClick={() => onForgot(email.trim())}
          >
            نسيت كلمة المرور؟
          </button>
          <button
            type="button"
            className="text-sm text-[var(--app-primary)] py-2 font-bold"
            onClick={onNeedSignup}
          >
            حساب جديد
          </button>
        </div>
      </form>
      <div className="flex items-center gap-3 my-4 text-xs text-[var(--app-text-muted)]">
        <span className="flex-1 h-px bg-[var(--app-border)]" />أو
        <span className="flex-1 h-px bg-[var(--app-border)]" />
      </div>
      <GoogleSignInButton onError={setError} />
    </AuthShell>
  );
}

/* ============ شاشة اختيار الصفة لأول مرة (حسابات Google) ============ */
const ROLE_CHOICES = [
  { id: 'student', ar: 'طالب', hint: 'يحتاج موافقة الإدارة قبل عرض البيانات المحمية', Icon: GraduationCap },
  { id: 'faculty', ar: 'عضو هيئة تدريس', hint: 'يحتاج موافقة الإدارة قبل عرض البيانات المحمية', Icon: Presentation },
  { id: 'guest', ar: 'زائر', hint: 'عرض محدود بدون انتظار موافقة', Icon: User },
];

export function RoleChoiceScreen({ onDone, user }) {
  const [picked, setPicked] = useState('');
  const [college, setCollege] = useState('');
  const [branch, setBranch] = useState('');
  const [deptOfficial, setDeptOfficial] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [academicLevel, setAcademicLevel] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const confirm = async () => {
    if (!picked) { setError('اختر نوع الحساب أولًا.'); return; }
    setError(''); setLoading(true);
    const res = await chooseAccountRole(picked);
    // حفظ بيانات الملف الأكاديمية بعد اختيار الصفة — best-effort، لا تمنع المتابعة
    if ((res.ok || (res.error || '').includes('مسبقًا')) && user?.id && picked !== 'guest') {
      const fields = buildAcademicSave(picked, {
        college, branch, department: deptOfficial, specialization, academicLevel,
      });
      await updateOwnProfile(user.id, fields).catch(() => {});
    }
    setLoading(false);
    if (!res.ok && !(res.error || '').includes('مسبقًا')) {
      setError((res.error || '').startsWith('UNIWAY_AUTH:')
        ? res.error.replace(/^UNIWAY_AUTH:\s*/, '')
        : translateAuthError(res.error || ''));
      return;
    }
    onDone?.();
  };

  const signOut = async () => { await supabase.auth.signOut(); };

  return (
    <AuthShell title="اختر نوع حسابك" subtitle="اختيار واحد لمرة واحدة — يمكنك تغييره لاحقًا عبر الإدارة">
      <div className="space-y-2 mb-4" role="radiogroup" aria-label="نوع الحساب">
        {ROLE_CHOICES.map(({ id, ar, hint, Icon }) => {
          const on = picked === id;
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setPicked(id)}
              className={`w-full rounded-xl p-3 border flex items-center gap-3 text-right transition cursor-pointer ${on ? 'border-[var(--app-primary)] bg-[var(--app-primary-light)]' : 'border-[var(--app-border)] bg-[var(--app-bg)]'}`}
            >
              <span className="w-9 h-9 rounded-lg bg-[var(--app-primary)]/10 text-[var(--app-primary)] flex items-center justify-center shrink-0">
                <Icon size={18} />
              </span>
              <span className="flex-1">
                <span className="block font-bold text-sm">{ar}</span>
                <span className="block text-[11px] text-[var(--app-text-muted)]">{hint}</span>
              </span>
            </button>
          );
        })}
      </div>
      {picked && picked !== 'guest' && (
        <div className="space-y-2 mb-3">
          {picked === 'student' ? (
            <>
              <label className="block text-sm mb-1 font-semibold">الكلية</label>
              <select className={inputCls} value={college} onChange={(e) => { setCollege(e.target.value); setBranch(''); setDeptOfficial(''); setSpecialization(''); }} aria-label="الكلية">
                <option value="">— اختر الكلية (اختياري) —</option>
                {COLLEGES.map((c) => (<option key={c} value={c}>{c}</option>))}
              </select>
              {college && (
                <>
                  <label className="block text-sm mb-1 font-semibold">البرنامج / الفرع</label>
                  <select className={inputCls} value={branch} onChange={(e) => { setBranch(e.target.value); setDeptOfficial(''); setSpecialization(''); }} aria-label="البرنامج">
                    <option value="">— اختر البرنامج (اختياري) —</option>
                    {branchesForCollege(college).map((b) => (<option key={b} value={b}>{b}</option>))}
                  </select>
                </>
              )}
              {branch && (
                <>
                  <label className="block text-sm mb-1 font-semibold">القسم</label>
                  <select className={inputCls} value={deptOfficial} onChange={(e) => { setDeptOfficial(e.target.value); setSpecialization(''); }} aria-label="القسم">
                    <option value="">— اختر القسم (اختياري) —</option>
                    {departmentsForBranch(branch).map((d) => (<option key={d} value={d}>{d}</option>))}
                  </select>
                </>
              )}
              {deptOfficial && (
                <>
                  <label className="block text-sm mb-1 font-semibold">التخصص</label>
                  <select className={inputCls} value={specialization} onChange={(e) => setSpecialization(e.target.value)} aria-label="التخصص">
                    <option value="">— اختر التخصص (اختياري) —</option>
                    {specializationsFor(branch, deptOfficial).map((sp) => (<option key={sp} value={sp}>{sp}</option>))}
                  </select>
                </>
              )}
              <label className="block text-sm mb-1 font-semibold">الفرقة (المستوى الأكاديمي)</label>
              <select className={inputCls} value={academicLevel} onChange={(e) => setAcademicLevel(e.target.value)} aria-label="الفرقة">
                <option value="">— اختر الفرقة (اختياري) —</option>
                {ACADEMIC_LEVELS.map((l) => (<option key={l} value={l}>{l}</option>))}
              </select>
            </>
          ) : (
            <>
              <label className="block text-sm mb-1 font-semibold">الكلية</label>
              <select className={inputCls} value={college} onChange={(e) => { setCollege(e.target.value); setBranch(''); setDeptOfficial(''); }} aria-label="الكلية">
                <option value="">— اختر الكلية (اختياري) —</option>
                {COLLEGES.map((c) => (<option key={c} value={c}>{c}</option>))}
              </select>
              {college && (
                <>
                  <label className="block text-sm mb-1 font-semibold">البرنامج / الفرع</label>
                  <select className={inputCls} value={branch} onChange={(e) => { setBranch(e.target.value); setDeptOfficial(''); }} aria-label="البرنامج">
                    <option value="">— اختر البرنامج (اختياري) —</option>
                    {branchesForCollege(college).map((b) => (<option key={b} value={b}>{b}</option>))}
                  </select>
                </>
              )}
              {branch && (
                <>
                  <label className="block text-sm mb-1 font-semibold">القسم / الإدارة</label>
                  <select className={inputCls} value={deptOfficial} onChange={(e) => setDeptOfficial(e.target.value)} aria-label="القسم">
                    <option value="">— اختر القسم (اختياري) —</option>
                    {departmentsForBranch(branch).map((d) => (<option key={d} value={d}>{d}</option>))}
                  </select>
                </>
              )}
            </>
          )}
        </div>
      )}
      {errMsg(error)}
      <button type="button" onClick={confirm} disabled={loading || !picked} aria-busy={loading} className={`${btnCls} bg-[var(--app-primary)]`}>
        {loading ? 'جاري الحفظ…' : 'متابعة'}
      </button>
      <button type="button" onClick={signOut} className="w-full text-center text-sm text-[var(--app-text-muted)] py-3 hover:text-[var(--app-text)] transition-colors cursor-pointer">
        تسجيل الخروج
      </button>
    </AuthShell>
  );
}

/* ============ شاشة بانتظار تأكيد البريد ============ */
export function ConfirmEmailScreen({ email, onBack }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const iv = setInterval(() => setCooldown((c) => (c > 0 ? c - 1 : 0)), 1000);
    return () => clearInterval(iv);
  }, [cooldown]);

  const resend = async () => {
    if (loading || cooldown > 0) return;
    setError(''); setInfo('');
    setLoading(true);
    const { error: err } = await resendConfirmation(email);
    setLoading(false);
    if (err) { setError(translateAuthError(err.message)); return; }
    setInfo('أُرسل رابط تأكيد جديد إلى بريدك — قد يتأخر وصوله دقائق.');
    setCooldown(60); // منع تكرار الإرسال المتلاوّم (rate limit)
  };

  return (
    <AuthShell title="تأكيد البريد الإلكتروني" subtitle="لا يمكن الدخول قبل فتح رابط التأكيد من بريدك.">
      <p className="mb-4 text-sm">
        البريد: <span className="font-mono" dir="ltr">{email || '—'}</span>
      </p>
      {errMsg(error)}
      {okMsg(info)}
      <div className="flex gap-2">
        <button onClick={resend} disabled={loading || cooldown > 0 || !email} aria-busy={loading} className="flex-1 min-h-[48px] rounded-xl py-3 border border-[var(--app-border)] bg-[var(--app-surface)] text-sm font-semibold disabled:opacity-50">
          {loading ? 'جاري الإرسال…' : (cooldown > 0 ? `أعد الإرسال بعد ${cooldown}ث` : 'إعادة إرسال رابط التأكيد')}
        </button>
        <button onClick={onBack} className="rounded-xl px-5 py-3 min-h-[48px] border border-[var(--app-border)] bg-[var(--app-surface)] text-sm">
          رجوع للدخول
        </button>
      </div>
      <p className="text-xs text-[var(--app-text-muted)] mt-4">
        إن انتهت صلاحية الرابط أو لم يصلك، اضغط «إعادة إرسال رابط التأكيد».
      </p>
    </AuthShell>
  );
}

/* ============ شاشة نسيان كلمة المرور ============ */
export function ForgotPasswordScreen({ initialEmail, onBack }) {
  const [email, setEmail] = useState(initialEmail);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setInfo(''); setLoading(true);
    const { error: err } = await sendPasswordReset(email);
    setLoading(false);
    if (err) { setError(translateAuthError(err.message)); return; }
    setInfo(`أُرسل رابط إعادة التعيين إلى ${email}. افتحه من بريدك ثم اضغط زر «تغيير كلمة المرور» بعد الرجوع.`);
  };

  return (
    <AuthShell title="استعادة كلمة المرور" onBack={onBack}>
      <form onSubmit={submit}>
        <input className={inputCls} placeholder="البريد الإلكتروني" type="email" value={email} onChange={(e) => setEmail(e.target.value)} dir="ltr" />
        {errMsg(error)}
        {okMsg(info)}
        <button type="submit" disabled={loading} className={`${btnCls} bg-[var(--app-primary)]`}>
          {loading ? 'جاري الإرسال…' : 'أرسل رابط الاستعادة'}
        </button>
      </form>
    </AuthShell>
  );
}

/* ============ شاشة تغيير كلمة المرور (بعد فتح رابط الاستعادة) ============ */
export function ResetPasswordScreen({ onSuccess }) {
  const [p1, setP1] = useState('');
  const [p2, setP2] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setInfo('');
    if (p1.length < 6) { setError('كلمة المرور يجب ألا تقل عن 6 أحرف.'); return; }
    if (p1 !== p2) { setError('كلمتا المرور غير متطابقتين.'); return; }
    setLoading(true);
    const { error: err } = await supabase.auth.updateUser({ password: p1 });
    setLoading(false);
    if (err) { setError(translateAuthError(err.message)); return; }
    setInfo('تم تحديث كلمة المرور بنجاح.');
    setTimeout(onSuccess, 1500);
  };

  return (
    <AuthShell title="تغيير كلمة المرور" subtitle="بعد فتح رابط الاستعادة من بريدك.">
      <form onSubmit={submit}>
        <input className={inputCls} placeholder="كلمة المرور الجديدة" type="password" value={p1} onChange={(e) => setP1(e.target.value)} dir="ltr" />
        <input className={inputCls} placeholder="تأكيد كلمة المرور" type="password" value={p2} onChange={(e) => setP2(e.target.value)} dir="ltr" />
        {errMsg(error)}
        {okMsg(info)}
        <button type="submit" disabled={loading} className={`${btnCls} bg-[var(--app-primary)]`}>
          {loading ? 'جاري الحفظ…' : 'حفظ كلمة المرور'}
        </button>
      </form>
    </AuthShell>
  );
}

/* ============ شاشة callback روابط البريد (تأكيد/استعادة) ============ */
export function AuthCallbackScreen({ state, onDismiss, onResend }) {
  const [email, setEmail] = useState('');
  const [resending, setResending] = useState(false);
  const [resendMsg, setResendMsg] = useState('');

  const doResend = async () => {
    if (!email.trim()) { setResendMsg('أدخل البريد الإلكتروني أولًا.'); return; }
    setResending(true); setResendMsg('');
    const { error: err } = await resendConfirmation(email.trim());
    setResending(false);
    if (err) setResendMsg(translateAuthError(err.message));
    else setResendMsg('أُرسل رابط تأكيد جديد إلى بريدك.');
  };

  const loading = !state || state.status === 'loading';
  const success = state && state.status === 'success';
  const error = state && state.status === 'error';

  return (
    <div className="min-h-screen bg-[var(--app-bg)] text-[var(--app-text)] px-4 py-8 flex items-start justify-center">
      <div className="w-full max-w-sm">
        <div className="rounded-2xl bg-[var(--app-surface)] border border-[var(--app-border)] shadow-xs p-6 text-center">
          {loading && (
            <>
              <div className="mx-auto mb-4 h-12 w-12 rounded-full border-4 border-[var(--app-primary)] border-t-transparent animate-spin" aria-hidden="true" />
              <h1 className="text-xl font-extrabold mb-2">جاري التحقق من الرابط…</h1>
              <p className="text-sm text-[var(--app-text-muted)]">يرجى الانتظار.</p>
            </>
          )}
          {success && (
            <>
              <div className="mx-auto mb-4 h-12 w-12 rounded-full bg-emerald-500/15 text-emerald-600 flex items-center justify-center text-2xl" aria-hidden="true">✓</div>
              <h1 className="text-xl font-extrabold mb-2">
                {state.type === 'recovery' ? 'تم التحقق من الرابط' : 'تم تأكيد بريدك الإلكتروني بنجاح'}
              </h1>
              <p className="text-sm text-[var(--app-text-muted)] mb-4">
                {state.type === 'recovery' ? 'أدخل كلمة مرور جديدة.' : 'يمكنك الآن تسجيل الدخول.'}
              </p>
              <button onClick={onDismiss} className="w-full min-h-[48px] rounded-xl py-3 font-bold text-white bg-[var(--app-primary)]">
                العودة إلى UNIWAY
              </button>
            </>
          )}
          {error && (
            <>
              <div className="mx-auto mb-4 h-12 w-12 rounded-full bg-red-500/15 text-red-600 flex items-center justify-center text-2xl" aria-hidden="true">!</div>
              <h1 className="text-xl font-extrabold mb-2">تعذر التحقق من الرابط</h1>
              <p className="text-sm text-[var(--app-text-muted)] mb-4">{state.message || 'الرابط منتهي أو غير صالح.'}</p>
              <div className="space-y-2">
                <input
                  className="w-full rounded-xl border border-[var(--app-border)] bg-[var(--app-bg)] px-3 py-2 text-sm"
                  placeholder="البريد الإلكتروني (لإعادة الإرسال)"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  dir="ltr"
                />
                <button
                  onClick={doResend}
                  disabled={resending}
                  className="w-full min-h-[44px] rounded-xl py-2 font-bold border border-[var(--app-border)] bg-[var(--app-surface)]"
                >
                  {resending ? 'جاري الإرسال…' : 'إعادة إرسال رابط التأكيد'}
                </button>
                {resendMsg && <p className="text-xs text-[var(--app-text-muted)]">{resendMsg}</p>}
                <button onClick={onDismiss} className="w-full min-h-[44px] rounded-xl py-2 font-bold text-[var(--app-primary)]">
                  العودة إلى UNIWAY
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/* ============ شاشة الملف الشخصي للحساب المُسجّل ============ */
export function ProfileScreen({ user, profile, onProfileRefresh, onSignedOut, onOpenHelp }) {
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [college, setCollege] = useState('');
  const [branch, setBranch] = useState('');
  const [deptOfficial, setDeptOfficial] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [department, setDepartment] = useState(profile?.department || '');
  const [academicLevel, setAcademicLevel] = useState(profile?.academic_level || '');
  const [academicHint, setAcademicHint] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  // استرجاع الاختيار المحفوظ: academic_* أولًا ثم department القديم — بلا تخمين عند تكرار الاسم
  useEffect(() => {
    const r = resolveAcademicProfile(profile);
    setCollege(r.college || '');
    setBranch(r.branch || '');
    setDeptOfficial(r.department || '');
    setSpecialization(r.specialization || '');
    setDepartment(r.savedDepartment || '');
    setAcademicLevel(r.academicLevel || '');
    if (r.ambiguous) {
      setAcademicHint(r.savedDepartment
        ? `القيمة المحفوظة «${r.savedDepartment}» تطابق أكثر من قسم. اختر الكلية والبرنامج والقسم لتأكيد المسار؛ لا نخمّن القسم تلقائيًا.`
        : 'اختر القسم لتأكيد مسارك الأكاديمي.');
    } else if (r.unmatched && r.savedDepartment) {
      setAcademicHint(`القيمة المحفوظة «${r.savedDepartment}» غير موجودة في قوائم الكليات الموثقة. اختر من القوائم لتحديثها.`);
    } else {
      setAcademicHint('');
    }
  }, [profile?.id, profile?.role, profile?.department, profile?.academic_college, profile?.academic_branch, profile?.academic_department, profile?.academic_section, profile?.academic_level]);

  const isWaiting = profile?.account_status === 'pending';
  const isRejected = profile?.account_status === 'rejected';

  const save = async () => {
    setError(''); setInfo(''); setLoading(true);
    const academicFields = buildAcademicSave(profile?.role, {
      college, branch, department: deptOfficial, specialization, academicLevel, savedDepartment: department,
    });
    const res = await updateOwnProfile(user.id, { fullName, phone, ...academicFields });
    setLoading(false);
    if (!res.ok) { setError(res.error || 'تعذر الحفظ.'); return; }
    if (typeof onProfileRefresh === 'function') await onProfileRefresh();
    if (res.partial) {
      const missing = [];
      if (res.partial.includes('academic_fields')) missing.push('الكلية/البرنامج/القسم/التخصص (أعمدة أكاديمية جديدة)');
      if (res.partial.includes('academic_level')) missing.push('الفرقة (academic_level)');
      setInfo(`حُفظت بياناتك المتاحة. لم يُحفظ: ${missing.join(' و')} — يتطلب تحديث قاعدة البيانات (migration-20) — راجع AGENT_HANDOFF.`);
    } else {
      setInfo('حُفظت بياناتك.');
    }
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    if (onSignedOut) onSignedOut();
  };

  return (
    <AuthShell title="حسابي" subtitle={user.email}>
      <div className="rounded-2xl p-4 bg-[var(--app-surface)] border border-[var(--app-border)] mb-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm text-[var(--app-text-muted)]">النوع</span>
          <span className="text-sm font-bold">{ROLE_LABELS[profile?.role] || 'غير معروف'}</span>
        </div>
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm text-[var(--app-text-muted)]">الحالة</span>
          <span className={`text-sm font-bold ${isRejected ? 'text-red-500' : ''}`}>
            {STATUS_LABELS[profile?.account_status] || '—'}
          </span>
        </div>
        {profile?.student_code && (
          <div className="flex items-center justify-between">
            <span className="text-sm text-[var(--app-text-muted)]">الرقم الجامعي</span>
            <span className="text-sm font-bold" dir="ltr">{profile.student_code}</span>
          </div>
        )}
        {profile?.employee_code && (
          <div className="flex items-center justify-between">
            <span className="text-sm text-[var(--app-text-muted)]">الرقم الوظيفي</span>
            <span className="text-sm font-bold" dir="ltr">{profile.employee_code}</span>
          </div>
        )}
      </div>

      {isWaiting && (
        <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 px-4 py-3 text-sm mb-4">
          حسابك بانتظار موافقة الإدارة — ستعمل حاليًا بصلاحيات الزائر حتى القبول.
        </div>
      )}
      {isRejected && (
        <div className="rounded-xl bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-300 px-4 py-3 text-sm mb-4">
          حُبس حسابك من الإدارة. يمكنك الاستمرار كزائر أو تسجيل الخروج.
        </div>
      )}

      <label className="block text-sm mb-1 font-semibold">الاسم الكامل</label>
      <input className={inputCls} value={fullName} onChange={(e) => setFullName(e.target.value)} />
      <label className="block text-sm mb-1 font-semibold">رقم الموبايل</label>
      <input className={inputCls} value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" />

      {profile?.role === 'student' && (
        <>
          <label className="block text-sm mb-1 font-semibold">الكلية</label>
          <select className={inputCls} value={college} onChange={(e) => { setCollege(e.target.value); setBranch(''); setDeptOfficial(''); setSpecialization(''); }} aria-label="الكلية">
            <option value="">— اختر الكلية (اختياري) —</option>
            {COLLEGES.map((c) => (<option key={c} value={c}>{c}</option>))}
          </select>
          {college && (
            <>
              <label className="block text-sm mb-1 font-semibold">البرنامج / الفرع</label>
              <select className={inputCls} value={branch} onChange={(e) => { setBranch(e.target.value); setDeptOfficial(''); setSpecialization(''); }} aria-label="البرنامج">
                <option value="">— اختر البرنامج (اختياري) —</option>
                {branchesForCollege(college).map((b) => (<option key={b} value={b}>{b}</option>))}
              </select>
            </>
          )}
          {branch && (
            <>
              <label className="block text-sm mb-1 font-semibold">القسم</label>
              <select className={inputCls} value={deptOfficial} onChange={(e) => { setDeptOfficial(e.target.value); setSpecialization(''); }} aria-label="القسم">
                <option value="">— اختر القسم (اختياري) —</option>
                {departmentsForBranch(branch).map((d) => (<option key={d} value={d}>{d}</option>))}
              </select>
            </>
          )}
          {deptOfficial && (
            <>
              <label className="block text-sm mb-1 font-semibold">التخصص</label>
              <select className={inputCls} value={specialization} onChange={(e) => setSpecialization(e.target.value)} aria-label="التخصص">
                <option value="">— اختر التخصص (اختياري) —</option>
                {specializationsFor(branch, deptOfficial).map((sp) => (<option key={sp} value={sp}>{sp}</option>))}
              </select>
            </>
          )}
          <label className="block text-sm mb-1 font-semibold">الفرقة (المستوى الأكاديمي)</label>
          <select className={inputCls} value={academicLevel} onChange={(e) => setAcademicLevel(e.target.value)} aria-label="الفرقة">
            <option value="">— اختر الفرقة —</option>
            {ACADEMIC_LEVELS.map((l) => (<option key={l} value={l}>{l}</option>))}
          </select>
        </>
      )}

      {profile?.role === 'faculty' && (
        <>
          <label className="block text-sm mb-1 font-semibold">الكلية</label>
          <select className={inputCls} value={college} onChange={(e) => { setCollege(e.target.value); setBranch(''); setDeptOfficial(''); }} aria-label="الكلية">
            <option value="">— اختر الكلية (اختياري) —</option>
            {COLLEGES.map((c) => (<option key={c} value={c}>{c}</option>))}
          </select>
          {college && (
            <>
              <label className="block text-sm mb-1 font-semibold">البرنامج / الفرع</label>
              <select className={inputCls} value={branch} onChange={(e) => { setBranch(e.target.value); setDeptOfficial(''); }} aria-label="البرنامج">
                <option value="">— اختر البرنامج (اختياري) —</option>
                {branchesForCollege(college).map((b) => (<option key={b} value={b}>{b}</option>))}
              </select>
            </>
          )}
          {branch && (
            <>
              <label className="block text-sm mb-1 font-semibold">القسم / الإدارة</label>
              <select className={inputCls} value={deptOfficial} onChange={(e) => setDeptOfficial(e.target.value)} aria-label="القسم">
                <option value="">— اختر القسم (اختياري) —</option>
                {departmentsForBranch(branch).map((d) => (<option key={d} value={d}>{d}</option>))}
              </select>
            </>
          )}
        </>
      )}

      {academicHint && (
        <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 px-3 py-2 text-xs mb-3">
          {academicHint}
        </div>
      )}

      {profile?.role === 'employee' && (
        <>
          <label className="block text-sm mb-1 font-semibold">القسم / الإدارة</label>
          <input className={inputCls} value={department} onChange={(e) => setDepartment(e.target.value)} placeholder="القسم / الإدارة (نص حر)" aria-label="القسم" />
        </>
      )}

      {errMsg(error)}
      {okMsg(info)}
      <button onClick={save} disabled={loading} className={`${btnCls} bg-[var(--app-primary)] mb-3`}>
        {loading ? 'جاري الحفظ…' : 'حفظ البيانات'}
      </button>

      <button
        onClick={() => onOpenHelp && onOpenHelp()}
        className="w-full text-center text-sm text-[var(--app-text-muted)] underline py-2"
      >
        مشكلة؟ تواصل مع الدعم الفني
      </button>
      <button onClick={signOut} className="w-full rounded-xl py-3 mt-2 border border-[var(--app-border)] bg-[var(--app-surface)] text-sm font-semibold">
        تسجيل الخروج
      </button>
    </AuthShell>
  );
}

/* ============ Router صغير لإدارة شاشات الحساب (مع مسودة تسجيل محفوظة) ============ */
const EMPTY_DRAFT = { fullName: '', phone: '', email: '', password: '', code: '', dept: '' };

export function AuthFlow({ flow, setFlow, user, profile, onProfileRefresh, onSignedOut, onOpenHelp }) {
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const setDraftField = (key, value) => setDraft((d) => ({ ...d, [key]: value }));
  const clearDraft = () => setDraft(EMPTY_DRAFT); // يُستدعى عند إلغاء العملية بالكامل فقط

  switch (flow) {
    case 'auth-home':
      return <AuthHomeScreen
        onGoLogin={() => setFlow('login')}
        onGoCreate={() => { clearDraft(); setFlow('choose'); }}
        onBack={() => { clearDraft(); setFlow(null); }}
      />;
    case 'choose':
      return <ChooseAccountTypeScreen
        onPick={(role) => (role === 'guest' ? setFlow(null) : setFlow(`signup:${role}`))}
        onBack={() => setFlow('auth-home')}
      />;
    case 'login':
      return <LoginScreen
        onBack={() => setFlow('auth-home')}
        onNeedConfirmation={(email) => setFlow({ type: 'confirm', email })}
        onForgot={(email) => setFlow({ type: 'forgot', email })}
        onNeedSignup={() => setFlow('choose')}
      />;
    case (typeof flow === 'string' && flow === 'forgot') ? 'forgot' : (flow && flow.type === 'forgot') ? 'forgot_obj' : '__noop__':
      return <ForgotPasswordScreen
        initialEmail={flow.email || (typeof flow === 'string' ? '' : '')}
        onBack={() => setFlow('login')}
      />;
    case 'reset-password':
      return <ResetPasswordScreen onSuccess={() => setFlow('login')} />;
    case 'role-choice':
      return <RoleChoiceScreen onDone={() => onProfileRefresh?.()} user={user} />;
    default:
      if (typeof flow === 'string' && flow.startsWith('signup:')) {
        const role = flow.split(':')[1];
        return <SignupScreen
          role={role}
          draft={draft}
          onDraftChange={setDraftField}
          onBack={() => setFlow('choose')}
          onDone={() => setFlow('login')}
        />;
      }
      if (flow && flow.type === 'confirm') {
        return <ConfirmEmailScreen email={flow.email} onBack={() => setFlow('login')} />;
      }
      if (flow && flow.type === 'forgot') {
        return <ForgotPasswordScreen initialEmail={flow.email} onBack={() => setFlow('login')} />;
      }
      if (flow && flow.type === 'profile' && user) {
        return <ProfileScreen
          user={user}
          profile={profile}
          onProfileRefresh={onProfileRefresh}
          onSignedOut={onSignedOut}
          onOpenHelp={onOpenHelp}
        />;
      }
      return null;
  }
}
