
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { ANNEX_FLOOR_1_GRAPH } from '../src/data/navigation/annexFloor1Graph.ts';

const q = (value) => {
  if (value == null) return 'NULL';
  return `'${String(value).replace(/'/g, "''")}'`;
};

const qn = (value) => {
  if (value == null || !Number.isFinite(Number(value))) {
    throw new Error(`Invalid numeric value: ${value}`);
  }
  return String(value);
};

const allowedAccessStatuses = new Set([
  'STUDENT_ACCESS',
  'STAFF_ONLY',
  'SERVICE',
  'NEEDS_REVIEW',
]);

const allowedNodeTypes = new Set([
  'BUILDING_ENTRANCE',
  'CORRIDOR_JUNCTION',
  'CORRIDOR_WAYPOINT',
  'DOOR_THRESHOLD',
  'STAIR_LANDING',
  'ELEVATOR_DOOR',
]);

const allowedEdgeTypes = new Set([
  'CORRIDOR_WALK',
  'DOOR_CONNECTION',
  'STAIR_CONNECTION',
  'ELEVATOR_CONNECTION',
]);

const nodes = Object.values(ANNEX_FLOOR_1_GRAPH.nodes);
const edges = ANNEX_FLOOR_1_GRAPH.edges;

if (!nodes.length) {
  throw new Error('The navigation graph contains no nodes.');
}

const accessById = new Map();

for (const node of nodes) {
  if (!allowedAccessStatuses.has(node.accessStatus)) {
    throw new Error(
      `Missing or invalid accessStatus for node ${node.id}: ${node.accessStatus}`
    );
  }

  if (!allowedNodeTypes.has(node.type)) {
    throw new Error(`Invalid node type for ${node.id}: ${node.type}`);
  }

  accessById.set(node.id, node.accessStatus);
}

for (const edge of edges) {
  if (!accessById.has(edge.source) || !accessById.has(edge.target)) {
    throw new Error(`Edge ${edge.id} references an unknown node.`);
  }

  if (!allowedEdgeTypes.has(edge.edgeType)) {
    throw new Error(`Invalid edge type for ${edge.id}: ${edge.edgeType}`);
  }
}

const lines = [];
const L = (line) => lines.push(line);

L(`-- ============================================================
-- UNIWAY — Migration 02: Navigation + Support
-- Generated: ${new Date().toISOString().slice(0, 10)}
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
`);

L(`INSERT INTO public.navigation_nodes
  (id, floor_id, node_type, label_ar, room_id, x, y, access_status,
   cad_shape_ref, description)
VALUES`);

L(
  nodes
    .map((node) => {
      return `  (${q(node.id)}, ${q(ANNEX_FLOOR_1_GRAPH.floorId)}, ${q(node.type)}, ${q(node.labelAr)}, ${q(node.roomId || null)}, ${qn(node.x)}, ${qn(node.y)}, ${q(node.accessStatus)}, ${q(node.cadShapeRef || null)}, ${q(node.description || null)})`;
    })
    .join(',\n')
);

L(`ON CONFLICT (id) DO UPDATE SET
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
`);

L(`INSERT INTO public.navigation_edges
  (id, source_node_id, target_node_id, distance, edge_type,
   is_bidirectional, accessible_to_students, notes)
VALUES`);

L(
  edges
    .map((edge) => {
      const sourceAccess = accessById.get(edge.source);
      const targetAccess = accessById.get(edge.target);

      const accessibleToStudents =
        sourceAccess === 'STUDENT_ACCESS' &&
        targetAccess === 'STUDENT_ACCESS';

      return `  (${q(edge.id)}, ${q(edge.source)}, ${q(edge.target)}, ${qn(Math.round(edge.distance))}, ${q(edge.edgeType)}, ${edge.isBidirectional}, ${accessibleToStudents}, ${q(edge.notes || null)})`;
    })
    .join(',\n')
);

L(`ON CONFLICT (id) DO UPDATE SET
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
WHERE floor_id = ${q(ANNEX_FLOOR_1_GRAPH.floorId)}
GROUP BY access_status
ORDER BY access_status;

SELECT accessible_to_students, count(*)
FROM public.navigation_edges
GROUP BY accessible_to_students
ORDER BY accessible_to_students;

SELECT count(*) AS floor_one_nodes
FROM public.navigation_nodes
WHERE floor_id = ${q(ANNEX_FLOOR_1_GRAPH.floorId)};

SELECT count(*) AS total_edges
FROM public.navigation_edges;
`);

const outPath = 'supabase/migration-02-navigation-and-support.sql';

mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, lines.join('\n'), 'utf8');

console.log(
  `Generated ${outPath}: ${nodes.length} nodes, ${edges.length} edges`
);
