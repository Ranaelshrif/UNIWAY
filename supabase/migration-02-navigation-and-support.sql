-- ============================================================
-- UNIWAY — Migration 02: Navigation + Support
-- Generated: 2026-11-22
-- Source: annexFloor1Graph.ts
-- ============================================================

-- ------------------------------------------------------------
-- 1) Support tickets
-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.support_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('bug', 'idea')),
  message text NOT NULL
    CHECK (char_length(message) BETWEEN 5 AND 2000),
  contact text,
  user_agent text,
  app_version text,
  status text NOT NULL DEFAULT 'new'
    CHECK (status IN ('new', 'in_review', 'resolved')),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;

-- Remove any existing policies so this migration is safely re-runnable.
DROP POLICY IF EXISTS "anon_can_submit_ticket"
  ON public.support_tickets;
DROP POLICY IF EXISTS "auth_can_read_tickets"
  ON public.support_tickets;
DROP POLICY IF EXISTS "auth_can_update_tickets"
  ON public.support_tickets;
DROP POLICY IF EXISTS "users_can_submit_new_tickets"
  ON public.support_tickets;

-- Users can submit new tickets only.
CREATE POLICY "users_can_submit_new_tickets"
  ON public.support_tickets
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (status = 'new');

-- Explicit table permissions: submission only.
REVOKE ALL ON TABLE public.support_tickets FROM anon, authenticated;
GRANT INSERT ON TABLE public.support_tickets TO anon, authenticated;

-- No SELECT or UPDATE policy is created here.
-- Admin access must be added separately using the verified admin check.

-- ------------------------------------------------------------
-- 2) Annex Floor 1 navigation nodes
-- ------------------------------------------------------------

INSERT INTO public.navigation_nodes
  (id, floor_id, node_type, label_ar, room_id, x, y, access_status,
   cad_shape_ref, description)
VALUES
  ('node-f1-entrance-main', 'annex-f1', 'BUILDING_ENTRANCE', 'المدخل الجنوبي الرئيسي (بوابة الملحق)', NULL, 2927.9, 1553.6, 'STUDENT_ACCESS', 'shape275', 'المدخل الرئيسي المعتمد لمبنى الملحق المحدد بفتحة الباب المزدوج shape275 بعرض 176 وحدة رسم، يربط الفناء الخارجي ببهو المبنى'),
  ('node-f1-wp-foyer', 'annex-f1', 'CORRIDOR_WAYPOINT', 'بهو المدخل الرئيسي الداخلي', NULL, 2927.9, 1350, 'STUDENT_ACCESS', NULL, 'بهو الدخول الرئيسي الفسيح داخل المبنى، يوزع الحركة بين السلم الشرقي والشريان الأفقي'),
  ('node-f1-stair-se', 'annex-f1', 'STAIR_LANDING', 'بسطة السلم الجنوبي الشرقي (الدور 1)', NULL, 3245, 1260, 'STUDENT_ACCESS', 'shape17', 'بسطة السلم الرئيسي الممتد من الدور 1 حتى الدور 4'),
  ('node-f1-stair-ne', 'annex-f1', 'STAIR_LANDING', 'بسطة السلم الشمالي الشرقي (الدور 1)', NULL, 3286.7, 291.9, 'STUDENT_ACCESS', 'shape3', 'بسطة السلم الشمالي الشرقي الرابط للأدوار 1، 2، 3'),
  ('node-f1-stair-west', 'annex-f1', 'STAIR_LANDING', 'بسطة السلم الغربي (الدور 1)', NULL, 1142.1, 1290, 'STUDENT_ACCESS', 'group115 / shape116 / shape109', 'بسطة مدخل السلم الغربي بجوار معمل تكنولوجيا B الرابط للأدوار 1، 2، 3'),
  ('node-f1-junc-se', 'annex-f1', 'CORRIDOR_JUNCTION', 'تقاطع بهو المدخل الشرقي والممر الأفقي', NULL, 3070.3, 1220, 'STUDENT_ACCESS', 'Corridor intersection near shape17', 'نقطة التحول بين بهو المدخل والممر الأفقي الرئيسي والممر الشرقي الصاعد'),
  ('node-f1-junc-ne', 'annex-f1', 'CORRIDOR_JUNCTION', 'تقاطع الممر الشرقي ومعامل الكيمياء والسلم', NULL, 3070.3, 430, 'STUDENT_ACCESS', 'Corridor intersection near shape257', 'نقطة التحول إلى السلم الشمالي الشرقي ومعمل الكيمياء الحيوية'),
  ('node-f1-junc-west', 'annex-f1', 'CORRIDOR_JUNCTION', 'تقاطع الممر الأفقي مع الجناح الغربي', NULL, 1040, 1120, 'STUDENT_ACCESS', 'Corridor intersection near shape14 / shape157', 'نقطة التحول الرئيسية بين الشريان الأفقي والسلم الغربي ومعامل الوراثة'),
  ('node-f1-junc-genetics', 'annex-f1', 'CORRIDOR_JUNCTION', 'مدخل ممر معامل الوراثة', NULL, 1040, 980, 'STUDENT_ACCESS', 'Corridor junction along shape5 wall', 'نقطة التفرع الغربية المؤدية لممر معامل الوراثة الثلاثة'),
  ('node-f1-wp-c1', 'annex-f1', 'CORRIDOR_WAYPOINT', 'ممر أفقي (أمام قسم الاقتصاد المنزلي)', NULL, 2700.3, 1120, 'STUDENT_ACCESS', NULL, 'نقطة خط المنتصف في الممر الأفقي المتصل ببهو المدخل'),
  ('node-f1-wp-c2', 'annex-f1', 'CORRIDOR_WAYPOINT', 'ممر أفقي (أمام وحدة التعليم الإلكتروني)', NULL, 2401, 1120, 'STUDENT_ACCESS', NULL, 'نقطة خط المنتصف في الممر الأفقي مقابل باب وحدة التعليم الإلكتروني'),
  ('node-f1-wp-c3', 'annex-f1', 'CORRIDOR_WAYPOINT', 'ممر أفقي (أمام معمل اللغة الإنجليزية)', NULL, 2025, 1120, 'STUDENT_ACCESS', NULL, 'نقطة خط المنتصف في الممر الأفقي مقابل باب معمل اللغة الإنجليزية'),
  ('node-f1-wp-c4', 'annex-f1', 'CORRIDOR_WAYPOINT', 'ممر أفقي (أمام معمل تكنولوجيا التربية A)', NULL, 1640.1, 1120, 'STUDENT_ACCESS', NULL, 'نقطة خط المنتصف في الممر الأفقي مقابل باب معمل تكنولوجيا A'),
  ('node-f1-wp-c5', 'annex-f1', 'CORRIDOR_WAYPOINT', 'ممر أفقي (أمام معمل تكنولوجيا التربية B)', NULL, 1513.9, 1120, 'STUDENT_ACCESS', NULL, 'نقطة خط المنتصف في الممر الأفقي مقابل باب معمل تكنولوجيا B'),
  ('node-f1-wp-c6', 'annex-f1', 'CORRIDOR_WAYPOINT', 'ممر أفقي (امتداد الجناح الغربي)', NULL, 1256.2, 1120, 'STUDENT_ACCESS', NULL, 'نقطة خط المنتصف في الممر الأفقي بين معمل B ومفصل الجناح الغربي'),
  ('node-f1-wp-e1', 'annex-f1', 'CORRIDOR_WAYPOINT', 'ممر شرقي (أمام معمل الصباغة والنسيج)', NULL, 3070.3, 1150.5, 'STUDENT_ACCESS', NULL, 'نقطة خط المنتصف في الممر الشرقي أمام باب معمل النسيج'),
  ('node-f1-wp-e2', 'annex-f1', 'CORRIDOR_WAYPOINT', 'ممر شرقي (أمام الباب الجنوبي لمدرج 4)', NULL, 3070.3, 1050.7, 'STUDENT_ACCESS', NULL, 'نقطة خط المنتصف في الممر الشرقي أمام الباب الجنوبي لمدرج 4'),
  ('node-f1-wp-e3', 'annex-f1', 'CORRIDOR_WAYPOINT', 'ممر شرقي (أمام الباب الغربي لمدرج 4)', NULL, 3070.3, 871.3, 'STUDENT_ACCESS', NULL, 'نقطة خط المنتصف في الممر الشرقي أمام الباب الغربي لمدرج 4'),
  ('node-f1-wp-e4', 'annex-f1', 'CORRIDOR_WAYPOINT', 'ممر شرقي (شمال مدرج 4)', NULL, 3070.3, 580, 'STUDENT_ACCESS', NULL, 'نقطة منتصف الممر الرأسي الشرقي باتجاه معامل الكيمياء'),
  ('node-f1-wp-g1', 'annex-f1', 'CORRIDOR_WAYPOINT', 'ممر الوراثة (أمام معمل 1 Culture)', NULL, 771.7, 980, 'STUDENT_ACCESS', NULL, 'نقطة خط المنتصف في ممر الوراثة مقابل باب معمل 1'),
  ('node-f1-wp-g2', 'annex-f1', 'CORRIDOR_WAYPOINT', 'ممر الوراثة (أمام معمل 2 Molecular Biology)', NULL, 554.3, 980, 'STUDENT_ACCESS', NULL, 'نقطة خط المنتصف في ممر الوراثة مقابل باب معمل 2'),
  ('node-f1-wp-g3', 'annex-f1', 'CORRIDOR_WAYPOINT', 'ممر الوراثة (أمام معمل 3 Cytogenetics)', NULL, 315.7, 980, 'STUDENT_ACCESS', NULL, 'نقطة خط المنتصف في ممر الوراثة مقابل مدخل معمل 3'),
  ('node-f1-door-modaraj4-south', 'annex-f1', 'DOOR_THRESHOLD', 'عتبة باب مدرج 4 (المدخل الجنوبي)', 'bld-annex-f1-modaraj-4', 3099.5, 1050.7, 'STUDENT_ACCESS', 'shape97', 'فتحة باب صريحة بعرض 58.4 وحدة رسم تفتح على الممر الشرقي'),
  ('node-f1-door-modaraj4-west', 'annex-f1', 'DOOR_THRESHOLD', 'عتبة باب مدرج 4 (المدخل الغربي)', 'bld-annex-f1-modaraj-4', 3046.9, 871.3, 'STUDENT_ACCESS', 'shape98', 'فتحة باب صريحة بعرض 57.0 وحدة رسم تفتح على الممر الموازي'),
  ('node-f1-door-lab-textile', 'annex-f1', 'DOOR_THRESHOLD', 'عتبة معمل كيمياء نسيج وتجهيز وصباغة', 'bld-annex-f1-lab-textile', 3271.9, 1150.5, 'STUDENT_ACCESS', 'shape99', 'فتحة باب صريحة بعرض 63.0 وحدة رسم تفتح على الممر الشرقي'),
  ('node-f1-door-lab-tech-a', 'annex-f1', 'DOOR_THRESHOLD', 'عتبة معمل تكنولوجيا تربية أساسي (A)', 'bld-annex-f1-lab-tech-a', 1640.1, 1203.3, 'STUDENT_ACCESS', 'shape267', 'فتحة باب صريحة بعرض 63.8 وحدة رسم تفتح شمالاً على الممر الأفقي'),
  ('node-f1-door-lab-tech-b', 'annex-f1', 'DOOR_THRESHOLD', 'عتبة معمل تكنولوجيا تربية أساسي (B)', 'bld-annex-f1-lab-tech-b', 1513.9, 1203.3, 'STUDENT_ACCESS', 'shape265', 'فتحة باب صريحة بعرض 63.8 وحدة رسم تفتح شمالاً على الممر الأفقي'),
  ('node-f1-door-lab-english', 'annex-f1', 'DOOR_THRESHOLD', 'عتبة معمل أقسام لغة إنجليزية', 'bld-annex-f1-lab-english', 2025, 1203.3, 'STUDENT_ACCESS', 'shape269', 'فتحة باب صريحة بعرض 66.0 وحدة رسم تفتح شمالاً على الممر الأفقي'),
  ('node-f1-door-unit-elearning', 'annex-f1', 'DOOR_THRESHOLD', 'عتبة وحدة التعليم الإلكتروني', 'bld-annex-f1-unit-elearning', 2401, 1203.3, 'STUDENT_ACCESS', 'shape270', 'فتحة باب صريحة بعرض 66.0 وحدة رسم تفتح شمالاً على الممر الأفقي'),
  ('node-f1-door-lab-genetics-1', 'annex-f1', 'DOOR_THRESHOLD', 'عتبة معمل وراثة 1 (Culture)', 'bld-annex-f1-lab-genetics-1', 771.7, 1007.6, 'STUDENT_ACCESS', 'shape164 / shape276', 'فتحة باب صريحة بعرض 42.8 وحدة رسم تفتح شمالاً على ممر الوراثة'),
  ('node-f1-door-lab-genetics-2', 'annex-f1', 'DOOR_THRESHOLD', 'عتبة معمل وراثة 2 (Molecular Biology)', 'bld-annex-f1-lab-genetics-2', 554.3, 1007.2, 'STUDENT_ACCESS', 'shape165 / shape277', 'فتحة باب صريحة بعرض 42.8 وحدة رسم تفتح شمالاً على ممر الوراثة'),
  ('node-f1-door-lab-genetics-3', 'annex-f1', 'DOOR_THRESHOLD', 'عتبة معمل وراثة 3 (Cytogenetics)', 'bld-annex-f1-lab-genetics-3', 315.7, 1015, 'STUDENT_ACCESS', 'shape5 Opening', 'مدخل معمل وراثة 3 من نهاية ممر الوراثة'),
  ('node-f1-door-museum', 'annex-f1', 'DOOR_THRESHOLD', 'حجرة هيئة معاونة تربية طفل (متحف)', 'bld-annex-f1-office-museum', 2479.3, 442.1, 'NEEDS_REVIEW', 'shape256', 'مكان تحت المراجعة الهندسية والميدانية - مستبعد من مسارات الطلاب'),
  ('node-f1-door-staff-offices', 'annex-f1', 'DOOR_THRESHOLD', 'مكاتب الهيئة المعاونة (اقتصاد منزلي)', 'bld-annex-f1-offices-staff', 2525.5, 1203.3, 'STAFF_ONLY', 'shape88', 'مكاتب إدارية لأعضاء الهيئة المعاونة - غير مخصصة لطلاب الجدول'),
  ('node-f1-door-dept-home-econ', 'annex-f1', 'DOOR_THRESHOLD', 'قسم اقتصاد منزلي', 'bld-annex-f1-dept-home-econ', 2700.3, 1203.3, 'STAFF_ONLY', 'shape262', 'مكاتب إدارة قسم الاقتصاد المنزلي - خاصة بأعضاء هيئة التدريس'),
  ('node-f1-door-service-electric', 'annex-f1', 'DOOR_THRESHOLD', 'غرفة الكهرباء والتحكم الفني', 'bld-annex-f1-service-electric', 969.2, 1297.9, 'SERVICE', 'shape158', 'غرفة خدمات فنية محظورة على حركة الطلاب'),
  ('node-f1-exit-west-service', 'annex-f1', 'BUILDING_ENTRANCE', 'مخرج الخدمة والطوارئ الغربي', NULL, 969.2, 1204.7, 'SERVICE', 'shape157', 'مخرج طوارئ/خدمات خلفي غير متاح لحركة الطلاب اليومية')
ON CONFLICT (id) DO UPDATE SET
  floor_id = EXCLUDED.floor_id,
  node_type = EXCLUDED.node_type,
  label_ar = EXCLUDED.label_ar,
  room_id = EXCLUDED.room_id,
  x = EXCLUDED.x,
  y = EXCLUDED.y,
  access_status = EXCLUDED.access_status,
  cad_shape_ref = EXCLUDED.cad_shape_ref,
  description = EXCLUDED.description;

-- ------------------------------------------------------------
-- 3) Annex Floor 1 navigation edges
-- ------------------------------------------------------------

INSERT INTO public.navigation_edges
  (id, source_node_id, target_node_id, distance, edge_type,
   is_bidirectional, accessible_to_students, notes)
VALUES
  ('edge-f1-1-entrance-main-to-wp-foyer', 'node-f1-entrance-main', 'node-f1-wp-foyer', 204, 'CORRIDOR_WALK', true, true, 'خط الدخول المباشر من الباب المزدوج الرئيسي إلى بهو الدخول'),
  ('edge-f1-2-wp-foyer-to-wp-c1', 'node-f1-wp-foyer', 'node-f1-wp-c1', 324, 'CORRIDOR_WALK', true, true, 'الوصول المباشر من بهو المدخل إلى الشريان الأفقي الغربي'),
  ('edge-f1-3-wp-foyer-to-junc-se', 'node-f1-wp-foyer', 'node-f1-junc-se', 193, 'CORRIDOR_WALK', true, true, 'الوصول من بهو المدخل إلى مفصل الجناح الشرقي ومدرج 4'),
  ('edge-f1-4-wp-foyer-to-stair-se', 'node-f1-wp-foyer', 'node-f1-stair-se', 330, 'CORRIDOR_WALK', true, true, 'الوصول من بهو المدخل إلى بسطة السلم الجنوبي الشرقي'),
  ('edge-f1-5-stair-se-to-junc-se', 'node-f1-stair-se', 'node-f1-junc-se', 179, 'CORRIDOR_WALK', true, true, 'فتحة الممر العريضة أعلى السلم باتجاه الشريان الشرقي'),
  ('edge-f1-6-junc-se-to-wp-e1', 'node-f1-junc-se', 'node-f1-wp-e1', 70, 'CORRIDOR_WALK', true, true, 'الممر الشرقي أمام معمل النسيج'),
  ('edge-f1-7-wp-e1-to-wp-e2', 'node-f1-wp-e1', 'node-f1-wp-e2', 100, 'CORRIDOR_WALK', true, true, 'الممر الشرقي صعوداً أمام الباب الجنوبي لمدرج 4'),
  ('edge-f1-8-wp-e2-to-wp-e3', 'node-f1-wp-e2', 'node-f1-wp-e3', 179, 'CORRIDOR_WALK', true, true, 'الممر الشرقي بمحاذاة مدرج 4'),
  ('edge-f1-9-wp-e3-to-wp-e4', 'node-f1-wp-e3', 'node-f1-wp-e4', 291, 'CORRIDOR_WALK', true, true, 'الممر الشرقي شمال مدرج 4'),
  ('edge-f1-10-wp-e4-to-junc-ne', 'node-f1-wp-e4', 'node-f1-junc-ne', 150, 'CORRIDOR_WALK', true, true, 'نهاية الممر الشرقي أمام السلم الشمالي'),
  ('edge-f1-11-junc-ne-to-stair-ne', 'node-f1-junc-ne', 'node-f1-stair-ne', 257, 'CORRIDOR_WALK', true, true, 'مدخل بسطة السلم الشمالي الشرقي المفتوحة'),
  ('edge-f1-12-wp-e1-to-door-lab-textile', 'node-f1-wp-e1', 'node-f1-door-lab-textile', 202, 'DOOR_CONNECTION', true, true, 'وصلة باب معمل النسيج من الممر'),
  ('edge-f1-13-wp-e2-to-door-modaraj4-south', 'node-f1-wp-e2', 'node-f1-door-modaraj4-south', 29, 'DOOR_CONNECTION', true, true, 'وصلة الباب الجنوبي لمدرج 4 من الممر'),
  ('edge-f1-14-wp-e3-to-door-modaraj4-west', 'node-f1-wp-e3', 'node-f1-door-modaraj4-west', 23, 'DOOR_CONNECTION', true, true, 'وصلة الباب الغربي لمدرج 4 من الممر'),
  ('edge-f1-15-junc-se-to-wp-c1', 'node-f1-junc-se', 'node-f1-wp-c1', 383, 'CORRIDOR_WALK', true, true, 'الربط الأفقي بين التقاطع الشرقي والممر الرئيسي'),
  ('edge-f1-16-wp-c1-to-wp-c2', 'node-f1-wp-c1', 'node-f1-wp-c2', 299, 'CORRIDOR_WALK', true, true, 'الممر الأفقي بين قسم الاقتصاد ووحدة التعليم الإلكتروني'),
  ('edge-f1-17-wp-c2-to-wp-c3', 'node-f1-wp-c2', 'node-f1-wp-c3', 376, 'CORRIDOR_WALK', true, true, 'الممر الأفقي بين التعليم الإلكتروني ومعمل الإنجليزية'),
  ('edge-f1-18-wp-c3-to-wp-c4', 'node-f1-wp-c3', 'node-f1-wp-c4', 385, 'CORRIDOR_WALK', true, true, 'الممر الأفقي بين معمل الإنجليزية ومعمل تكنولوجيا A'),
  ('edge-f1-19-wp-c4-to-wp-c5', 'node-f1-wp-c4', 'node-f1-wp-c5', 126, 'CORRIDOR_WALK', true, true, 'الممر الأفقي بين معمل تكنولوجيا A ومعمل تكنولوجيا B'),
  ('edge-f1-20-wp-c5-to-wp-c6', 'node-f1-wp-c5', 'node-f1-wp-c6', 258, 'CORRIDOR_WALK', true, true, 'الممر الأفقي باتجاه مفصل الجناح الغربي'),
  ('edge-f1-21-wp-c6-to-junc-west', 'node-f1-wp-c6', 'node-f1-junc-west', 216, 'CORRIDOR_WALK', true, true, 'الوصول إلى تقاطع الجناح الغربي'),
  ('edge-f1-22-wp-c2-to-door-unit-elearning', 'node-f1-wp-c2', 'node-f1-door-unit-elearning', 83, 'DOOR_CONNECTION', true, true, 'وصلة عتبة وحدة التعليم الإلكتروني من الممر'),
  ('edge-f1-23-wp-c3-to-door-lab-english', 'node-f1-wp-c3', 'node-f1-door-lab-english', 83, 'DOOR_CONNECTION', true, true, 'وصلة عتبة معمل اللغة الإنجليزية من الممر'),
  ('edge-f1-24-wp-c4-to-door-lab-tech-a', 'node-f1-wp-c4', 'node-f1-door-lab-tech-a', 83, 'DOOR_CONNECTION', true, true, 'وصلة عتبة معمل تكنولوجيا التربية A من الممر'),
  ('edge-f1-25-wp-c5-to-door-lab-tech-b', 'node-f1-wp-c5', 'node-f1-door-lab-tech-b', 83, 'DOOR_CONNECTION', true, true, 'وصلة عتبة معمل تكنولوجيا التربية B من الممر'),
  ('edge-f1-26-junc-west-to-stair-west', 'node-f1-junc-west', 'node-f1-stair-west', 198, 'CORRIDOR_WALK', true, true, 'الممر المؤدي لمدخل بسطة السلم الغربي'),
  ('edge-f1-27-junc-west-to-junc-genetics', 'node-f1-junc-west', 'node-f1-junc-genetics', 140, 'CORRIDOR_WALK', true, true, 'الممر الموصل لممر معامل الوراثة'),
  ('edge-f1-28-junc-genetics-to-wp-g1', 'node-f1-junc-genetics', 'node-f1-wp-g1', 268, 'CORRIDOR_WALK', true, true, 'ممر الوراثة أمام معمل 1 Culture'),
  ('edge-f1-29-wp-g1-to-wp-g2', 'node-f1-wp-g1', 'node-f1-wp-g2', 217, 'CORRIDOR_WALK', true, true, 'ممر الوراثة بين معمل 1 ومعمل 2 Molecular Biology'),
  ('edge-f1-30-wp-g2-to-wp-g3', 'node-f1-wp-g2', 'node-f1-wp-g3', 239, 'CORRIDOR_WALK', true, true, 'ممر الوراثة بين معمل 2 ومعمل 3 Cytogenetics'),
  ('edge-f1-31-wp-g1-to-door-lab-genetics-1', 'node-f1-wp-g1', 'node-f1-door-lab-genetics-1', 28, 'DOOR_CONNECTION', true, true, 'وصلة عتبة باب معمل وراثة 1 من الممر'),
  ('edge-f1-32-wp-g2-to-door-lab-genetics-2', 'node-f1-wp-g2', 'node-f1-door-lab-genetics-2', 27, 'DOOR_CONNECTION', true, true, 'وصلة عتبة باب معمل وراثة 2 من الممر'),
  ('edge-f1-33-wp-g3-to-door-lab-genetics-3', 'node-f1-wp-g3', 'node-f1-door-lab-genetics-3', 35, 'DOOR_CONNECTION', true, true, 'وصلة عتبة باب معمل وراثة 3 من الممر')
ON CONFLICT (id) DO UPDATE SET
  source_node_id = EXCLUDED.source_node_id,
  target_node_id = EXCLUDED.target_node_id,
  distance = EXCLUDED.distance,
  edge_type = EXCLUDED.edge_type,
  is_bidirectional = EXCLUDED.is_bidirectional,
  accessible_to_students = EXCLUDED.accessible_to_students,
  notes = EXCLUDED.notes;

-- ------------------------------------------------------------
-- 4) Verification queries
-- ------------------------------------------------------------

SELECT access_status, count(*)
FROM public.navigation_nodes
WHERE floor_id = 'annex-f1'
GROUP BY access_status
ORDER BY access_status;

SELECT accessible_to_students, count(*)
FROM public.navigation_edges
GROUP BY accessible_to_students
ORDER BY accessible_to_students;

SELECT count(*) AS floor_one_nodes
FROM public.navigation_nodes
WHERE floor_id = 'annex-f1';

SELECT count(*) AS total_edges
FROM public.navigation_edges;
