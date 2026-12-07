import React from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  MessageCircle,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
} from 'lucide-react';
import {
  APPLICATION_FORM_CONFIG,
  CONTACT_CONFIG,
  VISA_SERVICE_CONFIG,
} from '../constants/brand';
import { BANK_STATEMENT_OPTIONS } from '../constants/content';
import { useApplicationForm } from '../hooks/useApplicationForm';
import {
  BankStatementStatus,
  SubmissionOutcomeStatus,
  VisaApplicationFormData,
} from '../types/visa';
import {
  calculateTotalVisaPrice,
  formatApplicantsLabel,
  formatEgpAmount,
  getBankStatementStatusLabel,
} from '../utils/formatters';
import { getLocalTodayIso, validateVisaApplicationForm } from '../utils/validation';
import { Button } from '../components/ui/Button';
import { NashkaIcon } from '../components/ui/NashkaIcon';
import {
  ApplicantCounter,
  FileUploadField,
  TextAreaField,
  TextField,
} from '../components/ui/FormControls';
import { useVisaFormTracking } from '../tracking/formTracking';
import { trackCtaClick, trackWhatsAppClick } from '../tracking/trackingManager';

type WizardStepNumber = 1 | 2 | 3 | 4;

interface WizardStepConfig {
  number: WizardStepNumber;
  title: string;
  shortTitle: string;
  fields: (keyof VisaApplicationFormData)[];
}

const SHOW_BANK_STATEMENT = APPLICATION_FORM_CONFIG.showBankStatementRequirement;

const WIZARD_STEPS: readonly WizardStepConfig[] = [
  {
    number: 1,
    title: 'البيانات الشخصية',
    shortTitle: 'الشخصية',
    fields: ['fullName', 'phoneNumber', 'nationality', 'currentProfession'],
  },
  {
    number: 2,
    title: 'بيانات السفر',
    shortTitle: 'السفر',
    fields: ['expectedTravelDate', 'applicantsCount'],
  },
  {
    number: 3,
    title: 'المستندات المطلوبة',
    shortTitle: 'المستندات',
    fields: ['passportDocument', 'personalPhoto'],
  },
  {
    number: 4,
    title: SHOW_BANK_STATEMENT ? 'استكمال الطلب وكشف الحساب' : 'استكمال الطلب والتأكيد',
    shortTitle: SHOW_BANK_STATEMENT ? 'كشف الحساب' : 'التأكيد',
    fields: SHOW_BANK_STATEMENT
      ? ['bankStatementStatus', 'explanatoryNotes', 'dataUsageConsent']
      : ['explanatoryNotes', 'dataUsageConsent'],
  },
];

export function VisaApplicationForm() {
  const {
    formData,
    errors,
    outcome,
    isSubmitting,
    updateField,
    incrementApplicants,
    decrementApplicants,
    handleFileSelect,
    validateStepFields,
    captureStepOneLead,
    handleSubmit,
    resetForm,
  } = useApplicationForm();

  const topFeedbackRef = React.useRef<HTMLDivElement>(null);
  const errorAlertRef = React.useRef<HTMLDivElement>(null);
  const [currentStep, setCurrentStep] = React.useState<WizardStepNumber>(1);
  const [copiedRef, setCopiedRef] = React.useState(false);

  const {
    markFormStarted,
    reportFormErrors,
    reportSubmitAttempt,
    resetFormTrackingSession,
  } = useVisaFormTracking({
    currentStep,
    outcome,
    applicantsCount: formData.applicantsCount,
  });

  const todayIso = getLocalTodayIso();
  const totalAmountEgp = calculateTotalVisaPrice(formData.applicantsCount);
  const activeStepConfig = WIZARD_STEPS[currentStep - 1];
  const activeStepErrors = activeStepConfig.fields.filter((field) => Boolean(errors[field]));
  const hasVisibleErrors = activeStepErrors.length > 0;

  React.useEffect(() => {
    if (
      outcome.status === SubmissionOutcomeStatus.SUBMITTED_CONFIRMED ||
      outcome.status === SubmissionOutcomeStatus.ERROR
    ) {
      topFeedbackRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [outcome.status]);

  const scrollToFormTop = () => {
    topFeedbackRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const focusValidationSummary = () => {
    window.requestAnimationFrame(() => {
      errorAlertRef.current?.focus();
    });
  };

  const handleFieldChange = <K extends keyof VisaApplicationFormData>(
    field: K,
    value: VisaApplicationFormData[K]
  ) => {
    markFormStarted(currentStep);
    updateField(field, value);
  };

  const handleNextStep = () => {
    const isValid = validateStepFields(activeStepConfig.fields);
    if (!isValid) {
      const stepValidation = validateVisaApplicationForm(formData);
      const invalidFields = activeStepConfig.fields.filter((f) => Boolean(stepValidation[f]));
      reportFormErrors('validation', currentStep, invalidFields);
      scrollToFormTop();
      focusValidationSummary();
      return;
    }
    if (currentStep === 1) {
      captureStepOneLead();
    }
    if (currentStep < 4) {
      setCurrentStep((prev) => (prev + 1) as WizardStepNumber);
      scrollToFormTop();
    }
  };

  const handlePreviousStep = () => {
    if (currentStep > 1) {
      setCurrentStep((prev) => (prev - 1) as WizardStepNumber);
      scrollToFormTop();
    }
  };

  const handleStepSelect = (targetStep: WizardStepNumber) => {
    if (targetStep === currentStep) return;

    if (targetStep < currentStep) {
      setCurrentStep(targetStep);
      scrollToFormTop();
      return;
    }

    for (let stepIdx = currentStep; stepIdx < targetStep; stepIdx += 1) {
      const stepConfig = WIZARD_STEPS[stepIdx - 1];
      const ok = validateStepFields(stepConfig.fields);
      if (!ok) {
        const stepValidation = validateVisaApplicationForm(formData);
        const invalidFields = stepConfig.fields.filter((f) => Boolean(stepValidation[f]));
        reportFormErrors('validation', stepConfig.number, invalidFields);
        setCurrentStep(stepConfig.number);
        scrollToFormTop();
        return;
      }
      if (stepConfig.number === 1) {
        captureStepOneLead();
      }
    }

    setCurrentStep(targetStep);
    scrollToFormTop();
  };

  const handleFormSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    const validationErrors = validateVisaApplicationForm(formData);
    const invalidFields = Object.keys(validationErrors);
    if (invalidFields.length > 0) {
      const firstInvalidStep = WIZARD_STEPS.find((step) =>
        step.fields.some((field) => Boolean(validationErrors[field]))
      );
      const errorStep = firstInvalidStep?.number ?? currentStep;
      reportFormErrors('validation', errorStep, invalidFields);
      if (firstInvalidStep && firstInvalidStep.number !== currentStep) {
        setCurrentStep(firstInvalidStep.number);
      }
      await handleSubmit(event);
      scrollToFormTop();
      return;
    }

    reportSubmitAttempt();
    await handleSubmit(event);
  };

  const handleResetWizard = () => {
    resetForm();
    resetFormTrackingSession();
    setCurrentStep(1);
    scrollToFormTop();
  };

  const confirmedRef = outcome.confirmedReferenceId || '';
  const whatsappSummaryMessage = [
    'مرحباً نشكا للسياحة، قمت بتسجيل طلب التأشيرة السياحية السعودية عبر المنصة:',
    confirmedRef ? `- رقم الطلب المرجعي: ${confirmedRef}` : null,
    `- الاسم الكامل: ${formData.fullName || '-'}`,
    `- الجنسية: ${formData.nationality || '-'}`,
    `- المهنة الحالية: ${formData.currentProfession || '-'}`,
    `- تاريخ السفر المتوقع: ${formData.expectedTravelDate || '-'}`,
    `- عدد المتقدمين: ${formData.applicantsCount} (${formatEgpAmount(totalAmountEgp)} ج.م)`,
    SHOW_BANK_STATEMENT
      ? `- حالة كشف الحساب: ${getBankStatementStatusLabel(formData.bankStatementStatus)}`
      : null,
  ]
    .filter(Boolean)
    .join('\n');

  const trackUrl = confirmedRef
    ? `/track?ref=${encodeURIComponent(confirmedRef)}&phone=${encodeURIComponent(formData.phoneNumber)}`
    : '/track';

  const isConfirmed =
    outcome.status === SubmissionOutcomeStatus.SUBMITTED_CONFIRMED && Boolean(confirmedRef);

  return (
    <div ref={topFeedbackRef} className="space-y-[var(--space-4)] sm:space-y-[var(--space-6)] scroll-mt-[calc(var(--header-h)+12px)]">
      {/* Server-Confirmed Submission Receipt */}
      {isConfirmed && (
        <section
          role="status"
          aria-live="polite"
          data-testid="submission-confirmed-panel"
          className="rounded-[var(--radius-lg)] border-2 border-[var(--color-success)]/45 bg-[var(--color-surface-canvas)] p-[var(--card-padding)] space-y-[var(--space-6)] shadow-[var(--shadow-card-hover)]"
        >
          <div className="flex items-start gap-[var(--space-3)] md:gap-[var(--space-4)]">
            <div className="w-12 h-12 rounded-[var(--radius-md)] bg-[var(--color-success-bg)] border border-[var(--color-success-border)] text-[var(--color-success-text)] flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <p className="m-0 type-eyebrow !font-bold text-[var(--color-success-text)]">
                تم حفظ الطلب وتأكيد استلام المستندات
              </p>
              <h2 className="m-0 mt-1 type-h3-panel text-[var(--color-primary)]">
                شكراً لك، تم تسجيل طلب التأشيرة السياحية بنجاح
              </h2>
              <p className="m-0 mt-1.5 type-body type-prose text-[var(--color-text-secondary)]">
                {outcome.message}
              </p>
            </div>
          </div>

          <div className="rounded-[var(--radius-md)] bg-[var(--color-surface-subtle)] border border-[var(--color-border-hairline)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="type-caption !font-semibold text-[var(--color-text-secondary)] block">
                رقم الطلب المرجعي المؤكد
              </span>
              <span
                data-testid="confirmed-reference-id"
                className="type-h3-spotlight text-[var(--color-primary)] font-nums tabular-nums [unicode-bidi:isolate] [letter-spacing:0.02em] block text-right mt-0.5"
                dir="ltr"
              >
                {confirmedRef}
              </span>
            </div>

            <Button
              type="button"
              variant="outline"
              size="md"
              leadingIcon={copiedRef ? Check : Copy}
              leadingIconClassName={copiedRef ? 'text-[var(--color-success-text)]' : 'text-[var(--color-primary)]'}
              className="w-full sm:w-auto bg-[var(--color-surface-canvas)]"
              onClick={() => {
                if (typeof navigator !== 'undefined' && navigator.clipboard) {
                  void navigator.clipboard.writeText(confirmedRef);
                }
                setCopiedRef(true);
                window.setTimeout(() => setCopiedRef(false), 2000);
              }}
            >
              <span className={copiedRef ? 'text-[var(--color-success-text)]' : ''}>
                {copiedRef ? 'تم نسخ رقم الطلب' : 'نسخ رقم الطلب'}
              </span>
            </Button>
          </div>

          <div className="rounded-[var(--radius-md)] bg-[var(--color-surface-subtle)] border border-[var(--color-border-hairline)] p-[var(--card-padding)] grid grid-cols-1 sm:grid-cols-2 gap-[var(--space-4)] type-desc">
            <div>
              <span className="type-caption text-[var(--color-text-secondary)] block">اسم مقدم الطلب</span>
              <span className="font-bold text-[var(--color-text-primary)] block mt-1">{formData.fullName}</span>
            </div>
            <div>
              <span className="type-caption text-[var(--color-text-secondary)] block">عدد المتقدمين والإجمالي</span>
              <span className="font-bold text-[var(--color-primary)] tabular-nums block mt-1">
                {formatApplicantsLabel(formData.applicantsCount)} ·{' '}
                <span dir="ltr" className="inline-block [unicode-bidi:isolate] font-nums tabular-nums">
                  {formatEgpAmount(outcome.calculatedTotalEgp ?? totalAmountEgp)}
                </span>{' '}
                {VISA_SERVICE_CONFIG.currencyLabelAr}
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3">
            <Button
              to={trackUrl}
              variant="primary"
              size="lg"
              leadingIcon={Search}
              className="w-full sm:w-auto"
              onClick={() =>
                trackCtaClick({
                  button_name: 'post_submit_track_application',
                  button_location: 'submission_confirmed_panel',
                  section_name: 'visa_application_form',
                  event_source: 'apply_page',
                  target_path: '/track',
                })
              }
            >
              <span>متابعة حالة الطلب الآن</span>
            </Button>

            <Button
              href={CONTACT_CONFIG.getWhatsappHref(whatsappSummaryMessage)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                trackWhatsAppClick({
                  button_name: 'post_submit_whatsapp_reference',
                  button_location: 'submission_confirmed_panel',
                  section_name: 'visa_application_form',
                  event_source: 'apply_page',
                })
              }
              variant="outline"
              size="lg"
              leadingIcon={MessageCircle}
              leadingIconClassName="text-[var(--color-gold)]"
              className="w-full sm:w-auto border-[var(--color-gold-border)] text-[var(--color-primary)] hover:bg-[var(--color-gold-soft)]"
            >
              <span>إرسال رقم المرجع عبر واتساب</span>
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="lg"
              leadingIcon={RotateCcw}
              onClick={handleResetWizard}
              className="w-full sm:w-auto text-[var(--color-text-secondary)]"
            >
              <span>تقديم طلب آخر</span>
            </Button>
          </div>
        </section>
      )}

      {outcome.status === SubmissionOutcomeStatus.ERROR && (
        <section
          role="alert"
          className="rounded-[var(--radius-lg)] border border-[var(--color-error-border)] bg-[var(--color-error-bg)] p-[var(--card-padding)] flex items-start gap-[var(--space-3)]"
        >
          <AlertCircle className="w-5 h-5 text-[var(--color-error-text)] shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <h2 className="m-0 type-h4 text-[var(--color-error-text)]">
              تعذر إرسال الطلب إلى الخادم
            </h2>
            <p className="m-0 mt-1 type-desc text-[var(--color-text-primary)]">{outcome.message}</p>
          </div>
        </section>
      )}

      {!isConfirmed && (
        <form onSubmit={handleFormSubmit} noValidate className="space-y-[var(--space-4)] sm:space-y-[var(--space-6)]">
          {/* 4-Step Progress Indicator */}
          <nav aria-label="خطوات تقديم الطلب" className="bg-[var(--color-surface-canvas)] rounded-[var(--radius-lg)] border border-[var(--color-border-hairline)] p-[8px] sm:p-[12px] shadow-[var(--shadow-card)]">
            <ol className="m-0 p-0 list-none grid grid-cols-2 sm:grid-cols-4 gap-[8px] sm:gap-[12px]">
              {WIZARD_STEPS.map((step) => {
                const isActive = step.number === currentStep;
                const isCompleted = step.number < currentStep;

                return (
                  <li key={step.number} className="min-w-0">
                    <button
                      type="button"
                      onClick={() => handleStepSelect(step.number)}
                      aria-current={isActive ? 'step' : undefined}
                      className={[
                        'w-full h-full min-h-[48px] px-[10px] sm:px-[12px] py-[8px] rounded-[var(--radius-md)] border text-right transition-colors cursor-pointer flex items-center justify-start gap-[8px] sm:gap-[12px] font-cairo',
                        isActive
                          ? 'border-[var(--color-primary)] bg-[var(--royal-50)] text-[var(--color-primary)]'
                          : isCompleted
                          ? 'border-[var(--color-gold-border)] bg-[var(--color-surface-canvas)] text-[var(--color-primary)] hover:bg-[var(--color-gold-soft)]'
                          : 'border-[var(--color-border-hairline)] bg-[var(--color-surface-canvas)] text-[var(--color-text-secondary)] hover:border-[var(--color-gold)]',
                      ].join(' ')}
                    >
                      <span
                        className={[
                          'w-6 h-6 sm:w-7 sm:h-7 rounded-full type-badge font-nums tabular-nums [unicode-bidi:isolate] flex items-center justify-center shrink-0',
                          isActive
                            ? 'bg-[var(--color-primary)] text-[var(--color-text-inverse)]'
                            : isCompleted
                            ? 'bg-[var(--color-gold-soft)] border border-[var(--color-gold)] text-[var(--color-gold-accessible)]'
                            : 'bg-[var(--color-surface-subtle)] text-[var(--color-text-secondary)] border border-[var(--color-border-hairline)]',
                        ].join(' ')}
                      >
                        {isCompleted ? (
                          <Check className="w-3.5 h-3.5 text-[var(--color-gold-accessible)]" strokeWidth={2.5} aria-hidden="true" />
                        ) : (
                          step.number
                        )}
                      </span>
                      <span className="type-badge text-right whitespace-normal">
                        <span className="sm:hidden">{step.shortTitle}</span>
                        <span className="hidden sm:inline whitespace-normal">{step.title}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>

          {hasVisibleErrors && (
            <div
              ref={errorAlertRef}
              tabIndex={-1}
              role="alert"
              data-testid="form-validation-summary"
              className="rounded-[var(--radius-md)] border border-[var(--color-error-border)] bg-[var(--color-error-bg)] p-[16px] flex items-start gap-[12px] type-error text-[var(--color-error-text)] focus:outline-2 focus:outline-[var(--color-error-text)]"
            >
              <AlertCircle className="w-4 h-4 sm:w-5 sm:h-5 text-[var(--color-error-text)] shrink-0 mt-0.5" aria-hidden="true" />
              <p className="m-0 !font-bold text-[var(--color-error-text)]">
                يرجى مراجعة الحقول المطلوبة واستكمال البيانات الموضحة باللون الأحمر
              </p>
            </div>
          )}

          {/* Active Step Card */}
          <section className="bg-[var(--color-surface-canvas)] rounded-[var(--radius-lg)] border border-[var(--color-border-hairline)] p-[var(--card-padding)] space-y-[var(--form-gap)] shadow-[var(--shadow-card)]">
            <div className="flex items-center justify-between gap-[8px] border-b border-[var(--color-border-hairline)] pb-[12px] sm:pb-[16px]">
              <h2 className="m-0 type-h3-panel text-[var(--color-primary)] sm:whitespace-nowrap">
                {activeStepConfig.title}
              </h2>
              <span className="type-badge text-[var(--color-gold-accessible)] tabular-nums shrink-0 whitespace-nowrap">
                الخطوة {currentStep} من 4
              </span>
            </div>

            {/* Step 1: Personal Information */}
            {currentStep === 1 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-[var(--form-gap)]">
                <div className="md:col-span-2">
                  <TextField
                    name="fullName"
                    label="الاسم الكامل"
                    placeholder="مثال: محمد أحمد محمود علي"
                    value={formData.fullName}
                    onChange={(e) => handleFieldChange('fullName', e.target.value)}
                    error={errors.fullName}
                    hint="مطابق للاسم المدون في جواز السفر الساري"
                    requiredMark
                    autoComplete="name"
                  />
                </div>

                <TextField
                  name="phoneNumber"
                  label="رقم الهاتف / واتساب"
                  type="tel"
                  inputMode="tel"
                  inputDir="ltr"
                  placeholder="010XXXXXXXX"
                  value={formData.phoneNumber}
                  onChange={(e) => handleFieldChange('phoneNumber', e.target.value)}
                  error={errors.phoneNumber}
                  hint="يفضل رقم مفعل عليه واتساب للتنسيق"
                  requiredMark
                  autoComplete="tel"
                />

                <TextField
                  name="nationality"
                  label="الجنسية"
                  placeholder="مثال: مصري"
                  value={formData.nationality}
                  onChange={(e) => handleFieldChange('nationality', e.target.value)}
                  error={errors.nationality}
                  requiredMark
                />

                <div className="md:col-span-2">
                  <TextField
                    name="currentProfession"
                    label="المهنة الحالية"
                    placeholder="مثال: محاسب / طبيب / صاحب عمل / طالب"
                    hint={
                      <>
                        <span className="sm:hidden">اكتب المهنة كما هي في الجواز أو البطاقة</span>
                        <span className="hidden sm:inline">
                          يُفضل كتابة المهنة مطابقةً لما هو مدوّن في جواز السفر أو بطاقة الرقم القومي
                        </span>
                      </>
                    }
                    value={formData.currentProfession}
                    onChange={(e) => handleFieldChange('currentProfession', e.target.value)}
                    error={errors.currentProfession}
                    requiredMark
                  />
                </div>
              </div>
            )}

            {/* Step 2: Travel Data + Cost Summary (ONLY in Step 2) */}
            {currentStep === 2 && (
              <div className="space-y-[var(--form-group-gap)]">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-[var(--form-gap)] items-start">
                  <TextField
                    name="expectedTravelDate"
                    label="تاريخ السفر المتوقع"
                    type="date"
                    inputDir="ltr"
                    min={todayIso}
                    value={formData.expectedTravelDate}
                    onChange={(e) => handleFieldChange('expectedTravelDate', e.target.value)}
                    error={errors.expectedTravelDate}
                    requiredMark
                  />

                  <ApplicantCounter
                    value={formData.applicantsCount}
                    onIncrement={() => {
                      markFormStarted(2);
                      incrementApplicants();
                    }}
                    onDecrement={() => {
                      markFormStarted(2);
                      decrementApplicants();
                    }}
                    error={errors.applicantsCount}
                  />
                </div>

                {/* Package Cost Summary - displayed exclusively inside Step 2 */}
                <div className="rounded-[var(--radius-lg)] bg-[var(--color-surface-subtle)] border border-[var(--color-border-hairline)] p-[var(--card-padding)] flex flex-col sm:flex-row sm:items-center justify-between gap-[var(--space-3)]">
                  <div className="space-y-0.5">
                    <p className="m-0 type-h4 text-[var(--color-primary)]">ملخص التكلفة</p>
                    <p className="m-0 type-desc text-[var(--color-text-secondary)] tabular-nums">
                      <span dir="ltr" className="inline-block [unicode-bidi:isolate] font-nums font-semibold text-[var(--color-text-primary)] tabular-nums">
                        {formatEgpAmount(VISA_SERVICE_CONFIG.pricePerPersonEgp)}
                      </span>{' '}
                      {VISA_SERVICE_CONFIG.currencyLabelAr} ×{' '}
                      {formatApplicantsLabel(formData.applicantsCount)}
                    </p>
                  </div>
                  <div className="rounded-[var(--radius-md)] bg-[var(--color-surface-canvas)] border border-[var(--color-gold-border)] px-4 py-2.5 sm:text-left">
                    <p
                      data-testid="calculated-total-price"
                      className="m-0 type-h3-spotlight text-[var(--color-primary)] tabular-nums"
                    >
                      <span dir="ltr" className="inline-block [unicode-bidi:isolate] font-nums tabular-nums">
                        {formatEgpAmount(totalAmountEgp)}
                      </span>{' '}
                      <span className="type-label text-[var(--color-gold-accessible)]">
                        {VISA_SERVICE_CONFIG.currencyLabelAr}
                      </span>
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Step 3: Required Documents */}
            {currentStep === 3 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-[var(--form-gap)] items-stretch">
                <FileUploadField
                  name="passportDocument"
                  label="جواز السفر"
                  description="صفحة البيانات الشخصية · الصيغ: JPG, PNG, WEBP, PDF · الحد الأقصى: 10 ميجابايت"
                  accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
                  document={formData.passportDocument}
                  error={errors.passportDocument}
                  onSelectFile={(file) => {
                    markFormStarted(3);
                    handleFileSelect('passportDocument', file);
                  }}
                />

                <FileUploadField
                  name="personalPhoto"
                  label="الصورة الشخصية"
                  description="صورة حديثة بخلفية فاتحة · الصيغ: JPG, PNG, WEBP · الحد الأقصى: 10 ميجابايت"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  document={formData.personalPhoto}
                  error={errors.personalPhoto}
                  onSelectFile={(file) => {
                    markFormStarted(3);
                    handleFileSelect('personalPhoto', file);
                  }}
                />
              </div>
            )}

            {/* Step 4: Optional Bank Statement Status, Explanatory Notes, Consent & Submit */}
            {currentStep === 4 && (
              <div className="space-y-[var(--form-group-gap)]">
                {SHOW_BANK_STATEMENT && (
                  <fieldset data-testid="bank-statement-fieldset" className="border-0 p-0 m-0">
                    <legend className="block type-label text-[var(--color-text-primary)] mb-[var(--form-label-gap)]">
                      جاهزية كشف الحساب البنكي لموعد تساهيل (اختيار توضيحي فقط)
                      <span className="text-[var(--color-error-text)] mr-[4px]" aria-hidden="true">*</span>
                    </legend>
                    <p className="m-0 type-desc text-[var(--color-text-secondary)] mb-[12px]">
                      لا يُطلب رفع أي كشف حساب هنا — بدء الملف يتم بجواز السفر والصورة الشخصية فقط،
                      ويُقدَّم كشف الحساب (حد أدنى{' '}
                      <span dir="ltr" className="inline-block [unicode-bidi:isolate] font-nums font-semibold text-[var(--color-text-primary)]">
                        50,000
                      </span>{' '}
                      ج.م) لاحقاً أثناء موعد البصمة
                    </p>

                    <div className="space-y-[12px]">
                      {BANK_STATEMENT_OPTIONS.map((option) => {
                        const isSelected = formData.bankStatementStatus === option.value;
                        return (
                          <label
                            key={option.value}
                            className={[
                              'flex items-start gap-[12px] p-[16px] rounded-[var(--radius-md)] border transition-colors cursor-pointer min-h-[56px]',
                              isSelected
                                ? 'border-[var(--color-primary)] bg-[var(--royal-50)]'
                                : 'border-[var(--color-control-border)] hover:border-[var(--color-gold)] bg-[var(--color-surface-canvas)]',
                            ].join(' ')}
                          >
                            <input
                              type="radio"
                              name="bankStatementStatus"
                              value={option.value}
                              checked={isSelected}
                              onChange={() =>
                                handleFieldChange(
                                  'bankStatementStatus',
                                  option.value as BankStatementStatus
                                )
                              }
                              className="mt-1 w-5 h-5 accent-[var(--color-primary)] shrink-0 cursor-pointer"
                            />
                            <div>
                              <span className="block type-label text-[var(--color-text-primary)]">
                                {option.labelAr}
                              </span>
                              <span className="block type-desc text-[var(--color-text-secondary)] mt-0.5">
                                {option.descriptionAr}
                              </span>
                            </div>
                          </label>
                        );
                      })}
                    </div>

                    {errors.bankStatementStatus && (
                      <p
                        role="alert"
                        className="mt-2 flex items-center gap-1.5 type-error text-[var(--color-error-text)]"
                      >
                        <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{errors.bankStatementStatus}</span>
                      </p>
                    )}
                  </fieldset>
                )}

                <TextAreaField
                  name="explanatoryNotes"
                  rows={3}
                  label="ملاحظات إضافية — اختياري"
                  placeholder="أضف أسماء المرافقين أو أي تفاصيل إضافية تود توضيحها لفريق نشكا..."
                  value={formData.explanatoryNotes}
                  onChange={(e) => handleFieldChange('explanatoryNotes', e.target.value)}
                  error={errors.explanatoryNotes}
                />

                {/* Pre-Submit Order Review Summary */}
                <div className="rounded-[var(--radius-panel)] bg-[var(--color-surface-subtle)] border border-[var(--color-border-hairline)] p-[16px] space-y-[12px]">
                  <div className="flex items-center justify-between gap-2 pb-[10px] border-b border-[var(--color-border-hairline)]">
                    <h3 className="m-0 type-label text-[var(--color-primary)]">
                      ملخص الطلب قبل الإرسال
                    </h3>
                    <button
                      type="button"
                      onClick={() => handleStepSelect(1)}
                      className="inline-flex items-center justify-center type-badge text-[var(--color-gold-accessible)] hover:text-[var(--color-primary)] underline cursor-pointer bg-transparent border-0 px-[8px] min-h-[44px] min-w-[44px] rounded-[var(--radius-sm)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
                    >
                      تعديل البيانات
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-[16px] gap-y-[8px] type-desc">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[var(--color-text-secondary)]">مقدم الطلب:</span>
                      <span className="font-bold text-[var(--color-text-primary)] truncate max-w-[65%]">
                        {formData.fullName || '-'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[var(--color-text-secondary)]">رقم الهاتف:</span>
                      <span dir="ltr" className="font-nums font-bold text-[var(--color-text-primary)] [unicode-bidi:isolate]">
                        {formData.phoneNumber || '-'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[var(--color-text-secondary)]">تاريخ السفر:</span>
                      <span dir="ltr" className="font-nums font-bold text-[var(--color-text-primary)] [unicode-bidi:isolate]">
                        {formData.expectedTravelDate || '-'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[var(--color-text-secondary)]">المتقدمين والإجمالي:</span>
                      <span className="font-bold text-[var(--color-primary)] tabular-nums">
                        {formatApplicantsLabel(formData.applicantsCount)} ·{' '}
                        <span dir="ltr" className="font-nums inline-block [unicode-bidi:isolate]">
                          {formatEgpAmount(totalAmountEgp)}
                        </span>{' '}
                        {VISA_SERVICE_CONFIG.currencyLabelAr}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="pt-[16px] border-t border-[var(--color-border-hairline)] space-y-[12px]">
                  <div>
                    <label
                      className={[
                        'flex items-start gap-[8px] p-[16px] rounded-[var(--radius-md)] border transition-colors cursor-pointer select-none min-h-[56px]',
                        errors.dataUsageConsent
                          ? 'border-[var(--color-error-text)] bg-[var(--color-error-bg)]'
                          : formData.dataUsageConsent
                          ? 'border-[var(--color-primary)] bg-[var(--royal-50)]'
                          : 'border-[var(--color-control-border)] bg-[var(--color-surface-subtle)] hover:border-[var(--color-gold)]',
                      ].join(' ')}
                    >
                      <input
                        type="checkbox"
                        name="dataUsageConsent"
                        checked={formData.dataUsageConsent}
                        onChange={(e) => handleFieldChange('dataUsageConsent', e.target.checked)}
                        className="mt-[4px] w-5 h-5 rounded accent-[var(--color-primary)] shrink-0 cursor-pointer"
                      />
                      <span className="type-desc text-[var(--color-text-primary)] leading-[1.65]">
                        <strong>الموافقة على استخدام البيانات:</strong> أقر بصحة البيانات والمستندات
                        المرفقة وأوافق على استخدامها لتجهيز طلب التأشيرة وحجز موعد تساهيل
                        <span className="text-[var(--color-error-text)] mr-[4px]" aria-hidden="true">*</span>
                      </span>
                    </label>

                    {errors.dataUsageConsent && (
                      <p
                        role="alert"
                        className="mt-[var(--form-error-gap)] flex items-center gap-[8px] type-error text-[var(--color-error-text)]"
                      >
                        <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{errors.dataUsageConsent}</span>
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-[8px] type-caption text-[var(--color-text-secondary)]">
                    <NashkaIcon icon={ShieldCheck} size="sm" tone="primary" />
                    <span>يتم رفع المستندات وحفظ الطلب مباشرة على خادم المنصة</span>
                  </div>
                </div>
              </div>
            )}

            {/* Step Navigation Controls */}
            <div className="pt-[var(--form-submit-gap)] border-t border-[var(--color-border-hairline)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-[12px]">
              {currentStep > 1 ? (
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  leadingIcon={ArrowRight}
                  onClick={handlePreviousStep}
                  className="order-2 sm:order-1 w-full sm:w-auto sm:min-w-[150px]"
                >
                  <span>السابق</span>
                </Button>
              ) : (
                <div className="hidden sm:block" />
              )}

              {currentStep < 4 ? (
                <Button
                  type="button"
                  variant="primary"
                  size="lg"
                  trailingIcon={ArrowLeft}
                  onClick={handleNextStep}
                  className="order-1 sm:order-2 w-full sm:w-auto sm:min-w-[190px]"
                >
                  <span>التالي</span>
                </Button>
              ) : (
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  isLoading={isSubmitting}
                  leadingIcon={Send}
                  className="order-1 sm:order-2 w-full sm:w-auto sm:min-w-[190px]"
                >
                  <span>{isSubmitting ? 'جاري حفظ الطلب والمستندات...' : 'إرسال طلب التأشيرة'}</span>
                </Button>
              )}
            </div>
          </section>
        </form>
      )}
    </div>
  );
}
