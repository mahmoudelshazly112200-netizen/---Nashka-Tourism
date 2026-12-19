import React, { useEffect, useRef, useState } from 'react';
import { HERO_TRUST_RAIL } from '../../constants/content';
import { NASHKA_ARCH_ICON_REGISTRY } from '../../components/icons/NashkaArchIcons';

export function TrustSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [revealed, setRevealed] = useState(true);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof window === 'undefined') return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion || typeof IntersectionObserver === 'undefined') {
      setRevealed(true);
      return;
    }

    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.96) {
      setRevealed(true);
      return;
    }

    setRevealed(false);
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setRevealed(true);
          observer.disconnect();
        }
      },
      { threshold: 0.14 }
    );
    observer.observe(el);

    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="trust"
      dir="rtl"
      aria-label="الثقة في نشكا"
      data-revealed={revealed ? 'true' : 'false'}
      className="nk-trust nashka-scroll-target"
    >
      <div className="nk-container">
        <div className="nk-trust-pavilion">
          <ul data-testid="hero-trust-rail" className="nk-trust-grid" role="list">
            {HERO_TRUST_RAIL.map((pillar) => {
              const IconComponent = NASHKA_ARCH_ICON_REGISTRY[pillar.iconKey];
              const isFeatured = Boolean(pillar.featured);
              const cardClass = isFeatured
                ? 'nk-trust-card nk-trust-card--featured'
                : 'nk-trust-card';

              return (
                <li key={pillar.id} className={cardClass}>
                  <span className="nk-trust-icon" aria-hidden="true">
                    <IconComponent
                      className="nk-trust-svg"
                      variant={isFeatured ? 'dark' : 'light'}
                    />
                  </span>

                  <div className="nk-trust-body">
                    <span className="nk-trust-title">{pillar.title}</span>
                    <span className="nk-trust-accent-line" aria-hidden="true" />
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
