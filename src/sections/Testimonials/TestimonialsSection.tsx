import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Star } from 'lucide-react';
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
      <span
        aria-hidden="true"
        className="nk-quote-avatar nk-quote-avatar--initials"
      >
        {getInitials(name)}
      </span>
    );
  }

  return (
    <img
      src={avatarUrl}
      alt={`صورة العميل ${name}`}
      width={48}
      height={48}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className="nk-quote-avatar object-top"
    />
  );
}

export function TestimonialsSection() {
  const [verifiedTestimonials, setVerifiedTestimonials] = useState<
    CustomerTestimonial[]
  >([]);
  const [activeIndex, setActiveIndex] = useState(0);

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

  // Hide the entire section when no genuine approved testimonials are available.
  if (verifiedTestimonials.length === 0) {
    return null;
  }

  const total = verifiedTestimonials.length;
  const safeIndex = Math.min(activeIndex, total - 1);
  const current = verifiedTestimonials[safeIndex];
  const currentNum = String(safeIndex + 1).padStart(2, '0');
  const totalNum = String(total).padStart(2, '0');

  const goTo = (index: number) => {
    setActiveIndex(((index % total) + total) % total);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (total <= 1) return;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      goTo(safeIndex + 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      goTo(safeIndex - 1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      goTo(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      goTo(total - 1);
    }
  };

  return (
    <SectionWrapper
      id="testimonials"
      variant="primary"
      surface="subtle"
      layoutPattern="featured"
      className="nashka-testimonials nk-quote-section"
      ariaLabelledBy="testimonials-heading"
    >
      <SectionHeader
        id="testimonials-heading"
        title="آراء عملائنا"
        headingVariant="featured"
        goldRule
        align="center"
        reveal
      />

      <NashkaReveal delay={0.04}>
        <div
          dir="rtl"
          className="nk-quote-stage"
          role="region"
          aria-roledescription="carousel"
          aria-label="اقتباسات عملاء معتمدة"
          tabIndex={0}
          onKeyDown={handleKeyDown}
        >
          <article
            key={current.id}
            data-testid="testimonial-card"
            className="nk-quote-card"
            aria-live="polite"
          >
            <SignatureQuoteMark className="nk-quote-mark" />

            <blockquote className="nk-quote-text m-0">
              {current.quote}
            </blockquote>

            <div className="nk-quote-rule" aria-hidden="true" />

            <footer className="nk-quote-attribution">
              <VerifiedAvatar
                name={current.customerName}
                avatarUrl={current.avatarUrl}
              />

              <div className="nk-quote-author">
                <h3 className="nk-quote-name m-0">{current.customerName}</h3>
                <div
                  className="nk-quote-stars"
                  role="img"
                  aria-label={`تقييم ${current.rating} من 5 نجوم`}
                >
                  {Array.from({ length: 5 }).map((_, starIdx) => {
                    const isFilled = starIdx < current.rating;
                    return (
                      <Star
                        key={starIdx}
                        aria-hidden="true"
                        className={
                          isFilled
                            ? 'nk-quote-star nk-quote-star--filled'
                            : 'nk-quote-star nk-quote-star--empty'
                        }
                        strokeWidth={1.6}
                      />
                    );
                  })}
                </div>
              </div>
            </footer>
          </article>

          {total > 1 && (
            <nav
              className="nk-quote-nav"
              aria-label="التنقل بين آراء العملاء"
            >
              <button
                type="button"
                onClick={() => goTo(safeIndex - 1)}
                aria-label="الرأي السابق"
                className="nk-quote-btn"
              >
                <ChevronRight
                  className="nk-quote-btn-icon"
                  strokeWidth={1.9}
                  aria-hidden="true"
                />
              </button>

              <span className="nk-quote-counter" aria-live="polite">
                <bdi dir="ltr" className="font-nums">
                  {currentNum} / {totalNum}
                </bdi>
              </span>

              <button
                type="button"
                onClick={() => goTo(safeIndex + 1)}
                aria-label="الرأي التالي"
                className="nk-quote-btn"
              >
                <ChevronLeft
                  className="nk-quote-btn-icon"
                  strokeWidth={1.9}
                  aria-hidden="true"
                />
              </button>
            </nav>
          )}
        </div>
      </NashkaReveal>
    </SectionWrapper>
  );
}
