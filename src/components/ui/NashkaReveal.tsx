import React, { useEffect, useRef, useState } from 'react';
import { NASHKA_MOTION } from '../../styles/tokens';

interface NashkaRevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  yOffset?: number;
}

/**
 * NashkaReveal
 * Lightweight compositor-only architectural entrance transition (opacity + transform only)
 * driven by centralized Motion Tokens (NASHKA_MOTION).
 */
export function NashkaReveal({
  children,
  className = '',
  delay = 0,
  yOffset = 14,
}: NashkaRevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || typeof IntersectionObserver === 'undefined') {
      setRevealed(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setRevealed(true);
          observer.disconnect();
        }
      },
      { threshold: 0.06, rootMargin: '0px 0px -24px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const sharedMotionStyle: React.CSSProperties = {
    transitionProperty: 'opacity, transform',
    transitionDuration: `${NASHKA_MOTION.durationSlowMs}ms`,
    transitionDelay: `${Math.round(delay * 1000)}ms`,
    transitionTimingFunction: NASHKA_MOTION.easeOut,
  };

  return (
    <div
      ref={ref}
      style={
        revealed
          ? {
              ...sharedMotionStyle,
              opacity: 1,
              transform: 'translate3d(0, 0, 0)',
            }
          : {
              ...sharedMotionStyle,
              opacity: 0.94,
              transform: `translate3d(0, ${yOffset}px, 0)`,
            }
      }
      className={className}
    >
      {children}
    </div>
  );
}
