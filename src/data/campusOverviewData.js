
/**
 * المخطط التخطيطي العام لحرم كلية البنات للآداب والعلوم والتربية
 * جامعة عين شمس — شارع أسماء فهمي (الموقع المعتمد؛ وصف «روكسي» القديم لم يُعتمد)
 *
 * خريطة نظرة عامة (Outdoor Overview) لجميع مباني الكلية الخمسة:
 * - تُستخدم للتنقل بين المباني ومن الدور الخارجي قبل الدخول للمخططات الداخلية
 * - مزامنة مع GPS: الموقع الحي دقيق في الفناء الخارجي وغير موثوق داخل المبنى
 * - المرحلة 1: تحديث المباني الخمسة + علامات المداخل المرشحة (بدون إحداثيات GPS)
 *
 * ⚠️ الموضع النسبي للمباني الخمسة يعتمد على الخطة المعتمدة فقط (توزيع نسبي):
 *   المعامل شمال-غرب • المدينة شمال-شرق • الرئيسي في الوسط • الأدبي شرق • الملحق جنوب-غرب
 *
 * الإحداثيات وحدات داخلية للخريطة النظرة العامة (viewBox 0 0 1200 800)
 * كل وحدة ≈ 0.5 متر (SCALE تقديري) — الشكل تخطيطي نسبي وليس مساحة نهائية
 *
 * ⚠️ المعايرة الجغرافية (الارتكاز الحقيقي + الدوران + المقياس الحقيقي + الحدود) مؤجلة
 *    للمرحلة 3 (معايرة ميدانية) — القيم أدناه قديمة/تقديرية ولا تُعدَّل في هذه المرحلة.
 */

// نسبة التحويل: وحدة الخريطة = 0.5 متر (تقديري — يُعاد اشتقاقه في المرحلة 3)
export const OVERVIEW_SCALE_M_PER_UNIT = 0.5;

/**
 * نقطة الارتكاز الجغرافي (Geodetic Anchor):
 * ✅ معايَرة 2026-12-06: مركز الحرم مقاس من Google Maps (كليك يمين على 4 حدود الحرم،
 * زوم 17: شمال 30.082282 / جنوب 30.079311 / غرب 31.326940 / شرق 31.330448).
 * دقة التقدير ±20م — يُحسَّن بقراءة GPS ميدانية عند مدخل الملحق.
 */
export const CAMPUS_GEO_ANCHOR = {
  lat: 30.08080,
  lng: 31.32869
};

/**
 * المداخل المرشحة لكل مبنى (Phase 1 — لا إحداثيات GPS نهائية):
 * - status: 'candidate' = محدد بصريًا من المخطط ويحتاج مراجعة ميدانية
 * - status: 'unlocated' = «غير محدد الموضع — يحتاج مراجعة»
 * - planHint: إحداثيات نسبية (percent) داخل مخطط الدور الأرضي فقط للمراجعة البصرية
 *   (ليست إحداثيات جغرافية ولا تُستخدم في الملاحة)
 */
export const CAMPUS_ENTRANCE_CANDIDATES = [
  {
    id: 'entr-annex-elevator',
    buildingId: 'bld-annex',
    floorId: 'الدور 1',
    nameAr: 'مدخل سلم الأسانسير (جهة مدرج 4)',
    status: 'candidate',
    planHint: { xpct: 79, ypct: 47 },
    note: 'محدد بصريًا من مخطط الأرضي — المرجع الوحيد المحدد؛ السلم الخلفي غير محدد الموضع ويحتاج مراجعة'
  },
  {
    id: 'entr-annex-rear',
    buildingId: 'bld-annex',
    floorId: 'الدور 1',
    nameAr: 'السلم الخلفي (جهة متحف الطفل)',
    status: 'unlocated',
    planHint: null,
    note: 'غير محدد الموضع — يحتاج مراجعة'
  },
  {
    id: 'entr-main-tareqa1b',
    buildingId: 'bld-main',
    floorId: 'الأرضي-الرئيسي',
    nameAr: 'المدخل المواجه لطرقة 1ب (بها الحسابات)',
    status: 'unlocated',
    planHint: null,
    note: 'غير محدد الموضع — يحتاج مراجعة'
  },
  {
    id: 'entr-main-others',
    buildingId: 'bld-main',
    floorId: 'الأرضي-الرئيسي',
    nameAr: 'مداخل أخرى للرئيسي (تقدير ~5 مداخل)',
    status: 'unlocated',
    planHint: null,
    note: 'غير محدد الموضع — يحتاج مراجعة'
  },
  {
    id: 'entr-labs-big-stair',
    buildingId: 'bld-labs',
    floorId: 'الأرضي-المعامل',
    nameAr: 'السلم الكبير (ناحية حجرة أعضاء هيئة تدريس الكيمياء)',
    status: 'candidate',
    planHint: { xpct: 26, ypct: 17 },
    note: 'محدد بصريًا من مخطط الأرضي — ليس السلم الملاصق للأسانسير (مستثنى)؛ يحتاج مراجعة ميدانية'
  },
  {
    id: 'entr-city-single',
    buildingId: 'bld-city',
    floorId: 'الأول-المدينة',
    nameAr: 'المدخل الوحيد (سلم واحد)',
    status: 'unlocated',
    planHint: null,
    note: 'غير محدد الموضع — يحتاج مراجعة'
  },
  {
    id: 'entr-literary-ground-stairs',
    buildingId: 'bld-literary',
    floorId: 'الأرضي-الأدبي',
    nameAr: 'مداخل عند سلالم الدور الأرضي (أكثر من مدخل)',
    status: 'unlocated',
    planHint: null,
    note: 'غير محدد الموضع — يحتاج مراجعة (عدد المداخل الدقيق غير محسوم من المخطط وحده)'
  }
];

export const CAMPUS_OVERVIEW = {
  viewBox: '0 0 1200 800',
  // موقع نقطة الارتكاز داخل الإحداثيات الداخلية للخريطة (قيمة قديمة — لا تُعدَّل في هذه المرحلة)
  anchorPoint: { x: 600, y: 430 },

  buildings: [
    {
      id: 'bld-annex',
      nameAr: 'المبنى الملحق',
      shortAr: 'الملحق',
      color: '#7772B5',
      // الموضع النسبي المعتمد: جنوب-غرب، ملاصق لجهة شؤون الطلاب في الرئيسي
      rect: { x: 120, y: 430, w: 250, h: 150 },
      // علامة المدخل المرشح (سلم الأسانسير) — تقديرية على الحافة الشرقية وفق المخطط
      entrancePoint: { x: 370, y: 505 },
      mapStatus: 'mapped',
      totalFloors: 4,
      roomsCount: 45,
      description: 'مدرج 4، معامل الوراثة والتكنولوجيا وعلم الحيوان، قاعات 33-40، مكتبة القسم'
    },
    {
      id: 'bld-main',
      nameAr: 'المبنى الرئيسي',
      shortAr: 'الرئيسي',
      color: '#303247',
      // الموضع النسبي المعتمد: في وسط الحرم (مدرج 1 + المسرح + شؤون الطلاب + صوبة معمل نبات 5)
      rect: { x: 430, y: 210, w: 290, h: 320 },
      // لا توجد إحداثية مدخل معتمدة بعد — العلامة تظهر على حدود الكتلة كنقطة استرشادية فقط
      entrancePoint: { x: 575, y: 530 },
      mapStatus: 'mapped',
      totalFloors: 4,
      roomsCount: 60,
      description: 'المدرجات الكبرى والمسرح وشؤون الطلاب وأقسام النبات والكيمياء العضوية والمكتبة والبوفيه ووحدة الخريجات ومجلس إدارة البرامج'
    },
    {
      id: 'bld-labs',
      nameAr: 'مبنى مجمع المعامل',
      shortAr: 'المعامل',
      color: '#2d6a4f',
      // الموضع النسبي المعتمد: شمال-غرب الوسط
      rect: { x: 190, y: 140, w: 210, h: 120 },
      // علامة السلم الكبير (المدخل المرشح) على الحافة الشمالية وفق المخطط
      entrancePoint: { x: 295, y: 140 },
      mapStatus: 'mapped',
      totalFloors: 4,
      roomsCount: 49,
      description: 'مجمع المعامل: اللغة الإنجليزية وكيمياء الأسمنت والفيزياء والكيمياء العضوية والتكنولوجيا وعلم النفس والرياضيات والنووية'
    },
    {
      id: 'bld-city',
      nameAr: 'مبنى المدينة',
      shortAr: 'المدينة',
      color: '#B8860B',
      // الموضع النسبي المعتمد: شمال-شرق (كتلة صغيرة لحجرات 64-72)
      rect: { x: 740, y: 170, w: 100, h: 65 },
      // مدخل وحيد غير محدد الموضع — نقطة استرشادية على الحافة الجنوبية فقط
      entrancePoint: { x: 790, y: 235 },
      mapStatus: 'mapped',
      totalFloors: 3,
      roomsCount: 9,
      description: 'حجرات دراسية 64-72 (بلا دور أرضي في مصادر المخططات)'
    },
    {
      id: 'bld-literary',
      nameAr: 'المبنى الأدبي',
      shortAr: 'الأدبي',
      color: '#8B4513',
      // الموضع النسبي المعتمد: شرق الوسط (مدرجات 5/6 + طرق 1أ/1ج)
      rect: { x: 870, y: 230, w: 280, h: 230 },
      // مداخل عند سلالم الأرضي — نقطة استرشادية على الحافة الغربية فقط
      entrancePoint: { x: 870, y: 345 },
      mapStatus: 'mapped',
      totalFloors: 5,
      roomsCount: 129,
      description: 'أقسام الاجتماع والإعلام والتاريخ واللغات والمناهج وعلم النفس والفلسفة والجغرافيا وأصول التربية مع مدرجات 5-8 والكنترولات'
    }
  ],

  // عناصر الحرم العامة (أسوار، ساحات، ممرات)
  yards: [
    { id: 'yard-main-plaza', nameAr: 'ساحة الكلية الرئيسية', rect: { x: 430, y: 545, w: 270, h: 55 }, type: 'plaza' },
    { id: 'yard-east-garden', nameAr: 'الحديقة الشرقية', rect: { x: 740, y: 320, w: 100, h: 170 }, type: 'garden' },
    { id: 'yard-west-yard', nameAr: 'فناء المبنى الرئيسي', rect: { x: 410, y: 225, w: 15, h: 290 }, type: 'path' }
  ],

  gates: [
    // البوابة الرئيسية جهة شارع أسماء فهمي (الموقع المعتمد) — إحداثية رسمية للمدخل الفعلي تُشتق ميدانيًا في المرحلة 3
    { id: 'gate-main', nameAr: 'البوابة الرئيسية (شارع أسماء فهمي)', x: 600, y: 700 },
    { id: 'gate-east', nameAr: 'البوابة الجانبية الشرقية', x: 1050, y: 620 }
  ],

  streets: [
    // حدود الحرم: شارع أسماء فهمي من الشمال ونيل الوكاد من الجنوب (الموقع المعتمد)
    { id: 'street-asmaa-fahmi', nameAr: 'شارع أسماء فهمي', points: '0,30 1200,30' },
    { id: 'street-nile-wakkad', nameAr: 'نيل الوكاد', points: '0,770 1200,770' }
  ]
};

/**
 * حدود الحرم الجغرافية التقريبية (صندوق إحاطة) لفحص داخل/خارج الكلية
 * [minLat, maxLat, minLng, maxLng] — هامش تسامح 40م حول الحرم
 * ✅ مبنية على CAMPUS_GEO_ANCHOR المعايَر 2026-12-06 — القياس الميداني الدقيق يعمّقها
 */
export const CAMPUS_GEO_BOUNDS = (() => {
  const M_PER_DEG_LAT = 111320;
  const M_PER_DEG_LNG = 96290; // عند خط عرض 30°
  const halfW = (1200 / 2) * OVERVIEW_SCALE_M_PER_UNIT + 40; // نصف عرض الخريطة بالمتر + هامش
  const halfH = (800 / 2) * OVERVIEW_SCALE_M_PER_UNIT + 40;
  return {
    minLat: CAMPUS_GEO_ANCHOR.lat - halfH / M_PER_DEG_LAT,
    maxLat: CAMPUS_GEO_ANCHOR.lat + halfH / M_PER_DEG_LAT,
    minLng: CAMPUS_GEO_ANCHOR.lng - halfW / M_PER_DEG_LNG,
    maxLng: CAMPUS_GEO_ANCHOR.lng + halfW / M_PER_DEG_LNG
  };
})();

/**
 * حدود المبنى الملحق الجغرافية (لتحديد ما إذا كان المستخدم داخل المبنى)
 * مبنية على مدخل الملحق (نفس نقطة الارتكاز) وبُعد المبنى ~55م عرضاً و 45م عمقاً
 * ⚠️ تقديرية — تحتاج قراءة GPS واحدة عند مدخل الملحق للتثبيت (جلسة ميدانية)
 */
export const ANNEX_GEO_BOUNDS = (() => {
  const M_PER_DEG_LAT = 111320;
  const M_PER_DEG_LNG = 96290;
  const buffer = 8; // تسامح 8م لعرض المبنى الفعلي مع المداخل
  return {
    minLat: CAMPUS_GEO_ANCHOR.lat - buffer / M_PER_DEG_LAT,
    maxLat: CAMPUS_GEO_ANCHOR.lat + 45 / M_PER_DEG_LAT,
    minLng: CAMPUS_GEO_ANCHOR.lng - 25 / M_PER_DEG_LNG,
    maxLng: CAMPUS_GEO_ANCHOR.lng + 30 / M_PER_DEG_LNG
  };
})();

/** هل الإحداثية جغرافية داخل الحرم؟ */
export function isInsideCampus(lat, lng) {
  return (
    lat >= CAMPUS_GEO_BOUNDS.minLat && lat <= CAMPUS_GEO_BOUNDS.maxLat &&
    lng >= CAMPUS_GEO_BOUNDS.minLng && lng <= CAMPUS_GEO_BOUNDS.maxLng
  );
}

/** هل الإحداثية جغرافية داخل المبنى الملحق؟ */
export function isInsideAnnex(lat, lng) {
  return (
    lat >= ANNEX_GEO_BOUNDS.minLat && lat <= ANNEX_GEO_BOUNDS.maxLat &&
    lng >= ANNEX_GEO_BOUNDS.minLng && lng <= ANNEX_GEO_BOUNDS.maxLng
  );
}
