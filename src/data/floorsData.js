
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
    viewBox: '0 0 3646 1850',
    aspectRatio: 3646 / 1850,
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
    viewBox: '0 0 3646 1390',
    aspectRatio: 3646 / 1390,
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
    viewBox: '0 0 3646 1390',
    aspectRatio: 3646 / 1390,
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
    viewBox: '0 0 3047 1388',
    aspectRatio: 3047 / 1388,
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
    viewBox: '0 0 363600 299000',
    aspectRatio: 363600 / 299000,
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
    viewBox: '0 0 363601 299001',
    aspectRatio: 363601 / 299001,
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
    viewBox: '0 0 363600 276001',
    aspectRatio: 363600 / 276001,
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
    viewBox: '0 0 363600 276001',
    aspectRatio: 363600 / 276001,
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
    viewBox: '0 0 5454 4140',
    aspectRatio: 5454 / 4140,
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
    viewBox: '0 0 5454 4140',
    aspectRatio: 5454 / 4140,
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
    viewBox: '0 0 6363 4140',
    aspectRatio: 6363 / 4140,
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
    viewBox: '0 0 6363 4140',
    aspectRatio: 6363 / 4140,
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
    viewBox: '0 0 5454 4140',
    aspectRatio: 5454 / 4140,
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
    viewBox: '0 0 3636 1840',
    aspectRatio: 3636 / 1840,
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
    viewBox: '0 0 3636 2300',
    aspectRatio: 3636 / 2300,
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
    viewBox: '0 0 4545 2300',
    aspectRatio: 4545 / 2300,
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
    viewBox: '0 0 4545 1840',
    aspectRatio: 4545 / 1840,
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
    viewBox: '0 0 1818 920',
    aspectRatio: 1818 / 920,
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
    viewBox: '0 0 1818 920',
    aspectRatio: 1818 / 920,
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
    viewBox: '0 0 1818 920',
    aspectRatio: 1818 / 920,
    description: 'مبنى المدينة (الثالث): حجرة 70، حجرة 71، حجرة 72'
  }
];
