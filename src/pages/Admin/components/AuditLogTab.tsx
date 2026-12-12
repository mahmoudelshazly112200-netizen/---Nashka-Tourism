import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Info,
  RefreshCw,
  Search,
  ShieldCheck,
} from 'lucide-react';
import {
  AuditActionType,
  AuditLogEntry,
  DataQualityDiagnosticItem,
  DataQualityReport,
} from '../../../types/admin';
import {
  fetchAdminAuditLogs,
  fetchAdminDataDiagnostics,
} from '../../../services/applicationService';
import { Button } from '../../../components/ui/Button';
import { NashkaIconBox } from '../../../components/ui/NashkaIcon';
import { AdminDataTable, AdminTableColumn } from './AdminDataTable';

interface AuditLogTabProps {
  getIdToken: () => Promise<string | null>;
  onOpenApplication: (appId: string) => void;
}

const ACTION_TYPE_LABELS: { value: 'all' | AuditActionType; label: string }[] = [
  { value: 'all', label: 'جميع الإجراءات' },
  { value: 'application_created', label: 'تسجيل طلب جديد' },
  { value: 'status_change', label: 'تحديث حالة الطلب' },
  { value: 'document_review', label: 'فحص المستندات' },
  { value: 'document_viewed', label: 'معاينة مستند' },
  { value: 'note_update', label: 'تحديث بيانات/ملاحظات' },
  { value: 'assignment_update', label: 'تعيين الموظف المسؤول' },
  { value: 'whatsapp_notification', label: 'إشعار واتساب' },
  { value: 'csv_exported', label: 'تصدير CSV' },
  { value: 'staff_role_change', label: 'صلاحيات الفريق' },
  { value: 'testimonial_change', label: 'آراء العملاء' },
  { value: 'diagnostics_run', label: 'فحص جودة البيانات' },
];

const ACTION_LABEL_MAP: Record<AuditActionType, string> = {
  application_created: 'تسجيل طلب',
  status_change: 'تغيير حالة',
  document_review: 'مراجعة مستند',
  document_viewed: 'معاينة مستند',
  note_update: 'ملاحظات/بيانات',
  assignment_update: 'تعيين مسؤول',
  whatsapp_notification: 'واتساب',
  csv_exported: 'تصدير CSV',
  staff_role_change: 'صلاحيات الفريق',
  testimonial_change: 'آراء العملاء',
  diagnostics_run: 'فحص البيانات',
};

function SeverityBadge({ severity }: { severity: DataQualityDiagnosticItem['severity'] }) {
  if (severity === 'critical') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#FEF2F2] border border-[#FECACA] text-[11px] font-bold text-[#991B1B] whitespace-nowrap">
        <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>أولوية قصوى</span>
      </span>
    );
  }
  if (severity === 'warning') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#FFF8EB] border border-[#F3D19B] text-[11px] font-bold text-[#B45309] whitespace-nowrap">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>تنبيه مراجعة</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#EEF1FA] border border-[#DFE5EC] text-[11px] font-bold text-[#2E2F7F] whitespace-nowrap">
      <Info className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>معلومة</span>
    </span>
  );
}

export function AuditLogTab({ getIdToken, onOpenApplication }: AuditLogTabProps) {
  const [report, setReport] = useState<DataQualityReport | null>(null);
  const [isCheckingDiagnostics, setIsCheckingDiagnostics] = useState(false);
  const [diagnosticsError, setDiagnosticsError] = useState('');

  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [isLoadingLogs, setIsLoadingLogs] = useState(true);
  const [logsError, setLogsError] = useState('');
  const [actionFilter, setActionFilter] = useState<'all' | AuditActionType>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const runDiagnostics = useCallback(async () => {
    setIsCheckingDiagnostics(true);
    setDiagnosticsError('');
    try {
      const token = await getIdToken();
      const nextReport = await fetchAdminDataDiagnostics(token);
      setReport(nextReport);
    } catch (err) {
      setDiagnosticsError(
        err instanceof Error ? err.message : 'تعذر تشغيل فحص جودة البيانات من الخادم'
      );
    } finally {
      setIsCheckingDiagnostics(false);
    }
  }, [getIdToken]);

  const loadAuditLogs = useCallback(async () => {
    setIsLoadingLogs(true);
    setLogsError('');
    try {
      const token = await getIdToken();
      const entries = await fetchAdminAuditLogs(token, {
        ...(actionFilter !== 'all' ? { actionType: actionFilter } : {}),
        ...(searchQuery.trim() ? { search: searchQuery.trim() } : {}),
        limit: 200,
      });
      setLogs(entries);
    } catch (err) {
      setLogsError(
        err instanceof Error ? err.message : 'تعذر تحميل سجل النشاط المركزي'
      );
    } finally {
      setIsLoadingLogs(false);
    }
  }, [getIdToken, actionFilter, searchQuery]);

  useEffect(() => {
    void runDiagnostics();
  }, [runDiagnostics]);

  useEffect(() => {
    void loadAuditLogs();
  }, [loadAuditLogs]);

  const logColumns = useMemo<AdminTableColumn<AuditLogEntry>[]>(
    () => [
      {
        key: 'timestamp',
        header: 'الوقت والتاريخ',
        widthClass: 'w-[165px]',
        sortValue: (row) => row.timestampIso,
        renderCell: (row) => (
          <div className="font-nums text-xs text-[#161616]" dir="ltr">
            <span className="font-bold block text-right">
              {row.timestampIso.slice(0, 10)}
            </span>
            <span className="text-[11px] text-[#4B5565] block text-right">
              {row.timestampIso.slice(11, 19)} UTC
            </span>
          </div>
        ),
      },
      {
        key: 'actor',
        header: 'الموظف / الفاعل',
        widthClass: 'w-[205px]',
        sortValue: (row) => row.actorEmail,
        renderCell: (row) => (
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#1B1C54] font-nums truncate" dir="ltr">
              {row.actorEmail}
            </p>
            <p className="text-[11px] text-[#4B5565] truncate">{row.actorRoleAr}</p>
          </div>
        ),
      },
      {
        key: 'action',
        header: 'نوع الإجراء',
        widthClass: 'w-[140px]',
        sortValue: (row) => row.actionType,
        renderCell: (row) => (
          <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#EEF1FA] border border-[#DFE5EC] text-[11px] font-bold text-[#2E2F7F] whitespace-nowrap">
            {ACTION_LABEL_MAP[row.actionType] || row.actionType}
          </span>
        ),
      },
      {
        key: 'reference',
        header: 'المرجع / الهدف',
        widthClass: 'w-[155px]',
        renderCell: (row) => (
          <div className="min-w-0">
            {row.referenceId ? (
              row.targetType === 'application' || row.targetType === 'document' ? (
                <button
                  type="button"
                  onClick={() => onOpenApplication(row.targetId)}
                  className="text-xs font-bold font-nums text-[#2E2F7F] hover:underline cursor-pointer"
                >
                  {row.referenceId}
                </button>
              ) : (
                <span className="text-xs font-bold font-nums text-[#161616]">
                  {row.referenceId}
                </span>
              )
            ) : (
              <span className="text-xs font-nums text-[#4B5565] truncate block" dir="ltr">
                {row.targetId}
              </span>
            )}
          </div>
        ),
      },
      {
        key: 'summary',
        header: 'ملخص العملية والملاحظات',
        widthClass: 'w-[310px]',
        renderCell: (row) => (
          <div className="space-y-0.5">
            <p className="text-xs font-semibold text-[#161616]">{row.summaryAr}</p>
            {row.note && (
              <p className="text-[11px] text-[#4B5565] line-clamp-2">{row.note}</p>
            )}
          </div>
        ),
      },
    ],
    [onOpenApplication]
  );

  return (
    <div className="space-y-6">
      {/* Section A: Non-Destructive Data Quality & Operational Diagnostics */}
      <section className="bg-white rounded-2xl border border-[#DFE5EC] shadow-[var(--shadow-card)] p-4 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DFE5EC] pb-4">
          <div className="flex items-start gap-3">
            <NashkaIconBox icon={ShieldCheck} size="md" tone="goldRing" shape="circle" className="mt-0.5 shrink-0" />
            <div>
              <h1 className="text-lg sm:text-xl font-bold text-[#1B1C54]">
                فحص جودة البيانات والسلامة التشغيلية
              </h1>
              <p className="text-xs sm:text-sm text-[#4B5565] mt-0.5">
                فحص غير مدمر لا يحذف أو يدمج أي سجل، ويكتشف تشابه الأرقام أو التكرار القريب أو نقص الملفات.
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="secondary"
            size="sm"
            leadingIcon={RefreshCw}
            isLoading={isCheckingDiagnostics}
            onClick={() => void runDiagnostics()}
            className="min-h-[40px] self-start sm:self-auto"
          >
            <span>تشغيل الفحص الآن</span>
          </Button>
        </div>

        {diagnosticsError && (
          <div
            role="alert"
            className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3.5 text-xs sm:text-sm font-semibold text-[#991B1B] flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{diagnosticsError}</span>
          </div>
        )}

        {report && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
              <div className="rounded-xl border border-[#DFE5EC] bg-[#F7F8FB] p-3">
                <p className="text-[11px] font-bold text-[#4B5565]">الطلبات المفحوصة</p>
                <p className="text-lg font-bold font-nums text-[#1B1C54] mt-0.5">
                  {report.totalRecordsScanned}
                </p>
              </div>
              <div className="rounded-xl border border-[#DFE5EC] bg-[#F7F8FB] p-3">
                <p className="text-[11px] font-bold text-[#4B5565]">العملاء المحتملون</p>
                <p className="text-lg font-bold font-nums text-[#1B1C54] mt-0.5">
                  {report.totalLeadsScanned}
                </p>
              </div>
              <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2]/60 p-3">
                <p className="text-[11px] font-bold text-[#991B1B]">حالات حرجة</p>
                <p className="text-lg font-bold font-nums text-[#991B1B] mt-0.5">
                  {report.criticalCount}
                </p>
              </div>
              <div className="rounded-xl border border-[#F3D19B] bg-[#FFF8EB]/70 p-3">
                <p className="text-[11px] font-bold text-[#B45309]">تنبيهات مراجعة</p>
                <p className="text-lg font-bold font-nums text-[#B45309] mt-0.5">
                  {report.warningCount}
                </p>
              </div>
              <div className="rounded-xl border border-[#DFE5EC] bg-[#EEF1FA]/60 p-3 col-span-2 lg:col-span-1">
                <p className="text-[11px] font-bold text-[#2E2F7F]">ملاحظات إعلامية</p>
                <p className="text-lg font-bold font-nums text-[#2E2F7F] mt-0.5">
                  {report.infoCount}
                </p>
              </div>
            </div>

            {report.issues.length === 0 ? (
              <div className="rounded-xl border border-[#16A36A]/30 bg-[#E9F8F0]/70 p-4 flex items-center gap-3 text-xs sm:text-sm font-bold text-[#15803D]">
                <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>
                  لم يتم رصد أي تعارضات أو تكرارات أو نواقص ملفات في السجلات الحالية.
                </span>
              </div>
            ) : (
              <div className="divide-y divide-[#EDF1F6] border border-[#DFE5EC] rounded-xl overflow-hidden">
                {report.issues.map((issue) => (
                  <div
                    key={issue.id}
                    className="p-4 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <SeverityBadge severity={issue.severity} />
                        <h3 className="text-sm font-bold text-[#1B1C54]">{issue.titleAr}</h3>
                      </div>
                      <p className="text-xs text-[#4B5565] leading-relaxed">{issue.detailAr}</p>
                      {issue.referenceIds.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                          {issue.referenceIds.map((ref) => (
                            <span
                              key={ref}
                              className="px-2 py-0.5 rounded bg-[#F7F8FB] border border-[#DFE5EC] text-[11px] font-bold font-nums text-[#2E2F7F]"
                            >
                              {ref}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {issue.affectedIds[0] && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => onOpenApplication(issue.affectedIds[0])}
                        className="shrink-0 min-h-[38px]"
                      >
                        <span>فتح الطلب</span>
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Section B: Central Operational Audit Log */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <NashkaIconBox icon={ClipboardList} size="sm" tone="goldRing" shape="circle" />
            <h2 className="text-base sm:text-lg font-bold text-[#1B1C54]">
              سجل النشاط والمراجعة المركزي
            </h2>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            leadingIcon={RefreshCw}
            isLoading={isLoadingLogs}
            onClick={() => void loadAuditLogs()}
          >
            <span>تحديث السجل</span>
          </Button>
        </div>

        {logsError && (
          <div
            role="alert"
            className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3.5 text-xs sm:text-sm font-semibold text-[#991B1B] flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{logsError}</span>
          </div>
        )}

        <AdminDataTable
          data={logs}
          columns={logColumns}
          getRowKey={(row) => row.id}
          isLoading={isLoadingLogs}
          loadingText="جاري تحميل سجل العمليات والتدقيق..."
          emptyTitle="لا توجد أحداث مسجلة مطابقة"
          emptyDescription="تُسجّل هنا جميع إجراءات المراجعة وتحديث الحالات وتعيين المسؤولين وتصدير الملفات."
          defaultPageSize={25}
          densityStorageKey="nashka_admin_audit_density_v1"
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
                  placeholder="ابحث بالبريد، رقم المرجع، أو ملخص العملية..."
                  className="w-full min-h-[40px] pr-9 pl-3 py-1.5 rounded-xl border border-[#DFE5EC] bg-white text-xs sm:text-sm text-[#161616] focus:outline-none focus:border-[#2E2F7F]"
                />
              </div>

              <select
                aria-label="تصفية نوع الإجراء"
                value={actionFilter}
                onChange={(e) => setActionFilter(e.target.value as 'all' | AuditActionType)}
                className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#DFE5EC] bg-white text-xs sm:text-sm font-bold text-[#1B1C54] focus:outline-none focus:border-[#2E2F7F]"
              >
                {ACTION_TYPE_LABELS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          }
          renderMobileCard={(row) => (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#EEF1FA] border border-[#DFE5EC] text-[11px] font-bold text-[#2E2F7F]">
                  {ACTION_LABEL_MAP[row.actionType] || row.actionType}
                </span>
                <span className="text-[11px] font-nums text-[#4B5565]" dir="ltr">
                  {row.timestampIso.slice(0, 16).replace('T', ' ')}
                </span>
              </div>
              <p className="text-xs font-bold text-[#161616]">{row.summaryAr}</p>
              {row.note && <p className="text-[11px] text-[#4B5565]">{row.note}</p>}
              <div className="flex items-center justify-between gap-2 text-[11px] text-[#4B5565] pt-1 border-t border-[#EDF1F6]">
                <span className="font-nums truncate" dir="ltr">
                  {row.actorEmail}
                </span>
                {row.referenceId && (
                  <button
                    type="button"
                    onClick={() =>
                      row.targetType === 'application' || row.targetType === 'document'
                        ? onOpenApplication(row.targetId)
                        : undefined
                    }
                    className="font-bold font-nums text-[#2E2F7F]"
                  >
                    {row.referenceId}
                  </button>
                )}
              </div>
            </div>
          )}
        />
      </section>
    </div>
  );
}
