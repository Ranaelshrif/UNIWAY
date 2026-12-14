/**
 * خدمة محرك الملاحة الداخلية لتطبيق UNIWAY
 * Indoor Navigation Engine Service
 *
 * الخوارزمية المعتمدة: خوارزمية ديكسترا (Dijkstra Shortest Path) المباشرة
 * مبنية على شبكة الحركة الهندسية المعمارية وتضمن عدم اختراق أي جدران
 */

import { NavigationGraph, NavigationNode, NavigationPathResult } from '../types/navigation.js';
import { LocationFix } from '../types/location.js';
import { ANNEX_FLOOR_1_GRAPH } from '../data/navigation/annexFloor1Graph.js';
import { snapToNearestNode } from '../utils/geoService.js';
import { supabase } from '../lib/supabase.js';

// سجل المخططات المدعومة حالياً (جاهز للتوسع للأدوار 2 و 3 و 4 عند اعتمادها)
// عند التحميل: تُستبدل الإدخالات بنسخ الداتابيس إن توفرت (الكود المحلي يبقى fallback)
const REGISTERED_GRAPHS: Record<string, NavigationGraph> = {
  'annex-f1': ANNEX_FLOOR_1_GRAPH,
  'الدور 1': ANNEX_FLOOR_1_GRAPH
};

// الأدوار المعتمدة هندسياً للتوجيه فقط. أي دور غير مدرج هنا لا يُرطّب من قاعدة البيانات
// حتى لو توفرت له عقد وحواف (بيانات الدفعات غير معتمدة: لا cad_shape_ref ولا حالة تحقق).
// يُضاف الدور يدوياً بعد التحقق الهندسي والتشغيلي فقط.
const VERIFIED_ROUTING_FLOOR_IDS = new Set<string>(['annex-f1', 'الدور 1']);

// منع تكرار طلبات الترطيب (hydration) المتزامنة
let hydrationPromise: Promise<{ ok: boolean; floors: string[]; source: 'database' | 'local-fallback' }> | null = null;

/**
 * ترطيب الجرافات من قاعدة البيانات (Supabase):
 * يقرأ navigation_nodes + navigation_edges + floors ويبني جرافاً لكل دور متاح،
 * ثم يستبدل الإدخالات المتطابقة في السجل (حسب floorId).
 * عند أي فشل: يبقى الكود المحلي المعتمد كما هو (fallback آمن) ولا يحدث أي تعطيل.
 * استدعِها مرة عند إقلاع التطبيق.
 */
export function hydrateGraphsFromDatabase() {
  if (hydrationPromise) return hydrationPromise;

  hydrationPromise = (async () => {
    try {
      const [nodesRes, edgesRes, floorsRes] = await Promise.all([
        supabase
          .from('navigation_nodes')
          .select('id, floor_id, node_type, label_ar, room_id, x, y, access_status, cad_shape_ref, description'),
        supabase
          .from('navigation_edges')
          .select('id, source_node_id, target_node_id, distance, edge_type, is_bidirectional, accessible_to_students, notes'),
        supabase
          .from('floors')
          .select('id, floor_number, name_ar, view_box')
      ]);

      const firstError = nodesRes.error || edgesRes.error || floorsRes.error;
      if (firstError) throw firstError;

      const dbNodes = nodesRes.data || [];
      const dbEdges = edgesRes.data || [];
      const dbFloors = new Map((floorsRes.data || []).map((f) => [f.id, f]));

      // تجميع العقد والحواف حسب الدور
      const nodesByFloor = new Map<string, any[]>();
      dbNodes.forEach((n) => {
        if (!nodesByFloor.has(n.floor_id)) nodesByFloor.set(n.floor_id, []);
        nodesByFloor.get(n.floor_id)!.push(n);
      });

      const edgesByFloor = new Map<string, any[]>();
      dbEdges.forEach((e) => {
        const fid = inferFloorIdFromEdge(e, nodesByFloor);
        if (!fid) {
          console.warn(`[NavService] skipping edge ${e.id}: source node not found in any floor`);
          return;
        }
        if (!edgesByFloor.has(fid)) edgesByFloor.set(fid, []);
        edgesByFloor.get(fid)!.push(e);
      });

      const hydratedFloors: string[] = [];

      for (const [floorId, floorNodes] of nodesByFloor) {
        if (!VERIFIED_ROUTING_FLOOR_IDS.has(floorId)) {
          console.warn(`[NavService] skipping floor ${floorId}: not in verified routing allowlist`);
          continue;
        }
        const floorMeta = dbFloors.get(floorId);
        if (!floorMeta) {
          console.warn(`[NavService] skipping floor ${floorId}: no floors row (metadata missing)`);
          continue;
        }

        const floorEdges = (edgesByFloor.get(floorId) || []).filter((e) => {
          // تجاهل أي حافة يفتقد طرفاها من العقد المعتمدة لهذا الدور (دفاع إضافي)
          const ok = floorNodes.some((n) => n.id === e.source_node_id) &&
                    floorNodes.some((n) => n.id === e.target_node_id);
          if (!ok) console.warn(`[NavService] skipping edge ${e.id}: endpoint missing in floor ${floorId}`);
          return ok;
        });

        // لا نسجل جرافاً بلا حواف (يظل الكود المحلي مرجعاً)
        if (floorEdges.length === 0) {
          console.warn(`[NavService] skipping floor ${floorId}: no edges in database`);
          continue;
        }

        const nodesRecord: Record<string, NavigationNode> = {};
        floorNodes.forEach((n) => {
          nodesRecord[n.id] = {
            id: n.id,
            floor: (floorMeta.floor_number ?? 1) as 1 | 2 | 3 | 4,
            x: Number(n.x),
            y: Number(n.y),
            type: n.node_type,
            accessStatus: n.access_status,
            labelAr: n.label_ar,
            roomId: n.room_id || undefined,
            cadShapeRef: n.cad_shape_ref || undefined,
            description: n.description || undefined
          };
        });

        const graph: NavigationGraph = {
          floorId: floorId,
          floorNumber: floorMeta.floor_number ?? 1,
          nameAr: floorMeta.name_ar || floorId,
          viewBox: floorMeta.view_box || ANNEX_FLOOR_1_GRAPH.viewBox,
          nodes: nodesRecord,
          edges: floorEdges.map((e) => ({
            id: e.id,
            source: e.source_node_id,
            target: e.target_node_id,
            distance: Number(e.distance),
            edgeType: e.edge_type,
            isBidirectional: !!e.is_bidirectional,
            accessibleToStudents: !!e.accessible_to_students,
            notes: e.notes || undefined
          }))
        };

        // استبدال الإدخالات المتطابقة حسب floorId (الاسم والاسم المختصر يعني نفس الجراف)
        Object.keys(REGISTERED_GRAPHS).forEach((key) => {
          if (REGISTERED_GRAPHS[key].floorId === floorId) {
            REGISTERED_GRAPHS[key] = graph;
          }
        });
        // تسجيل الدور الجديد بمفتاحه المعماري (للأدوار المستقبلية 2/3/4)
        if (!(floorId in REGISTERED_GRAPHS)) {
          REGISTERED_GRAPHS[floorId] = graph;
        }

        hydratedFloors.push(floorId);
      }

      if (hydratedFloors.length > 0) {
        console.log(`[NavService] Graphs hydrated from database: ${hydratedFloors.join(', ')}`);
        return { ok: true, floors: hydratedFloors, source: 'database' as const };
      }

      console.warn('[NavService] Database returned no usable graphs — local verified graphs remain active.');
      return { ok: false, floors: [], source: 'local-fallback' as const };
    } catch (err: any) {
      console.warn(`[NavService] Database graph load failed (${err?.message || err}) — local verified graphs remain active.`);
      return { ok: false, floors: [], source: 'local-fallback' as const };
    }
  })();

  return hydrationPromise;
}

// حواف الداتابيس لا تحمل floor_id صراحة — نستنتجه من عقد المصدر
function inferFloorIdFromEdge(edge: any, nodesByFloor: Map<string, any[]>): string | null {
  for (const [floorId, arr] of nodesByFloor) {
    if (arr.some((n) => n.id === edge.source_node_id)) return floorId;
  }
  return null;
}

/**
 * جلب مخطط الملاحة المعتمد للدور المطلوب.
 * يرجع null إذا لم يوجد مخطط معتمد — ولا يستخدم أي مخطط بديل من دور آخر أبداً.
 */
export function getGraphForFloor(floorKey: string): NavigationGraph | null {
  return REGISTERED_GRAPHS[floorKey] ?? null;
}

/** هل الملاحة الداخلية متاحة لهذا الدور؟ */
export function isRoutingAvailable(floorKey: string): boolean {
  return getGraphForFloor(floorKey) !== null;
}

/**
 * الحصول على قائمة نقاط الانطلاق المتاحة في الدور
 */
export function getAvailableStartPoints(floorKey: string): NavigationNode[] {
  const graph = getGraphForFloor(floorKey);
  if (!graph) return [];
  return Object.values(graph.nodes).filter(node => 
    node.accessStatus === 'STUDENT_ACCESS' &&
    (node.type === 'BUILDING_ENTRANCE' || node.type === 'STAIR_LANDING')
  );
}

/**
 * الحصول على قائمة الوجهات الطلابية المعتمدة والمؤكدة في الدور
 * تستبعد تلقائياً:
 * - الأماكن غير المؤكدة (NEEDS_REVIEW) كالمتحف
 * - مكاتب الموظفين (STAFF_ONLY)
 * - غرف الخدمات والمحولات (SERVICE)
 */
export function getConfirmedStudentDestinations(floorKey: string): NavigationNode[] {
  const graph = getGraphForFloor(floorKey);
  if (!graph) return [];
  const destinationMap = new Map<string, NavigationNode>();

  Object.values(graph.nodes).forEach(node => {
    if (node.accessStatus === 'STUDENT_ACCESS' && node.type === 'DOOR_THRESHOLD' && node.roomId) {
      // تجنب التكرار إذا كانت القاعة تملك أكثر من باب
      if (!destinationMap.has(node.roomId)) {
        destinationMap.set(node.roomId, node);
      }
    }
  });

  return Array.from(destinationMap.values());
}

/* ================================================================== */
/* الخطوة 1 — نظام الملاحة الهجين: مدخل LocationFix للمحرك            */
/* الدوال الحالية أدناه لم تُلمس إطلاقًا — هاتان دالتان جديدتان فقط    */
/* ================================================================== */

/**
 * استخراج عقدة الانطلاق من إصلاح موقع موحد (LocationFix):
 * - qr/ble: العقدة تُقبل فقط إن وُجدت في جراف الدور ومتاحة للطلاب (القاعدة 6)
 * - gps: نفس سلوك snapToNearestNode الحالي حرفيًا (تثبيت تقديري، لا تغيير)
 * - أي فشل → null (لا انطلاق مفترض) — المسار لا يُحسب من موقع غير موثوق
 */
export function resolveStartNodeFromFix(
  fix: LocationFix | null,
  floorKey: string
): NavigationNode | null {
  if (!fix) return null;
  const graph = getGraphForFloor(floorKey);
  if (!graph) return null;

  if (fix.kind === 'qr' || fix.kind === 'ble') {
    // لا يُقبل QR نقطة بداية إلا بعقدة موجودة ومتوافقة مع جراف الدور ومتاحة للطلاب
    if (!fix.nodeId) return null;
    const node = graph.nodes[fix.nodeId];
    if (!node || node.accessStatus !== 'STUDENT_ACCESS') return null;
    return node;
  }

  if (fix.kind === 'gps') {
    // نفس السلوك الحالي: داخل الملحق → تثبيت تقديري على مدخل؛ خارجه → لا انطلاق داخلي
    // snapToNearestNode يفحص isInsideAnnex ويعيد {nodeId,...} — نحوّلها إلى عقدة الجراف نفسها
    const snap = fix.geo ? snapToNearestNode(
      { lat: fix.geo.lat, lng: fix.geo.lng },
      graph
    ) : null;
    return snap ? (graph.nodes[snap.nodeId] ?? null) : null;
  }

  // manual وغيره: لا استنتاج تلقائي — الانطلاق اليدوي يمر عبر computeFloorNavigationRoute مباشرة
  return null;
}

/**
 * حساب مسار من إصلاح موقع موحد — المدخل الجديد للمحرك (جاهز لـ QR و BLE)
 * يفوض الحساب حرفيًا إلى computeFloorNavigationRoute الموجود (صفر تغيير في المنطق)
 */
export function computeHybridRoute(
  fix: LocationFix | null,
  destinationTarget: string,
  floorKey: string
): NavigationPathResult | null {
  const startNode = resolveStartNodeFromFix(fix, floorKey);
  if (!startNode) return null;
  return computeFloorNavigationRoute(startNode.id, destinationTarget, floorKey);
}

/**
 * حساب أقصر مسار ملاحي بين نقطة انطلاق ووجهة في الطابق
 */
export function computeFloorNavigationRoute(
  startNodeId: string,
  destinationTarget: string, // يمكن أن يكون Node ID أو Room ID
  floorKey: string
): NavigationPathResult | null {
  const graph = getGraphForFloor(floorKey);
  if (!graph) {
    console.warn(`[NavService] No verified navigation graph for floor: ${floorKey}`);
    return null;
  }
  const nodes = graph.nodes;

  // التحقق من نقطة البداية
  const startNode = nodes[startNodeId];
  if (!startNode || startNode.accessStatus !== 'STUDENT_ACCESS') {
    console.warn(`[NavService] Start node not found or not student accessible: ${startNodeId}`);
    return null;
  }

  // تحديد العقدة المستهدفة (إذا كان المعطى roomId نبحث عن عقدة الباب التابعة له)
  let targetNode: NavigationNode | null = null;
  if (nodes[destinationTarget]) {
    targetNode = nodes[destinationTarget];
  } else {
    // البحث عن باب الغرفة
    const doorCandidate = Object.values(nodes).find(n => 
      n.roomId === destinationTarget && 
      n.type === 'DOOR_THRESHOLD' && 
      n.accessStatus === 'STUDENT_ACCESS'
    );
    if (doorCandidate) {
      targetNode = doorCandidate;
    }
  }

  if (!targetNode || targetNode.accessStatus !== 'STUDENT_ACCESS') {
    console.warn(`[NavService] Target node not found or restricted: ${destinationTarget}`);
    return null;
  }

  // بناء قائمة التجاور (Adjacency List) للحواف المتاحة للطلاب فقط
  const adj: Record<string, Array<{ to: string; weight: number }>> = {};
  Object.keys(nodes).forEach(k => {
    adj[k] = [];
  });

  graph.edges.forEach(edge => {
    if (edge.accessibleToStudents) {
      const n1 = nodes[edge.source];
      const n2 = nodes[edge.target];
      if (n1 && n2 && n1.accessStatus === 'STUDENT_ACCESS' && n2.accessStatus === 'STUDENT_ACCESS') {
        adj[edge.source].push({ to: edge.target, weight: edge.distance });
        if (edge.isBidirectional) {
          adj[edge.target].push({ to: edge.source, weight: edge.distance });
        }
      }
    }
  });

  // خوارزمية ديكسترا (Dijkstra)
  const dist: Record<string, number> = {};
  const prev: Record<string, string | null> = {};
  const visited = new Set<string>();

  Object.keys(nodes).forEach(k => {
    dist[k] = Infinity;
    prev[k] = null;
  });
  dist[startNode.id] = 0;

  while (true) {
    let u: string | null = null;
    let minD = Infinity;

    for (const k of Object.keys(nodes)) {
      if (!visited.has(k) && dist[k] < minD) {
        minD = dist[k];
        u = k;
      }
    }

    if (!u || u === targetNode.id || minD === Infinity) {
      break;
    }

    visited.add(u);

    for (const edge of adj[u]) {
      if (visited.has(edge.to)) continue;
      const alt = dist[u] + edge.weight;
      if (alt < dist[edge.to]) {
        dist[edge.to] = alt;
        prev[edge.to] = u;
      }
    }
  }

  // إذا لم نصل للوجهة
  if (dist[targetNode.id] === Infinity) {
    return null;
  }

  // إعادة بناء المسار
  const pathNodeIds: string[] = [];
  let curr: string | null = targetNode.id;
  while (curr) {
    pathNodeIds.unshift(curr);
    curr = prev[curr];
  }

  const pathNodes = pathNodeIds.map(id => nodes[id]);
  const polylinePoints = pathNodes.map(n => `${n.x},${n.y}`).join(' ');

  // توليد إرشادات التوجيه بالعربية
  const turnInstructions = pathNodes.map((n, idx) => {
    let text = '';
    if (idx === 0) {
      text = `انطلق من ${n.labelAr}`;
    } else if (idx === pathNodes.length - 1) {
      text = `الوصول إلى الوجهة: ${n.labelAr}`;
    } else if (n.type === 'CORRIDOR_JUNCTION') {
      text = `عند تقاطع الممر: اتجه نحو ${pathNodes[idx + 1].labelAr}`;
    } else {
      text = `واصل المشي عبر ${n.labelAr}`;
    }
    return {
      stepNumber: idx + 1,
      textAr: text,
      nodeId: n.id
    };
  });

  return {
    floorId: graph.floorId,
    startNodeId: startNode.id,
    destinationNodeId: targetNode.id,
    destinationRoomId: targetNode.roomId,
    totalDistance: Math.round(dist[targetNode.id] * 10) / 10,
    pathNodeIds,
    nodes: pathNodes,
    polylinePoints,
    turnInstructions
  };
}
