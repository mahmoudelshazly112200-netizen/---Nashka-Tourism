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
  Search,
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
import { AdminDataTable, AdminTableColumn } from './AdminDataTable';
import { AdminSlideOverDrawer } from './AdminSlideOverDrawer';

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

type VisibilityFilter = 'all' | 'published' | 'hidden' | 'pending_consent';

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
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formState, setFormState] = useState<TestimonialFormInput>(DEFAULT_FORM_STATE);
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSeedingStarter, setIsSeedingStarter] = useState(false);
  const [isProcessingPhoto, setIsProcessingPhoto] = useState(false);
  const [busyRowId, setBusyRowId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [visibilityFilter, setVisibilityFilter] = useState<VisibilityFilter>('all');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const publishedCount = useMemo(
    () => testimonials.filter((item) => item.isVisible && item.consentConfirmed).length,
    [testimonials]
  );

  const filteredTestimonials = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return testimonials.filter((item) => {
      const isPublished = item.isVisible && item.consentConfirmed;
      if (visibilityFilter === 'published' && !isPublished) return false;
      if (visibilityFilter === 'hidden' && (item.isVisible || !item.consentConfirmed)) return false;
      if (visibilityFilter === 'pending_consent' && item.consentConfirmed) return false;

      if (!q) return true;
      return (
        item.customerName.toLowerCase().includes(q) ||
        item.quote.toLowerCase().includes(q)
      );
    });
  }, [testimonials, searchQuery, visibilityFilter]);

  const indexMap = useMemo(() => {
    const map = new Map<string, number>();
    testimonials.forEach((t, idx) => map.set(t.id, idx));
    return map;
  }, [testimonials]);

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

  const handleOpenCreate = () => {
    resetForm();
    setDrawerOpen(true);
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
    setDrawerOpen(true);
  };

  const handleCloseDrawer = () => {
    setDrawerOpen(false);
    resetForm();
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
        handleCloseDrawer();
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleMove = async (itemId: string, direction: -1 | 1) => {
    const index = indexMap.get(itemId);
    if (index === undefined) return;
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
        handleCloseDrawer();
      }
      setConfirmDeleteId(null);
    } finally {
      setBusyRowId(null);
    }
  };

  const columns = useMemo<AdminTableColumn<CustomerTestimonial>[]>(
    () => [
      {
        key: 'customer',
        header: 'العميل',
        widthClass: 'w-[210px]',
        sortValue: (row) => row.customerName,
        renderCell: (item) => (
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full overflow-hidden border border-[#DFE5EC] bg-[#EEF1FA] flex items-center justify-center shrink-0">
              {item.avatarUrl ? (
                <img
                  src={item.avatarUrl}
                  alt={item.customerName}
                  className="w-full h-full object-cover object-top"
                />
              ) : (
                <span className="text-xs font-bold text-[#2E2F7F]">
                  {getInitials(item.customerName)}
                </span>
              )}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-[#1B1C54] truncate">{item.customerName}</p>
              <p className="text-[11px] font-nums text-[#4B5565]">ترتيب: #{item.displayOrder + 1}</p>
            </div>
          </div>
        ),
      },
      {
        key: 'rating',
        header: 'التقييم',
        widthClass: 'w-[125px]',
        sortValue: (row) => row.rating,
        renderCell: (item) => (
          <div className="flex items-center gap-1" aria-label={`التقييم ${item.rating} من 5`}>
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
        ),
      },
      {
        key: 'quote',
        header: 'نص التقييم',
        widthClass: 'w-[300px]',
        renderCell: (item) => (
          <p className="text-xs text-[#374151] leading-relaxed line-clamp-2" title={item.quote}>
            {item.quote}
          </p>
        ),
      },
      {
        key: 'status',
        header: 'حالة النشر',
        widthClass: 'w-[155px]',
        sortValue: (row) => (row.isVisible && row.consentConfirmed ? 2 : row.consentConfirmed ? 1 : 0),
        renderCell: (item) => {
          const isPublished = item.isVisible && item.consentConfirmed;
          return (
            <div className="flex flex-col items-start gap-1">
              <span
                className={[
                  'inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold border',
                  isPublished
                    ? 'bg-[#E9F8F0] text-[#15803D] border-[#16A36A]/25'
                    : 'bg-[#F7F8FB] text-[#4B5565] border-[#DFE5EC]',
                ].join(' ')}
              >
                {isPublished ? 'ظاهر بالموقع' : 'مخفي'}
              </span>
              {!item.consentConfirmed && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#FEF2F2] text-[#991B1B] border border-[#FECACA]">
                  بانتظار الموافقة
                </span>
              )}
            </div>
          );
        },
      },
      {
        key: 'actions',
        header: 'الإجراءات',
        widthClass: 'w-[280px]',
        renderCell: (item) => {
          if (!canManageTestimonials) {
            return <span className="text-xs text-[#4B5565]">للعرض فقط</span>;
          }
          const idx = indexMap.get(item.id) ?? 0;
          const isBusy = busyRowId === item.id;
          return (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={isBusy || idx === 0}
                onClick={() => void handleMove(item.id, -1)}
                aria-label={`تحريك تقييم ${item.customerName} لأعلى`}
                className="w-8 h-8 rounded-lg border border-[#DFE5EC] bg-white hover:bg-[#F7F8FB] disabled:opacity-40 flex items-center justify-center text-[#2E2F7F] cursor-pointer disabled:cursor-not-allowed"
              >
                <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                disabled={isBusy || idx === testimonials.length - 1}
                onClick={() => void handleMove(item.id, 1)}
                aria-label={`تحريك تقييم ${item.customerName} لأسفل`}
                className="w-8 h-8 rounded-lg border border-[#DFE5EC] bg-white hover:bg-[#F7F8FB] disabled:opacity-40 flex items-center justify-center text-[#2E2F7F] cursor-pointer disabled:cursor-not-allowed"
              >
                <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                disabled={isBusy || (!item.isVisible && !item.consentConfirmed)}
                onClick={() => void handleToggle(item)}
                className="min-h-[32px] px-2.5 rounded-lg border border-[#DFE5EC] bg-white hover:bg-[#F7F8FB] disabled:opacity-40 text-[11px] font-bold text-[#161616] inline-flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
              >
                {item.isVisible ? (
                  <>
                    <EyeOff className="w-3.5 h-3.5 text-[#4B5565]" aria-hidden="true" />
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
                className="min-h-[32px] px-2.5 rounded-lg border border-[#DFE5EC] bg-white hover:bg-[#F7F8FB] text-[11px] font-bold text-[#2E2F7F] inline-flex items-center gap-1 cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                <span>تعديل</span>
              </button>
              {confirmDeleteId === item.id ? (
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleDelete(item.id)}
                    className="min-h-[32px] px-2.5 rounded-lg bg-[#DC3545] text-white text-[11px] font-bold cursor-pointer"
                  >
                    تأكيد الحذف
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => setConfirmDeleteId(null)}
                    className="min-h-[32px] px-2 rounded-lg border border-[#DFE5EC] bg-white text-[11px] font-bold text-[#4B5565] cursor-pointer"
                  >
                    إلغاء
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => setConfirmDeleteId(item.id)}
                  className="min-h-[32px] px-2.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[11px] font-bold text-[#991B1B] inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>حذف</span>
                </button>
              )}
            </div>
          );
        },
      },
    ],
    [canManageTestimonials, indexMap, busyRowId, testimonials.length, confirmDeleteId]
  );

  return (
    <div className="space-y-5">
      {/* Top Header */}
      <div className="bg-white rounded-2xl border border-[#DFE5EC] shadow-[var(--shadow-card)] p-4 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <NashkaIconBox icon={MessageSquareQuote} size="md" tone="goldRing" shape="circle" className="mt-0.5 shrink-0" />
            <div>
              <h1 className="text-lg sm:text-xl font-bold text-[#1B1C54]">
                إدارة آراء العملاء
              </h1>
              <p className="text-xs sm:text-sm text-[#4B5565] mt-0.5">
                التحكم الكامل في إضافة وترتيب ونشر تقييمات العملاء المعتمدة في الصفحة الرئيسية.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <span className="px-3 py-1.5 rounded-xl bg-[#F7F8FB] border border-[#DFE5EC] text-xs font-bold text-[#2E2F7F] font-nums">
              المنشور للعامة: {publishedCount} / {testimonials.length}
            </span>
            {canManageTestimonials && (
              <Button
                type="button"
                variant="primary"
                size="sm"
                leadingIcon={Plus}
                onClick={handleOpenCreate}
                className="min-h-[40px]"
              >
                <span>إضافة تقييم جديد</span>
              </Button>
            )}
          </div>
        </div>

        {/* Section 41 Clarity Notice */}
        <div
          className={[
            'rounded-xl border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs',
            publishedCount > 0
              ? 'bg-[#E9F8F0]/60 border-[#16A36A]/30 text-[#15803D]'
              : 'bg-[#F7F8FB] border-[#DFE5EC] text-[#4B5565]',
          ].join(' ')}
        >
          <div className="flex items-start gap-2">
            <NashkaIcon
              icon={ShieldCheck}
              size="sm"
              tone={publishedCount > 0 ? 'inherit' : 'primary'}
              className="mt-0.5 shrink-0"
            />
            <span className="leading-relaxed font-medium">
              {publishedCount > 0
                ? `يتم عرض ${publishedCount} تقييمات منشورة ومعتمدة مباشرة في الصفحة الرئيسية حالياً بدل التقييمات التأسيسية.`
                : 'تُعرض التقييمات التأسيسية الأربعة تلقائياً بالصفحة الرئيسية لعدم وجود تقييمات منشورة بموافقة العميل حالياً.'}
            </span>
          </div>

          {canManageTestimonials && onSeedStarterTestimonials && testimonials.length === 0 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              leadingIcon={Plus}
              isLoading={isSeedingStarter}
              onClick={() => {
                if (isSeedingStarter) return;
                setIsSeedingStarter(true);
                void onSeedStarterTestimonials().finally(() => {
                  setIsSeedingStarter(false);
                });
              }}
              className="shrink-0 min-h-[38px]"
            >
              <span>استيراد التقييمات التأسيسية الأربعة للتعديل</span>
            </Button>
          )}
        </div>

        {!canManageTestimonials && (
          <div className="rounded-xl bg-[#F7F8FB] border border-[#DFE5EC] p-3.5 text-xs sm:text-sm font-semibold text-[#4B5565]">
            تقتصر صلاحية إضافة وتعديل وحذف وإظهار آراء العملاء على حساب المدير العام المعتمد فقط.
          </div>
        )}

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
      </div>

      {/* Testimonials Data Table */}
      <AdminDataTable
        data={filteredTestimonials}
        columns={columns}
        getRowKey={(row) => row.id}
        isLoading={isLoading}
        loadingText="جاري تحميل تقييمات العملاء..."
        emptyTitle={
          testimonials.length === 0
            ? 'لا توجد تقييمات محفوظة في قاعدة البيانات بعد'
            : 'لا توجد تقييمات مطابقة للبحث'
        }
        emptyDescription={
          testimonials.length === 0
            ? 'أضف تقييماً جديداً من الزر أعلاه أو استورد التقييمات التأسيسية الأربعة لتعديلها وإدارتها.'
            : 'جرّب تغيير فلتر حالة النشر أو مسح عبارة البحث.'
        }
        defaultPageSize={25}
        densityStorageKey="nashka_admin_testimonials_density_v1"
        toolbar={
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search
                className="w-4 h-4 text-[#4B5565] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث باسم العميل أو نص التقييم..."
                className="w-full min-h-[40px] pr-9 pl-3 py-1.5 rounded-xl border border-[#DFE5EC] bg-white text-xs sm:text-sm text-[#161616] focus:outline-none focus:border-[#2E2F7F]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { value: 'all', label: 'الكل' },
                  { value: 'published', label: 'ظاهر بالموقع' },
                  { value: 'hidden', label: 'مخفي' },
                  { value: 'pending_consent', label: 'بانتظار الموافقة' },
                ] as { value: VisibilityFilter; label: string }[]
              ).map((tab) => {
                const active = visibilityFilter === tab.value;
                return (
                  <button
                    key={tab.value}
                    type="button"
                    onClick={() => setVisibilityFilter(tab.value)}
                    className={[
                      'px-3 py-1.5 min-h-[36px] rounded-xl text-xs font-bold border cursor-pointer transition-colors',
                      active
                        ? 'bg-[#2E2F7F] text-white border-[#2E2F7F]'
                        : 'bg-white text-[#4B5565] border-[#DFE5EC] hover:bg-[#EDF1F6]',
                    ].join(' ')}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>
        }
        renderMobileCard={(item) => {
          const isPublished = item.isVisible && item.consentConfirmed;
          const idx = indexMap.get(item.id) ?? 0;
          const isBusy = busyRowId === item.id;
          return (
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-full overflow-hidden border border-[#DFE5EC] bg-[#EEF1FA] flex items-center justify-center shrink-0">
                    {item.avatarUrl ? (
                      <img
                        src={item.avatarUrl}
                        alt={item.customerName}
                        className="w-full h-full object-cover object-top"
                      />
                    ) : (
                      <span className="text-xs font-bold text-[#2E2F7F]">
                        {getInitials(item.customerName)}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#1B1C54] truncate">{item.customerName}</p>
                    <div className="flex items-center gap-0.5 mt-0.5">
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
                  </div>
                </div>

                <span
                  className={[
                    'inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold border shrink-0',
                    isPublished
                      ? 'bg-[#E9F8F0] text-[#15803D] border-[#16A36A]/25'
                      : 'bg-[#F7F8FB] text-[#4B5565] border-[#DFE5EC]',
                  ].join(' ')}
                >
                  {isPublished ? 'ظاهر بالموقع' : 'مخفي'}
                </span>
              </div>

              <p className="text-xs text-[#374151] leading-relaxed">{item.quote}</p>

              {canManageTestimonials && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={isBusy || idx === 0}
                    onClick={() => void handleMove(item.id, -1)}
                    className="w-9 h-9 rounded-lg border border-[#DFE5EC] bg-white disabled:opacity-40 flex items-center justify-center text-[#2E2F7F]"
                    aria-label="تحريك لأعلى"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={isBusy || idx === testimonials.length - 1}
                    onClick={() => void handleMove(item.id, 1)}
                    className="w-9 h-9 rounded-lg border border-[#DFE5EC] bg-white disabled:opacity-40 flex items-center justify-center text-[#2E2F7F]"
                    aria-label="تحريك لأسفل"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={isBusy || (!item.isVisible && !item.consentConfirmed)}
                    onClick={() => void handleToggle(item)}
                    className="min-h-[36px] px-3 rounded-lg border border-[#DFE5EC] bg-white text-xs font-bold"
                  >
                    {item.isVisible ? 'إخفاء' : 'إظهار'}
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleStartEdit(item)}
                    className="min-h-[36px] px-3 rounded-lg border border-[#DFE5EC] bg-white text-xs font-bold text-[#2E2F7F]"
                  >
                    تعديل
                  </button>
                  {confirmDeleteId === item.id ? (
                    <>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleDelete(item.id)}
                        className="min-h-[36px] px-3 rounded-lg bg-[#DC3545] text-white text-xs font-bold"
                      >
                        تأكيد الحذف
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-[36px] px-2.5 rounded-lg border border-[#DFE5EC] text-xs font-bold"
                      >
                        إلغاء
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => setConfirmDeleteId(item.id)}
                      className="min-h-[36px] px-3 rounded-lg border border-[#FECACA] bg-[#FEF2F2] text-xs font-bold text-[#991B1B]"
                    >
                      حذف
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        }}
      />

      {/* Add / Edit Slide-Over Drawer */}
      <AdminSlideOverDrawer
        open={drawerOpen}
        onClose={handleCloseDrawer}
        title={editingId ? 'تعديل تقييم عميل' : 'إضافة تقييم عميل جديد'}
        subtitle="التقييمات المنشورة بموافقة العميل تظهر في الصفحة الرئيسية وفق ترتيب العرض"
        widthClass="max-w-[560px]"
      >
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          {formError && (
            <div
              role="alert"
              className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs sm:text-sm font-semibold text-[#991B1B] flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="testimonial-customer-name"
              className="block text-xs font-bold text-[#1B1C54] mb-1.5"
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
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#DFE5EC] bg-white text-sm text-[#161616] focus:outline-none focus:border-[#2E2F7F]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <span className="block text-xs font-bold text-[#1B1C54] mb-1.5">
                تقييم النجوم
              </span>
              <div
                role="radiogroup"
                aria-label="اختيار عدد النجوم"
                className="min-h-[44px] px-3 rounded-xl border border-[#DFE5EC] bg-white flex items-center justify-between gap-2"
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
                        className="p-1 rounded-md hover:bg-[#F7F8FB] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#2E2F7F]"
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
                <span className="text-xs font-bold font-nums text-[#4B5565]">
                  {formState.rating} / 5
                </span>
              </div>
            </div>

            <div>
              <label
                htmlFor="testimonial-order"
                className="block text-xs font-bold text-[#1B1C54] mb-1.5"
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
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#DFE5EC] bg-white text-sm font-nums text-[#161616] focus:outline-none focus:border-[#2E2F7F]"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="testimonial-quote"
                className="block text-xs font-bold text-[#1B1C54]"
              >
                نص التقييم
              </label>
              <span className="text-[11px] font-nums text-[#4B5565]">
                {formState.quote.length} / 400
              </span>
            </div>
            <textarea
              id="testimonial-quote"
              rows={4}
              required
              maxLength={400}
              value={formState.quote}
              onChange={(e) =>
                setFormState((prev) => ({ ...prev, quote: e.target.value }))
              }
              placeholder="اكتب رأي العميل الحقيقي بشكل واضح ومختصر..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFE5EC] bg-white text-sm text-[#161616] leading-relaxed focus:outline-none focus:border-[#2E2F7F]"
            />
          </div>

          {/* Portrait Upload or HTTPS URL */}
          <div>
            <span className="block text-xs font-bold text-[#1B1C54] mb-2">
              صورة العميل الشخصية (اختياري — تُعرض داخل إطار دائري)
            </span>
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3.5 bg-[#F7F8FB] border border-[#DFE5EC] rounded-xl p-3.5">
              <div className="w-14 h-14 rounded-full overflow-hidden border border-[#DFE5EC] bg-[#EEF1FA] flex items-center justify-center shrink-0">
                {formState.avatarUrl ? (
                  <img
                    src={formState.avatarUrl}
                    alt="معاينة صورة العميل"
                    className="w-full h-full object-cover object-top"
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
                    className="inline-flex items-center gap-2 min-h-[38px] px-3.5 rounded-lg bg-white hover:bg-[#EDF1F6] border border-[#DFE5EC] text-xs font-bold text-[#2E2F7F] cursor-pointer transition-colors"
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
                  className="w-full min-h-[38px] px-3 rounded-lg border border-[#DFE5EC] bg-white text-xs text-[#161616] font-en text-right focus:outline-none focus:border-[#2E2F7F]"
                />
              </div>
            </div>
          </div>

          {/* Consent & Visibility */}
          <div className="space-y-2.5 pt-3 border-t border-[#DFE5EC]">
            <label className="flex items-start gap-2.5 py-1 cursor-pointer">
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
                className="mt-0.5 w-4 h-4 accent-[#2E2F7F] cursor-pointer"
              />
              <span className="text-xs sm:text-sm font-semibold text-[#161616] leading-snug">
                تم الحصول على موافقة العميل الصريحة على نشر الاسم والصورة والتقييم
              </span>
            </label>

            <label
              className={[
                'flex items-start gap-2.5 py-1',
                formState.consentConfirmed
                  ? 'cursor-pointer'
                  : 'opacity-60 cursor-not-allowed',
              ].join(' ')}
            >
              <input
                type="checkbox"
                disabled={!formState.consentConfirmed}
                checked={formState.consentConfirmed && formState.isVisible}
                onChange={(e) =>
                  setFormState((prev) => ({ ...prev, isVisible: e.target.checked }))
                }
                className="mt-0.5 w-4 h-4 accent-[#2E2F7F] cursor-pointer disabled:cursor-not-allowed"
              />
              <span className="text-xs sm:text-sm font-semibold text-[#161616] leading-snug">
                إظهار التقييم مباشرة في قسم «آراء عملائنا» بالموقع
              </span>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-[#DFE5EC]">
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
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={handleCloseDrawer}
              className="min-h-[44px]"
            >
              <span>إلغاء</span>
            </Button>
          </div>
        </form>
      </AdminSlideOverDrawer>
    </div>
  );
}
