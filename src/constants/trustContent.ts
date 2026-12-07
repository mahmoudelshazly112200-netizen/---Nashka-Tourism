export interface HeroTrustPillarItem {
  readonly id: string;
  readonly num: string;
  readonly iconKey: 'shieldCheck' | 'award' | 'badgeCheck' | 'clock';
  readonly title: string;
  readonly description: string;
}

export const HERO_TRUST_RAIL: readonly HeroTrustPillarItem[] = [
  {
    id: 'licensed-company',
    num: '01',
    iconKey: 'shieldCheck',
    title: 'شركة مرخصة',
    description: 'كيان سياحي معتمد يعمل وفق الضوابط الرسمية',
  },
  {
    id: 'visa-expertise',
    num: '02',
    iconKey: 'award',
    title: 'خبرة بالتأشيرات',
    description: 'إعداد احترافي لملفات التأشيرة السياحية السعودية',
  },
  {
    id: 'credibility-transparency',
    num: '03',
    iconKey: 'badgeCheck',
    title: 'مصداقية وشفافية',
    description: 'تكلفة معلنة مسبقًا دون أي رسوم خفية',
  },
  {
    id: 'commitment-followup',
    num: '04',
    iconKey: 'clock',
    title: 'التزام ومتابعة',
    description: 'متابعة مستمرة لملفك من التقديم حتى الصدور',
  },
] as const;
