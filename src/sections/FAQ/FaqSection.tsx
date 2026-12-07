import React, { useState } from 'react';
import { MessageCircle, Minus, Phone, Plus } from 'lucide-react';
import { CONTACT_CONFIG } from '../../constants/brand';
import { FAQ_ITEMS } from '../../constants/content';
import { FaqItem } from '../../types/visa';
import { NashkaReveal } from '../../components/ui/NashkaReveal';
import { NashkaSection } from '../../components/layout/NashkaSection';
import { SectionHeading } from '../../components/ui/SectionHeading';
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
    <div className="type-prose space-y-[8px] text-right type-body text-[var(--color-text-secondary)]">
      {blocks.map((block, index) =>
        block.type === 'ul' ? (
          <ul key={`ul-${index}`} className="space-y-[6px] m-0 p-0 list-none">
            {block.items.map((bullet, bulletIdx) => (
              <li key={`li-${bulletIdx}`} className="flex items-start gap-[8px]">
                <span
                  aria-hidden="true"
                  className="w-[6px] h-[6px] rounded-full bg-[var(--color-gold)] shrink-0 mt-[10px]"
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
  const [openId, setOpenId] = useState<string | null>(FAQ_ITEMS[0]?.id ?? null);

  const firstColumn = FAQ_ITEMS.slice(0, 5);
  const secondColumn = FAQ_ITEMS.slice(5, 10);

  const handleToggle = (id: string) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  const renderRow = (item: FaqItem, absoluteIndex: number) => {
    const isOpen = openId === item.id;
    const panelId = `${item.id}-panel`;
    const buttonId = `${item.id}-button`;
    const indexLabel = String(absoluteIndex + 1).padStart(2, '0');

    return (
      <article
        key={item.id}
        data-open={isOpen ? 'true' : 'false'}
        className={[
          'transition-colors duration-200',
          isOpen ? 'bg-[var(--color-surface-subtle)]/80' : 'bg-transparent hover:bg-[var(--color-surface-subtle)]/50',
        ].join(' ')}
      >
        <h3 className="m-0 type-h3">
          <button
            id={buttonId}
            type="button"
            aria-expanded={isOpen}
            aria-controls={panelId}
            onClick={() => handleToggle(item.id)}
            className="w-full min-h-[56px] md:min-h-[62px] px-[8px] sm:px-[12px] py-[14px] md:py-[18px] flex items-center justify-between gap-[12px] text-right bg-transparent cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--color-focus-ring)]"
          >
            <span className="flex items-baseline gap-[10px] min-w-0 flex-1 text-right">
              <span
                dir="ltr"
                className="type-numeral text-[var(--color-gold-accessible)] shrink-0"
              >
                {indexLabel}
              </span>
              <span
                className={[
                  'type-h3 text-right min-w-0 flex-1 transition-colors',
                  isOpen ? 'text-[var(--color-primary)]' : 'text-[var(--color-text-primary)]',
                ].join(' ')}
              >
                {item.question}
              </span>
            </span>

            <span
              aria-hidden="true"
              className={[
                'inline-flex items-center justify-center w-[30px] h-[30px] rounded-[8px] border shrink-0 transition-colors duration-200',
                isOpen
                  ? 'bg-[var(--color-primary)] border-[var(--color-primary)] text-[var(--color-gold)]'
                  : 'bg-[var(--color-surface-canvas)] border-[var(--color-border-hairline)] text-[var(--color-primary)]',
              ].join(' ')}
            >
              {isOpen ? (
                <Minus className="w-[16px] h-[16px]" strokeWidth={2.2} />
              ) : (
                <Plus className="w-[16px] h-[16px]" strokeWidth={2.2} />
              )}
            </span>
          </button>
        </h3>

        <div
          id={panelId}
          role="region"
          aria-labelledby={buttonId}
          aria-hidden={!isOpen}
          className={[
            'grid transition-[grid-template-rows,opacity] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none',
            isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0 pointer-events-none',
          ].join(' ')}
        >
          <div className={isOpen ? 'overflow-hidden visible' : 'overflow-hidden invisible'}>
            <div className="px-[8px] sm:px-[12px] pr-[34px] sm:pr-[38px] pb-[18px] pt-[2px]">
              <FormattedAnswer answer={item.answer} />
            </div>
          </div>
        </div>
      </article>
    );
  };

  return (
    <NashkaSection
      id="faq"
      ariaLabelledBy="faq-heading"
      variant="primary"
      surface="canvas"
    >
      <SectionHeading
        id="faq-heading"
        title="الأسئلة الشائعة"
      />

        {/* Minimal Two-Column Hairline Accordion (Zero Floating Boxed Cards) */}
        <NashkaReveal delay={0.04}>
          <div
            data-testid="faq-grid"
            className="grid grid-cols-1 lg:grid-cols-2 gap-x-[36px] xl:gap-x-[48px] gap-y-0 items-start"
          >
            <div className="border-t border-b lg:border-b border-[var(--color-border-hairline)] divide-y divide-[var(--color-border-hairline)]">
              {firstColumn.map((item, idx) => renderRow(item, idx))}
            </div>
            <div className="border-b border-[var(--color-border-hairline)] lg:border-t divide-y divide-[var(--color-border-hairline)]">
              {secondColumn.map((item, idx) => renderRow(item, 5 + idx))}
            </div>
          </div>
        </NashkaReveal>

        {/* Bottom Support Prompt */}
        <div className="mt-[32px] md:mt-[40px] text-center">
          <p className="m-0 mb-[16px] type-h3 text-[var(--color-primary)]">
            لديك استفسار آخر؟
          </p>

          <div className="grid grid-cols-2 gap-[12px] w-full max-w-[360px] md:max-w-[380px] mx-auto">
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
              className="h-[48px] px-[16px] sm:px-[24px] rounded-[12px] bg-[var(--comp-btn-primary-bg)] hover:bg-[var(--comp-btn-primary-bg-hover)] active:bg-[var(--comp-btn-primary-bg-active)] text-[var(--comp-btn-primary-text)] type-btn inline-flex items-center justify-center gap-[8px] whitespace-nowrap transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus-ring)]"
            >
              <MessageCircle className="w-[18px] h-[18px] text-[var(--color-gold)] shrink-0" aria-hidden="true" />
              <span>واتساب</span>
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
              className="h-[48px] px-[16px] sm:px-[24px] rounded-[12px] bg-[var(--color-surface-subtle)] hover:bg-[var(--color-gold-soft)] text-[var(--color-primary)] border border-[var(--color-border-hairline)] hover:border-[var(--color-gold)] type-btn inline-flex items-center justify-center gap-[8px] whitespace-nowrap transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus-ring)]"
            >
              <Phone className="w-[18px] h-[18px] text-[var(--color-gold-accessible)] shrink-0" aria-hidden="true" />
              <span>طلب اتصال</span>
            </a>
          </div>
      </div>
    </NashkaSection>
  );
}
