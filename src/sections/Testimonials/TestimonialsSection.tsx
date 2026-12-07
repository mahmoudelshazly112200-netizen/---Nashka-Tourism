import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Quote, Star } from 'lucide-react';
import { CustomerTestimonial } from '../../types/testimonial';
import {
  FEATURED_CUSTOMER_TESTIMONIALS,
  subscribeToPublicTestimonials,
} from '../../services/testimonialService';
import { NashkaReveal } from '../../components/ui/NashkaReveal';
import { NashkaSection } from '../../components/layout/NashkaSection';
import { SectionHeading } from '../../components/ui/SectionHeading';

function getVisibleCardsCount(viewportWidth: number): number {
  if (viewportWidth >= 1280) return 4;
  if (viewportWidth >= 1024) return 3;
  if (viewportWidth >= 768) return 2;
  return 1;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ع';
  if (parts.length === 1) return parts[0].slice(0, 1);
  return `${parts[0].slice(0, 1)}${parts[parts.length - 1].slice(0, 1)}`;
}

function TestimonialAvatar({ name, avatarUrl }: { name: string; avatarUrl: string }) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [avatarUrl]);

  if (!avatarUrl || hasError) {
    return (
      <span
        aria-hidden="true"
        className="w-[48px] h-[48px] lg:w-[52px] lg:h-[52px] rounded-full bg-[var(--color-primary)] border border-[var(--color-gold)]/60 text-[var(--color-text-inverse)] type-h3 flex items-center justify-center shrink-0 select-none"
      >
        {getInitials(name)}
      </span>
    );
  }

  return (
    <img
      src={avatarUrl}
      alt={name}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className="w-[48px] h-[48px] lg:w-[52px] lg:h-[52px] rounded-full object-cover object-top border border-[var(--color-gold)]/60 shrink-0 bg-[var(--color-primary)]"
    />
  );
}

export function TestimonialsSection() {
  const [liveTestimonials, setLiveTestimonials] = useState<CustomerTestimonial[]>([]);
  const [visibleCount, setVisibleCount] = useState<number>(() =>
    typeof window !== 'undefined' ? getVisibleCardsCount(window.innerWidth) : 4
  );
  const [activeIndex, setActiveIndex] = useState(0);

  const trackRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    const unsubscribe = subscribeToPublicTestimonials(
      (items) => {
        setLiveTestimonials(items);
      },
      () => {
        setLiveTestimonials([]);
      }
    );
    return unsubscribe;
  }, []);

  useEffect(() => {
    const handleResize = () => {
      setVisibleCount(getVisibleCardsCount(window.innerWidth));
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const displayedTestimonials =
    liveTestimonials.length > 0 ? liveTestimonials : FEATURED_CUSTOMER_TESTIMONIALS;

  const totalPositions = Math.max(1, displayedTestimonials.length - visibleCount + 1);
  const showPagination = displayedTestimonials.length > visibleCount;

  useEffect(() => {
    setActiveIndex((prev) => Math.min(prev, totalPositions - 1));
  }, [totalPositions]);

  const handleScrollSync = useCallback(() => {
    const track = trackRef.current;
    if (!track || displayedTestimonials.length === 0) return;

    const trackRight = track.getBoundingClientRect().right;
    let closestIdx = 0;
    let closestDistance = Number.POSITIVE_INFINITY;

    for (let i = 0; i < totalPositions; i += 1) {
      const cardEl = cardRefs.current[i];
      if (!cardEl) continue;
      const distance = Math.abs(cardEl.getBoundingClientRect().right - trackRight);
      if (distance < closestDistance) {
        closestDistance = distance;
        closestIdx = i;
      }
    }

    setActiveIndex(closestIdx);
  }, [displayedTestimonials.length, totalPositions]);

  const scrollToPosition = (index: number) => {
    const bounded = Math.max(0, Math.min(totalPositions - 1, index));
    const cardEl = cardRefs.current[bounded];
    if (cardEl) {
      cardEl.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
        inline: 'start',
      });
    }
    setActiveIndex(bounded);
  };

  return (
    <NashkaSection
      id="testimonials"
      ariaLabelledBy="testimonials-heading"
      variant="primary"
      surface="dark"
    >
      <SectionHeading
        id="testimonials-heading"
        title="آراء عملائنا"
        tone="dark"
      />

        {/* Responsive RTL Track */}
        <NashkaReveal delay={0.04}>
          <div
            ref={trackRef}
            onScroll={handleScrollSync}
            data-testid="testimonials-track"
            role="region"
            aria-roledescription={showPagination ? 'carousel' : undefined}
            aria-label="آراء عملائنا"
            className="flex flex-row items-stretch gap-[12px] md:gap-[20px] lg:gap-[24px] overflow-x-auto snap-x snap-mandatory scroll-smooth pb-[4px] [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {displayedTestimonials.map((item, idx) => (
              <article
                key={item.id}
                ref={(el) => {
                  cardRefs.current[idx] = el;
                }}
                data-testid="testimonial-card"
                className={[
                  'snap-start shrink-0 md:w-[calc((100%-20px)/2)] lg:w-[calc((100%-48px)/3)] xl:w-[calc((100%-72px)/4)] bg-[var(--color-primary-hover)] hover:bg-[var(--color-surface-dark-card)] border border-white/15 hover:border-[var(--color-gold)]/75 rounded-[16px] p-[var(--card-padding)] shadow-[var(--shadow-dark-card)] transition-colors duration-200 flex flex-col justify-between text-right',
                  displayedTestimonials.length > 1 ? 'w-[86%] sm:w-[76%]' : 'w-full',
                ].join(' ')}
              >
                <div>
                  {/* Top Row: Circular Portrait + Customer Name & Rating + Architectural Quote Mark */}
                  <header className="flex items-start justify-between gap-[12px]">
                    <div className="flex items-center gap-[12px] min-w-0 flex-1">
                      <TestimonialAvatar name={item.customerName} avatarUrl={item.avatarUrl} />

                      <div className="min-w-0 flex-1">
                        <h3 className="m-0 type-h3 text-[var(--color-text-inverse)] break-words">
                          {item.customerName}
                        </h3>

                        <div
                          className="mt-[4px] flex items-center gap-[4px]"
                          aria-label={`تقييم ${item.rating} من 5 نجوم`}
                        >
                          {Array.from({ length: 5 }).map((_, starIdx) => {
                            const isFilled = starIdx < item.rating;
                            return (
                              <Star
                                key={starIdx}
                                aria-hidden="true"
                                className={[
                                  'w-[15px] h-[15px] shrink-0',
                                  isFilled
                                    ? 'fill-[var(--color-gold-star)] text-[var(--color-gold-star)]'
                                    : 'fill-transparent text-white/25',
                                ].join(' ')}
                                strokeWidth={1.8}
                              />
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    <Quote
                      aria-hidden="true"
                      className="w-[20px] h-[20px] text-[var(--color-gold)]/75 shrink-0 mt-[2px]"
                      strokeWidth={1.8}
                    />
                  </header>

                  {/* Testimonial Quote */}
                  <blockquote className="m-0 mt-[16px] pt-[16px] border-t border-white/10 type-body text-[var(--color-surface-dark-divider)] text-right">
                    {item.quote}
                  </blockquote>
                </div>
              </article>
            ))}
          </div>

          {/* RTL Carousel Controls & Dots Only When Scrollable */}
          {showPagination && (
            <div className="mt-[20px] md:mt-[28px] flex items-center justify-center gap-[8px]">
              <button
                type="button"
                aria-label="التقييم السابق"
                disabled={activeIndex <= 0}
                onClick={() => scrollToPosition(activeIndex - 1)}
                className="inline-flex items-center justify-center w-[44px] h-[44px] rounded-[12px] border border-white/25 bg-[var(--color-primary-hover)] hover:bg-[var(--color-primary)] hover:border-[var(--color-gold)] disabled:opacity-45 text-[var(--color-text-inverse)] cursor-pointer disabled:cursor-not-allowed transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus-ring-dark)]"
              >
                <ChevronRight className="w-[18px] h-[18px]" strokeWidth={2.2} aria-hidden="true" />
              </button>

              <div
                data-testid="testimonials-dots"
                className="flex items-center justify-center gap-[2px]"
                role="tablist"
                aria-label="التنقل بين آراء العملاء"
              >
                {Array.from({ length: totalPositions }).map((_, dotIdx) => {
                  const isActive = dotIdx === activeIndex;
                  return (
                    <button
                      key={dotIdx}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-label={`عرض التقييم ${dotIdx + 1}`}
                      onClick={() => scrollToPosition(dotIdx)}
                      className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] p-2 bg-transparent border-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus-ring-dark)]"
                    >
                      <span
                        className={[
                          'block h-[8px] rounded-full transition-all duration-200',
                          isActive
                            ? 'w-[24px] bg-[var(--color-gold)]'
                            : 'w-[8px] bg-white/50 hover:bg-[var(--color-gold)]',
                        ].join(' ')}
                      />
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                aria-label="التقييم التالي"
                disabled={activeIndex >= totalPositions - 1}
                onClick={() => scrollToPosition(activeIndex + 1)}
                className="inline-flex items-center justify-center w-[44px] h-[44px] rounded-[12px] border border-white/25 bg-[var(--color-primary-hover)] hover:bg-[var(--color-primary)] hover:border-[var(--color-gold)] disabled:opacity-45 text-[var(--color-text-inverse)] cursor-pointer disabled:cursor-not-allowed transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus-ring-dark)]"
              >
                <ChevronLeft className="w-[18px] h-[18px]" strokeWidth={2.2} aria-hidden="true" />
              </button>
            </div>
          )}
        </NashkaReveal>
    </NashkaSection>
  );
}
