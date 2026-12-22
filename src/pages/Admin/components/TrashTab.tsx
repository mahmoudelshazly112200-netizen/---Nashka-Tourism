import React, { useMemo, useState } from 'react';
import { RefreshCw, RotateCcw, Trash2 } from 'lucide-react';
import { AdminTrashItem, TrashRecordType } from '../../../types/admin';
import { formatEgpAmount } from '../../../utils/formatters';
import {
  ActionMenu,
  AdminBadge,
  AdminButton,
  ConfirmDialog,
  InlineAlert,
  SearchBar,
  SectionCard,
  useNotificationCenter,
} from '../../../components/admin';
import { AdminDataTable, AdminTableColumn } from './AdminDataTable';

interface TrashTabProps {
  items: AdminTrashItem[];
  isLoading: boolean;
  errorMessage?: string | null;
  canRestoreTrash: boolean;
  canPermanentPurge: boolean;
  onRefresh: () => void;
  onRestoreItem: (item: AdminTrashItem) => Promise<boolean | { ok: boolean; errorMessage?: string }>;
  onPurgeItem: (item: AdminTrashItem) => Promise<boolean | { ok: boolean; errorMessage?: string }>;
}

type TrashTypeFilter = 'all' | TrashRecordType;

const RECORD_TYPE_LABEL_AR: Record<TrashRecordType, string> = {
  application: 'طلب تأشيرة',
  lead: 'عميل محتمل',
  customer: 'ملف عميل',
  document: 'مستند',
  testimonial: 'تقييم عميل',
};

const FILTER_OPTIONS: { value: TrashTypeFilter; label: string }[] = [
  { value: 'all', label: 'الكل' },
  { value: 'application', label: 'الطلبات' },
  { value: 'lead', label: 'العملاء المحتملون' },
  { value: 'customer', label: 'العملاء' },
  { value: 'document', label: 'المستندات' },
  { value: 'testimonial', label: 'التقييمات' },
];

export function TrashTab({
  items,
  isLoading,
  errorMessage,
  canRestoreTrash,
  canPermanentPurge,
  onRefresh,
  onRestoreItem,
  onPurgeItem,
}: TrashTabProps) {
  const { notify } = useNotificationCenter();
  const [typeFilter, setTypeFilter] = useState<TrashTypeFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [restoreTarget, setRestoreTarget] = useState<AdminTrashItem | null>(null);
  const [restoreError, setRestoreError] = useState<string | null>(null);
  const [purgeTarget, setPurgeTarget] = useState<AdminTrashItem | null>(null);
  const [purgeError, setPurgeError] = useState<string | null>(null);
  const [isMutating, setIsMutating] = useState(false);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (typeFilter !== 'all' && item.recordType !== typeFilter) return false;
      if (!q) return true;
      return (
        item.displayName.toLowerCase().includes(q) ||
        (item.referenceId || '').toLowerCase().includes(q) ||
        item.deleteReason.toLowerCase().includes(q) ||
        item.deletedByEmail.toLowerCase().includes(q)
      );
    });
  }, [items, typeFilter, searchQuery]);

  const columns = useMemo<AdminTableColumn<AdminTrashItem>[]>(
    () => [
      {
        key: 'type',
        header: 'نوع السجل',
        widthClass: 'w-[130px]',
        renderCell: (row) => (
          <AdminBadge tone="warning" label={RECORD_TYPE_LABEL_AR[row.recordType]} />
        ),
      },
      {
        key: 'record',
        header: 'السجل / المرجع',
        widthClass: 'w-[220px]',
        renderCell: (row) => (
          <div className="min-w-0">
            <p className="font-semibold text-[var(--admin-text-primary)] truncate">
              {row.displayName}
            </p>
            <p className="text-[12px] text-[var(--admin-text-secondary)] truncate">
              {row.referenceId ? (
                <span className="font-nums font-bold text-[var(--admin-primary)] ml-1.5">
                  {row.referenceId}
                </span>
              ) : null}
              {row.subtitleAr}
            </p>
          </div>
        ),
      },
      {
        key: 'reason',
        header: 'سبب النقل للمحذوفات',
        widthClass: 'w-[230px]',
        renderCell: (row) => (
          <p className="text-[12px] text-[var(--admin-text-primary)] line-clamp-2">
            {row.deleteReason}
          </p>
        ),
      },
      {
        key: 'actor',
        header: 'بواسطة / التاريخ',
        widthClass: 'w-[185px]',
        sortValue: (row) => row.deletedAtIso,
        renderCell: (row) => (
          <div>
            <p className="text-[12px] font-nums text-[var(--admin-text-primary)] truncate" dir="ltr">
              {row.deletedByEmail}
            </p>
            <p className="text-[11px] font-nums text-[var(--admin-text-secondary)]" dir="ltr">
              {row.deletedAtIso.slice(0, 16).replace('T', ' ')}
            </p>
          </div>
        ),
      },
      {
        key: 'amount',
        header: 'القيمة',
        widthClass: 'w-[110px]',
        renderCell: (row) => (
          <span className="font-nums text-[12px] text-[var(--admin-text-secondary)]">
            {typeof row.amountEgp === 'number' ? formatEgpAmount(row.amountEgp) : '—'}
          </span>
        ),
      },
      {
        key: 'actions',
        header: 'الإجراءات',
        widthClass: 'w-[155px]',
        renderCell: (row) => (
          <div className="flex items-center gap-1.5">
            {canRestoreTrash && (
              <AdminButton
                variant="secondary"
                size="sm"
                leadingIcon={RotateCcw}
                onClick={() => {
                  setRestoreError(null);
                  setRestoreTarget(row);
                }}
              >
                <span>استعادة</span>
              </AdminButton>
            )}
            {canPermanentPurge && (
              <ActionMenu
                label={`خيارات الحذف النهائي — ${row.displayName}`}
                items={[
                  {
                    id: 'purge',
                    label: row.canPurge
                      ? 'حذف نهائي دائم'
                      : row.purgeBlockedReasonAr || 'محمي من الحذف النهائي',
                    icon: Trash2,
                    destructive: true,
                    disabled: !row.canPurge,
                    onSelect: () => {
                      if (row.canPurge) {
                        setPurgeError(null);
                        setPurgeTarget(row);
                      }
                    },
                  },
                ]}
              />
            )}
          </div>
        ),
      },
    ],
    [canRestoreTrash, canPermanentPurge]
  );

  const handleConfirmRestore = async () => {
    if (!restoreTarget) return;
    setIsMutating(true);
    setRestoreError(null);
    try {
      const result = await onRestoreItem(restoreTarget);
      const ok = typeof result === 'boolean' ? result : result.ok;
      if (ok) {
        notify({
          type: 'success',
          title: `تمت استعادة «${restoreTarget.displayName}» بنجاح`,
        });
        setRestoreTarget(null);
        setRestoreError(null);
      } else {
        setRestoreError(
          (typeof result === 'object' && result.errorMessage) ||
            'تعذر استعادة السجل من سلة المحذوفات'
        );
      }
    } finally {
      setIsMutating(false);
    }
  };

  const handleConfirmPurge = async () => {
    if (!purgeTarget) return;
    setIsMutating(true);
    setPurgeError(null);
    try {
      const result = await onPurgeItem(purgeTarget);
      const ok = typeof result === 'boolean' ? result : result.ok;
      if (ok) {
        notify({
          type: 'success',
          title: `تم الحذف النهائي للسجل «${purgeTarget.displayName}»`,
        });
        setPurgeTarget(null);
        setPurgeError(null);
      } else {
        setPurgeError(
          (typeof result === 'object' && result.errorMessage) ||
            'تعذر تنفيذ الحذف النهائي للسجل'
        );
      }
    } finally {
      setIsMutating(false);
    }
  };

  return (
    <div className="space-y-4">
      <SectionCard
        title="سلة المحذوفات والاستعادة"
        subtitle="جميع السجلات المنقولة للمحذوفات تظل قابلة للاستعادة الكاملة مع توثيق السبب والفاعل. الحذف النهائي متاح للمدير العام فقط وعلى السجلات غير المسددة أو الصادرة."
        icon={Trash2}
        actions={
          <AdminButton
            variant="secondary"
            size="sm"
            leadingIcon={RefreshCw}
            loading={isLoading}
            onClick={onRefresh}
          >
            <span>تحديث السلة</span>
          </AdminButton>
        }
        noPadding
      >
        <div className="p-4 space-y-4">
          {!canPermanentPurge && (
            <InlineAlert
              type="info"
              title="صلاحية الاستعادة فقط"
              message="يمكنك استعادة السجلات من سلة المحذوفات؛ يقتصر إجراء الحذف النهائي الدائم على حساب المدير العام فقط."
            />
          )}

          <AdminDataTable
            data={filteredItems}
            columns={columns}
            getRowKey={(row) => row.id}
            isLoading={isLoading}
            errorMessage={errorMessage}
            onRetry={onRefresh}
            loadingText="جاري تحميل سلة المحذوفات..."
            emptyTitle="سلة المحذوفات فارغة"
            emptyDescription="لا توجد طلبات أو عملاء أو مستندات أو تقييمات منقولة إلى سلة المحذوفات حالياً."
            defaultPageSize={25}
            toolbar={
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {FILTER_OPTIONS.map((opt) => {
                    const active = typeFilter === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setTypeFilter(opt.value)}
                        className={[
                          'px-3 py-1.5 rounded-[var(--admin-radius-btn)] text-[12px] font-semibold border cursor-pointer admin-transition',
                          active
                            ? 'bg-[var(--admin-primary)] text-white border-[var(--admin-primary)]'
                            : 'bg-[var(--admin-surface)] text-[var(--admin-text-secondary)] border-[var(--admin-border)] hover:text-[var(--admin-text-primary)]',
                        ].join(' ')}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                <div className="w-full lg:w-80">
                  <SearchBar
                    value={searchQuery}
                    onChange={setSearchQuery}
                    placeholder="ابحث بالاسم، المرجع، أو السبب..."
                    ariaLabel="البحث في سلة المحذوفات"
                  />
                </div>
              </div>
            }
            renderMobileCard={(row) => (
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <AdminBadge tone="warning" label={RECORD_TYPE_LABEL_AR[row.recordType]} />
                    <p className="text-[14px] font-bold text-[var(--admin-text-primary)] mt-1">
                      {row.displayName}
                    </p>
                    <p className="text-[12px] text-[var(--admin-text-secondary)]">
                      {row.referenceId ? `${row.referenceId} · ` : ''}
                      {row.subtitleAr}
                    </p>
                  </div>
                </div>
                <p className="text-[12px] text-[var(--admin-text-primary)] bg-[var(--admin-surface-muted)] p-2 rounded-[var(--admin-radius-btn)] border border-[var(--admin-border)]">
                  السبب: {row.deleteReason}
                </p>
                {!row.canPurge && row.purgeBlockedReasonAr && (
                  <p className="text-[11px] font-semibold text-[var(--admin-warning)]">
                    {row.purgeBlockedReasonAr}
                  </p>
                )}
                <div className="flex items-center gap-2 pt-2 border-t border-[var(--admin-border)]">
                  {canRestoreTrash && (
                    <AdminButton
                      variant="secondary"
                      size="sm"
                      leadingIcon={RotateCcw}
                      onClick={() => setRestoreTarget(row)}
                    >
                      <span>استعادة</span>
                    </AdminButton>
                  )}
                  {canPermanentPurge && (
                    <AdminButton
                      variant="danger"
                      size="sm"
                      leadingIcon={Trash2}
                      disabled={!row.canPurge}
                      onClick={() => row.canPurge && setPurgeTarget(row)}
                    >
                      <span>حذف نهائي</span>
                    </AdminButton>
                  )}
                </div>
              </div>
            )}
          />
        </div>
      </SectionCard>

      {/* Restore Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(restoreTarget)}
        title="استعادة السجل من سلة المحذوفات"
        description={
          restoreTarget
            ? `سيعود السجل «${restoreTarget.displayName}»${
                restoreTarget.referenceId ? ` (${restoreTarget.referenceId})` : ''
              } فوراً إلى قوائم التشغيل النشطة بحالته الأصلية.`
            : ''
        }
        confirmLabel="تأكيد الاستعادة"
        tone="primary"
        loading={isMutating}
        errorMessage={restoreError}
        onConfirm={() => void handleConfirmRestore()}
        onCancel={() => {
          if (!isMutating) {
            setRestoreTarget(null);
            setRestoreError(null);
          }
        }}
      />

      {/* Permanent Purge Confirmation Dialog (Super Admin Only + Phrase Guard) */}
      <ConfirmDialog
        open={Boolean(purgeTarget)}
        title="تحذير: الحذف النهائي الدائم"
        description={
          purgeTarget
            ? `أنت على وشك مسح السجل «${purgeTarget.displayName}»${
                purgeTarget.referenceId ? ` (${purgeTarget.referenceId})` : ''
              } نهائياً من قاعدة البيانات دون أي إمكانية للاسترجاع لاحقاً.`
            : ''
        }
        consequenceNote="يبقى سجل النشاط التاريخي محتفظاً ببيان تنفيذ الحذف النهائي دون الاحتفاظ بمحتوى السجل."
        confirmLabel="تأكيد الحذف النهائي"
        tone="danger"
        confirmPhrase="حذف نهائي"
        confirmPhraseLabel="اكتب عبارة «حذف نهائي» للتأكيد الدائم:"
        loading={isMutating}
        errorMessage={purgeError}
        onConfirm={() => void handleConfirmPurge()}
        onCancel={() => {
          if (!isMutating) {
            setPurgeTarget(null);
            setPurgeError(null);
          }
        }}
      />
    </div>
  );
}
