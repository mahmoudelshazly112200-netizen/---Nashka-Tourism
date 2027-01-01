import React from 'react';
import { PageLayout } from '../../components/layout';
import { HeroSection } from '../../sections/Hero/HeroSection';
import { VisaBenefitsSection } from '../../sections/Benefits/VisaBenefitsSection';
import { VisaDetailsSection } from '../../sections/VisaDetails/VisaDetailsSection';
import { PricingSection } from '../../sections/Pricing/PricingSection';
import { WhyNashkaSection } from '../../sections/WhyNashka/WhyNashkaSection';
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
      'تقديم إلكتروني متكامل على التأشيرة السياحية السعودية عبر شركة نشكا للسياحة بسعر 7,900 جنيه مصري للفرد شامل الرسوم الحكومية وخدمات التقديم والمتابعة حتى صدور التأشيرة',
    robots: 'index, follow',
    canonicalPath: '/',
  });

  return (
    <PageLayout fixedHeader integrateHeader>
      <div className="nk-home-flow flex flex-col">
        {/* SECTION 01 + 02: Integrated Header, Hero & Trust Rail */}
        <HeroSection integratedHeader />

        {/* SECTION 03: Visa Details (Consultation Lounge) */}
        <VisaDetailsSection />

        {/* SECTION 04: Visa Benefits (Asymmetric Horizon Mosaic) */}
        <VisaBenefitsSection />

        {/* SECTION 05: Required Documents (Two-Stage Architectural Dossier) */}
        <RequiredDocumentsSection />

        {/* SECTION 06: Application Steps (Interactive Progressive Spine) */}
        <ApplicationStepsSection />

        {/* SECTION 07: Why Nashka (Interactive Trust Bridge Before Pricing) */}
        <WhyNashkaSection />

        {/* SECTION 08: Pricing & Inclusions Ledger (Transparent Commercial Centerpiece) */}
        <PricingSection />

        {/* SECTION 09: Discover Saudi Arabia (Interactive Map + Twilight Gallery) */}
        <JourneySection />

        {/* SECTION 10: Customer Testimonials */}
        <TestimonialsSection />

        {/* SECTION 11: Frequently Asked Questions */}
        <FaqSection />

        {/* SECTION 12: Final Conversion CTA */}
        <FinalCtaSection />
      </div>
    </PageLayout>
  );
}
