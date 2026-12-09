
/**
 * تعريف طوابق كلية البنات للآداب والعلوم والتربية – جامعة عين شمس
 * (شارع أسماء فهمي — الموقع المعتمد)
 * 20 سجل دور عبر 5 مبانٍ (الملحق 4 + الرئيسي 4 + الأدبي 5 + المعامل 4 + المدينة 3)
 *
 * ⚠️ قاعدة الاعتماد (لا تُعاد فتحها):
 *  - الملحق: الأرضي يبدأ العد من 1 في ترقيم المصدر → 'الدور 1'=الأرضي و 1:1 حتى 'الدور 4'.
 *  - الرئيسي: خطأ ترقيم في المصدر ("الأول" غير موجودة) → صفحة "الثاني" = الأول،
 *    وصفحة "الثالث" = الثاني، مع صفحة السطح كرابع سجل.
 *  - المدينة: لا يوجد دور أرضي في المصدر → الأدوار تبدأ من الأول (3 سجلات فقط).
 *  - المعامل والأدبي: مطابقة 1:1 مع ترقيم المصدر.
 *  - معرفات الأدوار (id) فريدة على مستوى الكلية ككل (ملاحقة اسم المبنى).
 */
export const CAMPUS_FLOORS = [
  {
    id: 'الدور 1',
    dbId: 'annex-f1',
    name: 'الدور الأول',
    shortName: 'طابق 1',
    level: 1,
    building: 'المبنى الملحق',
    buildingId: 'bld-annex',
    hasArchitecturalSvg: true,
    svgUrl: '/maps/annex/floor-1.svg',
    originalSvgUrl: '/assets/aistudio/___________________e022ea13.svg',
    viewBox: '157.6 -55.1 3332.0 1767.1',
    aspectRatio: 1.8855,
    description: 'المبنى الملحق: مدرج 4، معامل الوراثة (1, 2, 3)، تكنولوجيا التعليم (A, B)، اللغات، كيمياء النسيج، ووحدة التعليم الإلكتروني'
  },
  {
    id: 'الدور 2',
    dbId: 'annex-f2',
    name: 'الدور الثاني',
    shortName: 'طابق 2',
    level: 2,
    building: 'المبنى الملحق',
    buildingId: 'bld-annex',
    hasArchitecturalSvg: true,
    svgUrl: '/maps/annex/floor-2.svg',
    originalSvgUrl: '/assets/aistudio/____________________796e75ac.svg',
    viewBox: '299.7 -495.0 3244.0 1955.5',
    aspectRatio: 1.6589,
    description: 'المبنى الملحق: قاعات 33، 34، 35، 36، معامل الكيمياء الحيوية 1 و 2، مركز سعد شهاب للكمبيوتر، وقسم تربية طفل'
  },
  {
    id: 'الدور 3',
    dbId: 'annex-f3',
    name: 'الدور الثالث',
    shortName: 'طابق 3',
    level: 3,
    building: 'المبنى الملحق',
    buildingId: 'bld-annex',
    hasArchitecturalSvg: true,
    svgUrl: '/maps/annex/floor-3.svg',
    originalSvgUrl: '/assets/aistudio/____________________c81bbb62.svg',
    viewBox: '1090.8 -80.9 2448.9 1496.8',
    aspectRatio: 1.6361,
    description: 'المبنى الملحق: قاعات 37، 38، 39، 40، قاعة 15، معامل علم الحيوان A1, B1, A2, B2 والمعمل المركزي Central Lab'
  },
  {
    id: 'الدور 4',
    dbId: 'annex-f4',
    name: 'الدور الرابع',
    shortName: 'طابق 4',
    level: 4,
    building: 'المبنى الملحق',
    buildingId: 'bld-annex',
    hasArchitecturalSvg: true,
    svgUrl: '/maps/annex/floor-4.svg',
    originalSvgUrl: '/assets/aistudio/____________________81bb5dfa.svg',
    viewBox: '465.7 -180.7 1742.7 1023.8',
    aspectRatio: 1.7022,
    description: 'المبنى الملحق: معامل أبحاث علم الحيوان 1، 2، 3، 4، مكتبة القسم، وAnimal Room'
  },

  /* ── المبنى الرئيسي (4 أدوار: أرضي / أول / ثاني / سطح) ── */
  {
    id: 'الأرضي-الرئيسي',
    dbId: 'main-f0',
    name: 'الدور الأرضي',
    shortName: 'أرضي',
    level: 1,
    building: 'المبنى الرئيسي',
    buildingId: 'bld-main',
    hasArchitecturalSvg: true,
    svgUrl: '/maps/main/floor-ground.svg',
 svgCoordScale: 1 / 50,
    originalSvgUrl: null,
    /* viewBox بوحدات الملف (الملف مرسوم بمقياس 1:50 داخل الإطار) — FloorMapView يضرب بـsvgCoordScale مرة واحدة */
    viewBox: '21740.0 4475.0 328100.0 282765.0',
    aspectRatio: 1.1603,
    description: 'المبنى الرئيسي (الأرضي): شؤون الطلاب، وحدة الخريجات، مجلس إدارة البرامج، الإدارة القانونية، المراقب العام، البوفيه، وطرق الدور الأرضي'
  },
  {
    id: 'الأول-الرئيسي',
    dbId: 'main-f2',
    name: 'الدور الأول',
    shortName: 'طابق 1',
    level: 2,
    building: 'المبنى الرئيسي',
    buildingId: 'bld-main',
    hasArchitecturalSvg: true,
    svgUrl: '/maps/main/floor-1.svg',
 svgCoordScale: 1 / 50,
    originalSvgUrl: null,
    viewBox: '11425.0 140.0 339530.0 285940.0',
    aspectRatio: 1.1874,
    description: 'المبنى الرئيسي (الأول): المسرح، مدرج 2، المكتبة، البوفيه، أقسام النبات والكيمياء العضوية وغير العضوية والمتطورة، ومعمل أبحاث الميكروبيولوجي'
  },
  {
    id: 'الثاني-الرئيسي',
    dbId: 'main-f3',
    name: 'الدور الثاني',
    shortName: 'طابق 2',
    level: 3,
    building: 'المبنى الرئيسي',
    buildingId: 'bld-main',
    hasArchitecturalSvg: true,
    svgUrl: '/maps/main/floor-2.svg',
 svgCoordScale: 1 / 50,
    originalSvgUrl: null,
    viewBox: '17045.0 -10535.0 334565.0 274900.0',
    aspectRatio: 1.2170,
    description: 'المبنى الرئيسي (الثاني): مدرج 3، مكاتب أعضاء الهيئة المعاونة قسم الكيمياء، ومكاتب أعضاء هيئة التدريس'
  },
  {
    id: 'السطح-الرئيسي',
    dbId: null,
    name: 'السطح',
    shortName: 'السطح',
    level: 4,
    building: 'المبنى الرئيسي',
    buildingId: 'bld-main',
    hasArchitecturalSvg: true,
    svgUrl: '/maps/main/roof.svg',
 svgCoordScale: 1 / 50,
    originalSvgUrl: null,
    viewBox: '-150.0 -8495.0 365050.0 290910.0',
    aspectRatio: 1.2549,
    description: 'المبنى الرئيسي (السطح): مخطط السطح بدون قاعات مُسمّاة (صفحة المصدر بلا نصوص عربية)'
  },

  /* ── المبنى الأدبي (5 أدوار: أرضي / أول / ثاني / ثالث / رابع) ── */
  {
    id: 'الأرضي-الأدبي',
    dbId: 'lit-f0',
    name: 'الدور الأرضي',
    shortName: 'أرضي',
    level: 1,
    building: 'المبنى الأدبي',
    buildingId: 'bld-literary',
    hasArchitecturalSvg: true,
    svgUrl: '/maps/literary/floor-ground.svg',
    originalSvgUrl: null,
    viewBox: '704.5 125.9 4576.8 4030.7',
    aspectRatio: 1.1355,
    description: 'المبنى الأدبي (الأرضي): مدرجا 5 و6، طرق 1أ/1ب/1ج، صندوق التكافل الاجتماعي، وحدة القياس والتقويم التربوي، رعاية الشباب، قاعة مجلس الكلية، قاعات مناقشات، وكنترول الدراسات العليا'
  },
  {
    id: 'الأول-الأدبي',
    dbId: 'lit-f1',
    name: 'الدور الأول',
    shortName: 'طابق 1',
    level: 2,
    building: 'المبنى الأدبي',
    buildingId: 'bld-literary',
    hasArchitecturalSvg: true,
    svgUrl: '/maps/literary/floor-1.svg',
    originalSvgUrl: null,
    viewBox: '832.2 293.0 4430.9 3831.7',
    aspectRatio: 1.1564,
    description: 'المبنى الأدبي (الأول): أقسام الاجتماع والإعلام والتاريخ واللغة العربية واللغة الإنجليزية، مع المكتبات والبوفيهات وطرق 2ب/2ج'
  },
  {
    id: 'الثاني-الأدبي',
    dbId: 'lit-f2',
    name: 'الدور الثاني',
    shortName: 'طابق 2',
    level: 3,
    building: 'المبنى الأدبي',
    buildingId: 'bld-literary',
    hasArchitecturalSvg: true,
    svgUrl: '/maps/literary/floor-2.svg',
    originalSvgUrl: null,
    viewBox: '1274.4 98.3 4450.0 4042.3',
    aspectRatio: 1.1009,
    description: 'المبنى الأدبي (الثاني): أقسام المناهج وطرق التدريس واللغة الفرنسية وعلم النفس والفلسفة، مع مدرجي 7 و8 وطرق 3ب'
  },
  {
    id: 'الثالث-الأدبي',
    dbId: 'lit-f3',
    name: 'الدور الثالث',
    shortName: 'طابق 3',
    level: 4,
    building: 'المبنى الأدبي',
    buildingId: 'bld-literary',
    hasArchitecturalSvg: true,
    svgUrl: '/maps/literary/floor-3.svg',
    originalSvgUrl: null,
    viewBox: '1272.0 55.0 4502.0 3931.8',
    aspectRatio: 1.1450,
    description: 'المبنى الأدبي (الثالث): أقسام الجغرافيا وأصول التربية، مع قاعات 50-53 و59 و60، ومعمل الجغرافيا والمرسم والمصلي'
  },
  {
    id: 'الرابع-الأدبي',
    dbId: 'lit-f4',
    name: 'الدور الرابع',
    shortName: 'طابق 4',
    level: 5,
    building: 'المبنى الأدبي',
    buildingId: 'bld-literary',
    hasArchitecturalSvg: true,
    svgUrl: '/maps/literary/floor-4.svg',
    originalSvgUrl: null,
    viewBox: '357.2 55.1 4483.1 4104.5',
    aspectRatio: 1.0923,
    description: 'المبنى الأدبي (الرابع): وحدة IT ومعامل ICDL والتنسيق الإلكتروني، الكنترولات (أولى-رابعة أدبي وتربوي والساعات المعتمدة)، معمل التدريس المصغر، وحجرة 63'
  },

  /* ── مبنى مجمع المعامل (4 أدوار: أرضي / أول / ثاني / ثالث) ── */
  {
    id: 'الأرضي-المعامل',
    dbId: 'lab-f0',
    name: 'الدور الأرضي',
    shortName: 'أرضي',
    level: 1,
    building: 'مبنى مجمع المعامل',
    buildingId: 'bld-labs',
    hasArchitecturalSvg: true,
    svgUrl: '/maps/labs/floor-ground.svg',
    originalSvgUrl: null,
    viewBox: '-110.9 184.2 3147.4 1568.1',
    aspectRatio: 2.0072,
    description: 'مجمع المعامل (الأرضي): معامل أ/ب/ج قسم اللغة الإنجليزية، معمل كيمياء الأسمنت، معمل أبحاث الفيزياء، المكتبة، والمخازن وسلم البدروم'
  },
  {
    id: 'الأول-المعامل',
    dbId: 'lab-f1',
    name: 'الدور الأول',
    shortName: 'طابق 1',
    level: 2,
    building: 'مبنى مجمع المعامل',
    buildingId: 'bld-labs',
    hasArchitecturalSvg: true,
    svgUrl: '/maps/labs/floor-1.svg',
    originalSvgUrl: null,
    viewBox: '341.8 372.9 3299.7 1687.1',
    aspectRatio: 1.9559,
    description: 'مجمع المعامل (الأول): معامل السنة الثانية والرابعة كيمياء عضوية، حجرات تحضير الكيماويات، ومعامل أبحاث وحجرات أعضاء هيئة التدريس قسم الكيمياء'
  },
  {
    id: 'الثاني-المعامل',
    dbId: 'lab-f2',
    name: 'الدور الثاني',
    shortName: 'طابق 2',
    level: 3,
    building: 'مبنى مجمع المعامل',
    buildingId: 'bld-labs',
    hasArchitecturalSvg: true,
    svgUrl: '/maps/labs/floor-2.svg',
    originalSvgUrl: null,
    viewBox: '472.7 267.8 3769.4 1938.8',
    aspectRatio: 1.9442,
    description: 'مجمع المعامل (الثاني): مكتبة ومعامل قسم تكنولوجيا التعليم والمعلومات، معامل قسم علم النفس، ومعمل التطبيقات الرقمية في علم النفس وأدوات القياس النفسي'
  },
  {
    id: 'الثالث-المعامل',
    dbId: 'lab-f3',
    name: 'الدور الثالث',
    shortName: 'طابق 3',
    level: 4,
    building: 'مبنى مجمع المعامل',
    buildingId: 'bld-labs',
    hasArchitecturalSvg: true,
    svgUrl: '/maps/labs/floor-3.svg',
    originalSvgUrl: null,
    viewBox: '474.9 96.3 3714.1 1770.9',
    aspectRatio: 2.0973,
    description: 'مجمع المعامل (الثالث): معامل التطوير والرياضيات وأبحاث الفيزياء الحيوية والنووية والفيزياء الكهربائية والإلكترونيات، معمل الحاسب الآلي، معشبة قسم النبات، وحجرة معيدات الرياضيات'
  },

  /* ── مبنى المدينة (3 أدوار: أول / ثاني / ثالث — لا يوجد أرضي) ── */
  {
    id: 'الأول-المدينة',
    dbId: 'city-f1',
    name: 'الدور الأول',
    shortName: 'طابق 1',
    level: 1,
    building: 'مبنى المدينة',
    buildingId: 'bld-city',
    hasArchitecturalSvg: true,
    svgUrl: '/maps/city/floor-1.svg',
    originalSvgUrl: null,
    viewBox: '212.5 159.0 1389.0 688.9',
    aspectRatio: 2.0163,
    description: 'مبنى المدينة (الأول): حجرة 64، حجرة 65، حجرة 66 (لا يوجد دور أرضي في مصادر المخططات)'
  },
  {
    id: 'الثاني-المدينة',
    dbId: 'city-f2',
    name: 'الدور الثاني',
    shortName: 'طابق 2',
    level: 2,
    building: 'مبنى المدينة',
    buildingId: 'bld-city',
    hasArchitecturalSvg: true,
    svgUrl: '/maps/city/floor-2.svg',
    originalSvgUrl: null,
    viewBox: '211.0 158.0 1395.6 686.2',
    aspectRatio: 2.0337,
    description: 'مبنى المدينة (الثاني): حجرة 67، حجرة 68، حجرة 69'
  },
  {
    id: 'الثالث-المدينة',
    dbId: 'city-f3',
    name: 'الدور الثالث',
    shortName: 'طابق 3',
    level: 3,
    building: 'مبنى المدينة',
    buildingId: 'bld-city',
    hasArchitecturalSvg: true,
    svgUrl: '/maps/city/floor-3.svg',
    originalSvgUrl: null,
    viewBox: '207.0 171.6 1405.6 677.7',
    aspectRatio: 2.0741,
    description: 'مبنى المدينة (الثالث): حجرة 70، حجرة 71، حجرة 72'
  }
];
