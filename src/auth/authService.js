// ============================================================
// UNIWAY — خدمة الحسابات (Supabase Auth + profiles)
// ============================================================
import { supabase } from '../lib/supabase.js';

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
  const allowed = {};
  if (typeof fields.fullName === 'string') {
    allowed.full_name = fields.fullName.trim();
    allowed.display_name = fields.fullName.trim();
  }
  if (typeof fields.phone === 'string') allowed.phone = fields.phone.trim();
  if (Object.keys(allowed).length === 0) return { ok: false, error: 'لا يوجد تغيير' };
  const { error } = await supabase
    .from('profiles')
    .update(allowed)
    .eq('id', userId);
  return { ok: !error, error: error ? error.message : null };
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
  // لا تكشف تفاصيل تقنية حساسة للمستخدم (تُسجَّل في console فقط)
  console.warn('UNIWAY auth error (raw):', rawMessage);
  if (msg.includes('rate limit') || msg.includes('too many')) return 'محاولات كثيرة — انتظر قليلًا ثم أعد المحاولة.';
  if (msg.includes('email rate limit')) return 'وصلنا لأقصى عدد رسائل مؤقتًا — انتظر قليلاً ثم أعد الإرسال.';
  if (msg.includes('over_email_send_rate_limit')) return 'تُرسِل رابطًا الآن — انتظر دقيقة ثم أعد الإرسال.';
  return rawMessage || 'حدث خطأ غير متوقع — حاول مرة أخرى.';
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
      emailRedirectTo: `${window.location.origin}/`,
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
    options: { emailRedirectTo: `${window.location.origin}/` },
  });
}

/** رابط نسيان كلمة المرور */
export async function sendPasswordReset(email) {
  return supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: `${window.location.origin}/`,
  });
}
