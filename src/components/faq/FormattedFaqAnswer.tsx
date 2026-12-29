import React from 'react';

type FaqAnswerBlock =
  | { type: 'p'; text: string; isLead: boolean }
  | { type: 'note'; label: string; rest: string }
  | { type: 'ul'; items: string[] };

const NOTE_PREFIX_RE = /^(ملاحظة:|تنبيه:|لا يشمل السعر:|لا يشمل:)\s*(.*)$/;
const LEAD_TOKEN_RE = /^(نعم،|لا،|لا يُطلب)(?=\s|$)/;
const KEY_TERM_SPLIT_RE =
  /(7,900 جنيه مصري|4,500 جنيه مصري|70,000 جنيه مصري|3 أيام عمل|3 أشهر|6 أشهر|4×6 سم)/g;
const KEY_TERM_EXACT_RE =
  /^(?:7,900 جنيه مصري|4,500 جنيه مصري|70,000 جنيه مصري|3 أيام عمل|3 أشهر|6 أشهر|4×6 سم)$/;

function parseFaqAnswer(answer: string): FaqAnswerBlock[] {
  const lines = answer
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  const blocks: FaqAnswerBlock[] = [];

  for (const line of lines) {
    if (line.startsWith('- ')) {
      const itemText = line.slice(2).trim();
      if (!itemText) continue;
      const lastBlock = blocks[blocks.length - 1];
      if (lastBlock && lastBlock.type === 'ul') {
        lastBlock.items.push(itemText);
      } else {
        blocks.push({ type: 'ul', items: [itemText] });
      }
      continue;
    }

    const noteMatch = line.match(NOTE_PREFIX_RE);
    if (noteMatch) {
      blocks.push({
        type: 'note',
        label: noteMatch[1],
        rest: noteMatch[2].trim(),
      });
      continue;
    }

    blocks.push({
      type: 'p',
      text: line,
      isLead: blocks.length === 0,
    });
  }

  return blocks;
}

function renderInlineEmphasis(
  text: string,
  strongClassName: string,
  highlightLead = false
): React.ReactNode {
  let workingText = text;
  let leadNode: React.ReactNode = null;

  if (highlightLead) {
    const leadMatch = text.match(LEAD_TOKEN_RE);
    if (leadMatch) {
      leadNode = <strong className={strongClassName}>{leadMatch[1]}</strong>;
      workingText = text.slice(leadMatch[1].length);
    }
  }

  const parts = workingText.split(KEY_TERM_SPLIT_RE);

  return (
    <>
      {leadNode}
      {parts.map((part, idx) =>
        KEY_TERM_EXACT_RE.test(part) ? (
          <strong key={`k-${idx}`} className={strongClassName}>
            {part}
          </strong>
        ) : (
          <React.Fragment key={`t-${idx}`}>{part}</React.Fragment>
        )
      )}
    </>
  );
}

interface FormattedFaqAnswerProps {
  answer: string;
  variant?: 'default' | 'v1';
}

export function FormattedFaqAnswer({
  answer,
  variant = 'default',
}: FormattedFaqAnswerProps) {
  const blocks = parseFaqAnswer(answer);

  if (variant === 'v1') {
    return (
      <div className="faq-answer-stack">
        {blocks.map((block, index) => {
          if (block.type === 'ul') {
            return (
              <ul key={`ul-${index}`} className="faq-answer-list">
                {block.items.map((bullet, bulletIdx) => (
                  <li key={`li-${bulletIdx}`} className="faq-answer-item">
                    <span aria-hidden="true" className="faq-answer-bullet" />
                    <span>{renderInlineEmphasis(bullet, 'faq-strong')}</span>
                  </li>
                ))}
              </ul>
            );
          }

          if (block.type === 'note') {
            return (
              <p key={`note-${index}`} className="faq-answer-note m-0">
                <strong className="faq-note-label">{block.label}</strong>
                {block.rest ? (
                  <> {renderInlineEmphasis(block.rest, 'faq-strong')}</>
                ) : null}
              </p>
            );
          }

          return (
            <p key={`p-${index}`} className="faq-answer-para m-0">
              {renderInlineEmphasis(block.text, 'faq-strong', block.isLead)}
            </p>
          );
        })}
      </div>
    );
  }

  const strongClass = 'font-semibold text-[var(--color-text-primary)]';

  return (
    <div className="type-prose space-y-[var(--paragraph-gap)] text-right type-body text-[var(--color-text-secondary)]">
      {blocks.map((block, index) => {
        if (block.type === 'ul') {
          return (
            <ul
              key={`ul-${index}`}
              className="space-y-[var(--list-item-gap)] pr-[4px] m-0 list-none"
            >
              {block.items.map((bullet, bulletIdx) => (
                <li key={`li-${bulletIdx}`} className="flex items-start gap-[8px]">
                  <span
                    aria-hidden="true"
                    className="w-1.5 h-1.5 rounded-full bg-[var(--color-gold)] shrink-0 mt-[10px]"
                  />
                  <span>{renderInlineEmphasis(bullet, strongClass)}</span>
                </li>
              ))}
            </ul>
          );
        }

        if (block.type === 'note') {
          return (
            <p
              key={`note-${index}`}
              className="m-0 pt-2.5 border-t border-[var(--color-border-hairline)] text-[var(--color-text-secondary)]"
            >
              <strong className="font-semibold text-[var(--color-primary)]">
                {block.label}
              </strong>
              {block.rest ? (
                <> {renderInlineEmphasis(block.rest, strongClass)}</>
              ) : null}
            </p>
          );
        }

        return (
          <p key={`p-${index}`} className="m-0">
            {renderInlineEmphasis(block.text, strongClass, block.isLead)}
          </p>
        );
      })}
    </div>
  );
}
