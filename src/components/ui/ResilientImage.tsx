import React, { useEffect, useRef, useState } from 'react';
import { TravelCompassDuotoneIcon } from './NashkaDuotoneIcons';
import { NashkaIcon } from './NashkaIcon';

interface ResilientImageProps {
  src: string;
  alt: string;
  fallbackLabel?: string;
  className?: string;
  containerClassName?: string;
  loading?: 'eager' | 'lazy';
  width?: number;
  height?: number;
  sizes?: string;
  fetchPriority?: 'high' | 'low' | 'auto';
}

export function ResilientImage({
  src,
  alt,
  fallbackLabel,
  className = 'w-full h-full object-cover',
  containerClassName = 'relative overflow-hidden bg-[var(--img-surface-placeholder)]',
  loading = 'eager',
  width,
  height,
  sizes,
  fetchPriority,
}: ResilientImageProps) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [hasError, setHasError] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    setHasError(false);
    if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
      setIsLoaded(true);
    } else {
      setIsLoaded(false);
    }
  }, [src]);

  return (
    <div className={containerClassName}>
      {!hasError ? (
        <>
          {!isLoaded && (
            <div
              aria-hidden="true"
              className="nashka-img-shimmer absolute inset-0 z-[var(--z-base)] pointer-events-none"
            />
          )}
          <img
            ref={imgRef}
            src={src}
            alt={alt}
            width={width}
            height={height}
            sizes={sizes}
            loading={loading}
            fetchPriority={fetchPriority}
            decoding={loading === 'eager' ? 'sync' : 'async'}
            referrerPolicy="no-referrer"
            onLoad={() => setIsLoaded(true)}
            onError={() => {
              setHasError(true);
              setIsLoaded(true);
            }}
            className={`relative z-[1] ${className}`}
          />
        </>
      ) : (
        <div
          role="img"
          aria-label={alt}
          className="w-full h-full min-h-[160px] flex flex-col items-center justify-center p-[var(--space-6)] text-center bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-primary-dark)] text-[var(--color-white)]"
        >
          <NashkaIcon icon={TravelCompassDuotoneIcon} size="lg" tone="gold" className="mb-2.5" />
          <span className="text-sm font-semibold text-[var(--color-secondary)] leading-[var(--line-height-short)]">
            {fallbackLabel || alt}
          </span>
        </div>
      )}
    </div>
  );
}
