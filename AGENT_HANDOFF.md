## Task: Final Academic Specializations + Publish APK 1.1 (2026-12-16)

### 1) Academic data, choices cascade, save and restore — DONE / TESTED (app side)
- `src/data/profileOptions.js`:
  - 3 colleges only: آداب، علوم، تربية.
  - Cascade: college -> branch/program -> department -> specialization (schedules.section). Academic level (year) for students.
  - `SPECIALIZATION_PATH` now stores only unique section paths. Duplicate section names (تربوي، عام وانتساب، انتظام وانتساب) are NOT guessed.
  - Added `pathsForSection`, `branchesForDepartment`, `resolveAcademicProfile`, `buildAcademicSave`.
  - Student save: `department` = legacy mirror (section), plus `academic_college`, `academic_branch`, `academic_department`, `academic_section`, `academic_level`.
  - Faculty save: official department + college/branch; no section/specialization.
  - Employee save: free text in `department` only.
  - Restore: reads `academic_*` columns first, then legacy `department`. For ambiguous legacy values it fills only unique branch/college and asks the user to choose the department (no guessing). Ambiguous faculty department is not guessed either.
- `src/auth/authService.js`: `updateOwnProfile` saves new academic columns best-effort with staged retry. If new columns/grant are rejected (PGRST204 / permission denied), it drops new columns first, then `academic_level`, and reports `partial`. It never reports false success.
- `src/components/auth/AuthFlow.jsx`: RoleChoiceScreen and ProfileScreen use the shared resolve/build helpers; ProfileScreen shows a clear note for ambiguous/unmapped legacy values and for partial saves.
- Existing accounts/roles were not changed. No Auth/RLS/trigger/role changes were made.

### 2) Database change prepared locally — NOT APPLIED / BLOCKED
- New file: `supabase/migration-20-academic-profile-fields.sql` (prepared only, NOT executed).
- Adds nullable columns: `academic_college`, `academic_branch`, `academic_department`, `academic_section`, `academic_level` (IF NOT EXISTS).
- Grants `UPDATE` on those 5 columns to `authenticated` only. No RLS/Auth/trigger/role changes.
- BLOCKED: migration apply to Production requires explicit approval and a separate review. Until it is applied, full academic columns are not persisted; app saves legacy `department` (+ best-effort `academic_level`) and returns clear partial status.

### 3) Tests / checks — DONE / TESTED
- `npm run lint` (tsc --noEmit): PASS
- `node --test tests/auth.test.mjs tests/academic.test.mjs`: 24/24 PASS (14 auth + 10 academic)
- `npm run build`: PASS (vite build + check-no-qa-assets)
- Not tested: live Supabase save/restore of new columns (columns do not exist yet on Production).

### 4) Android APK 1.1 — DONE / BUILT
- Bumped `android/app/build.gradle`: versionCode 2, versionName "1.1".
- `npx cap sync android` + `./gradlew assembleDebug`: BUILD SUCCESSFUL (JDK 21).
- APK: `android/app/build/outputs/apk/debug/app-debug.apk`
- Size: 17,981,381 bytes
- SHA-256: 10dae4fb359d41b84409ee58c1ac837cc88172c01e0600a91d6368cdd009c2c5
- Verified with aapt: package com.uniway.app, versionCode=2, versionName=1.1.
- Verified APK contains new JS bundle `assets/public/assets/index-CQA3Yyte.js` with new academic code.
- Not tested: installing/running the APK on a physical Android device.

### 5) UNIWAY site update — DONE / VERIFIED LOCALLY
- Copied final APK to `site/download/uniway-1.1.0-debug.apk` (same SHA-256 as build output).
- Old `site/download/uniway-1.0.0-test-debug.apk` was moved to `_reorg_backup/site-old-apk/` (not deleted).
- `site/download/release.json`: versionName 1.1, versionCode 2, releaseDate 2026-12-16; test channel available=true with file/size/sha256; official remains unavailable.
- `site/index.html`: version 1.1, release date 2026-12-16, release notes 1.1.
- `site/main.js`: test channel now activates download button, shows "Test build (Debug)" badge and note; button label becomes "تحميل APK / Download APK".
- `.gitignore`: added explicit exception `!site/download/uniway-1.1.0-debug.apk`.
- `.github/workflows/pages-site.yml` + `scripts/verify-site-release.mjs`: only the APK referenced by release.json is allowed in `site/`; size and SHA-256 must match release.json; Pages artefact includes that APK.
- Local `node ../scripts/verify-site-release.mjs` in `site/`: PASS (size 17981381, sha 10dae4fb...).

### 6) Publish (commit / push / Pages) — see git log + workflow result below
- Commit: 5dfe79a3da169daeb97ab8b20b40d33928762b40 (main), pushed to origin.
- GitHub Actions run 49726593017 (Deploy UNIWAY site to GitHub Pages): completed success.
- Live site https://ranaelshrif.github.io/UNIWAY/: HTTP 200, shows version 1.1 and release date 2026-12-16.
- Live release.json: HTTP 200, channel test file uniway-1.1.0-debug.apk, size 17981381, sha 10dae4fb359d41b84409ee58c1ac837cc88172c01e0600a91d6368cdd009c2c5.
- Live APK download https://ranaelshrif.github.io/UNIWAY/download/uniway-1.1.0-debug.apk: HTTP 200, size 17981381, SHA-256 matches build output exactly.

### Status summary
- Academic cascade + save/restore in app: DONE / TESTED (unit tests only for new columns).
- Full DB persistence: BLOCKED (migration-20 not applied; needs explicit approval).
- APK 1.1: DONE / BUILT.
- Site APK download update: DONE locally / pending Pages deploy verification.

---

# AGENT_HANDOFF — UNIWAY

## Project
- Path: C:/Users/ATG/UNIWAY
- Branch: main (origin/main)
- HEAD: 7349eac6ab37a684bffdd97abef903e4ce853887

## Current Task (2026-12-15)
Phase 1 local edits applied (review only, no SQL executed, no commit/push/deploy, no Supabase/Google changes). Awaiting user review of diff before any production step.

### Phase 1 edits applied
1. `supabase/migration-03-admin-and-ticket-policies.sql` (LF preserved): added `public.is_uniway_admin()` (CREATE OR REPLACE, sql, STABLE, SECURITY DEFINER, search_path=public, body checks public.profiles via auth.uid() AND role='admin') + REVOKE/GRANT + comprehensive revoke block. Marked BLOCKED pending direct production verification. Ticket policies (lines ~1191, 1198-1199) left using is_admin() (Option A, no rename). (+59 lines)
2. `supabase/migration-13-auth-accounts-fixup.sql` (CRLF preserved): removed `DROP FUNCTION IF EXISTS public.is_uniway_admin();` (replaced with explanatory comment); changed `profiles_select_admin` USING to `public.is_uniway_admin()`. (+4 net lines)
3. `supabase/migration-12-auth-accounts.sql`: NOT modified (proven unnecessary — m13 overwrites profiles_select_admin; m12's intermediate use of is_admin is harmless since is_admin exists).
4. Created `supabase/migration-19-admin-function-alignment.sql` (LF, 110 lines): idempotent repair — creates is_uniway_admin() only if absent (no overwrite, no revoke), additive GRANT EXECUTE to authenticated, ALTER (if exists) or CREATE (if absent) profiles_select_admin. Marked BLOCKED pending direct production verification.
5. Created `supabase/migration-19-rollback.sql` (LF, 53 lines): safe-fail by design — read-only verification only, aborts with clear message; no destructive actions; manual restoration template in header.

### Static checks
- BEGIN/COMMIT balance: m03 (1/1), m13 (1/1), m19 (1/1). m19-rollback uses BEGIN + ROLLBACK (intentional safe-fail).
- Line endings preserved: m03 LF (0 CRLF), m13 CRLF (174), m19/m19-rollback LF.
- No accidental changes: git diff --stat shows only m03 (+59) and m13 (8 changed) among migrations; new files untracked.
- grep consistency: m03 has is_uniway_admin definition + grants; m13 drop removed and policy renamed; m12 untouched.
- No local Postgres available (psql/pg_ctl/docker absent) → SQL runtime tests NOT RUN.

### Test status
- Static file checks: PASS
- SQL syntax/runtime (local Postgres): NOT TESTED (no local Postgres available)
- Migration apply to production: NOT RUN (blocked, awaiting review + direct verification)
- Scenario tests (email/Google signup, role choice, admin approval, rollback): NOT TESTED

### Readiness verdict
- `migration-18-google-oauth.sql`: NOT ready (BLOCKED) — pending direct production verification + runtime tests.
- `migration-19-admin-function-alignment.sql`: NOT ready (BLOCKED) — pending direct production verification.
- `migration-18-rollback.sql`: NOT ready (BLOCKED) — pending direct verification + runtime tests.

### Diff summary (for review)
- m03: +59 lines inserted after line 1020 (is_uniway_admin definition + grants + revoke block), marked BLOCKED.
- m13: 8 lines changed (drop → comment; policy expr is_admin → is_uniway_admin).
- m19: new file (idempotent repair).
- m19-rollback: new file (safe-fail).

### Next step (separate decision)
1. Review diff above.
2. Run Phase 0 read-only production queries to confirm is_uniway_admin canonical (OID/owner/body) and ticket-policy function identity.
3. On approval: apply m19 to production (Phase 3), compare to baseline.
4. Separate approval for m18 (Phase 4).

No SQL applied, no settings changed, no commit/push/deploy. AGENT_HANDOFF.md saved.
---

## Task: Fix Signup End-to-End (2026-12-15)

### Root cause
- Supabase default email provider has a low send rate limit; `over_email_send_rate_limit` is returned when the confirmation email cannot be sent.
- Code previously treated any `signUp` without error as success, including the case where Supabase returns a user with empty `identities` (duplicate/unconfirmed email) — false success.
- Repeated submit was only guarded by button `disabled`; added a ref guard for robustness.
- `getAuthRedirectUrl()` crashed in non-browser environments (window undefined); fixed.
- Auth state listener could set profile after unmount; added active guard.

### Files changed
- `src/auth/authService.js`: translateAuthError new cases (user already registered, signup disabled, sending confirmation, weak password); getAuthRedirectUrl safe for missing window.
- `src/components/auth/AuthFlow.jsx`: SignupScreen now checks `data.user` and `identities.length`; ref guard against duplicate submit; try/finally for loading state.
- `src/App.jsx`: onAuthStateChange guarded by `active` and userId match.
- `tests/auth.test.mjs` (new): 11 tests, all pass.

### Tests
- `npm run lint` (tsc --noEmit): PASS
- `npm run build`: PASS (check-no-qa-assets PASS)
- `node --test tests/auth.test.mjs`: 11/11 PASS

### What works now (local)
- Clear error messages in Arabic for rate limit, duplicate email, disabled signup, weak password, network errors.
- No false success: success shown only when a new user with identities is returned.
- Duplicate submit prevented.
- Android callback parsing tested without device.

### What is NOT fixed (requires Supabase/Production)
- Supabase email rate limit still blocks real confirmation emails in current environment.
- Supabase Redirect URLs only allow localhost:3000 (per prior diagnosis) — production web/Android redirect not configured; cannot change without Supabase dashboard access.
- No service_role/DB credentials available; production DB state not verified.

### Shortest remaining step for user
- In Supabase Dashboard: Authentication > URL Configuration add production redirect URLs (GitHub Pages URL and `com.uniway.app://auth-callback`); Authentication > SMTP configure a supported email provider or raise rate limit. Then retest signup with a fresh email.

## Task: Fix Email Link Pages (Confirmation & Recovery) (2026-12-15)

### Root cause of gray/empty pages
- Web: Supabase redirect landed on app root with tokens in URL hash, but no UI feedback was shown; Supabase auto-processed session silently. User saw blank/gray moment.
- Native: deep link processed via handleAuthCallbackUrl but only window.alert (or nothing) — no themed UI.

### Files changed
- src/components/auth/AuthFlow.jsx: added AuthCallbackScreen (loading/success/error + resend).
- src/auth/authService.js: initNativeAuthCallbacks now accepts onStatus callback; no window.alert.
- src/App.jsx: authCallback state; web callback detection effect; render AuthCallbackScreen overlay.
- tests/auth.test.mjs: +1 recovery test (14 total).

### Tests
- npm run lint: PASS
- npm run build: PASS
- node --test tests/auth.test.mjs: 14/14 PASS

### Not tested
- Real email delivery / Android device deep link (requires device + SMTP).
- Password recovery end-to-end (requires email).

## Task: Prepare Android Debug APK with Auth Callback Fix (2026-12-15)

### Checks performed
- AndroidManifest.xml deep link: scheme `com.uniway.app`, host `auth-callback` → matches `com.uniway.app://auth-callback`. Verified in source and compiled APK (aapt dump).
- handleAuthCallbackUrl: handles PKCE (`code` → exchangeCodeForSession), Implicit (`access_token`/`refresh_token` → setSession), error params, expired link, recovery type. Dedup via lastHandledAuthUrl.
- initNativeAuthCallbacks: accepts onStatus callback; cold start via getLaunchUrl + runtime via appUrlOpen; no window.alert; Browser.close after return; calls onRecovery for recovery links. Returns cleanup.
- AuthCallbackScreen renders inside app: App.jsx sets authCallback state from native onStatus (setAuthCallback) and renders AuthCallbackScreen overlay (z-[60]) inside the React app (WebView). Web detection is separate and does not run on native deep links (window.location has no tokens). Confirmed new bundle (index-BwBbx1iO.js) ships AuthCallbackScreen text in APK assets.
- lint: PASS (tsc --noEmit)
- tests: PASS (14/14, node --test tests/auth.test.mjs)
- build: PASS (vite build + check-no-qa-assets, 2.14s)
- cap sync android: PASS
- gradle assembleDebug: BUILD SUCCESSFUL (JDK 21)

### APK
- Path: /c/Users/ATG/UNIWAY/android/app/build/outputs/apk/debug/app-debug.apk
- Size: 20143288 bytes (~19.21 MB)
- SHA-256: 2681fb2cf652d68945bf1c2af314044d9efdea641d50e6c0099dc5b11b0010d4
- Variant: debug, applicationId com.uniway.app, versionCode 1, versionName 1.0, minSdk 26

### Not tested
- Real device deep link end-to-end (requires physical Android device + SMTP email delivery). Not claimed as tested.
- Password recovery end-to-end (requires email).

## Task: Academic & Staff Profile Completion (2026-12-15)

### 1. Fields/choices actually present (and source)
- profiles columns (migration-12): id, role, display_name, department, full_name, email, phone, student_code, employee_code, account_status, created_at, updated_at.
- migration-18 (BLOCKED, not applied): adds role_chosen_at, academic_level, email_confirmed; handle_new_user reads requested_role/academic_level from signup metadata; choose_account_role for Google.
- roleAccess.studentPersonalSessions reads profile.department + profile.academic_level (already used by Home/Schedule).
- updateOwnProfile (authService) now handles fullName, phone, department, academicLevel (academic_level).
- Trusted choice sources: ACADEMIC_LEVELS from academicNormalizer.LEVEL_ORDER (4 levels); STUDENT_DEPARTMENTS distinct from src/data/scheduleData.js (10 departments). No invented values.

### 2. Missing fields needing decision
- branch (علمي تربوي / برامج الساعات المعتمدة), section, specialization/sub-specialty: not in profiles; not in any trusted static list beyond schedule rows. Proposed as optional text/derived, not added now.
- Faculty/staff scientific vs administrative department: no curated list; reuse STUDENT_DEPARTMENTS or free text. Decision needed.
- academic_level persistence requires migration-18 column + GRANT (see DB changes).

### 3. Proposed onboarding flow (implemented in UI)
- Google role choice (RoleChoiceScreen): optional department + academic level (student) collected in the same screen; saved best-effort via updateOwnProfile after choose_account_role. Guest skips.
- Email signup: role chosen at signup; profile completion happens via ProfileScreen after login (department + academic level editable). No separate wizard.
- ProfileScreen: department select + academic level (student only), showing current values; same option source as onboarding.

### 4. Files changed
- src/data/profileOptions.js (new): ACADEMIC_LEVELS, STUDENT_DEPARTMENTS, STAFF_DEPARTMENTS.
- src/auth/authService.js: updateOwnProfile handles department + academicLevel.
- src/components/auth/AuthFlow.jsx: ProfileScreen + RoleChoiceScreen collect/save department & academic level; RoleChoiceScreen receives user prop.
- AGENT_HANDOFF.md: this section.

### 5. Proposed DB changes (NOT applied, for review)
- Add academic_level to column-level GRANT: GRANT UPDATE (..., academic_level) ON public.profiles TO authenticated; (migration-12 currently grants full_name, phone, display_name, department only).
- Apply migration-18 (adds academic_level, role_chosen_at, email_confirmed columns + trigger) — currently BLOCKED pending prod verification.
- Optional (decision needed): add columns branch, section, specialty/sub-specialty to profiles + guard + grants, only if required by product.
- No Auth/RLS/roles changes proposed; no production SQL executed.

### Tests
- lint: PASS (tsc --noEmit)
- build: PASS (vite build + check-no-qa-assets)
- node --test tests/auth.test.mjs: 14/14 PASS
- Email signup / password recovery paths untouched.

## Task: Review & Complete Academic Profile UI (2026-12-15)

### Review findings
- Student: department select (10 trusted departments from scheduleData) + academic level select (4 levels from LEVEL_ORDER). Values load from profile, save via updateOwnProfile, refresh profile after save.
- Faculty/Employee: department is now free text (no trusted curated list exists); academic level not shown (not applicable).
- STAFF_DEPARTMENTS no longer reuses student list (empty, with explanatory comment).
- Sections/specializations/branch: no trusted static source in project; not invented. Documented as gap.
- updateOwnProfile: if Supabase rejects academic_level (grant/column missing), retries without it and returns partial:'academic_level' (no false success); ProfileScreen shows a clear note. Other field failures surface as errors.
- Guest: no academic fields shown; RoleChoiceScreen skips fields for guest.

### What is usable now
- Student can choose department + academic level (UI), load, edit, save (department persists if grant allows; academic_level persists only after DB grant/column).
- Faculty/Employee can enter department as free text and save.
- ProfileScreen shows current values and updates profile state after save.
- Email signup and password recovery untouched; 14/14 tests pass.

### What needs DB change or university decision
- academic_level column + GRANT UPDATE (academic_level) — migration-18 is BLOCKED; until applied, academic_level will not persist (partial success returned).
- Curated list of scientific/administrative departments for faculty/staff (university must provide; currently free text).
- Curated list of sections/specializations/branches if required (not present in trusted data).

### Tests
- lint: PASS; build: PASS; node --test tests/auth.test.mjs: 14/14 PASS.

## Task: Academic Profile Integration Audit & Implementation (2026-12-15)

### Audit table (profile fields: department, academic_level, role)

| Screen | Reads profile? | Filters by it? | Content type | Required to link |
|---|---|---|---|---|
| Home (HomeView) | yes (authProfile, roleSession) | partial: next lecture uses selectedYear/selectedDept (manual); faculty lectures by name | mixed: personalized faculty card + student account row + general quick tools | auto-apply profile level/dept when reliable match (done) |
| Schedule (ScheduleView) | yes (authProfile, roleSession) | manual filters; personal count in banner | general list + personal info banner | show personal schedule count + auto-apply (done); no invented matches |
| Map / Floor navigation | no personalization | no | general maps | none (general by design) |
| MoreView | yes (authProfile) | no | general tools + admin panel gated by role | none |
| AdminDashboardView | role-gated | no | admin only | none |
| Notifications | not present in app | n/a | n/a | n/a |

### Files changed
- src/App.jsx: auto-apply student level/dept filters only on reliable schedule match.
- src/components/schedule/ScheduleView.jsx: personal schedule count banner (student); assigned lectures count (faculty).
- src/auth/authService.js: native recovery no longer keeps callback overlay blocking reset-password.
- src/App.jsx (web): recovery no longer keeps callback overlay blocking reset-password.
- AGENT_HANDOFF.md: this section.

### Tests
- lint: PASS
- build: PASS
- node --test tests/auth.test.mjs: 14/14 PASS

### Screens not linked (and reason)
- Map/Floor navigation: no trusted per-user data; remains general.
- Services/tools in MoreView: no per-department service data; remain general.
- Faculty department-based content: no trusted mapping between faculty department and services; faculty lectures matched by name only.

### Missing data needing university
- Curated scientific/administrative department list for faculty/staff.
- Sections/specializations/branches if product requires them.
- academic_level GRANT + migration-18 (still BLOCKED) for persistence.

### Email confirmation / password recovery (Phase 3)
- Android manifest deep link present (com.uniway.app://auth-callback).
- Native: cold start via getLaunchUrl + runtime via appUrlOpen; PKCE+Implicit handled.
- Recovery: callback overlay no longer blocks ResetPasswordScreen; ResetPasswordScreen shows form, validates length/match, saves via Supabase updateUser, success only after confirmed.
- Signup confirmation: AuthCallbackScreen shows success; resend available on error/expired.
- Not tested on physical device (no device available) — claimed as NOT tested.

## Task: Faculty Departments & Specializations (2026-12-15)

### Source data
- `src/data/schedulesClassification.json` (183 entries) used as trusted source.
- Derived: 3 colleges (آداب، علوم، تربية); branches (آداب، علوم، تربية عام/أساسي/طفولة); 19 official departments; 44 specializations (sections); levels from LEVEL_ORDER.
- No invented values; `مواد مشتركة` excluded from college choices (not a college).

### Files changed
- `src/data/profileOptions.js`: replaced static list with cascading structure (COLLEGES, COLLEGE_BRANCHES, BRANCH_DEPARTMENTS, DEPARTMENT_SPECIALIZATIONS, SPECIALIZATION_PATH, helpers).
- `src/components/auth/AuthFlow.jsx`: RoleChoiceScreen + ProfileScreen cascading selects (college → branch/program → department → specialization), academic level for students; faculty uses college/branch/department; employee remains free text.
- `src/utils/roleAccess.js`: studentPersonalSessions also matches `schedule.section`.

### Save behavior
- Student: saves specialization (section) to `profiles.department`; academic_level best-effort (existing grant limitation).
- Faculty: saves selected official department to `profiles.department`.
- Employee: free text (unchanged).

### Tests
- lint: PASS (tsc --noEmit)
- build: PASS (vite build + check-no-qa-assets)
- node --test tests/auth.test.mjs: 14/14 PASS

### Not done / needs DB or university
- `profiles` has no columns for college/branch/section/specialization; only `department` + `academic_level` (migration-18 blocked). Cascading selections beyond the saved field are inferred on reload from `SPECIALIZATION_PATH`.
- `academic_level` persistence still depends on migration-18 + GRANT (blocked).
- Faculty/staff administrative departments not curated by university; free text remains for employee.

## Plan: Final Academic Profile Storage (review only — no SQL executed)

### 1. Concept definitions (from schedulesClassification.json)
- college: top-level faculty (آداب، علوم، تربية).
- program/branch: college sub-program (آداب، علوم، تربية عام/أساسي/طفولة).
- department: official academic department (الرياضيات، الفيزياء، …).
- specialization: teaching specialization/track (رياضيات تربوي عربي، فزياء تربوي إنجليزي، …) = schedules.section.
- academic_level: year (الفرقة الأولى–الرابعة).

### 2. Current mapping
- Student: `profiles.department` stores specialization (section); `profiles.academic_level` stores year (best-effort, blocked by grant/column).
- Faculty: `profiles.department` stores official department.
- Employee: `profiles.department` free text.

### 3. Proposed profiles columns (additive, nullable)
- `academic_college text`
- `academic_branch text` (program/branch)
- `academic_department text`
- `academic_specialization text` (maps to schedules.section)
- `academic_level text` (if not already present; otherwise reuse)
- Keep `department` temporarily as a mirror for backward compatibility.

### 4. Backfill rules (safe, no guessing)
- Student row: if `department` exists in `SPECIALIZATION_PATH`, set specialization/department/branch/college from it.
- If `department` is a generic specialization (تربوي، عام، انتساب، عام وانتساب، انتظام وانتساب), college/branch may be inferred only when unique; department stays ambiguous (leave null).
- Faculty row: if `department` matches an official department, set academic_department; set branch only if that department belongs to one branch; otherwise leave branch/college null.
- Employee row: leave all new columns null (free text is not trusted).
- Rows with empty/unmapped `department`: leave new columns null (do not guess).

### 5. Required DB changes (PROPOSED ONLY — not executed)
- Add nullable columns above (no defaults, no NOT NULL).
- Backfill per rules (read-only-safe UPDATE by id).
- Add columns to UPDATE grant for authenticated: academic_college, academic_branch, academic_department, academic_specialization, academic_level.
- Verify profiles UPDATE policy allows own-row updates (no column restriction) and RLS unchanged.
- No trigger/Auth changes required for minimal plan; optional separate migration may extend handle_new_user/choose_account_role to store academic fields from signup metadata (review separately).
- Migration-18 and migration-19 remain BLOCKED; no production SQL.

### 6. UI read/write plan
- ProfileScreen: read new columns first, fallback to `department` for legacy rows; save to new columns and mirror `department` = specialization (student) or department (faculty) during transition.
- HomeView: display academic_department/academic_specialization (fallback department).
- ScheduleView/App auto-apply: use academic_specialization (student) for personal sessions and filters; fallback to department.
- Faculty assigned lectures remain name-based; department is informational only.

### 7. Decisions needed
1. Approve column names and keeping `department` as mirror.
2. Confirm specialization = schedules.section (current choice).
3. Confirm faculty college/branch backfill only when unique.
4. Confirm whether to include academic_level in the same migration or separate.
5. Confirm whether to update handle_new_user/choose_account_role in a later migration.

### 8. Legacy values that cannot be inferred safely
- Generic specializations (تربوي، عام، انتساب، عام وانتساب، انتظام وانتساب) map to multiple departments/branches.
- Faculty free-text departments not present in the curated list.
- Employee free text.
- Empty/null department rows.

## Read-only Audit: Meaning of `schedules.section` (2026-12-15)

### Status labels
- DONE: local files/backups and code inspected; classification compared.
- UNVERIFIED: live Supabase/Production state was not queried (no credentials).
- BLOCKED: no SQL, migration, schema, Auth, RLS, or production change was made.

### Files inspected (read-only)
- `src/services/supabaseDataService.js` (fetchSchedules mapping)
- `src/utils/academicNormalizer.js` (level/dept normalization)
- `src/utils/roleAccess.js` (studentPersonalSessions matching)
- `src/App.jsx` (auto-apply student filters)
- `src/components/schedule/ScheduleView.jsx` (section filter UI)
- `src/data/profileOptions.js`
- `src/data/schedulesClassification.json`
- `_schedules_reference/import/branch_migration/05a_add_branch_columns.sql`
- `_schedules_reference/import/branch_migration/05b_fill_01.sql` (sample)
- `_schedules_reference/import/MAPPING.md`
- `_schedules_reference/import/branch_migration/build_branch_mapping.cjs`
- `_reorg_backup/post_final_state.json` (2486 rows, local backup)

### Evidence found
- `schedules` originally had `academic_level`, `department`, and schedule fields.
- Migration 05a added nullable columns: `branch`, `official_department`, `section`.
- Migration 05b filled those columns from official schedule titles, one UPDATE per table.
- `MAPPING.md`: `academic_level` = part before "الشعبة" in the table title; `department` = derived from file name.
- `build_branch_mapping.cjs`: `section` is the "شعبة" value derived from the official table title (study track), not a class number.
- `supabaseDataService.js`: maps DB `official_department` → `officialDepartment`, `section` → `section`, and keeps `department` (original).
- `_reorg_backup/post_final_state.json`: 2486 rows; 5 branches, 19 official departments, 43 sections; no null branch/department/section/level.
- `schedulesClassification.json`: 183 entries; 44 sections (one more than backup: `مواد مشتركة` vs DB `مواد`).

### What `schedules.section` actually represents
- It is a study track/program section ("شعبة"), not a numeric class group.
- It is not an academic level (level is `academic_level`/`level_rank`).
- It is not college/branch/department (those are separate).
- It is the exact key used to filter a student's personal schedule (`studentPersonalSessions`).
- Values fall into these groups:
  1. Distinct specialization-like tracks: `رياضيات تربوي عربي`, `كيمياء تربوي إنجليزي`.
  2. Generic study modes: `تربوي`, `عام`, `انتساب`, `انتظام وانتساب`, `عام وانتساب`.
  3. Values equal to the official department: `الرياضيات`, `الفيزياء`, `العلوم`.
  4. Values equal to branch/program: `تربية طفولة`, `مواد`.
- Only 3 generic section values span multiple official departments:
  - `تربوي` → جغرافيا، لغة إنجليزية، لغة فرنسية، علم نفس (all under تربية عام)
  - `انتظام وانتساب` → لغة إنجليزية، لغة عربية (under آداب)
  - `عام وانتساب` → جغرافيا، فلسفة، لغة فرنسية، علم نفس (under آداب)
- Some generic sections span multiple academic levels (for example `تربوي`, `عام وانتساب`), so section is not tied to one year.

### Is `schedules.section` a good source for `academic_specialization`?
- PARTIALLY, not as a single meaning.
- It is a reliable schedule-filter key and a reliable profile "study track" value.
- It is not always a true academic specialization:
  - Generic study modes are not specializations.
  - Section may equal department or branch, so there is no separate specialization.
  - Shared-subject rows use `مواد`, not `مواد مشتركة` (classification differs from backup).
- Therefore the profile field should be named `academic_section` (or `study_track`), with `academic_specialization` derived only when section is distinct from department and not a generic mode.
- Faculty should keep `academic_department` only; section is not applicable.
- Employees should remain free text.

### Recommended profile field set (refined)
- `academic_college`
- `academic_branch`
- `academic_department` (official department)
- `academic_section` (exact `schedules.section` value used for filtering)
- `academic_level`
- Optional derived `academic_specialization`: set only when `academic_section` is distinct from `academic_department` and not a generic mode.
- Keep `department` as a legacy mirror during transition (`department` = `academic_section` for students, `academic_department` for faculty).

### Backfill safety notes
- Student rows: backfill all fields only when old `department` exists in `SPECIALIZATION_PATH`; otherwise leave new fields null.
- Generic sections cannot safely infer department/branch if only the generic value is stored.
- Faculty rows: set `academic_department`; set branch only when the department belongs to one branch; leave section null.
- Employee rows: leave all new fields null.
- Empty/unmapped rows: leave new fields null.

### Next step
- Review this audit before any migration.
- Decide field names (`academic_section` vs `academic_specialization`) and derived-specialization rule.
- Then draft (not apply) a migration + GRANT update, with read-only verification first.

## Schema & Application Compatibility Audit (2026-12-15)

### Status labels
- DONE: local code, migrations, classification, and backups inspected.
- UNVERIFIED: live Supabase schema/data not queried (no credentials).
- BLOCKED: no files, migrations, SQL, Auth, RLS, or production changes made.

### Files inspected (read-only)
- `src/auth/authService.js` (`updateOwnProfile`, `signUpWithRole`)
- `src/components/auth/AuthFlow.jsx` (`RoleChoiceScreen`, `ProfileScreen`, signup)
- `src/App.jsx` (student filter auto-apply)
- `src/components/home/HomeView.jsx` (student account row)
- `src/components/schedule/ScheduleView.jsx` (personal schedule banner)
- `src/utils/roleAccess.js` (`studentPersonalSessions`)
- `src/services/supabaseDataService.js`
- `src/data/profileOptions.js`
- `src/data/schedulesClassification.json`
- `supabase/migration-12-auth-accounts.sql` (profiles schema, grants, trigger)
- `supabase/migration-18-google-oauth.sql` (Google profile columns)
- `_reorg_backup/post_final_state.json`

### 1. Current read/write map
- Write: `ProfileScreen.save` calls `updateOwnProfile(... { department, academicLevel })`.
- Write: `RoleChoiceScreen.confirm` calls `updateOwnProfile(... { department, academicLevel })`.
- Signup: `SignupScreen` sends `department` only for faculty/employee; student sends none.
- `updateOwnProfile`: allows `department` always; `academic_level` only if grant/column exists.
- Read: `ProfileScreen` initializes `specialization`, `department`, `academicLevel` from `profile.department` / `profile.academic_level`.
- Read: `App.jsx` auto-applies `academic_level` and `department` to schedule filters.
- Read: `HomeView.StudentAccountRow` reads `department` + `academic_level`.
- Read: `ScheduleView` banner reads `department` + `academic_level`.
- Read: `studentPersonalSessions` matches `section`/`officialDepartment`/`dept` against `profile.department` plus `academic_level`.
- `handle_new_user` (m12) does not store department/academic_level from signup metadata.
- `migration-18` stores `academic_level` only (no college/branch/department/section/specialization).

### 2. Compatibility transition by screen
- `RoleChoiceScreen`:
  - Keep role choice first.
  - After role chosen, save role + optional academic fields.
  - Student: save college/branch/department/section/level only when selected.
  - Faculty: save official department only (and level only if policy allows).
  - Employee: save free-text department only.
  - Guest: no profile row; skip all academic fields.
- `ProfileScreen`:
  - Read new columns first; fall back to `department` for legacy rows.
  - Infer cascading UI from `SPECIALIZATION_PATH` only when safe.
  - Save new columns plus mirror `department` during transition.
  - Show partial-save note when grant/column blocks a field.
- `HomeView`:
  - Display `academic_department` or `academic_section` first, then `department`.
  - Do not assume faculty/employee have student-style section.
- `ScheduleView` / `App.jsx`:
  - Student filters should use `academic_section` first, then `department`.
  - Keep level filter using `academic_level` first, then none.
  - No auto-link for faculty/employee/guest.

### 3. Trusted data and NULL rules
- `academic_college`: trusted from `COLLEGE_BRANCHES` / `SPECIALIZATION_PATH`; NULL for unmapped legacy rows, faculty/employee/guest.
- `academic_branch`: trusted from classification; NULL when not uniquely known.
- `academic_department`: trusted from `BRANCH_DEPARTMENTS` or faculty selection; NULL for employee/guest/unmapped.
- `academic_section`: trusted exact value from `schedules.section` / classification; NULL for faculty/employee/guest and when no schedule track applies.
- `academic_specialization`: derived only; NULL when section is generic, equals department/branch, or is unmapped.
- `academic_level`: trusted from `ACADEMIC_LEVELS`; remains NULL/best-effort until grant/column exists.
- `department` (legacy): remains mirror for backward compatibility.

### 4. Save rules: section vs specialization
- Save `academic_section` as the exact schedules filter key.
- Set `academic_specialization` only when:
  - `academic_section` exists,
  - it differs from `academic_department`,
  - it is not a generic mode (`تربوي`, `عام`, `انتساب`, `انتظام وانتساب`, `عام وانتساب`),
  - it is not equal to branch/program (`تربية طفولة`, `مواد`).
- Otherwise set `academic_specialization = NULL` and keep `academic_section`.
- Faculty: `academic_section = NULL`, `academic_specialization = NULL`.
- Employee/guest: all academic fields NULL except free-text `department` for employee.

### 5. Role compatibility
- Student: all six academic fields may be populated (section required for personal schedule; level best-effort).
- Faculty: `academic_department` only; no section/specialization; schedule matching remains by instructor name.
- Employee: free-text `department`; no college/branch/department/section/specialization/level from trusted lists.
- Guest: no profile row; no academic fields.
- Admin: not a normal signup role; do not add academic assumptions.

### 6. Gradual migration plan
- Phase 0 (done): read-only audit and field definitions.
- Phase 1 (future, requires approval): add nullable columns only; no NOT NULL/default.
- Phase 2 (future): backfill from legacy `department` using `SPECIALIZATION_PATH`, with NULL for unsafe values.
- Phase 3 (future): update GRANT to include new columns; keep `department` in grant.
- Phase 4 (future): update `updateOwnProfile`, screens, and roleAccess to read new columns first with fallback to `department`.
- Phase 5 (future): after all active rows have safe values and UI no longer reads old field, stop writing `department` mirror; keep column for audit/rollback.
- Do not drop `department` until production verification and rollback plan are approved.

### 7. When old `department` can be retired
- Only after:
  - new columns exist and are populated for all active student/faculty rows,
  - `updateOwnProfile` and screens use new fields,
  - schedule filtering uses `academic_section`,
  - no code path depends on `profile.department`,
  - backup and rollback are verified.
- Until then, `department` remains the compatibility mirror.

### Decisions needed before implementation
1. Approve field names and derived-specialization rule.
2. Approve whether `academic_level` is included in the same migration or separate.
3. Approve whether faculty college/branch are backfilled only when unique.
4. Approve whether `handle_new_user` should store academic fields from signup metadata in a later migration.
5. Approve keeping `department` as a long-term audit column or retiring it later.

### Legacy values that cannot be inferred safely
- Generic sections (`تربوي`, `عام`, `انتساب`, `انتظام وانتساب`, `عام وانتساب`).
- Faculty free text not present in curated lists.
- Employee free text.
- Empty/null `department` rows.
- Rows using `مواد مشتركة` in classification vs `مواد` in backup (resolve before backfill).

## Final Implementation Plan — Academic Profile Migration (review only)

### Status labels
- DONE: plan prepared from prior audits; no code or schema changes made.
- UNVERIFIED: live Supabase schema/data not queried.
- BLOCKED: no SQL executed, no migration file created, no Auth/RLS/production change.

### 1. Database design
| Column | Type | Nullable | Purpose | Expected values |
|---|---|---|---|---|
| `academic_college` | `text` | YES | Top-level college | آداب، علوم، تربية، or NULL |
| `academic_branch` | `text` | YES | Program/branch | آداب، علوم، تربية عام/أساسي/طفولة، or NULL |
| `academic_department` | `text` | YES | Official department | curated department, or NULL |
| `academic_section` | `text` | YES | Exact schedules filter key | `schedules.section` value, or NULL |
| `academic_specialization` | `text` | YES | Derived specialization only | distinct non-generic section, or NULL |
| `academic_level` | `text` | YES | Academic year | الفرقة الأولى..الرابعة, or NULL |
| `department` | `text` | YES | Legacy mirror during transition | old value |

### 2. SQL for review only (do not execute)

**Status:** PLAN ONLY. No SQL was executed. No migration file was created. No application code was changed. No Supabase Auth/RLS/trigger/grant change. No production connection. No commit/push/deploy.

#### 2.1 Corrections applied after risk review
1. Removed generic/overlapping mappings: `انتساب`, `عام`, `انتظام وانتساب`, `تربوي`, `عام وانتساب`, `الرياضيات`, `الفيزياء`, `الكيمياء`, `العلوم`, `مواد`. These values do not fill `academic_college`, `academic_branch`, `academic_department`, `academic_section`, or `academic_specialization` in this plan.
2. `academic_college`, `academic_branch`, and `academic_department` are filled only when the section has one exact `(college, branch, department)` in `schedulesClassification.json` and the section is not in the removed list.
3. A uniqueness check inside `VALUES` is only a literal duplicate check. It is not proof of uniqueness in academic data. Source uniqueness was checked separately against `schedulesClassification.json` for the 33 retained sections.
4. Read-only prechecks and previews are separated from execution SQL. Execution SQL has real `DO` guards that raise an exception and abort the transaction before `UPDATE` and after `UPDATE`. A failed transaction cannot commit.
5. A persistent backup table `public.profile_academic_backfill_backup` stores old and new values before `UPDATE`. Rollback SQL restores old values after `COMMIT`. No `DELETE` or `TRUNCATE` is used.
6. GRANT review: A1 lists current grants. The plan assumes the narrow `migration-12` grants: `SELECT` to `authenticated`, and `UPDATE` only on `full_name`, `phone`, `display_name`, and `department`. If A1 shows table-level `UPDATE`, `PUBLIC`, or `anon` grants, stop and review. This plan adds no `GRANT` and no `REVOKE`. Backfill runs under the owner/admin role. It does not give `authenticated` new permission on academic columns.
7. `profiles.department` is not assumed equal to `schedules.section`. Text equality is only a candidate signal. Generic values are excluded. Unmatched or ambiguous legacy values stay `NULL` in the new columns.
8. The report query in Part A returns expected update counts per column, plus counts of ambiguous and unmapped student rows that stay `NULL`.

#### 2.2 Removed ambiguous mapping values
| Legacy value | Reason |
|---|---|
| `انتساب` | Generic study mode. It does not prove a college/branch/department. |
| `عام` | Generic study mode. It does not prove a college/branch/department. |
| `انتظام وانتساب` | Generic study mode and spans more than one department. |
| `تربوي` | Generic study mode and spans more than one department. |
| `عام وانتساب` | Generic study mode and spans more than one department. |
| `الرياضيات` | Base subject name. College/branch context is not proven for legacy data. |
| `الفيزياء` | Base subject name. College/branch context is not proven for legacy data. |
| `الكيمياء` | Base subject name. College/branch context is not proven for legacy data. |
| `العلوم` | Base subject name and overlaps more than one context. |
| `مواد` | Generic value. The source uses `مواد مشتركة`; the legacy value is not resolved. |

#### 2.3 Boundary of the `profiles.department` = `schedules.section` assumption
- The plan uses text equality only to find candidate rows.
- It does not claim that legacy `department` always means `schedules.section`.
- A row is eligible only when the trimmed legacy value is one of the 33 retained section keys.
- Legacy values in the removed list, empty values, and unmatched values stay `NULL` in the new columns.
- The plan does not infer a missing context from another column, email, role, or related schedule row.
- A later decision can map the removed or unmatched values only after a trusted source or a manual review proves the context.

#### 2.4 Part A — read-only prechecks, previews, and report
Run only these read-only queries first. Do not run Part B until the review is approved.

```sql
-- A1: schema, current grants, policies, and triggers (read-only).
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'profiles'
  AND column_name IN (
    'department', 'academic_college', 'academic_branch', 'academic_department',
    'academic_section', 'academic_specialization', 'academic_level'
  )
ORDER BY column_name;

SELECT grantee, privilege_type, column_name
FROM information_schema.column_privileges
WHERE table_schema = 'public'
  AND table_name = 'profiles'
  AND grantee IN ('authenticated', 'anon', 'PUBLIC')
ORDER BY grantee, privilege_type, column_name;

SELECT policyname, cmd, roles, qual, with_check
FROM pg_policies
WHERE schemaname = 'public' AND tablename = 'profiles'
ORDER BY policyname;

SELECT t.tgname
FROM pg_trigger t
JOIN pg_class c ON c.oid = t.tgrelid
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public' AND c.relname = 'profiles' AND NOT t.tgisinternal
ORDER BY t.tgname;

-- A2: report. Expected update counts per column and remaining NULL cases.
WITH backfill_map (
  section_key, college, branch, department, specialization
) AS (
VALUES
('إعلام', 'آداب', 'آداب', 'علم الاجتماع', 'إعلام'),
  ('اجتماع', 'آداب', 'آداب', 'علم الاجتماع', 'اجتماع'),
  ('الأنثروبولوجيا والفولكلور', 'آداب', 'آداب', 'علم الاجتماع', 'الأنثروبولوجيا والفولكلور'),
  ('الدراسات الاجتماعية', 'تربية', 'تربية أساسي', 'الدراسات الاجتماعية', NULL),
  ('الرياضة', 'تربية', 'تربية أساسي', 'الرياضة', NULL),
  ('الرياضيات والعلوم الأكتوارية', 'علوم', 'علوم', 'الرياضيات', 'الرياضيات والعلوم الأكتوارية'),
  ('العلوم البيولوجية التطبيقية', 'علوم', 'علوم', 'الكيمياء', 'العلوم البيولوجية التطبيقية'),
  ('العلوم البيولوجية والجيولوجيا تربوي إنجليزي', 'تربية', 'تربية عام', 'الكيمياء', 'العلوم البيولوجية والجيولوجيا تربوي إنجليزي'),
  ('العلوم البيولوجية والجيولوجيا تربوي عربي', 'تربية', 'تربية عام', 'الكيمياء', 'العلوم البيولوجية والجيولوجيا تربوي عربي'),
  ('الفيزياء الحيوية', 'علوم', 'علوم', 'الفيزياء', 'الفيزياء الحيوية'),
  ('الفيزياء والحاسب الآلي', 'علوم', 'علوم', 'الفيزياء', 'الفيزياء والحاسب الآلي'),
  ('الفيزياء والرياضيات البحتة', 'علوم', 'علوم', 'الفيزياء', 'الفيزياء والرياضيات البحتة'),
  ('الفيزياء والكيمياء', 'علوم', 'علوم', 'الفيزياء', 'الفيزياء والكيمياء'),
  ('الكيمياء الحيوية والتغذية', 'علوم', 'علوم', 'الكيمياء', 'الكيمياء الحيوية والتغذية'),
  ('الكيمياء والحيوان', 'علوم', 'علوم', 'علم الحيوان وكيمياء', 'الكيمياء والحيوان'),
  ('الكيمياء والنبات', 'علوم', 'علوم', 'الكيمياء', 'الكيمياء والنبات'),
  ('اللغة الإنجليزية', 'تربية', 'تربية أساسي', 'اللغة الإنجليزية', NULL),
  ('اللغة العربية', 'تربية', 'تربية أساسي', 'اللغة العربية', NULL),
  ('الميكروبيولوجي والكيمياء', 'علوم', 'علوم', 'الكيمياء', 'الميكروبيولوجي والكيمياء'),
  ('تربوي إعدادي وثانوي', 'تربية', 'تربية عام', 'اللغة العربية', 'تربوي إعدادي وثانوي'),
  ('تربوي ابتدائي', 'تربية', 'تربية أساسي', 'اللغة العربية', 'تربوي ابتدائي'),
  ('تربية طفولة', 'تربية', 'تربية طفولة', 'تربية طفولة', NULL),
  ('تربية طفولة (نظام قديم)', 'تربية', 'تربية طفولة', 'تربية طفولة', 'تربية طفولة (نظام قديم)'),
  ('تصميم النظم التكنولوجية التعليمية', 'تربية', 'تربية عام', 'تكنولوجيا التعليم والمعلومات', 'تصميم النظم التكنولوجية التعليمية'),
  ('تكنولوجيا التعليم والمعلومات', 'تربية', 'تربية عام', 'تكنولوجيا التعليم والمعلومات', NULL),
  ('رياضيات تربوي إنجليزي', 'تربية', 'تربية عام', 'الرياضيات', 'رياضيات تربوي إنجليزي'),
  ('رياضيات تربوي عربي', 'تربية', 'تربية عام', 'الرياضيات', 'رياضيات تربوي عربي'),
  ('علم الحيوان', 'علوم', 'علوم', 'علم الحيوان', NULL),
  ('فلسفة تربوي', 'تربية', 'تربية عام', 'فلسفة واجتماع', 'فلسفة تربوي'),
  ('فيزياء تربوي إنجليزي', 'تربية', 'تربية عام', 'الفيزياء', 'فيزياء تربوي إنجليزي'),
  ('فيزياء تربوي عربي', 'تربية', 'تربية عام', 'الفيزياء', 'فيزياء تربوي عربي'),
  ('كيمياء تربوي إنجليزي', 'تربية', 'تربية عام', 'الكيمياء', 'كيمياء تربوي إنجليزي'),
  ('كيمياء تربوي عربي', 'تربية', 'تربية عام', 'الكيمياء', 'كيمياء تربوي عربي')
),
ambiguous(section_key) AS (
VALUES
  ('انتساب'), ('عام'), ('انتظام وانتساب'), ('تربوي'), ('عام وانتساب'),
  ('الرياضيات'), ('الفيزياء'), ('الكيمياء'), ('العلوم'), ('مواد')
),
student AS (
  SELECT
    p.*,
    bm.section_key,
    bm.college,
    bm.branch,
    bm.department AS mapped_department,
    bm.specialization,
    a.section_key AS ambiguous_section
  FROM public.profiles AS p
  LEFT JOIN backfill_map AS bm
    ON btrim(p.department) = bm.section_key
  LEFT JOIN ambiguous AS a
    ON btrim(p.department) = a.section_key
  WHERE p.role = 'student'
)
SELECT
  count(*) AS student_rows,
  count(*) FILTER (WHERE department IS NOT NULL) AS student_with_legacy_department,
  count(*) FILTER (
    WHERE section_key IS NOT NULL
      AND (
        academic_college IS NULL OR
        academic_branch IS NULL OR
        mapped_department IS NULL OR
        academic_section IS NULL OR
        (specialization IS NOT NULL AND academic_specialization IS NULL)
      )
  ) AS candidate_rows,
  count(*) FILTER (
    WHERE section_key IS NOT NULL AND college IS NOT NULL AND academic_college IS NULL
  ) AS expected_update_academic_college,
  count(*) FILTER (
    WHERE section_key IS NOT NULL AND branch IS NOT NULL AND academic_branch IS NULL
  ) AS expected_update_academic_branch,
  count(*) FILTER (
    WHERE section_key IS NOT NULL AND mapped_department IS NOT NULL AND academic_department IS NULL
  ) AS expected_update_academic_department,
  count(*) FILTER (
    WHERE section_key IS NOT NULL AND academic_section IS NULL
  ) AS expected_update_academic_section,
  count(*) FILTER (
    WHERE section_key IS NOT NULL AND specialization IS NOT NULL AND academic_specialization IS NULL
  ) AS expected_update_academic_specialization,
  count(*) FILTER (WHERE ambiguous_section IS NOT NULL) AS ambiguous_remaining_null,
  count(*) FILTER (WHERE department IS NOT NULL AND section_key IS NULL) AS unmapped_remaining_null
FROM student;

-- A3: mapping checks. Expected result: zero rows.
WITH backfill_map (
  section_key, college, branch, department, specialization
) AS (
VALUES
('إعلام', 'آداب', 'آداب', 'علم الاجتماع', 'إعلام'),
  ('اجتماع', 'آداب', 'آداب', 'علم الاجتماع', 'اجتماع'),
  ('الأنثروبولوجيا والفولكلور', 'آداب', 'آداب', 'علم الاجتماع', 'الأنثروبولوجيا والفولكلور'),
  ('الدراسات الاجتماعية', 'تربية', 'تربية أساسي', 'الدراسات الاجتماعية', NULL),
  ('الرياضة', 'تربية', 'تربية أساسي', 'الرياضة', NULL),
  ('الرياضيات والعلوم الأكتوارية', 'علوم', 'علوم', 'الرياضيات', 'الرياضيات والعلوم الأكتوارية'),
  ('العلوم البيولوجية التطبيقية', 'علوم', 'علوم', 'الكيمياء', 'العلوم البيولوجية التطبيقية'),
  ('العلوم البيولوجية والجيولوجيا تربوي إنجليزي', 'تربية', 'تربية عام', 'الكيمياء', 'العلوم البيولوجية والجيولوجيا تربوي إنجليزي'),
  ('العلوم البيولوجية والجيولوجيا تربوي عربي', 'تربية', 'تربية عام', 'الكيمياء', 'العلوم البيولوجية والجيولوجيا تربوي عربي'),
  ('الفيزياء الحيوية', 'علوم', 'علوم', 'الفيزياء', 'الفيزياء الحيوية'),
  ('الفيزياء والحاسب الآلي', 'علوم', 'علوم', 'الفيزياء', 'الفيزياء والحاسب الآلي'),
  ('الفيزياء والرياضيات البحتة', 'علوم', 'علوم', 'الفيزياء', 'الفيزياء والرياضيات البحتة'),
  ('الفيزياء والكيمياء', 'علوم', 'علوم', 'الفيزياء', 'الفيزياء والكيمياء'),
  ('الكيمياء الحيوية والتغذية', 'علوم', 'علوم', 'الكيمياء', 'الكيمياء الحيوية والتغذية'),
  ('الكيمياء والحيوان', 'علوم', 'علوم', 'علم الحيوان وكيمياء', 'الكيمياء والحيوان'),
  ('الكيمياء والنبات', 'علوم', 'علوم', 'الكيمياء', 'الكيمياء والنبات'),
  ('اللغة الإنجليزية', 'تربية', 'تربية أساسي', 'اللغة الإنجليزية', NULL),
  ('اللغة العربية', 'تربية', 'تربية أساسي', 'اللغة العربية', NULL),
  ('الميكروبيولوجي والكيمياء', 'علوم', 'علوم', 'الكيمياء', 'الميكروبيولوجي والكيمياء'),
  ('تربوي إعدادي وثانوي', 'تربية', 'تربية عام', 'اللغة العربية', 'تربوي إعدادي وثانوي'),
  ('تربوي ابتدائي', 'تربية', 'تربية أساسي', 'اللغة العربية', 'تربوي ابتدائي'),
  ('تربية طفولة', 'تربية', 'تربية طفولة', 'تربية طفولة', NULL),
  ('تربية طفولة (نظام قديم)', 'تربية', 'تربية طفولة', 'تربية طفولة', 'تربية طفولة (نظام قديم)'),
  ('تصميم النظم التكنولوجية التعليمية', 'تربية', 'تربية عام', 'تكنولوجيا التعليم والمعلومات', 'تصميم النظم التكنولوجية التعليمية'),
  ('تكنولوجيا التعليم والمعلومات', 'تربية', 'تربية عام', 'تكنولوجيا التعليم والمعلومات', NULL),
  ('رياضيات تربوي إنجليزي', 'تربية', 'تربية عام', 'الرياضيات', 'رياضيات تربوي إنجليزي'),
  ('رياضيات تربوي عربي', 'تربية', 'تربية عام', 'الرياضيات', 'رياضيات تربوي عربي'),
  ('علم الحيوان', 'علوم', 'علوم', 'علم الحيوان', NULL),
  ('فلسفة تربوي', 'تربية', 'تربية عام', 'فلسفة واجتماع', 'فلسفة تربوي'),
  ('فيزياء تربوي إنجليزي', 'تربية', 'تربية عام', 'الفيزياء', 'فيزياء تربوي إنجليزي'),
  ('فيزياء تربوي عربي', 'تربية', 'تربية عام', 'الفيزياء', 'فيزياء تربوي عربي'),
  ('كيمياء تربوي إنجليزي', 'تربية', 'تربية عام', 'الكيمياء', 'كيمياء تربوي إنجليزي'),
  ('كيمياء تربوي عربي', 'تربية', 'تربية عام', 'الكيمياء', 'كيمياء تربوي عربي')
),
forbidden(section_key) AS (
VALUES
  ('انتساب'), ('عام'), ('انتظام وانتساب'), ('تربوي'), ('عام وانتساب'),
  ('الرياضيات'), ('الفيزياء'), ('الكيمياء'), ('العلوم'), ('مواد')
)
SELECT 'duplicate_section' AS check_name, section_key, count(*) AS issue_count
FROM backfill_map
GROUP BY section_key
HAVING count(*) <> 1
UNION ALL
SELECT 'forbidden_section', section_key, 1
FROM backfill_map
WHERE section_key IN (SELECT section_key FROM forbidden)
UNION ALL
SELECT 'invalid_specialization', section_key, 1
FROM backfill_map
WHERE specialization IS NOT NULL
  AND (
    specialization IN (SELECT section_key FROM forbidden)
    OR specialization = department
    OR specialization = branch
  )
UNION ALL
SELECT 'branch_college_mismatch', section_key, 1
FROM backfill_map
WHERE college IS DISTINCT FROM CASE branch
  WHEN 'آداب' THEN 'آداب'
  WHEN 'علوم' THEN 'علوم'
  WHEN 'تربية عام' THEN 'تربية'
  WHEN 'تربية أساسي' THEN 'تربية'
  WHEN 'تربية طفولة' THEN 'تربية'
  ELSE NULL
END;

-- A4: student legacy departments not in the retained mapping.
WITH backfill_map (section_key) AS (
  SELECT section_key FROM (
VALUES
('إعلام', 'آداب', 'آداب', 'علم الاجتماع', 'إعلام'),
  ('اجتماع', 'آداب', 'آداب', 'علم الاجتماع', 'اجتماع'),
  ('الأنثروبولوجيا والفولكلور', 'آداب', 'آداب', 'علم الاجتماع', 'الأنثروبولوجيا والفولكلور'),
  ('الدراسات الاجتماعية', 'تربية', 'تربية أساسي', 'الدراسات الاجتماعية', NULL),
  ('الرياضة', 'تربية', 'تربية أساسي', 'الرياضة', NULL),
  ('الرياضيات والعلوم الأكتوارية', 'علوم', 'علوم', 'الرياضيات', 'الرياضيات والعلوم الأكتوارية'),
  ('العلوم البيولوجية التطبيقية', 'علوم', 'علوم', 'الكيمياء', 'العلوم البيولوجية التطبيقية'),
  ('العلوم البيولوجية والجيولوجيا تربوي إنجليزي', 'تربية', 'تربية عام', 'الكيمياء', 'العلوم البيولوجية والجيولوجيا تربوي إنجليزي'),
  ('العلوم البيولوجية والجيولوجيا تربوي عربي', 'تربية', 'تربية عام', 'الكيمياء', 'العلوم البيولوجية والجيولوجيا تربوي عربي'),
  ('الفيزياء الحيوية', 'علوم', 'علوم', 'الفيزياء', 'الفيزياء الحيوية'),
  ('الفيزياء والحاسب الآلي', 'علوم', 'علوم', 'الفيزياء', 'الفيزياء والحاسب الآلي'),
  ('الفيزياء والرياضيات البحتة', 'علوم', 'علوم', 'الفيزياء', 'الفيزياء والرياضيات البحتة'),
  ('الفيزياء والكيمياء', 'علوم', 'علوم', 'الفيزياء', 'الفيزياء والكيمياء'),
  ('الكيمياء الحيوية والتغذية', 'علوم', 'علوم', 'الكيمياء', 'الكيمياء الحيوية والتغذية'),
  ('الكيمياء والحيوان', 'علوم', 'علوم', 'علم الحيوان وكيمياء', 'الكيمياء والحيوان'),
  ('الكيمياء والنبات', 'علوم', 'علوم', 'الكيمياء', 'الكيمياء والنبات'),
  ('اللغة الإنجليزية', 'تربية', 'تربية أساسي', 'اللغة الإنجليزية', NULL),
  ('اللغة العربية', 'تربية', 'تربية أساسي', 'اللغة العربية', NULL),
  ('الميكروبيولوجي والكيمياء', 'علوم', 'علوم', 'الكيمياء', 'الميكروبيولوجي والكيمياء'),
  ('تربوي إعدادي وثانوي', 'تربية', 'تربية عام', 'اللغة العربية', 'تربوي إعدادي وثانوي'),
  ('تربوي ابتدائي', 'تربية', 'تربية أساسي', 'اللغة العربية', 'تربوي ابتدائي'),
  ('تربية طفولة', 'تربية', 'تربية طفولة', 'تربية طفولة', NULL),
  ('تربية طفولة (نظام قديم)', 'تربية', 'تربية طفولة', 'تربية طفولة', 'تربية طفولة (نظام قديم)'),
  ('تصميم النظم التكنولوجية التعليمية', 'تربية', 'تربية عام', 'تكنولوجيا التعليم والمعلومات', 'تصميم النظم التكنولوجية التعليمية'),
  ('تكنولوجيا التعليم والمعلومات', 'تربية', 'تربية عام', 'تكنولوجيا التعليم والمعلومات', NULL),
  ('رياضيات تربوي إنجليزي', 'تربية', 'تربية عام', 'الرياضيات', 'رياضيات تربوي إنجليزي'),
  ('رياضيات تربوي عربي', 'تربية', 'تربية عام', 'الرياضيات', 'رياضيات تربوي عربي'),
  ('علم الحيوان', 'علوم', 'علوم', 'علم الحيوان', NULL),
  ('فلسفة تربوي', 'تربية', 'تربية عام', 'فلسفة واجتماع', 'فلسفة تربوي'),
  ('فيزياء تربوي إنجليزي', 'تربية', 'تربية عام', 'الفيزياء', 'فيزياء تربوي إنجليزي'),
  ('فيزياء تربوي عربي', 'تربية', 'تربية عام', 'الفيزياء', 'فيزياء تربوي عربي'),
  ('كيمياء تربوي إنجليزي', 'تربية', 'تربية عام', 'الكيمياء', 'كيمياء تربوي إنجليزي'),
  ('كيمياء تربوي عربي', 'تربية', 'تربية عام', 'الكيمياء', 'كيمياء تربوي عربي')
  ) AS x(section_key, college, branch, department, specialization)
)
SELECT DISTINCT btrim(p.department) AS unmapped_legacy_department, count(*) AS student_rows
FROM public.profiles AS p
WHERE p.role = 'student'
  AND p.department IS NOT NULL
  AND btrim(p.department) NOT IN (SELECT section_key FROM backfill_map)
GROUP BY 1
ORDER BY 1;
```

#### 2.5 Part B — execution SQL (do not execute)
This part runs only after explicit approval. It uses `BEGIN` and `COMMIT`. It adds no `GRANT` and no `REVOKE`. It has hard guard blocks. Any guard failure raises an exception and aborts the transaction before `UPDATE` or before `COMMIT`.

```sql
BEGIN;

-- B1: add nullable columns only. No permission change here.
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS academic_college text,
  ADD COLUMN IF NOT EXISTS academic_branch text,
  ADD COLUMN IF NOT EXISTS academic_department text,
  ADD COLUMN IF NOT EXISTS academic_section text,
  ADD COLUMN IF NOT EXISTS academic_specialization text;

-- B2: reviewed mapping loaded into a transaction-local table.
CREATE TEMP TABLE _backfill_map (
  section_key text PRIMARY KEY,
  college text NOT NULL,
  branch text NOT NULL,
  department text NOT NULL,
  specialization text
) ON COMMIT DROP;

INSERT INTO _backfill_map (section_key, college, branch, department, specialization)
VALUES
('إعلام', 'آداب', 'آداب', 'علم الاجتماع', 'إعلام'),
  ('اجتماع', 'آداب', 'آداب', 'علم الاجتماع', 'اجتماع'),
  ('الأنثروبولوجيا والفولكلور', 'آداب', 'آداب', 'علم الاجتماع', 'الأنثروبولوجيا والفولكلور'),
  ('الدراسات الاجتماعية', 'تربية', 'تربية أساسي', 'الدراسات الاجتماعية', NULL),
  ('الرياضة', 'تربية', 'تربية أساسي', 'الرياضة', NULL),
  ('الرياضيات والعلوم الأكتوارية', 'علوم', 'علوم', 'الرياضيات', 'الرياضيات والعلوم الأكتوارية'),
  ('العلوم البيولوجية التطبيقية', 'علوم', 'علوم', 'الكيمياء', 'العلوم البيولوجية التطبيقية'),
  ('العلوم البيولوجية والجيولوجيا تربوي إنجليزي', 'تربية', 'تربية عام', 'الكيمياء', 'العلوم البيولوجية والجيولوجيا تربوي إنجليزي'),
  ('العلوم البيولوجية والجيولوجيا تربوي عربي', 'تربية', 'تربية عام', 'الكيمياء', 'العلوم البيولوجية والجيولوجيا تربوي عربي'),
  ('الفيزياء الحيوية', 'علوم', 'علوم', 'الفيزياء', 'الفيزياء الحيوية'),
  ('الفيزياء والحاسب الآلي', 'علوم', 'علوم', 'الفيزياء', 'الفيزياء والحاسب الآلي'),
  ('الفيزياء والرياضيات البحتة', 'علوم', 'علوم', 'الفيزياء', 'الفيزياء والرياضيات البحتة'),
  ('الفيزياء والكيمياء', 'علوم', 'علوم', 'الفيزياء', 'الفيزياء والكيمياء'),
  ('الكيمياء الحيوية والتغذية', 'علوم', 'علوم', 'الكيمياء', 'الكيمياء الحيوية والتغذية'),
  ('الكيمياء والحيوان', 'علوم', 'علوم', 'علم الحيوان وكيمياء', 'الكيمياء والحيوان'),
  ('الكيمياء والنبات', 'علوم', 'علوم', 'الكيمياء', 'الكيمياء والنبات'),
  ('اللغة الإنجليزية', 'تربية', 'تربية أساسي', 'اللغة الإنجليزية', NULL),
  ('اللغة العربية', 'تربية', 'تربية أساسي', 'اللغة العربية', NULL),
  ('الميكروبيولوجي والكيمياء', 'علوم', 'علوم', 'الكيمياء', 'الميكروبيولوجي والكيمياء'),
  ('تربوي إعدادي وثانوي', 'تربية', 'تربية عام', 'اللغة العربية', 'تربوي إعدادي وثانوي'),
  ('تربوي ابتدائي', 'تربية', 'تربية أساسي', 'اللغة العربية', 'تربوي ابتدائي'),
  ('تربية طفولة', 'تربية', 'تربية طفولة', 'تربية طفولة', NULL),
  ('تربية طفولة (نظام قديم)', 'تربية', 'تربية طفولة', 'تربية طفولة', 'تربية طفولة (نظام قديم)'),
  ('تصميم النظم التكنولوجية التعليمية', 'تربية', 'تربية عام', 'تكنولوجيا التعليم والمعلومات', 'تصميم النظم التكنولوجية التعليمية'),
  ('تكنولوجيا التعليم والمعلومات', 'تربية', 'تربية عام', 'تكنولوجيا التعليم والمعلومات', NULL),
  ('رياضيات تربوي إنجليزي', 'تربية', 'تربية عام', 'الرياضيات', 'رياضيات تربوي إنجليزي'),
  ('رياضيات تربوي عربي', 'تربية', 'تربية عام', 'الرياضيات', 'رياضيات تربوي عربي'),
  ('علم الحيوان', 'علوم', 'علوم', 'علم الحيوان', NULL),
  ('فلسفة تربوي', 'تربية', 'تربية عام', 'فلسفة واجتماع', 'فلسفة تربوي'),
  ('فيزياء تربوي إنجليزي', 'تربية', 'تربية عام', 'الفيزياء', 'فيزياء تربوي إنجليزي'),
  ('فيزياء تربوي عربي', 'تربية', 'تربية عام', 'الفيزياء', 'فيزياء تربوي عربي'),
  ('كيمياء تربوي إنجليزي', 'تربية', 'تربية عام', 'الكيمياء', 'كيمياء تربوي إنجليزي'),
  ('كيمياء تربوي عربي', 'تربية', 'تربية عام', 'الكيمياء', 'كيمياء تربوي عربي');

CREATE TEMP TABLE _run ON COMMIT DROP AS
SELECT gen_random_uuid() AS run_id;

-- B3: hard guards. A failure raises and aborts the transaction before UPDATE.
DO $$
DECLARE
  v_count bigint;
  v_forbidden text[] := ARRAY[
    'انتساب', 'عام', 'انتظام وانتساب', 'تربوي', 'عام وانتساب',
    'الرياضيات', 'الفيزياء', 'الكيمياء', 'العلوم', 'مواد'
  ];
BEGIN
  SELECT count(*) INTO v_count
  FROM (VALUES
    ('academic_college'), ('academic_branch'), ('academic_department'),
    ('academic_section'), ('academic_specialization')
  ) AS req(col)
  WHERE NOT EXISTS (
    SELECT 1
    FROM information_schema.columns c
    WHERE c.table_schema = 'public'
      AND c.table_name = 'profiles'
      AND c.column_name = req.col
      AND c.data_type = 'text'
      AND c.is_nullable = 'YES'
      AND c.column_default IS NULL
  );
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'STOP: required column missing or has unexpected type/nullability/default';
  END IF;

  SELECT count(*) INTO v_count
  FROM pg_policies
  WHERE schemaname = 'public' AND tablename = 'profiles' AND policyname = 'profiles_update_own';
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'STOP: profiles_update_own policy missing';
  END IF;

  SELECT count(*) INTO v_count
  FROM pg_trigger t
  JOIN pg_class c ON c.oid = t.tgrelid
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public'
    AND c.relname = 'profiles'
    AND t.tgname = 'trg_profiles_guard_update'
    AND NOT t.tgisinternal;
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'STOP: trg_profiles_guard_update trigger missing';
  END IF;

  SELECT count(*) INTO v_count
  FROM _backfill_map
  WHERE section_key = ANY(v_forbidden);
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'STOP: forbidden generic section in mapping';
  END IF;

  SELECT count(*) INTO v_count
  FROM _backfill_map
  WHERE college IS DISTINCT FROM CASE branch
    WHEN 'آداب' THEN 'آداب'
    WHEN 'علوم' THEN 'علوم'
    WHEN 'تربية عام' THEN 'تربية'
    WHEN 'تربية أساسي' THEN 'تربية'
    WHEN 'تربية طفولة' THEN 'تربية'
    ELSE NULL
  END;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'STOP: branch/college mismatch in mapping';
  END IF;

  SELECT count(*) INTO v_count
  FROM _backfill_map
  WHERE specialization IS NOT NULL
    AND (
      specialization = ANY(v_forbidden)
      OR specialization = department
      OR specialization = branch
    );
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'STOP: invalid specialization in mapping';
  END IF;

  SELECT count(*) INTO v_count
  FROM information_schema.column_privileges cp
  WHERE cp.table_schema = 'public'
    AND cp.table_name = 'profiles'
    AND cp.grantee IN ('authenticated', 'PUBLIC')
    AND cp.privilege_type = 'UPDATE'
    AND cp.column_name IN (
      'academic_college', 'academic_branch', 'academic_department',
      'academic_section', 'academic_specialization'
    );
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'STOP: authenticated already has UPDATE on academic columns; review grant';
  END IF;

  SELECT count(*) INTO v_count
  FROM (
    SELECT section_key
    FROM _backfill_map
    GROUP BY section_key
    HAVING count(*) <> 1
  ) AS d;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'STOP: duplicate mapping key';
  END IF;
END $$;

-- B4: persistent backup table. It is not deleted by rollback.
CREATE TABLE IF NOT EXISTS public.profile_academic_backfill_backup (
  backup_id bigserial PRIMARY KEY,
  run_id uuid NOT NULL,
  profile_id uuid NOT NULL,
  backed_up_at timestamptz NOT NULL DEFAULT now(),
  old_academic_college text,
  old_academic_branch text,
  old_academic_department text,
  old_academic_section text,
  old_academic_specialization text,
  old_department text,
  old_updated_at timestamptz,
  new_academic_college text,
  new_academic_branch text,
  new_academic_department text,
  new_academic_section text,
  new_academic_specialization text,
  rollback_done_at timestamptz
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_profile_academic_backfill_backup_run_profile
  ON public.profile_academic_backfill_backup (run_id, profile_id);

INSERT INTO public.profile_academic_backfill_backup (
  run_id, profile_id,
  old_academic_college, old_academic_branch, old_academic_department,
  old_academic_section, old_academic_specialization, old_department, old_updated_at,
  new_academic_college, new_academic_branch, new_academic_department,
  new_academic_section, new_academic_specialization
)
SELECT
  r.run_id, p.id,
  p.academic_college, p.academic_branch, p.academic_department,
  p.academic_section, p.academic_specialization, p.department, p.updated_at,
  m.college, m.branch, m.department, m.section_key, m.specialization
FROM public.profiles AS p
JOIN _backfill_map AS m
  ON btrim(p.department) = m.section_key
CROSS JOIN _run AS r
WHERE p.role = 'student'
  AND (
    p.academic_college IS NULL OR
    p.academic_branch IS NULL OR
    p.academic_department IS NULL OR
    p.academic_section IS NULL OR
    (m.specialization IS NOT NULL AND p.academic_specialization IS NULL)
  )
ON CONFLICT (run_id, profile_id) DO NOTHING;

-- B5: guard backup count and old values before UPDATE.
DO $$
DECLARE
  v_backup bigint;
  v_expected bigint;
  v_bad bigint;
BEGIN
  SELECT count(*) INTO v_backup
  FROM public.profile_academic_backfill_backup b
  JOIN _run r ON b.run_id = r.run_id;

  SELECT count(*) INTO v_expected
  FROM public.profiles p
  JOIN _backfill_map m ON btrim(p.department) = m.section_key
  WHERE p.role = 'student'
    AND (
      p.academic_college IS NULL OR
      p.academic_branch IS NULL OR
      p.academic_department IS NULL OR
      p.academic_section IS NULL OR
      (m.specialization IS NOT NULL AND p.academic_specialization IS NULL)
    );

  IF v_backup <> v_expected THEN
    RAISE EXCEPTION 'STOP: backup count % does not match candidate count %', v_backup, v_expected;
  END IF;

  SELECT count(*) INTO v_bad
  FROM public.profile_academic_backfill_backup b
  JOIN public.profiles p ON p.id = b.profile_id
  JOIN _run r ON b.run_id = r.run_id
  WHERE p.role <> 'student'
     OR p.academic_college IS DISTINCT FROM b.old_academic_college
     OR p.academic_branch IS DISTINCT FROM b.old_academic_branch
     OR p.academic_department IS DISTINCT FROM b.old_academic_department
     OR p.academic_section IS DISTINCT FROM b.old_academic_section
     OR p.academic_specialization IS DISTINCT FROM b.old_academic_specialization
     OR p.department IS DISTINCT FROM b.old_department;

  IF v_bad <> 0 THEN
    RAISE EXCEPTION 'STOP: backup old values do not match current rows or non-student row found';
  END IF;
END $$;

-- B6: guarded UPDATE. The row count must match the backup count.
DO $$
DECLARE
  v_updated bigint;
  v_expected bigint;
BEGIN
  UPDATE public.profiles AS p
  SET
    academic_college = COALESCE(p.academic_college, b.new_academic_college),
    academic_branch = COALESCE(p.academic_branch, b.new_academic_branch),
    academic_department = COALESCE(p.academic_department, b.new_academic_department),
    academic_section = COALESCE(p.academic_section, b.new_academic_section),
    academic_specialization = COALESCE(p.academic_specialization, b.new_academic_specialization)
  FROM public.profile_academic_backfill_backup AS b
  CROSS JOIN _run AS r
  WHERE p.id = b.profile_id
    AND b.run_id = r.run_id
    AND p.role = 'student'
    AND b.rollback_done_at IS NULL
    AND (
      p.academic_college IS NULL OR
      p.academic_branch IS NULL OR
      p.academic_department IS NULL OR
      p.academic_section IS NULL OR
      (b.new_academic_specialization IS NOT NULL AND p.academic_specialization IS NULL)
    );

  GET DIAGNOSTICS v_updated = ROW_COUNT;

  SELECT count(*) INTO v_expected
  FROM public.profile_academic_backfill_backup b
  JOIN _run r ON b.run_id = r.run_id
  WHERE b.rollback_done_at IS NULL;

  IF v_updated <> v_expected THEN
    RAISE EXCEPTION 'STOP: updated row count % does not match backup count %', v_updated, v_expected;
  END IF;
END $$;

-- B7: post-update verification. A failure aborts before COMMIT.
DO $$
DECLARE
  v_bad bigint;
BEGIN
  SELECT count(*) INTO v_bad
  FROM public.profile_academic_backfill_backup b
  JOIN public.profiles p ON p.id = b.profile_id
  JOIN _run r ON b.run_id = r.run_id
  WHERE p.role <> 'student';

  IF v_bad <> 0 THEN
    RAISE EXCEPTION 'STOP: non-student row found in backup';
  END IF;

  SELECT count(*) INTO v_bad
  FROM public.profile_academic_backfill_backup b
  JOIN public.profiles p ON p.id = b.profile_id
  JOIN _run r ON b.run_id = r.run_id
  WHERE p.role = 'student'
    AND (
      (b.new_academic_college IS NOT NULL AND p.academic_college IS DISTINCT FROM COALESCE(b.old_academic_college, b.new_academic_college)) OR
      (b.new_academic_branch IS NOT NULL AND p.academic_branch IS DISTINCT FROM COALESCE(b.old_academic_branch, b.new_academic_branch)) OR
      (b.new_academic_department IS NOT NULL AND p.academic_department IS DISTINCT FROM COALESCE(b.old_academic_department, b.new_academic_department)) OR
      (b.new_academic_section IS NOT NULL AND p.academic_section IS DISTINCT FROM COALESCE(b.old_academic_section, b.new_academic_section)) OR
      (b.new_academic_specialization IS NOT NULL AND p.academic_specialization IS DISTINCT FROM COALESCE(b.old_academic_specialization, b.new_academic_specialization))
    );

  IF v_bad <> 0 THEN
    RAISE EXCEPTION 'STOP: post-update verification failed';
  END IF;
END $$;

COMMIT;
```

#### 2.6 Part C — rollback SQL (run only after COMMIT, if needed)
This restores the latest unrolled run. It does not delete backup rows. It restores the five academic columns. It does not change legacy `department` (the backfill does not change it). `updated_at` is changed by the existing trigger during rollback; the old value is kept in `old_updated_at` for audit.

```sql
BEGIN;

CREATE TEMP TABLE _rollback_run ON COMMIT DROP AS
SELECT run_id
FROM public.profile_academic_backfill_backup
WHERE rollback_done_at IS NULL
ORDER BY backed_up_at DESC
LIMIT 1;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM _rollback_run) THEN
    RAISE EXCEPTION 'STOP: no unrolled backfill run found';
  END IF;
END $$;

UPDATE public.profiles AS p
SET
  academic_college = b.old_academic_college,
  academic_branch = b.old_academic_branch,
  academic_department = b.old_academic_department,
  academic_section = b.old_academic_section,
  academic_specialization = b.old_academic_specialization
FROM public.profile_academic_backfill_backup AS b
CROSS JOIN _rollback_run AS r
WHERE p.id = b.profile_id
  AND b.run_id = r.run_id
  AND b.rollback_done_at IS NULL;

UPDATE public.profile_academic_backfill_backup AS b
SET rollback_done_at = now()
FROM _rollback_run AS r
WHERE b.run_id = r.run_id
  AND b.rollback_done_at IS NULL;

COMMIT;
```

#### 2.7 Expected update report (from Part A query A2)
Actual counts are not available because production was not queried. Query A2 returns these values. Do not run Part B until the counts are reviewed and approved.

| Report field | Meaning |
|---|---|
| `student_rows` | All student profiles. |
| `student_with_legacy_department` | Student rows with a non-null legacy `department`. |
| `candidate_rows` | Student rows the UPDATE would touch. |
| `expected_update_academic_college` | Rows that would get a non-null `academic_college`. |
| `expected_update_academic_branch` | Rows that would get a non-null `academic_branch`. |
| `expected_update_academic_department` | Rows that would get a non-null `academic_department`. |
| `expected_update_academic_section` | Rows that would get a non-null `academic_section`. |
| `expected_update_academic_specialization` | Rows that would get a non-null `academic_specialization`. |
| `ambiguous_remaining_null` | Student rows with a removed generic/overlapping value. They stay NULL in the new columns. |
| `unmapped_remaining_null` | Student rows with a non-null legacy value outside the retained mapping. They stay NULL in the new columns. |

Expected result for non-student rows: zero rows receive new academic values. The UPDATE has `WHERE p.role = 'student'`.

#### 2.8 Risks, stop conditions, and limits
Risks:
- Text equality between `profiles.department` and a section key is a candidate signal only.
- A legacy value may mean something different from `schedules.section` even when the text matches.
- The plan cannot prove legacy semantics from the database alone.
- `academic_level` is not filled by this plan.
- The backup table adds storage and must stay until rollback is no longer needed.

Stop conditions (enforced by `DO` guards in Part B):
- A required new column is missing, is not `text`, is `NOT NULL`, or has a default.
- `profiles_update_own` policy or `trg_profiles_guard_update` trigger is missing.
- A forbidden generic/overlapping section appears in the mapping.
- A mapping row has a branch/college mismatch.
- A mapping row has an invalid specialization.
- `authenticated` already has `UPDATE` on a new academic column.
- The backup count does not match the candidate count.
- A backup old value differs from the current row, or a non-student row is in the backup.
- The UPDATE row count does not match the backup count.
- Post-update verification fails.
- If any guard raises, the transaction aborts. If a client sends `COMMIT` after the error, PostgreSQL rolls back the transaction.

UNVERIFIED:
- Live production schema, column types, defaults, grants, policies, and triggers were not queried.
- Actual production counts for Part A are not known.
- Whether `migration-12`, `migration-13`, `migration-18`, and `migration-19` are applied in production is not verified.
- Whether legacy `profiles.department` values in production match the retained section keys is not verified.
- Real runtime behavior of the guards and rollback was not tested because no SQL was executed.

BLOCKED:
- No SQL was executed.
- No migration file was created.
- No application code was changed.
- No Supabase Auth, RLS, trigger, grant, or production data change was made.
- Part B is blocked until explicit approval and review of Part A counts.


### 3. Application changes (proposed)
- `src/auth/authService.js`:
  - Extend `updateOwnProfile` to accept `college`, `branch`, `officialDepartment`, `section`, `specialization`, `academicLevel`.
  - Map them to `academic_college`, `academic_branch`, `academic_department`, `academic_section`, `academic_specialization`, `academic_level`.
  - Keep partial-save retry for any blocked/missing column.
- `src/components/auth/AuthFlow.jsx`:
  - `RoleChoiceScreen`: save role first, then student fields (college/branch/department/section/level), faculty department only, employee free text, guest none.
  - `ProfileScreen`: read new columns first with fallback to `department`; initialize cascading from `academic_section` or inferred path; save all fields and mirror `department`.
- `src/utils/roleAccess.js`:
  - `studentPersonalSessions`: use `academic_section || academic_department || department` and `academic_level`.
- `src/App.jsx`:
  - Auto-apply filters from `academic_level` and `academic_section`/`academic_department`, with fallback.
- `src/components/home/HomeView.jsx`:
  - Display `academic_department` or `academic_section`, then `department`.
- `src/components/schedule/ScheduleView.jsx`:
  - Banner uses `academic_department`/`academic_section` and `academic_level`.
- `src/data/profileOptions.js`:
  - Add helpers for generic sections and derived specialization.

### 4. Role rules
- Student: full academic fields, with `academic_section` required for personal schedule; level best-effort.
- Faculty: `academic_department` only; no section/specialization.
- Employee: free-text `department`; no curated academic fields.
- Guest: no profile row; no academic fields.

### 5. Tests and protection
- Run existing `npm run lint`, `npm run build`, `node --test tests/auth.test.mjs`.
- Verify old accounts still load via fallback.
- Verify new accounts save and reload all selected fields.
- Verify NULL and ambiguous selections do not create false matches.
- Verify role and account_status remain unchanged after profile save.
- Verify Home and Schedule filters use new fields with fallback.
- Verify partial save returns a clear note when a column/grant is blocked.

### 6. Rollback plan
- Keep `department` as mirror; do not drop it in this phase.
- If new columns fail, application falls back to `department`.
- If migration must be reverted, leave columns unused first; only drop after backup and approval.
- No account, role, or approval data is deleted.

### Decisions needed before execution
1. Approve field names and derived-specialization rule.
2. Approve including `academic_level` in the same migration or separate.
3. Approve faculty branch backfill only when unique.
4. Approve storing academic fields in signup metadata in a later migration.
5. Approve keeping `department` as audit/mirror column.
