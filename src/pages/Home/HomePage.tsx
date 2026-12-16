import React from 'react';
import { PageLayout } from '../../components/layout';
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
      'تقديم إلكتروني متكامل على التأشيرة السياحية السعودية عبر شركة نشكا للسياحة بسعر 7,400 جنيه مصري للفرد شامل الرسوم الحكومية وخدمات التقديم والمتابعة حتى صدور التأشيرة',
    robots: 'index, follow',
    canonicalPath: '/',
  });

  return (
    <PageLayout fixedHeader>
      <div className="flex flex-col">
        {/* SECTION 01 + 02: Hero Stage (Primary) & Anchored Trust Rail (Compact) — Canvas */}
        <HeroSection />

        {/* SECTION 03: Visa Details (Symmetrical Matrix) — Subtle */}
        <VisaDetailsSection />

        {/* SECTION 04: Visa Benefits (Split Master-Detail) — Canvas */}
        <VisaBenefitsSection />

        {/* SECTION 05: Required Documents & Readiness Checklist (Two-Stage Split) — Subtle */}
        <RequiredDocumentsSection />

        {/* SECTION 06: Application Steps (5-Step Process Timeline) — Canvas */}
        <ApplicationStepsSection />

        {/* SECTION 07: Pricing & Inclusions Ledger (Featured Commercial Split) — Subtle */}
        <PricingSection />

        {/* SECTION 08: Discover Saudi Arabia Destinations (Asymmetrical Gallery) — Canvas */}
        <JourneySection />

        {/* SECTION 09: Customer Testimonials (Symmetrical 4-Card Grid) — Subtle */}
        <TestimonialsSection />

        {/* SECTION 10: Frequently Asked Questions (Two-Column Accordion) — Canvas */}
        <FaqSection />

        {/* SECTION 11: Final Conversion CTA (Centered Spotlight / Before Footer) — Subtle */}
        <FinalCtaSection />
      </div>
    </PageLayout>
  );
}
