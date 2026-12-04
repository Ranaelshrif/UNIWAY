/**
 * خدمة مزودي الموقع (Location Providers) — الخطوة 1 من نظام الملاحة الهجين
 * فصل مصادر الموقع عن محرك المسارات: المحرك يستهلك LocationFix فقط
 *
 * الوضع الفعلي بعد هذه الخطوة:
 * - GpsProvider: يغلف سلوك GPS الحالي كما هو (useLiveLocation → pushFix)
 * - QrProvider: stub صريح بحالة NOT_CONFIGURED — لا يوجد جدول QR بعد (موافقة منفصلة)
 * - BleProvider: stub صريح بحالة NOT_IMPLEMENTED — اختبار ميداني لاحق
 *
 * قواعد صارمة (اعتماد صاحبة المشروع):
 * - GPS لا يمنح confidence = 'exact' مطلقًا
 * - لا يُخترع أي nodeId / buildingId / إحداثية — القيمة null تعني «غير معروف»
 * - رمز QR لا يصبح موقعًا دقيقًا إلا بعد تحقق ناجح من مصدر موثوق
 */

import {
  LocationFix,
  LocationProvider,
  LocationSourceKind,
  QrCheckpointStatus
} from '../types/location.js';
import { isInsideAnnex, isInsideCampus } from '../data/campusOverviewData.js';

/* ------------------------------------------------------------------ */
/* سجل المزودين (Registry)                                             */
/* ------------------------------------------------------------------ */

const providers = new Map<string, LocationProvider>();

export function registerProvider(provider: LocationProvider): void {
  providers.set(provider.id, provider);
}

export function getProvider(id: string): LocationProvider | undefined {
  return providers.get(id);
}

export function listProviders(): LocationProvider[] {
  return Array.from(providers.values());
}

/**
 * اختيار الإصلاح الأعلى ثقة من كل المزودين النشطين:
 * exact > approx > coarse، وعند التعادل الأحدث زمنيًا.
 * لا يُخترع أي إصلاح: بلا مزودات صالحة تُعاد null.
 */
export function getBestFix(): LocationFix | null {
  const rank: Record<string, number> = { exact: 3, approx: 2, coarse: 1 };
  let best: LocationFix | null = null;
  providers.forEach(p => {
    if (!p.isReady()) return;
    const fix = p.getFix();
    if (!fix) return;
    if (
      !best ||
      rank[fix.confidence] > rank[best.confidence] ||
      (rank[fix.confidence] === rank[best.confidence] && fix.capturedAt > best.capturedAt)
    ) {
      best = fix;
    }
  });
  return best;
}

/* ------------------------------------------------------------------ */
/* GpsProvider — يغلف السلوك الحالي دون أي تغيير فيه                    */
/* ------------------------------------------------------------------ */

class GpsProvider implements LocationProvider {
  readonly id = 'gps-device';
  readonly kind: LocationSourceKind = 'gps';
  private latest: { lat: number; lng: number; accuracy?: number; at: number } | null = null;
  private listeners: Array<(fix: LocationFix | null) => void> = [];

  isReady(): boolean {
    return this.latest !== null;
  }

  /** يستقبل التحديث الخام من hook الموقع الحالي (useLiveLocation) — لا تغيير في السلوك */
  pushFix(lat: number, lng: number, accuracy?: number): void {
    this.latest = { lat, lng, accuracy, at: Date.now() };
    this.listeners.forEach(fn => fn(this.toFix()));
  }

  getFix(): LocationFix | null {
    return this.toFix();
  }

  subscribe(listener: (fix: LocationFix | null) => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(fn => fn !== listener);
    };
  }

  /**
   * GPS لا يُثق فيه إلا تقديريًا:
   * - داخل حدود الملحق → approx (نفس حدود isInsideAnnex القديمة المعلقة على المعايرة)
   * - داخل الحرم → approx
   * - خارجهما → coarse (موقع تقريبي فقط، صالح للخريطة الخارجية)
   * لا buildingId / floorKey / nodeId من GPS وحده — المعايرة (المرحلة 3) شرط اعتمادها.
   */
  private toFix(): LocationFix | null {
    if (!this.latest) return null;
    const insideAnnex = isInsideAnnex(this.latest.lat, this.latest.lng);
    const insideCampus = insideAnnex || isInsideCampus(this.latest.lat, this.latest.lng);
    return {
      kind: 'gps',
      geo: { lat: this.latest.lat, lng: this.latest.lng },
      accuracyMeters: this.latest.accuracy,
      confidence: insideCampus ? 'approx' : 'coarse',
      providerId: this.id,
      capturedAt: this.latest.at
    };
  }
}

export const gpsProvider = new GpsProvider();
registerProvider(gpsProvider);

/* ------------------------------------------------------------------ */
/* QrProvider — stub صريح: لا جدول QR بعد (موافقة منفصلة مطلوبة)         */
/* ------------------------------------------------------------------ */

class QrProvider implements LocationProvider {
  readonly id = 'qr-checkpoint';
  readonly kind: LocationSourceKind = 'qr';

  isReady(): boolean {
    // لا يوجد مصدر موثوق للرموز بعد — المزود غير جاهز عمدًا
    return false;
  }

  getFix(): LocationFix | null {
    return null;
  }

  /**
   * تحقق الرمز من مصدر موثوق — غير متاح في هذه الخطوة عمدًا.
   * القاعدة: الرمز يحمل code عشوائيًا فقط؛ البيانات (node_id/الحالة)
   * تُجلب من المصدر الموثوق (جدول + كاش محلي) عند اعتماد الخطوة 2.
   */
  resolveCheckpoint(_code: string): { status: QrCheckpointStatus; fix: LocationFix | null } {
    return { status: 'NOT_CONFIGURED', fix: null };
  }
}

export const qrProvider = new QrProvider();
registerProvider(qrProvider);

/* ------------------------------------------------------------------ */
/* BleProvider — stub: لا إنشاء نظام قبل الاختبار الميداني              */
/* ------------------------------------------------------------------ */

class BleProvider implements LocationProvider {
  readonly id = 'ble-beacon';
  readonly kind: LocationSourceKind = 'ble';

  isReady(): boolean {
    return false;
  }

  getFix(): LocationFix | null {
    return null;
  }
}

export const bleProvider = new BleProvider();
registerProvider(bleProvider);

/* ------------------------------------------------------------------ */
/* أدوات تحويل آمنة إلى LocationFix                                     */
/* ------------------------------------------------------------------ */

/** إصلاح QR مُتحقق منه — يُستدعى فقط بعد نجاح التحقق (المصدر هو من يمنح nodeId) */
export function makeQrFix(
  buildingId: string | null,
  floorKey: string | null,
  nodeId: string | null
): LocationFix {
  // nodeId يمرر كما ورد من المصدر الموثوق — المحرك يرفضه إن لم يوجد في الجراف
  return {
    kind: 'qr',
    buildingId: buildingId || undefined,
    floorKey: floorKey || undefined,
    nodeId: nodeId || undefined,
    // exact فقط مع عقدة جراف مُتحققة؛ نقطة بلا عقدة = موثوقة بمستوى المبنى/الدور (approx)
    confidence: nodeId ? 'exact' : 'approx',
    providerId: qrProvider.id,
    capturedAt: Date.now()
  };
}
