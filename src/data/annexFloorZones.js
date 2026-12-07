/**
 * سجل المناطق التفاعلية المعمارية للمبنى الملحق (Annex Building) – الطوابق 1 إلى 4
 * تم تدقيق الإحداثيات وضبطها بدقة 100% مطابقة لتقاطعات الجدران الهندسية الفعلية بملفات CAD SVG الأصلية
 * أنظمة الإحداثيات المرجعية المعتمدة:
 * - الدور 1: viewBox="0 0 3646 1850"
 * - الدور 2: viewBox="0 0 3646 1390"
 * - الدور 3: viewBox="0 0 3646 1390"
 * - الدور 4: viewBox="0 0 3047 1388"
 */

export const ANNEX_FLOOR_1_ZONES = [
  {
    "id": "bld-annex-f1-modaraj-4",
    "isInteractive": true,
    "accessibleToStudents": true,
    "legacyId": "modaraj-4",
    "name": "مدرج 4",
    "type": "lecture_hall",
    "category": "hall",
    "wing": "east",
    "floorId": "annex-f1",
    "floorNameAr": "الدور 1",
    "points": "3052.5,834.3 3489.6,834.3 3489.6,1056.2 3052.5,1056.2",
    "verificationStatus": "verified",
    "wallExtractionMethod": "cad_inner_wall_intersection",
    "description": "مدرج محاضرات رئيسي بالجناح الشرقي يفتح بمدخلين مزدوجين محددين هندسياً",
    "bounds": {
      "x": 3052.5,
      "y": 834.3,
      "width": 437.1,
      "height": 221.9
    },
    "center": {
      "x": 3271.1,
      "y": 945.3
    }
  },
  {
    "id": "bld-annex-f1-lab-textile",
    "isInteractive": true,
    "accessibleToStudents": true,
    "legacyId": "lab-textile",
    "name": "معمل كيمياء نسيج وتجهيز وصباغة",
    "type": "lab",
    "category": "lab",
    "wing": "east",
    "floorId": "annex-f1",
    "floorNameAr": "الدور 1",
    "points": "3292.5,1071.3 3489.6,1071.3 3489.6,1224.8 3292.5,1224.8",
    "verificationStatus": "verified",
    "wallExtractionMethod": "cad_inner_wall_intersection",
    "description": "معمل كيمياء تطبيقية يقع أسفل مدرج 4 يحده الجدار الغربي shape92 والشرقي shape3",
    "bounds": {
      "x": 3292.5,
      "y": 1071.3,
      "width": 197.1,
      "height": 153.5
    },
    "center": {
      "x": 3391.1,
      "y": 1148.1
    }
  },
  {
    "id": "bld-annex-f1-lab-tech-b",
    "isInteractive": true,
    "accessibleToStudents": true,
    "legacyId": "lab-tech-b",
    "name": "معمل تكنولوجيا تربية أساسي (B)",
    "type": "lab",
    "category": "lab",
    "wing": "south",
    "floorId": "annex-f1",
    "floorNameAr": "الدور 1",
    "points": "1245.4,1223.7 1575.0,1223.7 1575.0,1559.1 1245.4,1559.1",
    "verificationStatus": "verified",
    "wallExtractionMethod": "cad_inner_wall_intersection",
    "description": "معمل تدريسي وتطبيقي للوسائط التعليمية يحده جدار shape109 وجدار shape110",
    "bounds": {
      "x": 1245.4,
      "y": 1223.7,
      "width": 329.6,
      "height": 335.4
    },
    "center": {
      "x": 1410.2,
      "y": 1391.4
    }
  },
  {
    "id": "bld-annex-f1-lab-tech-a",
    "isInteractive": true,
    "accessibleToStudents": true,
    "legacyId": "lab-tech-a",
    "name": "معمل تكنولوجيا تربية أساسي (A)",
    "type": "lab",
    "category": "lab",
    "wing": "south",
    "floorId": "annex-f1",
    "floorNameAr": "الدور 1",
    "points": "1590.1,1223.7 1913.3,1223.7 1913.3,1559.1 1590.1,1559.1",
    "verificationStatus": "verified",
    "wallExtractionMethod": "cad_inner_wall_intersection",
    "description": "معمل تدريسي وتطبيقي للوسائط التعليمية يحده جدار shape110 وجدار shape107",
    "bounds": {
      "x": 1590.1,
      "y": 1223.7,
      "width": 323.2,
      "height": 335.4
    },
    "center": {
      "x": 1751.7,
      "y": 1391.4
    }
  },
  {
    "id": "bld-annex-f1-lab-english",
    "isInteractive": true,
    "accessibleToStudents": true,
    "legacyId": "lab-english",
    "name": "معمل أقسام لغة إنجليزية",
    "type": "lab",
    "category": "lab",
    "wing": "south",
    "floorId": "annex-f1",
    "floorNameAr": "الدور 1",
    "points": "1928.4,1223.7 2260.9,1223.7 2260.9,1559.1 1928.4,1559.1",
    "verificationStatus": "verified",
    "wallExtractionMethod": "cad_inner_wall_intersection",
    "description": "معمل صوتيات ولغات يحده جدار shape107 وجدار shape103",
    "bounds": {
      "x": 1928.4,
      "y": 1223.7,
      "width": 332.5,
      "height": 335.4
    },
    "center": {
      "x": 2094.7,
      "y": 1391.4
    }
  },
  {
    "id": "bld-annex-f1-unit-elearning",
    "isInteractive": true,
    "accessibleToStudents": true,
    "legacyId": "unit-elearning",
    "name": "وحدة التعليم الإلكتروني",
    "type": "facility",
    "category": "facility",
    "wing": "south",
    "floorId": "annex-f1",
    "floorNameAr": "الدور 1",
    "points": "2276.0,1223.7 2460.9,1223.7 2460.9,1559.1 2276.0,1559.1",
    "verificationStatus": "verified",
    "wallExtractionMethod": "cad_inner_wall_intersection",
    "description": "وحدة التعليم الإلكتروني والإنتاج الرقمي يحدها جدار shape103 وجدار shape101",
    "bounds": {
      "x": 2276,
      "y": 1223.7,
      "width": 184.9,
      "height": 335.4
    },
    "center": {
      "x": 2368.5,
      "y": 1391.4
    }
  },
  {
    "id": "bld-annex-f1-offices-staff",
    "isInteractive": false,
    "accessibleToStudents": false,
    "legacyId": "offices-staff",
    "name": "مكاتب الهيئة المعاونة (اقتصاد منزلي وتغذية)",
    "type": "office",
    "category": "facility",
    "wing": "south",
    "floorId": "annex-f1",
    "floorNameAr": "الدور 1",
    "points": "2476.0,1223.7 2705.8,1223.7 2705.8,1559.1 2476.0,1559.1",
    "verificationStatus": "verified",
    "wallExtractionMethod": "cad_inner_wall_intersection",
    "description": "مكاتب الهيئة المعاونة لقسمي الاقتصاد المنزلي والكيمياء الحيوية",
    "bounds": {
      "x": 2476,
      "y": 1223.7,
      "width": 229.8,
      "height": 335.4
    },
    "center": {
      "x": 2590.9,
      "y": 1391.4
    }
  },
  {
    "id": "bld-annex-f1-dept-home-econ",
    "isInteractive": false,
    "accessibleToStudents": false,
    "legacyId": "dept-home-econ",
    "name": "قسم اقتصاد منزلي",
    "type": "admin",
    "category": "facility",
    "wing": "south-east",
    "floorId": "annex-f1",
    "floorNameAr": "الدور 1",
    "points": "2721.5,1071.3 3037.3,1071.3 3037.3,1208.8 2721.5,1208.8",
    "verificationStatus": "verified",
    "wallExtractionMethod": "cad_inner_wall_intersection",
    "description": "مقر قسم الاقتصاد المنزلي بين الجدار الغربي shape7 والجدار الشرقي shape170 وجدار الممر shape100",
    "bounds": {
      "x": 2721.5,
      "y": 1071.3,
      "width": 315.8,
      "height": 137.5
    },
    "center": {
      "x": 2879.4,
      "y": 1140.1
    }
  },
  {
    "id": "bld-annex-f1-lab-genetics-3",
    "isInteractive": true,
    "accessibleToStudents": true,
    "legacyId": "lab-genetics-3",
    "name": "معامل وراثة LAB 3 (Cytogenetics)",
    "type": "lab",
    "category": "lab",
    "wing": "west",
    "floorId": "annex-f1",
    "floorNameAr": "الدور 1",
    "points": "157.6,1031.1 381.7,1031.1 381.7,1559.1 157.6,1559.1",
    "verificationStatus": "verified",
    "wallExtractionMethod": "cad_inner_wall_intersection",
    "description": "معمل الوراثة الخلوية Cytogenetics بالجناح الغربي بين الجدار الخارجي shape6 وفاصل shape160",
    "bounds": {
      "x": 157.6,
      "y": 1031.1,
      "width": 224.1,
      "height": 528
    },
    "center": {
      "x": 269.7,
      "y": 1295.1
    }
  },
  {
    "id": "bld-annex-f1-lab-genetics-2",
    "isInteractive": true,
    "accessibleToStudents": true,
    "legacyId": "lab-genetics-2",
    "name": "معامل وراثة LAB 2 (Molecular Biology)",
    "type": "lab",
    "category": "lab",
    "wing": "west",
    "floorId": "annex-f1",
    "floorNameAr": "الدور 1",
    "points": "396.8,1031.1 616.4,1031.1 616.4,1559.1 396.8,1559.1",
    "verificationStatus": "verified",
    "wallExtractionMethod": "cad_inner_wall_intersection",
    "description": "معمل بيولوجيا جزيئية بين فاصل shape160 وفاصل shape159",
    "bounds": {
      "x": 396.8,
      "y": 1031.1,
      "width": 219.6,
      "height": 528
    },
    "center": {
      "x": 506.6,
      "y": 1295.1
    }
  },
  {
    "id": "bld-annex-f1-lab-genetics-1",
    "isInteractive": true,
    "accessibleToStudents": true,
    "legacyId": "lab-genetics-1",
    "name": "معامل وراثة LAB 1 (Culture)",
    "type": "lab",
    "category": "lab",
    "wing": "west",
    "floorId": "annex-f1",
    "floorNameAr": "الدور 1",
    "points": "631.5,1031.1 833.5,1031.1 833.5,1559.1 631.5,1559.1",
    "verificationStatus": "verified",
    "wallExtractionMethod": "cad_inner_wall_intersection",
    "description": "معمل زراعة أنسجة بالجناح الغربي بين فاصل shape159 وفاصل shape114",
    "bounds": {
      "x": 631.5,
      "y": 1031.1,
      "width": 202,
      "height": 528
    },
    "center": {
      "x": 732.5,
      "y": 1295.1
    }
  },
  {
    "id": "bld-annex-f1-office-museum",
    "isInteractive": false,
    "accessibleToStudents": false,
    "legacyId": "office-museum",
    "name": "حجرة هيئة معاونة تربية طفل (متحف)",
    "type": "facility",
    "category": "facility",
    "wing": "north",
    "floorId": "annex-f1",
    "floorNameAr": "الدور 1",
    "points": "2479.3,291.9 2706.8,291.9 2706.8,442.1 2479.3,442.1",
    "verificationStatus": "verified",
    "wallExtractionMethod": "cad_inner_wall_intersection",
    "description": "حجرة الهيئة المعاونة ومتحف الطفل بالجناح الشمالي بين جدار shape34 وجدار shape173",
    "bounds": {
      "x": 2479.3,
      "y": 291.9,
      "width": 227.5,
      "height": 150.2
    },
    "center": {
      "x": 2593.1,
      "y": 367.0
    }
  },
  {
    "id": "bld-annex-f1-wc-west",
    "isInteractive": true,
    "accessibleToStudents": true,
    "legacyId": "wc-f1-w",
    "name": "دورات مياه الجناح الغربي (الدور 1)",
    "type": "service",
    "category": "facility",
    "wing": "west",
    "floorId": "annex-f1",
    "floorNameAr": "الدور 1",
    "points": "848.6,1031.1 974.7,1031.1 974.7,1282.8 848.6,1282.8",
    "verificationStatus": "verified",
    "wallExtractionMethod": "cad_inner_wall_intersection",
    "description": "دورات مياه الطلاب بالجناح الغربي بالدور الأول أعلى غرفة الكهرباء",
    "bounds": {
      "x": 848.6,
      "y": 1031.1,
      "width": 126.1,
      "height": 251.7
    },
    "center": {
      "x": 911.7,
      "y": 1157.0
    }
  },
  {
    "id": "bld-annex-f1-lab-biochem-3a",
    "isInteractive": true,
    "accessibleToStudents": true,
    "legacyId": "lab-biochem-3a",
    "name": "معمل كيمياء حيوية 3 (شمالي)",
    "type": "lab",
    "category": "lab",
    "wing": "north",
    "floorId": "annex-f1",
    "floorNameAr": "الدور 1",
    "points": "1804.2,291.9 2175.7,291.9 2175.7,442.1 1804.2,442.1",
    "verificationStatus": "verified",
    "wallExtractionMethod": "cad_inner_wall_intersection",
    "description": "الجزء الشمالي الواسع من معمل كيمياء حيوية 3 بين جدار shape50 وجدار shape33",
    "bounds": {
      "x": 1804.2,
      "y": 291.9,
      "width": 371.5,
      "height": 150.2
    },
    "center": {
      "x": 1990,
      "y": 367
    }
  },
  {
    "id": "bld-annex-f1-lab-biochem-3b",
    "isInteractive": true,
    "accessibleToStudents": true,
    "legacyId": "lab-biochem-3b",
    "name": "معمل كيمياء حيوية 3 (غربي)",
    "type": "lab",
    "category": "lab",
    "wing": "north-west",
    "floorId": "annex-f1",
    "floorNameAr": "الدور 1",
    "points": "1804.2,442.1 1948.0,442.1 1948.0,687.4 1804.2,687.4",
    "verificationStatus": "verified",
    "wallExtractionMethod": "cad_inner_wall_intersection",
    "description": "الامتداد الغربي لمعمل كيمياء حيوية 3 بين جدار shape1 وفاصل shape177 وجدار shape2",
    "bounds": {
      "x": 1804.2,
      "y": 442.1,
      "width": 143.8,
      "height": 245.3
    },
    "center": {
      "x": 1876.1,
      "y": 564.8
    }
  },
  {
    "id": "bld-annex-f1-dept-biochem",
    "isInteractive": false,
    "accessibleToStudents": false,
    "legacyId": "dept-biochem",
    "name": "قسم كيمياء حيوية وتغذية",
    "type": "admin",
    "category": "facility",
    "wing": "north-east",
    "floorId": "annex-f1",
    "floorNameAr": "الدور 1",
    "points": "2721.9,291.9 3037.3,291.9 3037.3,442.1 2721.9,442.1",
    "verificationStatus": "verified",
    "wallExtractionMethod": "cad_inner_wall_intersection",
    "description": "قسم الكيمياء الحيوية والتغذية بالجناح الشمالي الشرقي بين جدار shape173 وجدار shape170",
    "bounds": {
      "x": 2721.9,
      "y": 291.9,
      "width": 315.4,
      "height": 150.2
    },
    "center": {
      "x": 2879.6,
      "y": 367
    }
  },
  {
    "id": "bld-annex-f1-entrance-main",
    "isInteractive": true,
    "accessibleToStudents": true,
    "legacyId": "entrance-main",
    "name": "المدخل الجنوبي الرئيسي (بوابة الملحق)",
    "type": "entrance",
    "category": "facility",
    "wing": "south",
    "floorId": "annex-f1",
    "floorNameAr": "الدور 1",
    "points": "2839.8,1430.0 3016.0,1430.0 3016.0,1570.0 2839.8,1570.0",
    "verificationStatus": "verified",
    "wallExtractionMethod": "cad_main_entrance_double_door",
    "description": "المدخل الجنوبي الرئيسي المعتمد لمبنى الملحق المحدد بفتحة الباب المزدوج shape275 بعرض 176 وحدة رسم، يربط الفناء الخارجي ببهو المبنى",
    "bounds": {
      "x": 2839.8,
      "y": 1430.0,
      "width": 176.2,
      "height": 140.0
    },
    "center": {
      "x": 2927.9,
      "y": 1500.0
    }
  },
  {
    "id": "bld-annex-f1-stair-se",
    "isInteractive": true,
    "accessibleToStudents": true,
    "legacyId": "stair-se",
    "name": "السلم الجنوبي الشرقي",
    "type": "stairs",
    "category": "vertical_link",
    "wing": "east",
    "floorId": "annex-f1",
    "floorNameAr": "الدور 1",
    "points": "3139.2,1239.9 3489.6,1239.9 3489.6,1559.1 3139.2,1559.1",
    "verificationStatus": "verified",
    "wallExtractionMethod": "cad_stair_cage_enclosure",
    "description": "السلم الرئيسي بالجناح الشرقي، يربط الطوابق 1 إلى 4",
    "bounds": {
      "x": 3139.2,
      "y": 1239.9,
      "width": 350.4,
      "height": 319.2
    },
    "center": {
      "x": 3314.4,
      "y": 1399.5
    }
  },
  {
    "id": "bld-annex-f1-stair-ne",
    "isInteractive": true,
    "accessibleToStudents": true,
    "legacyId": "stair-ne",
    "name": "السلم الشمالي الشرقي",
    "type": "stairs",
    "category": "vertical_link",
    "wing": "east",
    "floorId": "annex-f1",
    "floorNameAr": "الدور 1",
    "points": "3286.7,291.9 3489.6,291.9 3489.6,442.6 3286.7,442.6",
    "verificationStatus": "verified",
    "wallExtractionMethod": "cad_stair_cage_enclosure",
    "description": "سلم أقصى الشمال الشرقي يربط الطوابق 1 و 2 و 3",
    "bounds": {
      "x": 3286.7,
      "y": 291.9,
      "width": 202.9,
      "height": 150.7
    },
    "center": {
      "x": 3388.2,
      "y": 367.3
    }
  },
  {
    "id": "bld-annex-f1-stair-west",
    "isInteractive": true,
    "accessibleToStudents": true,
    "legacyId": "stair-west",
    "name": "السلم الغربي",
    "type": "stairs",
    "category": "vertical_link",
    "wing": "west",
    "floorId": "annex-f1",
    "floorNameAr": "الدور 1",
    "points": "1059.5,1293.4 1224.8,1293.4 1224.8,1559.1 1059.5,1559.1",
    "verificationStatus": "verified",
    "wallExtractionMethod": "cad_stair_cage_enclosure",
    "description": "سلم الجناح الغربي بجوار معامل الوراثة ومعمل تكنولوجيا B يربط الطوابق 1 و 2 و 3",
    "bounds": {
      "x": 1059.5,
      "y": 1293.4,
      "width": 165.3,
      "height": 265.7
    },
    "center": {
      "x": 1142.1,
      "y": 1426.3
    }
  },
  {
    "id": "bld-annex-f1-service-electric",
    "isInteractive": false,
    "accessibleToStudents": false,
    "legacyId": "service-electric",
    "name": "غرفة الكهرباء والتحكم الفني",
    "type": "service",
    "category": "facility",
    "wing": "west",
    "floorId": "annex-f1",
    "floorNameAr": "الدور 1",
    "points": "848.6,1297.9 974.7,1297.9 974.7,1559.1 848.6,1559.1",
    "verificationStatus": "needs_review",
    "wallExtractionMethod": "provisional_boundary",
    "description": "غرفة التحكم الكهربائي والخدمات الفنية أسفل حجرة المتحف",
    "bounds": {
      "x": 848.6,
      "y": 1297.9,
      "width": 126.1,
      "height": 261.2
    },
    "center": {
      "x": 911.7,
      "y": 1428.5
    }
  }
];

export const ANNEX_FLOOR_2_ZONES = [
  {
    "id": "bld-annex-f2-room-33",
    "isInteractive": true,
    "accessibleToStudents": true,
    "legacyId": "room-33",
    "name": "حجرة 33",
    "type": "lecture_room",
    "category": "hall",
    "wing": "south-west",
    "floorId": "annex-f2",
    "floorNameAr": "الدور 2",
    "points": "1312.5,883.5 1658.9,883.5 1658.9,1296.3 1312.5,1296.3",
    "verificationStatus": "verified",
    "wallExtractionMethod": "cad_inner_wall_intersection",
    "description": "قاعة تدريسية كبرى بالطرف الجنوبي الغربي يحدها جدار shape33 وجدار shape30",
    "bounds": {
      "x": 1312.5,
      "y": 883.5,
      "width": 346.4,
      "height": 412.8
    },
    "center": {
      "x": 1485.7,
      "y": 1089.9
    }
  },
  {
    "id": "bld-annex-f2-room-34",
    "isInteractive": true,
    "accessibleToStudents": true,
    "legacyId": "room-34",
    "name": "حجرة 34",
    "type": "lecture_room",
    "category": "hall",
    "wing": "south",
    "floorId": "annex-f2",
    "floorNameAr": "الدور 2",
    "points": "1674.2,883.9 2031.2,883.9 2031.2,1296.3 1674.2,1296.3",
    "verificationStatus": "verified",
    "wallExtractionMethod": "cad_inner_wall_intersection",
    "description": "قاعة تدريسية كبرى يحدها جدار shape30 وجدار shape27 وجدار الممر shape29",
    "bounds": {
      "x": 1674.2,
      "y": 883.9,
      "width": 357,
      "height": 412.4
    },
    "center": {
      "x": 1852.7,
      "y": 1090.1
    }
  },
  {
    "id": "bld-annex-f2-room-35",
    "isInteractive": true,
    "accessibleToStudents": true,
    "legacyId": "room-35",
    "name": "حجرة 35",
    "type": "lecture_room",
    "category": "hall",
    "wing": "south",
    "floorId": "annex-f2",
    "floorNameAr": "الدور 2",
    "points": "2046.4,885.9 2399.3,885.9 2399.3,1296.3 2046.4,1296.3",
    "verificationStatus": "verified",
    "wallExtractionMethod": "cad_inner_wall_intersection",
    "description": "قاعة تدريسية كبرى يحدها جدار shape27 وجدار shape24 وجدار الممر shape26",
    "bounds": {
      "x": 2046.4,
      "y": 885.9,
      "width": 352.9,
      "height": 410.4
    },
    "center": {
      "x": 2222.9,
      "y": 1091.1
    }
  },
  {
    "id": "bld-annex-f2-room-36",
    "isInteractive": true,
    "accessibleToStudents": true,
    "legacyId": "room-36",
    "name": "حجرة 36",
    "type": "lecture_room",
    "category": "hall",
    "wing": "south-east",
    "floorId": "annex-f2",
    "floorNameAr": "الدور 2",
    "points": "2414.4,885.9 2799.4,885.9 2799.4,1296.3 2414.4,1296.3",
    "verificationStatus": "verified",
    "wallExtractionMethod": "cad_inner_wall_intersection",
    "description": "قاعة تدريسية كبرى بالجناح الجنوبي الشرقي يحدها جدار shape24 وجدار shape250",
    "bounds": {
      "x": 2414.4,
      "y": 885.9,
      "width": 385,
      "height": 410.4
    },
    "center": {
      "x": 2606.9,
      "y": 1091.1
    }
  },
  {
    "id": "bld-annex-f2-room-music",
    "isInteractive": true,
    "accessibleToStudents": true,
    "legacyId": "room-music",
    "name": "حجرة التربية الموسيقية قسم تربية طفل",
    "type": "facility",
    "category": "hall",
    "wing": "west",
    "floorId": "annex-f2",
    "floorNameAr": "الدور 2",
    "points": "274.1,1039.2 701.5,1039.2 701.5,1296.3 274.1,1296.3",
    "verificationStatus": "verified",
    "wallExtractionMethod": "cad_inner_wall_intersection",
    "description": "قاعة التربية الموسيقية يحدها الجدار الخارجي الغربي shape7 وجدار shape67 وجدار shape68",
    "bounds": {
      "x": 274.1,
      "y": 1039.2,
      "width": 427.4,
      "height": 257.1
    },
    "center": {
      "x": 487.8,
      "y": 1167.8
    }
  },
  {
    "id": "bld-annex-f2-lab-biochem-1",
    "isInteractive": true,
    "accessibleToStudents": true,
    "legacyId": "lab-biochem-1",
    "name": "معمل كيمياء حيوية 1",
    "type": "lab",
    "category": "lab",
    "wing": "east",
    "floorId": "annex-f2",
    "floorNameAr": "الدور 2",
    "points": "3245.7,251.0 3534.2,251.0 3534.2,564.0 3245.7,564.0",
    "verificationStatus": "verified",
    "wallExtractionMethod": "cad_inner_wall_intersection",
    "description": "معمل الكيمياء الحيوية 1 بالجناح الشرقي يحده جدار shape40 وجدار shape37 وجدار الممر shape36",
    "bounds": {
      "x": 3245.7,
      "y": 251,
      "width": 288.5,
      "height": 313
    },
    "center": {
      "x": 3390,
      "y": 407.5
    }
  },
  {
    "id": "bld-annex-f2-lab-biochem-2",
    "isInteractive": true,
    "accessibleToStudents": true,
    "legacyId": "lab-biochem-2",
    "name": "معمل كيمياء حيوية 2",
    "type": "lab",
    "category": "lab",
    "wing": "east",
    "floorId": "annex-f2",
    "floorNameAr": "الدور 2",
    "points": "3245.7,706.2 3534.2,706.2 3534.2,1031.5 3245.7,1031.5",
    "verificationStatus": "verified",
    "wallExtractionMethod": "cad_inner_wall_intersection",
    "description": "معمل الكيمياء الحيوية 2 بالجناح الشرقي يحده جدار shape253 وجدار shape18",
    "bounds": {
      "x": 3245.7,
      "y": 706.2,
      "width": 288.5,
      "height": 325.3
    },
    "center": {
      "x": 3390,
      "y": 868.9
    }
  },
  {
    "id": "bld-annex-f2-center-comp",
    "isInteractive": true,
    "accessibleToStudents": true,
    "legacyId": "center-comp",
    "name": "مركز أ.د. سعد شهاب للكمبيوتر",
    "type": "lab",
    "category": "lab",
    "wing": "north",
    "floorId": "annex-f2",
    "floorNameAr": "الدور 2",
    "points": "2731.3,354.0 2839.1,354.0 2839.1,496.8 2731.3,496.8",
    "verificationStatus": "verified",
    "wallExtractionMethod": "cad_inner_wall_intersection",
    "description": "مركز الحاسب الآلي المتقدم وتكنولوجيا التعليم يحده جدار shape216 وجدار shape148 الفاصل عن دورات المياه",
    "bounds": {
      "x": 2731.3,
      "y": 354,
      "width": 107.8,
      "height": 142.8
    },
    "center": {
      "x": 2785.2,
      "y": 425.4
    }
  },
  {
    "id": "bld-annex-f2-wc-north",
    "isInteractive": true,
    "accessibleToStudents": true,
    "legacyId": "wc-f2-n",
    "name": "دورات مياه الجناح الشمالي (الدور 2)",
    "type": "service",
    "category": "facility",
    "wing": "north",
    "floorId": "annex-f2",
    "floorNameAr": "الدور 2",
    "points": "2854.6,354.0 3035.9,354.0 3035.9,496.8 2854.6,496.8",
    "verificationStatus": "verified",
    "wallExtractionMethod": "cad_inner_wall_intersection",
    "description": "دورات مياه الجناح الشمالي بالدور الثاني مجاورة لمركز الكمبيوتر ويفصل بينهما جدار shape148",
    "bounds": {
      "x": 2854.6,
      "y": 354,
      "width": 181.3,
      "height": 142.8
    },
    "center": {
      "x": 2945.3,
      "y": 425.4
    }
  },
  {
    "id": "bld-annex-f2-dept-biochem",
    "isInteractive": false,
    "accessibleToStudents": false,
    "legacyId": "dept-biochem",
    "name": "قسم الكيمياء الحيوية ورئيس مجلس القسم",
    "type": "admin",
    "category": "facility",
    "wing": "north-east",
    "floorId": "annex-f2",
    "floorNameAr": "الدور 2",
    "points": "2588.3,219.6 2715.7,219.6 2715.7,496.8 2588.3,496.8",
    "verificationStatus": "verified",
    "wallExtractionMethod": "cad_inner_wall_intersection",
    "description": "مقر قسم الكيمياء الحيوية والتغذية ومكتب رئيس القسم يحده فاصل shape217 وجدار shape216",
    "bounds": {
      "x": 2588.3,
      "y": 219.6,
      "width": 127.4,
      "height": 277.2
    },
    "center": {
      "x": 2652,
      "y": 358.2
    }
  },
  {
    "id": "bld-annex-f2-dept-child",
    "isInteractive": false,
    "accessibleToStudents": false,
    "legacyId": "dept-child",
    "name": "قسم تربية طفل ورئيس القسم والسكرتارية",
    "type": "admin",
    "category": "facility",
    "wing": "west",
    "floorId": "annex-f2",
    "floorNameAr": "الدور 2",
    "points": "274.1,709.9 701.5,709.9 701.5,1024.1 274.1,1024.1",
    "verificationStatus": "verified",
    "wallExtractionMethod": "cad_inner_wall_intersection",
    "description": "مكاتب قسم تربية طفل والسكرتارية ورئيس القسم أعلى قاعة التربية الموسيقية",
    "bounds": {
      "x": 274.1,
      "y": 709.9,
      "width": 427.4,
      "height": 314.2
    },
    "center": {
      "x": 487.8,
      "y": 867
    }
  },
  {
    "id": "bld-annex-f2-offices-faculty",
    "isInteractive": false,
    "accessibleToStudents": false,
    "legacyId": "offices-faculty",
    "name": "مكاتب أعضاء هيئة التدريس والمعيدات (الدور 2)",
    "type": "office",
    "category": "facility",
    "wing": "north",
    "floorId": "annex-f2",
    "floorNameAr": "الدور 2",
    "points": "2240.2,71.0 2952.6,71.0 2952.6,204.7 2240.2,204.7",
    "verificationStatus": "needs_review",
    "wallExtractionMethod": "provisional_boundary",
    "description": "مكاتب أعضاء هيئة التدريس والهيئة المعاونة بالجناح الشمالي مقسمة لقواطع داخلية متعددة",
    "bounds": {
      "x": 2240.2,
      "y": 71,
      "width": 712.4,
      "height": 133.7
    },
    "center": {
      "x": 2596.4,
      "y": 137.9
    }
  },
  {
    "id": "bld-annex-f2-stair-se",
    "isInteractive": true,
    "accessibleToStudents": true,
    "legacyId": "stair-se",
    "name": "السلم الجنوبي الشرقي",
    "type": "stairs",
    "category": "vertical_link",
    "wing": "east",
    "floorId": "annex-f2",
    "floorNameAr": "الدور 2",
    "points": "3245.7,1046.6 3534.2,1046.6 3534.2,1296.3 3245.7,1296.3",
    "verificationStatus": "verified",
    "wallExtractionMethod": "cad_stair_cage_enclosure",
    "description": "السلم الرئيسي عند مدخل المبنى، يربط الطوابق 1 إلى 4",
    "bounds": {
      "x": 3245.7,
      "y": 1046.6,
      "width": 288.5,
      "height": 249.7
    },
    "center": {
      "x": 3390,
      "y": 1171.4
    }
  },
  {
    "id": "bld-annex-f2-stair-ne",
    "isInteractive": true,
    "accessibleToStudents": true,
    "legacyId": "stair-ne",
    "name": "السلم الشمالي الشرقي",
    "type": "stairs",
    "category": "vertical_link",
    "wing": "east",
    "floorId": "annex-f2",
    "floorNameAr": "الدور 2",
    "points": "3245.7,71.0 3534.2,71.0 3534.2,235.9 3245.7,235.9",
    "verificationStatus": "verified",
    "wallExtractionMethod": "cad_stair_cage_enclosure",
    "description": "سلم أقصى الشمال الشرقي يربط الطوابق 1 و 2 و 3",
    "bounds": {
      "x": 3245.7,
      "y": 71,
      "width": 288.5,
      "height": 164.9
    },
    "center": {
      "x": 3390,
      "y": 153.5
    }
  },
  {
    "id": "bld-annex-f2-stair-west",
    "isInteractive": true,
    "accessibleToStudents": true,
    "legacyId": "stair-west",
    "name": "السلم الغربي",
    "type": "stairs",
    "category": "vertical_link",
    "wing": "west",
    "floorId": "annex-f2",
    "floorNameAr": "الدور 2",
    "points": "1090.3,1039.2 1297.4,1039.2 1297.4,1296.3 1090.3,1296.3",
    "verificationStatus": "verified",
    "wallExtractionMethod": "cad_stair_cage_enclosure",
    "description": "سلم الجناح الغربي بجوار حجرة 33، يربط الطوابق 1 و 2 و 3",
    "bounds": {
      "x": 1090.3,
      "y": 1039.2,
      "width": 207.1,
      "height": 257.1
    },
    "center": {
      "x": 1193.9,
      "y": 1167.8
    }
  },
  {
    "id": "bld-annex-f2-elevator-staff",
    "isInteractive": false,
    "accessibleToStudents": false,
    "legacyId": "elevator-staff",
    "name": "مصعد أعضاء هيئة التدريس",
    "type": "elevator",
    "category": "vertical_link",
    "wing": "east",
    "floorId": "annex-f2",
    "floorNameAr": "الدور 2",
    "points": "3051.0,1046.6 3130.0,1046.6 3130.0,1135.0 3051.0,1135.0",
    "verificationStatus": "verified",
    "wallExtractionMethod": "cad_stair_cage_enclosure",
    "description": "مصعد مخصص لأعضاء هيئة التدريس والعاملين فقط",
    "bounds": {
      "x": 3051,
      "y": 1046.6,
      "width": 79,
      "height": 88.4
    },
    "center": {
      "x": 3090.5,
      "y": 1090.8
    }
  }
];

export const ANNEX_FLOOR_3_ZONES = [
  // =========================================================================
  // 1. قاعات المحاضرات الكبرى (الجناح الجنوبي)
  // =========================================================================
  {
    id: "bld-annex-f3-room-37",
    isInteractive: true,
    accessibleToStudents: true,
    legacyId: 'room-37',
    name: 'حجرة 37',
    type: 'lecture_room',
    category: 'hall',
    wing: 'south-east',
    floorId: 'annex-f3',
    floorNameAr: 'الدور 3',
    points: '2453.0,883.5 2814.3,883.5 2814.3,1298.0 2453.0,1298.0',
    bounds: { x: 2453.0, y: 883.5, width: 361.3, height: 414.5 },
    center: { x: 2633.6, y: 1090.7 },
    verificationStatus: 'verified',
    wallExtractionMethod: 'inner_wall_intersection',
    description: 'قاعة محاضرات كبرى بالجناح الجنوبي الشرقي تفتح بباب مزدوج'
  },
  {
    id: "bld-annex-f3-room-38",
    isInteractive: true,
    accessibleToStudents: true,
    legacyId: 'room-38',
    name: 'حجرة 38',
    type: 'lecture_room',
    category: 'hall',
    wing: 'south',
    floorId: 'annex-f3',
    floorNameAr: 'الدور 3',
    points: '2064.1,884.3 2437.9,884.3 2437.9,1298.0 2064.1,1298.0',
    bounds: { x: 2064.1, y: 884.3, width: 373.8, height: 413.7 },
    center: { x: 2251.0, y: 1091.1 },
    verificationStatus: 'verified',
    wallExtractionMethod: 'inner_wall_intersection',
    description: 'قاعة محاضرات كبرى بين حجرة 37 وحجرة 39'
  },
  {
    id: "bld-annex-f3-room-39",
    isInteractive: true,
    accessibleToStudents: true,
    legacyId: 'room-39',
    name: 'حجرة 39',
    type: 'lecture_room',
    category: 'hall',
    wing: 'south',
    floorId: 'annex-f3',
    floorNameAr: 'الدور 3',
    points: '1669.2,885.0 2049.0,885.0 2049.0,1298.0 1669.2,1298.0',
    bounds: { x: 1669.2, y: 885.0, width: 379.8, height: 413.0 },
    center: { x: 1859.1, y: 1091.5 },
    verificationStatus: 'verified',
    wallExtractionMethod: 'inner_wall_intersection',
    description: 'قاعة محاضرات كبرى بين حجرة 38 وحجرة 40'
  },
  {
    id: "bld-annex-f3-room-40",
    isInteractive: true,
    accessibleToStudents: true,
    legacyId: 'room-40',
    name: 'حجرة 40',
    type: 'lecture_room',
    category: 'hall',
    wing: 'south-west',
    floorId: 'annex-f3',
    floorNameAr: 'الدور 3',
    points: '1273.6,885.0 1654.1,885.0 1654.1,1298.0 1273.6,1298.0',
    bounds: { x: 1273.6, y: 885.0, width: 380.5, height: 413.0 },
    center: { x: 1463.8, y: 1091.5 },
    verificationStatus: 'verified',
    wallExtractionMethod: 'inner_wall_intersection',
    description: 'قاعة محاضرات كبرى بالطرف الجنوبي الغربي جوار السلم الغربي'
  },
  {
    id: "bld-annex-f3-room-15",
    isInteractive: true,
    accessibleToStudents: true,
    legacyId: 'room-15',
    name: 'قاعة 15 علم حيوان',
    type: 'lecture_room',
    category: 'hall',
    wing: 'west',
    floorId: 'annex-f3',
    floorNameAr: 'الدور 3',
    points: '274.1,876.4 605.5,876.4 605.5,1296.3 274.1,1296.3',
    bounds: { x: 274.1, y: 876.4, width: 331.4, height: 419.9 },
    center: { x: 439.8, y: 1086.3 },
    verificationStatus: 'verified',
    wallExtractionMethod: 'inner_wall_intersection',
    description: 'قاعة تدريسية كبرى تابعة لقسم علم الحيوان في الطرف الغربي'
  },

  // =========================================================================
  // 2. معامل علم الحيوان (الجناح الشرقي والمعمل المركزي)
  // =========================================================================
  {
    id: "bld-annex-f3-lab-zoo-a1",
    isInteractive: true,
    accessibleToStudents: true,
    legacyId: 'lab-zoo-a1',
    name: 'معمل A1 علم حيوان',
    type: 'lab',
    category: 'lab',
    wing: 'east',
    floorId: 'annex-f3',
    floorNameAr: 'الدور 3',
    points: '3245.8,251.0 3534.2,251.0 3534.2,367.4 3245.8,367.4',
    bounds: { x: 3245.8, y: 251.0, width: 288.4, height: 116.4 },
    center: { x: 3390.0, y: 309.2 },
    verificationStatus: 'verified',
    wallExtractionMethod: 'inner_wall_intersection',
    description: 'معمل تدريس وأبحاث علم الحيوان بالجناح الشرقي أعلى معمل B1'
  },
  {
    id: "bld-annex-f3-lab-zoo-b1",
    isInteractive: true,
    accessibleToStudents: true,
    legacyId: 'lab-zoo-b1',
    name: 'معمل B1 علم حيوان',
    type: 'lab',
    category: 'lab',
    wing: 'east',
    floorId: 'annex-f3',
    floorNameAr: 'الدور 3',
    points: '3245.8,382.5 3534.2,382.5 3534.2,622.0 3245.8,622.0',
    bounds: { x: 3245.8, y: 382.5, width: 288.4, height: 239.5 },
    center: { x: 3390.0, y: 502.2 },
    verificationStatus: 'verified',
    wallExtractionMethod: 'inner_wall_intersection',
    description: 'معمل تدريس علم الحيوان بين معمل A1 ومعمل A2'
  },
  {
    id: "bld-annex-f3-lab-zoo-a2",
    isInteractive: true,
    accessibleToStudents: true,
    legacyId: 'lab-zoo-a2',
    name: 'معمل A2 علم حيوان',
    type: 'lab',
    category: 'lab',
    wing: 'east',
    floorId: 'annex-f3',
    floorNameAr: 'الدور 3',
    points: '3245.8,637.1 3534.2,637.1 3534.2,876.5 3245.8,876.5',
    bounds: { x: 3245.8, y: 637.1, width: 288.4, height: 239.4 },
    center: { x: 3390.0, y: 756.8 },
    verificationStatus: 'verified',
    wallExtractionMethod: 'inner_wall_intersection',
    description: 'معمل تدريس علم الحيوان بين معمل B1 ومعمل B2'
  },
  {
    id: "bld-annex-f3-lab-zoo-b2",
    isInteractive: true,
    accessibleToStudents: true,
    legacyId: 'lab-zoo-b2',
    name: 'معمل B2 علم حيوان',
    type: 'lab',
    category: 'lab',
    wing: 'east',
    floorId: 'annex-f3',
    floorNameAr: 'الدور 3',
    points: '3245.8,891.6 3534.2,891.6 3534.2,1031.5 3245.8,1031.5',
    bounds: { x: 3245.8, y: 891.6, width: 288.4, height: 139.9 },
    center: { x: 3390.0, y: 961.5 },
    verificationStatus: 'verified',
    wallExtractionMethod: 'inner_wall_intersection',
    description: 'معمل تدريس علم الحيوان أسفل معمل A2 وأعلى السلم الجنوبي الشرقي'
  },
  {
    id: "bld-annex-f3-lab-central",
    isInteractive: true,
    accessibleToStudents: true,
    legacyId: 'lab-central',
    name: 'Central Lab علم حيوان (المعمل المركزي)',
    type: 'lab',
    category: 'lab',
    wing: 'center-east',
    floorId: 'annex-f3',
    floorNameAr: 'الدور 3',
    points: '2829.4,984.9 3035.6,984.9 3035.6,1299.8 2829.4,1299.8',
    bounds: { x: 2829.4, y: 984.9, width: 206.2, height: 314.9 },
    center: { x: 2932.5, y: 1142.3 },
    verificationStatus: 'verified',
    wallExtractionMethod: 'inner_wall_intersection',
    description: 'المعمل المركزي لأبحاث علم الحيوان شرق حجرة 37'
  },

  // =========================================================================
  // 3. السلالم والمصاعد (الروابط الرأسية)
  // =========================================================================
  {
    id: "bld-annex-f3-stair-se",
    isInteractive: true,
    accessibleToStudents: true,
    legacyId: 'stair-se',
    name: 'السلم الجنوبي الشرقي (المدخل)',
    type: 'stairs',
    category: 'vertical_link',
    wing: 'east',
    floorId: 'annex-f3',
    floorNameAr: 'الدور 3',
    points: '3318.7,1046.6 3539.7,1046.6 3539.7,1299.8 3318.7,1299.8',
    bounds: { x: 3318.7, y: 1046.6, width: 221.0, height: 253.2 },
    center: { x: 3429.2, y: 1173.2 },
    verificationStatus: 'verified',
    wallExtractionMethod: 'cad_stair_cage_enclosure',
    description: 'السلم الرئيسي عند مدخل المبنى، يربط الطوابق 1 إلى 4'
  },
  {
    id: "bld-annex-f3-stair-ne",
    isInteractive: true,
    accessibleToStudents: true,
    legacyId: 'stair-ne',
    name: 'السلم الشمالي الشرقي',
    type: 'stairs',
    category: 'vertical_link',
    wing: 'east',
    floorId: 'annex-f3',
    floorNameAr: 'الدور 3',
    points: '3250.3,65.5 3532.2,65.5 3532.2,240.0 3250.3,240.0',
    bounds: { x: 3250.3, y: 65.5, width: 281.9, height: 174.5 },
    center: { x: 3391.2, y: 152.7 },
    verificationStatus: 'verified',
    wallExtractionMethod: 'cad_stair_cage_enclosure',
    description: 'سلم أقصى الشمال الشرقي يربط الطوابق 1 و 2 و 3'
  },
  {
    id: "bld-annex-f3-stair-west",
    isInteractive: true,
    accessibleToStudents: true,
    legacyId: 'stair-west',
    name: 'السلم الغربي',
    type: 'stairs',
    category: 'vertical_link',
    wing: 'west',
    floorId: 'annex-f3',
    floorNameAr: 'الدور 3',
    points: '1090.8,1025.5 1273.6,1025.5 1273.6,1297.4 1090.8,1297.4',
    bounds: { x: 1090.8, y: 1025.5, width: 182.8, height: 271.9 },
    center: { x: 1182.2, y: 1161.4 },
    verificationStatus: 'verified',
    wallExtractionMethod: 'cad_stair_cage_enclosure',
    description: 'سلم الجناح الغربي بجوار حجرة 40، يربط الطوابق 1 و 2 و 3'
  },

  // =========================================================================
  // 4. مرافق إضافية تسجل بحالة needs_review لطلب التدقيق البشري للتقسيم الداخلي
  // =========================================================================
  {
    id: "bld-annex-f3-dept-quality",
    isInteractive: false,
    accessibleToStudents: false,
    legacyId: 'qa-unit',
    name: 'وحدة الجودة والاعتماد البرامجي',
    type: 'admin',
    category: 'facility',
    wing: 'center-east',
    floorId: 'annex-f3',
    floorNameAr: 'الدور 3',
    points: '3050.7,1139.2 3221.3,1139.2 3221.3,1300.0 3050.7,1300.0',
    bounds: { x: 3050.7, y: 1139.2, width: 170.6, height: 160.8 },
    center: { x: 3136.0, y: 1219.6 },
    verificationStatus: 'needs_review',
    wallExtractionMethod: 'provisional_boundary',
    description: 'وحدة الجودة والاعتماد بجوار المعمل المركزي والسلم الجنوبي'
  },
  {
    id: "bld-annex-f3-storage-zoo-1",
    isInteractive: false,
    accessibleToStudents: false,
    legacyId: 'zoo-stor-1',
    name: 'مخزن (أجهزة) غرفة 1 علم حيوان',
    type: 'service',
    category: 'facility',
    wing: 'north-east',
    floorId: 'annex-f3',
    floorNameAr: 'الدور 3',
    points: '2937.0,71.0 3051.6,71.0 3051.6,204.8 2937.0,204.8',
    bounds: { x: 2937.0, y: 71.0, width: 114.6, height: 133.8 },
    center: { x: 2994.3, y: 137.9 },
    verificationStatus: 'needs_review',
    wallExtractionMethod: 'provisional_boundary',
    description: 'مخزن أجهزة علم الحيوان بالجناح الشمالي'
  },
  {
    id: "bld-annex-f3-buffet",
    isInteractive: true,
    accessibleToStudents: false, // حجب بأمر المستخدم: البوفيه مش متاح للطلاب
    isStaffOnly: true,
    legacyId: 'buffet',
    name: 'بوفيه قسم علم الحيوان',
    type: 'service',
    category: 'facility',
    wing: 'north',
    floorId: 'annex-f3',
    floorNameAr: 'الدور 3',
    points: '2821.9,71.0 2927.9,71.0 2927.9,204.8 2821.9,204.8',
    bounds: { x: 2821.9, y: 71.0, width: 106.0, height: 133.8 },
    center: { x: 2874.9, y: 137.9 },
    verificationStatus: 'needs_review',
    wallExtractionMethod: 'provisional_boundary',
    description: 'بوفيه استراحة أعضاء قسم علم الحيوان'
  }
];

export const ANNEX_FLOOR_4_ZONES = [
  {
    "id": "bld-annex-f4-lab-zoo-3",
    "isInteractive": true,
    "accessibleToStudents": true,
    "legacyId": "lab-zoo-3",
    "name": "معمل 3 علم حيوان",
    "type": "lab",
    "category": "lab",
    "wing": "east",
    "floorId": "annex-f4",
    "floorNameAr": "الدور 4",
    "points": "1936.2,96.9 2222.7,96.9 2222.7,191.7 1936.2,191.7",
    "verificationStatus": "verified",
    "wallExtractionMethod": "inner_wall_intersection",
    "description": "معمل أبحاث علم الحيوان 3 بالجناح الشرقي أعلى معمل 2",
    "bounds": {
      "x": 1936.2,
      "y": 96.9,
      "width": 286.5,
      "height": 94.8
    },
    "center": {
      "x": 2079.5,
      "y": 144.3
    }
  },
  {
    "id": "bld-annex-f4-lab-zoo-2",
    "isInteractive": true,
    "accessibleToStudents": true,
    "legacyId": "lab-zoo-2",
    "name": "معمل 2 علم حيوان",
    "type": "lab",
    "category": "lab",
    "wing": "east",
    "floorId": "annex-f4",
    "floorNameAr": "الدور 4",
    "points": "1936.2,206.8 2222.7,206.8 2222.7,312.1 1936.2,312.1",
    "verificationStatus": "verified",
    "wallExtractionMethod": "inner_wall_intersection",
    "description": "معمل أبحاث علم الحيوان 2 بالجناح الشرقي بين معمل 3 ومعمل 1",
    "bounds": {
      "x": 1936.2,
      "y": 206.8,
      "width": 286.5,
      "height": 105.3
    },
    "center": {
      "x": 2079.5,
      "y": 259.5
    }
  },
  {
    "id": "bld-annex-f4-lab-zoo-1",
    "isInteractive": true,
    "accessibleToStudents": true,
    "legacyId": "lab-zoo-1",
    "name": "معمل 1 علم حيوان",
    "type": "lab",
    "category": "lab",
    "wing": "east",
    "floorId": "annex-f4",
    "floorNameAr": "الدور 4",
    "points": "1936.2,327.2 2222.7,327.2 2222.7,600.9 1936.2,600.9",
    "verificationStatus": "verified",
    "wallExtractionMethod": "inner_wall_intersection",
    "description": "معمل أبحاث علم الحيوان 1 بالجناح الشرقي",
    "bounds": {
      "x": 1936.2,
      "y": 327.2,
      "width": 286.5,
      "height": 273.7
    },
    "center": {
      "x": 2079.5,
      "y": 464.1
    }
  },
  {
    "id": "bld-annex-f4-lab-zoo-4",
    "isInteractive": true,
    "accessibleToStudents": true,
    "legacyId": "lab-zoo-4",
    "name": "معمل 4 علم حيوان",
    "type": "lab",
    "category": "lab",
    "wing": "north-west",
    "floorId": "annex-f4",
    "floorNameAr": "الدور 4",
    "points": "930.7,96.9 1352.2,96.9 1352.2,491.7 930.7,491.7",
    "verificationStatus": "verified",
    "wallExtractionMethod": "inner_wall_intersection",
    "description": "معمل أبحاث وتجارب علم الحيوان 4 بالجناح الشمالي الغربي",
    "bounds": {
      "x": 930.7,
      "y": 96.9,
      "width": 421.5,
      "height": 394.8
    },
    "center": {
      "x": 1141.5,
      "y": 294.3
    }
  },
  {
    "id": "bld-annex-f4-room-animal",
    "isInteractive": true,
    "accessibleToStudents": false, // حجب بأمر المستخدم: غرفة تجارب حيوانات مش متاحة للطلاب
    "isStaffOnly": true,
    "legacyId": "room-animal",
    "name": "Animal Room (غرفة حيوانات التجارب)",
    "type": "facility",
    "category": "lab",
    "wing": "east",
    "floorId": "annex-f4",
    "floorNameAr": "الدور 4",
    "points": "1847.8,682.1 2152.7,682.1 2152.7,843.0 1847.8,843.0",
    "verificationStatus": "verified",
    "wallExtractionMethod": "inner_wall_intersection",
    "description": "غرفة إيواء ورعاية حيوانات التجارب المعملية",
    "bounds": {
      "x": 1847.8,
      "y": 682.1,
      "width": 304.9,
      "height": 160.9
    },
    "center": {
      "x": 2000.3,
      "y": 762.6
    }
  },
  {
    "id": "bld-annex-f4-lib-zoo",
    "isInteractive": true,
    "accessibleToStudents": true,
    "legacyId": "lib-zoo",
    "name": "مكتبة قسم علم حيوان",
    "type": "facility",
    "category": "facility",
    "wing": "east",
    "floorId": "annex-f4",
    "floorNameAr": "الدور 4",
    "points": "1981.0,858.1 2152.7,858.1 2152.7,1057.4 1981.0,1057.4",
    "verificationStatus": "verified",
    "wallExtractionMethod": "inner_wall_intersection",
    "description": "المكتبة المتخصصة لقسم علم الحيوان وأبحاث الدراسات العليا",
    "bounds": {
      "x": 1981,
      "y": 858.1,
      "width": 171.7,
      "height": 199.3
    },
    "center": {
      "x": 2066.9,
      "y": 957.8
    }
  },
  {
    "id": "bld-annex-f4-hall-assistants",
    "isInteractive": false,
    "accessibleToStudents": false,
    "legacyId": "hall-assistants",
    "name": "صالة / حجرة الهيئة المعاونة (الدور 4)",
    "type": "office",
    "category": "facility",
    "wing": "south",
    "floorId": "annex-f4",
    "floorNameAr": "الدور 4",
    "points": "1283.4,947.7 1832.7,947.7 1832.7,1326.4 1283.4,1326.4",
    "verificationStatus": "verified",
    "wallExtractionMethod": "inner_wall_intersection",
    "description": "صالة كبرى ومكاتب الهيئة المعاونة والباحثين",
    "bounds": {
      "x": 1283.4,
      "y": 947.7,
      "width": 549.3,
      "height": 378.7
    },
    "center": {
      "x": 1558.1,
      "y": 1137.1
    }
  },
  {
    "id": "bld-annex-f4-stair-se",
    "isInteractive": true,
    "accessibleToStudents": true,
    "legacyId": "stair-se",
    "name": "السلم الجنوبي الشرقي (الوصول للدور 4)",
    "type": "stairs",
    "category": "vertical_link",
    "wing": "east",
    "floorId": "annex-f4",
    "floorNameAr": "الدور 4",
    "points": "1928.6,1072.5 2222.7,1072.5 2222.7,1326.4 1928.6,1326.4",
    "verificationStatus": "verified",
    "wallExtractionMethod": "cad_stair_cage_enclosure",
    "description": "السلم الوحيد الصاعد للدور الرابع من المدخل الجنوبي الشرقي",
    "bounds": {
      "x": 1928.6,
      "y": 1072.5,
      "width": 294.1,
      "height": 253.9
    },
    "center": {
      "x": 2075.6,
      "y": 1199.5
    }
  },
  {
    "id": "bld-annex-f4-elevator-staff",
    "isInteractive": false,
    "accessibleToStudents": false,
    "legacyId": "elevator-staff",
    "name": "مصعد أعضاء هيئة التدريس",
    "type": "elevator",
    "category": "vertical_link",
    "wing": "east",
    "floorId": "annex-f4",
    "floorNameAr": "الدور 4",
    "points": "1847.8,1072.5 1920.0,1072.5 1920.0,1160.0 1847.8,1160.0",
    "verificationStatus": "verified",
    "wallExtractionMethod": "cad_stair_cage_enclosure",
    "description": "مصعد أعضاء هيئة التدريس والعاملين",
    "bounds": {
      "x": 1847.8,
      "y": 1072.5,
      "width": 72.2,
      "height": 87.5
    },
    "center": {
      "x": 1883.9,
      "y": 1116.3
    }
  }
];

/**
 * خريطة الوصول السريع للمناطق التفاعلية حسب معرّف المكان أو معرّف الطابق
 */
export const FLOOR_ZONES_BY_FLOOR = {
  'الدور 1': ANNEX_FLOOR_1_ZONES,
  'annex-f1': ANNEX_FLOOR_1_ZONES,
  'الدور 2': ANNEX_FLOOR_2_ZONES,
  'annex-f2': ANNEX_FLOOR_2_ZONES,
  'الدور 3': ANNEX_FLOOR_3_ZONES,
  'annex-f3': ANNEX_FLOOR_3_ZONES,
  'الدور 4': ANNEX_FLOOR_4_ZONES,
  'annex-f4': ANNEX_FLOOR_4_ZONES
};

import annexZoneCadOverrides from './annexZoneCadOverrides.json';

/**
 * تصحيحات CAD: بعد استبدال مخططات الملحق برسوم CAD النظيفة، تُثبَّت المستطيلات
 * التفاعلية غير المتطابقة تلقائيًا على مواضع أسماء الغرف في الرسم الجديد
 * (annexZoneCadOverrides.json يولَّد بواسطة _cad_tools/zone_snap.py).
 */
export function getZonesForFloor(floorId) {
  const zones = FLOOR_ZONES_BY_FLOOR[floorId] || [];
  return zones.map((z) => {
    const o = annexZoneCadOverrides[z.id];
    return o ? { ...z, points: o.points, bounds: o.bounds, center: o.center } : z;
  });
}
