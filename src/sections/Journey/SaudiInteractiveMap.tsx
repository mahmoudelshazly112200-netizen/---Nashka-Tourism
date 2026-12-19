import React from 'react';
import { JourneyDestinationCardItem } from '../../types/visa';

interface MapPinCoord {
  id: string;
  city: string;
  region: string;
  x: number;
  y: number;
  labelOffsetX: number;
  labelOffsetY: number;
  textAnchor: 'start' | 'end' | 'middle';
}

const SAUDI_MAP_PINS: readonly MapPinCoord[] = [
  {
    id: 'dest-alula',
    city: 'العُلا',
    region: 'شمال غرب المملكة',
    x: 132,
    y: 122,
    labelOffsetX: -12,
    labelOffsetY: -6,
    textAnchor: 'end',
  },
  {
    id: 'dest-madinah',
    city: 'المدينة المنورة',
    region: 'منطقة المدينة',
    x: 156,
    y: 178,
    labelOffsetX: 12,
    labelOffsetY: -4,
    textAnchor: 'start',
  },
  {
    id: 'dest-jeddah',
    city: 'جدة',
    region: 'ساحل البحر الأحمر',
    x: 146,
    y: 238,
    labelOffsetX: -13,
    labelOffsetY: 5,
    textAnchor: 'end',
  },
  {
    id: 'dest-makkah',
    city: 'مكة المكرمة',
    region: 'المشاعر المقدسة',
    x: 172,
    y: 250,
    labelOffsetX: 12,
    labelOffsetY: 12,
    textAnchor: 'start',
  },
  {
    id: 'dest-riyadh',
    city: 'الرياض',
    region: 'العاصمة',
    x: 286,
    y: 196,
    labelOffsetX: 0,
    labelOffsetY: -16,
    textAnchor: 'middle',
  },
] as const;

const ROUTE_SEGMENTS: ReadonlyArray<readonly [string, string]> = [
  ['dest-riyadh', 'dest-madinah'],
  ['dest-riyadh', 'dest-makkah'],
  ['dest-riyadh', 'dest-alula'],
  ['dest-alula', 'dest-madinah'],
  ['dest-madinah', 'dest-makkah'],
  ['dest-makkah', 'dest-jeddah'],
];

interface SaudiInteractiveMapProps {
  destinations: JourneyDestinationCardItem[];
  activeId: string;
  onSelect: (id: string) => void;
}

export function SaudiInteractiveMap({
  destinations,
  activeId,
  onSelect,
}: SaudiInteractiveMapProps) {
  const activeDest =
    destinations.find((d) => d.id === activeId) ?? destinations[0];
  const activePin = SAUDI_MAP_PINS.find((p) => p.id === activeDest?.id);
  const pinById = new Map(SAUDI_MAP_PINS.map((p) => [p.id, p]));

  const buildArcPath = (fromId: string, toId: string) => {
    const a = pinById.get(fromId);
    const b = pinById.get(toId);
    if (!a || !b) return '';
    const midX = (a.x + b.x) / 2;
    const midY = (a.y + b.y) / 2 - 14;
    return `M ${a.x} ${a.y} Q ${midX} ${midY} ${b.x} ${b.y}`;
  };

  return (
    <div className="nk-saudi-map-shell" dir="rtl">
      <div className="nk-saudi-map-head">
        <p className="nk-saudi-map-kicker">خريطة الوجهات</p>
        <p className="nk-saudi-map-hint">اختر مدينة لاستكشاف معالمها</p>
      </div>

      <div className="nk-saudi-map-viewport">
        <svg
          viewBox="0 0 460 390"
          className="nk-saudi-map-svg"
          role="group"
          aria-label="خريطة تفاعلية لوجهات السياحة في المملكة العربية السعودية"
        >
          {/* Subtle architectural compass grid rings */}
          <circle
            cx="236"
            cy="202"
            r="158"
            fill="none"
            stroke="var(--color-ivory-border)"
            strokeWidth="1"
            strokeDasharray="3 6"
          />
          <circle
            cx="236"
            cy="202"
            r="108"
            fill="none"
            stroke="var(--color-ivory-border)"
            strokeWidth="0.8"
          />

          {/* Refined geographic silhouette of the Kingdom of Saudi Arabia */}
          <path
            d="M84 64 L118 54 L154 64 L190 56 L222 72 L254 90 L292 108 L328 118 L342 138 L344 166 L360 186 L378 202 L408 214 L416 244 L394 274 L350 296 L300 318 L244 334 L218 338 L206 318 L184 298 L166 278 L142 252 L126 220 L114 188 L100 156 L82 126 L68 100 L66 80 Z"
            fill="var(--color-white)"
            stroke="var(--color-primary)"
            strokeOpacity="0.22"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          {/* Subtle inner contour highlight */}
          <path
            d="M92 74 L120 65 L154 74 L188 67 L216 82 L248 98 L286 116 L320 126 L332 142 L334 168 L350 189 L368 205 L396 216 L402 242 L383 266 L343 287 L295 308 L240 323 L222 326 L211 310 L191 292 L173 272 L150 247 L135 216 L123 185 L110 154 L92 124 L79 101 L77 86 Z"
            fill="var(--color-ivory)"
            fillOpacity="0.65"
            stroke="var(--color-gold)"
            strokeOpacity="0.22"
            strokeWidth="0.9"
            strokeLinejoin="round"
          />

          {/* Air-route trajectories connecting destinations */}
          {ROUTE_SEGMENTS.map(([fromId, toId]) => {
            const isConnected = fromId === activeId || toId === activeId;
            return (
              <path
                key={`${fromId}-${toId}`}
                d={buildArcPath(fromId, toId)}
                fill="none"
                stroke={isConnected ? 'var(--color-gold)' : 'var(--color-primary)'}
                strokeOpacity={isConnected ? 0.85 : 0.16}
                strokeWidth={isConnected ? 1.8 : 1}
                strokeDasharray={isConnected ? '4 4' : '3 5'}
                strokeLinecap="round"
                className="nk-saudi-map-route"
              />
            );
          })}

          {/* Interactive City Pins */}
          {SAUDI_MAP_PINS.map((pin) => {
            const isActive = pin.id === activeId;
            return (
              <g
                key={pin.id}
                role="button"
                tabIndex={0}
                aria-label={`استكشف ${pin.city}`}
                aria-pressed={isActive}
                onClick={() => onSelect(pin.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelect(pin.id);
                  }
                }}
                className={
                  isActive
                    ? 'nk-saudi-map-pin nk-saudi-map-pin--active'
                    : 'nk-saudi-map-pin'
                }
              >
                <circle
                  cx={pin.x}
                  cy={pin.y}
                  r={isActive ? 17 : 11}
                  fill="var(--color-gold)"
                  fillOpacity={isActive ? 0.18 : 0.08}
                  className="nk-saudi-map-pin__halo"
                />
                <circle
                  cx={pin.x}
                  cy={pin.y}
                  r={isActive ? 6.5 : 5}
                  fill={isActive ? 'var(--color-gold)' : 'var(--color-primary)'}
                  stroke="var(--color-white)"
                  strokeWidth="2"
                />
                <text
                  x={pin.x + pin.labelOffsetX}
                  y={pin.y + pin.labelOffsetY}
                  textAnchor={pin.textAnchor}
                  className={
                    isActive
                      ? 'nk-saudi-map-label nk-saudi-map-label--active'
                      : 'nk-saudi-map-label'
                  }
                >
                  {pin.city}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Synchronized compact destination selector buttons for rapid touch/mobile exploration */}
      <div className="nk-saudi-map-tabs" role="tablist" aria-label="اختر الوجهة">
        {destinations.map((dest) => {
          const isActive = dest.id === activeId;
          return (
            <button
              key={dest.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSelect(dest.id)}
              className={
                isActive
                  ? 'nk-saudi-map-tab nk-saudi-map-tab--active'
                  : 'nk-saudi-map-tab'
              }
            >
              {dest.city}
            </button>
          );
        })}
      </div>

      {activeDest && activePin && (
        <div className="nk-saudi-map-summary" aria-live="polite">
          <span className="nk-saudi-map-summary-region">{activePin.region}</span>
          <strong className="nk-saudi-map-summary-city">{activeDest.city}</strong>
          <span className="nk-saudi-map-summary-desc">{activeDest.landmark}</span>
        </div>
      )}
    </div>
  );
}
