/**
 * Campus Overview Layer — بصمات المباني الخارجية (Level 1)
 * خريطة الحرم العلوية بأسلوب Google Maps: كل مبنى footprint خارجي رمادي مصمت
 * بلا أي تفاصيل داخلية أو غرف أو CAD annotations.
 *
 * ⚠️ مصدر الأشكال: الكروكي الهندسي المعتمد (تتبع يدوي + تحقق بصري) — لا يوجد محيط
 * مغلق للمباني في ملفات CAD (فُحصت: أكبر polyline مغلقة = قاعة/حجرة)، لذلك لا توجد
 * هنا أي أشكال مخترعة أو مستخرجة خوارزميًا. حالة الموثوقية معلنة لكل مبنى.
 *
 * الربط مع طبقة الطوابق (Building Interior Layer) عبر buildingId فقط.
 */

export const CAMPUS_FOOTPRINTS = [
  {
    buildingId: 'bld-annex',
    nameAr: 'المبنى الملحق',
    /** مضلع الكروكي المعتمد (CampusMap السابق) — تحقق بصري */
    geometry: [
      [[420, 2500], [4560, 5060], [4460, 2320], [6800, 2450], [6550, 3670], [5950, 4700], [5400, 6000], [380, 3700]]
    ],
    labelPos: { x: 2600, y: 4300 },
    fill: '#a6abb3',
    stroke: '#8d939c',
    verificationStatus: 'croqui_verified_visual'
  },
  {
    buildingId: 'bld-main',
    nameAr: 'المبنى الرئيسي',
    /** 3 كتل كروكية خشنة — الشكل اللفي الحقيقي يحتاج تتبع يدوي لاحق من الـCAD المسجل */
    geometry: [
      [[6250, 300], [13700, 300], [13700, 4650], [6850, 4650], [6850, 2300], [6250, 2300]],
      [[6650, 4650], [13450, 4650], [13450, 9700], [6650, 9700]],
      [[13700, 2200], [17800, 2200], [17800, 4650], [13700, 4650]]
    ],
    labelPos: { x: 9700, y: 6700 },
    fill: '#a6abb3',
    stroke: '#8d939c',
    verificationStatus: 'croqui_coarse'
  },
  {
    buildingId: 'bld-labs',
    nameAr: 'مبنى مجمع المعامل',
    geometry: [
      [[13720, 1100], [18300, 0], [17800, 1720], [14630, 2160], [13720, 2130]]
    ],
    labelPos: { x: 15600, y: 1000 },
    fill: '#a6abb3',
    stroke: '#8d939c',
    verificationStatus: 'croqui_verified_visual'
  },
  {
    buildingId: 'bld-city',
    nameAr: 'مبنى المدينة',
    geometry: [
      [[17850, 1400], [18950, 1400], [18950, 3550], [17850, 3550]]
    ],
    labelPos: { x: 18400, y: 2800 },
    fill: '#a6abb3',
    stroke: '#8d939c',
    verificationStatus: 'croqui_verified_visual'
  },
  {
    buildingId: 'bld-literary',
    nameAr: 'المبنى الأدبي',
    geometry: [
      [[18500, 9500], [25400, 9500], [25400, 16900], [18500, 16900]]
    ],
    labelPos: { x: 21700, y: 13300 },
    fill: '#a6abb3',
    stroke: '#8d939c',
    verificationStatus: 'croqui_verified_visual'
  }
];

export function getFootprint(buildingId) {
  return CAMPUS_FOOTPRINTS.find(f => f.buildingId === buildingId) || null;
}
