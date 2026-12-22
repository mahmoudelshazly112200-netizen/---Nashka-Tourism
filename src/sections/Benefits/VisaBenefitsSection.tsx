import React from 'react';
import { VISA_BENEFIT_CARDS, VISA_BENEFITS_HEADER } from '../../constants/content';
import { BENEFIT_ICON_MAP } from './BenefitIcons';

const copy: Record<string, [string, string]> = {
  'تنقّل بحرية بكل مدن المملكة': ["حرية التنقّل","بين مدن المملكة"],
  'ادخل وغادر عبر أي مطار دولي': ["مرونة السفر","عبر مطارات المملكة الدولية"],
  'أدِّ العمرة بتأشيرتك السياحية': ["أداء العمرة","باستخدام التأشيرة السياحية"],
  'زُر أهلك وأقاربك بالمملكة': ["زيارة الأقارب","الأهل والأقارب والأصدقاء"],
  'سافر دون الحاجة لكفيل': ["دون كفيل","لا يشترط وجود كفيل أو قريب"],
  'سافري دون اشتراط محرم': ["للسيدات","السفر دون اشتراط محرم"],
  'قدّم طلبك دون كشف طبي': ["دون فحص طبي","لا يلزم فحص طبي مسبق"],
};

const styles = `
#benefits.nb-section{padding:clamp(32px,4.5vw,68px) clamp(14px,4vw,54px);background:#fff;color:#222c53;font-family:var(--font-arabic,'Cairo'),sans-serif}
.nb-section .nb-inner{max-width:1080px;margin:auto}
.nb-section #benefits-section-heading{text-align:center;font-size:clamp(25px,3vw,36px);font-weight:800;line-height:1.5;margin:0 0 clamp(22px,3vw,34px)}
.nb-section #benefits-section-heading:after{content:"";display:block;margin:11px auto 0;width:38px;height:2px;background:#c5a45a}
.nb-section .nb-layout{display:grid;gap:18px;grid-template-columns:minmax(0,1fr)}
.nb-section .nb-block{min-width:0;border-radius:22px;padding:clamp(16px,2.4vw,30px);display:flex;flex-direction:column;background:#f3f7fb}
.nb-section .nb-before{background:#fbfaf7}
.nb-section .nb-block h3{display:flex;align-items:center;gap:10px;font-weight:800;color:#282f68;line-height:1.5;font-size:clamp(19px,1.8vw,23px);margin:0 0 14px}
.nb-section .nb-block h3:before{content:"";width:4px;height:1em;background:#bc9b50;border-radius:6px}
.nb-section .nb-items{display:grid;grid-template-columns:minmax(0,1fr);padding:0;margin:0;list-style:none;flex:1}
.nb-section .nb-item{display:flex;align-items:center;min-width:0;gap:13px;padding:13px 0;font-size:clamp(15px,1.35vw,17px);line-height:1.7;font-weight:650;color:#2b3653}
.nb-section .nb-item+.nb-item{border-top:1px solid #293d6414}
.nb-section .nb-icon{width:44px;height:44px;border-radius:14px;display:grid;place-items:center;background:#fff;flex:none;color:#2e2f7f}
.nb-section .nb-icon svg{width:34px;height:34px;display:block}
.nb-section .nb-item:last-child{padding-bottom:4px}
.nb-section .nb-copy{display:grid;gap:3px;min-width:0;text-wrap:balance}
.nb-section .nb-copy strong{color:#282f68;font-size:clamp(17px,1.5vw,19px);font-weight:800;line-height:1.55}
.nb-section .nb-copy span{color:#505d73;font-size:clamp(14px,1.2vw,16px);font-weight:500;line-height:1.7}
@media(min-width:520px){
.nb-section .nb-trip .nb-items{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.nb-section .nb-trip .nb-item{border:none;flex-direction:column;background:#fff;border-radius:16px;justify-content:center;text-align:center;padding:18px 10px;gap:8px}
.nb-section .nb-trip .nb-icon,.nb-section .nb-trip .nb-icon svg{width:46px;height:46px}
}
@media(min-width:820px){
.nb-section .nb-layout{grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:22px}
.nb-section .nb-before .nb-icon{height:50px;width:50px}
.nb-section .nb-before .nb-icon svg{width:39px;height:39px}
.nb-section .nb-before .nb-item{padding:16px 0}
.nb-section .nb-block h3{margin-bottom:20px}
}
@media(max-width:359px){.nb-section .nb-item{gap:9px}.nb-section .nb-icon{width:38px;height:38px}.nb-section .nb-icon svg{width:31px;height:31px}}
`;

const groups = [
  { key: 'trip', title: 'أثناء رحلتك', items: VISA_BENEFIT_CARDS.slice(0, 4) },
  { key: 'before', title: 'قبل السفر', items: VISA_BENEFIT_CARDS.slice(4) },
];

export function VisaBenefitsSection() {
  return (
    <section id="benefits" dir="rtl" aria-labelledby="benefits-section-heading" className="nb-section nashka-scroll-target">
      <style>{styles}</style>
      <div className="nb-inner">
        <h2 id="benefits-section-heading">{VISA_BENEFITS_HEADER.title}</h2>
        <div className="nb-layout" data-testid="visa-benefits-grid">
          {groups.map(group => (
            <div className={'nb-block nb-' + group.key} key={group.key}>
              <h3 id={'nb-' + group.key}>{group.title}</h3>
              <ul className="nb-items" role="list" aria-labelledby={'nb-' + group.key}>
                {group.items.map(card => {
                  const Icon = BENEFIT_ICON_MAP[card.iconKey];
                  const [title, description] = copy[card.title.trim()] ?? [card.title];
                  return (
                    <li className="nb-item" key={card.id}>
                      <span className="nb-icon" aria-hidden="true"><Icon className="nb-drawing" /></span>
                      <span className="nb-copy">
                        <strong>{title}</strong>
                        {description && <span>{description}</span>}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
