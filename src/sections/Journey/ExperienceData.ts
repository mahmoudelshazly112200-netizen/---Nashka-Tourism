export interface ExperienceObjectPosition {
  desktop: string;
  tablet: string;
  mobile: string;
}

export type ExperienceId =
  | 'umrah'
  | 'madinah'
  | 'riyadh'
  | 'family-reunion'
  | 'family-travel'
  | 'alula';

export type ExperienceGroup = 'sacred' | 'discovery' | 'family';

export interface ExperienceItem {
  id: ExperienceId;
  title: string;
  description: string;
  imageUrl: string;
  imageSrcSet: string;
  imageAlt: string;
  width: number;
  height: number;
  isPrimary?: boolean;
  group: ExperienceGroup;
  sizes: string;
  objectPosition: ExperienceObjectPosition;
  gridSlot:
    | 'sacred-start'
    | 'sacred-end'
    | 'discovery-top'
    | 'discovery-bottom'
    | 'family-start'
    | 'family-end';
}

export const DISCOVER_SAUDI_HEADER = {
  title: 'اكتشف المملكة',
  description: 'تجارب روحانية وسياحية ولحظات لا تُنسى.',
} as const;

export const SAUDI_EXPERIENCES: ExperienceItem[] = [
  {
    id: 'umrah',
    title: 'أداء العمرة',
    description: 'رحلة إيمانية لا تُنسى',
    imageUrl: '/assets/discover/umrah.webp',
    imageSrcSet:
      '/assets/discover/umrah-640.webp 640w, /assets/discover/umrah-960.webp 960w, /assets/discover/umrah.webp 1086w',
    imageAlt: 'معتمر يتأمل الكعبة المشرفة وبرج الساعة في المسجد الحرام بمكة المكرمة',
    width: 1086,
    height: 1448,
    isPrimary: true,
    group: 'sacred',
    sizes: '(min-width: 1024px) 410px, 50vw',
    objectPosition: {
      desktop: '50% 42%',
      tablet: '50% 42%',
      mobile: '50% 34%',
    },
    gridSlot: 'sacred-start',
  },
  {
    id: 'madinah',
    title: 'زيارة المسجد النبوي',
    description: 'لحظات من السكينة والطمأنينة',
    imageUrl: '/assets/discover/madinah.webp',
    imageSrcSet:
      '/assets/discover/madinah-640.webp 640w, /assets/discover/madinah-960.webp 960w, /assets/discover/madinah.webp 1086w',
    imageAlt: 'زائر يقف في ساحة المسجد النبوي الشريف أمام القبة الخضراء والمآذن عند الغروب',
    width: 1086,
    height: 1448,
    isPrimary: true,
    group: 'sacred',
    sizes: '(min-width: 1024px) 410px, 50vw',
    objectPosition: {
      desktop: '50% 38%',
      tablet: '50% 38%',
      mobile: '50% 30%',
    },
    gridSlot: 'sacred-end',
  },
  {
    id: 'riyadh',
    title: 'السياحة في الرياض',
    description: 'اكتشف جمال المملكة الحديثة',
    imageUrl: '/assets/discover/riyadh.webp',
    imageSrcSet:
      '/assets/discover/riyadh-640.webp 640w, /assets/discover/riyadh-960.webp 960w, /assets/discover/riyadh.webp 1280w',
    imageAlt: 'عائلة تشاهد أفق مدينة الرياض وبرج المملكة وقت الغروب',
    width: 1280,
    height: 720,
    group: 'discovery',
    sizes: '(min-width: 1024px) 410px, (min-width: 768px) 50vw, 100vw',
    objectPosition: {
      desktop: '50% 22%',
      tablet: '50% 22%',
      mobile: '50% 20%',
    },
    gridSlot: 'discovery-top',
  },
  {
    id: 'alula',
    title: 'استكشاف العُلا',
    description: 'رحلة عبر التاريخ والطبيعة',
    imageUrl: '/assets/discover/alula.webp',
    imageSrcSet:
      '/assets/discover/alula-640.webp 640w, /assets/discover/alula-960.webp 960w, /assets/discover/alula.webp 1280w',
    imageAlt: 'مسافران يتأملان الواجهة الصخرية المنحوتة في العُلا عند شروق الشمس',
    width: 1280,
    height: 720,
    group: 'discovery',
    sizes: '(min-width: 1024px) 410px, (min-width: 768px) 50vw, 100vw',
    objectPosition: {
      desktop: '50% 34%',
      tablet: '50% 34%',
      mobile: '50% 32%',
    },
    gridSlot: 'discovery-bottom',
  },
  {
    id: 'family-reunion',
    title: 'زيارة الأحباب',
    description: 'لقاءات طال انتظارها',
    imageUrl: '/assets/discover/family-reunion.webp',
    imageSrcSet:
      '/assets/discover/family-reunion-640.webp 640w, /assets/discover/family-reunion-960.webp 960w, /assets/discover/family-reunion.webp 1280w',
    imageAlt: 'لقاء عائلي دافئ وعناق مليء بالفرح بين الأحباب في المملكة',
    width: 1280,
    height: 720,
    group: 'family',
    sizes: '(min-width: 1024px) 620px, (min-width: 768px) 50vw, 100vw',
    objectPosition: {
      desktop: '50% 20%',
      tablet: '50% 18%',
      mobile: '50% 18%',
    },
    gridSlot: 'family-start',
  },
  {
    id: 'family-travel',
    title: 'السفر العائلي',
    description: 'اصنع ذكريات مع عائلتك',
    imageUrl: '/assets/discover/family-travel.webp',
    imageSrcSet:
      '/assets/discover/family-travel-640.webp 640w, /assets/discover/family-travel-960.webp 960w, /assets/discover/family-travel.webp 1280w',
    imageAlt: 'عائلة سعيدة تسير في صالة المطار استعداداً لرحلتها إلى المملكة العربية السعودية',
    width: 1280,
    height: 720,
    group: 'family',
    sizes: '(min-width: 1024px) 620px, (min-width: 768px) 50vw, 100vw',
    objectPosition: {
      desktop: '50% 16%',
      tablet: '50% 16%',
      mobile: '50% 14%',
    },
    gridSlot: 'family-end',
  },
];
