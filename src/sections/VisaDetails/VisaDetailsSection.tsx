import React from 'react';
import { VISA_DETAIL_ITEMS, VISA_DETAILS_HEADER } from '../../constants/content';
import { VISA_DETAIL_ICON_MAP, VisaDetailIconId } from './VisaDetailIcons';

export function VisaDetailsSection() {
  return (
    <section
      id="visa-details"
      dir="rtl"
      aria-labelledby="nk-visa-title"
      className="nk-visa nashka-scroll-target"
    >
      <div className="nk-container">
        <h2 className="nk-heading" id="nk-visa-title">
          {VISA_DETAILS_HEADER.title}
        </h2>

        <dl data-testid="visa-details-grid" className="nk-visa-grid">
          {VISA_DETAIL_ITEMS.map((item) => {
            const hasNumeric = 'numericValue' in item;
            const prefixText = 'prefixText' in item ? item.prefixText : null;
            const IconComponent = VISA_DETAIL_ICON_MAP[item.id as VisaDetailIconId];

            return (
              <div key={item.id} className="nk-visa-card">
                <span className="nk-visa-icon">
                  <IconComponent />
                </span>

                <dt>{item.label}</dt>

                {hasNumeric ? (
                  <dd>
                    {prefixText && <span className="nk-unit">{prefixText}</span>}
                    <bdi className="nk-number">{item.numericValue}</bdi>
                    <span className="nk-unit">{item.unitText}</span>
                  </dd>
                ) : (
                  <dd>
                    <span className="nk-word">{item.valueText}</span>
                  </dd>
                )}
              </div>
            );
          })}
        </dl>

        <p className="nk-note">{VISA_DETAILS_HEADER.note}</p>
      </div>
    </section>
  );
}
