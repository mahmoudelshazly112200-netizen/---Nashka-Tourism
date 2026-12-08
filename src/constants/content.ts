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

import heroFeaturedImg from '../assets/images/hero_featured_user.webp';
import heroRiyadhPortraitImg from '../assets/images/hero_riyadh_kingdom_portrait_1794662637800.jpg';
import umrahCourtyardImg from '../assets/images/umrah_custom_user.jpg';
import makkahHaramImg from '../assets/images/makkah_haram_kaaba_1794659155936.jpg';
import madinahMosqueImg from '../assets/images/madinah_prophets_mosque_1794659159543.jpg';
import riyadhSkylineImg from '../assets/images/dest_riyadh_skyline_1794656707534.jpg';
import alulaRocksImg from '../assets/images/dest_alula_maraya_1794656707628.jpg';
import alulaNatureImg from '../assets/images/hero_saudi_tourism_1794656705960.jpg';
import shoppingBoulevardImg from '../assets/images/saudi_shopping_boulevard_1794659161007.jpg';
import jeddahEventsImg from '../assets/images/dest_jeddah_redsea_1794656707699.jpg';
import diriyahHeritageImg from '../assets/images/dest_diriyah_heritage_1794656709969.jpg';
import familyHospitalityImg from '../assets/images/saudi_family_hospitality_1794682805497.jpg';
import riyadhSeasonFestivalImg from '../assets/images/riyadh_season_festival_1794682805164.jpg';

export const GENERATED_IMAGES = {
  heroFeatured: heroFeaturedImg,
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
  ariaLabel: 'التأشيرة السياحية السعودية',
  eyebrow: 'المملكة العربية السعودية',
  title: 'تأشيرة السياحة',
  leadPrefix: 'رحلتك تبدأ مع',
  brandAccent: 'نشكا',
  description: 'نتولى إجراءات تأشيرتك باحترافية',
  ctaLabel: 'قدّم طلبك الآن',
  imageAlt:
    'حقيبة سفر وشماغ سعودي تحيط بهما أبرز معالم المملكة: الرياض والعلا والمسجد النبوي الشريف',
  imageFallbackLabel: 'التأشيرة السياحية السعودية — نشكا للسياحة',
} as const;

export const VISA_BENEFITS_HEADER = {
  title: 'مميزات التأشيرة',
  spotlightEyebrow: 'ميزة مشمولة تلقائيًا',
} as const;

export const VISA_BENEFIT_CARDS: VisaBenefitCardItem[] = [
  {
    id: 'all-ages',
    numberLabel: '01',
    iconKey: 'all-ages',
    title: 'جميع الأعمار',
    description: 'متاحة لجميع الأعمار دون استثناء',
  },
  {
    id: 'family-relatives',
    numberLabel: '02',
    iconKey: 'family-relatives',
    title: 'إضافة الأقارب',
    description: 'إضافة أقارب الدرجة الأولى للطلب',
  },
  {
    id: 'no-mahram',
    numberLabel: '03',
    iconKey: 'no-mahram',
    title: 'بدون محرم',
    description: 'لا يُشترط وجود محرم للسيدات',
  },
  {
    id: 'no-sponsor',
    numberLabel: '04',
    iconKey: 'no-sponsor',
    title: 'بدون كفيل',
    description: 'لا تتطلب كفيلًا داخل المملكة',
  },
  {
    id: 'no-medical',
    numberLabel: '05',
    iconKey: 'no-medical',
    title: 'بدون كشف',
    description: 'لا تتطلب كشفًا طبيًا مسبقًا',
  },
  {
    id: 'medical-insurance',
    numberLabel: '06',
    iconKey: 'medical-insurance',
    title: 'تأمين طبي',
    description: 'تشمل التأمين الطبي ضمن الخدمة',
  },
];

export const VISA_BENEFIT_HIGHLIGHTS: Record<string, readonly string[]> = {
  'all-ages': [
    'متاحة للأطفال وكبار السن والشباب دون حد أقصى للعمر',
    'تقديم مرن للأفراد والعائلات في طلب واحد منظم',
  ],
  'family-relatives': [
    'إمكانية إدراج الوالدين والأبناء والزوجين ضمن نفس الملف',
    'توحيد مواعيد البصمة والمتابعة لكافة أفراد الأسرة',
  ],
  'no-mahram': [
    'السفر والتقديم متاحان للسيدات باستقلالية كاملة',
    'مراجعة شاملة لمستندات الطلب قبل موعد البصمة',
  ],
  'no-sponsor': [
    'لا يشترط وجود دعوة أو كفيل أو جهة استضافة داخل المملكة',
    'تجهيز الحجوزات المبدئية وطلب إنجاز ضمن الخدمة',
  ],
  'no-medical': [
    'إجراءات سريعة ومباشرة دون الحاجة لفحص طبي مسبق',
    'بدء الطلب بجواز السفر والصورة الشخصية فقط',
  ],
  'medical-insurance': [
    'تغطية تأمينية معتمدة ومربوطة تلقائيًا بملف التأشيرة',
    'وثيقة التأمين مشمولة ضمن السعر المعلن دون رسوم إضافية',
  ],
};

export const VISA_DETAILS_HEADER = {
  title: 'تفاصيل التأشيرة',
} as const;

export const VISA_DETAILS_PROTECTED_NOTE =
  'مدة الصلاحية من تاريخ الإصدار • مدة الإقامة من تاريخ الدخول • مدة الإصدار تقديرية وتخضع لمراجعة الجهات المختصة';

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
    label: 'مدة الإصدار',
    numericValue: '3',
    unitText: 'أيام عمل',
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
  packageEyebrow: 'باقة التقديم الشاملة',
  currencyLabel: 'جنيه',
  priceNote: 'للفرد — شامل كافة رسوم التأشيرة',
  ctaLabel: 'قدّم طلبك الآن',
  inclusionsTitle: 'السعر يشمل',
  separateFeeLabel: 'رسوم منفصلة',
  umrahBarcodeTitle: 'باركود العمرة',
  umrahBarcodeNote: 'منفصل عن سعر التأشيرة',
  exclusionsNote: 'لا يشمل تذاكر السفر أو الإقامة الفعلية · باركود العمرة اختياري عند الأداء',
  services: [
    {
      id: 'file-prep',
      title: 'تجهيز الملف',
      iconKey: 'fileCheck',
    },
    {
      id: 'enjaz-request',
      title: 'طلب إنجاز',
      iconKey: 'clipboardList',
    },
    {
      id: 'fingerprint-appointment',
      title: 'موعد البصمة',
      iconKey: 'fingerprint',
    },
    {
      id: 'bookings',
      title: 'الحجوزات',
      iconKey: 'plane',
    },
    {
      id: 'medical-insurance',
      title: 'التأمين الطبي',
      iconKey: 'shieldCheck',
    },
    {
      id: 'application-followup',
      title: 'متابعة الطلب',
      iconKey: 'clock',
    },
  ],
} as const;

/**
 * Mandatory Constraint from Section 06:
 * Exact 6 approved inclusions without adding or deleting any item.
 */
export const PACKAGE_INCLUSIONS = [
  'حجز موعد البصمة عبر تساهيل',
  'إصدار وثيقة التأمين الطبي المعتمدة',
  'حجز مبدئي لتذاكر الطيران الدولية',
  'حجز مبدئي للإقامة بأحد الفنادق',
  'مراجعة شاملة لكافة مستندات طلبك',
  'متابعة مستمرة حتى صدور التأشيرة',
] as const;

export const JOURNEY_SECTION_CONTENT = {
  title: 'اكتشف المملكة',
} as const;

export const JOURNEY_DESTINATIONS: JourneyDestinationCardItem[] = [
  {
    id: 'dest-riyadh',
    city: 'الرياض',
    landmark: 'الحداثة والحياة العصرية',
    imageUrl: GENERATED_IMAGES.riyadhSkyline,
    objectPositionClass: 'object-[35%_42%]',
  },
  {
    id: 'dest-jeddah',
    city: 'جدة',
    landmark: 'سحر البحر الأحمر',
    imageUrl: GENERATED_IMAGES.jeddahEvents,
    objectPositionClass: 'object-[58%_45%]',
  },
  {
    id: 'dest-alula',
    city: 'العُلا',
    landmark: 'وجهة الطبيعة والتراث',
    imageUrl: GENERATED_IMAGES.alulaRocks,
    objectPositionClass: 'object-[48%_46%]',
  },
  {
    id: 'dest-makkah',
    city: 'مكة المكرمة',
    landmark: 'المسجد الحرام',
    imageUrl: GENERATED_IMAGES.makkahHaram,
    objectPositionClass: 'object-[50%_38%]',
  },
  {
    id: 'dest-madinah',
    city: 'المدينة المنورة',
    landmark: 'المسجد النبوي الشريف',
    imageUrl: GENERATED_IMAGES.madinahMosque,
    objectPositionClass: 'object-[32%_35%]',
  },
];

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
    title: 'صدور التأشيرة',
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
  description: 'ارفع جواز السفر والصورة الشخصية الآن ليبدأ فريق نشكا تجهيز ملف تأشيرتك',
  primaryCtaLabel: 'قدّم طلبك الآن',
  secondaryCtaLabel: 'تتبع طلب سابق',
} as const;

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'faq-1',
    category: 'cost_fees',
    question: 'كم سعر التأشيرة؟',
    answer:
      '9,500 جنيه للفرد، وتشمل تجهيز الملف وطلب إنجاز وموعد البصمة عبر تساهيل والحجوزات المبدئية والتأمين الطبي ومتابعة الطلب. لا تشمل تذاكر السفر أو الإقامة الفعلية أو باركود العمرة (4,500 جنيه منفصل).',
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
      'متوسط مدة الإصدار 3 أيام عمل بشكل تقديري، وتخضع المدة الفعلية لإجراءات الجهات المختصة دون ضمان لموعد محدد.',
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
      'السعر المعلن يشمل خدمات التأشيرة المذكورة، ولا يشمل تذاكر السفر أو الإقامة الفعلية أو باركود العمرة (4,500 جنيه) أو أي رسوم حكومية إضافية.',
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
    descriptionAr: 'صلاحيات كاملة لإدارة النظام، الموظفين، الأدوار، الطلبات، العملاء، وسجلات النشاط',
    permissions: {
      viewApplications: true,
      updateApplicationStatus: true,
      reviewDocuments: true,
      manageCustomers: true,
      managePayments: true,
      manageUsersAndRoles: true,
    },
  },
  {
    role: AdminRole.VISA_OPERATIONS_MANAGER,
    titleAr: ADMIN_ROLE_LABELS_AR[AdminRole.VISA_OPERATIONS_MANAGER],
    titleEn: 'Visa Operations Manager',
    descriptionAr: 'إدارة دورة حياة طلبات التأشيرات، تحديث الحالات، واعتماد الملفات الجاهزة للمعالجة',
    permissions: {
      viewApplications: true,
      updateApplicationStatus: true,
      reviewDocuments: true,
      manageCustomers: true,
      managePayments: true,
      manageUsersAndRoles: false,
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
};

export function getPermissionsForRole(role: AdminRole | null | undefined): AdminPermissions {
  if (!role) return EMPTY_ADMIN_PERMISSIONS;
  const matched = ADMIN_ROLES_MATRIX.find((item) => item.role === role);
  return matched ? matched.permissions : EMPTY_ADMIN_PERMISSIONS;
}
