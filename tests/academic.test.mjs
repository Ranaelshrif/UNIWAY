import { test } from 'node:test';
import assert from 'node:assert/strict';

process.env.VITE_SUPABASE_URL = 'https://example.supabase.co';
process.env.VITE_SUPABASE_PUBLISHABLE_KEY = 'test-key';
globalThis.window = { location: { origin: 'http://localhost:3000' } };
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };

const {
  COLLEGES, COLLEGE_BRANCHES, BRANCH_DEPARTMENTS, ACADEMIC_LEVELS,
  branchesForCollege, departmentsForBranch, specializationsFor,
  pathsForSection, branchesForDepartment, pathForSpecialization,
  resolveAcademicProfile, buildAcademicSave,
} = await import('../src/data/profileOptions.js');

test('colleges: exactly the 3 trusted colleges', () => {
  assert.deepEqual(COLLEGES, ['آداب', 'علوم', 'تربية']);
  assert.deepEqual(Object.keys(COLLEGE_BRANCHES).sort(), [...COLLEGES].sort());
  assert.equal(branchesForCollege('آداب').length, 1);
  assert.equal(branchesForCollege('علوم').length, 1);
  assert.deepEqual(branchesForCollege('تربية').sort(), ['تربية أساسي', 'تربية عام', 'تربية طفولة'].sort());
  assert.equal(branchesForCollege('غير موجود').length, 0);
});

test('cascade: departments and specializations are non-empty and linked', () => {
  for (const c of COLLEGES) {
    for (const b of branchesForCollege(c)) {
      const depts = departmentsForBranch(b);
      assert.ok(depts.length > 0, `no departments for ${b}`);
      for (const d of depts) {
        assert.ok(specializationsFor(b, d).length > 0, `no specializations for ${b}/${d}`);
      }
    }
  }
  assert.equal(ACADEMIC_LEVELS.length, 4);
});

test('duplicate section names are not guessed', () => {
  assert.equal(pathsForSection('تربوي').length, 4);
  assert.equal(pathForSpecialization('تربوي'), null);
  const exact = pathForSpecialization('تربوي', 'تربية عام', 'الجغرافيا');
  assert.ok(exact);
  assert.equal(exact.department, 'الجغرافيا');
  assert.equal(pathForSpecialization('رياضيات تربوي عربي').department, 'الرياضيات');
  assert.equal(pathForSpecialization('رياضيات تربوي عربي').branch, 'تربية عام');
});

test('resolveAcademicProfile: student legacy unique section restores full path', () => {
  const r = resolveAcademicProfile({ role: 'student', department: 'كيمياء تربوي إنجليزي', academic_level: 'الفرقة الأولى' });
  assert.equal(r.college, 'تربية');
  assert.equal(r.branch, 'تربية عام');
  assert.equal(r.department, 'الكيمياء');
  assert.equal(r.specialization, 'كيمياء تربوي إنجليزي');
  assert.equal(r.ambiguous, false);
  assert.equal(r.academicLevel, 'الفرقة الأولى');
});

test('resolveAcademicProfile: student legacy ambiguous section fills only unique branch, no department guess', () => {
  const r = resolveAcademicProfile({ role: 'student', department: 'تربوي' });
  assert.equal(r.college, 'تربية');
  assert.equal(r.branch, 'تربية عام');
  assert.equal(r.department, '');
  assert.equal(r.specialization, 'تربوي');
  assert.equal(r.ambiguous, true);
});

test('resolveAcademicProfile: stored academic columns restore exact selection', () => {
  const r = resolveAcademicProfile({
    role: 'student', department: 'تربوي',
    academic_college: 'تربية', academic_branch: 'تربية عام',
    academic_department: 'الجغرافيا', academic_section: 'تربوي',
    academic_level: 'الفرقة الثالثة',
  });
  assert.equal(r.college, 'تربية');
  assert.equal(r.branch, 'تربية عام');
  assert.equal(r.department, 'الجغرافيا');
  assert.equal(r.specialization, 'تربوي');
  assert.equal(r.ambiguous, false);
});

test('resolveAcademicProfile: faculty legacy department unique branch restores; ambiguous does not guess', () => {
  const uniq = resolveAcademicProfile({ role: 'faculty', department: 'علم الاجتماع' });
  assert.equal(uniq.branch, 'آداب');
  assert.equal(uniq.college, 'آداب');
  assert.equal(uniq.department, 'علم الاجتماع');
  assert.equal(uniq.ambiguous, false);
  assert.ok(branchesForDepartment('اللغة الإنجليزية').length > 1);
  const amb = resolveAcademicProfile({ role: 'faculty', department: 'اللغة الإنجليزية' });
  assert.equal(amb.department, '');
  assert.equal(amb.branch, '');
  assert.equal(amb.ambiguous, true);
});

test('buildAcademicSave: student mirrors section into department; employee keeps free text only', () => {
  const st = buildAcademicSave('student', {
    college: 'تربية', branch: 'تربية عام', department: 'الجغرافيا',
    specialization: 'تربوي', academicLevel: 'الفرقة الثانية',
  });
  assert.deepEqual(st, {
    department: 'تربوي', academicLevel: 'الفرقة الثانية',
    academicCollege: 'تربية', academicBranch: 'تربية عام',
    academicDepartment: 'الجغرافيا', academicSection: 'تربوي',
  });
  const fac = buildAcademicSave('faculty', {
    college: 'آداب', branch: 'آداب', department: 'علم الاجتماع', academicLevel: 'الفرقة الأولى',
  });
  assert.equal(fac.department, 'علم الاجتماع');
  assert.equal(fac.academicSection, '');
  assert.equal(fac.academicLevel, '');
  const emp = buildAcademicSave('employee', { college: 'آداب', savedDepartment: 'شؤون الطلاب' });
  assert.deepEqual(emp, { department: 'شؤون الطلاب' });
});

function mockFetch(handler) {
  globalThis.fetch = async (url, init) => handler(String(url), init || {});
}
function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

test('updateOwnProfile: retries without new academic columns when rejected, no false success', async () => {
  const bodies = [];
  let call = 0;
  mockFetch((url, init) => {
    if (init.method === 'PATCH') {
      bodies.push(JSON.parse(init.body));
      call += 1;
      if (call === 1) {
        return jsonResponse({ code: 'PGRST204', message: "Could not find the 'academic_college' column of 'profiles' in the schema cache" }, 400);
      }
      return jsonResponse([], 200);
    }
    return jsonResponse({}, 200);
  });
  const { updateOwnProfile } = await import('../src/auth/authService.js');
  const fields = buildAcademicSave('student', {
    college: 'علوم', branch: 'علوم', department: 'الرياضيات',
    specialization: 'رياضيات', academicLevel: 'الفرقة الأولى',
  });
  const res = await updateOwnProfile('u1', fields);
  assert.equal(res.ok, true);
  assert.equal(res.partial, 'academic_fields');
  assert.ok('academic_college' in bodies[0]);
  assert.ok(!('academic_college' in bodies[1]));
  assert.equal(bodies[1].department, 'رياضيات');
});

test('updateOwnProfile: retries without academic_level when permission denied, reports partial', async () => {
  const bodies = [];
  let call = 0;
  mockFetch((url, init) => {
    if (init.method === 'PATCH') {
      bodies.push(JSON.parse(init.body));
      call += 1;
      if (call === 1) {
        return jsonResponse({ code: '42501', message: 'permission denied for table profiles' }, 403);
      }
      return jsonResponse([], 200);
    }
    return jsonResponse({}, 200);
  });
  const { updateOwnProfile } = await import('../src/auth/authService.js');
  const res = await updateOwnProfile('u1', { department: 'رياضيات', academicLevel: 'الفرقة الأولى' });
  assert.equal(res.ok, true);
  assert.match(res.partial, /academic_level/);
  assert.ok(!('academic_level' in bodies[1]));
  assert.equal(bodies[1].department, 'رياضيات');
});
