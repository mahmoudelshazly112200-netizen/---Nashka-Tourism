import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CustomerTestimonial } from '../../types/testimonial';
import {
  FEATURED_CUSTOMER_TESTIMONIALS,
  subscribeToPublicTestimonials,
} from '../../services/testimonialService';
import { SectionHeader, SectionWrapper } from '../../components/layout';
import { NashkaReveal } from '../../components/ui/NashkaReveal';
import {
  NavChevronLeftDuotoneIcon,
  NavChevronRightDuotoneIcon,
  NavStarDuotoneIcon,
} from '../../components/ui/NashkaDuotoneIcons';
import { SignatureQuoteMark } from '../../components/ui/NashkaSignatureShapes';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ع';
  if (parts.length === 1) return parts[0].slice(0, 1);
  return `${parts[0].slice(0, 1)}${parts[parts.length - 1].slice(0, 1)}`;
}

function TestimonialAvatar({
  name,
  avatarUrl,
  isIllustrative,
}: {
  name: string;
  avatarUrl: string;
  isIllustrative: boolean;
}) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [avatarUrl]);

  if (!avatarUrl || hasError) {
    return (
      <span
        aria-hidden="true"
        className="nk-testimonial-avatar nk-testimonial-avatar--fallback"
      >
        {getInitials(name)}
      </span>
    );
  }

  return (
    <img
      src={avatarUrl}
      alt={isIllustrative || !name.trim() ? 'صورة توضيحية لرأي عميل' : `صورة العميل ${name}`}
      width={44}
      height={44}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className="nk-testimonial-avatar object-top"
    />
  );
}

export function TestimonialsSection() {
  const [liveTestimonials, setLiveTestimonials] = useState<CustomerTestimonial[]>([]);
  const [activeSlide, setActiveSlide] = useState(0);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Array<HTMLElement | null>>([]);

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

  const displayedTestimonials =
    liveTestimonials.length > 0 ? liveTestimonials : FEATURED_CUSTOMER_TESTIMONIALS;

  const hasIllustrativeSamples = displayedTestimonials.some((item) => item.isPreviewSample);

  const syncActiveSlideOnScroll = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const trackRect = track.getBoundingClientRect();
    let closestIdx = 0;
    let minDistance = Number.POSITIVE_INFINITY;

    cardRefs.current.forEach((card, idx) => {
      if (!card) return;
      const cardRect = card.getBoundingClientRect();
      const distance = Math.abs(cardRect.left - trackRect.left);
      if (distance < minDistance) {
        minDistance = distance;
        closestIdx = idx;
      }
    });

    setActiveSlide(closestIdx);
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    let rafId = 0;
    const handleScroll = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        syncActiveSlideOnScroll();
      });
    };

    track.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      track.removeEventListener('scroll', handleScroll);
    };
  }, [syncActiveSlideOnScroll, displayedTestimonials.length]);

  const scrollToSlide = useCallback((index: number) => {
    const track = trackRef.current;
    const targetCard = cardRefs.current[index];
    if (!track || !targetCard) return;

    const trackRect = track.getBoundingClientRect();
    const cardRect = targetCard.getBoundingClientRect();
    const nextScrollLeft = track.scrollLeft + (cardRect.left - trackRect.left);

    track.scrollTo({
      left: nextScrollLeft,
      behavior: 'smooth',
    });
    setActiveSlide(index);
  }, []);

  return (
    <SectionWrapper
      id="testimonials"
      variant="primary"
      surface="subtle"
      layoutPattern="cards"
      className="nashka-testimonials"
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
        <div className="nk-testimonials-stage" dir="rtl">
          <div
            ref={trackRef}
            data-testid="testimonials-track"
            className="nk-testimonials-track"
            role="region"
            aria-label="قائمة آراء العملاء"
            tabIndex={0}
          >
            {displayedTestimonials.map((item, idx) => {
              const showCustomerName = item.customerName.trim().length > 0;
              const isSpotlightCard = idx % 3 === 1;
              return (
                <article
                  key={item.id}
                  ref={(el) => {
                    cardRefs.current[idx] = el;
                  }}
                  data-testid="testimonial-card"
                  className={
                    isSpotlightCard
                      ? 'nk-testimonial-card nk-testimonial-card--spotlight'
                      : 'nk-testimonial-card'
                  }
                >
                  <header className="nk-testimonial-head">
                    <TestimonialAvatar
                      name={item.customerName}
                      avatarUrl={item.avatarUrl}
                      isIllustrative={Boolean(item.isPreviewSample)}
                    />

                    <div className="nk-testimonial-meta">
                      {showCustomerName && (
                        <h3 className="nk-testimonial-name">{item.customerName}</h3>
                      )}

                      <div
                        className="nk-testimonial-stars"
                        role="img"
                        aria-label={`تقييم ${item.rating} من 5 نجوم`}
                      >
                        {Array.from({ length: 5 }).map((_, starIdx) => {
                          const isFilled = starIdx < item.rating;
                          return (
                            <NavStarDuotoneIcon
                              key={starIdx}
                              filled={isFilled}
                              aria-hidden="true"
                              className={
                                isFilled
                                  ? 'nk-testimonial-star nk-testimonial-star--filled'
                                  : 'nk-testimonial-star nk-testimonial-star--empty'
                              }
                            />
                          );
                        })}
                      </div>
                    </div>

                    <SignatureQuoteMark className="nk-testimonial-quote-mark" />
                  </header>

                  <blockquote className="nk-testimonial-quote">{item.quote}</blockquote>
                </article>
              );
            })}
          </div>

          {displayedTestimonials.length > 1 && (
            <div className="nk-testimonials-nav" aria-label="التنقل بين آراء العملاء">
              <button
                type="button"
                className="nk-btn nk-btn--icon nk-btn--icon-circle nk-testimonials-arrow"
                onClick={() =>
                  scrollToSlide(
                    activeSlide > 0 ? activeSlide - 1 : displayedTestimonials.length - 1
                  )
                }
                aria-label="التقييم السابق"
              >
                <NavChevronRightDuotoneIcon className="nk-btn__icon" aria-hidden="true" />
              </button>

              <div className="nk-testimonials-dots" role="tablist" aria-label="اختر التقييم">
                {displayedTestimonials.map((item, idx) => {
                  const isActive = idx === activeSlide;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-label={`عرض الرأي رقم ${idx + 1}`}
                      onClick={() => scrollToSlide(idx)}
                      className={
                        isActive
                          ? 'nk-testimonials-dot nk-testimonials-dot--active'
                          : 'nk-testimonials-dot'
                      }
                    >
                      <span className="nk-testimonials-dot-bar" aria-hidden="true" />
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                className="nk-btn nk-btn--icon nk-btn--icon-circle nk-testimonials-arrow"
                onClick={() =>
                  scrollToSlide(
                    activeSlide < displayedTestimonials.length - 1 ? activeSlide + 1 : 0
                  )
                }
                aria-label="التقييم التالي"
              >
                <NavChevronLeftDuotoneIcon className="nk-btn__icon" aria-hidden="true" />
              </button>
            </div>
          )}

          {hasIllustrativeSamples && (
            <p className="nk-testimonials-note">
              الصور والآراء المعروضة نماذج توضيحية إلى حين نشر التقييمات والصور المعتمدة من العملاء الفعليين.
            </p>
          )}
        </div>
      </NashkaReveal>
    </SectionWrapper>
  );
}
