import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, MapPin } from 'lucide-react';
import {
  JOURNEY_DESTINATIONS,
  JOURNEY_SECTION_CONTENT,
} from '../../constants/content';
import { SectionHeader, SectionWrapper } from '../../components/layout';
import { ResilientImage } from '../../components/ui/ResilientImage';
import { NashkaReveal } from '../../components/ui/NashkaReveal';

const SWIPE_THRESHOLD_PX = 40;

export function JourneySection() {
  const destinations = JOURNEY_DESTINATIONS;
  const [selectedIndex, setSelectedIndex] = useState(0);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const pointerStartX = useRef<number | null>(null);
  const pointerStartY = useRef<number | null>(null);

  const activeDest = destinations[selectedIndex] ?? destinations[0];
  const totalCount = destinations.length;
  const currentNum = String(selectedIndex + 1).padStart(2, '0');
  const totalNum = String(totalCount).padStart(2, '0');

  const selectIndex = (index: number, focusButton = false) => {
    const normalized = ((index % totalCount) + totalCount) % totalCount;
    setSelectedIndex(normalized);
    if (focusButton) {
      tabRefs.current[normalized]?.focus();
    }
  };

  useEffect(() => {
    const activeTab = tabRefs.current[selectedIndex];
    if (activeTab && typeof window !== 'undefined' && window.innerWidth < 768) {
      activeTab.scrollIntoView({
        behavior: 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    }
  }, [selectedIndex]);

  const handleTabKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    idx: number
  ) => {
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowLeft':
        event.preventDefault();
        selectIndex(idx + 1, true);
        break;
      case 'ArrowUp':
      case 'ArrowRight':
        event.preventDefault();
        selectIndex(idx - 1, true);
        break;
      case 'Home':
        event.preventDefault();
        selectIndex(0, true);
        break;
      case 'End':
        event.preventDefault();
        selectIndex(totalCount - 1, true);
        break;
      default:
        break;
    }
  };

  const handleStagePointerDown = (event: React.PointerEvent<HTMLElement>) => {
    if (event.target instanceof Element && event.target.closest('button')) return;
    pointerStartX.current = event.clientX;
    pointerStartY.current = event.clientY;
  };

  const handleStagePointerUp = (event: React.PointerEvent<HTMLElement>) => {
    if (pointerStartX.current === null || pointerStartY.current === null) return;
    const dx = event.clientX - pointerStartX.current;
    const dy = event.clientY - pointerStartY.current;
    pointerStartX.current = null;
    pointerStartY.current = null;

    if (Math.abs(dx) < SWIPE_THRESHOLD_PX || Math.abs(dx) < Math.abs(dy)) return;
    // In RTL, swiping right advances to next destination; swiping left goes to previous.
    if (dx > 0) {
      selectIndex(selectedIndex + 1);
    } else {
      selectIndex(selectedIndex - 1);
    }
  };

  const handleStagePointerCancel = () => {
    pointerStartX.current = null;
    pointerStartY.current = null;
  };

  if (!activeDest) return null;

  return (
    <SectionWrapper
      id="journey"
      variant="primary"
      surface="canvas"
      layoutPattern="gallery"
      className="nashka-journey nk-gallery-section"
      ariaLabelledBy="journey-heading"
    >
      <SectionHeader
        id="journey-heading"
        title={JOURNEY_SECTION_CONTENT.title}
        headingVariant="featured"
        goldRule
        align="center"
        reveal
      />

      <NashkaReveal delay={0.04}>
        <div
          dir="rtl"
          data-testid="journey-bento-grid"
          className="nk-gallery-shell"
        >
          {/* Panoramic Interactive Stage (Swipe + Arrow Buttons, zero autoplay) */}
          <figure
            id={`journey-panel-${activeDest.id}`}
            role="tabpanel"
            aria-labelledby={`journey-tab-${activeDest.id}`}
            onPointerDown={handleStagePointerDown}
            onPointerUp={handleStagePointerUp}
            onPointerCancel={handleStagePointerCancel}
            className="nk-gallery-stage m-0"
          >
            <ResilientImage
              key={activeDest.id}
              src={activeDest.imageUrl}
              alt={`${activeDest.city} — ${activeDest.landmark}`}
              fallbackLabel={activeDest.city}
              loading="lazy"
              width={1200}
              height={750}
              sizes="(min-width: 1024px) 92vw, 100vw"
              containerClassName="nk-gallery-media"
              className={[
                'nk-gallery-img block w-full h-full object-cover',
                activeDest.objectPositionClass ?? 'object-center',
              ].join(' ')}
            />

            <div
              aria-hidden="true"
              className="nk-gallery-scrim"
              style={{ background: 'var(--gradient-journey-scrim)' }}
            />

            {totalCount > 1 && (
              <div className="nk-gallery-stage-top">
                <span className="nk-gallery-counter" aria-live="polite">
                  <bdi dir="ltr" className="font-nums">
                    {currentNum} / {totalNum}
                  </bdi>
                </span>
              </div>
            )}

            {totalCount > 1 && (
              <div className="nk-gallery-stage-nav">
                <button
                  type="button"
                  onClick={() => selectIndex(selectedIndex - 1)}
                  aria-label="الوجهة السابقة"
                  className="nk-gallery-arrow"
                >
                  <ChevronRight
                    className="nk-gallery-arrow-icon"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                </button>
                <button
                  type="button"
                  onClick={() => selectIndex(selectedIndex + 1)}
                  aria-label="الوجهة التالية"
                  className="nk-gallery-arrow"
                >
                  <ChevronLeft
                    className="nk-gallery-arrow-icon"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                </button>
              </div>
            )}

            <figcaption className="nk-gallery-caption" aria-live="polite">
              <span className="nk-gallery-rule" aria-hidden="true" />
              <div className="nk-gallery-caption-row">
                <MapPin
                  className="nk-gallery-pin"
                  strokeWidth={1.85}
                  aria-hidden="true"
                />
                <span className="nk-gallery-city">{activeDest.city}</span>
              </div>
              <span className="nk-gallery-landmark">{activeDest.landmark}</span>
            </figcaption>
          </figure>

          {/* Responsive Interactive Thumbnail Strip (horizontal snap mobile, 5-col grid tablet/desktop) */}
          <div
            role="tablist"
            aria-label="اختر الوجهة لاستكشافها"
            aria-orientation="horizontal"
            className="nk-gallery-tabs"
          >
            {destinations.map((dest, idx) => {
              const isSelected = idx === selectedIndex;
              return (
                <button
                  key={dest.id}
                  ref={(el) => {
                    tabRefs.current[idx] = el;
                  }}
                  id={`journey-tab-${dest.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  aria-controls={`journey-panel-${dest.id}`}
                  tabIndex={isSelected ? 0 : -1}
                  onClick={() => selectIndex(idx)}
                  onKeyDown={(e) => handleTabKeyDown(e, idx)}
                  className={
                    isSelected
                      ? 'nk-gallery-tab nk-gallery-tab--active'
                      : 'nk-gallery-tab'
                  }
                >
                  <span className="nk-gallery-thumb" aria-hidden="true">
                    <ResilientImage
                      src={dest.imageUrl}
                      alt=""
                      fallbackLabel={dest.city}
                      loading="lazy"
                      width={320}
                      height={200}
                      sizes="(min-width: 1024px) 220px, 140px"
                      containerClassName="nk-gallery-thumb-media"
                      className={[
                        'nk-gallery-thumb-img block w-full h-full object-cover',
                        dest.objectPositionClass ?? 'object-center',
                      ].join(' ')}
                    />
                  </span>
                  <span className="nk-gallery-tab-meta">
                    <span className="nk-gallery-tab-city-row">
                      <span className="nk-gallery-tab-city">{dest.city}</span>
                      <span
                        dir="ltr"
                        className="nk-gallery-tab-num font-nums tabular-nums"
                        aria-hidden="true"
                      >
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                    </span>
                    <span className="nk-gallery-tab-landmark">
                      {dest.landmark}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </NashkaReveal>
    </SectionWrapper>
  );
}
