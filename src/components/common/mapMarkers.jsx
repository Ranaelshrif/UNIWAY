/**
 * عناصر علامات الخريطة المشتركة (SVG Map Markers)
 * - UserPuck: علامة المستخدم (شخص أخضر بأسلوب Google Maps)
 * - DestinationPin: علامة الوجهة (أخضر التحديد)
 * كلاهما مكونات SVG تُرسم داخل مساحة <svg> للخريطة
 */

import React from 'react';

/**
 * علامة موقع المستخدم الحالي
 * @param {number} x,y إحداثيات SVG
 * @param {number} accuracyRadius نصف قطر دقة الموقع (SVG units) — 0 لإخفاء دائرة الدقة
 * @param {string} color لون العلامة (افتراضي أخضر موقعي)
 */
export function UserPuck({ x, y, accuracyRadius = 0, color = '#22c55e', label, scale = 1 }) {
  return (
    <g transform={`translate(${x}, ${y})${scale !== 1 ? ` scale(${scale})` : ''}`} pointerEvents="none">
      {/* دائرة دقة الموقع (Accuracy Halo) */}
      {accuracyRadius > 0 && (
        <circle r={accuracyRadius} fill={color} opacity="0.15" />
      )}

      {/* هالة نابضة */}
      <circle
        r="26"
        fill={color}
        opacity="0.35"
        className="animate-ping"
        style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
      />
      <circle
        r="16"
        fill={color}
        opacity="0.45"
        className="animate-pulse"
        style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
      />

      {/* جسم العلامة: دائرة بيضاء + شخص أخضر */}
      <circle r="11" fill="#ffffff" />
      <circle r="9" fill={color} stroke="#ffffff" strokeWidth="2" />

      {/* أيقونة الشخص (رأس + كتفان) */}
      <g fill="#ffffff">
        <circle cx="0" cy="-2.6" r="2.6" />
        <path d="M -4.4 4.2 Q -4.4 -0.4 0 -0.4 Q 4.4 -0.4 4.4 4.2 Z" />
      </g>

      {/* شريط الاسم الاختياري */}
      {label && (
        <g transform="translate(0, -34)">
          <rect
            x={-label.length * 3.6 - 8}
            y="-11"
            width={label.length * 7.2 + 16}
            height="20"
            rx="10"
            fill="#1f2937"
            opacity="0.9"
          />
          <text y="4" fill="#ffffff" fontSize="12" fontWeight="bold" textAnchor="middle">
            {label}
          </text>
        </g>
      )}
    </g>
  );
}

/**
 * علامة الوجهة الحالية (دبوس أخضر بارز)
 * @param {number} x,y إحداثيات SVG
 * @param {string} label نص الشريط أعلى الدبوس
 */
export function DestinationPin({ x, y, label, scale = 1 }) {
  return (
    <g transform={`translate(${x}, ${y})${scale !== 1 ? ` scale(${scale})` : ''}`} pointerEvents="none">
      {/* هالة نابضة خضراء */}
      <circle
        cy="-30"
        r="24"
        fill="#4F6B57"
        opacity="0.3"
        className="animate-ping"
        style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
      />
      <circle
        cy="-30"
        r="14"
        fill="#4F6B57"
        opacity="0.25"
        className="animate-pulse"
        style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
      />

      {/* شريط الاسم */}
      {label && (
        <g transform="translate(0, -66)">
          <rect
            x={-label.length * 3.6 - 8}
            y="-11"
            width={label.length * 7.2 + 16}
            height="20"
            rx="10"
            fill="#4F6B57"
          />
          <text y="4" fill="#ffffff" fontSize="12" fontWeight="bold" textAnchor="middle">
            {label}
          </text>
        </g>
      )}

      {/* دبوس تيير-دروب أحمر */}
      <path
        d="M 0 4 C -11 -12 -16 -20 -16 -30 A 16 16 0 1 1 16 -30 C 16 -20 11 -12 0 4 Z"
        fill="#4F6B57"
        stroke="#ffffff"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      {/* نقطة مركزية بيضاء */}
      <circle cy="-30" r="5.5" fill="#ffffff" />
    </g>
  );
}
