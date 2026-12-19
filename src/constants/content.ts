import {
  BankStatementStatus,
  FaqCategory,
  FaqItem,
  JourneyDestinationCardItem,
  StepItem,
  VisaBenefitCardItem,
} from '../types/visa';
import {
  AdminPermissions,
  AdminRole,
  AssignableStaffRole,
  RolePermissionMatrix,
} from '../types/admin';

import heroReceptionArchImg from '../assets/images/hero_saudi_reception_arch_1797633627077.jpg';
import heroKingdomGatewayImg from '../assets/images/hero_featured_kingdom_gateway_1797256520213.jpg';
import heroRiyadhPortraitImg from '../assets/images/hero_riyadh_kingdom_portrait_1794662637800.jpg';
import umrahCourtyardImg from '../assets/images/umrah_custom_user.jpg';
import makkahHaramImg from '../assets/images/dest_makkah_sanctuary_editorial_1797633628457.jpg';
import madinahMosqueImg from '../assets/images/madinah_prophets_mosque_1794659159543.jpg';
import riyadhSkylineImg from '../assets/images/dest_riyadh_twilight_editorial_1797633627596.jpg';
import alulaRocksImg from '../assets/images/dest_alula_maraya_1794656707628.jpg';
import alulaNatureImg from '../assets/images/hero_saudi_tourism_1794656705960.jpg';
import shoppingBoulevardImg from '../assets/images/saudi_shopping_boulevard_1794659161007.jpg';
import jeddahEventsImg from '../assets/images/dest_jeddah_albalad_editorial_1797633627880.jpg';
import diriyahHeritageImg from '../assets/images/dest_diriyah_heritage_1794656709969.jpg';
import familyHospitalityImg from '../assets/images/saudi_family_hospitality_1794682805497.jpg';
import riyadhSeasonFestivalImg from '../assets/images/riyadh_season_festival_1794682805164.jpg';
import egyptianPassportCoverImg from '../assets/images/egyptian_passport_cover_1797354831667.jpg';
import personalPhoto4x6Img from '../assets/images/personal_photo_4x6_1797354832218.jpg';
import bankStatementSampleImg from '../assets/images/bank_statement_sample_1797354832646.jpg';

export const GENERATED_IMAGES = {
  heroAmbassadorVisa: '/assets/aistudio/c7e5c66b-2560-48a5-9fa8-c7b6760cf820_9063390b.webp',
  heroReceptionArch: heroReceptionArchImg,
  heroKingdomGateway: heroKingdomGatewayImg,
  heroRiyadhPortrait: heroRiyadhPortraitImg,
  umrahCourtyard: umrahCourtyardImg,
  makkahHaram: makkahHaramImg,
  madinahMosque: madinahMosqueImg,
  riyadhSkyline: riyadhSkylineImg,
  alulaRocks: alulaRocksImg,
  alulaNature: alulaNatureImg,
  shoppingBoulevard: shoppingBoulevardImg,
  jeddahEvents: jeddahEventsImg,
  diriyahHeritage: diriyahHeritageImg,
  familyHospitality: familyHospitalityImg,
  riyadhSeasonFestival: riyadhSeasonFestivalImg,
  egyptianPassportCover: egyptianPassportCoverImg,
  personalPhoto4x6: personalPhoto4x6Img,
  bankStatementSample: bankStatementSampleImg,
} as const;

export const NAV_LINKS = [
  { label: 'الرسوم', href: '/#pricing' },
  { label: 'المستندات', href: '/#documents' },
  { label: 'خطوات التقديم', href: '/#steps' },
  { label: 'الأسئلة الشائعة', href: '/#faq' },
  { label: 'تواصل معنا', href: '/contact' },
] as const;

export { HERO_TRUST_RAIL } from './trustContent';

export const HERO_SECTION_CONTENT = {
  ariaLabel: 'تأشيرة السياحة — المملكة العربية السعودية',
  eyebrow: 'المملكة العربية السعودية',
  title: 'تأشيرة السياحة',
  subheadline: 'رحلتك تبدأ مع نشكا',
  description:
    'نتولى تجهيز مستنداتك وإجراءات تأشيرتك ونتابع طلبك حتى صدورها بكل احترافية',
  ctaLabel: 'قدم طلبك الآن',
} as const;

export const VISA_BENEFITS_HEADER = {
  title: 'مميزات التأشيرة',
} as const;

export const VISA_BENEFIT_CARDS: VisaBenefitCardItem[] = [
  {
    id: 'mobility',
    numberLabel: '01',
    iconKey: 'mobility',
    title: 'تنقّل بحرية بكل مدن المملكة',
    description: 'حرية التنقل والزيارة في مختلف مناطق المملكة طوال فترة الإقامة',
  },
  {
    id: 'airport',
    numberLabel: '02',
    iconKey: 'airport',
    title: 'ادخل وغادر عبر أي مطار دولي',
    description: 'دخول وخروج مرن عبر جميع المطارات الدولية المعتمدة بالمملكة',
  },
  {
    id: 'umrah',
    numberLabel: '03',
    iconKey: 'umrah',
    title: 'أدِّ العمرة بتأشيرتك السياحية',
    description: 'إمكانية أداء مناسك العمرة وفق الضوابط النظامية المعتمدة',
  },
  {
    id: 'family-relatives',
    numberLabel: '04',
    iconKey: 'family-relatives',
    title: 'زُر أهلك وأقاربك بالمملكة',
    description: 'فرصة لزيارة الأهل والأقارب المقيمين داخل المملكة خلال إقامتك',
  },
  {
    id: 'no-sponsor',
    numberLabel: '05',
    iconKey: 'no-sponsor',
    title: 'سافر دون الحاجة لكفيل',
    description: 'لا تتطلب وجود دعوة أو كفيل أو جهة استضافة داخل المملكة',
  },
  {
    id: 'no-mahram',
    numberLabel: '06',
    iconKey: 'no-mahram',
    title: 'سافري دون اشتراط محرم',
    description: 'تقديم وسفر متاحان للسيدات باستقلالية كاملة دون اشتراط محرم',
  },
  {
    id: 'no-medical',
    numberLabel: '07',
    iconKey: 'no-medical',
    title: 'قدّم طلبك دون كشف طبي',
    description: 'إجراءات ميسرة تبدأ بجواز السفر والصورة الشخصية دون فحص طبي مسبق',
  },
];

export const VISA_DETAILS_HEADER = {
  title: 'تفاصيل التأشيرة',
} as const;

export const VISA_DETAIL_ITEMS = [
  {
    id: 'visa-type',
    number: '01',
    label: 'نوع التأشيرة',
    valueText: 'سياحية',
  },
  {
    id: 'validity',
    number: '02',
    label: 'مدة الصلاحية',
    numericValue: '90',
    unitText: 'يومًا',
  },
  {
    id: 'stay-duration',
    number: '03',
    label: 'مدة الإقامة',
    prefixText: 'حتى',
    numericValue: '90',
    unitText: 'يومًا',
  },
  {
    id: 'entries',
    number: '04',
    label: 'عدد مرات الدخول',
    valueText: 'مرة واحدة',
  },
  {
    id: 'processing-time',
    number: '05',
    label: 'مدة الإجراءات المتوقعة',
    numericValue: '3',
    unitText: 'أيام',
  },
  {
    id: 'biometric',
    number: '06',
    label: 'البصمة',
    valueText: 'مطلوبة',
  },
] as const;

export const BIOMETRIC_NOTICE_TEXT = 'البصمة الحيوية: يتطلب الحضور الشخصي لتسجيل البصمة';

export const BIOMETRIC_REQUIREMENT_CALLOUT = {
  title: 'البصمة الحيوية',
  description: 'يتطلب الحضور الشخصي لتسجيل البصمة',
} as const;

export const PRICING_SECTION_CONTENT = {
  title: 'سعر التأشيرة',
  currencyUnitLabel: 'جنيه مصري للفرد',
  priceNote: 'شامل الرسوم الحكومية وخدمات التقديم',
  ctaLabel: 'قدّم الآن',
  inclusionsTitle: 'السعر يشمل',
  services: [
    {
      id: 'visa-form',
      title: 'تعبئة طلب التأشيرة',
      iconKey: 'fileText',
    },
    {
      id: 'enjaz-fees',
      title: 'سداد رسوم إنجاز',
      iconKey: 'badgeCheck',
    },
    {
      id: 'fingerprint-appointment',
      title: 'حجز موعد البصمة',
      iconKey: 'fingerprint',
    },
    {
      id: 'bookings',
      title: 'تجهيز الحجوزات المطلوبة',
      iconKey: 'plane',
    },
    {
      id: 'medical-insurance',
      title: 'توفير التأمين الطبي المعتمد',
      iconKey: 'shieldCheck',
    },
    {
      id: 'application-followup',
      title: 'متابعة الطلب حتى صدور التأشيرة',
      iconKey: 'clock',
    },
  ],
} as const;

export const JOURNEY_SECTION_CONTENT = {
  title: 'اكتشف المملكة',
} as const;

export const JOURNEY_DESTINATIONS: JourneyDestinationCardItem[] = [
  {
    id: 'dest-makkah',
    city: 'مكة المكرمة',
    landmark: 'المسجد الحرام',
    imageUrl: GENERATED_IMAGES.makkahHaram,
    objectPositionClass: 'object-[56%_44%]',
  },
  {
    id: 'dest-madinah',
    city: 'المدينة المنورة',
    landmark: 'المسجد النبوي الشريف',
    imageUrl: GENERATED_IMAGES.madinahMosque,
    objectPositionClass: 'object-[42%_38%]',
  },
  {
    id: 'dest-riyadh',
    city: 'الرياض',
    landmark: 'الحداثة والحياة العصرية',
    imageUrl: GENERATED_IMAGES.riyadhSkyline,
    objectPositionClass: 'object-[50%_46%]',
  },
  {
    id: 'dest-alula',
    city: 'العُلا',
    landmark: 'وجهة الطبيعة والتراث',
    imageUrl: GENERATED_IMAGES.alulaRocks,
    objectPositionClass: 'object-[48%_46%]',
  },
  {
    id: 'dest-jeddah',
    city: 'جدة',
    landmark: 'سحر البحر الأحمر',
    imageUrl: GENERATED_IMAGES.jeddahEvents,
    objectPositionClass: 'object-[52%_42%]',
  },
];

export const WHY_NASHKA_CONTENT = {
  eyebrow: 'نشكا للسياحة',
  title: 'لماذا يختار المسافرون نشكا؟',
  subtitle: 'تنظيم واضح من اللحظة الأولى، ومراجعة دقيقة لكل تفصيلة في ملفك حتى تستلم تأشيرتك باطمئنان.',
  pillars: [
    {
      id: 'precise-review',
      title: 'مراجعة دقيقة قبل التقديم',
      description: 'نفحص وضوح الجواز والصورة الشخصية ومطابقتهما للشروط لتفادي أي ملاحظات أو تأخير غير ضروري.',
    },
    {
      id: 'transparent-cost',
      title: 'وضوح تام في السعر والمشتملات',
      description: 'السعر المعلن يشمل الرسوم الحكومية وخدمات التقديم والتأمين وحجز البصمة دون مصروفات مفاجئة.',
    },
    {
      id: 'integrated-dossier',
      title: 'تجهيز متكامل للملف',
      description: 'نتولى تعبئة طلب إنجاز، تجهيز الحجوزات المطلوبة، توفير التأمين الطبي، وحجز موعد البصمة في تساهيل.',
    },
    {
      id: 'direct-followup',
      title: 'متابعة مباشرة برقم مرجعي',
      description: 'تستلم رقم مرجع فوري لمتابعة حالة ملفك خطوة بخطوة مع تواصل مباشر عبر واتساب أو الهاتف.',
    },
  ],
} as const;

export const ALL_DESTINATIONS_GUIDE: JourneyDestinationCardItem[] = [
  ...JOURNEY_DESTINATIONS,
  {
    id: 'dest-diriyah',
    city: 'الدرعية التاريخية',
    landmark: 'حي الطريف والتراث السعودي',
    imageUrl: GENERATED_IMAGES.diriyahHeritage,
    objectPositionClass: 'object-[54%_45%]',
  },
];

export const REQUIRED_DOCUMENTS_SECTION_CONTENT = {
  title: 'المستندات المطلوبة',
  startStageTitle: 'عند بدء التقديم',
  biometricStageTitle: 'عند إجراء البصمة',
  biometricExplanatoryNote: 'كشف الحساب البنكي غير مطلوب عند بدء التقديم',
} as const;

export const REQUIRED_DOCUMENTS_CARDS = [
  {
    id: 'doc-passport',
    iconKey: 'passport',
    title: 'صورة جواز السفر',
    description: 'ساري لمدة 6 أشهر على الأقل',
    timingLabel: 'عند بدء التقديم',
    isBiometricOnly: false,
  },
  {
    id: 'doc-photo',
    iconKey: 'photo',
    title: 'صورة شخصية',
    description: 'حديثة بمقاس 4×6 سم',
    timingLabel: 'عند بدء التقديم',
    isBiometricOnly: false,
  },
  {
    id: 'doc-bank',
    iconKey: 'bank',
    title: 'كشف حساب بنكي لآخر 3 أشهر',
    description: 'برصيد يبدأ من 50,000 جنيه',
    timingLabel: 'أثناء إجراء البصمة',
    isBiometricOnly: true,
  },
] as const;

export const DOCUMENTS_EXPLANATORY_NOTE =
  'كشف الحساب البنكي يُطلب فقط أثناء إجراء البصمة، وليس ضمن مستندات بدء التقديم';

export const APPLICATION_STEPS_HEADER = {
  title: 'خطوات التقديم',
} as const;

export const APPLICATION_STEPS: StepItem[] = [
  {
    stepNumber: '01',
    title: 'إرسال المستندات',
    description: 'صورة جواز السفر وصورة شخصية',
  },
  {
    stepNumber: '02',
    title: 'مراجعة الملف',
    description: 'نراجع المستندات ونتأكد من اكتمالها',
  },
  {
    stepNumber: '03',
    title: 'تجهيز الطلب',
    description: 'نجهّز طلب إنجاز والحجوزات والتأمين',
  },
  {
    stepNumber: '04',
    title: 'حجز موعد البصمة',
    description: 'نحجز الموعد ونجهّز مستنداته',
  },
  {
    stepNumber: '05',
    title: 'استلام التأشيرة',
    description: 'نتابع صدور التأشيرة واستلام الجواز',
  },
];

export const BANK_STATEMENT_OPTIONS: {
  value: BankStatementStatus;
  labelAr: string;
  descriptionAr: string;
}[] = [
  {
    value: BankStatementStatus.AVAILABLE_IF_REQUESTED,
    labelAr: 'متوفر وجاهز لموعد تساهيل',
    descriptionAr:
      'لديّ كشف حساب بنكي برصيد لا يقل عن 50,000 جنيه مصري، وسأقدمه لاحقاً أثناء موعد البصمة فقط',
  },
  {
    value: BankStatementStatus.NOT_AVAILABLE_CURRENTLY,
    labelAr: 'أجهّزه قبل موعد البصمة',
    descriptionAr:
      'سأبدأ الملف الآن بجواز السفر والصورة الشخصية فقط، وسأجهز كشف الحساب قبل موعد البصمة في تساهيل',
  },
  {
    value: BankStatementStatus.NEED_CONSULTATION,
    labelAr: 'أحتاج إلى استشارة من نشكا',
    descriptionAr:
      'أرغب في استشارة فريق نشكا حول بدائل وتفاصيل كشف الحساب المطلوب عند موعد البصمة',
  },
];

export const FAQ_CATEGORIES: { value: FaqCategory; label: string }[] = [
  { value: 'all', label: 'جميع الأسئلة' },
  { value: 'cost_fees', label: 'التكلفة والرسوم' },
  { value: 'documents_biometrics', label: 'المستندات والبصمة' },
  { value: 'processing_rules', label: 'المدة والضوابط' },
  { value: 'application_tracking', label: 'التقديم والمتابعة' },
];

export const FAQ_SECTION_CONTENT = {
  title: 'الأسئلة الشائعة',
  supportPrompt: 'لديك استفسار آخر؟',
  whatsappLabel: 'واتساب',
  phoneLabel: 'طلب اتصال',
} as const;

export const FINAL_CTA_CONTENT = {
  title: 'جاهز لرحلتك القادمة؟',
  description: 'ارفع جواز السفر والصورة الشخصية الآن ليبدأ فريق نشكا تجهيز ملف تأشيرتك.',
  primaryCtaLabel: 'قدّم طلبك الآن',
  secondaryCtaLabel: 'تتبع طلب سابق',
} as const;

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'faq-1',
    category: 'cost_fees',
    question: 'كم سعر التأشيرة؟',
    answer:
      '7,400 جنيه مصري للفرد، شامل الرسوم الحكومية وخدمات التقديم: تعبئة طلب التأشيرة، وسداد رسوم إنجاز، وحجز موعد البصمة، وتجهيز الحجوزات المطلوبة، وتوفير التأمين الطبي المعتمد، ومتابعة الطلب حتى صدور التأشيرة.',
  },
  {
    id: 'faq-2',
    category: 'documents_biometrics',
    question: 'ما المستندات المطلوبة؟',
    answer:
      'صورة جواز سفر ساري لمدة 6 أشهر على الأقل، وصورة شخصية حديثة مقاس 4×6 سم.',
  },
  {
    id: 'faq-3',
    category: 'documents_biometrics',
    question: 'متى يُطلب كشف الحساب؟',
    answer:
      'غير مطلوب عند بدء التقديم، ويُقدَّم أثناء موعد البصمة في تساهيل لآخر 3 أشهر برصيد يبدأ من 50,000 جنيه.',
  },
  {
    id: 'faq-4',
    category: 'processing_rules',
    question: 'كم تستغرق التأشيرة؟',
    answer:
      'متوسط مدة الإصدار 3 أيام عمل بشكل تقديري بعد تسجيل البصمة ودون ضمان لموعد محدد، وتُحتسب مدة الصلاحية من تاريخ الإصدار بينما تبدأ مدة الإقامة من تاريخ الدخول، وتخضع المدة الفعلية لإجراءات الجهات المختصة.',
  },
  {
    id: 'faq-5',
    category: 'documents_biometrics',
    question: 'هل الحضور لتساهيل إلزامي؟',
    answer:
      'نعم، الحضور الشخصي إلزامي لمركز تساهيل لتسجيل البصمة الحيوية.',
  },
  {
    id: 'faq-6',
    category: 'processing_rules',
    question: 'هل قبول التأشيرة مضمون؟',
    answer:
      'لا، قرار إصدار التأشيرة يخضع حصريًا لتقييم الجهات المختصة بالمملكة.',
  },
  {
    id: 'faq-7',
    category: 'processing_rules',
    question: 'هل يمكن أداء العمرة؟',
    answer:
      'نعم، تسمح التأشيرة السياحية بأداء العمرة وفق الضوابط المعمول بها، مع رسوم منفصلة لباركود العمرة (4,500 جنيه).',
  },
  {
    id: 'faq-8',
    category: 'cost_fees',
    question: 'هل توجد رسوم إضافية؟',
    answer:
      'السعر المعلن (7,400 جنيه مصري للفرد) شامل الرسوم الحكومية وخدمات التقديم المذكورة، ولا يشمل تذاكر السفر الفعلية أو الإقامة الفعلية أو الخدمات الإضافية الاختيارية مثل باركود العمرة (4,500 جنيه).',
  },
  {
    id: 'faq-9',
    category: 'application_tracking',
    question: 'كيف أبدأ التقديم؟',
    answer:
      'اضغط على «قدّم طلبك الآن» وارفع صورة جواز السفر والصورة الشخصية لمراجعة ملفك وبدء الإجراءات.',
  },
  {
    id: 'faq-10',
    category: 'processing_rules',
    question: 'ماذا لو تعذّر إصدار التأشيرة؟',
    answer:
      'تخضع سياسة الاسترداد للخدمات المنفذة والرسوم المدفوعة للجهات ومقدمي الخدمات، وتُوضَّح الشروط قبل البدء.',
  },
];

export const ADMIN_ROLE_LABELS_AR: Record<AdminRole, string> = {
  [AdminRole.SUPER_ADMIN]: 'المدير العام',
  [AdminRole.VISA_OPERATIONS_MANAGER]: 'مدير عمليات التأشيرات',
  [AdminRole.DOCUMENT_REVIEWER]: 'مراجع المستندات',
  [AdminRole.CUSTOMER_SUPPORT]: 'مسؤول خدمة العملاء',
};

export const ASSIGNABLE_ROLE_OPTIONS: { value: AssignableStaffRole; labelAr: string }[] = [
  {
    value: AdminRole.VISA_OPERATIONS_MANAGER,
    labelAr: ADMIN_ROLE_LABELS_AR[AdminRole.VISA_OPERATIONS_MANAGER],
  },
  {
    value: AdminRole.DOCUMENT_REVIEWER,
    labelAr: ADMIN_ROLE_LABELS_AR[AdminRole.DOCUMENT_REVIEWER],
  },
  {
    value: AdminRole.CUSTOMER_SUPPORT,
    labelAr: ADMIN_ROLE_LABELS_AR[AdminRole.CUSTOMER_SUPPORT],
  },
];

export const ADMIN_ROLES_MATRIX: RolePermissionMatrix[] = [
  {
    role: AdminRole.SUPER_ADMIN,
    titleAr: ADMIN_ROLE_LABELS_AR[AdminRole.SUPER_ADMIN],
    titleEn: 'Super Admin',
    descriptionAr: 'صلاحيات كاملة لإدارة النظام، الموظفين، الأدوار، الطلبات، العملاء، الحذف النهائي، وسجلات النشاط',
    permissions: {
      viewApplications: true,
      updateApplicationStatus: true,
      reviewDocuments: true,
      manageCustomers: true,
      managePayments: true,
      manageUsersAndRoles: true,
      softDeleteRecords: true,
      restoreTrash: true,
      permanentPurge: true,
      exportData: true,
      manageIntegrations: true,
      viewAuditLogs: true,
    },
  },
  {
    role: AdminRole.VISA_OPERATIONS_MANAGER,
    titleAr: ADMIN_ROLE_LABELS_AR[AdminRole.VISA_OPERATIONS_MANAGER],
    titleEn: 'Visa Operations Manager',
    descriptionAr: 'إدارة دورة حياة طلبات التأشيرات، تحديث الحالات، تأكيد السداد، الأرشفة والاستعادة بدون حذف نهائي',
    permissions: {
      viewApplications: true,
      updateApplicationStatus: true,
      reviewDocuments: true,
      manageCustomers: true,
      managePayments: true,
      manageUsersAndRoles: false,
      softDeleteRecords: true,
      restoreTrash: true,
      permanentPurge: false,
      exportData: true,
      manageIntegrations: false,
      viewAuditLogs: true,
    },
  },
  {
    role: AdminRole.DOCUMENT_REVIEWER,
    titleAr: ADMIN_ROLE_LABELS_AR[AdminRole.DOCUMENT_REVIEWER],
    titleEn: 'Document Reviewer',
    descriptionAr: 'فحص وضوح وصلاحية جوازات السفر والصور الشخصية المرفوعة وطلب الاستبدال عند الحاجة',
    permissions: {
      viewApplications: true,
      updateApplicationStatus: false,
      reviewDocuments: true,
      manageCustomers: false,
      managePayments: false,
      manageUsersAndRoles: false,
      softDeleteRecords: false,
      restoreTrash: false,
      permanentPurge: false,
      exportData: false,
      manageIntegrations: false,
      viewAuditLogs: false,
    },
  },
  {
    role: AdminRole.CUSTOMER_SUPPORT,
    titleAr: ADMIN_ROLE_LABELS_AR[AdminRole.CUSTOMER_SUPPORT],
    titleEn: 'Customer Support',
    descriptionAr: 'متابعة استفسارات العملاء والاطلاع على حالة الطلبات والملاحظات التوضيحية',
    permissions: {
      viewApplications: true,
      updateApplicationStatus: false,
      reviewDocuments: false,
      manageCustomers: true,
      managePayments: false,
      manageUsersAndRoles: false,
      softDeleteRecords: false,
      restoreTrash: false,
      permanentPurge: false,
      exportData: false,
      manageIntegrations: false,
      viewAuditLogs: false,
    },
  },
];

export const EMPTY_ADMIN_PERMISSIONS: AdminPermissions = {
  viewApplications: false,
  updateApplicationStatus: false,
  reviewDocuments: false,
  manageCustomers: false,
  managePayments: false,
  manageUsersAndRoles: false,
  softDeleteRecords: false,
  restoreTrash: false,
  permanentPurge: false,
  exportData: false,
  manageIntegrations: false,
  viewAuditLogs: false,
};

export function getPermissionsForRole(role: AdminRole | null | undefined): AdminPermissions {
  if (!role) return EMPTY_ADMIN_PERMISSIONS;
  const matched = ADMIN_ROLES_MATRIX.find((item) => item.role === role);
  return matched ? matched.permissions : EMPTY_ADMIN_PERMISSIONS;
}
