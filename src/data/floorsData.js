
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
    hasArchitecturalSvg: true,
    svgUrl: '/maps/annex/floor-1.svg',
    originalSvgUrl: '/assets/aistudio/___________________e022ea13.svg',
    viewBox: '24.3 -39.5 3598.6 1760.8',
    aspectRatio: 2.0437,
    description: 'المبنى الملحق: مدرج 4، معامل الوراثة (1, 2, 3)، تكنولوجيا التعليم (A, B)، اللغات، كيمياء النسيج، ووحدة التعليم الإلكتروني'
  },
  {
    id: 'الدور 2',
    dbId: 'annex-f2',
    name: 'الدور الثاني',
    shortName: 'طابق 2',
    level: 2,
    building: 'المبنى الملحق',
    hasArchitecturalSvg: true,
    svgUrl: '/maps/annex/floor-2.svg',
    originalSvgUrl: '/assets/aistudio/____________________796e75ac.svg',
    viewBox: '143.7 -126.9 3520.9 1550.0',
    aspectRatio: 2.2715,
    description: 'المبنى الملحق: قاعات 33، 34، 35، 36، معامل الكيمياء الحيوية 1 و 2، مركز سعد شهاب للكمبيوتر، وقسم تربية طفل'
  },
  {
    id: 'الدور 3',
    dbId: 'annex-f3',
    name: 'الدور الثالث',
    shortName: 'طابق 3',
    level: 3,
    building: 'المبنى الملحق',
    hasArchitecturalSvg: true,
    svgUrl: '/maps/annex/floor-3.svg',
    originalSvgUrl: '/assets/aistudio/____________________c81bbb62.svg',
    viewBox: '143.5 -73.0 3526.8 1520.9',
    aspectRatio: 2.3190,
    description: 'المبنى الملحق: قاعات 37، 38، 39، 40، قاعة 15، معامل علم الحيوان A1, B1, A2, B2 والمعمل المركزي Central Lab'
  },
  {
    id: 'الدور 4',
    dbId: 'annex-f4',
    name: 'الدور الرابع',
    shortName: 'طابق 4',
    level: 4,
    building: 'المبنى الملحق',
    hasArchitecturalSvg: true,
    svgUrl: '/maps/annex/floor-4.svg',
    originalSvgUrl: '/assets/aistudio/____________________81bb5dfa.svg',
    viewBox: '480.9 -123.6 1808.8 1505.7',
    aspectRatio: 1.2013,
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
    hasArchitecturalSvg: true,
    svgUrl: '/maps/main/floor-ground.svg',
 svgCoordScale: 1 / 50,
    originalSvgUrl: null,
    viewBox: '8.8 124.9 7258.1 5823.0',
    aspectRatio: 1.2465,
    description: 'المبنى الرئيسي (الأرضي): شؤون الطلاب، وحدة الخريجات، مجلس إدارة البرامج، الإدارة القانونية، المراقب العام، البوفيه، وطرق الدور الأرضي'
  },
  {
    id: 'الأول-الرئيسي',
    dbId: 'main-f2',
    name: 'الدور الأول',
    shortName: 'طابق 1',
    level: 2,
    building: 'المبنى الرئيسي',
    hasArchitecturalSvg: true,
    svgUrl: '/maps/main/floor-1.svg',
 svgCoordScale: 1 / 50,
    originalSvgUrl: null,
    viewBox: '-15.4 65.0 7302.6 5858.7',
    aspectRatio: 1.2465,
    description: 'المبنى الرئيسي (الأول): المسرح، مدرج 2، المكتبة، البوفيه، أقسام النبات والكيمياء العضوية وغير العضوية والمتطورة، ومعمل أبحاث الميكروبيولوجي'
  },
  {
    id: 'الثاني-الرئيسي',
    dbId: 'main-f3',
    name: 'الدور الثاني',
    shortName: 'طابق 2',
    level: 3,
    building: 'المبنى الرئيسي',
    hasArchitecturalSvg: true,
    svgUrl: '/maps/main/floor-2.svg',
 svgCoordScale: 1 / 50,
    originalSvgUrl: null,
    viewBox: '12.7 -159.1 7269.6 5793.1',
    aspectRatio: 1.2549,
    description: 'المبنى الرئيسي (الثاني): مدرج 3، مكاتب أعضاء الهيئة المعاونة قسم الكيمياء، ومكاتب أعضاء هيئة التدريس'
  },
  {
    id: 'السطح-الرئيسي',
    dbId: null,
    name: 'السطح',
    shortName: 'السطح',
    level: 4,
    building: 'المبنى الرئيسي',
    hasArchitecturalSvg: true,
    svgUrl: '/maps/main/roof.svg',
 svgCoordScale: 1 / 50,
    originalSvgUrl: null,
    viewBox: '-3.0 -169.9 7301.0 5818.2',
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
    hasArchitecturalSvg: true,
    svgUrl: '/maps/literary/floor-ground.svg',
    originalSvgUrl: null,
    viewBox: '182.7 31.8 5087.6 4100.8',
    aspectRatio: 1.2406,
    description: 'المبنى الأدبي (الأرضي): مدرجا 5 و6، طرق 1أ/1ب/1ج، صندوق التكافل الاجتماعي، وحدة القياس والتقويم التربوي، رعاية الشباب، قاعة مجلس الكلية، قاعات مناقشات، وكنترول الدراسات العليا'
  },
  {
    id: 'الأول-الأدبي',
    dbId: 'lit-f1',
    name: 'الدور الأول',
    shortName: 'طابق 1',
    level: 2,
    building: 'المبنى الأدبي',
    hasArchitecturalSvg: true,
    svgUrl: '/maps/literary/floor-1.svg',
    originalSvgUrl: null,
    viewBox: '197.5 317.3 5064.4 3782.3',
    aspectRatio: 1.3390,
    description: 'المبنى الأدبي (الأول): أقسام الاجتماع والإعلام والتاريخ واللغة العربية واللغة الإنجليزية، مع المكتبات والبوفيهات وطرق 2ب/2ج'
  },
  {
    id: 'الثاني-الأدبي',
    dbId: 'lit-f2',
    name: 'الدور الثاني',
    shortName: 'طابق 2',
    level: 3,
    building: 'المبنى الأدبي',
    hasArchitecturalSvg: true,
    svgUrl: '/maps/literary/floor-2.svg',
    originalSvgUrl: null,
    viewBox: '649.0 148.5 5064.4 3954.4',
    aspectRatio: 1.2807,
    description: 'المبنى الأدبي (الثاني): أقسام المناهج وطرق التدريس واللغة الفرنسية وعلم النفس والفلسفة، مع مدرجي 7 و8 وطرق 3ب'
  },
  {
    id: 'الثالث-الأدبي',
    dbId: 'lit-f3',
    name: 'الدور الثالث',
    shortName: 'طابق 3',
    level: 4,
    building: 'المبنى الأدبي',
    hasArchitecturalSvg: true,
    svgUrl: '/maps/literary/floor-3.svg',
    originalSvgUrl: null,
    viewBox: '639.4 88.6 5123.5 3863.4',
    aspectRatio: 1.3262,
    description: 'المبنى الأدبي (الثالث): أقسام الجغرافيا وأصول التربية، مع قاعات 50-53 و59 و60، ومعمل الجغرافيا والمرسم والمصلي'
  },
  {
    id: 'الرابع-الأدبي',
    dbId: 'lit-f4',
    name: 'الدور الرابع',
    shortName: 'طابق 4',
    level: 5,
    building: 'المبنى الأدبي',
    hasArchitecturalSvg: true,
    svgUrl: '/maps/literary/floor-4.svg',
    originalSvgUrl: null,
    viewBox: '387.1 106.1 4417.2 4015.2',
    aspectRatio: 1.1001,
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
    hasArchitecturalSvg: true,
    svgUrl: '/maps/labs/floor-ground.svg',
    originalSvgUrl: null,
    viewBox: '-114.4 101.0 3138.8 1708.5',
    aspectRatio: 1.8372,
    description: 'مجمع المعامل (الأرضي): معامل أ/ب/ج قسم اللغة الإنجليزية، معمل كيمياء الأسمنت، معمل أبحاث الفيزياء، المكتبة، والمخازن وسلم البدروم'
  },
  {
    id: 'الأول-المعامل',
    dbId: 'lab-f1',
    name: 'الدور الأول',
    shortName: 'طابق 1',
    level: 2,
    building: 'مبنى مجمع المعامل',
    hasArchitecturalSvg: true,
    svgUrl: '/maps/labs/floor-1.svg',
    originalSvgUrl: null,
    viewBox: '243.9 307.5 3403.1 1769.6',
    aspectRatio: 1.9231,
    description: 'مجمع المعامل (الأول): معامل السنة الثانية والرابعة كيمياء عضوية، حجرات تحضير الكيماويات، ومعامل أبحاث وحجرات أعضاء هيئة التدريس قسم الكيمياء'
  },
  {
    id: 'الثاني-المعامل',
    dbId: 'lab-f2',
    name: 'الدور الثاني',
    shortName: 'طابق 2',
    level: 3,
    building: 'مبنى مجمع المعامل',
    hasArchitecturalSvg: true,
    svgUrl: '/maps/labs/floor-2.svg',
    originalSvgUrl: null,
    viewBox: '384.3 175.6 3855.4 2048.1',
    aspectRatio: 1.8824,
    description: 'مجمع المعامل (الثاني): مكتبة ومعامل قسم تكنولوجيا التعليم والمعلومات، معامل قسم علم النفس، ومعمل التطبيقات الرقمية في علم النفس وأدوات القياس النفسي'
  },
  {
    id: 'الثالث-المعامل',
    dbId: 'lab-f3',
    name: 'الدور الثالث',
    shortName: 'طابق 3',
    level: 4,
    building: 'مبنى مجمع المعامل',
    hasArchitecturalSvg: true,
    svgUrl: '/maps/labs/floor-3.svg',
    originalSvgUrl: null,
    viewBox: '365.1 -53.7 3790.2 1941.4',
    aspectRatio: 1.9523,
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
    hasArchitecturalSvg: true,
    svgUrl: '/maps/city/floor-1.svg',
    originalSvgUrl: null,
    viewBox: '221.2 132.2 1371.7 722.3',
    aspectRatio: 1.8991,
    description: 'مبنى المدينة (الأول): حجرة 64، حجرة 65، حجرة 66 (لا يوجد دور أرضي في مصادر المخططات)'
  },
  {
    id: 'الثاني-المدينة',
    dbId: 'city-f2',
    name: 'الدور الثاني',
    shortName: 'طابق 2',
    level: 2,
    building: 'مبنى المدينة',
    hasArchitecturalSvg: true,
    svgUrl: '/maps/city/floor-2.svg',
    originalSvgUrl: null,
    viewBox: '219.8 131.4 1378.2 719.4',
    aspectRatio: 1.9158,
    description: 'مبنى المدينة (الثاني): حجرة 67، حجرة 68، حجرة 69'
  },
  {
    id: 'الثالث-المدينة',
    dbId: 'city-f3',
    name: 'الدور الثالث',
    shortName: 'طابق 3',
    level: 3,
    building: 'مبنى المدينة',
    hasArchitecturalSvg: true,
    svgUrl: '/maps/city/floor-3.svg',
    originalSvgUrl: null,
    viewBox: '215.8 145.3 1388.0 709.9',
    aspectRatio: 1.9553,
    description: 'مبنى المدينة (الثالث): حجرة 70، حجرة 71، حجرة 72'
  }
];
