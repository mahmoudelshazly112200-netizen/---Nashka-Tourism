import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Eye,
  FileText,
  Search,
  Sparkles,
  User,
} from 'lucide-react';
import {
  AdminApplicationRecord,
  AdminDocumentItem,
  DocumentVerificationStatus,
} from '../../../types/admin';
import { formatFileSize } from '../../../utils/formatters';
import { ApplicationStatusBadge, DocumentStatusBadge } from '../../../components/ui/StatusBadge';
import { Button } from '../../../components/ui/Button';
import { NashkaIcon, NashkaIconBox } from '../../../components/ui/NashkaIcon';
import { ActiveInlinePreview, InlineDocumentViewer } from './InlineDocumentViewer';

interface DocumentsReviewTabProps {
  records: AdminApplicationRecord[];
  canReviewDocuments: boolean;
  inlinePreview: ActiveInlinePreview | null;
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
  inlinePreview,
  isOpeningDocKey,
  onOpenDocumentPreview,
  onCloseDocumentPreview,
  onDocumentReviewUpdate,
}: DocumentsReviewTabProps) {
  const [docStatusFilter, setDocStatusFilter] = useState<DocFilterStatus>('pending');
  const [docSearchQuery, setDocSearchQuery] = useState('');
  const [selectedQueueKey, setSelectedQueueKey] = useState<string | null>(null);
  const [replaceReason, setReplaceReason] = useState('');
  const [replaceError, setReplaceError] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);

  const flatQueue = useMemo<QueueEntry[]>(() => {
    const q = docSearchQuery.trim().toLowerCase();
    const list: QueueEntry[] = [];
    for (const app of records) {
      if (
        q &&
        !app.referenceId.toLowerCase().includes(q) &&
        !app.fullName.toLowerCase().includes(q)
      ) {
        continue;
      }
      for (const docItem of app.documents) {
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
      const fallbackApp = records.find((r) => r.id === inlinePreview.applicationId);
      const fallbackDoc = fallbackApp?.documents.find((d) => d.id === inlinePreview.documentId);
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

  const openEntry = async (entry: QueueEntry) => {
    setSelectedQueueKey(`${entry.app.id}::${entry.docItem.id}`);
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
    if (!activeEntry || !canReviewDocuments) return;
    setIsUpdating(true);
    setReplaceError('');
    try {
      const ok = await onDocumentReviewUpdate(
        activeEntry.app,
        activeEntry.docItem.id,
        DocumentVerificationStatus.APPROVED
      );
      if (ok && advanceToNext) {
        const nextEntry = flatQueue[activeIndex + 1] || flatQueue.find(
          (e) => e.docItem.id !== activeEntry.docItem.id && e.docItem.verificationStatus === DocumentVerificationStatus.PENDING
        );
        if (nextEntry) {
          await openEntry(nextEntry);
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
      }
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Compact Filter Bar */}
      <div className="bg-white rounded-2xl border border-[#DFE5EC] shadow-[var(--shadow-card)] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <NashkaIconBox icon={FileText} size="md" tone="goldRing" shape="circle" />
          <div>
            <h1 className="text-lg font-bold text-[#1B1C54]">
              مركز مراجعة المستندات (اللوحة الثلاثية)
            </h1>
            <p className="text-xs text-[#4B5565] mt-0.5">
              قائمة انتظار الفحص، عارض المستند بالتكبير والتدوير، وقرارات الاعتماد السريع في شاشة واحدة
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <NashkaIcon
              icon={Search}
              size="sm"
              tone="muted"
              className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
            />
            <input
              type="search"
              value={docSearchQuery}
              onChange={(e) => setDocSearchQuery(e.target.value)}
              placeholder="بحث برقم الطلب أو الاسم..."
              aria-label="البحث في المستندات"
              className="w-56 min-h-[38px] pr-9 pl-3 rounded-xl border border-[#DFE5EC] text-xs text-[#161616] focus:outline-none focus:border-[#2E2F7F]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {DOC_FILTER_TABS.map((tab) => {
              const active = docStatusFilter === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => setDocStatusFilter(tab.value)}
                  className={[
                    'min-h-[36px] px-3 rounded-xl text-xs font-bold border transition-colors cursor-pointer',
                    active
                      ? 'bg-[#2E2F7F] text-white border-[#2E2F7F]'
                      : 'bg-[#F7F8FB] text-[#334155] border-[#DFE5EC] hover:border-[#2E2F7F]/40',
                  ].join(' ')}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* TRUE 3-PANE DESKTOP WORKSPACE (25% Queue / 50% Viewer / 25% Decision & Metadata) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* PANE 1 (25% -> col-span-3): Document Queue */}
        <aside className="lg:col-span-3 bg-white rounded-2xl border border-[#DFE5EC] shadow-[var(--shadow-card)] overflow-hidden flex flex-col max-h-[680px]">
          <header className="px-4 py-3 bg-[#F7F8FB] border-b border-[#DFE5EC] flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#1B1C54]">قائمة المراجعة</span>
            <span className="text-xs font-bold font-nums text-[#2E2F7F]">
              {flatQueue.length} مستند
            </span>
          </header>

          {flatQueue.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#4B5565] space-y-1.5">
              <CheckCircle2 className="w-6 h-6 text-[#15803D] mx-auto" />
              <p className="font-bold text-[#1B1C54]">لا توجد مستندات مطابقة</p>
              <p>غيّر عامل التصفية لاستعراض باقي المستندات.</p>
            </div>
          ) : (
            <div className="divide-y divide-[#EDF1F6] overflow-y-auto">
              {flatQueue.map((entry) => {
                const { app, docItem } = entry;
                const isActive =
                  activeEntry?.app.id === app.id && activeEntry?.docItem.id === docItem.id;
                const approvedInOrder = app.documents.filter(
                  (d) => d.verificationStatus === DocumentVerificationStatus.APPROVED
                ).length;

                return (
                  <button
                    key={`${app.id}::${docItem.id}`}
                    type="button"
                    onClick={() => void openEntry(entry)}
                    className={[
                      'w-full text-right p-3.5 transition-colors cursor-pointer space-y-1.5 block',
                      isActive ? 'bg-[#EEF1FA] ring-1 ring-inset ring-[#C9A13B]' : 'hover:bg-[#F7F8FB]',
                    ].join(' ')}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#1B1C54] truncate">
                        {app.fullName}
                      </span>
                      <span className="text-[11px] font-bold font-nums text-[#4B5565] shrink-0">
                        {approvedInOrder}/{app.documents.length}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-[#2E2F7F] flex items-center gap-1">
                        <FileText className="w-3 h-3 shrink-0" />
                        <span>{docItem.labelAr}</span>
                      </span>
                      <DocumentStatusBadge status={docItem.verificationStatus} />
                    </div>
                    <p className="text-[11px] font-nums text-[#4B5565] text-right" dir="ltr">
                      {app.referenceId}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </aside>

        {/* PANE 2 (50% -> col-span-6): Center Document Viewer Stage */}
        <section className="lg:col-span-6">
          <InlineDocumentViewer
            preview={inlinePreview}
            application={activeEntry?.app || null}
            documentItem={activeEntry?.docItem || null}
            isLoadingPreview={Boolean(isOpeningDocKey)}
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
            !isOpeningDocKey && (
              <div className="mt-3 flex justify-center">
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  leadingIcon={Eye}
                  onClick={() => void openEntry(activeEntry)}
                >
                  تحميل ومعاينة {activeEntry.docItem.labelAr}
                </Button>
              </div>
            )}
        </section>

        {/* PANE 3 (25% -> col-span-3): Applicant Metadata & Decision Actions */}
        <aside className="lg:col-span-3 bg-white rounded-2xl border border-[#DFE5EC] shadow-[var(--shadow-card)] p-4 space-y-4">
          {!activeEntry ? (
            <p className="text-xs text-[#4B5565] text-center py-6">
              اختر مستنداً من القائمة لعرض بيانات المتقدم واتخاذ القرار.
            </p>
          ) : (
            <>
              <div className="space-y-2 pb-3 border-b border-[#EDF1F6]">
                <div className="flex items-center gap-2.5 text-xs font-bold text-[#1B1C54]">
                  <NashkaIconBox icon={User} size="sm" tone="goldRing" shape="circle" />
                  <span>بيانات مقدم الطلب</span>
                </div>
                <p className="text-sm font-bold text-[#161616]">{activeEntry.app.fullName}</p>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-nums font-bold text-[#88681C]" dir="ltr">
                    {activeEntry.app.referenceId}
                  </span>
                  <ApplicationStatusBadge status={activeEntry.app.status} />
                </div>
                <div className="text-xs text-[#4B5565] space-y-1 pt-1">
                  <p>
                    السفر:{' '}
                    <span className="font-nums text-[#161616]" dir="ltr">
                      {activeEntry.app.expectedTravelDate}
                    </span>
                  </p>
                  <p>
                    الهاتف:{' '}
                    <span className="font-nums text-[#161616]" dir="ltr">
                      {activeEntry.app.phoneNumber}
                    </span>
                  </p>
                  <p>
                    حجم الملف:{' '}
                    <span className="font-nums text-[#161616]">
                      {formatFileSize(activeEntry.docItem.fileSizeBytes)}
                    </span>
                  </p>
                </div>
              </div>

              {canReviewDocuments ? (
                <div className="space-y-3">
                  <Button
                    type="button"
                    variant="primary"
                    size="md"
                    fullWidth
                    leadingIcon={Check}
                    isLoading={isUpdating}
                    onClick={() => void handleApprove(false)}
                    className="min-h-[42px]"
                  >
                    اعتماد المستند
                  </Button>

                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    fullWidth
                    leadingIcon={Sparkles}
                    isLoading={isUpdating}
                    onClick={() => void handleApprove(true)}
                  >
                    اعتماد والانتقال للتالي
                  </Button>

                  <form
                    onSubmit={(e) => void handleRequestReplacement(e)}
                    className="pt-3 border-t border-[#EDF1F6] space-y-2.5"
                  >
                    <label
                      htmlFor="pane-replace-reason"
                      className="block text-xs font-bold text-[#991B1B]"
                    >
                      طلب استبدال المستند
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
                          className="px-2 py-1 rounded-md bg-[#FEF2F2] border border-[#FECACA] text-[11px] font-bold text-[#991B1B] hover:bg-[#FEE2E2] cursor-pointer"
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
                      className="w-full p-2.5 rounded-xl border border-[#FECACA] bg-white text-xs text-[#161616] focus:outline-none focus:border-[#991B1B]"
                    />
                    {replaceError && (
                      <p className="text-[11px] font-bold text-[#991B1B]">{replaceError}</p>
                    )}
                    <Button
                      type="submit"
                      variant="destructive"
                      size="sm"
                      fullWidth
                      isLoading={isUpdating}
                    >
                      تأكيد طلب الاستبدال
                    </Button>
                  </form>
                </div>
              ) : (
                <p className="text-xs text-[#4B5565] leading-relaxed">
                  صلاحياتك الحالية تتيح المعاينة فقط؛ اعتماد المستندات متاح لمراجع المستندات ومدير
                  العمليات.
                </p>
              )}
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
