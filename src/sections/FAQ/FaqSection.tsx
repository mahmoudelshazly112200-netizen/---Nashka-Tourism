import React, { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Minus, Plus } from 'lucide-react';
import { FAQ_ITEMS, FAQ_SECTION_CONTENT } from '../../constants/content';
import { FormattedFaqAnswer } from '../../components/faq/FormattedFaqAnswer';

/**
 * Sales-priority ordering specified in FAQ Implementation Document V1.0 (§8),
 * preserving all approved FAQ_ITEMS verbatim without altering facts, prices,
 * or refund policy.
 */
const FAQ_PRIORITY_IDS: readonly string[] = [
  'faq-7', // هل يمكن أداء العمرة؟
  'faq-2', // ما المستندات المطلوبة؟
  'faq-4', // كم تستغرق التأشيرة؟
  'faq-1', // كم سعر التأشيرة؟
  'faq-5', // هل الحضور لتساهيل إلزامي؟
  'faq-8', // هل توجد رسوم إضافية؟
  'faq-6', // هل قبول التأشيرة مضمون؟
  'faq-10', // ماذا لو تعذّر إصدار التأشيرة؟
  'faq-3', // متى يُطلب كشف الحساب؟
  'faq-9', // كيف أبدأ التقديم؟
];

export function FaqSection() {
  const [openId, setOpenId] = useState<string | null>(null);
  const triggerRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const orderedItems = useMemo(() => {
    const itemById = new Map(FAQ_ITEMS.map((item) => [item.id, item]));
    const prioritized = FAQ_PRIORITY_IDS.map((id) => itemById.get(id)).filter(
      (item): item is (typeof FAQ_ITEMS)[number] => Boolean(item)
    );
    const seen = new Set(prioritized.map((item) => item.id));
    const remaining = FAQ_ITEMS.filter((item) => !seen.has(item.id));
    return [...prioritized, ...remaining];
  }, []);

  const handleToggle = (id: string) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  const handleKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    idx: number
  ) => {
    const len = orderedItems.length;
    if (len === 0) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      triggerRefs.current[(idx + 1) % len]?.focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      triggerRefs.current[(idx - 1 + len) % len]?.focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      triggerRefs.current[0]?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      triggerRefs.current[len - 1]?.focus();
    }
  };

  return (
    <section
      id="faq"
      dir="rtl"
      aria-labelledby="faq-heading"
      className="faq-section nashka-scroll-target"
    >
      <div className="faq-container">
        <header className="faq-header">
          <h2 id="faq-heading" className="faq-title m-0">
            {FAQ_SECTION_CONTENT.title}
          </h2>
          <p className="faq-description m-0">
            كل ما تحتاج معرفته قبل التقديم.
          </p>
        </header>

        <div data-testid="faq-grid" className="faq-grid">
          {orderedItems.map((item, idx) => {
            const isOpen = openId === item.id;
            const buttonId = `${item.id}-button`;
            const panelId = `${item.id}-panel`;

            return (
              <div
                key={item.id}
                data-testid="faq-item"
                data-state={isOpen ? 'open' : 'closed'}
                className="faq-card"
              >
                <h3 className="faq-card-heading m-0">
                  <button
                    ref={(el) => {
                      triggerRefs.current[idx] = el;
                    }}
                    id={buttonId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => handleToggle(item.id)}
                    onKeyDown={(event) => handleKeyDown(event, idx)}
                    className="faq-trigger"
                  >
                    <span className="faq-question">{item.question}</span>
                    <span className="faq-icon" aria-hidden="true">
                      {isOpen ? (
                        <Minus className="faq-icon-svg" strokeWidth={2} />
                      ) : (
                        <Plus className="faq-icon-svg" strokeWidth={2} />
                      )}
                    </span>
                  </button>
                </h3>

                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={buttonId}
                  aria-hidden={!isOpen}
                  data-state={isOpen ? 'open' : 'closed'}
                  className="faq-panel"
                >
                  <div className="faq-panel-inner">
                    <div className="faq-answer">
                      <FormattedFaqAnswer answer={item.answer} variant="v1" />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="faq-contact">
          <p className="faq-contact-prompt m-0">
            {FAQ_SECTION_CONTENT.supportPrompt}
          </p>
          <Link to="/contact" className="faq-contact-btn">
            تواصل معنا
          </Link>
        </div>
      </div>
    </section>
  );
}
