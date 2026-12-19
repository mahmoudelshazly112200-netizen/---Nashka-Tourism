import React, { useEffect, useRef, useState } from 'react';

interface NashkaRevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  yOffset?: number;
}

function getRevealTier(delay: number): '0' | '1' | '2' {
  if (delay >= 0.08) return '2';
  if (delay >= 0.03) return '1';
  return '0';
}

/**
 * NashkaReveal
 * Compositor-only architectural entrance transition (opacity + transform only)
 * powered by CSS classes and smart below-the-fold detection so above-the-fold
 * sections render immediately while scrolled sections glide smoothly into place.
 */
export function NashkaReveal({
  children,
  className = '',
  delay = 0,
}: NashkaRevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [revealed, setRevealed] = useState(true);
  const tier = getRevealTier(delay);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof window === 'undefined') return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || typeof IntersectionObserver === 'undefined') {
      setRevealed(true);
      return;
    }

    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.94) {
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
      { threshold: 0.06, rootMargin: '0px 0px -32px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const classes = ['nk-reveal', className].filter(Boolean).join(' ');

  return (
    <div
      ref={ref}
      data-revealed={revealed ? 'true' : 'false'}
      data-reveal-tier={tier}
      className={classes}
    >
      {children}
    </div>
  );
}
