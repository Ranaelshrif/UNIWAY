// ============================================================
// UNIWAY — خيارات الملف الشخصي (أكاديمي/موظف)
// مصدر موثوق: schedulesClassification.json + academicNormalizer (LEVEL_ORDER).
// الكليات: آداب / علوم / تربية فقط.
// القاعدة: لا تخمين مسار عند تكرار اسم الشعبة/التخصص.
// ============================================================
import { LEVEL_ORDER } from '../utils/academicNormalizer.js';
import classification from './schedulesClassification.json' with { type: 'json' };

export const ACADEMIC_LEVELS = LEVEL_ORDER.filter((l) => l !== 'غير محدد المستوى');

export const COLLEGES = ['آداب', 'علوم', 'تربية'];

export const COLLEGE_BRANCHES = {
  'آداب': ['آداب'],
  'علوم': ['علوم'],
  'تربية': ['تربية عام', 'تربية أساسي', 'تربية طفولة'],
};

const ALL_BRANCHES = Object.values(COLLEGE_BRANCHES).flat();

function collegeOfBranch(branch) {
  return Object.keys(COLLEGE_BRANCHES).find((c) => COLLEGE_BRANCHES[c].includes(branch)) || '';
}

function sortAr(arr) {
  return Array.from(arr).sort((a, b) => String(a).localeCompare(String(b), 'ar'));
}

function uniqueOf(arr) {
  const set = new Set(arr.filter(Boolean));
  return set.size === 1 ? Array.from(set)[0] : '';
}

const branchDeptSets = {};
const deptSpecSets = {};
const sectionPathMap = {}; // section -> Map(branch::department -> path)

for (const entry of Object.values(classification || {})) {
  const branch = String(entry?.branch || '').trim();
  const department = String(entry?.department || '').trim();
  const section = String(entry?.section || '').trim();
  if (!branch || !department || !section) continue;
  if (!ALL_BRANCHES.includes(branch)) continue;

  if (!branchDeptSets[branch]) branchDeptSets[branch] = new Set();
  branchDeptSets[branch].add(department);

  const key = `${branch}::${department}`;
  if (!deptSpecSets[key]) deptSpecSets[key] = new Set();
  deptSpecSets[key].add(section);

  if (!sectionPathMap[section]) sectionPathMap[section] = new Map();
  sectionPathMap[section].set(key, {
    college: collegeOfBranch(branch),
    branch,
    department,
  });
}

export const BRANCH_DEPARTMENTS = {};
for (const b of ALL_BRANCHES) {
  BRANCH_DEPARTMENTS[b] = sortAr(branchDeptSets[b] || []);
}

export const DEPARTMENT_SPECIALIZATIONS = {};
for (const key of Object.keys(deptSpecSets)) {
  DEPARTMENT_SPECIALIZATIONS[key] = sortAr(deptSpecSets[key]);
}

// كل المسارات الممكنة لاسم تخصص/شعبة (قد يكون أكثر من مسار عند تكرار الاسم)
const SECTION_PATHS = {};
for (const [section, map] of Object.entries(sectionPathMap)) {
  SECTION_PATHS[section] = Array.from(map.values()).sort((a, b) =>
    `${a.college}|${a.branch}|${a.department}`.localeCompare(`${b.college}|${b.branch}|${b.department}`, 'ar')
  );
}

// مسار واحد فقط عندما يكون الاسم فريدًا. الأسماء المكررة لا تُخزَّن هنا (لا تخمين).
export const SPECIALIZATION_PATH = {};
for (const [section, paths] of Object.entries(SECTION_PATHS)) {
  if (paths.length === 1) SPECIALIZATION_PATH[section] = { ...paths[0] };
}

export const STUDENT_DEPARTMENTS = sortAr(new Set(Object.keys(SECTION_PATHS)));

// قائمة أقسام الموظفين الإدارية غير موثقة بعد — نص حر
export const STAFF_DEPARTMENTS = [];

export function branchesForCollege(college) {
  return COLLEGE_BRANCHES[college] || [];
}

export function departmentsForBranch(branch) {
  return BRANCH_DEPARTMENTS[branch] || [];
}

export function specializationsFor(branch, department) {
  return DEPARTMENT_SPECIALIZATIONS[`${branch}::${department}`] || [];
}

export function pathsForSection(section) {
  const s = String(section || '').trim();
  return s && SECTION_PATHS[s] ? SECTION_PATHS[s] : [];
}

export function branchesForDepartment(department) {
  const d = String(department || '').trim();
  if (!d) return [];
  return sortAr(ALL_BRANCHES.filter((b) => branchDeptSets[b] && branchDeptSets[b].has(d)));
}

/**
 * مسار التخصص: يُعيد مسارًا محددًا فقط إذا طابق branch/department،
 * أو إذا كان اسم التخصص فريدًا في المصدر. لا يُعيد شيئًا للاسم المكرر.
 */
export function pathForSpecialization(spec, branch, department) {
  const paths = pathsForSection(spec);
  if (paths.length === 0) return null;
  if (branch || department) {
    const b = String(branch || '').trim();
    const d = String(department || '').trim();
    const matches = paths.filter((p) => (!b || p.branch === b) && (!d || p.department === d));
    return matches.length === 1 ? { ...matches[0] } : null;
  }
  return paths.length === 1 ? { ...paths[0] } : null;
}

/**
 * استرجاع الاختيار الأكاديمي المحفوظ من بروفايل profiles.
 * يقرأ academic_* أولًا ثم يرجع إلى department القديم.
 * لا يخمّن القسم عند تكرار اسم الشعبة.
 */
export function resolveAcademicProfile(profile) {
  const role = profile?.role || '';
  const savedDepartment = String(profile?.department || '').trim();
  const level = String(profile?.academic_level || '').trim();
  const storedCollege = String(profile?.academic_college || '').trim();
  const storedBranch = String(profile?.academic_branch || '').trim();
  const storedDepartment = String(profile?.academic_department || '').trim();
  const storedSection = String(profile?.academic_section || '').trim();

  if (role === 'student') {
    if (storedCollege || storedBranch || storedDepartment || storedSection) {
      let college = storedCollege;
      let branch = storedBranch;
      let department = storedDepartment;
      const specialization = storedSection;
      if (specialization) {
        const paths = pathsForSection(specialization);
        const matches = paths.filter(
          (p) => (!branch || p.branch === branch) && (!department || p.department === department)
        );
        if (matches.length === 1) {
          college = college || matches[0].college;
          branch = branch || matches[0].branch;
          department = department || matches[0].department;
        }
      }
      const ambiguous = Boolean(specialization) && pathsForSection(specialization).length > 1 && !department;
      return {
        college, branch, department, specialization,
        academicLevel: level, savedDepartment, ambiguous, unmatched: false,
      };
    }

    const paths = pathsForSection(savedDepartment);
    if (paths.length === 1) {
      const p = paths[0];
      return {
        college: p.college, branch: p.branch, department: p.department,
        specialization: savedDepartment,
        academicLevel: level, savedDepartment, ambiguous: false, unmatched: false,
      };
    }
    if (paths.length > 1) {
      return {
        college: uniqueOf(paths.map((p) => p.college)),
        branch: uniqueOf(paths.map((p) => p.branch)),
        department: '',
        specialization: savedDepartment,
        academicLevel: level, savedDepartment, ambiguous: true, unmatched: false,
      };
    }
    return {
      college: '', branch: '', department: '', specialization: '',
      academicLevel: level, savedDepartment,
      ambiguous: false, unmatched: Boolean(savedDepartment),
    };
  }

  if (role === 'faculty') {
    let college = storedCollege;
    let branch = storedBranch;
    let department = storedDepartment;
    if (!college && !branch && !department) {
      if (savedDepartment) {
        const branches = branchesForDepartment(savedDepartment);
        if (branches.length === 1) {
          branch = branches[0];
          college = collegeOfBranch(branch);
          department = savedDepartment;
        } else if (branches.length > 1) {
          return {
            college: '', branch: '', department: '', specialization: '',
            academicLevel: level, savedDepartment, ambiguous: true, unmatched: false,
          };
        } else {
          return {
            college: '', branch: '', department: '', specialization: '',
            academicLevel: level, savedDepartment, ambiguous: false, unmatched: true,
          };
        }
      }
    } else if (branch && !college) {
      college = collegeOfBranch(branch);
    }
    return {
      college, branch, department, specialization: '',
      academicLevel: level, savedDepartment, ambiguous: false, unmatched: false,
    };
  }

  return {
    college: '', branch: '', department: '', specialization: '',
    academicLevel: role === 'employee' ? level : '',
    savedDepartment, ambiguous: false, unmatched: false,
  };
}

/**
 * تجهيز الحقول للحفظ حسب الدور.
 * - الطالب: department = mirrors specialization/section، والأعمدة الأكاديمية الجديدة.
 * - هيئة التدريس: department = القسم الرسمي، بلا تخصص/شعبة.
 * - الموظف: نص حر في department فقط.
 */
export function buildAcademicSave(role, selection = {}) {
  const college = String(selection.college || '').trim();
  const branch = String(selection.branch || '').trim();
  const department = String(selection.department || '').trim();
  const specialization = String(selection.specialization || '').trim();
  const academicLevel = String(selection.academicLevel || '').trim();
  const savedDepartment = String(selection.savedDepartment || '').trim();

  if (role === 'student') {
    const section = specialization || (department ? '' : savedDepartment);
    return {
      department: section || department,
      academicLevel,
      academicCollege: college,
      academicBranch: branch,
      academicDepartment: department,
      academicSection: section,
    };
  }

  if (role === 'faculty') {
    return {
      department: department || savedDepartment,
      academicLevel: '',
      academicCollege: college,
      academicBranch: branch,
      academicDepartment: department,
      academicSection: '',
    };
  }

  return { department: savedDepartment };
}
