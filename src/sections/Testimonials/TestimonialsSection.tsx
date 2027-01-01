import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BadgeCheck, ChevronLeft, ChevronRight, Star } from 'lucide-react';
import { CustomerTestimonial } from '../../types/testimonial';
import { subscribeToPublicTestimonials } from '../../services/testimonialService';
import { SectionHeader, SectionWrapper } from '../../components/layout';
import { NashkaReveal } from '../../components/ui/NashkaReveal';
import { SignatureQuoteMark } from '../../components/ui/NashkaSignatureShapes';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ع';
  if (parts.length === 1) return parts[0].slice(0, 1);
  return `${parts[0].slice(0, 1)}${parts[parts.length - 1].slice(0, 1)}`;
}

function VerifiedAvatar({
  name,
  avatarUrl,
}: {
  name: string;
  avatarUrl: string;
}) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [avatarUrl]);

  if (!avatarUrl || hasError) {
    return (
      <span aria-hidden="true" className="nt-avatar">
        {getInitials(name)}
      </span>
    );
  }

  return (
    <span className="nt-avatar">
      <img
        src={avatarUrl}
        alt={`صورة العميل ${name}`}
        width={48}
        height={48}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setHasError(true)}
        className="object-top"
      />
    </span>
  );
}

export function TestimonialsSection() {
  const [verifiedTestimonials, setVerifiedTestimonials] = useState<
    CustomerTestimonial[]
  >([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Array<HTMLElement | null>>([]);
  const scrollRafRef = useRef<number | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeToPublicTestimonials(
      (items) => {
        // Strictly display only genuine, consented, approved-for-publication reviews.
        // Never fall back to illustrative/preview samples.
        const approved = items.filter(
          (item) =>
            !item.isPreviewSample &&
            !item.softDelete &&
            item.isVisible === true &&
            item.consentConfirmed === true &&
            item.customerName.trim().length > 0 &&
            item.quote.trim().length > 0
        );
        setVerifiedTestimonials(approved);
        setActiveIndex(0);
      },
      () => {
        setVerifiedTestimonials([]);
      }
    );
    return unsubscribe;
  }, []);

  const total = verifiedTestimonials.length;
  const safeIndex = total > 0 ? Math.min(activeIndex, total - 1) : 0;

  const scrollToCard = useCallback(
    (index: number) => {
      if (total === 0) return;
      const clamped = Math.max(0, Math.min(index, total - 1));
      setActiveIndex(clamped);

      const targetCard = cardRefs.current[clamped];
      if (!targetCard) return;

      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      targetCard.scrollIntoView({
        behavior: prefersReduced ? 'auto' : 'smooth',
        inline: 'start',
        block: 'nearest',
      });
    },
    [total]
  );

  const handleTrackScroll = () => {
    if (scrollRafRef.current !== null) return;
    scrollRafRef.current = window.requestAnimationFrame(() => {
      scrollRafRef.current = null;
      const track = trackRef.current;
      if (!track || total <= 1) return;

      const trackRect = track.getBoundingClientRect();
      // In RTL, the active start edge is the right edge of the viewport track.
      let closestIdx = 0;
      let minDist = Number.POSITIVE_INFINITY;

      cardRefs.current.forEach((card, idx) => {
        if (!card) return;
        const rect = card.getBoundingClientRect();
        const dist = Math.abs(trackRect.right - rect.right);
        if (dist < minDist) {
          minDist = dist;
          closestIdx = idx;
        }
      });

      setActiveIndex(closestIdx);
    });
  };

  useEffect(() => {
    return () => {
      if (scrollRafRef.current !== null) {
        window.cancelAnimationFrame(scrollRafRef.current);
      }
    };
  }, []);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (total <= 1) return;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      scrollToCard(safeIndex + 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      scrollToCard(safeIndex - 1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      scrollToCard(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      scrollToCard(total - 1);
    }
  };

  // Hide the entire section when no genuine approved testimonials are available.
  if (verifiedTestimonials.length === 0) {
    return null;
  }

  return (
    <SectionWrapper
      id="testimonials"
      variant="primary"
      surface="subtle"
      layoutPattern="featured"
      containerClassName="nt-container"
      className="nashka-testimonials"
      ariaLabelledBy="testimonials-heading"
    >
      <SectionHeader
        id="testimonials-heading"
        title="آراء عملائنا"
        description="تجارب حقيقية لعملاء وثقوا في نشكا لإتمام تأشيرتهم بوضوح وسهولة."
        headingVariant="featured"
        goldRule
        align="center"
        spacing="none"
        className="nt-heading"
        reveal
      />

      <NashkaReveal delay={0.04}>
        <div
          dir="rtl"
          className="nt-carousel"
          role="region"
          aria-roledescription="carousel"
          aria-label="آراء عملاء معتمدة"
        >
          <div
            ref={trackRef}
            className="nt-track"
            tabIndex={0}
            onScroll={handleTrackScroll}
            onKeyDown={handleKeyDown}
          >
            {verifiedTestimonials.map((item, idx) => {
              const ratingValue = Math.max(1, Math.min(5, Math.round(item.rating)));
              return (
                <article
                  key={item.id}
                  ref={(el) => {
                    cardRefs.current[idx] = el;
                  }}
                  data-testid="testimonial-card"
                  className="nt-card"
                >
                  <div className="nt-customer">
                    <VerifiedAvatar
                      name={item.customerName}
                      avatarUrl={item.avatarUrl}
                    />
                    <div className="nt-customer-info">
                      <h3 className="nt-customer-name">{item.customerName}</h3>
                    </div>
                  </div>

                  <div
                    className="nt-rating"
                    role="img"
                    aria-label={`تقييم ${ratingValue} من 5 نجوم`}
                  >
                    {Array.from({ length: 5 }).map((_, starIdx) => {
                      const isFilled = starIdx < ratingValue;
                      return (
                        <Star
                          key={starIdx}
                          aria-hidden="true"
                          className={isFilled ? 'nt-star' : 'nt-star is-empty'}
                          strokeWidth={1.6}
                        />
                      );
                    })}
                  </div>

                  <blockquote className="nt-review">
                    <SignatureQuoteMark className="nt-quote-icon" />
                    <p>{item.quote}</p>
                  </blockquote>

                  <footer className="nt-card-footer">
                    <span className="nt-verified">
                      <BadgeCheck aria-hidden="true" strokeWidth={1.9} />
                      <span>عميل موثّق</span>
                    </span>
                  </footer>
                </article>
              );
            })}
          </div>

          {total > 1 && (
            <nav
              className="nt-navigation"
              aria-label="التنقل بين آراء العملاء"
            >
              <button
                type="button"
                onClick={() => scrollToCard(safeIndex - 1)}
                disabled={safeIndex === 0}
                aria-label="الرأي السابق"
                className="nt-nav-button"
              >
                <ChevronRight strokeWidth={1.9} aria-hidden="true" />
              </button>

              <div className="nt-pagination" role="tablist" aria-label="شرائح آراء العملاء">
                {verifiedTestimonials.map((item, idx) => {
                  const isActive = idx === safeIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => scrollToCard(idx)}
                      aria-label={`الانتقال إلى رأي ${idx + 1} من ${total}`}
                      aria-current={isActive ? 'true' : undefined}
                      className={isActive ? 'nt-dot is-active' : 'nt-dot'}
                    />
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => scrollToCard(safeIndex + 1)}
                disabled={safeIndex >= total - 1}
                aria-label="الرأي التالي"
                className="nt-nav-button"
              >
                <ChevronLeft strokeWidth={1.9} aria-hidden="true" />
              </button>
            </nav>
          )}
        </div>
      </NashkaReveal>
    </SectionWrapper>
  );
}
