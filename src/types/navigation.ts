/**
 * أنماط وتعريفات محرك الملاحة الداخلية لتطبيق UNIWAY
 * Indoor Navigation Engine Data Types & Interfaces
 */

export type NavigationNodeType =
  | 'BUILDING_ENTRANCE'   // مدخل رئيسي خارجي للمبنى
  | 'CORRIDOR_JUNCTION'   // نقطة تقاطع ممرات رئيسية
  | 'CORRIDOR_WAYPOINT'   // نقطة توجيه في منتصف ممر لضمان انسيابية المسار
  | 'DOOR_THRESHOLD'      // نقطة عتبة الباب المعمارية الصريحة
  | 'STAIR_LANDING'       // بسطة السلم المعتمدة للطابق
  | 'ELEVATOR_DOOR';      // باب المصعد (محظور على مسارات الطلاب)

export type NodeAccessStatus =
  | 'STUDENT_ACCESS'      // متاح ومعتمد للطلاب
  | 'STAFF_ONLY'          // خاص بأعضاء هيئة التدريس والإداريين
  | 'SERVICE'             // خاص بالصيانة والكهرباء والخدمات
  | 'NEEDS_REVIEW';       // غير مؤكد معمارياً ويحتاج تدقيقاً ميدانياً

export type EdgeType =
  | 'CORRIDOR_WALK'       // مشي طبيعي في ممر مفتوح
  | 'DOOR_CONNECTION'     // وصلة دخول الغرفة من الممر عبر عتبة الباب
  | 'STAIR_CONNECTION'    // وصلة السلم الرأسية (بين الأدوار)
  | 'ELEVATOR_CONNECTION';// وصلة المصعد (محظورة للطلاب)

export interface NavigationNode {
  id: string;
  floor: 1 | 2 | 3 | 4;
  x: number;
  y: number;
  type: NavigationNodeType;
  accessStatus: NodeAccessStatus;
  labelAr: string;
  roomId?: string;           // معرف الغرفة التفاعلية المرتبطة إن وجدت
  cadShapeRef?: string;      // كود الشكل في ملف الـ SVG الأصلي
  description?: string;      // وصف التوثيق الهندسي للنقطة
}

export interface NavigationEdge {
  id: string;
  source: string;            // Node ID
  target: string;            // Node ID
  distance: number;          // المسافة الإقليدية بوحدات رسم الـ SVG
  edgeType: EdgeType;
  isBidirectional: boolean;
  accessibleToStudents: boolean;
  notes?: string;
}

export interface NavigationGraph {
  floorId: string;
  floorNumber: 1 | 2 | 3 | 4;
  nameAr: string;
  viewBox: string;
  nodes: Record<string, NavigationNode>;
  edges: NavigationEdge[];
}

export interface NavigationPathResult {
  floorId: string;           // معرف مخطط الدور الذي حُسب عليه المسار (مثل annex-f1)
  startNodeId: string;
  destinationNodeId: string;
  destinationRoomId?: string;
  totalDistance: number;     // بوحدات الـ SVG الرسمية دون تخمين أمتار
  pathNodeIds: string[];
  nodes: NavigationNode[];
  polylinePoints: string;    // سلسلة إحداثيات لرسم مسار الـ SVG: "x1,y1 x2,y2 ..."
  turnInstructions: Array<{
    stepNumber: number;
    textAr: string;
    nodeId: string;
  }>;
}
