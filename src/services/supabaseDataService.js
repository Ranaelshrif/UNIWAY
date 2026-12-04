
import { supabase } from '../lib/supabase';
import { isApprovedDataAccess } from '../utils/dataAccess.js';
import { normalizeLevel, normalizeDept, normalizeDay } from '../utils/academicNormalizer.js';
import { CAMPUS_BUILDINGS } from '../data/buildingsData.js';
// التقسيم الرسمي (فرع/قسم/شعبة) المبني على "تشعيب الكلية.xlsx" + عناوين جداول الوورد الأصلية
// يُستخدم كاحتياط لو أعمدة قاعدة البيانات لسه فاضية (قبل تشغيل Migration 05b)
import classification from '../data/schedulesClassification.json';

function classifyFromNotes(notes) {
  const m = /source_file=([^;]+); table_idx=(\d+)/.exec(notes || '');
  if (!m) return null;
  return classification[m[1] + ' | t' + m[2]] || null;
}

export async function fetchSchedules() {
  if (!isApprovedDataAccess()) return []; // الزائر: لا استعلام إطلاقًا (RLS تحجب على السيرفر أيضًا)
  // PostgREST يقطع أي استعلام عند 1000 صف افتراضيًا — نجيب بالترقيم حتى نفاد الصفوف
  const PAGE = 1000;
  let data = [];
  for (let from = 0; ; from += PAGE) {
    const { data: page, error } = await supabase
      .from('schedules')
      .select('*')
      .order('academic_level')
      .order('department')
      .order('day_of_week')
      .order('starts_at')
      .range(from, from + PAGE - 1);
    if (error) {
      console.error('Failed to fetch schedules:', error);
      throw error;
    }
    data = data.concat(page || []);
    if (!page || page.length < PAGE) break;
  }

  return (data || []).map((item) => {
    const hasConfirmedRoom = Boolean(item.room_id);
    const levelRank = Number.isFinite(Number(item.level_rank)) && item.level_rank >= 1 && item.level_rank <= 4
      ? Number(item.level_rank)
      : null;
    const isOnline = item.delivery_mode === 'online';
    const isLabsBuildingOnly =
      !hasConfirmedRoom && item.building_id === 'bld-labs';

    let locationId = 'unmatched';
    let room = 'غير محدد';
    let building = 'غير محدد';
    let floor = '-';
    // بيانات التفريغ التقنية (source_file=...) مش للمستخدم — الملاحظة البشرية بس اللي بتعرض
    const rawNotes = item.notes || '';
    const isTechnical = /^source_file=/.test(rawNotes);
    let notes = isTechnical ? '' : rawNotes;

    if (hasConfirmedRoom) {
      locationId = item.room_id;
      room = item.room_label_raw || 'قاعة محددة';
      building = item.building_label_raw || '';
      floor = item.floor_label_raw || '-';
      // notes بيضل زي ما هو (فاضي لو الملاحظة كانت تقنية)
    } else if (isOnline) {
      locationId = 'online';
      room = 'أونلاين';
      building = 'دراسة عن بُعد';
      // notes بيضل زي ما هو
    } else if (item.building_id) {
      // المبنى/الدور معروفين لكن القاعة بالظبط لسه قيد المراجعة (مرحلة مطابقة القاعات 06)
      locationId = 'building-only';
      room = 'القاعة غير محددة';
      building = item.building_label_raw || (CAMPUS_BUILDINGS.find(b => b.id === item.building_id) || {}).nameAr || 'المبنى';
      // البوكس في الواجهة بيبيّن المبنى والقاعة — ملاحظة مكررة لا
      notes = '';
    } else {
      // البوكس في الواجهة بيقول "الموقع غير محدد — قيد المراجعة" — مش محتاجين تنبيه مكرر
      notes = '';
    }

    const cls = classifyFromNotes(item.notes);
    return {
      id: item.id,
      year: normalizeLevel(item.academic_level, item.department, levelRank),
      dept: normalizeDept(item.department, item.academic_level),
      branch: item.branch || (cls ? cls.branch : 'مواد مشتركة'),
      officialDepartment: item.official_department || (cls ? cls.department : 'مواد مشتركة'),
      section: item.section || (cls ? cls.section : 'مواد مشتركة'),
      type: item.session_type,
      subject: item.subject_name,
      doctor: item.instructor_name || '',
      day: normalizeDay(item.day_of_week),
      start: String(item.starts_at).slice(0, 5),
      end: String(item.ends_at).slice(0, 5),
      room,
      building,
      floor,
      locationId,
      status: item.status,
      notes
    };
  });
}

export async function fetchRooms() {
  if (!isApprovedDataAccess()) return []; // الزائر: لا استعلام إطلاقًا
  const { data, error } = await supabase
    .from('rooms')
    .select(`
      id,
      legacy_id,
      name_ar,
      name_en,
      building_id,
      floor_id,
      code,
      room_type,
      is_interactive,
      accessible_to_students,
      is_staff_only,
      is_searchable,
      is_navigable,
      verification_status
    `)
    .eq('is_searchable', true)
    .eq('accessible_to_students', true)
    .eq('is_staff_only', false)
    .order('name_ar');

  if (error) {
    console.error('Failed to fetch rooms:', error);
    throw error;
  }

  return (data || []).map((room) => ({
    id: room.id,
    legacyId: room.legacy_id,
    name: room.name_ar || room.name_en || room.code,
    code: room.code || '',
    buildingId: room.building_id,
    floorId: room.floor_id,
    type: room.room_type,
    isInteractive: room.is_interactive,
    isNavigable: room.is_navigable,
    verificationStatus: room.verification_status
  }));
}
