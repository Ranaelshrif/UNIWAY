/**
 * خدمة التحويل الجغرافي (Geo Service)
 * تحويل إحداثيات GPS الحية إلى إحداثيات رسومية على الخريطة النظرة العامة
 * وتحديد أقرب مبنى أو عقدة ملاحة للمستخدم
 */

import {
  CAMPUS_OVERVIEW,
  CAMPUS_GEO_ANCHOR,
  OVERVIEW_SCALE_M_PER_UNIT,
  isInsideAnnex
} from '../data/campusOverviewData.js';

const M_PER_DEG_LAT = 111320;
const M_PER_DEG_LNG = 96290; // عند خط عرض القاهرة ~30°

/**
 * تحويل (lat,lng) إلى إحداثيات الخريطة النظرة العامة
 * تعتمد على نقطة الارتكاز المعايرة ومقياس ثابت
 */
export function geoToOverviewSvg(lat, lng) {
  const { anchorPoint } = CAMPUS_OVERVIEW;
  const dLat = lat - CAMPUS_GEO_ANCHOR.lat;
  const dLng = lng - CAMPUS_GEO_ANCHOR.lng;

  const northMeters = dLat * M_PER_DEG_LAT;
  const eastMeters = dLng * M_PER_DEG_LNG;

  return {
    x: anchorPoint.x + eastMeters / OVERVIEW_SCALE_M_PER_UNIT,
    y: anchorPoint.y - northMeters / OVERVIEW_SCALE_M_PER_UNIT,
    distanceMeters: Math.round(Math.hypot(northMeters, eastMeters))
  };
}

/**
 * تحويل إحداثيات الخريطة العامة إلى lat/lng (للاستخدام العكسي عند الحاجة)
 */
export function overviewSvgToGeo(x, y) {
  const { anchorPoint } = CAMPUS_OVERVIEW;
  const eastMeters = (x - anchorPoint.x) * OVERVIEW_SCALE_M_PER_UNIT;
  const northMeters = (anchorPoint.y - y) * OVERVIEW_SCALE_M_PER_UNIT;
  return {
    lat: CAMPUS_GEO_ANCHOR.lat + northMeters / M_PER_DEG_LAT,
    lng: CAMPUS_GEO_ANCHOR.lng + eastMeters / M_PER_DEG_LNG
  };
}

/**
 * تحديد المبنى الأقرب لموقع المستخدم
 */
export function findNearestBuilding(lat, lng) {
  const pos = geoToOverviewSvg(lat, lng);
  let best = null;
  CAMPUS_OVERVIEW.buildings.forEach(b => {
    const { x, y, w, h } = b.rect;
    const cx = x + w / 2;
    const cy = y + h / 2;
    const dist = Math.hypot(pos.x - cx, pos.y - cy) * OVERVIEW_SCALE_M_PER_UNIT;
    if (!best || dist < best.distanceMeters) {
      best = { buildingId: b.id, nameAr: b.nameAr, distanceMeters: Math.round(dist) };
    }
  });
  return best;
}

/**
 * تقدير موقع المستخدم داخل المبنى الملحق (Indoor Snap):
 * يُثبّت المستخدم على أقرب عقدة ملاحة معتمدة في الدور الحالي.
 * GPS داخل المباني غير دقيق، لذا يُعرض كموضع تقديري مقفول على أقرب عقدة.
 *
 * @param {{lat,lng}} fix إحداثية GPS الحية
 * @param {string} floorKey معرف الدور ('الدور 1'...)
 * @param {object} graph شبكة ملاحة الدور (من getGraphForFloor)
 * @returns {{nodeId, x, y, labelAr, distanceMeters} | null}
 */
export function snapToNearestNode(fix, graph) {
  if (!fix || !graph) return null;
  if (!isInsideAnnex(fix.lat, fix.lng)) return null;

  // موقع المدخل الجنوبي المعتمد للملحق = نقطة الارتكاز الجغرافية
  const entranceNode = Object.values(graph.nodes).find(n => n.type === 'BUILDING_ENTRANCE');
  if (!entranceNode) return null;

  // داخل المبنى: نقرّب المستخدم لأقرب عقدة طلابية متاحة (تقدير indoor)
  const candidates = Object.values(graph.nodes).filter(n => n.accessStatus === 'STUDENT_ACCESS');
  // بدون بيانات WiFi/BLE لا يمكن توزيع دقيق؛ نستخدم المدخل كبداية تقدير آمنة
  return {
    nodeId: entranceNode.id,
    x: entranceNode.x,
    y: entranceNode.y,
    labelAr: entranceNode.labelAr,
    distanceMeters: 0
  };
}
