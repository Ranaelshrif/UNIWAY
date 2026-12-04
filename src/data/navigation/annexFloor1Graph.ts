/**
 * شبكة الملاحة المعمارية المحدثة – الدور الأول من مبنى الملحق (Annex Floor 1)
 * UNIWAY Architectural Navigation Graph — Annex Floor 1 (Updated with True Main Entrance)
 *
 * التحديث المعماري الأحدث:
 * - اعتماد موقع المدخل الجنوبي الرئيسي المحدث shape275 (فتحة باب مزدوج بعرض 176 وحدة عند X: 2927.9, Y: 1553.6)
 * - تحديث عقدة المدخل الرئيسي وبهو الدخول الداخلي ومسارات التوزيع
 * - نظام الإحداثيات المرجعي: viewBox="0 0 3646 1850" (مقياس أصلي مباشر 1:1)
 * - مصدر البيانات: public/maps/annex/floor-1.svg
 * - جميع الإحداثيات مستخرجة ومحققة هندسياً من مصفوفات التحويل وعناصر CAD الأصلية.
 * - الأمان والامتثال: خلو تام من أي اختراق للجدران أو عبور بين المعامل.
 * - الاستبعاد الصارم: مخرج الخدمة الغربي والمصعد مستبعدان تماماً من مسارات الطلاب.
 * - الأماكن غير المؤكدة: متحف تربية الطفل مصنف NEEDS_REVIEW ومستبعد من الوجهات المتاحة.
 */

import { NavigationGraph, NavigationNode, NavigationEdge } from '../../types/navigation.js';

// =============================================================================
// 1. عقد الدور الأول المحدثة (Floor 1 Nodes)
// =============================================================================

export const FLOOR_1_NODES: Record<string, NavigationNode> = {
  // ---------------------------------------------------------------------------
  // أ. المدخل الرئيسي الحقيقي وبسطات السلالم (Entrances & Vertical Landings)
  // ---------------------------------------------------------------------------
  'node-f1-entrance-main': {
    id: 'node-f1-entrance-main',
    floor: 1,
    x: 2927.9,
    y: 1553.6,
    type: 'BUILDING_ENTRANCE',
    accessStatus: 'STUDENT_ACCESS',
    labelAr: 'المدخل الجنوبي الرئيسي (بوابة الملحق)',
    cadShapeRef: 'shape275',
    description: 'المدخل الرئيسي المعتمد لمبنى الملحق المحدد بفتحة الباب المزدوج shape275 بعرض 176 وحدة رسم، يربط الفناء الخارجي ببهو المبنى'
  },
  'node-f1-wp-foyer': {
    id: 'node-f1-wp-foyer',
    floor: 1,
    x: 2927.9,
    y: 1350.0,
    type: 'CORRIDOR_WAYPOINT',
    accessStatus: 'STUDENT_ACCESS',
    labelAr: 'بهو المدخل الرئيسي الداخلي',
    description: 'بهو الدخول الرئيسي الفسيح داخل المبنى، يوزع الحركة بين السلم الشرقي والشريان الأفقي'
  },
  'node-f1-stair-se': {
    id: 'node-f1-stair-se',
    floor: 1,
    x: 3245.0,
    y: 1260.0,
    type: 'STAIR_LANDING',
    accessStatus: 'STUDENT_ACCESS',
    labelAr: 'بسطة السلم الجنوبي الشرقي (الدور 1)',
    cadShapeRef: 'shape17',
    description: 'بسطة السلم الرئيسي الممتد من الدور 1 حتى الدور 4'
  },
  'node-f1-stair-ne': {
    id: 'node-f1-stair-ne',
    floor: 1,
    x: 3286.7,
    y: 291.9,
    type: 'STAIR_LANDING',
    accessStatus: 'STUDENT_ACCESS',
    labelAr: 'بسطة السلم الشمالي الشرقي (الدور 1)',
    cadShapeRef: 'shape3',
    description: 'بسطة السلم الشمالي الشرقي الرابط للأدوار 1، 2، 3'
  },
  'node-f1-stair-west': {
    id: 'node-f1-stair-west',
    floor: 1,
    x: 1142.1,
    y: 1290.0,
    type: 'STAIR_LANDING',
    accessStatus: 'STUDENT_ACCESS',
    labelAr: 'بسطة السلم الغربي (الدور 1)',
    cadShapeRef: 'group115 / shape116 / shape109',
    description: 'بسطة مدخل السلم الغربي بجوار معمل تكنولوجيا B الرابط للأدوار 1، 2، 3'
  },

  // ---------------------------------------------------------------------------
  // ب. مفاصل التقاطع الرئيسية (Corridor Junctions)
  // ---------------------------------------------------------------------------
  'node-f1-junc-se': {
    id: 'node-f1-junc-se',
    floor: 1,
    x: 3070.3,
    y: 1220.0,
    type: 'CORRIDOR_JUNCTION',
    accessStatus: 'STUDENT_ACCESS',
    labelAr: 'تقاطع بهو المدخل الشرقي والممر الأفقي',
    cadShapeRef: 'Corridor intersection near shape17',
    description: 'نقطة التحول بين بهو المدخل والممر الأفقي الرئيسي والممر الشرقي الصاعد'
  },
  'node-f1-junc-ne': {
    id: 'node-f1-junc-ne',
    floor: 1,
    x: 3070.3,
    y: 430.0,
    type: 'CORRIDOR_JUNCTION',
    accessStatus: 'STUDENT_ACCESS',
    labelAr: 'تقاطع الممر الشرقي ومعامل الكيمياء والسلم',
    cadShapeRef: 'Corridor intersection near shape257',
    description: 'نقطة التحول إلى السلم الشمالي الشرقي ومعمل الكيمياء الحيوية'
  },
  'node-f1-junc-west': {
    id: 'node-f1-junc-west',
    floor: 1,
    x: 1040.0,
    y: 1120.0,
    type: 'CORRIDOR_JUNCTION',
    accessStatus: 'STUDENT_ACCESS',
    labelAr: 'تقاطع الممر الأفقي مع الجناح الغربي',
    cadShapeRef: 'Corridor intersection near shape14 / shape157',
    description: 'نقطة التحول الرئيسية بين الشريان الأفقي والسلم الغربي ومعامل الوراثة'
  },
  'node-f1-junc-genetics': {
    id: 'node-f1-junc-genetics',
    floor: 1,
    x: 1040.0,
    y: 980.0,
    type: 'CORRIDOR_JUNCTION',
    accessStatus: 'STUDENT_ACCESS',
    labelAr: 'مدخل ممر معامل الوراثة',
    cadShapeRef: 'Corridor junction along shape5 wall',
    description: 'نقطة التفرع الغربية المؤدية لممر معامل الوراثة الثلاثة'
  },

  // ---------------------------------------------------------------------------
  // ج. نقاط توجيه مسار الممرات (Corridor Waypoints)
  // ---------------------------------------------------------------------------
  // الشريان الأفقي الرئيسي (Y = 1120.0)
  'node-f1-wp-c1': {
    id: 'node-f1-wp-c1',
    floor: 1,
    x: 2700.3,
    y: 1120.0,
    type: 'CORRIDOR_WAYPOINT',
    accessStatus: 'STUDENT_ACCESS',
    labelAr: 'ممر أفقي (أمام قسم الاقتصاد المنزلي)',
    description: 'نقطة خط المنتصف في الممر الأفقي المتصل ببهو المدخل'
  },
  'node-f1-wp-c2': {
    id: 'node-f1-wp-c2',
    floor: 1,
    x: 2401.0,
    y: 1120.0,
    type: 'CORRIDOR_WAYPOINT',
    accessStatus: 'STUDENT_ACCESS',
    labelAr: 'ممر أفقي (أمام وحدة التعليم الإلكتروني)',
    description: 'نقطة خط المنتصف في الممر الأفقي مقابل باب وحدة التعليم الإلكتروني'
  },
  'node-f1-wp-c3': {
    id: 'node-f1-wp-c3',
    floor: 1,
    x: 2025.0,
    y: 1120.0,
    type: 'CORRIDOR_WAYPOINT',
    accessStatus: 'STUDENT_ACCESS',
    labelAr: 'ممر أفقي (أمام معمل اللغة الإنجليزية)',
    description: 'نقطة خط المنتصف في الممر الأفقي مقابل باب معمل اللغة الإنجليزية'
  },
  'node-f1-wp-c4': {
    id: 'node-f1-wp-c4',
    floor: 1,
    x: 1640.1,
    y: 1120.0,
    type: 'CORRIDOR_WAYPOINT',
    accessStatus: 'STUDENT_ACCESS',
    labelAr: 'ممر أفقي (أمام معمل تكنولوجيا التربية A)',
    description: 'نقطة خط المنتصف في الممر الأفقي مقابل باب معمل تكنولوجيا A'
  },
  'node-f1-wp-c5': {
    id: 'node-f1-wp-c5',
    floor: 1,
    x: 1513.9,
    y: 1120.0,
    type: 'CORRIDOR_WAYPOINT',
    accessStatus: 'STUDENT_ACCESS',
    labelAr: 'ممر أفقي (أمام معمل تكنولوجيا التربية B)',
    description: 'نقطة خط المنتصف في الممر الأفقي مقابل باب معمل تكنولوجيا B'
  },
  'node-f1-wp-c6': {
    id: 'node-f1-wp-c6',
    floor: 1,
    x: 1256.2,
    y: 1120.0,
    type: 'CORRIDOR_WAYPOINT',
    accessStatus: 'STUDENT_ACCESS',
    labelAr: 'ممر أفقي (امتداد الجناح الغربي)',
    description: 'نقطة خط المنتصف في الممر الأفقي بين معمل B ومفصل الجناح الغربي'
  },

  // الممر الرأسي الشرقي (X = 3070.3)
  'node-f1-wp-e1': {
    id: 'node-f1-wp-e1',
    floor: 1,
    x: 3070.3,
    y: 1150.5,
    type: 'CORRIDOR_WAYPOINT',
    accessStatus: 'STUDENT_ACCESS',
    labelAr: 'ممر شرقي (أمام معمل الصباغة والنسيج)',
    description: 'نقطة خط المنتصف في الممر الشرقي أمام باب معمل النسيج'
  },
  'node-f1-wp-e2': {
    id: 'node-f1-wp-e2',
    floor: 1,
    x: 3070.3,
    y: 1050.7,
    type: 'CORRIDOR_WAYPOINT',
    accessStatus: 'STUDENT_ACCESS',
    labelAr: 'ممر شرقي (أمام الباب الجنوبي لمدرج 4)',
    description: 'نقطة خط المنتصف في الممر الشرقي أمام الباب الجنوبي لمدرج 4'
  },
  'node-f1-wp-e3': {
    id: 'node-f1-wp-e3',
    floor: 1,
    x: 3070.3,
    y: 871.3,
    type: 'CORRIDOR_WAYPOINT',
    accessStatus: 'STUDENT_ACCESS',
    labelAr: 'ممر شرقي (أمام الباب الغربي لمدرج 4)',
    description: 'نقطة خط المنتصف في الممر الشرقي أمام الباب الغربي لمدرج 4'
  },
  'node-f1-wp-e4': {
    id: 'node-f1-wp-e4',
    floor: 1,
    x: 3070.3,
    y: 580.0,
    type: 'CORRIDOR_WAYPOINT',
    accessStatus: 'STUDENT_ACCESS',
    labelAr: 'ممر شرقي (شمال مدرج 4)',
    description: 'نقطة منتصف الممر الرأسي الشرقي باتجاه معامل الكيمياء'
  },

  // ممر معامل الوراثة الشمالي (Y = 980.0)
  'node-f1-wp-g1': {
    id: 'node-f1-wp-g1',
    floor: 1,
    x: 771.7,
    y: 980.0,
    type: 'CORRIDOR_WAYPOINT',
    accessStatus: 'STUDENT_ACCESS',
    labelAr: 'ممر الوراثة (أمام معمل 1 Culture)',
    description: 'نقطة خط المنتصف في ممر الوراثة مقابل باب معمل 1'
  },
  'node-f1-wp-g2': {
    id: 'node-f1-wp-g2',
    floor: 1,
    x: 554.3,
    y: 980.0,
    type: 'CORRIDOR_WAYPOINT',
    accessStatus: 'STUDENT_ACCESS',
    labelAr: 'ممر الوراثة (أمام معمل 2 Molecular Biology)',
    description: 'نقطة خط المنتصف في ممر الوراثة مقابل باب معمل 2'
  },
  'node-f1-wp-g3': {
    id: 'node-f1-wp-g3',
    floor: 1,
    x: 315.7,
    y: 980.0,
    type: 'CORRIDOR_WAYPOINT',
    accessStatus: 'STUDENT_ACCESS',
    labelAr: 'ممر الوراثة (أمام معمل 3 Cytogenetics)',
    description: 'نقطة خط المنتصف في ممر الوراثة مقابل مدخل معمل 3'
  },

  // ---------------------------------------------------------------------------
  // د. نقاط عتبات أبواب الغرف والقاعات (Door Threshold Nodes)
  // ---------------------------------------------------------------------------
  'node-f1-door-modaraj4-south': {
    id: 'node-f1-door-modaraj4-south',
    floor: 1,
    x: 3099.5,
    y: 1050.7,
    type: 'DOOR_THRESHOLD',
    accessStatus: 'STUDENT_ACCESS',
    roomId: 'bld-annex-f1-modaraj-4',
    labelAr: 'عتبة باب مدرج 4 (المدخل الجنوبي)',
    cadShapeRef: 'shape97',
    description: 'فتحة باب صريحة بعرض 58.4 وحدة رسم تفتح على الممر الشرقي'
  },
  'node-f1-door-modaraj4-west': {
    id: 'node-f1-door-modaraj4-west',
    floor: 1,
    x: 3046.9,
    y: 871.3,
    type: 'DOOR_THRESHOLD',
    accessStatus: 'STUDENT_ACCESS',
    roomId: 'bld-annex-f1-modaraj-4',
    labelAr: 'عتبة باب مدرج 4 (المدخل الغربي)',
    cadShapeRef: 'shape98',
    description: 'فتحة باب صريحة بعرض 57.0 وحدة رسم تفتح على الممر الموازي'
  },
  'node-f1-door-lab-textile': {
    id: 'node-f1-door-lab-textile',
    floor: 1,
    x: 3271.9,
    y: 1150.5,
    type: 'DOOR_THRESHOLD',
    accessStatus: 'STUDENT_ACCESS',
    roomId: 'bld-annex-f1-lab-textile',
    labelAr: 'عتبة معمل كيمياء نسيج وتجهيز وصباغة',
    cadShapeRef: 'shape99',
    description: 'فتحة باب صريحة بعرض 63.0 وحدة رسم تفتح على الممر الشرقي'
  },
  'node-f1-door-lab-tech-a': {
    id: 'node-f1-door-lab-tech-a',
    floor: 1,
    x: 1640.1,
    y: 1203.3,
    type: 'DOOR_THRESHOLD',
    accessStatus: 'STUDENT_ACCESS',
    roomId: 'bld-annex-f1-lab-tech-a',
    labelAr: 'عتبة معمل تكنولوجيا تربية أساسي (A)',
    cadShapeRef: 'shape267',
    description: 'فتحة باب صريحة بعرض 63.8 وحدة رسم تفتح شمالاً على الممر الأفقي'
  },
  'node-f1-door-lab-tech-b': {
    id: 'node-f1-door-lab-tech-b',
    floor: 1,
    x: 1513.9,
    y: 1203.3,
    type: 'DOOR_THRESHOLD',
    accessStatus: 'STUDENT_ACCESS',
    roomId: 'bld-annex-f1-lab-tech-b',
    labelAr: 'عتبة معمل تكنولوجيا تربية أساسي (B)',
    cadShapeRef: 'shape265',
    description: 'فتحة باب صريحة بعرض 63.8 وحدة رسم تفتح شمالاً على الممر الأفقي'
  },
  'node-f1-door-lab-english': {
    id: 'node-f1-door-lab-english',
    floor: 1,
    x: 2025.0,
    y: 1203.3,
    type: 'DOOR_THRESHOLD',
    accessStatus: 'STUDENT_ACCESS',
    roomId: 'bld-annex-f1-lab-english',
    labelAr: 'عتبة معمل أقسام لغة إنجليزية',
    cadShapeRef: 'shape269',
    description: 'فتحة باب صريحة بعرض 66.0 وحدة رسم تفتح شمالاً على الممر الأفقي'
  },
  'node-f1-door-unit-elearning': {
    id: 'node-f1-door-unit-elearning',
    floor: 1,
    x: 2401.0,
    y: 1203.3,
    type: 'DOOR_THRESHOLD',
    accessStatus: 'STUDENT_ACCESS',
    roomId: 'bld-annex-f1-unit-elearning',
    labelAr: 'عتبة وحدة التعليم الإلكتروني',
    cadShapeRef: 'shape270',
    description: 'فتحة باب صريحة بعرض 66.0 وحدة رسم تفتح شمالاً على الممر الأفقي'
  },
  'node-f1-door-lab-genetics-1': {
    id: 'node-f1-door-lab-genetics-1',
    floor: 1,
    x: 771.7,
    y: 1007.6,
    type: 'DOOR_THRESHOLD',
    accessStatus: 'STUDENT_ACCESS',
    roomId: 'bld-annex-f1-lab-genetics-1',
    labelAr: 'عتبة معمل وراثة 1 (Culture)',
    cadShapeRef: 'shape164 / shape276',
    description: 'فتحة باب صريحة بعرض 42.8 وحدة رسم تفتح شمالاً على ممر الوراثة'
  },
  'node-f1-door-lab-genetics-2': {
    id: 'node-f1-door-lab-genetics-2',
    floor: 1,
    x: 554.3,
    y: 1007.2,
    type: 'DOOR_THRESHOLD',
    accessStatus: 'STUDENT_ACCESS',
    roomId: 'bld-annex-f1-lab-genetics-2',
    labelAr: 'عتبة معمل وراثة 2 (Molecular Biology)',
    cadShapeRef: 'shape165 / shape277',
    description: 'فتحة باب صريحة بعرض 42.8 وحدة رسم تفتح شمالاً على ممر الوراثة'
  },
  'node-f1-door-lab-genetics-3': {
    id: 'node-f1-door-lab-genetics-3',
    floor: 1,
    x: 315.7,
    y: 1015.0,
    type: 'DOOR_THRESHOLD',
    accessStatus: 'STUDENT_ACCESS',
    roomId: 'bld-annex-f1-lab-genetics-3',
    labelAr: 'عتبة معمل وراثة 3 (Cytogenetics)',
    cadShapeRef: 'shape5 Opening',
    description: 'مدخل معمل وراثة 3 من نهاية ممر الوراثة'
  },

  // ---------------------------------------------------------------------------
  // هـ. الأماكن غير المؤكدة أو المقيدة (موثقة دون ربط بمسارات الطلاب العادية)
  // ---------------------------------------------------------------------------
  'node-f1-door-museum': {
    id: 'node-f1-door-museum',
    floor: 1,
    x: 2479.3,
    y: 442.1,
    type: 'DOOR_THRESHOLD',
    accessStatus: 'NEEDS_REVIEW',
    roomId: 'bld-annex-f1-office-museum',
    labelAr: 'حجرة هيئة معاونة تربية طفل (متحف)',
    cadShapeRef: 'shape256',
    description: 'مكان تحت المراجعة الهندسية والميدانية - مستبعد من مسارات الطلاب'
  },
  'node-f1-door-staff-offices': {
    id: 'node-f1-door-staff-offices',
    floor: 1,
    x: 2525.5,
    y: 1203.3,
    type: 'DOOR_THRESHOLD',
    accessStatus: 'STAFF_ONLY',
    roomId: 'bld-annex-f1-offices-staff',
    labelAr: 'مكاتب الهيئة المعاونة (اقتصاد منزلي)',
    cadShapeRef: 'shape88',
    description: 'مكاتب إدارية لأعضاء الهيئة المعاونة - غير مخصصة لطلاب الجدول'
  },
  'node-f1-door-dept-home-econ': {
    id: 'node-f1-door-dept-home-econ',
    floor: 1,
    x: 2700.3,
    y: 1203.3,
    type: 'DOOR_THRESHOLD',
    accessStatus: 'STAFF_ONLY',
    roomId: 'bld-annex-f1-dept-home-econ',
    labelAr: 'قسم اقتصاد منزلي',
    cadShapeRef: 'shape262',
    description: 'مكاتب إدارة قسم الاقتصاد المنزلي - خاصة بأعضاء هيئة التدريس'
  },
  'node-f1-door-service-electric': {
    id: 'node-f1-door-service-electric',
    floor: 1,
    x: 969.2,
    y: 1297.9,
    type: 'DOOR_THRESHOLD',
    accessStatus: 'SERVICE',
    roomId: 'bld-annex-f1-service-electric',
    labelAr: 'غرفة الكهرباء والتحكم الفني',
    cadShapeRef: 'shape158',
    description: 'غرفة خدمات فنية محظورة على حركة الطلاب'
  },
  'node-f1-exit-west-service': {
    id: 'node-f1-exit-west-service',
    floor: 1,
    x: 969.2,
    y: 1204.7,
    type: 'BUILDING_ENTRANCE',
    accessStatus: 'SERVICE',
    labelAr: 'مخرج الخدمة والطوارئ الغربي',
    cadShapeRef: 'shape157',
    description: 'مخرج طوارئ/خدمات خلفي غير متاح لحركة الطلاب اليومية'
  }
};

// =============================================================================
// 2. حواف الدور الأول المحدثة (Floor 1 Edges)
// =============================================================================

function dist(n1: NavigationNode, n2: NavigationNode): number {
  return Math.round(Math.hypot(n1.x - n2.x, n1.y - n2.y) * 10) / 10;
}

const rawEdgeDefinitions: Array<{
  source: string;
  target: string;
  edgeType: NavigationEdge['edgeType'];
  accessibleToStudents: boolean;
  notes: string;
}> = [
  // ---------------------------------------------------------------------------
  // بهو المدخل الرئيسي الجنوبي الجديد (shape275) وتوزيع الحركة الداخلي
  // ---------------------------------------------------------------------------
  {
    source: 'node-f1-entrance-main',
    target: 'node-f1-wp-foyer',
    edgeType: 'CORRIDOR_WALK',
    accessibleToStudents: true,
    notes: 'خط الدخول المباشر من الباب المزدوج الرئيسي إلى بهو الدخول'
  },
  {
    source: 'node-f1-wp-foyer',
    target: 'node-f1-wp-c1',
    edgeType: 'CORRIDOR_WALK',
    accessibleToStudents: true,
    notes: 'الوصول المباشر من بهو المدخل إلى الشريان الأفقي الغربي'
  },
  {
    source: 'node-f1-wp-foyer',
    target: 'node-f1-junc-se',
    edgeType: 'CORRIDOR_WALK',
    accessibleToStudents: true,
    notes: 'الوصول من بهو المدخل إلى مفصل الجناح الشرقي ومدرج 4'
  },
  {
    source: 'node-f1-wp-foyer',
    target: 'node-f1-stair-se',
    edgeType: 'CORRIDOR_WALK',
    accessibleToStudents: true,
    notes: 'الوصول من بهو المدخل إلى بسطة السلم الجنوبي الشرقي'
  },
  {
    source: 'node-f1-stair-se',
    target: 'node-f1-junc-se',
    edgeType: 'CORRIDOR_WALK',
    accessibleToStudents: true,
    notes: 'فتحة الممر العريضة أعلى السلم باتجاه الشريان الشرقي'
  },

  // ---------------------------------------------------------------------------
  // الممر الرأسي الشرقي (X = 3070.3)
  // ---------------------------------------------------------------------------
  {
    source: 'node-f1-junc-se',
    target: 'node-f1-wp-e1',
    edgeType: 'CORRIDOR_WALK',
    accessibleToStudents: true,
    notes: 'الممر الشرقي أمام معمل النسيج'
  },
  {
    source: 'node-f1-wp-e1',
    target: 'node-f1-wp-e2',
    edgeType: 'CORRIDOR_WALK',
    accessibleToStudents: true,
    notes: 'الممر الشرقي صعوداً أمام الباب الجنوبي لمدرج 4'
  },
  {
    source: 'node-f1-wp-e2',
    target: 'node-f1-wp-e3',
    edgeType: 'CORRIDOR_WALK',
    accessibleToStudents: true,
    notes: 'الممر الشرقي بمحاذاة مدرج 4'
  },
  {
    source: 'node-f1-wp-e3',
    target: 'node-f1-wp-e4',
    edgeType: 'CORRIDOR_WALK',
    accessibleToStudents: true,
    notes: 'الممر الشرقي شمال مدرج 4'
  },
  {
    source: 'node-f1-wp-e4',
    target: 'node-f1-junc-ne',
    edgeType: 'CORRIDOR_WALK',
    accessibleToStudents: true,
    notes: 'نهاية الممر الشرقي أمام السلم الشمالي'
  },
  {
    source: 'node-f1-junc-ne',
    target: 'node-f1-stair-ne',
    edgeType: 'CORRIDOR_WALK',
    accessibleToStudents: true,
    notes: 'مدخل بسطة السلم الشمالي الشرقي المفتوحة'
  },

  // أبواب الجناح الشرقي
  {
    source: 'node-f1-wp-e1',
    target: 'node-f1-door-lab-textile',
    edgeType: 'DOOR_CONNECTION',
    accessibleToStudents: true,
    notes: 'وصلة باب معمل النسيج من الممر'
  },
  {
    source: 'node-f1-wp-e2',
    target: 'node-f1-door-modaraj4-south',
    edgeType: 'DOOR_CONNECTION',
    accessibleToStudents: true,
    notes: 'وصلة الباب الجنوبي لمدرج 4 من الممر'
  },
  {
    source: 'node-f1-wp-e3',
    target: 'node-f1-door-modaraj4-west',
    edgeType: 'DOOR_CONNECTION',
    accessibleToStudents: true,
    notes: 'وصلة الباب الغربي لمدرج 4 من الممر'
  },

  // ---------------------------------------------------------------------------
  // الشريان الأفقي الرئيسي (Y = 1120.0)
  // ---------------------------------------------------------------------------
  {
    source: 'node-f1-junc-se',
    target: 'node-f1-wp-c1',
    edgeType: 'CORRIDOR_WALK',
    accessibleToStudents: true,
    notes: 'الربط الأفقي بين التقاطع الشرقي والممر الرئيسي'
  },
  {
    source: 'node-f1-wp-c1',
    target: 'node-f1-wp-c2',
    edgeType: 'CORRIDOR_WALK',
    accessibleToStudents: true,
    notes: 'الممر الأفقي بين قسم الاقتصاد ووحدة التعليم الإلكتروني'
  },
  {
    source: 'node-f1-wp-c2',
    target: 'node-f1-wp-c3',
    edgeType: 'CORRIDOR_WALK',
    accessibleToStudents: true,
    notes: 'الممر الأفقي بين التعليم الإلكتروني ومعمل الإنجليزية'
  },
  {
    source: 'node-f1-wp-c3',
    target: 'node-f1-wp-c4',
    edgeType: 'CORRIDOR_WALK',
    accessibleToStudents: true,
    notes: 'الممر الأفقي بين معمل الإنجليزية ومعمل تكنولوجيا A'
  },
  {
    source: 'node-f1-wp-c4',
    target: 'node-f1-wp-c5',
    edgeType: 'CORRIDOR_WALK',
    accessibleToStudents: true,
    notes: 'الممر الأفقي بين معمل تكنولوجيا A ومعمل تكنولوجيا B'
  },
  {
    source: 'node-f1-wp-c5',
    target: 'node-f1-wp-c6',
    edgeType: 'CORRIDOR_WALK',
    accessibleToStudents: true,
    notes: 'الممر الأفقي باتجاه مفصل الجناح الغربي'
  },
  {
    source: 'node-f1-wp-c6',
    target: 'node-f1-junc-west',
    edgeType: 'CORRIDOR_WALK',
    accessibleToStudents: true,
    notes: 'الوصول إلى تقاطع الجناح الغربي'
  },

  // أبواب الشريان الأفقي للطلاب
  {
    source: 'node-f1-wp-c2',
    target: 'node-f1-door-unit-elearning',
    edgeType: 'DOOR_CONNECTION',
    accessibleToStudents: true,
    notes: 'وصلة عتبة وحدة التعليم الإلكتروني من الممر'
  },
  {
    source: 'node-f1-wp-c3',
    target: 'node-f1-door-lab-english',
    edgeType: 'DOOR_CONNECTION',
    accessibleToStudents: true,
    notes: 'وصلة عتبة معمل اللغة الإنجليزية من الممر'
  },
  {
    source: 'node-f1-wp-c4',
    target: 'node-f1-door-lab-tech-a',
    edgeType: 'DOOR_CONNECTION',
    accessibleToStudents: true,
    notes: 'وصلة عتبة معمل تكنولوجيا التربية A من الممر'
  },
  {
    source: 'node-f1-wp-c5',
    target: 'node-f1-door-lab-tech-b',
    edgeType: 'DOOR_CONNECTION',
    accessibleToStudents: true,
    notes: 'وصلة عتبة معمل تكنولوجيا التربية B من الممر'
  },

  // ---------------------------------------------------------------------------
  // الجناح الغربي وممر معامل الوراثة والسلم الغربي
  // ---------------------------------------------------------------------------
  {
    source: 'node-f1-junc-west',
    target: 'node-f1-stair-west',
    edgeType: 'CORRIDOR_WALK',
    accessibleToStudents: true,
    notes: 'الممر المؤدي لمدخل بسطة السلم الغربي'
  },
  {
    source: 'node-f1-junc-west',
    target: 'node-f1-junc-genetics',
    edgeType: 'CORRIDOR_WALK',
    accessibleToStudents: true,
    notes: 'الممر الموصل لممر معامل الوراثة'
  },
  {
    source: 'node-f1-junc-genetics',
    target: 'node-f1-wp-g1',
    edgeType: 'CORRIDOR_WALK',
    accessibleToStudents: true,
    notes: 'ممر الوراثة أمام معمل 1 Culture'
  },
  {
    source: 'node-f1-wp-g1',
    target: 'node-f1-wp-g2',
    edgeType: 'CORRIDOR_WALK',
    accessibleToStudents: true,
    notes: 'ممر الوراثة بين معمل 1 ومعمل 2 Molecular Biology'
  },
  {
    source: 'node-f1-wp-g2',
    target: 'node-f1-wp-g3',
    edgeType: 'CORRIDOR_WALK',
    accessibleToStudents: true,
    notes: 'ممر الوراثة بين معمل 2 ومعمل 3 Cytogenetics'
  },

  // أبواب معامل الوراثة
  {
    source: 'node-f1-wp-g1',
    target: 'node-f1-door-lab-genetics-1',
    edgeType: 'DOOR_CONNECTION',
    accessibleToStudents: true,
    notes: 'وصلة عتبة باب معمل وراثة 1 من الممر'
  },
  {
    source: 'node-f1-wp-g2',
    target: 'node-f1-door-lab-genetics-2',
    edgeType: 'DOOR_CONNECTION',
    accessibleToStudents: true,
    notes: 'وصلة عتبة باب معمل وراثة 2 من الممر'
  },
  {
    source: 'node-f1-wp-g3',
    target: 'node-f1-door-lab-genetics-3',
    edgeType: 'DOOR_CONNECTION',
    accessibleToStudents: true,
    notes: 'وصلة عتبة باب معمل وراثة 3 من الممر'
  }
];

export const FLOOR_1_EDGES: NavigationEdge[] = rawEdgeDefinitions.map((def, idx) => {
  const n1 = FLOOR_1_NODES[def.source];
  const n2 = FLOOR_1_NODES[def.target];
  if (!n1 || !n2) {
    throw new Error(`Invalid edge endpoints: ${def.source} -> ${def.target}`);
  }
  return {
    id: `edge-f1-${idx + 1}-${def.source.replace('node-f1-', '')}-to-${def.target.replace('node-f1-', '')}`,
    source: def.source,
    target: def.target,
    distance: dist(n1, n2),
    edgeType: def.edgeType,
    isBidirectional: true,
    accessibleToStudents: def.accessibleToStudents,
    notes: def.notes
  };
});

// =============================================================================
// 3. كائن الـ Graph المجمع للدور الأول
// =============================================================================

export const ANNEX_FLOOR_1_GRAPH: NavigationGraph = {
  floorId: 'annex-f1',
  floorNumber: 1,
  nameAr: 'الدور 1 (المبنى الملحق)',
  viewBox: '0 0 3646 1850',
  nodes: FLOOR_1_NODES,
  edges: FLOOR_1_EDGES
};
