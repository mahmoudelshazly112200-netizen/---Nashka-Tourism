import React from 'react';
import { VISA_DETAIL_ITEMS, VISA_DETAILS_HEADER } from '../../constants/content';
import { VISA_DETAIL_ICON_MAP, VisaDetailIconId } from './VisaDetailIcons';
import { SignatureCornerOrbit } from '../../components/ui/NashkaSignatureShapes';
import { NashkaReveal } from '../../components/ui/NashkaReveal';

const NUMERIC_DETAIL_IDS = new Set<string>(['validity', 'stay-duration', 'processing-time']);

export function VisaDetailsSection() {
  const numericItems = VISA_DETAIL_ITEMS.filter((item) => NUMERIC_DETAIL_IDS.has(item.id));
  const specItems = VISA_DETAIL_ITEMS.filter((item) => !NUMERIC_DETAIL_IDS.has(item.id));

  return (
    <section
      id="visa-details"
      dir="rtl"
      aria-labelledby="nk-visa-title"
      className="nk-visa nashka-scroll-target"
    >
      <div className="nk-container">
        <NashkaReveal>
          <h2 className="nk-heading" id="nk-visa-title">
            {VISA_DETAILS_HEADER.title}
          </h2>
        </NashkaReveal>

        {/* Primary Architectural Tier: Sculptural Numeric Triplet (90 — 90 — 3) */}
        <NashkaReveal delay={0.04}>
          <dl data-testid="visa-details-grid" className="nk-visa-stats">
            {numericItems.map((item) => {
              const IconComponent = VISA_DETAIL_ICON_MAP[item.id as VisaDetailIconId];
              const prefixText = 'prefixText' in item ? item.prefixText : null;
              const numericValue = 'numericValue' in item ? item.numericValue : '';
              const unitText = 'unitText' in item ? item.unitText : '';
              const isFeaturedStat = item.id === 'stay-duration';

              return (
                <div
                  key={item.id}
                  className={isFeaturedStat ? 'nk-visa-card nk-visa-card--featured' : 'nk-visa-card'}
                >
                  {isFeaturedStat && <SignatureCornerOrbit className="nk-visa-card__orbit" />}
                  <div className="nk-visa-card-top">
                    <dt>{item.label}</dt>
                    <span className="nk-visa-icon" aria-hidden="true">
                      <IconComponent />
                    </span>
                  </div>

                  <dd className="nk-visa-metric">
                    {prefixText && <span className="nk-visa-prefix">{prefixText}</span>}
                    <bdi className="nk-number">{numericValue}</bdi>
                    <span className="nk-unit">{unitText}</span>
                  </dd>

                  <span className="nk-visa-bar" aria-hidden="true" />
                </div>
              );
            })}
          </dl>
        </NashkaReveal>

        {/* Secondary Architectural Ledger: Core Visa Attributes */}
        <NashkaReveal delay={0.08}>
          <dl data-testid="visa-details-specs" className="nk-visa-specs">
            {specItems.map((item) => {
              const IconComponent = VISA_DETAIL_ICON_MAP[item.id as VisaDetailIconId];
              const valueText = 'valueText' in item ? item.valueText : '';

              return (
                <div key={item.id} className="nk-visa-spec">
                  <span className="nk-visa-spec-icon" aria-hidden="true">
                    <IconComponent />
                  </span>
                  <div className="nk-visa-spec-text">
                    <dt>{item.label}</dt>
                    <dd>
                      <span className="nk-word">{valueText}</span>
                    </dd>
                  </div>
                </div>
              );
            })}
          </dl>
        </NashkaReveal>
      </div>
    </section>
  );
}
