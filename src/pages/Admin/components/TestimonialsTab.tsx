import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Eye,
  EyeOff,
  ImagePlus,
  MessageSquareQuote,
  Pencil,
  Plus,
  ShieldCheck,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { CustomerTestimonial, TestimonialFormInput } from '../../../types/testimonial';
import {
  compressPortraitImageToDataUrl,
  validateTestimonialInput,
} from '../../../services/testimonialService';
import { Button } from '../../../components/ui/Button';
import { NashkaIcon, NashkaIconBox } from '../../../components/ui/NashkaIcon';

interface TestimonialsTabProps {
  testimonials: CustomerTestimonial[];
  canManageTestimonials: boolean;
  isLoading: boolean;
  feedback: { type: 'ok' | 'err'; text: string } | null;
  onSaveTestimonial: (
    input: TestimonialFormInput,
    editingId?: string
  ) => Promise<boolean>;
  onToggleVisibility: (
    item: CustomerTestimonial,
    nextVisible: boolean
  ) => Promise<void>;
  onReorderTestimonials: (
    first: CustomerTestimonial,
    second: CustomerTestimonial
  ) => Promise<void>;
  onDeleteTestimonial: (id: string) => Promise<void>;
  onSeedStarterTestimonials?: () => Promise<void>;
}

const DEFAULT_FORM_STATE: TestimonialFormInput = {
  customerName: '',
  quote: '',
  rating: 5,
  avatarUrl: '',
  displayOrder: 0,
  isVisible: true,
  consentConfirmed: false,
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ع';
  if (parts.length === 1) return parts[0].slice(0, 2);
  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`;
}

export function TestimonialsTab({
  testimonials,
  canManageTestimonials,
  isLoading,
  feedback,
  onSaveTestimonial,
  onToggleVisibility,
  onReorderTestimonials,
  onDeleteTestimonial,
  onSeedStarterTestimonials,
}: TestimonialsTabProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formState, setFormState] = useState<TestimonialFormInput>(DEFAULT_FORM_STATE);
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSeedingStarter, setIsSeedingStarter] = useState(false);
  const [isProcessingPhoto, setIsProcessingPhoto] = useState(false);
  const [busyRowId, setBusyRowId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const publishedCount = useMemo(
    () => testimonials.filter((item) => item.isVisible && item.consentConfirmed).length,
    [testimonials]
  );

  const resetForm = () => {
    setEditingId(null);
    setFormState({
      ...DEFAULT_FORM_STATE,
      displayOrder: testimonials.length,
    });
    setFormError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleStartEdit = (item: CustomerTestimonial) => {
    setEditingId(item.id);
    setFormState({
      customerName: item.customerName,
      quote: item.quote,
      rating: item.rating,
      avatarUrl: item.avatarUrl,
      displayOrder: item.displayOrder,
      isVisible: item.isVisible,
      consentConfirmed: item.consentConfirmed,
    });
    setFormError('');
    setConfirmDeleteId(null);
  };

  const handlePortraitFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setFormError('');
    setIsProcessingPhoto(true);
    try {
      const compressedDataUrl = await compressPortraitImageToDataUrl(file);
      setFormState((prev) => ({ ...prev, avatarUrl: compressedDataUrl }));
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'تعذر معالجة الصورة المختارة.');
    } finally {
      setIsProcessingPhoto(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageTestimonials || isSubmitting) return;

    const payload: TestimonialFormInput = {
      ...formState,
      displayOrder: editingId ? formState.displayOrder : testimonials.length,
      isVisible: formState.consentConfirmed ? formState.isVisible : false,
    };

    const validationError = validateTestimonialInput(payload);
    if (validationError) {
      setFormError(validationError);
      return;
    }

    setFormError('');
    setIsSubmitting(true);
    try {
      const ok = await onSaveTestimonial(payload, editingId ?? undefined);
      if (ok) {
        resetForm();
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= testimonials.length) return;
    const current = testimonials[index];
    const target = testimonials[targetIndex];
    setBusyRowId(current.id);
    try {
      await onReorderTestimonials(current, target);
    } finally {
      setBusyRowId(null);
    }
  };

  const handleToggle = async (item: CustomerTestimonial) => {
    setBusyRowId(item.id);
    try {
      await onToggleVisibility(item, !item.isVisible);
    } finally {
      setBusyRowId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyRowId(id);
    try {
      await onDeleteTestimonial(id);
      if (editingId === id) {
        resetForm();
      }
      setConfirmDeleteId(null);
    } finally {
      setBusyRowId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Production Visibility Notice */}
      <div className="bg-white rounded-2xl border border-[#E8EDF4] overflow-hidden">
        <div className="p-4 sm:p-6 border-b border-[#E8EDF4] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3">
            <NashkaIconBox icon={MessageSquareQuote} size="md" tone="soft" />
            <div>
              <h1 className="text-lg sm:text-xl font-bold text-[#0B0B0D]">
                إدارة آراء العملاء
              </h1>
              <p className="text-xs sm:text-sm text-[#5A657D] mt-0.5">
                إضافة وتعديل وترتيب تقييمات العملاء والتحكم في إظهارها على الصفحة الرئيسية
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="px-3.5 py-2 rounded-xl bg-[#F4F8FC] border border-[#E8EDF4] text-xs font-bold text-[#161A8D] tabular-nums">
              المنشور للعامة: {publishedCount} / {testimonials.length}
            </div>
          </div>
        </div>

        <div className="p-4 sm:p-6 space-y-5">
          <div className="rounded-xl bg-[#F4F8FC] border border-[#E8EDF4] p-3.5 flex items-start gap-2.5 text-xs sm:text-sm text-[#334155]">
            <NashkaIcon icon={ShieldCheck} size="sm" tone="primary" className="mt-0.5 shrink-0" />
            <p className="leading-relaxed">
              تُعرض التقييمات التأسيسية تلقائيًا في قسم «آراء عملائنا» بالصفحة الرئيسية عند عدم وجود
              تقييمات منشورة في قاعدة البيانات، وبمجرد حفظ ونشر أي تقييم هنا يظهر مباشرة بدلًا منها
              وفق الترتيب الذي تحدده.
            </p>
          </div>

          {feedback && (
            <div
              role="status"
              className={[
                'rounded-xl border p-3.5 text-xs sm:text-sm font-semibold flex items-center gap-2',
                feedback.type === 'ok'
                  ? 'bg-[#E9F8F0] border-[#16A36A]/30 text-[#15803D]'
                  : 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]',
              ].join(' ')}
            >
              <NashkaIcon
                icon={feedback.type === 'ok' ? CheckCircle2 : AlertCircle}
                size="sm"
                tone="inherit"
              />
              <span>{feedback.text}</span>
            </div>
          )}

          {canManageTestimonials ? (
            <form
              onSubmit={(e) => void handleSubmit(e)}
              className="bg-[#F8FAFD] border border-[#E8EDF4] rounded-2xl p-4 sm:p-5 space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm sm:text-base font-bold text-[#161A8D]">
                  {editingId ? 'تعديل تقييم عميل' : 'إضافة تقييم عميل جديد'}
                </h2>
                {editingId && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5A657D] hover:text-[#0B0B0D] cursor-pointer"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                    <span>إلغاء التعديل</span>
                  </button>
                )}
              </div>

              {formError && (
                <div
                  role="alert"
                  className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs sm:text-sm font-semibold text-[#991B1B] flex items-center gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-5">
                  <label
                    htmlFor="testimonial-customer-name"
                    className="block text-xs font-bold text-[#0B0B0D] mb-1.5"
                  >
                    الاسم الأول والأخير للعميل
                  </label>
                  <input
                    id="testimonial-customer-name"
                    type="text"
                    required
                    maxLength={80}
                    value={formState.customerName}
                    onChange={(e) =>
                      setFormState((prev) => ({ ...prev, customerName: e.target.value }))
                    }
                    placeholder="مثال: أحمد سامح"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E8EDF4] bg-white text-sm text-[#0B0B0D] focus:outline-none focus:border-[#161A8D]"
                  />
                </div>

                <div className="md:col-span-4">
                  <span className="block text-xs font-bold text-[#0B0B0D] mb-1.5">
                    تقييم النجوم
                  </span>
                  <div
                    role="radiogroup"
                    aria-label="اختيار عدد النجوم"
                    className="min-h-[44px] px-3 rounded-xl border border-[#E8EDF4] bg-white flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((starValue) => {
                        const active = starValue <= formState.rating;
                        return (
                          <button
                            key={starValue}
                            type="button"
                            role="radio"
                            aria-checked={formState.rating === starValue}
                            aria-label={`${starValue} من 5 نجوم`}
                            onClick={() =>
                              setFormState((prev) => ({ ...prev, rating: starValue }))
                            }
                            className="p-1 rounded-md hover:bg-[#F4F8FC] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#161A8D]"
                          >
                            <Star
                              className="w-5 h-5"
                              fill={active ? '#C9A13B' : 'none'}
                              stroke={active ? '#C9A13B' : '#CBD5E1'}
                              strokeWidth={1.8}
                            />
                          </button>
                        );
                      })}
                    </div>
                    <span className="text-xs font-bold text-[#5A657D] tabular-nums">
                      {formState.rating} / 5
                    </span>
                  </div>
                </div>

                <div className="md:col-span-3">
                  <label
                    htmlFor="testimonial-order"
                    className="block text-xs font-bold text-[#0B0B0D] mb-1.5"
                  >
                    ترتيب العرض
                  </label>
                  <input
                    id="testimonial-order"
                    type="number"
                    min={0}
                    max={1000}
                    value={editingId ? formState.displayOrder : testimonials.length}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        displayOrder: Math.max(0, Math.min(1000, Number(e.target.value) || 0)),
                      }))
                    }
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E8EDF4] bg-white text-sm text-[#0B0B0D] tabular-nums focus:outline-none focus:border-[#161A8D]"
                  />
                </div>

                <div className="md:col-span-12">
                  <label
                    htmlFor="testimonial-quote"
                    className="block text-xs font-bold text-[#0B0B0D] mb-1.5"
                  >
                    نص التقييم
                  </label>
                  <textarea
                    id="testimonial-quote"
                    rows={3}
                    required
                    maxLength={400}
                    value={formState.quote}
                    onChange={(e) =>
                      setFormState((prev) => ({ ...prev, quote: e.target.value }))
                    }
                    placeholder="اكتب رأي العميل الحقيقي بشكل واضح ومختصر..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EDF4] bg-white text-sm text-[#0B0B0D] leading-relaxed focus:outline-none focus:border-[#161A8D]"
                  />
                </div>

                {/* Portrait Upload or HTTPS URL */}
                <div className="md:col-span-12">
                  <span className="block text-xs font-bold text-[#0B0B0D] mb-2">
                    صورة العميل الشخصية (اختياري — تُعرض داخل إطار دائري)
                  </span>
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3.5 bg-white border border-[#E8EDF4] rounded-xl p-3.5">
                    <div className="w-14 h-14 rounded-full overflow-hidden border border-[#DFE5EC] bg-[#EEF2FA] flex items-center justify-center shrink-0">
                      {formState.avatarUrl ? (
                        <img
                          src={formState.avatarUrl}
                          alt="معاينة صورة العميل"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-sm font-bold text-[#2E2F7F]">
                          {getInitials(formState.customerName)}
                        </span>
                      )}
                    </div>

                    <div className="flex-1 w-full space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(e) => void handlePortraitFileChange(e)}
                          className="hidden"
                          id="testimonial-avatar-file"
                        />
                        <label
                          htmlFor="testimonial-avatar-file"
                          className="inline-flex items-center gap-2 min-h-[38px] px-3.5 rounded-lg bg-[#F4F8FC] hover:bg-[#E8F0FA] border border-[#DFE5EC] text-xs font-bold text-[#161A8D] cursor-pointer transition-colors"
                        >
                          <ImagePlus className="w-4 h-4" aria-hidden="true" />
                          <span>
                            {isProcessingPhoto ? 'جاري تجهيز الصورة...' : 'رفع صورة من الجهاز'}
                          </span>
                        </label>
                        {formState.avatarUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              setFormState((prev) => ({ ...prev, avatarUrl: '' }))
                            }
                            className="inline-flex items-center gap-1 min-h-[38px] px-3 rounded-lg text-xs font-bold text-[#991B1B] hover:bg-[#FEF2F2] cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>إزالة الصورة</span>
                          </button>
                        )}
                      </div>

                      <input
                        type="url"
                        dir="ltr"
                        aria-label="أو رابط صورة HTTPS"
                        value={
                          formState.avatarUrl.startsWith('data:image/')
                            ? ''
                            : formState.avatarUrl
                        }
                        onChange={(e) =>
                          setFormState((prev) => ({ ...prev, avatarUrl: e.target.value }))
                        }
                        placeholder="https://... (اختياري بدل رفع ملف)"
                        className="w-full min-h-[38px] px-3 rounded-lg border border-[#E8EDF4] bg-[#F8FAFD] text-xs text-[#0B0B0D] font-en text-right focus:outline-none focus:border-[#161A8D]"
                      />
                    </div>
                  </div>
                </div>

                {/* Consent & Visibility */}
                <div className="md:col-span-12 grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <label className="flex items-start gap-2.5 p-3 rounded-xl bg-white border border-[#E8EDF4] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formState.consentConfirmed}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setFormState((prev) => ({
                          ...prev,
                          consentConfirmed: checked,
                          isVisible: checked ? prev.isVisible : false,
                        }));
                      }}
                      className="mt-0.5 w-4 h-4 accent-[#161A8D] cursor-pointer"
                    />
                    <span className="text-xs sm:text-sm font-semibold text-[#0B0B0D] leading-snug">
                      تم الحصول على موافقة العميل الصريحة على نشر الاسم والصورة والتقييم
                    </span>
                  </label>

                  <label
                    className={[
                      'flex items-start gap-2.5 p-3 rounded-xl border',
                      formState.consentConfirmed
                        ? 'bg-white border-[#E8EDF4] cursor-pointer'
                        : 'bg-[#F4F8FC] border-[#E8EDF4] opacity-65 cursor-not-allowed',
                    ].join(' ')}
                  >
                    <input
                      type="checkbox"
                      disabled={!formState.consentConfirmed}
                      checked={formState.consentConfirmed && formState.isVisible}
                      onChange={(e) =>
                        setFormState((prev) => ({ ...prev, isVisible: e.target.checked }))
                      }
                      className="mt-0.5 w-4 h-4 accent-[#161A8D] cursor-pointer disabled:cursor-not-allowed"
                    />
                    <span className="text-xs sm:text-sm font-semibold text-[#0B0B0D] leading-snug">
                      إظهار التقييم مباشرة في قسم «آراء عملائنا» بالموقع
                    </span>
                  </label>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  leadingIcon={editingId ? Pencil : Plus}
                  isLoading={isSubmitting}
                  disabled={isProcessingPhoto}
                  className="min-h-[44px]"
                >
                  <span>{editingId ? 'حفظ التعديلات' : 'إضافة التقييم'}</span>
                </Button>
                {editingId && (
                  <Button
                    type="button"
                    variant="outline"
                    size="md"
                    onClick={resetForm}
                    className="min-h-[44px]"
                  >
                    <span>إلغاء</span>
                  </Button>
                )}
              </div>
            </form>
          ) : (
            <div className="rounded-xl bg-[#F4F8FC] border border-[#E8EDF4] p-4 text-xs sm:text-sm font-semibold text-[#5A657D]">
              تقتصر صلاحية إضافة وتعديل وحذف وإظهار آراء العملاء على حساب المدير العام المعتمد فقط.
            </div>
          )}
        </div>
      </div>

      {/* Testimonials List */}
      <div className="bg-white rounded-2xl border border-[#E8EDF4] overflow-hidden">
        <div className="p-4 sm:p-6 border-b border-[#E8EDF4]">
          <h2 className="text-base sm:text-lg font-bold text-[#0B0B0D]">
            التقييمات المسجلة ({testimonials.length})
          </h2>
        </div>

        {isLoading ? (
          <div className="p-8 text-center text-sm font-semibold text-[#5A657D]">
            جاري تحميل تقييمات العملاء...
          </div>
        ) : testimonials.length === 0 ? (
          <div className="p-8 text-center space-y-3">
            <p className="text-sm font-bold text-[#0B0B0D]">
              لا توجد تقييمات محفوظة في قاعدة البيانات بعد
            </p>
            <p className="text-xs sm:text-sm text-[#5A657D] max-w-lg mx-auto leading-relaxed">
              يمكنك إضافة تقييم جديد من النموذج أعلاه، أو استيراد التقييمات التأسيسية الأربعة لتعديلها
              وإدارتها مباشرة من هنا.
            </p>
            {canManageTestimonials && onSeedStarterTestimonials && (
              <div className="pt-1">
                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  leadingIcon={Plus}
                  isLoading={isSeedingStarter}
                  onClick={() => {
                    if (isSeedingStarter) return;
                    setIsSeedingStarter(true);
                    void onSeedStarterTestimonials().finally(() => {
                      setIsSeedingStarter(false);
                    });
                  }}
                  className="min-h-[44px]"
                >
                  <span>استيراد التقييمات التأسيسية الأربعة للتعديل</span>
                </Button>
              </div>
            )}
          </div>
        ) : (
          <div className="divide-y divide-[#E8EDF4]">
            {testimonials.map((item, idx) => {
              const isPublished = item.isVisible && item.consentConfirmed;
              const isBusy = busyRowId === item.id;
              return (
                <div
                  key={item.id}
                  className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                    <div className="w-12 h-12 rounded-full overflow-hidden border border-[#DFE5EC] bg-[#EEF2FA] flex items-center justify-center shrink-0">
                      {item.avatarUrl ? (
                        <img
                          src={item.avatarUrl}
                          alt={item.customerName}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-xs font-bold text-[#2E2F7F]">
                          {getInitials(item.customerName)}
                        </span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm sm:text-base font-bold text-[#2E2F7F]">
                          {item.customerName}
                        </h3>
                        <span
                          className={[
                            'inline-flex items-center px-2 py-0.5 rounded text-xs font-bold',
                            isPublished
                              ? 'bg-[#E9F8F0] text-[#15803D] border border-[#16A36A]/25'
                              : 'bg-[#F4F8FC] text-[#5A657D] border border-[#DFE5EC]',
                          ].join(' ')}
                        >
                          {isPublished ? 'ظاهر بالموقع' : 'مخفي'}
                        </span>
                        {!item.consentConfirmed && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-[#FEF2F2] text-[#991B1B] border border-[#FECACA]">
                            بانتظار تأكيد الموافقة
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-0.5" aria-label={`التقييم ${item.rating} من 5`}>
                        {Array.from({ length: 5 }, (_, sIdx) => (
                          <Star
                            key={sIdx}
                            className="w-3.5 h-3.5"
                            fill={sIdx < item.rating ? '#C9A13B' : 'none'}
                            stroke={sIdx < item.rating ? '#C9A13B' : '#CBD5E1'}
                            strokeWidth={1.7}
                          />
                        ))}
                      </div>

                      <p className="text-xs sm:text-sm text-[#374151] leading-relaxed">
                        {item.quote}
                      </p>
                    </div>
                  </div>

                  {canManageTestimonials && (
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={isBusy || idx === 0}
                        onClick={() => void handleMove(idx, -1)}
                        aria-label={`تحريك تقييم ${item.customerName} لأعلى`}
                        className="w-9 h-9 rounded-lg border border-[#E8EDF4] bg-white hover:bg-[#F4F8FC] disabled:opacity-40 flex items-center justify-center text-[#161A8D] cursor-pointer disabled:cursor-not-allowed"
                      >
                        <ArrowUp className="w-4 h-4" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        disabled={isBusy || idx === testimonials.length - 1}
                        onClick={() => void handleMove(idx, 1)}
                        aria-label={`تحريك تقييم ${item.customerName} لأسفل`}
                        className="w-9 h-9 rounded-lg border border-[#E8EDF4] bg-white hover:bg-[#F4F8FC] disabled:opacity-40 flex items-center justify-center text-[#161A8D] cursor-pointer disabled:cursor-not-allowed"
                      >
                        <ArrowDown className="w-4 h-4" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        disabled={isBusy || (!item.isVisible && !item.consentConfirmed)}
                        onClick={() => void handleToggle(item)}
                        className="min-h-[36px] px-3 rounded-lg border border-[#E8EDF4] bg-white hover:bg-[#F4F8FC] disabled:opacity-40 text-xs font-bold text-[#0B0B0D] inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
                      >
                        {item.isVisible ? (
                          <>
                            <EyeOff className="w-3.5 h-3.5 text-[#5A657D]" aria-hidden="true" />
                            <span>إخفاء</span>
                          </>
                        ) : (
                          <>
                            <Eye className="w-3.5 h-3.5 text-[#15803D]" aria-hidden="true" />
                            <span>إظهار</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleStartEdit(item)}
                        className="min-h-[36px] px-3 rounded-lg border border-[#E8EDF4] bg-white hover:bg-[#F4F8FC] text-xs font-bold text-[#161A8D] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>تعديل</span>
                      </button>

                      {confirmDeleteId === item.id ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleDelete(item.id)}
                            className="min-h-[36px] px-3 rounded-lg bg-[#DC3545] text-white text-xs font-bold cursor-pointer"
                          >
                            تأكيد الحذف
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteId(null)}
                            className="min-h-[36px] px-2.5 rounded-lg border border-[#E8EDF4] bg-white text-xs font-bold text-[#5A657D] cursor-pointer"
                          >
                            إلغاء
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmDeleteId(item.id)}
                          className="min-h-[36px] px-3 rounded-lg border border-[#FECACA] bg-[#FEF2F2] hover:bg-[#FEE2E2] text-xs font-bold text-[#991B1B] inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>حذف</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
