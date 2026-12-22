import React from 'react';
import { VISA_DETAIL_ITEMS, VISA_DETAILS_HEADER } from '../../constants/content';
import { VISA_DETAIL_ICON_MAP, type VisaDetailIconId } from './VisaDetailIcons';

const cards = [...VISA_DETAIL_ITEMS.filter(item => 'numericValue' in item), ...VISA_DETAIL_ITEMS.filter(item => !('numericValue' in item))];

const styles = `
#visa-details.nv-details{background:#fff;color:#222c53;padding:clamp(32px,4vw,62px) clamp(14px,4vw,54px);font-family:var(--font-arabic,'Cairo'),sans-serif}
.nv-details .nv-sheet{max-width:1080px;margin:auto}
.nv-details #nk-visa-title{font-size:clamp(25px,3vw,36px);line-height:1.5;font-weight:800;text-align:center;margin:0 0 clamp(22px,3vw,34px)}
.nv-details #nk-visa-title:after{content:"";display:block;width:38px;height:2px;background:#c5a45a;margin:11px auto 0}
.nv-details .nv-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;align-items:start}
.nv-details .nv-card{position:relative;min-width:0;background:#fff;border:1px solid #dfe7f1;box-shadow:0 3px 14px #21395c08;border-radius:18px;transition:border-color .2s,box-shadow .2s,transform .2s,background-color .2s}
.nv-details .nv-time{background:#f5f8fc;border-color:#e5edf6}
.nv-details .nv-card summary{display:flex;flex-direction:column;align-items:flex-start;justify-content:center;list-style:none;cursor:pointer;position:relative;padding:16px;gap:4px;border-radius:inherit;text-align:right;min-height:151px}
.nv-details summary::-webkit-details-marker{display:none}
.nv-details summary::marker{content:""}
.nv-details summary:focus-visible{outline:3px solid #505fa1;outline-offset:3px}
.nv-details .nv-icon{display:grid;place-items:center;width:38px;height:38px;flex:none;color:#2e2f7f;margin-bottom:6px}
.nv-details .nv-icon svg{width:100%;height:100%;display:block}





.nv-details .nv-label{font-size:clamp(15px,1.5vw,17px);font-weight:600;color:#48566b;line-height:1.6}
.nv-details .nv-answer{display:flex;align-items:baseline;gap:6px;color:#282e70;font-size:clamp(20px,2.1vw,26px);line-height:1.45;font-weight:800;min-height:34px}
.nv-details .nv-answer bdi{font:700 clamp(28px,3vw,36px)/1.15 Inter,Arial,sans-serif;letter-spacing:-.025em;font-variant-numeric:tabular-nums}
.nv-details .nv-unit{font-size:clamp(16px,1.65vw,20px);font-weight:700}
.nv-details .nv-card[open]{border-color:#aebdd8;background:#f6f9fd;box-shadow:0 5px 15px #2438610b}
.nv-details .nv-explanation{margin:0 16px;padding:12px 0 16px;border-top:1px solid #dce5f0;font-size:15px;line-height:1.8;color:#34415b;text-wrap:pretty}
.nv-details .nv-note{margin:16px auto 0;color:#526077;text-align:center;font-size:13px;line-height:1.8;text-wrap:balance}
.nv-details .nv-fit{display:block;position:relative;min-width:0;width:100%;flex:1 1 0%;text-align:right;white-space:nowrap}
.nv-details .nv-ink{display:inline-block;vertical-align:baseline;width:max-content;transform-origin:right center}
.nv-details .nv-card .nv-answer .nv-unit-fit{flex:1 1 0%;min-width:0;font-weight:800}
.nv-details .nv-card .nv-answer:has(.nv-unit-fit){gap:6px}
.nv-details .nv-duration .nv-answer:not(:has(bdi)){font-size:clamp(20px,1.95vw,23px)}
.nv-details .nv-days{font-weight:800;white-space:nowrap}
.nv-details .nv-duration{--line-width:clamp(101px,calc(9.56vw + 5.5px),115px)}
.nv-details .nv-duration :is(.nv-label,.nv-answer){width:min(100%,var(--line-width));justify-self:start;justify-content:space-between;white-space:nowrap;gap:4px}
.nv-details .nv-duration .nv-words{display:flex;justify-content:space-between;width:100%;align-items:baseline}
@media(min-width:961px){.nv-days .nv-short{display:none}}
@media(min-width:1080px){.nv-days .nv-extra-length{display:none}}
@media(max-width:369px){.nv-details .nv-grid{gap:9px}.nv-details .nv-card summary{padding:12px;min-height:144px}.nv-details .nv-icon{width:34px;height:34px}.nv-details .nv-explanation{margin-inline:12px;font-size:14px}}
@media(min-width:660px){.nv-details .nv-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(14px,1.7vw,22px)}.nv-details .nv-card summary{padding:20px;min-height:168px}.nv-details .nv-explanation{margin-inline:20px}}
@media(min-width:960px){.nv-details .nv-card summary{display:grid;grid-template-columns:60px 1fr;grid-template-rows:auto auto;align-content:center;align-items:center;column-gap:18px;row-gap:5px;min-height:152px;padding:26px 23px}.nv-details .nv-icon{grid-row:1/3;width:60px;height:60px;background:#eaf0f8;border-radius:18px;margin:0;padding:9px}.nv-details .nv-explanation{margin-inline:23px}}
@media(hover:hover) and (pointer:fine){.nv-details .nv-card:hover{transform:translateY(-3px);border-color:#b7c7df;box-shadow:0 8px 22px #21395c10}}
@media(prefers-reduced-motion:reduce){.nv-details .nv-card{transition:none;transform:none}.nv-details .nv-card:hover{transform:none}}
`;

function explanation(id: string, label: string) {
  switch (id) {
    case 'validity': return 'تحقّق من تاريخ انتهاء الصلاحية المدوّن على التأشيرة قبل السفر.';
    case 'stay-duration': return 'هذه أقصى مدة للإقامة. راجع مدة الإقامة المدوّنة على تأشيرتك.';
    case 'processing-time': return 'المدة تقديرية، وقد يختلف موعد صدور القرار من طلب لآخر.';
    default:
      if (label === 'نوع التأشيرة') return 'هذه التفاصيل تخص التأشيرة السياحية السعودية للمصريين.';
      if (label === 'مرات الدخول') return 'دخول واحد إلى المملكة. لا تشمل التأشيرة دخولًا ثانيًا بعد المغادرة.';
      if (label === 'البصمة') return 'يلزم الحضور الشخصي لتسجيل البصمة في الموعد المحدد.';
      return '';
  }
}

// A joining point for each Arabic phrase. Keep its accessible name unmodified.
const stretchPoints: Record<string, string> = {
  'مدة الإصدار': 'م|دة الإصدار',
  'نوع التأشيرة': 'نوع التأشي|رة',
  'مرات الدخول': 'مرات الدخ|ول',
  'البصمة': 'البص|مة',
  'أيام': 'أي|ام',
  'سياحة': 'سياح|ة',
  'مرة واحدة': 'م|رة واحدة',
  'مطلوب': 'مط|لوب',
};

function BalancedText({ text }: { text: string }) {
  const box = React.useRef<HTMLSpanElement>(null);
  const ink = React.useRef<HTMLSpanElement>(null);
  React.useLayoutEffect(() => {
    const host = box.current;
    const line = ink.current;
    if (!host || !line) return;
    let alive = true;
    const fit = () => {
      if (!alive) return;
      const width = host.getBoundingClientRect().width;
      if (!width) return;
      const pattern = stretchPoints[text];
      line.style.transform = 'none';
      line.textContent = text;
      const base = line.getBoundingClientRect().width;
      if (!base) return;
      if (pattern && width > base) {
        line.textContent = pattern.replace('|', 'ــــ');
        const step = (line.getBoundingClientRect().width - base) / 4;
        const count = step > 0 ? Math.min(18, Math.round((width - base) / step)) : 0;
        line.textContent = pattern.replace('|', 'ـ'.repeat(count));
      }
      const actual = line.getBoundingClientRect().width;
      if (actual) line.style.transform = 'scaleX(' + width / actual + ')';
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(host);
    observer.observe(line);
    document.fonts.ready.then(fit);
    return () => { alive = false; observer.disconnect(); };
  }, [text]);
  return (
    <span ref={box} className="nv-fit">
      <span className="sr-only">{text}</span>
      <span className="nv-ink" ref={ink} aria-hidden="true">{text}</span>
    </span>
  );
}

export function VisaDetailsSection() {
  return (
    <section id="visa-details" dir="rtl" aria-labelledby="nk-visa-title" className="nv-details nashka-scroll-target">
      <style>{styles}</style>
      <div className="nv-sheet">
        <h2 id="nk-visa-title">{VISA_DETAILS_HEADER.title}</h2>
        <div className="nv-grid" data-testid="visa-details-grid">
          {cards.map(item => {
            const Icon = VISA_DETAIL_ICON_MAP[item.id as VisaDetailIconId];
            const isDays = item.id === 'validity' || item.id === 'stay-duration';
            const label = item.id === 'processing-time' ? 'مدة الإصدار' : item.label === 'عدد مرات الدخول' ? 'مرات الدخول' : item.label;
            const value = 'valueText' in item ? item.valueText : '';
            const numeric = 'numericValue' in item;
            return (
              <details key={item.id} className={isDays ? 'nv-card nv-time nv-duration' : numeric ? 'nv-card nv-time nv-duration' : 'nv-card nv-duration'}>
                <summary>
                  <span className="nv-icon" aria-hidden="true"><Icon /></span>
                  <span className="nv-label">{isDays ? <><span className="sr-only">{label}</span><span className="nv-words" aria-hidden="true"><span>{item.id === 'stay-duration' ? 'مــــــدة' : 'مــــدة'}</span><span>{label.replace(/^مدة /, '')}</span></span></> : <BalancedText text={label} />}</span>
                  <span className="nv-answer">
                    {'numericValue' in item ? <><bdi dir="ltr">{item.numericValue}</bdi><span className={isDays ? "nv-unit" : "nv-unit nv-unit-fit"}>{isDays ? <><span className="sr-only">{'unitText' in item ? item.unitText : ''}</span><span aria-hidden="true" className="nv-days">يومًـــــ<span className="nv-extra-length">ـ</span><span className="nv-short">ـ</span>ا</span></> : <BalancedText text={String('unitText' in item ? item.unitText : '')} />}</span></> : <BalancedText text={value === 'سياحية' ? 'سياحة' : value === 'مطلوبة' ? 'مطلوب' : String(value)} />}
                  </span>
                </summary>
                <p className="nv-explanation">{explanation(item.id, label)}</p>
              </details>
            );
          })}
        </div>
        <p className="nv-note">الإقامة حتى 90 يومًا، ومدة الإصدار تقديرية.</p>
      </div>
    </section>
  );
}
