import React from 'react';
import { Link } from 'react-router-dom';
import { GENERATED_IMAGES, HERO_SECTION_CONTENT } from '../../constants/content';
import { trackCtaClick } from '../../tracking/trackingManager';
import { ArrowRtlLineIcon, SaudiCrestLineIcon } from './HeroIcons';
import { TrustSection } from './TrustSection';
import { SignatureFlightArcBackdrop } from '../../components/ui/NashkaSignatureShapes';

export function HeroSection() {
  return (
    <>
      <section
        id="hero"
        dir="rtl"
        lang="ar"
        aria-labelledby="hero-title"
        className="hero nashka-scroll-target"
      >
        <div className="hero__ambient" aria-hidden="true">
          <SignatureFlightArcBackdrop variant="hero" />
        </div>

        <div className="hero__inner">
          <div className="hero__content">
            <div className="hero__eyebrow-group">
              <div className="hero__eyebrow-row">
                <SaudiCrestLineIcon className="hero__eyebrow-icon" />
                <p className="hero__eyebrow">{HERO_SECTION_CONTENT.eyebrow}</p>
              </div>
              <span className="hero__eyebrow-rule" aria-hidden="true" />
            </div>

            <h1 id="hero-title">{HERO_SECTION_CONTENT.title}</h1>
            <p className="hero__subtitle">{HERO_SECTION_CONTENT.subheadline}</p>
            <p className="hero__description">{HERO_SECTION_CONTENT.description}</p>

            <div className="hero__actions">
              <Link
                className="hero__cta"
                to="/apply"
                aria-label={`${HERO_SECTION_CONTENT.ctaLabel} — التقديم على تأشيرة السياحة السعودية`}
                onClick={() =>
                  trackCtaClick({
                    button_name: 'hero_start_visa_application',
                    button_location: 'hero_primary_cta',
                    section_name: 'hero',
                    event_source: 'hero_section',
                    target_path: '/apply',
                  })
                }
              >
                <span>{HERO_SECTION_CONTENT.ctaLabel}</span>
                <ArrowRtlLineIcon className="hero__cta-icon" />
              </Link>
            </div>
          </div>

          <div className="hero__visual">
            <div className="hero__portal" aria-hidden="true">
              <span className="hero__portal-ring" />
              <span className="hero__portal-horizon" />
            </div>

            <figure className="hero__figure">
              <img
                className="hero__image"
                src={GENERATED_IMAGES.heroAmbassadorVisa}
                alt="مسافر يحمل نموذج تأشيرة السياحة السعودية المعتمدة عبر شركة نشكا للسياحة"
                width={1149}
                height={1368}
                sizes="(min-width: 1280px) 640px, (min-width: 768px) 48vw, 92vw"
                loading="eager"
                fetchPriority="high"
                decoding="sync"
                referrerPolicy="no-referrer"
              />
            </figure>
          </div>
        </div>
      </section>

      <TrustSection />
    </>
  );
}
