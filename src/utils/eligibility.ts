export type EligibilityTrackId =
  | 'eligible-nationalities'
  | 'supporting-visas'
  | 'permanent-residency'
  | 'gcc-residency';

export type NationalityGroup = 'egyptian' | 'arab_other' | 'eligible_foreign';
export type AgeBracket = 'adult_18_plus' | 'minor_with_guardian' | 'minor_alone';
export type ResidencyStatus = 'egypt' | 'gcc' | 'us_uk_eu_permanent' | 'other_country';
export type SupportingPermitStatus = 'valid_used_us_uk_schengen' | 'unused_or_none';

export interface PreEligibilityInput {
  nationalityGroup: NationalityGroup;
  ageBracket: AgeBracket;
  residencyStatus: ResidencyStatus;
  supportingPermit: SupportingPermitStatus;
}

export interface PreEligibilityResult {
  isPotentiallyEligible: boolean;
  recommendedTrackId: EligibilityTrackId | null;
  statusTitle: string;
  summaryText: string;
  requiredSupportingDoc: string;
  nextActionLabel: string;
}

const NATIONALITY_LABELS: Record<NationalityGroup, string> = {
  egyptian: 'مصري / مصرية',
  arab_other: 'جنسية عربية أخرى',
  eligible_foreign: 'جنسية من القائمة المؤهلة إلكترونيًا',
};

const AGE_LABELS: Record<AgeBracket, string> = {
  adult_18_plus: '18 سنة فأكثر',
  minor_with_guardian: 'أقل من 18 سنة برفقة ولي الأمر',
  minor_alone: 'أقل من 18 سنة بدون مرافق',
};

const RESIDENCY_LABELS: Record<ResidencyStatus, string> = {
  egypt: 'مقيم في مصر',
  gcc: 'إقامة سارية في إحدى دول الخليج',
  us_uk_eu_permanent: 'إقامة دائمة في أمريكا / بريطانيا / الاتحاد الأوروبي',
  other_country: 'إقامة في دولة أخرى',
};

const PERMIT_LABELS: Record<SupportingPermitStatus, string> = {
  valid_used_us_uk_schengen: 'تأشيرة سياحية/تجارية سارية ومستخدمة مسبقًا (أمريكا / بريطانيا / شنغن)',
  unused_or_none: 'لا توجد تأشيرة داعمة مستخدمة مسبقًا',
};

export function evaluatePreEligibility(input: PreEligibilityInput): PreEligibilityResult {
  if (input.ageBracket === 'minor_alone') {
    return {
      isPotentiallyEligible: false,
      recommendedTrackId: null,
      statusTitle: 'يتطلب التقديم مرافقة ولي الأمر',
      summaryText:
        'لا تصدر التأشيرة السياحية الإلكترونية لمن هم دون 18 عامًا بشكل منفرد؛ يشترط التقديم والمرافقة مع أحد الوالدين أو الوصي القانوني',
      requiredSupportingDoc: 'موافقة ومرافقة ولي الأمر أو الوصي القانوني مع جواز السفر',
      nextActionLabel: 'تواصل مع نشكا لمراجعة البدائل المتاحة',
    };
  }

  if (input.nationalityGroup === 'eligible_foreign') {
    return {
      isPotentiallyEligible: true,
      recommendedTrackId: 'eligible-nationalities',
      statusTitle: 'مؤهل عبر مسار الجنسيات المؤهلة',
      summaryText:
        'جنسيتك مدرجة ضمن قائمة الدول المؤهلة مباشرة للحصول على التأشيرة السياحية السعودية الإلكترونية دون اشتراط تأشيرة داعمة',
      requiredSupportingDoc: 'جواز سفر ساري لمدة 6 أشهر على الأقل من دولة مؤهلة',
      nextActionLabel: 'متابعة التقديم مع فريق نشكا عبر واتساب',
    };
  }

  if (input.residencyStatus === 'us_uk_eu_permanent') {
    return {
      isPotentiallyEligible: true,
      recommendedTrackId: 'permanent-residency',
      statusTitle: 'مؤهل عبر مسار الإقامة الدائمة',
      summaryText:
        'تنطبق عليك مبدئيًا شروط مسار الإقامة الدائمة في الولايات المتحدة أو المملكة المتحدة أو دول الاتحاد الأوروبي، مع استكمال فحص الصلاحية قبل الرفع',
      requiredSupportingDoc: 'وثيقة الإقامة الدائمة السارية في أمريكا أو بريطانيا أو الاتحاد الأوروبي',
      nextActionLabel: 'إرسال بياناتك لمراجعة الأهلية عبر واتساب',
    };
  }

  if (input.residencyStatus === 'gcc') {
    return {
      isPotentiallyEligible: true,
      recommendedTrackId: 'gcc-residency',
      statusTitle: 'مؤهل عبر مسار الإقامة الخليجية',
      summaryText:
        'تنطبق عليك مبدئيًا شروط مسار المقيمين في دول مجلس التعاون الخليجي بشرط سريان الإقامة والمهنة المعتمدة عند السفر',
      requiredSupportingDoc: 'بطاقة إقامة خليجية سارية لمدة لا تقل عن 3 أشهر ومهنة معتمدة',
      nextActionLabel: 'إرسال بياناتك لمراجعة الأهلية عبر واتساب',
    };
  }

  if (input.supportingPermit === 'valid_used_us_uk_schengen') {
    return {
      isPotentiallyEligible: true,
      recommendedTrackId: 'supporting-visas',
      statusTitle: 'مؤهل عبر مسار التأشيرات الداعمة',
      summaryText:
        'وجود تأشيرة سياحية أو تجارية سارية ومستخدمة مسبقًا (بختم دخول) لأمريكا أو بريطانيا أو شنغن يؤهلك لمسار التأشيرة الإلكترونية',
      requiredSupportingDoc: 'صورة التأشيرة الداعمة السارية وختم الدخول السابق عليها',
      nextActionLabel: 'إرسال بياناتك لمراجعة التأشيرة عبر واتساب',
    };
  }

  return {
    isPotentiallyEligible: false,
    recommendedTrackId: null,
    statusTitle: 'مسار التأشيرة الإلكترونية غير متاح حاليًا بدون مستند داعم',
    summaryText:
      'للمتقدمين من غير الجنسيات المؤهلة مباشرةً، يُشترط وجود تأشيرة أمريكا/بريطانيا/شنغن سارية ومستخدمة أو إقامة دائمة أو خليجية سارية. يمكنك استشارة نشكا للتقديم عبر مسار التأشيرة السياحية العادية',
    requiredSupportingDoc: 'تحتاج إلى مراجعة مسار التأشيرة السياحية المخصصة للمصريين بدون شروط داعمة',
    nextActionLabel: 'استشارة نشكا لاختيار المسار الأنسب عبر واتساب',
  };
}

export function buildPreEligibilityWhatsappMessage(
  input: PreEligibilityInput,
  result: PreEligibilityResult
): string {
  return [
    'مرحبًا نشكا للسياحة، أرغب في استكمال مراجعة الأهلية للتأشيرة السياحية السعودية الإلكترونية:',
    `- الجنسية: ${NATIONALITY_LABELS[input.nationalityGroup]}`,
    `- الفئة العمرية: ${AGE_LABELS[input.ageBracket]}`,
    `- الإقامة: ${RESIDENCY_LABELS[input.residencyStatus]}`,
    ...(input.nationalityGroup !== 'eligible_foreign' &&
    input.residencyStatus !== 'gcc' &&
    input.residencyStatus !== 'us_uk_eu_permanent'
      ? [`- التأشيرة الداعمة: ${PERMIT_LABELS[input.supportingPermit]}`]
      : []),
    `- النتيجة المبدئية: ${result.statusTitle}`,
  ].join('\n');
}
