export interface HeroTrustPillarItem {
  readonly id: string;
  readonly num: string;
  readonly iconKey: 'shieldCheck' | 'award' | 'badgeCheck' | 'rotateCcw';
  readonly title: string;
  readonly featured?: boolean;
}

export interface HeroGuaranteeTermItem {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
}

export const HERO_TRUST_RAIL: readonly HeroTrustPillarItem[] = [
  {
    id: 'licensed-company',
    num: '01',
    iconKey: 'shieldCheck',
    title: 'شركة مرخصة',
  },
  {
    id: 'specialized-expertise',
    num: '02',
    iconKey: 'award',
    title: 'خبرة متخصصة',
  },
  {
    id: 'issuance-guarantee',
    num: '03',
    iconKey: 'badgeCheck',
    title: 'ضمان الإصدار',
    featured: true,
  },
  {
    id: 'refund-guarantee',
    num: '04',
    iconKey: 'rotateCcw',
    title: 'ضمان الاسترداد',
  },
] as const;

export const HERO_GUARANTEE_TERMS: readonly HeroGuaranteeTermItem[] = [
  {
    id: 'issuance-policy',
    title: 'شروط ضمان الإصدار',
    summary:
      'نلتزم بمراجعة وتجهيز ملف التأشيرة بدقة كاملة واستيفاء كافة الضوابط الرسمية قبل التقديم، وفي حال تعذّر الإصدار بسبب خطأ إجرائي أو تجهيزي من جانبنا نعيد التقديم أو نرد كامل الرسوم وفق شروط التعاقد، مع خضوع الموافقة النهائية لتقييم الجهات المختصة بالمملكة العربية السعودية',
  },
  {
    id: 'refund-policy',
    title: 'شروط ضمان الاسترداد',
    summary:
      'يحق للمتقدم استرداد كامل الرسوم المدفوعة عند إلغاء الطلب قبل بدء التنفيذ أو حجز موعد البصمة، وفي حال بدء الإجراءات تخضع قيمة الاسترداد لما لم يُنفذ من خدمات ورسوم جهات وتُوضَّح كتابيًا قبل البدء',
  },
] as const;
