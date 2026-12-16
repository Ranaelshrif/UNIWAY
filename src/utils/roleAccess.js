// ============================================================
// UNIWAY — طبقة صلاحيات التجارب حسب الدور (Role-Based Access)
// المبدأ: الدور والحالة يُقرآن دائمًا من profiles (السيرفر) —
// لا اعتماد على أي قيمة من الواجهة لإسناد صلاحية.
// ============================================================

export const ROLES = {
  guest: 'guest',
  student: 'student',
  faculty: 'faculty',
  employee: 'employee',
  admin: 'admin',
};

export const ROLE_HOME_LABELS = {
  student: 'تجربة الطالب',
  faculty: 'تجربة هيئة التدريس',
  employee: 'تجربة الموظف',
  admin: 'لوحة الإدارة',
  guest: 'تجربة الزائر',
};

/**
 * استخراج جلسة الدور من (المستخدم + الملف الشخصي).
 * القاعدة المصرح بها:
 * - بلا جلسة → زائر (approved + محدود).
 * - pending / rejected → الدور مُسجّل لكن الصلاحيات المحمية معلّقة
 *   حتى الموافقة (approved) أو (admin، لأن الإدارة موافَقة إداريًا باختصار).
 */
export function resolveRoleSession(user, profile) {
  if (!user) {
    return {
      role: ROLES.guest, roleLabel: ROLE_HOME_LABELS.guest,
      status: null, approved: true, // الزائر لا يحتاج موافقة — يمتلك الوظائف العامة فقط
      isSignedIn: false, isAdmin: false, canAdminPanel: false,
      canPersonalSchedule: false, canProfileEdit: false, waitingApproval: false,
    };
  }
  const role = profile?.role || 'studentCalc';
  const status = profile?.account_status || 'pending';
  // admin bypass: لوحة الإدارة تصنف الأدمين مقبولًا إداريًا (يُنشأ بموافقة يدوية).
  const approved = status === 'approved' || role === 'admin';
  return {
    role,
    roleLabel: ROLE_HOME_LABELS[role] || role,
    status,
    approved,
    isSignedIn: true,
    isAdmin: role === 'admin',
    canAdminPanel: role === 'admin' && profile?.account_disabled !== true,
    // الجدول الشخصي للطالب: يتطلب دخولًا + دور student + موافقة + بيانات قسم/فرقة موثقة
    canPersonalSchedule: role === 'student' && approved,
    canProfileEdit: approved && role !== 'guest',
    waitingApproval: status === 'pending' && role !== 'guest',
    rejected: status === 'rejected',
  };
}

/**
 * التحقّق من وجود إسناد موثوق بين ملف عضو هيئة التدريس وجداول المحاضرات.
 * يطابق الاسم بدقة (بعد إزالة الشارات "د./أ.د/…") — لا افتراض ولا بيانات وهمية.
 */
export function normalizeInstructorName(name = '') {
  let s = String(name).trim();
  // شارات صيغ متوفرة في الجدول: أ.د / د. / د: / د/ (مع أو بدون مسافة)
  s = s.replace(/^(أ\.د|أ.د|د)[:./]?\s*/u, '');
  s = s.replace(/^[.:/\s]+/u, '');
  return s.replace(/\s+/g, ' ');
}

export function facultyAssignedSessions(schedule = [], profile) {
  const src = normalizeInstructorName(profile?.full_name || profile?.display_name || '');
  if (!src) return null; // لا اسم موثوق → مستحيل الإسناد (حالة واضحة لا وهمية)
  return schedule.filter(
    (s) => normalizeInstructorName(s.doctor || '') === src
  );
}

/** نص شريط هوية التجربة في الرئيسية (null = لا شريط) */
export function getRoleBanner(roleSession) {
  if (!roleSession) return null;
  if (roleSession.rejected) {
    return { tone: 'warn', text: 'حسابك مرفوض من الإدارة — البيانات العامة فقط متاحة. راجع قسم «حسابي» للمتابعة.' };
  }
  if (roleSession.waitingApproval) {
    return { tone: 'warn', text: 'حسابك بانتظار موافقة الإدارة — صلاحيات الدور معلّقة حتى الموافقة، وتُعرض البيانات العامة فقط.' };
  }
  if (roleSession.role === 'guest'){
    return { tone: 'info', text: 'أنت تستخدم التطبيق كزائر — معلومات الحرم والاتجاه العام متاحة. الجداول التفصيلية والقاعات والملاحة الداخلية تحتاج حسابًا معتمدًا.' };
  }
  if (roleSession.role === 'student' && roleSession.approved) {
    return { tone: 'plain', text: 'تجربة الطالب — جدولك وخدماتك الطلابية متاحة.' };
  }
  if (roleSession.role === 'faculty' && roleSession.approved) {
    return { tone: 'plain', text: 'تجربة هيئة التدريس — عرض المحاضرات المسندة ومواقع القاعات. تعديل الجداول يتطلب صلاحية إدارية مستقلة.' };
  }
  if (roleSession.role === 'employee' && roleSession.approved) {
    return { tone: 'plain', text: 'تجربة الموظف — الوصول العام للخرائط والبحث والخدمات.' };
  }
  if (roleSession.role === 'admin') {
    return { tone: 'plain', text: 'تجربة الإدارة — لوحة الإدارة متاحة من تبويب «المزيد».' };
  }
  return null;
}

/**
 * جدول الطالب الشخصي: يعمل فقط لو القسم والفرقة موثقين في ملفه، مع مطابقة
 * مرنة ضد تسميات الجدول (officialDepartment/dept). لا ربط تلقائي بالكود
 * الجامعي (غير موجود في صفوف schedules) — وإلا null = عرض عام بلا ادعاء.
 */
export function studentPersonalSessions(schedule = [], profile) {
  const dept = (profile?.department || '').trim();
  const level = (profile?.academic_level || '').trim();
  if (!dept || !level) return null;
  const matched = schedule.filter((s) =>
    (s.section === dept || s.officialDepartment === dept || s.dept === dept) &&
    (s.year === level)
  );
  return matched;
}
