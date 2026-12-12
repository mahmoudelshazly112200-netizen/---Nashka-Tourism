import React, { useEffect, useState } from 'react';
import { Star } from 'lucide-react';
import { CustomerTestimonial } from '../../types/testimonial';
import {
  FEATURED_CUSTOMER_TESTIMONIALS,
  subscribeToPublicTestimonials,
} from '../../services/testimonialService';
import {
  NashkaCard,
  ResponsiveGrid,
  SectionHeader,
  SectionWrapper,
} from '../../components/layout';
import { NashkaReveal } from '../../components/ui/NashkaReveal';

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
        className="w-[40px] h-[40px] rounded-full bg-[var(--color-sky-surface)] border border-[var(--color-border-hairline)] text-[var(--color-primary)] font-cairo font-bold text-[15px] flex items-center justify-center shrink-0 select-none"
      >
        {getInitials(name)}
      </span>
    );
  }

  return (
    <img
      src={avatarUrl}
      alt={name}
      width={40}
      height={40}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className="w-[40px] h-[40px] rounded-full object-cover object-top border border-[var(--color-border-hairline)] shrink-0 bg-[var(--color-surface-subtle)]"
    />
  );
}

export function TestimonialsSection() {
  const [liveTestimonials, setLiveTestimonials] = useState<CustomerTestimonial[]>([]);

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

  return (
    <SectionWrapper
      id="testimonials"
      variant="primary"
      surface="subtle"
      layoutPattern="cards"
      ariaLabelledBy="testimonials-heading"
    >
      <SectionHeader
        id="testimonials-heading"
        title="آراء عملائنا"
        align="center"
        reveal
      />

      <NashkaReveal delay={0.04}>
        <ResponsiveGrid
          cols={{ base: 1, md: 2, lg: 4 }}
          gap="default"
          equalHeight
          testId="testimonials-track"
        >
          {displayedTestimonials.map((item) => (
            <NashkaCard
              key={item.id}
              testId="testimonial-card"
              interactive
              padding="standard"
              className="justify-start"
            >
              {/* Level 1: Portrait + Customer Name + Gold Star Rating */}
              <header className="flex items-center gap-[12px] min-w-0">
                <TestimonialAvatar name={item.customerName} avatarUrl={item.avatarUrl} />

                <div className="min-w-0 flex-1">
                  <h3 className="m-0 font-cairo font-bold text-[16px] leading-[1.35] text-[var(--color-primary-dark)] break-words">
                    {item.customerName}
                  </h3>

                  <div
                    className="mt-[2px] flex items-center gap-[3px]"
                    aria-label={`تقييم ${item.rating} من 5 نجوم`}
                  >
                    {Array.from({ length: 5 }).map((_, starIdx) => {
                      const isFilled = starIdx < item.rating;
                      return (
                        <Star
                          key={starIdx}
                          aria-hidden="true"
                          className={[
                            'w-[14px] h-[14px] shrink-0',
                            isFilled
                              ? 'fill-[var(--color-gold)] text-[var(--color-gold)]'
                              : 'fill-transparent text-[var(--color-border-hairline)]',
                          ].join(' ')}
                          strokeWidth={1.8}
                        />
                      );
                    })}
                  </div>
                </div>
              </header>

              {/* Level 2: Clean Customer Quote */}
              <blockquote className="m-0 mt-[14px] font-cairo font-normal text-[14px] lg:text-[15px] leading-[1.65] text-[var(--color-text-secondary)] text-right">
                {item.quote}
              </blockquote>
            </NashkaCard>
          ))}
        </ResponsiveGrid>
      </NashkaReveal>
    </SectionWrapper>
  );
}
