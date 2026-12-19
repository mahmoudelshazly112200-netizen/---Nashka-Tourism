import React, { useId } from 'react';
import { Link } from 'react-router-dom';
import { CustomerLayout } from '../layout/CustomerLayout';
import { Button } from '../ui/Button';
import {
  NavArrowRtlDuotoneIcon,
  NavWhatsappDuotoneIcon,
} from '../ui/NashkaDuotoneIcons';
import { CONTACT_CONFIG } from '../../constants/brand';
import { usePageMeta } from '../../hooks/usePageMeta';
import {
  trackCtaClick,
  trackWhatsAppClick,
} from '../../tracking/trackingManager';

export interface ServiceComingSoonProps {
  serviceKey: 'evisa' | 'umrah';
  serviceName: string;
  metaTitle: string;
  metaDescription: string;
  canonicalPath: string;
}

function ComingSoonArchEmblem({ serviceKey }: { serviceKey: 'evisa' | 'umrah' }) {
  const uid = useId().replace(/:/g, '');
  const archGradId = `nkSoonArch-${uid}`;
  const goldGradId = `nkSoonGold-${uid}`;

  return (
    <svg
      viewBox="0 0 112 112"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className="nk-soon-emblem"
    >
      <defs>
        <linearGradient
          id={archGradId}
          x1="20"
          y1="14"
          x2="92"
          y2="98"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="var(--primary)" />
          <stop offset="100%" stopColor="var(--primary-dark)" />
        </linearGradient>
        <linearGradient
          id={goldGradId}
          x1="34"
          y1="26"
          x2="78"
          y2="86"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="var(--color-gold-star)" />
          <stop offset="100%" stopColor="var(--gold)" />
        </linearGradient>
      </defs>

      {/* Outer calm architectural halo */}
      <circle
        cx="56"
        cy="56"
        r="51"
        fill="var(--color-white)"
        stroke="var(--color-ivory-border)"
        strokeWidth="1.2"
      />
      <circle
        cx="56"
        cy="56"
        r="43"
        stroke="var(--color-gold-border)"
        strokeWidth="1.1"
      />

      {/* Graceful pointed Saudi architectural archway */}
      <path
        d="M31 82V50C31 36.2 42.4 26.8 56 21C69.6 26.8 81 36.2 81 50V82"
        stroke={`url(#${archGradId})`}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M37 82V51.5C37 40.4 45.4 33 56 28.4C66.6 33 75 40.4 75 51.5V82"
        fill="var(--color-ivory)"
        stroke={`url(#${goldGradId})`}
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
      {/* Threshold plinth */}
      <path
        d="M25 82H87"
        stroke="var(--primary)"
        strokeWidth="1.75"
        strokeLinecap="round"
      />

      {/* Service-specific serene focal symbol */}
      {serviceKey === 'umrah' ? (
        <g>
          {/* Quiet crescent & lantern star */}
          <path
            d="M62.5 47.5A10.5 10.5 0 1 0 65 65.5A8.4 8.4 0 1 1 62.5 47.5Z"
            fill="var(--primary)"
          />
          <path
            d="M64 46L65.2 49.4L68.6 50.6L65.2 51.8L64 55.2L62.8 51.8L59.4 50.6L62.8 49.4L64 46Z"
            fill="var(--gold)"
          />
          <path
            d="M46 72H66"
            stroke="var(--gold)"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </g>
      ) : (
        <g>
          {/* Calm precision globe meridian & flight star */}
          <circle
            cx="56"
            cy="56"
            r="12"
            stroke="var(--primary)"
            strokeWidth="1.6"
          />
          <ellipse
            cx="56"
            cy="56"
            rx="5.5"
            ry="12"
            stroke="var(--gold)"
            strokeWidth="1.35"
          />
          <path
            d="M44.5 56H67.5"
            stroke="var(--gold)"
            strokeWidth="1.35"
            strokeLinecap="round"
          />
          <path
            d="M56 38.5L57.2 41.8L60.5 43L57.2 44.2L56 47.5L54.8 44.2L51.5 43L54.8 41.8L56 38.5Z"
            fill="var(--gold)"
          />
        </g>
      )}
    </svg>
  );
}

export function ServiceComingSoon({
  serviceKey,
  serviceName,
  metaTitle,
  metaDescription,
  canonicalPath,
}: ServiceComingSoonProps) {
  usePageMeta({
    title: metaTitle,
    description: metaDescription,
    canonicalPath,
    robots: 'noindex, follow',
  });

  return (
    <CustomerLayout>
      <section
        dir="rtl"
        lang="ar"
        aria-labelledby="coming-soon-title"
        className="nk-soon"
      >
        {/* Subtle architectural curved framing lines */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1200 640"
          preserveAspectRatio="xMidYMid slice"
          className="nk-soon-backdrop"
        >
          <path
            d="M120 640V320C120 120 330 24 600 24C870 24 1080 120 1080 320V640"
            fill="none"
            stroke="var(--color-ivory-border)"
            strokeWidth="1"
          />
          <path
            d="M240 640V340C240 185 400 104 600 104C800 104 960 185 960 340V640"
            fill="none"
            stroke="var(--color-gold-border)"
            strokeWidth="1"
            strokeOpacity="0.45"
          />
        </svg>

        <div className="nk-soon-card">
          <div className="nk-soon-kicker">
            <span className="nk-soon-rule" aria-hidden="true" />
            <span>{serviceName}</span>
            <span className="nk-soon-rule" aria-hidden="true" />
          </div>

          <div className="nk-soon-emblem-wrap">
            <ComingSoonArchEmblem serviceKey={serviceKey} />
          </div>

          <h1 id="coming-soon-title" className="nk-soon-title">
            قريبًا مع نشكا
          </h1>

          <p className="nk-soon-desc type-prose">
            نعمل على تطوير هذه الخدمة لنقدم لك تجربة أكثر سهولة وتميزًا.
          </p>

          <div className="nk-soon-notes" aria-label="حالة تجهيز الخدمة">
            <span>تصميم تجربة أكثر سلاسة</span>
            <span className="nk-soon-sep" aria-hidden="true">·</span>
            <span>مراجعة جودة الإجراءات</span>
            <span className="nk-soon-sep" aria-hidden="true">·</span>
            <span>الإطلاق قريبًا</span>
          </div>

          <div className="nk-soon-actions">
            <Button
              to="/apply"
              variant="primary"
              size="lg"
              onClick={() =>
                trackCtaClick({
                  button_name: `${serviceKey}_coming_soon_apply_tourist`,
                  button_location: `${serviceKey}_coming_soon`,
                  section_name: 'service_coming_soon',
                  event_source: `${serviceKey}_page`,
                  target_path: '/apply',
                })
              }
            >
              <span>قدّم على التأشيرة السياحية</span>
              <NavArrowRtlDuotoneIcon className="nk-btn__icon" aria-hidden="true" />
            </Button>

            <Button to="/" variant="secondary" size="lg">
              العودة للرئيسية
            </Button>
          </div>

          <div className="nk-soon-contact">
            <a
              href={CONTACT_CONFIG.getWhatsappHref()}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                trackWhatsAppClick({
                  button_name: `${serviceKey}_coming_soon_whatsapp`,
                  button_location: `${serviceKey}_coming_soon`,
                  section_name: 'service_coming_soon',
                  event_source: `${serviceKey}_page`,
                })
              }
              className="nk-soon-whatsapp"
            >
              <NavWhatsappDuotoneIcon className="w-[18px] h-[18px]" aria-hidden="true" />
              <span>للاستفسار، تواصل معنا عبر واتساب</span>
            </a>
          </div>
        </div>
      </section>
    </CustomerLayout>
  );
}
