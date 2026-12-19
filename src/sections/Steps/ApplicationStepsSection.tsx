import React, { useState } from 'react';
import {
  APPLICATION_STEPS,
  APPLICATION_STEPS_HEADER,
} from '../../constants/content';
import { SectionHeader, SectionWrapper } from '../../components/layout';
import { NashkaReveal } from '../../components/ui/NashkaReveal';
import { STEP_ARTWORK_MAP } from './StepIcons';
import { SignatureCornerOrbit } from '../../components/ui/NashkaSignatureShapes';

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
          style={{
            ['--steps-progress' as string]: `${((activeIndex + 1) / APPLICATION_STEPS.length) * 100}%`,
          }}
        >
          {APPLICATION_STEPS.map(({ stepNumber, title, description }, idx) => {
            const StepArtwork = STEP_ARTWORK_MAP[idx] ?? STEP_ARTWORK_MAP[STEP_ARTWORK_MAP.length - 1];
            const isFinalStep = idx === APPLICATION_STEPS.length - 1;
            const isHighlighted = idx <= activeIndex;
            const isCurrent = idx === activeIndex;
            const nodeClass = [
              'step-node',
              isFinalStep ? 'step-node--final' : idx % 2 === 1 ? 'step-node--elevated' : '',
              isHighlighted ? 'step-node--reached' : '',
              isCurrent ? 'step-node--active' : '',
            ]
              .filter(Boolean)
              .join(' ');

            return (
              <li
                key={stepNumber}
                tabIndex={0}
                data-active={isCurrent ? 'true' : 'false'}
                onMouseEnter={() => setActiveIndex(idx)}
                onFocus={() => setActiveIndex(idx)}
                onClick={() => setActiveIndex(idx)}
                className={nodeClass}
              >
                <div className="step-node__track" aria-hidden="true">
                  <span className="step-node__medallion">
                    <StepArtwork className="step-node__svg" />
                  </span>
                </div>

                <div className="step-node__card">
                  {isFinalStep && <SignatureCornerOrbit className="step-node__orbit" />}
                  <span dir="ltr" className="step-node__num">
                    {stepNumber}
                  </span>
                  <h3 className="step-node__title">{title}</h3>
                  <p className="step-node__desc">{description}</p>
                  <span className="step-node__accent" aria-hidden="true" />
                </div>
              </li>
            );
          })}
        </ol>
      </NashkaReveal>
    </SectionWrapper>
  );
}
