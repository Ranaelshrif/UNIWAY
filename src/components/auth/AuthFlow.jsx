// ============================================================
// UNIWAY — AuthFlow: شاشات الحسابات (تسجيل/دخول/تأكيد/استعادة/ملف شخصي)
// ============================================================
import React, { useState, useEffect } from 'react';
import { Eye, EyeOff, UserPlus, LogIn, GraduationCap, Briefcase, Presentation, User } from 'lucide-react';
import {
 supabase
} from '../../lib/supabase.js';
import {
  ROLE_LABELS, STATUS_LABELS, fetchProfile, updateOwnProfile,
  translateAuthError, signUpWithRole, resendConfirmation, sendPasswordReset,
} from '../../auth/authService.js';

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

  const submit = async (e) => {
    e.preventDefault();
    if (done) return;
    setError(''); setInfo('');
    if (!email.trim() || !password) { setError('أدخل البريد وكلمة المرور.'); return; }
    if (password.length < 6) { setError('كلمة المرور يجب ألا تقل عن 6 أحرف.'); return; }
    if (!fullName.trim()) { setError('أدخل الاسم الكامل.'); return; }
    setLoading(true);
    const { error: err } = await signUpWithRole({
      email, password, role, fullName, phone,
      studentCode: role === 'student' ? code : '',
      employeeCode: role === 'employee' ? code : '',
      department: (role === 'faculty' || role === 'employee') ? dept : '',
    });
    setLoading(false);
    if (err) { setError(translateAuthError(err.message)); return; }
    setInfo(role === 'student'
      ? 'تم إنشاء حسابك — أرسلنا رابط تأكيد إلى بريدك؛ افتحه ثم سجّل الدخول.'
      : 'تم إنشاء حسابك — أرسلنا رابط تأكيد إلى بريدك. بعد تأكيد البريد سيكون حسابك بانتظار موافقة الإدارة، وسنعلمك بحالته.');
    setDone(true); // رسالة النجاح تبقى حتى ينتقل المستخدم يدويًا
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

/* ============ شاشة الملف الشخصي للحساب المُسجّل ============ */
export function ProfileScreen({ user, profile, onSignedOut, onOpenHelp }) {
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const isWaiting = profile?.account_status === 'pending';
  const isRejected = profile?.account_status === 'rejected';

  const save = async () => {
    setError(''); setInfo(''); setLoading(true);
    const res = await updateOwnProfile(user.id, { fullName, phone });
    setLoading(false);
    if (!res.ok) { setError(res.error || 'تعذر الحفظ.'); return; }
    setInfo('حُفظت بياناتك.');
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
