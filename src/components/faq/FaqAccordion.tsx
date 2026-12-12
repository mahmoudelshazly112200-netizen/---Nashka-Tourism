import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronsDownUp, MessageCircle, Search, X } from 'lucide-react';
import { CONTACT_CONFIG } from '../../constants/brand';
import { FAQ_CATEGORIES, FAQ_ITEMS } from '../../constants/content';
import { FaqCategory, FaqItem } from '../../types/visa';
import { Button } from '../ui/Button';
import { NashkaIcon } from '../ui/NashkaIcon';
import { trackWhatsAppClick } from '../../tracking/trackingManager';

interface FaqAccordionProps {
  items?: FaqItem[];
  enableFiltering?: boolean;
  columns?: 1 | 2;
}

function FormattedFaqAnswer({ answer }: { answer: string }) {
  const lines = answer.split('\n').map((line) => line.trim()).filter(Boolean);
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
    <div className="type-prose space-y-[var(--paragraph-gap)] text-right type-body text-[var(--color-text-secondary)]">
      {blocks.map((block, index) =>
        block.type === 'ul' ? (
          <ul key={`ul-${index}`} className="space-y-[var(--list-item-gap)] pr-[4px] m-0 list-none">
            {block.items.map((bullet, bulletIdx) => (
              <li key={`li-${bulletIdx}`} className="flex items-start gap-[8px]">
                <span
                  aria-hidden="true"
                  className="w-1.5 h-1.5 rounded-full bg-[var(--color-gold)] shrink-0 mt-[10px]"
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

export function FaqAccordion({
  items = FAQ_ITEMS,
  enableFiltering = false,
  columns = 2,
}: FaqAccordionProps) {
  const [selectedCategory, setSelectedCategory] = useState<FaqCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [openIds, setOpenIds] = useState<Set<string>>(() =>
    items[0]?.id ? new Set([items[0].id]) : new Set()
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      const matchesCat =
        !enableFiltering || selectedCategory === 'all' || item.category === selectedCategory;
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        item.question.toLowerCase().includes(q) || item.answer.toLowerCase().includes(q)
      );
    });
  }, [items, enableFiltering, selectedCategory, searchQuery]);

  const toggleItem = (id: string) => {
    setOpenIds((prev) => {
      if (!enableFiltering) {
        return prev.has(id) ? new Set() : new Set([id]);
      }
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const allFilteredOpen =
    filteredItems.length > 0 && filteredItems.every((item) => openIds.has(item.id));

  const handleToggleAll = () => {
    if (allFilteredOpen) {
      setOpenIds(new Set());
    } else {
      setOpenIds(new Set(filteredItems.map((item) => item.id)));
    }
  };

  const renderFaqCard = (item: FaqItem, idx: number) => {
    const isOpen = openIds.has(item.id);
    const panelId = `${item.id}-panel`;
    const buttonId = `${item.id}-button`;
    const numLabel = String(idx + 1).padStart(2, '0');

    return (
      <div
        key={item.id}
        data-open={isOpen ? 'true' : 'false'}
        className={`relative rounded-[var(--comp-accordion-radius)] border overflow-hidden transition-[box-shadow,border-color,background-color] duration-[var(--motion-duration-base)] ${
          isOpen
            ? 'border-[var(--comp-accordion-open-border)] bg-[var(--comp-accordion-bg)] shadow-[var(--comp-card-shadow-hover)]'
            : 'border-[var(--comp-accordion-border)] bg-[var(--comp-accordion-bg)] hover:border-[var(--color-primary)]/35 shadow-[var(--comp-card-shadow)]'
        }`}
      >
        <h3 className="m-0 font-cairo">
          <button
            id={buttonId}
            type="button"
            aria-expanded={isOpen}
            aria-controls={panelId}
            onClick={() => toggleItem(item.id)}
            className={`w-full min-h-[56px] sm:min-h-[64px] px-[var(--card-padding)] py-[12px] sm:py-[16px] text-right flex items-center justify-between gap-[12px] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--color-primary)] ${
              isOpen ? 'bg-[var(--comp-accordion-open-bg)]/55' : 'hover:bg-[var(--color-surface-subtle)]'
            }`}
          >
            <span className="flex items-center gap-[12px] min-w-0 flex-1 text-right">
              <span
                className={`inline-flex items-center justify-center type-badge font-nums shrink-0 select-none transition-colors w-8 h-8 rounded-full border [unicode-bidi:isolate] ${
                  isOpen
                    ? 'bg-[var(--color-primary)] text-[color:var(--color-white)] border-[var(--color-primary)]'
                    : 'bg-[var(--color-gold-soft)] text-[color:var(--color-gold-accessible)] border-[var(--color-gold)]/70'
                }`}
              >
                {numLabel}
              </span>
              <span
                className={`type-body !font-bold !leading-[var(--line-height-h3)] flex-1 text-right ${
                  isOpen ? 'text-[var(--color-primary)]' : 'text-[var(--color-text-primary)]'
                }`}
              >
                {item.question}
              </span>
            </span>

            <span
              className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-colors border ${
                isOpen
                  ? 'border-[var(--color-gold)] bg-[var(--color-primary)] text-[var(--color-gold)]'
                  : 'border-[var(--comp-accordion-border)] bg-[var(--color-surface-subtle)] text-[var(--color-primary)]'
              }`}
            >
              <NashkaIcon
                icon={ChevronDown}
                size="sm"
                tone={isOpen ? 'gold' : 'primary'}
                className={`transition-transform duration-[var(--motion-duration-base)] ${isOpen ? 'rotate-180' : ''}`}
              />
            </span>
          </button>
        </h3>

        <div
          id={panelId}
          role="region"
          aria-labelledby={buttonId}
          aria-hidden={!isOpen}
          className={`grid transition-[grid-template-rows,opacity] duration-[var(--motion-duration-base)] ease-[var(--motion-ease-out)] motion-reduce:transition-none ${
            isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0 pointer-events-none'
          }`}
        >
          <div className={`overflow-hidden ${isOpen ? 'visible' : 'invisible'}`}>
            <div className="px-[var(--card-padding)] pb-[var(--card-padding)] pt-[var(--card-content-gap)] border-t border-[var(--comp-accordion-border)] bg-[var(--comp-accordion-bg)]">
              <FormattedFaqAnswer answer={item.answer} />
            </div>
          </div>
        </div>
      </div>
    );
  };

  const midpoint = Math.ceil(filteredItems.length / 2);
  const firstColumnItems = filteredItems.slice(0, midpoint);
  const secondColumnItems = filteredItems.slice(midpoint);

  return (
    <div className="space-y-[var(--space-6)]">
      {enableFiltering && (
        <div className="bg-[var(--comp-card-bg)] rounded-[var(--comp-card-radius)] border border-[var(--comp-card-border)] p-[var(--card-padding)] space-y-[var(--space-4)] shadow-[var(--comp-card-shadow)]">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-[12px]">
            <div className="relative flex-1">
              <NashkaIcon
                icon={Search}
                size="sm"
                tone="muted"
                className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث في الأسئلة الشائعة..."
                aria-label="ابحث في الأسئلة الشائعة"
                className={[
                  'w-full h-[46px] pr-10 py-2 rounded-[var(--radius-control)] border border-[var(--comp-input-border)] bg-[var(--comp-input-bg-subtle)] type-input text-[var(--comp-input-text)] placeholder:text-[var(--comp-input-placeholder)] focus:outline-none focus:border-[var(--comp-input-border-focus)] focus:bg-[var(--comp-input-bg)] transition-colors',
                  searchQuery ? 'pl-12' : 'pl-3.5',
                ].join(' ')}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="مسح البحث"
                  className="w-11 h-11 min-w-[var(--btn-h-sm)] min-h-[var(--btn-h-sm)] rounded-[var(--radius-sm)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] flex items-center justify-center absolute left-0.5 top-1/2 -translate-y-1/2 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
                >
                  <NashkaIcon icon={X} size="sm" tone="muted" />
                </button>
              )}
            </div>

            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={handleToggleAll}
              disabled={filteredItems.length === 0}
              leadingIcon={ChevronsDownUp}
              leadingIconClassName="text-[var(--color-gold-accessible)]"
            >
              <span>{allFilteredOpen ? 'إغلاق جميع الإجابات' : 'فتح جميع الإجابات'}</span>
            </Button>
          </div>

          <div
            role="tablist"
            aria-label="تصنيف الأسئلة الشائعة"
            className="flex flex-nowrap sm:flex-wrap items-center gap-2 pt-0.5 overflow-x-auto pb-1 sm:pb-0 -mx-1 px-1 sm:mx-0 sm:px-0"
          >
            {FAQ_CATEGORIES.map((cat) => {
              const isSelected = selectedCategory === cat.value;
              return (
                <button
                  key={cat.value}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedCategory(cat.value)}
                  className={[
                    'whitespace-nowrap shrink-0 min-h-[44px] px-3.5 rounded-[var(--radius-control)] type-btn-sm transition-colors cursor-pointer border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]',
                    isSelected
                      ? 'bg-[var(--color-primary)] text-[var(--color-white)] border-[var(--color-primary)]'
                      : 'bg-[var(--color-surface-subtle)] text-[var(--color-text-primary)] border-[var(--color-border-hairline)] hover:border-[var(--color-gold)] hover:text-[var(--color-primary)]',
                  ].join(' ')}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {filteredItems.length === 0 ? (
        <div
          role="status"
          aria-live="polite"
          className="bg-[var(--comp-card-bg)] rounded-[var(--comp-card-radius)] border border-[var(--comp-card-border)] p-6 sm:p-10 text-center space-y-4"
        >
          <p className="m-0 type-h3 text-[var(--color-text-primary)]">
            لم يتم العثور على أسئلة مطابقة لبحثك
          </p>
          <p className="m-0 type-body text-[var(--color-text-secondary)] max-w-md mx-auto">
            تواصل مع فريق نشكا للسياحة مباشرة عبر واتساب للإجابة عن سؤالك بشكل فوري ودقيق
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Button
              href={CONTACT_CONFIG.getWhatsappHref()}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                trackWhatsAppClick({
                  button_name: 'faq_empty_search_whatsapp',
                  button_location: 'faq_accordion_empty_state',
                  section_name: 'faq',
                  event_source: 'faq_accordion',
                })
              }
              variant="whatsapp"
              size="md"
              leadingIcon={MessageCircle}
              leadingIconClassName="text-[var(--color-gold)]"
            >
              <span>اسأل فريق نشكا عبر واتساب</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('all');
              }}
            >
              إعادة ضبط التصفية
            </Button>
          </div>
        </div>
      ) : columns === 2 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-[var(--grid-gap-faq)] md:gap-[var(--grid-gap)] items-start">
          <div className="flex flex-col gap-[var(--grid-gap-faq)] items-stretch">
            {firstColumnItems.map(renderFaqCard)}
          </div>
          <div className="flex flex-col gap-[var(--grid-gap-faq)] items-stretch">
            {secondColumnItems.map((item, idx) => renderFaqCard(item, midpoint + idx))}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-[var(--grid-gap-faq)] items-start">
          {filteredItems.map(renderFaqCard)}
        </div>
      )}
    </div>
  );
}
