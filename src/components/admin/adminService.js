// خدمة الإدارة — تستدعي فقط RPCs SECURITY DEFINER المحمية بـ is_uniway_admin()
// لا وصول مباشر للجداول، ولا مفتاح secret في الواجهة (مفتاح publishable فقط في supabase.js)
import { supabase } from '../../lib/supabase.js';

const call = async (fn, payload) => {
  const { data, error } = payload
    ? await supabase.rpc(fn, payload)
    : await supabase.rpc(fn);
  if (error) throw error;
  return data;
};

export const translateAdminError = (msg = '') => {
  if (String(msg).includes('UNIWAY_ADMIN: غير مصرح')) return 'غير مصرح لك بهذه العملية';
  if (String(msg).includes('UNIWAY_ADMIN: المستخدم غير موجود')) return 'المستخدم غير موجود';
  if (String(msg).includes('UNIWAY_ADMIN: الحساب مقبول مسبقاً')) return 'الحساب مقبول مسبقاً — لا تكرار موافقة';
  if (String(msg).includes('UNIWAY_ADMIN: الحساب بنفس الحالة')) return 'الحساب بنفس الحالة بالفعل';
  if (String(msg).includes('UNIWAY_ADMIN: الحساب بنفس حالة التعطيل')) return 'الحساب بنفس حالة التعطيل بالفعل';
  if (String(msg).includes('UNIWAY_ADMIN: حالة غير صحيحة')) return 'حالة غير صحيحة';
  if (String(msg).includes('UNIWAY_ADMIN: حالة تذكرة غير صحيحة')) return 'حالة تذكرة غير صحيحة';
  if (String(msg).includes('UNIWAY_ADMIN: التذكرة غير موجودة')) return 'التذكرة غير موجودة';
  if (String(msg).includes('permission denied')) return 'غير مصرح لك بهذه العملية';
  return 'حدث خطأ أثناء تنفيذ العملية';
};

export const adminGetStats     = () => call('admin_get_stats');
export const adminListProfiles = ({ search = '', role = '', status = '' } = {}) =>
  call('admin_list_profiles', {
    p_search: search || null, p_role: role || null, p_status: status || null,
  });
export const adminSetStatus    = (userId, status, reason) =>
  call('admin_set_account_status', { p_target: userId, p_status: status, p_reason: reason || null });
export const adminSetDisabled  = (userId, disabled, reason) =>
  call('admin_set_account_disabled', { p_target: userId, p_disabled: disabled, p_reason: reason || null });
export const adminListActivity = (limit = 100) => call('admin_list_activity', { p_limit: limit });
export const adminListTickets  = () => call('admin_list_tickets');
export const adminUpdateTicket = (ticketId, status, reply) =>
  call('admin_update_ticket', { p_ticket: ticketId, p_status: status, p_reply: reply || null });

export const roleLabel   = { student: 'طالب', faculty: 'هيئة تدريس', employee: 'موظف', admin: 'إدارة' };
export const statusLabel = { pending: 'بانتظار موافقة', approved: 'مقبول', rejected: 'مرفوض' };
export const ticketStatusLabel = { new: 'جديدة', in_review: 'قيد المراجعة', resolved: 'حُلّت' };
export const actionLabel = {
  approve: 'موافقة', reject: 'رفض', disable: 'تعطيل حساب', enable: 'تفعيل حساب',
  promote_admin: 'ترقية لإدارة', demote_admin: 'إزالة من الإدارة', status_change: 'تغيير حالة', other: 'أخرى',
};
