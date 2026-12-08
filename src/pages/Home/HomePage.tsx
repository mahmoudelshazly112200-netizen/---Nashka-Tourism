import React from 'react';
import { CustomerLayout } from '../../components/layout/CustomerLayout';
import { HeroSection } from '../../sections/Hero/HeroSection';
import { VisaBenefitsSection } from '../../sections/Benefits/VisaBenefitsSection';
import { VisaDetailsSection } from '../../sections/VisaDetails/VisaDetailsSection';
import { PricingSection } from '../../sections/Pricing/PricingSection';
import { JourneySection } from '../../sections/Journey/JourneySection';
import { RequiredDocumentsSection } from '../../sections/Documents/RequiredDocumentsSection';
import { ApplicationStepsSection } from '../../sections/Steps/ApplicationStepsSection';
import { TestimonialsSection } from '../../sections/Testimonials/TestimonialsSection';
import { FaqSection } from '../../sections/FAQ/FaqSection';
import { FinalCtaSection } from '../../sections/CTA/FinalCtaSection';
import { usePageMeta } from '../../hooks/usePageMeta';

export function HomePage() {
  usePageMeta({
    title: 'Nashka Saudi Tourist Visa Platform — نشكا للسياحة | التأشيرة السياحية السعودية',
    description:
      'تقديم إلكتروني متكامل على التأشيرة السياحية السعودية عبر شركة نشكا للسياحة بسعر 9,500 جنيه للفرد شامل مراجعة المستندات وحجز موعد البصمة والمتابعة حتى الإصدار',
    robots: 'index, follow',
    canonicalPath: '/',
  });

  return (
    <CustomerLayout fixedHeader>
      <div className="flex flex-col">
        {/* SECTION 01 + 02: Hero Stage (Primary) & Anchored Trust Rail (Compact) — Canvas */}
        <HeroSection />

        {/* SECTION 03: Visa Details (Related to Hero) — Subtle */}
        <VisaDetailsSection />

        {/* SECTION 04: Visa Benefits (Primary) — Canvas */}
        <VisaBenefitsSection />

        {/* SECTION 05: Required Documents & Readiness Checklist (Primary) — Subtle */}
        <RequiredDocumentsSection />

        {/* SECTION 06: Application Steps (Primary) — Canvas */}
        <ApplicationStepsSection />

        {/* SECTION 07: Pricing & Inclusions Ledger (Primary) — Subtle */}
        <PricingSection />

        {/* SECTION 08: Discover Saudi Arabia Destinations (Primary) — Canvas */}
        <JourneySection />

        {/* SECTION 09: Customer Testimonials (Primary) — Dark Navy */}
        <TestimonialsSection />

        {/* SECTION 10: Frequently Asked Questions (Primary) — Canvas */}
        <FaqSection />

        {/* SECTION 11: Final Conversion CTA (Primary / Before Footer) — Subtle */}
        <FinalCtaSection />
      </div>
    </CustomerLayout>
  );
}
