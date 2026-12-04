/**
 * هوك الموقع الحي (Live Location Hook)
 * مصدر الموقع:
 * - داخلتطبيق Android (Capacitor): إضافة @capacitor/geolocation الرسمية (أذونات نظام أصلية)
 * - في المتصفح: navigator.geolocation الافتراضي
 * إدارة حالات كاملة: off | starting | active | denied | unsupported | error
 * تنظيف كامل للمُراقب عند تركيب/إلغاء — فضّل التتبع الأمامي فقط (لا خلفية).
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';

const isNative = () => Capacitor.isNativePlatform();

export default function useLiveLocation() {
  const [status, setStatus] = useState('off');
  const [fix, setFix] = useState(null); // { lat, lng, accuracy, timestamp, heading? }
  const [error, setError] = useState(null);
  const watchIdRef = useRef(null); // navigator.watchId | Capacitor callback id

  const stop = useCallback(() => {
    if (watchIdRef.current === null) return;
    if (isNative()) {
      try { Geolocation.clearWatch({ id: watchIdRef.current }); } catch { /* تجاهل */ }
    } else if (navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
    }
    watchIdRef.current = null;
    setStatus('off');
    setFix(null);
    setError(null);
  }, []);

  const applyError = useCallback((code) => {
    if (code === 'PERMISSION_DENIED' || code === 'PERMISSION_DENIED_PLUGIN') {
      setStatus('denied');
      setError('تم رفض إذن الموقع. فعّل إذن «الموقع» من إعدادات التطبيق ثم أعد المحاولة.');
    } else if (code === 'POSITION_UNAVAILABLE' || code === 'DEVICE_SETTINGS') {
      setStatus('error');
      setError('لا يمكن تحديد موقعك حالياً. تأكد من تفعيل خدمة GPS على جهازك.');
    } else if (code === 'TIMEOUT') {
      setStatus('error');
      setError('انتهت مهلة تحديد الموقع. حاول مرة أخرى في مكان مكشوف.');
    } else {
      setStatus('error');
      setError('خطأ غير متوقع أثناء تحديد الموقع.');
    }
  }, []);

  const start = useCallback(() => {
    if (watchIdRef.current !== null) return; // تشغيل مزدوج؟ لا

    setStatus('starting');
    setError(null);

    if (isNative()) {
      // مسار Capacitor: طلب الأذونات النظام أولًا (Android runtime permission flow)
      let cancelled = false;
      (async () => {
        try {
          const perm = await Geolocation.checkPermissions();
          let p = perm?.location;
          if (p !== 'granted') {
            const req = await Geolocation.requestPermissions();
            p = req?.location;
          }
          if (p !== 'granted') {
            if (!cancelled) applyError('PERMISSION_DENIED');
            return;
          }
          const id = await Geolocation.watchPosition(
            { enableHighAccuracy: true, maximumAge: 10000, timeout: 15000 },
            (pos, err) => {
              if (cancelled) return;
              if (err) {
                applyError(err.code || err.message?.includes('permission') ? 'PERMISSION_DENIED' : 'POSITION_UNAVAILABLE');
                return;
              }
              setFix({
                lat: pos.coords.latitude,
                lng: pos.coords.longitude,
                accuracy: pos.coords.accuracy,
                heading: pos.coords.heading,
                timestamp: pos.timestamp
              });
              setStatus('active');
            }
          );
          if (cancelled) { Geolocation.clearWatch({ id }); return; }
          watchIdRef.current = id;
        } catch (e) {
          if (!cancelled) {
            // Android: GPS قد يكون معطلاً (DEVICE_SETTINGS) — رسالة صادقة
            applyError(e?.code !== undefined ? e.code : 'POSITION_UNAVAILABLE');
          }
        }
      })();
      // تنظيف على المستوى المنطقي
      const cleanup = () => { cancelled = true; };
      return cleanup;
    }

    // مسار الويب
    if (!('geolocation' in navigator)) {
      setStatus('unsupported');
      setError('المتصفح لا يدعم خدمة تحديد الموقع');
      return;
    }

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        setFix({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
          heading: pos.coords.heading,
          timestamp: pos.timestamp
        });
        setStatus('active');
      },
      (err) => {
        applyError(err.code === err.PERMISSION_DENIED ? 'PERMISSION_DENIED'
          : err.code === err.POSITION_UNAVAILABLE ? 'POSITION_UNAVAILABLE'
          : err.code === err.TIMEOUT ? 'TIMEOUT' : null);
      },
      {
        enableHighAccuracy: true,
        maximumAge: 10000,
        timeout: 15000
      }
    );
  }, [applyError]);

  // تنظيف عند إلغاء التركيب
  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null) {
        if (isNative()) {
          try { Geolocation.clearWatch({ id: watchIdRef.current }); } catch { /* تجاهل */ }
        } else if (navigator.geolocation) {
          navigator.geolocation.clearWatch(watchIdRef.current);
        }
        watchIdRef.current = null;
      }
    };
  }, []);

  return { status, fix, error, start, stop, isRunning: status === 'active' || status === 'starting' };
}
