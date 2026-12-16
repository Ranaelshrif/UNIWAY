// ============================================================
// UNIWAY — خدمة الحسابات (Supabase Auth + profiles)
// ============================================================
import { Capacitor } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { supabase } from '../lib/supabase.js';

// رابط deep link لتطبيق الهاتف — يجب إضافته أيضًا في Supabase > Authentication > Redirect URLs
const NATIVE_AUTH_CALLBACK = 'com.uniway.app://auth-callback';

export const ROLE_LABELS = {
  student: 'طالب',
  faculty: 'عضو هيئة تدريس',
  employee: 'موظف',
  guest: 'زائر',
};

export const STATUS_LABELS = {
  pending: 'بانتظار موافقة الإدارة',
  approved: 'مقبول',
  rejected: 'مرفوض',
};

/**
 * جلب ملف المستخدم الحالي من جدول profiles.
 * يعيد null إذا لم يوجد صف (مثلاً حساب قديم أُنشئ قبل تفعيل الـ Trigger).
 */
export async function fetchProfile(userId) {
  if (!userId) return null;
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();
  if (error) {
    console.warn('UNIWAY auth: تعذر قراءة الملف الشخصي', error.message);
    return null;
  }
  return data;
}

/**
 * تحديث الحقول الشخصية المسموح بها فقط (RLS + Trigger يحجبان الباقي).
 */
export async function updateOwnProfile(userId, fields) {
  const ACADEMIC_FIELDS = [
    ['academicCollege', 'academic_college'],
    ['academicBranch', 'academic_branch'],
    ['academicDepartment', 'academic_department'],
    ['academicSection', 'academic_section'],
  ];

  const build = ({ newColumns = true, level = true } = {}) => {
    const allowed = {};
    if (typeof fields.fullName === 'string') {
      allowed.full_name = fields.fullName.trim();
      allowed.display_name = fields.fullName.trim();
    }
    if (typeof fields.phone === 'string') allowed.phone = fields.phone.trim();
    if (typeof fields.department === 'string') allowed.department = fields.department.trim();
    if (level && typeof fields.academicLevel === 'string') {
      allowed.academic_level = fields.academicLevel.trim();
    }
    if (newColumns) {
      for (const [key, column] of ACADEMIC_FIELDS) {
        if (typeof fields[key] === 'string') allowed[column] = fields[key].trim();
      }
    }
    return allowed;
  };

  const attempt = async (allowed) => {
    const { error } = await supabase.from('profiles').update(allowed).eq('id', userId);
    return error || null;
  };

  const isAcademicRejection = (error) => {
    const msg = (error && error.message) || '';
    const code = error && error.code;
    return code === 'PGRST204'
      || /academic_(college|branch|department|section|level)|permission denied for (table|column)|column .* does not exist/i.test(msg);
  };

  const hadNewCols = ACADEMIC_FIELDS.some(([key]) => typeof fields[key] === 'string');
  const hadLevel = typeof fields.academicLevel === 'string';

  const full = build({ newColumns: true, level: true });
  if (Object.keys(full).length === 0) return { ok: false, error: 'لا يوجد تغيير' };

  let error = await attempt(full);
  if (!error) return { ok: true, error: null };
  if (!isAcademicRejection(error)) return { ok: false, error: error.message };

  const dropped = [];

  // 1) إسقاط الأعمدة الجديدة فقط (إن وُجدت) مع إبقاء academic_level
  if (hadNewCols) {
    dropped.push('academic_fields');
    const mid = build({ newColumns: false, level: true });
    if (Object.keys(mid).length === 0) return { ok: false, error: error.message };
    error = await attempt(mid);
    if (!error) return { ok: true, error: null, partial: dropped.join(',') };
    if (!isAcademicRejection(error)) return { ok: false, error: error.message };
    if (!hadLevel) return { ok: false, error: error.message };
  }

  // 2) إسقاط academic_level أيضًا (grant/column غير متاح) مع إبقاء الحقول القديمة
  if (hadLevel) {
    dropped.push('academic_level');
    const legacy = build({ newColumns: false, level: false });
    if (Object.keys(legacy).length === 0) return { ok: false, error: error.message };
    error = await attempt(legacy);
    if (!error) return { ok: true, error: null, partial: dropped.join(',') };
    return { ok: false, error: error.message };
  }

  return { ok: false, error: error.message };
}

/** رسائل الأخطاء الشائعة بصياغة عربية */
export function translateAuthError(rawMessage = '') {
  const msg = rawMessage.toLowerCase();
  if (msg.includes('email not confirmed')) return 'البريد الإلكتروني غير مُؤكَّد — افتح رابط التأكيد المُرسَل إلى بريدك أولًا.';
  if (msg.includes('invalid login credentials')) return 'البريد الإلكتروني أو كلمة المرور غير صحيحة.';
  if (msg.includes('user already registered')) return 'هذا البريد مسجَّل بالفعل.';
  if (msg.includes('password should be')) return 'كلمة المرور قصيرة — استخدم 6 أحرف أو أكثر.';
  if (msg.includes('unable to validate email')) return 'صيغة البريد الإلكتروني غير سليمة.';
  if (msg.includes('failed to fetch') || msg.includes('networkerror') || msg.includes('network error')) return 'تعذر الاتصال بالخادم — تحقق من اتصال الإنترنت ثم أعد المحاولة.';
  if (msg.includes('session not found') || msg.includes('invalid session')) return 'انتهت الجلسة — أعد تسجيل الدخول.';
  if (msg.includes('email_address_invalid') || msg.includes('invalid email')) return 'صيغة البريد الإلكتروني غير سليمة.';
  if (msg.includes('same password')) return 'كلمة المرور الجديدة مطابقة للحالية — اختر كلمة مرور جديدة.';
  // أخطاء البريد قبل الفرع العام لأن رسالتها تحتوي "rate limit" أيضًا
  if (msg.includes('over_email_send_rate_limit')) return 'تم إرسال رابط للتو — انتظر دقيقة ثم أعد الإرسال.';
  if (msg.includes('email_provider_rate_limit') || msg.includes('email rate limit')) return 'وصلنا لأقصى عدد رسائل بريد مؤقتًا — حاول بعد قليل.';
  if (msg.includes('user already registered')) return 'هذا البريد مسجَّل بالفعل — سجّل الدخول أو اطلب إعادة إرسال رابط التأكيد.';
  if (msg.includes('signup is disabled') || msg.includes('signups not allowed') || msg.includes('signup disabled')) return 'التسجيل معطّل حاليًا — تواصل مع الإدارة.';
  if (msg.includes('error sending') || msg.includes('sending confirmation') || msg.includes('confirmation email')) return 'تم إنشاء الحساب لكن تعذر إرسال رسالة التأكيد — استخدم «إعادة إرسال رابط التأكيد».';
  if (msg.includes('weak password')) return 'كلمة المرور قصيرة — استخدم 6 أحرف أو أكثر.';
  // لا تكشف تفاصيل تقنية حساسة للمستخدم (تُسجَّل في console فقط)
  console.warn('UNIWAY auth error (raw):', rawMessage);
  if (msg.includes('rate limit') || msg.includes('too many')) return 'محاولات كثيرة — انتظر قليلًا ثم أعد المحاولة.';
  return rawMessage || 'حدث خطأ غير متوقع — حاول مرة أخرى.';
}

/** رابط العودة بعد التأكيد/الاستعادة: التطبيق على الهاتف عبر deep link، والويب كما كان */
export function getAuthRedirectUrl() {
  if (Capacitor.isNativePlatform()) return NATIVE_AUTH_CALLBACK;
  const origin = (typeof window !== 'undefined' && window.location && window.location.origin)
    ? window.location.origin
    : '';
  return origin ? `${origin}/` : '/';
}

let lastHandledAuthUrl = '';

/**
 * يعالج رابط المصادقة القادم من البريد (implicit flow: التوكنات في الهاش).
 * يعيد null إذا لم يكن الرابط لهذا التطبيق أو سبق معالجته.
 */
export async function handleAuthCallbackUrl(rawUrl) {
  if (!rawUrl || !rawUrl.startsWith(NATIVE_AUTH_CALLBACK) || rawUrl === lastHandledAuthUrl) return null;
  lastHandledAuthUrl = rawUrl;

  const [base, fragment = ''] = rawUrl.split('#');
  const query = base.split('?')[1] || '';
  const params = new URLSearchParams(`${query}&${fragment}`);

  const errorCode = params.get('error_code');
  const errorText = params.get('error_description') || params.get('error');
  if (errorText) {
    if (errorCode === 'otp_expired') return { type: 'error', message: 'انتهت صلاحية رابط التأكيد أو سبق استخدامه — اطلب رابطًا جديدًا.' };
    return { type: 'error', message: translateAuthError(errorText.replace(/\+/g, ' ')) };
  }

  // PKCE flow: Supabase returns ?code=... (default in recent supabase-js versions)
  const code = params.get('code');
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) return { type: 'error', message: translateAuthError(error.message) };
    return { type: params.get('type') === 'recovery' ? 'recovery' : 'signup' };
  }

  // Implicit flow: tokens in the hash
  const accessToken = params.get('access_token');
  const refreshToken = params.get('refresh_token');
  if (!accessToken || !refreshToken) {
    return { type: 'error', message: 'تعذر قراءة رابط التأكيد — اطلب رابطًا جديدًا.' };
  }

  const { error } = await supabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken });
  if (error) return { type: 'error', message: translateAuthError(error.message) };
  return { type: params.get('type') === 'recovery' ? 'recovery' : 'signup' };
}

/**
 * يربط استقبال روابط التطبيق (الإطلاق البارد + أثناء التشغيل) على الهاتف فقط.
 * onRecovery تُستدعى عند رابط استعادة كلمة المرور.
 */
export function initNativeAuthCallbacks(onRecovery, onStatus) {
  if (!Capacitor.isNativePlatform()) return () => {};

  let disposed = false;
  const handle = async (url) => {
    try {
      onStatus?.({ status: 'loading' });
      const result = await handleAuthCallbackUrl(url);
      if (!result || disposed) { onStatus?.(null); return; }
      Browser.close().catch(() => {}); // إغلاق نافذة Google/الرابط بعد العودة للتطبيق
      if (result.type === 'error') {
        onStatus?.({ status: 'error', message: result.message });
      } else if (result.type === 'recovery') {
        // لا نُبقي overlay يحجب شاشة تغيير كلمة المرور — شاشة reset-password هي الواجهة
        onStatus?.(null);
        onRecovery?.();
      } else {
        onStatus?.({ status: 'success', type: 'signup', message: 'تم تأكيد بريدك الإلكتروني بنجاح.' });
      }
    } catch (err) {
      console.warn('UNIWAY auth callback failed', err?.message);
      onStatus?.({ status: 'error', message: 'تعذر إكمال التحقق — حاول مرة أخرى.' });
    }
  };

  CapacitorApp.getLaunchUrl().then((res) => { if (res?.url) handle(res.url); }).catch(() => {});
  const listenerPromise = CapacitorApp.addListener('appUrlOpen', (event) => handle(event.url));

  return () => {
    disposed = true;
    listenerPromise.then((listener) => listener.remove()).catch(() => {});
  };
}

/**
 * التسجيل: يُرسل رابط تأكيد بريدي حصراً (بدون OTP/SMS).
 * role: 'student' | 'faculty' | 'employee'
 * ملاحظة: role وstatus لا يُحدَّدان من الواجهة الحرة — يُمَرَّر requested_role فقط يعالجه Trigger الـDB.
 */
export async function signUpWithRole({ email, password, role, fullName, phone, studentCode, employeeCode, department }) {
  return supabase.auth.signUp({
    email: email.trim(),
    password,
    options: {
      emailRedirectTo: getAuthRedirectUrl(),
      data: {
        requested_role: role,
        full_name: (fullName || '').trim(),
        phone: (phone || '').trim(),
        student_code: (studentCode || '').trim(),
        employee_code: (employeeCode || '').trim(),
        department: (department || '').trim(),
      },
    },
  });
}

/** إعادة إرسال رابط تأكيد التسجيل */
export async function resendConfirmation(email) {
  return supabase.auth.resend({
    type: 'signup',
    email: email.trim(),
    options: { emailRedirectTo: getAuthRedirectUrl() },
  });
}

/** رابط نسيان كلمة المرور */
export async function sendPasswordReset(email) {
  return supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: getAuthRedirectUrl(),
  });
}

/**
 * تسجيل الدخول بحساب Google (بديل لتسجيل البريد وكلمة المرور).
 * الويب: إعادة توجيه كاملة. الهاتف: فتح صفحة Google في Custom Tab ثم العودة عبر deep link.
 */
export async function signInWithGoogle() {
  const native = Capacitor.isNativePlatform();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: getAuthRedirectUrl(),
      skipBrowserRedirect: native,
    },
  });
  if (error) return { ok: false, error: error.message };
  if (native && data?.url) {
    try {
      await Browser.open({ url: data.url });
    } catch (err) {
      return { ok: false, error: err?.message || 'تعذر فتح صفحة Google' };
    }
  }
  return { ok: true, error: null };
}

/**
 * اختيار الصفة لأول مرة (حسابات Google فقط). تُدار صلاحيتها داخل الدالة في قاعدة البيانات.
 * role: 'student' | 'faculty' | 'guest'
 */
export async function chooseAccountRole(role) {
  const { error } = await supabase.rpc('choose_account_role', { p_role: role });
  return { ok: !error, error: error ? error.message : null };
}
