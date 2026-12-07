import React from 'react';
import { NashkaHero } from '../../components/NashkaHero';
import { usePageMeta } from '../../hooks/usePageMeta';

export function NashkaHeroPreviewPage() {
  usePageMeta({
    title: 'معاينة قسم الهيرو — نشكا للسياحة',
    description: 'معاينة قسم الهيرو لموقع نشكا للسياحة',
    robots: 'noindex, nofollow',
    canonicalPath: '/nashka-hero',
  });

  return (
    <main className="w-full bg-[var(--color-surface-canvas)]">
      <NashkaHero />
    </main>
  );
}

export default NashkaHeroPreviewPage;
