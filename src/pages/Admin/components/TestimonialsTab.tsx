import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Eye,
  EyeOff,
  ImagePlus,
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
import {
  ActionMenu,
  AdminBadge,
  AdminButton,
  ConfirmDialog,
  InlineAlert,
  PageHeader,
  SearchBar,
} from '../../../components/admin';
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
  onSoftDeleteTestimonial: (item: CustomerTestimonial, reason: string) => Promise<boolean>;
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
  onSoftDeleteTestimonial,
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
  const [trashTargetItem, setTrashTargetItem] = useState<CustomerTestimonial | null>(null);
  const [isTrashing, setIsTrashing] = useState(false);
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

  const handleConfirmTrash = async (reason: string) => {
    if (!trashTargetItem) return;
    setIsTrashing(true);
    try {
      const ok = await onSoftDeleteTestimonial(trashTargetItem, reason);
      if (ok) {
        if (editingId === trashTargetItem.id) {
          handleCloseDrawer();
        }
        setTrashTargetItem(null);
      }
    } finally {
      setIsTrashing(false);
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
            <div className="w-9 h-9 rounded-full overflow-hidden border border-[var(--admin-border)] bg-[var(--admin-primary-tint)] flex items-center justify-center shrink-0">
              {item.avatarUrl ? (
                <img
                  src={item.avatarUrl}
                  alt={item.customerName}
                  className="w-full h-full object-cover object-top"
                />
              ) : (
                <span className="text-[12px] font-bold text-[var(--admin-primary)]">
                  {getInitials(item.customerName)}
                </span>
              )}
            </div>
            <div className="min-w-0">
              <p className="text-[13px] font-bold text-[var(--admin-primary-dark)] truncate">
                {item.customerName}
              </p>
              <p className="text-[11px] font-nums text-[var(--admin-text-secondary)]">
                ترتيب: #{item.displayOrder + 1}
              </p>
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
                size={14}
                className={
                  sIdx < item.rating
                    ? 'text-[var(--admin-gold)] fill-[var(--admin-gold)]'
                    : 'text-[var(--admin-border-strong)]'
                }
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
          <p
            className="text-[12px] text-[var(--admin-text-primary)] leading-relaxed line-clamp-2"
            title={item.quote}
          >
            {item.quote}
          </p>
        ),
      },
      {
        key: 'status',
        header: 'حالة النشر',
        widthClass: 'w-[160px]',
        sortValue: (row) =>
          row.isVisible && row.consentConfirmed ? 2 : row.consentConfirmed ? 1 : 0,
        renderCell: (item) => {
          const isPublished = item.isVisible && item.consentConfirmed;
          return (
            <div className="flex flex-col items-start gap-1">
              <AdminBadge
                tone={isPublished ? 'success' : 'neutral'}
                icon={isPublished ? CheckCircle2 : EyeOff}
                label={isPublished ? 'ظاهر بالموقع' : 'مخفي'}
              />
              {!item.consentConfirmed && (
                <AdminBadge tone="danger" label="بانتظار الموافقة" />
              )}
            </div>
          );
        },
      },
      {
        key: 'actions',
        header: 'الإجراءات',
        widthClass: 'w-[130px]',
        align: 'left',
        renderCell: (item) => {
          if (!canManageTestimonials) {
            return (
              <span className="text-[12px] text-[var(--admin-text-secondary)]">
                للعرض فقط
              </span>
            );
          }
          const idx = indexMap.get(item.id) ?? 0;
          const isBusy = busyRowId === item.id;
          return (
            <div className="inline-flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
              <AdminButton
                variant="secondary"
                size="sm"
                leadingIcon={Pencil}
                disabled={isBusy}
                onClick={() => handleStartEdit(item)}
              >
                تعديل
              </AdminButton>
              <ActionMenu
                items={[
                  {
                    id: 'toggle-visibility',
                    label: item.isVisible ? 'إخفاء عن الموقع' : 'نشر بالموقع',
                    icon: item.isVisible ? EyeOff : Eye,
                    disabled: isBusy || (!item.isVisible && !item.consentConfirmed),
                    onSelect: () => void handleToggle(item),
                  },
                  {
                    id: 'move-up',
                    label: 'تحريك لأعلى',
                    icon: ArrowUp,
                    disabled: isBusy || idx === 0,
                    onSelect: () => void handleMove(item.id, -1),
                  },
                  {
                    id: 'move-down',
                    label: 'تحريك لأسفل',
                    icon: ArrowDown,
                    disabled: isBusy || idx === testimonials.length - 1,
                    onSelect: () => void handleMove(item.id, 1),
                  },
                  {
                    id: 'trash',
                    label: 'نقل لسلة المحذوفات',
                    icon: Trash2,
                    destructive: true,
                    disabled: isBusy,
                    onSelect: () => setTrashTargetItem(item),
                  },
                ]}
              />
            </div>
          );
        },
      },
    ],
    [canManageTestimonials, indexMap, busyRowId, testimonials.length]
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title="التقييمات"
        subtitle={`المنشور للعامة: ${publishedCount} من ${testimonials.length} تقييم`}
        actions={
          canManageTestimonials && (
            <AdminButton
              variant="primary"
              size="md"
              leadingIcon={Plus}
              onClick={handleOpenCreate}
            >
              إضافة تقييم جديد
            </AdminButton>
          )
        }
      />

      <InlineAlert
        type={publishedCount > 0 ? 'success' : 'info'}
        title={
          publishedCount > 0
            ? `يتم عرض ${publishedCount} تقييمات معتمدة مباشرة في الصفحة الرئيسية`
            : 'تُعرض التقييمات التأسيسية الأربعة في الصفحة الرئيسية لعدم وجود تقييمات منشورة بموافقة العميل حالياً'
        }
        action={
          canManageTestimonials && onSeedStarterTestimonials && testimonials.length === 0 ? (
            <AdminButton
              variant="secondary"
              size="sm"
              leadingIcon={Plus}
              loading={isSeedingStarter}
              onClick={() => {
                if (isSeedingStarter) return;
                setIsSeedingStarter(true);
                void onSeedStarterTestimonials().finally(() => setIsSeedingStarter(false));
              }}
            >
              استيراد التقييمات التأسيسية
            </AdminButton>
          ) : undefined
        }
      />

      {!canManageTestimonials && (
        <InlineAlert
          type="warning"
          title="للعرض فقط"
          message="تقتصر صلاحية إضافة وتعديل وحذف ونشر التقييمات على حساب المدير العام المعتمد."
        />
      )}

      {feedback && (
        <InlineAlert
          type={feedback.type === 'ok' ? 'success' : 'error'}
          title={feedback.text}
        />
      )}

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
            ? 'أضف تقييماً جديداً من الزر أعلاه أو استورد التقييمات التأسيسية للتعديل والإدارة.'
            : 'جرّب تغيير فلتر حالة النشر أو مسح عبارة البحث.'
        }
        defaultPageSize={25}
        densityStorageKey="nashka_admin_testimonials_density_v2"
        toolbar={
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <SearchBar
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder="ابحث باسم العميل أو نص التقييم..."
              ariaLabel="البحث في التقييمات"
              className="sm:max-w-sm"
            />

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
                      'px-3 py-1.5 min-h-[36px] rounded-[var(--admin-radius-btn)] text-[12px] font-semibold border cursor-pointer admin-transition',
                      active
                        ? 'bg-[var(--admin-primary)] text-white border-[var(--admin-primary)]'
                        : 'bg-[var(--admin-surface)] text-[var(--admin-text-primary)] border-[var(--admin-border)] hover:bg-[var(--admin-surface-subtle)]',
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
          const isBusy = busyRowId === item.id;
          return (
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full overflow-hidden border border-[var(--admin-border)] bg-[var(--admin-primary-tint)] flex items-center justify-center shrink-0">
                    {item.avatarUrl ? (
                      <img
                        src={item.avatarUrl}
                        alt={item.customerName}
                        className="w-full h-full object-cover object-top"
                      />
                    ) : (
                      <span className="text-[12px] font-bold text-[var(--admin-primary)]">
                        {getInitials(item.customerName)}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[14px] font-bold text-[var(--admin-primary-dark)] truncate">
                      {item.customerName}
                    </p>
                    <div className="flex items-center gap-0.5 mt-0.5">
                      {Array.from({ length: 5 }, (_, sIdx) => (
                        <Star
                          key={sIdx}
                          size={13}
                          className={
                            sIdx < item.rating
                              ? 'text-[var(--admin-gold)] fill-[var(--admin-gold)]'
                              : 'text-[var(--admin-border-strong)]'
                          }
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <AdminBadge
                  tone={isPublished ? 'success' : 'neutral'}
                  label={isPublished ? 'ظاهر بالموقع' : 'مخفي'}
                />
              </div>

              <p className="text-[12px] text-[var(--admin-text-primary)] leading-relaxed">
                {item.quote}
              </p>

              {canManageTestimonials && (
                <div className="flex items-center gap-2 pt-1">
                  <AdminButton
                    variant="secondary"
                    size="sm"
                    fullWidth
                    leadingIcon={Pencil}
                    disabled={isBusy}
                    onClick={() => handleStartEdit(item)}
                  >
                    تعديل
                  </AdminButton>
                  <ActionMenu
                    items={[
                      {
                        id: 'toggle-m',
                        label: item.isVisible ? 'إخفاء' : 'نشر',
                        icon: item.isVisible ? EyeOff : Eye,
                        disabled: isBusy || (!item.isVisible && !item.consentConfirmed),
                        onSelect: () => void handleToggle(item),
                      },
                      {
                        id: 'trash-m',
                        label: 'نقل لسلة المحذوفات',
                        icon: Trash2,
                        destructive: true,
                        disabled: isBusy,
                        onSelect: () => setTrashTargetItem(item),
                      },
                    ]}
                  />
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
        widthClass="max-w-[540px]"
      >
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          {formError && <InlineAlert type="error" title={formError} />}

          <div>
            <label
              htmlFor="testimonial-customer-name"
              className="block text-[12px] font-bold text-[var(--admin-primary-dark)] mb-1.5"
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
              className="admin-field w-full h-11 px-3.5"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <span className="block text-[12px] font-bold text-[var(--admin-primary-dark)] mb-1.5">
                تقييم النجوم
              </span>
              <div
                role="radiogroup"
                aria-label="اختيار عدد النجوم"
                className="h-11 px-3 rounded-[var(--admin-radius-field)] border border-[var(--admin-border)] bg-[var(--admin-surface)] flex items-center justify-between gap-2"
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
                        className="p-1 rounded hover:bg-[var(--admin-surface-muted)] cursor-pointer"
                      >
                        <Star
                          size={18}
                          className={
                            active
                              ? 'text-[var(--admin-gold)] fill-[var(--admin-gold)]'
                              : 'text-[var(--admin-border-strong)]'
                          }
                        />
                      </button>
                    );
                  })}
                </div>
                <span className="text-[12px] font-bold font-nums text-[var(--admin-text-secondary)]">
                  {formState.rating} / 5
                </span>
              </div>
            </div>

            <div>
              <label
                htmlFor="testimonial-order"
                className="block text-[12px] font-bold text-[var(--admin-primary-dark)] mb-1.5"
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
                className="admin-field w-full h-11 px-3.5 font-nums"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="testimonial-quote"
                className="block text-[12px] font-bold text-[var(--admin-primary-dark)]"
              >
                نص التقييم
              </label>
              <span className="text-[11px] font-nums text-[var(--admin-text-secondary)]">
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
              className="admin-field w-full p-3 leading-relaxed"
            />
          </div>

          <div>
            <span className="block text-[12px] font-bold text-[var(--admin-primary-dark)] mb-2">
              صورة العميل الشخصية (اختياري)
            </span>
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3.5 bg-[var(--admin-surface-muted)] border border-[var(--admin-border)] rounded-[var(--admin-radius-card)] p-3.5">
              <div className="w-12 h-12 rounded-full overflow-hidden border border-[var(--admin-border)] bg-[var(--admin-primary-tint)] flex items-center justify-center shrink-0">
                {formState.avatarUrl ? (
                  <img
                    src={formState.avatarUrl}
                    alt="معاينة صورة العميل"
                    className="w-full h-full object-cover object-top"
                  />
                ) : (
                  <span className="text-[13px] font-bold text-[var(--admin-primary)]">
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
                    className="inline-flex items-center gap-2 h-9 px-3 rounded-[var(--admin-radius-btn)] bg-[var(--admin-surface)] hover:bg-[var(--admin-surface-subtle)] border border-[var(--admin-border)] text-[12px] font-semibold text-[var(--admin-primary)] cursor-pointer"
                  >
                    <ImagePlus size={16} aria-hidden="true" />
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
                      className="inline-flex items-center gap-1 h-9 px-3 rounded-[var(--admin-radius-btn)] text-[12px] font-semibold text-[var(--admin-danger)] hover:bg-[var(--admin-danger-bg)] cursor-pointer"
                    >
                      <X size={14} aria-hidden="true" />
                      <span>إزالة</span>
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
                  className="admin-field w-full h-9 px-3 text-[12px] font-en text-right"
                />
              </div>
            </div>
          </div>

          <div className="space-y-2.5 pt-3 border-t border-[var(--admin-border)]">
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
                className="mt-0.5 w-4 h-4 accent-[var(--admin-primary)] cursor-pointer"
              />
              <span className="text-[13px] font-semibold text-[var(--admin-text-primary)] leading-snug">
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
                className="mt-0.5 w-4 h-4 accent-[var(--admin-primary)] cursor-pointer disabled:cursor-not-allowed"
              />
              <span className="text-[13px] font-semibold text-[var(--admin-text-primary)] leading-snug">
                إظهار التقييم مباشرة في قسم «آراء عملائنا» بالموقع
              </span>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[var(--admin-border)]">
            <AdminButton
              type="submit"
              variant="primary"
              size="md"
              leadingIcon={editingId ? Pencil : Plus}
              loading={isSubmitting}
              disabled={isProcessingPhoto}
            >
              {editingId ? 'حفظ التعديلات' : 'إضافة التقييم'}
            </AdminButton>
            <AdminButton variant="secondary" size="md" onClick={handleCloseDrawer}>
              إلغاء
            </AdminButton>
          </div>
        </form>
      </AdminSlideOverDrawer>

      <ConfirmDialog
        open={Boolean(trashTargetItem)}
        title="نقل التقييم إلى سلة المحذوفات"
        description={
          trashTargetItem
            ? `سيتم إخفاء تقييم «${trashTargetItem.customerName}» عن الموقع العام ونقله إلى سلة المحذوفات.`
            : ''
        }
        confirmLabel="نقل لسلة المحذوفات"
        requireReason
        loading={isTrashing}
        onCancel={() => setTrashTargetItem(null)}
        onConfirm={(reason) => handleConfirmTrash(reason)}
      />
    </div>
  );
}
