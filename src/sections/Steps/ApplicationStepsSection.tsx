import React from 'react';
import {
  CheckCircle2,
  Clock,
  FileText,
  Fingerprint,
  ShieldCheck,
} from 'lucide-react';
import {
  APPLICATION_STEPS,
  APPLICATION_STEPS_HEADER,
} from '../../constants/content';
import {
  NashkaCard,
  SectionGrid,
  SectionHeader,
  SectionWrapper,
} from '../../components/layout';
import { NashkaIconBox } from '../../components/ui/NashkaIcon';
import { NashkaReveal } from '../../components/ui/NashkaReveal';

const STEP_ICONS = [FileText, ShieldCheck, Fingerprint, Clock, CheckCircle2] as const;

export function ApplicationStepsSection() {
  return (
    <SectionWrapper
      id="steps"
      variant="primary"
      surface="canvas"
      layoutPattern="timeline"
      ariaLabelledBy="steps-heading"
    >
      <SectionHeader
        id="steps-heading"
        title={APPLICATION_STEPS_HEADER.title}
        align="center"
        reveal
      />

      <NashkaReveal delay={0.04}>
        <SectionGrid
          as="ol"
          preset="steps-5"
          gap="compact"
          equalHeight
          testId="steps-timeline"
        >
          {APPLICATION_STEPS.map(({ stepNumber, title, description }, idx) => {
            const StepIcon = STEP_ICONS[idx] ?? CheckCircle2;

            return (
              <NashkaCard
                key={stepNumber}
                as="li"
                interactive
                padding="standard"
                direction="row-to-col-lg"
                className="items-start lg:items-center gap-[14px] lg:gap-[12px] text-right lg:text-center"
              >
                <NashkaIconBox
                  icon={StepIcon}
                  size="emblem"
                  tone="goldRing"
                  shape="circle"
                />

                <div className="min-w-0 flex-1 lg:flex-none flex flex-col items-start lg:items-center">
                  <span
                    dir="ltr"
                    className="inline-block font-nums font-bold text-[13px] leading-[1.3] text-[var(--color-gold-accessible)] tabular-nums [unicode-bidi:isolate] mb-[4px]"
                  >
                    {stepNumber}
                  </span>
                  <h3 className="m-0 font-cairo font-bold text-[16px] lg:text-[17px] leading-[1.35] text-[var(--color-primary-dark)]">
                    {title}
                  </h3>
                  <p className="m-0 mt-[8px] font-cairo font-medium text-[14px] lg:text-[14.5px] leading-[1.6] text-[var(--color-text-primary)]">
                    {description}
                  </p>
                </div>
              </NashkaCard>
            );
          })}
        </SectionGrid>
      </NashkaReveal>
    </SectionWrapper>
  );
}
