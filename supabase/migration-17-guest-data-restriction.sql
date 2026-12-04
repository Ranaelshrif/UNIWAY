-- ============================================================
-- UNIWAY — Migration 17: حصر الوصول للبيانات التفصيلية بالمستخدمين المعتمدين
-- (بعد تدقيق حي: سياسات *_public_read كانت تمنح anon قراءة كاملة
--  للجداول: schedules, rooms, navigation_nodes, navigation_edges, floors)
-- القاعدة: الزائر (anon) ومريض الحالة (pending/rejected/معطل) = بلا قراءة.
--   المعتمدون فقط (approved وغير معطلين) يقرؤون.
-- قابل للعكس: الاستعادة معادة في نهاية الملف (السياسات السابقة النصية محفوظة).
-- لا مساس بشُجرة الحسابات ولا سياسات profiles ولا support_tickets.
-- ============================================================
BEGIN;

CREATE OR REPLACE FUNCTION public.has_approved_profile()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, auth AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
      AND account_status = 'approved'
      AND coalesce(account_disabled, false) = false
  );
$$;

-- (تأمين) لا يُمنح EXECUTE للدالة على anon خارج السياق الداخلي
REVOKE EXECUTE ON FUNCTION public.has_approved_profile() FROM anon;
GRANT EXECUTE ON FUNCTION public.has_approved_profile() TO authenticated;

-- schedules
DROP POLICY IF EXISTS "schedules_public_read" ON public.schedules;
CREATE POLICY "schedules_approved_read"
  ON public.schedules FOR SELECT TO authenticated
  USING (public.has_approved_profile());

-- rooms
DROP POLICY IF EXISTS "rooms_public_read" ON public.rooms;
CREATE POLICY "rooms_approved_read"
  ON public.rooms FOR SELECT TO authenticated
  USING (public.has_approved_profile());

-- navigation_nodes
DROP POLICY IF EXISTS "navigation_nodes_public_read" ON public.navigation_nodes;
CREATE POLICY "navigation_nodes_approved_read"
  ON public.navigation_nodes FOR SELECT TO authenticated
  USING (public.has_approved_profile());

-- navigation_edges
DROP POLICY IF EXISTS "navigation_edges_public_read" ON public.navigation_edges;
CREATE POLICY "navigation_edges_approved_read"
  ON public.navigation_edges FOR SELECT TO authenticated
  USING (public.has_approved_profile());

-- floors
DROP POLICY IF EXISTS "floors_public_read" ON public.floors;
CREATE POLICY "floors_approved_read"
  ON public.floors FOR SELECT TO authenticated
  USING (public.has_approved_profile());

-- ====== (الاسترجاع — حول المهاجر عائدة مؤقتًا) ======
-- BEGIN;
-- DROP POLICY IF EXISTS "schedules_approved_read" ON public.schedules;
--   CREATE POLICY "schedules_public_read" ON public.schedules FOR SELECT TO anon, authenticated USING (true);
-- DROP POLICY IF EXISTS "rooms_approved_read" ON public.rooms;
--   CREATE POLICY "rooms_public_read" ON public.rooms FOR SELECT TO anon, authenticated USING (true);
-- DROP POLICY IF EXISTS "navigation_nodes_approved_read" ON public.navigation_nodes;
--   CREATE POLICY "navigation_nodes_public_read" ON public.navigation_nodes FOR SELECT TO anon, authenticated USING (true);
-- DROP POLICY IF EXISTS "navigation_edges_approved_read" ON public.navigation_edges;
--   CREATE POLICY "navigation_edges_public_read" ON public.navigation_edges FOR SELECT TO anon, authenticated USING (true);
-- DROP POLICY IF EXISTS "floors_approved_read" ON public.floors;
--   CREATE POLICY "floors_public_read" ON public.floors FOR SELECT TO anon, authenticated USING (true);
-- DROP FUNCTION IF EXISTS public.has_approved_profile();
-- COMMIT;
COMMIT;
