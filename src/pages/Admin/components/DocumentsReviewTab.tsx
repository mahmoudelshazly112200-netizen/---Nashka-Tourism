import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Eye,
  FileText,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import {
  AdminApplicationRecord,
  AdminDocumentItem,
  DocumentVerificationStatus,
} from '../../../types/admin';
import { formatFileSize } from '../../../utils/formatters';
import { ApplicationStatusBadge, DocumentStatusBadge } from '../../../components/ui/StatusBadge';
import {
  ActionMenu,
  AdminButton,
  ConfirmDialog,
  EmptyState,
  PageHeader,
  SearchBar,
  useNotificationCenter,
} from '../../../components/admin';
import { ActiveInlinePreview, InlineDocumentViewer } from './InlineDocumentViewer';

interface DocumentsReviewTabProps {
  records: AdminApplicationRecord[];
  canReviewDocuments: boolean;
  canSoftDeleteRecords: boolean;
  inlinePreview: ActiveInlinePreview | null;
  previewError?: string | null;
  isOpeningDocKey: string | null;
  onOpenDocumentPreview: (
    appId: string,
    documentId: string,
    docType: 'passport' | 'personal_photo',
    storedFileName: string | undefined,
    labelAr: string,
    fileName: string
  ) => Promise<void>;
  onCloseDocumentPreview: () => void;
  onDocumentReviewUpdate: (
    record: AdminApplicationRecord,
    docId: string,
    verificationStatus: DocumentVerificationStatus,
    replacementReason?: string
  ) => Promise<boolean>;
  onSoftDeleteDocument?: (
    record: AdminApplicationRecord,
    docItem: AdminDocumentItem,
    reason: string
  ) => Promise<boolean>;
}

type DocFilterStatus = 'pending' | 'all' | 'approved' | 'replacement_required';

const DOC_FILTER_TABS: { value: DocFilterStatus; label: string }[] = [
  { value: 'pending', label: 'بانتظار الفحص' },
  { value: 'all', label: 'جميع المستندات' },
  { value: 'approved', label: 'معتمد' },
  { value: 'replacement_required', label: 'يلزم الاستبدال' },
];

const PRESET_REPLACEMENT_REASONS = [
  'صورة غير واضحة',
  'الجواز منتهي أو مقصوص',
  'الخلفية ليست بيضاء',
  'صورة قديمة',
];

interface QueueEntry {
  app: AdminApplicationRecord;
  docItem: AdminDocumentItem;
}

export function DocumentsReviewTab({
  records,
  canReviewDocuments,
  canSoftDeleteRecords,
  inlinePreview,
  previewError = null,
  isOpeningDocKey,
  onOpenDocumentPreview,
  onCloseDocumentPreview,
  onDocumentReviewUpdate,
  onSoftDeleteDocument,
}: DocumentsReviewTabProps) {
  const { notify } = useNotificationCenter();
  const [docStatusFilter, setDocStatusFilter] = useState<DocFilterStatus>('pending');
  const [docSearchQuery, setDocSearchQuery] = useState('');
  const [selectedQueueKey, setSelectedQueueKey] = useState<string | null>(null);
  const [showReplaceForm, setShowReplaceForm] = useState(false);
  const [replaceReason, setReplaceReason] = useState('');
  const [replaceError, setReplaceError] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);
  const [trashConfirmEntry, setTrashConfirmEntry] = useState<QueueEntry | null>(null);
  const [isTrashingDoc, setIsTrashingDoc] = useState(false);

  const flatQueue = useMemo<QueueEntry[]>(() => {
    const q = docSearchQuery.trim().toLowerCase();
    const list: QueueEntry[] = [];
    for (const app of records) {
      if (app.softDelete) continue;
      if (
        q &&
        !app.referenceId.toLowerCase().includes(q) &&
        !app.fullName.toLowerCase().includes(q)
      ) {
        continue;
      }
      for (const docItem of app.documents) {
        if (docItem.softDelete) continue;
        if (docStatusFilter === 'all' || docItem.verificationStatus === docStatusFilter) {
          list.push({ app, docItem });
        }
      }
    }
    return list;
  }, [records, docSearchQuery, docStatusFilter]);

  const activeEntry = useMemo<QueueEntry | null>(() => {
    if (inlinePreview) {
      const fromPreview = flatQueue.find(
        (e) => e.app.id === inlinePreview.applicationId && e.docItem.id === inlinePreview.documentId
      );
      if (fromPreview) return fromPreview;
      const fallbackApp = records.find((r) => !r.softDelete && r.id === inlinePreview.applicationId);
      const fallbackDoc = fallbackApp?.documents.find(
        (d) => !d.softDelete && d.id === inlinePreview.documentId
      );
      if (fallbackApp && fallbackDoc) return { app: fallbackApp, docItem: fallbackDoc };
    }
    if (selectedQueueKey) {
      const fromKey = flatQueue.find((e) => `${e.app.id}::${e.docItem.id}` === selectedQueueKey);
      if (fromKey) return fromKey;
    }
    return flatQueue[0] || null;
  }, [flatQueue, inlinePreview, records, selectedQueueKey]);

  const activeIndex = useMemo(() => {
    if (!activeEntry) return -1;
    return flatQueue.findIndex(
      (e) => e.app.id === activeEntry.app.id && e.docItem.id === activeEntry.docItem.id
    );
  }, [flatQueue, activeEntry]);

  const isPreviewLoadedForActive = Boolean(
    activeEntry &&
      inlinePreview &&
      inlinePreview.applicationId === activeEntry.app.id &&
      inlinePreview.documentId === activeEntry.docItem.id &&
      !previewError &&
      !isOpeningDocKey
  );

  const openEntry = async (entry: QueueEntry) => {
    setSelectedQueueKey(`${entry.app.id}::${entry.docItem.id}`);
    setShowReplaceForm(false);
    setReplaceReason(entry.docItem.replacementReason || '');
    setReplaceError('');
    await onOpenDocumentPreview(
      entry.app.id,
      entry.docItem.id,
      entry.docItem.type,
      entry.docItem.storedFileName,
      entry.docItem.labelAr,
      entry.docItem.fileName
    );
  };

  const handleApprove = async (advanceToNext: boolean) => {
    if (!activeEntry || !canReviewDocuments || !isPreviewLoadedForActive) return;
    setIsUpdating(true);
    setReplaceError('');
    try {
      const ok = await onDocumentReviewUpdate(
        activeEntry.app,
        activeEntry.docItem.id,
        DocumentVerificationStatus.APPROVED
      );
      if (ok) {
        notify({
          type: 'success',
          title: 'تم اعتماد المستند',
          message: `${activeEntry.docItem.labelAr} — ${activeEntry.app.referenceId}`,
        });
        if (advanceToNext) {
          const nextEntry =
            flatQueue[activeIndex + 1] ||
            flatQueue.find(
              (e) =>
                e.docItem.id !== activeEntry.docItem.id &&
                e.docItem.verificationStatus === DocumentVerificationStatus.PENDING
            );
          if (nextEntry) {
            await openEntry(nextEntry);
          }
        }
      }
    } finally {
      setIsUpdating(false);
    }
  };

  const handleRequestReplacement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeEntry || !canReviewDocuments) return;
    const clean = replaceReason.trim();
    if (clean.length < 4) {
      setReplaceError('يرجى إدخال سبب طلب الاستبدال (4 أحرف على الأقل)');
      return;
    }
    setReplaceError('');
    setIsUpdating(true);
    try {
      const ok = await onDocumentReviewUpdate(
        activeEntry.app,
        activeEntry.docItem.id,
        DocumentVerificationStatus.REPLACEMENT_REQUIRED,
        clean
      );
      if (ok) {
        setReplaceReason('');
        setShowReplaceForm(false);
        notify({
          type: 'warning',
          title: 'تم إرسال طلب استبدال المستند',
          message: `${activeEntry.docItem.labelAr} — ${activeEntry.app.referenceId}`,
        });
      }
    } finally {
      setIsUpdating(false);
    }
  };

  const handleConfirmTrashDoc = async (reason: string) => {
    if (!trashConfirmEntry || !onSoftDeleteDocument) return;
    setIsTrashingDoc(true);
    try {
      const ok = await onSoftDeleteDocument(
        trashConfirmEntry.app,
        trashConfirmEntry.docItem,
        reason
      );
      if (ok) {
        onCloseDocumentPreview();
        setTrashConfirmEntry(null);
      }
    } finally {
      setIsTrashingDoc(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="مركز مراجعة المستندات"
        subtitle="فحص الجوازات والصور الشخصية مع التكبير والتدوير وقرارات الاعتماد الفوري."
      />

      {/* Top Filter & Search Strip */}
      <div className="admin-card p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <SearchBar
          value={docSearchQuery}
          onChange={setDocSearchQuery}
          placeholder="ابحث برقم الطلب أو اسم المتقدم..."
          ariaLabel="البحث في المستندات"
        />

        <div className="flex flex-wrap items-center gap-1.5">
          {DOC_FILTER_TABS.map((tab) => {
            const active = docStatusFilter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setDocStatusFilter(tab.value)}
                className={[
                  'min-h-[36px] px-3 rounded-[var(--admin-radius-btn)] text-[12px] font-semibold border admin-transition cursor-pointer',
                  active
                    ? 'bg-[var(--admin-primary)] text-white border-[var(--admin-primary)]'
                    : 'bg-[var(--admin-surface-muted)] text-[var(--admin-text-primary)] border-[var(--admin-border)] hover:border-[var(--admin-primary)]/40',
                ].join(' ')}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* §27: True 3-Pane Desktop Split (23% Queue / 52% Preview / 25% Decision) */}
      <div className="grid grid-cols-1 lg:grid-cols-[23fr_52fr_25fr] gap-4 items-start">
        {/* Pane 1 (23%): Queue List */}
        <aside className="admin-card overflow-hidden flex flex-col max-h-[680px]">
          <header className="px-4 py-3 bg-[var(--admin-surface-muted)] border-b border-[var(--admin-border)] flex items-center justify-between gap-2">
            <span className="text-[13px] font-bold text-[var(--admin-primary-dark)]">
              قائمة المراجعة
            </span>
            <span className="text-[12px] font-bold font-nums text-[var(--admin-primary)]">
              {flatQueue.length} مستند
            </span>
          </header>

          {flatQueue.length === 0 ? (
            <EmptyState
              icon={CheckCircle2}
              title="لا توجد مستندات مطابقة"
              description="غيّر عامل التصفية لاستعراض باقي المستندات."
            />
          ) : (
            <div className="divide-y divide-[var(--admin-border)] overflow-y-auto">
              {flatQueue.map((entry) => {
                const { app, docItem } = entry;
                const isActive =
                  activeEntry?.app.id === app.id && activeEntry?.docItem.id === docItem.id;
                const approvedInOrder = app.documents.filter(
                  (d) => !d.softDelete && d.verificationStatus === DocumentVerificationStatus.APPROVED
                ).length;

                return (
                  <button
                    key={`${app.id}::${docItem.id}`}
                    type="button"
                    onClick={() => void openEntry(entry)}
                    className={[
                      'w-full text-right p-3.5 admin-transition cursor-pointer space-y-1.5 block',
                      isActive
                        ? 'bg-[var(--admin-primary-tint)] border-r-2 border-r-[var(--admin-primary)]'
                        : 'hover:bg-[var(--admin-surface-muted)]',
                    ].join(' ')}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13px] font-bold text-[var(--admin-primary-dark)] truncate">
                        {app.fullName}
                      </span>
                      <span className="text-[12px] font-bold font-nums text-[var(--admin-text-secondary)] shrink-0">
                        {approvedInOrder}/{app.documents.filter((d) => !d.softDelete).length}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12px] font-semibold text-[var(--admin-primary)] flex items-center gap-1">
                        <FileText size={13} aria-hidden="true" />
                        <span>{docItem.labelAr}</span>
                      </span>
                      <DocumentStatusBadge status={docItem.verificationStatus} />
                    </div>
                    <p className="text-[12px] font-nums text-[var(--admin-text-secondary)] text-right" dir="ltr">
                      {app.referenceId}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </aside>

        {/* Pane 2 (52%): Central Preview Stage */}
        <section>
          <InlineDocumentViewer
            preview={inlinePreview}
            application={activeEntry?.app || null}
            documentItem={activeEntry?.docItem || null}
            isLoadingPreview={Boolean(isOpeningDocKey)}
            previewError={previewError}
            onRetryPreview={activeEntry ? () => void openEntry(activeEntry) : undefined}
            canReviewDocuments={canReviewDocuments}
            hideDecisionControls
            hasPrevDoc={activeIndex > 0}
            hasNextDoc={activeIndex >= 0 && activeIndex < flatQueue.length - 1}
            onPrevDoc={
              activeIndex > 0 ? () => void openEntry(flatQueue[activeIndex - 1]) : undefined
            }
            onNextDoc={
              activeIndex >= 0 && activeIndex < flatQueue.length - 1
                ? () => void openEntry(flatQueue[activeIndex + 1])
                : undefined
            }
            onClosePreview={onCloseDocumentPreview}
            onUpdateDocumentStatus={onDocumentReviewUpdate}
          />
          {activeEntry &&
            (!inlinePreview || inlinePreview.documentId !== activeEntry.docItem.id) &&
            !isOpeningDocKey &&
            !previewError && (
              <div className="mt-3 flex justify-center">
                <AdminButton
                  variant="primary"
                  size="md"
                  leadingIcon={Eye}
                  onClick={() => void openEntry(activeEntry)}
                >
                  تحميل ومعاينة {activeEntry.docItem.labelAr}
                </AdminButton>
              </div>
            )}
        </section>

        {/* Pane 3 (25%): Metadata & Guarded Decision Controls */}
        <aside className="admin-card p-4 space-y-4">
          {!activeEntry ? (
            <EmptyState
              icon={FileText}
              title="لم يُحدد مستند"
              description="اختر مستنداً من القائمة لعرض بيانات المتقدم واتخاذ القرار."
            />
          ) : (
            <>
              <div className="space-y-2 pb-3 border-b border-[var(--admin-border)]">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-[13px] font-bold text-[var(--admin-primary-dark)]">
                    <User size={16} className="text-[var(--admin-primary)]" aria-hidden="true" />
                    <span>بيانات مقدم الطلب</span>
                  </div>
                  {canSoftDeleteRecords && onSoftDeleteDocument && (
                    <ActionMenu
                      items={[
                        {
                          id: 'trash-doc',
                          label: 'نقل لسلة المحذوفات',
                          icon: Trash2,
                          destructive: true,
                          onSelect: () => setTrashConfirmEntry(activeEntry),
                        },
                      ]}
                    />
                  )}
                </div>
                <p className="text-[14px] font-bold text-[var(--admin-text-primary)]">
                  {activeEntry.app.fullName}
                </p>
                <div className="flex items-center justify-between gap-2 text-[12px]">
                  <span className="font-nums font-bold text-[var(--admin-gold-text)]" dir="ltr">
                    {activeEntry.app.referenceId}
                  </span>
                  <ApplicationStatusBadge status={activeEntry.app.status} />
                </div>
                <div className="text-[12px] text-[var(--admin-text-secondary)] space-y-1 pt-1">
                  <p>
                    السفر:{' '}
                    <span className="font-nums text-[var(--admin-text-primary)]" dir="ltr">
                      {activeEntry.app.expectedTravelDate}
                    </span>
                  </p>
                  <p>
                    الهاتف:{' '}
                    <span className="font-nums text-[var(--admin-text-primary)]" dir="ltr">
                      {activeEntry.app.phoneNumber}
                    </span>
                  </p>
                  <p>
                    حجم الملف:{' '}
                    <span className="font-nums text-[var(--admin-text-primary)]">
                      {formatFileSize(activeEntry.docItem.fileSizeBytes)}
                    </span>
                  </p>
                </div>
              </div>

              {canReviewDocuments ? (
                <div className="space-y-2.5">
                  {!isPreviewLoadedForActive && (
                    <p className="text-[12px] font-semibold text-[var(--admin-warning)] bg-[var(--admin-warning-bg)] border border-[var(--admin-warning-border)] rounded-[var(--admin-radius-btn)] p-2.5">
                      يجب فتح معاينة المستند بنجاح قبل تفعيل زر الاعتماد.
                    </p>
                  )}

                  <AdminButton
                    variant="primary"
                    size="md"
                    fullWidth
                    leadingIcon={Check}
                    loading={isUpdating}
                    disabled={!isPreviewLoadedForActive || isUpdating}
                    onClick={() => void handleApprove(false)}
                  >
                    اعتماد المستند
                  </AdminButton>

                  <AdminButton
                    variant="secondary"
                    size="sm"
                    fullWidth
                    leadingIcon={Sparkles}
                    loading={isUpdating}
                    disabled={!isPreviewLoadedForActive || isUpdating}
                    onClick={() => void handleApprove(true)}
                  >
                    اعتماد والانتقال للتالي
                  </AdminButton>

                  <div className="pt-2 border-t border-[var(--admin-border)] space-y-2.5">
                    {!showReplaceForm ? (
                      <AdminButton
                        variant="danger"
                        size="sm"
                        fullWidth
                        disabled={isUpdating}
                        onClick={() => {
                          setReplaceError('');
                          setShowReplaceForm(true);
                        }}
                      >
                        طلب استبدال
                      </AdminButton>
                    ) : (
                      <form
                        onSubmit={(e) => void handleRequestReplacement(e)}
                        className="p-3 rounded-[var(--admin-radius-card)] bg-[var(--admin-danger-bg)] border border-[var(--admin-danger-border)] space-y-2.5"
                      >
                        <label
                          htmlFor="pane-replace-reason"
                          className="block text-[12px] font-bold text-[var(--admin-danger)]"
                        >
                          سبب طلب الاستبدال
                        </label>
                        <div className="flex flex-wrap gap-1">
                          {PRESET_REPLACEMENT_REASONS.map((preset) => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => {
                                setReplaceReason(preset);
                                setReplaceError('');
                              }}
                              className="px-2 py-1 rounded-[var(--admin-radius-btn)] bg-[var(--admin-surface)] border border-[var(--admin-danger-border)] text-[11px] font-semibold text-[var(--admin-danger)] cursor-pointer"
                            >
                              {preset}
                            </button>
                          ))}
                        </div>
                        <textarea
                          id="pane-replace-reason"
                          rows={3}
                          maxLength={300}
                          value={replaceReason}
                          onChange={(e) => {
                            setReplaceReason(e.target.value);
                            setReplaceError('');
                          }}
                          placeholder="اكتب السبب الواضح لإعادة رفع المستند..."
                          className="admin-field w-full p-2.5 text-[13px]"
                        />
                        {replaceError && (
                          <p className="text-[12px] font-semibold text-[var(--admin-danger)]">
                            {replaceError}
                          </p>
                        )}
                        <div className="flex items-center gap-2">
                          <AdminButton
                            type="submit"
                            variant="danger"
                            size="sm"
                            fullWidth
                            loading={isUpdating}
                          >
                            تأكيد الاستبدال
                          </AdminButton>
                          <AdminButton
                            variant="secondary"
                            size="sm"
                            onClick={() => setShowReplaceForm(false)}
                          >
                            إلغاء
                          </AdminButton>
                        </div>
                      </form>
                    )}
                  </div>
                </div>
              ) : (
                <p className="text-[12px] text-[var(--admin-text-secondary)] leading-relaxed">
                  صلاحياتك الحالية تتيح المعاينة فقط؛ اعتماد المستندات متاح لمراجع المستندات ومدير
                  العمليات.
                </p>
              )}
            </>
          )}
        </aside>
      </div>

      <ConfirmDialog
        open={Boolean(trashConfirmEntry)}
        title="نقل المستند إلى سلة المحذوفات"
        description={
          trashConfirmEntry
            ? `سيتم إخفاء مستند «${trashConfirmEntry.docItem.labelAr}» للطلب ${trashConfirmEntry.app.referenceId} ونقله إلى سلة المحذوفات مع إمكانية استعادته لاحقاً.`
            : ''
        }
        confirmLabel="نقل لسلة المحذوفات"
        requireReason
        loading={isTrashingDoc}
        onCancel={() => setTrashConfirmEntry(null)}
        onConfirm={(reason) => handleConfirmTrashDoc(reason)}
      />
    </div>
  );
}
