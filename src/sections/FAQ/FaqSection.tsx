import React, { useState } from 'react';
import { MessageCircle, Minus, Phone, Plus } from 'lucide-react';
import { CONTACT_CONFIG } from '../../constants/brand';
import { FAQ_ITEMS, FAQ_SECTION_CONTENT } from '../../constants/content';
import { FaqItem } from '../../types/visa';
import { NashkaReveal } from '../../components/ui/NashkaReveal';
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
    <div className="type-prose space-y-[8px] text-right font-cairo font-normal text-[14px] lg:text-[15px] leading-[1.65] text-[var(--color-text-secondary)]">
      {blocks.map((block, index) =>
        block.type === 'ul' ? (
          <ul key={`ul-${index}`} className="space-y-[6px] m-0 p-0 list-none">
            {block.items.map((bullet, bulletIdx) => (
              <li key={`li-${bulletIdx}`} className="flex items-start gap-[8px]">
                <span
                  aria-hidden="true"
                  className="w-[5px] h-[5px] rounded-full bg-[var(--color-primary)] shrink-0 mt-[10px]"
                />
                <span>{bullet}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p key={`p-${index}`} className="m-0">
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

  const renderRow = (item: FaqItem) => {
    const isOpen = openId === item.id;
    const panelId = `${item.id}-panel`;
    const buttonId = `${item.id}-button`;

    return (
      <article
        key={item.id}
        data-open={isOpen ? 'true' : 'false'}
        className={[
          'transition-colors duration-150',
          isOpen
            ? 'bg-[var(--color-surface-subtle)]'
            : 'bg-[var(--color-surface-canvas)] hover:bg-[var(--color-surface-subtle)]/50',
        ].join(' ')}
      >
        <h3 className="m-0">
          <button
            id={buttonId}
            type="button"
            aria-expanded={isOpen}
            aria-controls={panelId}
            onClick={() => handleToggle(item.id)}
            className="w-full min-h-[48px] py-[16px] px-[12px] flex items-center justify-between gap-[16px] text-right bg-transparent border-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--color-focus-ring)]"
          >
            <span
              className={[
                'font-cairo font-semibold text-[16px] leading-[1.45] text-right min-w-0 flex-1 transition-colors',
                isOpen ? 'text-[var(--color-primary)]' : 'text-[var(--color-text-primary)]',
              ].join(' ')}
            >
              {item.question}
            </span>

            {isOpen ? (
              <Minus
                aria-hidden="true"
                className="w-[18px] h-[18px] text-[var(--color-primary)] shrink-0"
                strokeWidth={2}
              />
            ) : (
              <Plus
                aria-hidden="true"
                className="w-[18px] h-[18px] text-[var(--color-text-secondary)] shrink-0"
                strokeWidth={2}
              />
            )}
          </button>
        </h3>

        <div
          id={panelId}
          role="region"
          aria-labelledby={buttonId}
          aria-hidden={!isOpen}
          className={[
            'grid transition-[grid-template-rows,opacity] duration-[240ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none',
            isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0 pointer-events-none',
          ].join(' ')}
        >
          <div className={isOpen ? 'overflow-hidden visible' : 'overflow-hidden invisible'}>
            <div className="px-[12px] pt-[12px] pb-[16px]">
              <FormattedAnswer answer={item.answer} />
            </div>
          </div>
        </div>
      </article>
    );
  };

  return (
    <section
      id="faq"
      dir="rtl"
      aria-labelledby="faq-heading"
      className="relative w-full bg-[var(--color-surface-canvas)] text-[var(--color-text-primary)] pt-[32px] pb-[32px] md:pt-[40px] md:pb-[40px] lg:pt-[48px] lg:pb-[48px] scroll-mt-[var(--section-scroll-margin)]"
    >
      <div className="nashka-container">
        <NashkaReveal>
          <h2
            id="faq-heading"
            className="m-0 mb-[20px] md:mb-[24px] text-center font-cairo font-bold text-[24px] md:text-[28px] lg:text-[32px] leading-[1.3] text-[var(--color-primary)]"
          >
            {FAQ_SECTION_CONTENT.title}
          </h2>
        </NashkaReveal>

        {/* Unnumbered Two-Column Accordion (All Closed Initially, Single Active Row) */}
        <NashkaReveal delay={0.04}>
          <div
            data-testid="faq-grid"
            className="w-full max-w-[1120px] mx-auto grid grid-cols-1 md:grid-cols-2 gap-x-[24px] lg:gap-x-[32px] gap-y-0 items-start"
          >
            <div className="border-t border-b border-[var(--color-border-hairline)] divide-y divide-[var(--color-border-hairline)]">
              {firstColumn.map((item) => renderRow(item))}
            </div>
            <div className="border-b md:border-t border-[var(--color-border-hairline)] divide-y divide-[var(--color-border-hairline)]">
              {secondColumn.map((item) => renderRow(item))}
            </div>
          </div>
        </NashkaReveal>

        {/* Quiet Secondary Support Group */}
        <div className="mt-[28px] md:mt-[32px] text-center">
          <p className="m-0 mb-[12px] font-cairo font-semibold text-[15px] text-[var(--color-text-secondary)]">
            {FAQ_SECTION_CONTENT.supportPrompt}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-[12px]">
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
              className="min-h-[44px] min-w-[140px] px-[20px] rounded-[12px] bg-[var(--color-surface-subtle)] hover:bg-[var(--color-sky-surface)] text-[var(--color-primary)] border border-[var(--color-border-hairline)] hover:border-[var(--color-primary)] font-cairo font-semibold text-[14px] inline-flex items-center justify-center gap-[8px] whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus-ring)]"
            >
              <MessageCircle className="w-[17px] h-[17px] text-[var(--color-primary)] shrink-0" aria-hidden="true" />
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
              className="min-h-[44px] min-w-[140px] px-[20px] rounded-[12px] bg-[var(--color-surface-canvas)] hover:bg-[var(--color-surface-subtle)] text-[var(--color-primary-dark)] border border-[var(--color-border-hairline)] hover:border-[var(--color-primary)] font-cairo font-semibold text-[14px] inline-flex items-center justify-center gap-[8px] whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus-ring)]"
            >
              <Phone className="w-[17px] h-[17px] text-[var(--color-primary)] shrink-0" aria-hidden="true" />
              <span>{FAQ_SECTION_CONTENT.phoneLabel}</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
