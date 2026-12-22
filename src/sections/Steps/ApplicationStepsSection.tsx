import React, { useState } from 'react';
import {
  APPLICATION_STEPS,
  APPLICATION_STEPS_HEADER,
} from '../../constants/content';
import { SectionHeader, SectionWrapper } from '../../components/layout';
import { NashkaReveal } from '../../components/ui/NashkaReveal';
import { STEP_ARTWORK_MAP } from './StepIcons';

const stepsStyles = `
#steps.nashka-steps{background:#fff;color:#222c53;padding:clamp(34px,4.5vw,68px) 12px;font-family:var(--font-arabic,'Cairo'),sans-serif}
#steps .nashka-container{padding-inline:0!important;max-width:1080px}
#steps .nashka-section-header{margin-bottom:clamp(22px,3vw,34px)}
#steps .steps-rail{list-style:none;padding:0;margin:0 auto;max-width:1080px;display:grid;grid-template-columns:minmax(0,1fr);gap:0;background:#f5f8fc;border:1px solid #e5edf6;border-radius:22px;overflow:hidden;position:relative}
#steps .steps-rail:before,#steps .steps-rail:after{content:none!important;display:none!important}
#steps .ns-item{display:block;position:relative;margin:0;padding:0;min-width:0;border:0;border-radius:0;background:transparent;box-shadow:none;grid-column:auto;height:100%}
#steps .ns-item+.ns-item .ns-trigger{border-top:1px solid #293d6412}
#steps .ns-trigger{position:relative;width:100%;height:100%;display:grid;grid-template-columns:32px 40px minmax(0,1fr);align-items:center;column-gap:10px;padding:14px 12px;background:transparent;border:0;text-align:right;cursor:pointer;font-family:inherit;color:inherit;transition:background-color .18s cubic-bezier(.16,1,.3,1)}
#steps .ns-trigger:focus-visible{outline:3px solid #505fa1;outline-offset:-3px;z-index:2}
#steps .ns-item--final .ns-trigger{background:#fbf8f0}
#steps .ns-item--active .ns-trigger{background:#edf2fb}
#steps .ns-item--final.ns-item--active .ns-trigger{background:#f7f1e1}

/* Connected hairline timeline spine (mobile/tablet vertical) */
#steps .ns-rail-cell{position:relative;display:flex;align-items:center;justify-content:center;align-self:stretch;min-height:40px}
#steps .ns-rail-cell:before,#steps .ns-rail-cell:after{content:'';position:absolute;left:50%;width:1.5px;transform:translateX(-50%);background:#dce4f0;transition:background-color .2s ease}
#steps .ns-rail-cell:before{top:-15px;bottom:calc(50% + 16px)}
#steps .ns-rail-cell:after{top:calc(50% + 16px);bottom:-15px}
#steps .ns-item:first-child .ns-rail-cell:before{display:none}
#steps .ns-item:last-child .ns-rail-cell:after{display:none}
#steps .ns-item--reached .ns-rail-cell:before{background:#c5a45a}
#steps .ns-item--reached.ns-item--next-reached .ns-rail-cell:after{background:#c5a45a}

/* Editorial squarish index tile (matches #documents .nd-number) */
#steps .ns-num{position:relative;z-index:1;display:grid;place-items:center;width:32px;height:32px;border-radius:10px;background:#eef2fa;color:#2e2f7f;font-size:13.5px;font-weight:700;line-height:1;font-variant-numeric:tabular-nums;transition:background-color .18s ease,color .18s ease,box-shadow .18s ease}
#steps .ns-item--final .ns-num{background:#f4ead2;color:#85641e}
#steps .ns-item--active .ns-num{background:#2e2f7f;color:#fff;box-shadow:0 3px 10px #2e2f7f29}
#steps .ns-item--final.ns-item--active .ns-num{background:#b58d34;color:#fff;box-shadow:0 3px 10px #b58d3430}

/* Icon vessel (matches #benefits .nb-icon) */
#steps .ns-icon{display:grid;place-items:center;width:40px;height:40px;border-radius:12px;background:#fff;border:1px solid #e6edf6;flex:none;transition:transform .18s cubic-bezier(.16,1,.3,1),border-color .18s ease}
#steps .ns-item--final .ns-icon{border-color:#eadfc4}
#steps .ns-icon svg{width:29px;height:29px;display:block}

/* Typography */
#steps .ns-copy{min-width:0;display:grid;gap:2px}
#steps .ns-title{margin:0;color:#242958;font-size:clamp(15px,3.9vw,17px);font-weight:800;line-height:1.4}
#steps .ns-item--final .ns-title{color:#5e4515}
#steps .ns-desc{margin:0;color:#505d73;font-size:clamp(11.8px,3.2vw,13.5px);font-weight:500;line-height:1.5}

@media(min-width:600px){
  #steps.nashka-steps{padding-inline:clamp(20px,4vw,54px)}
  #steps .ns-trigger{grid-template-columns:36px 44px minmax(0,1fr);column-gap:14px;padding:16px 20px}
  #steps .ns-num{width:36px;height:36px;border-radius:12px;font-size:15px}
  #steps .ns-rail-cell:before{top:-17px;bottom:calc(50% + 18px)}
  #steps .ns-rail-cell:after{top:calc(50% + 18px);bottom:-17px}
  #steps .ns-icon{width:44px;height:44px;border-radius:14px}
  #steps .ns-icon svg{width:32px;height:32px}
  #steps .ns-title{font-size:17.5px}
  #steps .ns-desc{font-size:14.5px;line-height:1.6}
}

@media(max-width:359px){
  #steps.nashka-steps{padding-inline:8px}
  #steps .ns-trigger{grid-template-columns:28px 36px minmax(0,1fr);column-gap:8px;padding:12px 10px}
  #steps .ns-num{width:28px;height:28px;border-radius:9px;font-size:12.5px}
  #steps .ns-rail-cell:before{top:-13px;bottom:calc(50% + 14px)}
  #steps .ns-rail-cell:after{top:calc(50% + 14px);bottom:-13px}
  #steps .ns-icon{width:36px;height:36px;border-radius:11px}
  #steps .ns-icon svg{width:26px;height:26px}
  #steps .ns-desc{font-size:11.2px}
}

@media(min-width:960px){
  #steps .steps-rail{grid-template-columns:repeat(5,minmax(0,1fr));gap:0}
  #steps .ns-item+.ns-item .ns-trigger{border-top:0;border-inline-start:1px solid #293d6412}
  #steps .ns-trigger{display:flex;flex-direction:column;align-items:center;justify-content:flex-start;text-align:center;gap:0;padding:24px 16px 26px}
  #steps .ns-rail-cell{width:100%;height:36px;min-height:36px;margin-bottom:20px;align-self:auto;flex:none}
  /* Horizontal RTL rail connectors: inline-start = right (prev), inline-end = left (next) */
  #steps .ns-rail-cell:before,#steps .ns-rail-cell:after{top:50%;bottom:auto;left:auto;width:auto;height:1.5px;transform:translateY(-50%)}
  #steps .ns-rail-cell:before{inset-inline-start:-17px;inset-inline-end:calc(50% + 22px)}
  #steps .ns-rail-cell:after{inset-inline-start:calc(50% + 22px);inset-inline-end:-17px}
  #steps .ns-num{width:36px;height:36px;border-radius:12px;font-size:15px}
  #steps .ns-icon{width:54px;height:54px;border-radius:16px;margin-bottom:14px}
  #steps .ns-icon svg{width:36px;height:36px}
  #steps .ns-copy{gap:6px;max-width:20ch;text-wrap:balance}
  #steps .ns-title{font-size:clamp(16px,1.25vw,18px);line-height:1.45}
  #steps .ns-desc{font-size:14px;line-height:1.65}
}

@media(hover:hover) and (pointer:fine){
  #steps .ns-trigger:hover .ns-icon{transform:translateY(-2px);border-color:#c6d4e9}
  #steps .ns-item--final .ns-trigger:hover .ns-icon{border-color:#dec994}
}

@media(prefers-reduced-motion:reduce){
  #steps .ns-trigger,#steps .ns-num,#steps .ns-icon,#steps .ns-rail-cell:before,#steps .ns-rail-cell:after{transition:none}
  #steps .ns-trigger:hover .ns-icon{transform:none}
}
`;

export function ApplicationStepsSection() {
  const [activeIndex, setActiveIndex] = useState<number>(0);

  return (
    <SectionWrapper
      id="steps"
      variant="primary"
      surface="canvas"
      layoutPattern="timeline"
      className="nashka-steps"
      ariaLabelledBy="steps-heading"
    >
      <style>{stepsStyles}</style>

      <SectionHeader
        id="steps-heading"
        title={APPLICATION_STEPS_HEADER.title}
        align="center"
        headingVariant="featured"
        goldRule
        reveal
      />

      <NashkaReveal delay={0.04}>
        <ol
          dir="rtl"
          data-testid="steps-timeline"
          className="steps-rail"
        >
          {APPLICATION_STEPS.map(({ stepNumber, title, description }, idx) => {
            const StepArtwork = STEP_ARTWORK_MAP[idx] ?? STEP_ARTWORK_MAP[STEP_ARTWORK_MAP.length - 1];
            const isFinalStep = idx === APPLICATION_STEPS.length - 1;
            const isReached = idx <= activeIndex;
            const isNextReached = idx + 1 <= activeIndex;
            const isCurrent = idx === activeIndex;
            const itemClass = [
              'ns-item',
              isFinalStep ? 'step-node--final ns-item--final' : '',
              isReached ? 'ns-item--reached' : '',
              isNextReached ? 'ns-item--next-reached' : '',
              isCurrent ? 'ns-item--active' : '',
            ]
              .filter(Boolean)
              .join(' ');

            return (
              <li
                key={stepNumber}
                data-active={isCurrent ? 'true' : 'false'}
                className={itemClass}
              >
                <button
                  type="button"
                  aria-current={isCurrent ? 'step' : undefined}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onFocus={() => setActiveIndex(idx)}
                  onClick={() => setActiveIndex(idx)}
                  className="ns-trigger"
                >
                  <span className="ns-rail-cell" aria-hidden="true">
                    <span dir="ltr" className="ns-num font-nums">
                      {stepNumber}
                    </span>
                  </span>

                  <span className="ns-icon" aria-hidden="true">
                    <StepArtwork />
                  </span>

                  <span className="ns-copy">
                    <span className="ns-title">{title}</span>
                    <span className="ns-desc">{description}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </NashkaReveal>
    </SectionWrapper>
  );
}
