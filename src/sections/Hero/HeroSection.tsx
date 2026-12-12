import React from 'react';
import { Link } from 'react-router-dom';
import { HERO_SECTION_CONTENT } from '../../constants/content';
import { trackCtaClick } from '../../tracking/trackingManager';
import { TrustSection } from './TrustSection';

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
        <div className="hero__background" aria-hidden="true" />
        <div className="hero__inner">
          <div className="hero__content">
            <p className="hero__eyebrow">{HERO_SECTION_CONTENT.eyebrow}</p>
            <h1 id="hero-title">{HERO_SECTION_CONTENT.title}</h1>
            <p className="hero__subtitle">{HERO_SECTION_CONTENT.subheadline}</p>
            <p className="hero__description">{HERO_SECTION_CONTENT.description}</p>
            <Link
              className="hero__cta"
              to="/apply"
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
              {HERO_SECTION_CONTENT.ctaLabel}
            </Link>
          </div>
          <div className="hero__visual" aria-hidden="true">
            <img
              className="hero__layer hero__flag"
              src="/assets/flag.webp"
              alt=""
              width={1000}
              height={512}
              loading="eager"
              decoding="async"
              referrerPolicy="no-referrer"
            />
            <img
              className="hero__layer hero__man"
              src="/assets/man.webp"
              alt=""
              width={1000}
              height={889}
              loading="eager"
              fetchPriority="high"
              decoding="sync"
              referrerPolicy="no-referrer"
            />
            <img
              className="hero__layer hero__visa"
              src="/assets/visa.webp"
              alt=""
              width={951}
              height={1100}
              loading="eager"
              decoding="async"
              referrerPolicy="no-referrer"
            />
            <div className="hero__visual-fade" />
          </div>
        </div>
      </section>

      <TrustSection />
    </>
  );
}
