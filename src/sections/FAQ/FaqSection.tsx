import React, { useState } from 'react';
import { CONTACT_CONFIG } from '../../constants/brand';
import { FAQ_ITEMS, FAQ_SECTION_CONTENT } from '../../constants/content';
import { FaqItem } from '../../types/visa';
import { SectionHeader, SectionWrapper } from '../../components/layout';
import { NashkaReveal } from '../../components/ui/NashkaReveal';
import {
  NavHelpDuotoneIcon,
  NavMinusDuotoneIcon,
  NavPhoneDuotoneIcon,
  NavPlusDuotoneIcon,
  NavWhatsappDuotoneIcon,
} from '../../components/ui/NashkaDuotoneIcons';
import {
  trackPhoneClick,
  trackWhatsAppClick,
} from '../../tracking/trackingManager';

function FormattedAnswer({ answer }: { answer: string }) {
  const lines = answer
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  const blocks: Array<{ type: 'p'; text: string } | { type: 'ul'; items: string[] }> = [];

  for (const line of lines) {
    if (line.startsWith('- ')) {
      const itemText = line.slice(2).trim();
      const lastBlock = blocks[blocks.length - 1];
      if (lastBlock && lastBlock.type === 'ul') {
        lastBlock.items.push(itemText);
      } else {
        blocks.push({ type: 'ul', items: [itemText] });
      }
    } else {
      blocks.push({ type: 'p', text: line });
    }
  }

  return (
    <div className="nk-faq-prose">
      {blocks.map((block, index) =>
        block.type === 'ul' ? (
          <ul key={`ul-${index}`} className="nk-faq-list">
            {block.items.map((bullet, bulletIdx) => (
              <li key={`li-${bulletIdx}`} className="nk-faq-list-item">
                <span aria-hidden="true" className="nk-faq-bullet" />
                <span>{bullet}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p key={`p-${index}`} className="nk-faq-para">
            {block.text}
          </p>
        )
      )}
    </div>
  );
}

export function FaqSection() {
  const [openId, setOpenId] = useState<string | null>(null);

  const firstColumn = FAQ_ITEMS.slice(0, 5);
  const secondColumn = FAQ_ITEMS.slice(5, 10);

  const handleToggle = (id: string) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  const renderItem = (item: FaqItem) => {
    const isOpen = openId === item.id;
    const panelId = `${item.id}-panel`;
    const buttonId = `${item.id}-button`;

    return (
      <article
        key={item.id}
        data-testid="faq-item"
        data-open={isOpen ? 'true' : 'false'}
        className={isOpen ? 'nk-faq-item nk-faq-item--open' : 'nk-faq-item'}
      >
        <h3 className="nk-faq-heading">
          <button
            id={buttonId}
            type="button"
            aria-expanded={isOpen}
            aria-controls={panelId}
            onClick={() => handleToggle(item.id)}
            className="nk-faq-trigger"
          >
            <span className="nk-faq-question">{item.question}</span>

            <span aria-hidden="true" className="nk-faq-indicator">
              {isOpen ? (
                <NavMinusDuotoneIcon className="nk-faq-indicator-icon" />
              ) : (
                <NavPlusDuotoneIcon className="nk-faq-indicator-icon" />
              )}
            </span>
          </button>
        </h3>

        <div
          id={panelId}
          role="region"
          aria-labelledby={buttonId}
          aria-hidden={!isOpen}
          className={isOpen ? 'nk-faq-panel nk-faq-panel--open' : 'nk-faq-panel'}
        >
          <div className="nk-faq-panel-inner">
            <div className="nk-faq-answer-wrap">
              <FormattedAnswer answer={item.answer} />
            </div>
          </div>
        </div>
      </article>
    );
  };

  return (
    <SectionWrapper
      id="faq"
      variant="primary"
      surface="canvas"
      layoutPattern="accordion"
      divider={false}
      className="nashka-faq"
      ariaLabelledBy="faq-heading"
    >
      <SectionHeader
        id="faq-heading"
        title={FAQ_SECTION_CONTENT.title}
        headingVariant="featured"
        goldRule
        align="center"
        reveal
      />

      {/* Two-Column Architectural Card Accordion (All Closed Initially, Single Active Row) */}
      <NashkaReveal delay={0.04}>
        <div data-testid="faq-grid" className="nk-faq-grid">
          <div className="nk-faq-col">{firstColumn.map((item) => renderItem(item))}</div>
          <div className="nk-faq-col">{secondColumn.map((item) => renderItem(item))}</div>
        </div>
      </NashkaReveal>

      {/* Integrated Architectural Support Strip */}
      <NashkaReveal delay={0.08}>
        <div className="nk-faq-support" data-testid="faq-support-strip">
          <div className="nk-faq-support-meta">
            <span className="nk-faq-support-icon" aria-hidden="true">
              <NavHelpDuotoneIcon className="w-[24px] h-[24px]" />
            </span>
            <p className="nk-faq-support-prompt">{FAQ_SECTION_CONTENT.supportPrompt}</p>
          </div>

          <div className="nk-faq-support-actions">
            <a
              href={CONTACT_CONFIG.getWhatsappHref()}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                trackWhatsAppClick({
                  button_name: 'faq_whatsapp_contact',
                  button_location: 'faq_support_bar',
                  section_name: 'faq',
                  event_source: 'faq_section',
                })
              }
              className="nk-btn nk-btn--primary nk-btn--md nk-faq-btn nk-faq-btn--whatsapp"
            >
              <NavWhatsappDuotoneIcon className="nk-btn__icon" aria-hidden="true" />
              <span>{FAQ_SECTION_CONTENT.whatsappLabel}</span>
            </a>

            <a
              href={CONTACT_CONFIG.getPhoneHref()}
              onClick={() =>
                trackPhoneClick({
                  button_name: 'faq_phone_request',
                  button_location: 'faq_support_bar',
                  section_name: 'faq',
                  event_source: 'faq_section',
                })
              }
              className="nk-btn nk-btn--secondary nk-btn--md nk-faq-btn nk-faq-btn--phone"
            >
              <NavPhoneDuotoneIcon className="nk-btn__icon" aria-hidden="true" />
              <span>{FAQ_SECTION_CONTENT.phoneLabel}</span>
            </a>
          </div>
        </div>
      </NashkaReveal>
    </SectionWrapper>
  );
}
