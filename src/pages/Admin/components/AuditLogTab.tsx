import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ClipboardList, RefreshCw } from 'lucide-react';
import { AuditActionType, AuditLogEntry } from '../../../types/admin';
import { fetchAdminAuditLogs } from '../../../services/applicationService';
import {
  AdminBadge,
  AdminButton,
  SearchBar,
  SectionCard,
} from '../../../components/admin';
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
  { value: 'staff_revoked', label: 'سحب صلاحية موظف' },
  { value: 'testimonial_change', label: 'آراء العملاء' },
  { value: 'diagnostics_run', label: 'فحص جودة البيانات' },
  { value: 'soft_delete', label: 'نقل لسلة المحذوفات' },
  { value: 'restore_record', label: 'استعادة من المحذوفات' },
  { value: 'permanent_purge', label: 'حذف نهائي دائم' },
  { value: 'bulk_action', label: 'إجراء جماعي' },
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
  staff_revoked: 'سحب صلاحية',
  testimonial_change: 'آراء العملاء',
  diagnostics_run: 'فحص البيانات',
  soft_delete: 'نقل للمحذوفات',
  restore_record: 'استعادة سجل',
  permanent_purge: 'حذف نهائي',
  bulk_action: 'إجراء جماعي',
};

export function AuditLogTab({ getIdToken, onOpenApplication }: AuditLogTabProps) {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [isLoadingLogs, setIsLoadingLogs] = useState(true);
  const [logsError, setLogsError] = useState('');
  const [actionFilter, setActionFilter] = useState<'all' | AuditActionType>('all');
  const [searchQuery, setSearchQuery] = useState('');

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
          <div className="font-nums text-[12px] text-[var(--admin-text-primary)]" dir="ltr">
            <span className="font-bold block text-right">
              {row.timestampIso.slice(0, 10)}
            </span>
            <span className="text-[11px] text-[var(--admin-text-secondary)] block text-right">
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
            <p
              className="text-[12px] font-semibold text-[var(--admin-primary-dark)] font-nums truncate"
              dir="ltr"
            >
              {row.actorEmail}
            </p>
            <p className="text-[11px] text-[var(--admin-text-secondary)] truncate">
              {row.actorRoleAr}
            </p>
          </div>
        ),
      },
      {
        key: 'action',
        header: 'نوع الإجراء',
        widthClass: 'w-[140px]',
        sortValue: (row) => row.actionType,
        renderCell: (row) => (
          <AdminBadge
            tone={
              row.actionType === 'permanent_purge' || row.actionType === 'staff_revoked'
                ? 'danger'
                : row.actionType === 'soft_delete'
                ? 'warning'
                : row.actionType === 'restore_record'
                ? 'success'
                : 'primary'
            }
            label={ACTION_LABEL_MAP[row.actionType] || row.actionType}
          />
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
                  onClick={() =>
                    onOpenApplication(
                      row.targetType === 'document'
                        ? row.referenceId || row.targetId
                        : row.targetId
                    )
                  }
                  className="text-[12px] font-bold font-nums text-[var(--admin-primary)] hover:underline cursor-pointer"
                >
                  {row.referenceId}
                </button>
              ) : (
                <span className="text-[12px] font-bold font-nums text-[var(--admin-text-primary)]">
                  {row.referenceId}
                </span>
              )
            ) : (
              <span
                className="text-[12px] font-nums text-[var(--admin-text-secondary)] truncate block"
                dir="ltr"
              >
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
            <p className="text-[12px] font-semibold text-[var(--admin-text-primary)]">
              {row.summaryAr}
            </p>
            {row.note && (
              <p className="text-[11px] text-[var(--admin-text-secondary)] line-clamp-2">
                {row.note}
              </p>
            )}
          </div>
        ),
      },
    ],
    [onOpenApplication]
  );

  return (
    <SectionCard
      title="سجل النشاط والمراجعة المركزي"
      subtitle="تُسجّل هنا جميع إجراءات المراجعة وتحديث الحالات وتعيين المسؤولين والعمليات الجماعية وسلة المحذوفات."
      icon={ClipboardList}
      actions={
        <AdminButton
          variant="secondary"
          size="sm"
          leadingIcon={RefreshCw}
          loading={isLoadingLogs}
          onClick={() => void loadAuditLogs()}
        >
          <span>تحديث السجل</span>
        </AdminButton>
      }
      noPadding
    >
      <div className="p-4">
        <AdminDataTable
          data={logs}
          columns={logColumns}
          getRowKey={(row) => row.id}
          isLoading={isLoadingLogs}
          errorMessage={logsError || null}
          onRetry={() => void loadAuditLogs()}
          loadingText="جاري تحميل سجل العمليات والتدقيق..."
          emptyTitle="لا توجد أحداث مسجلة مطابقة"
          emptyDescription="تظهر هنا كافة الحركات التشغيلية ومراجعات المستندات وتغييرات الصلاحيات."
          defaultPageSize={25}
          densityStorageKey="nashka_admin_audit_density_v1"
          toolbar={
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex-1 max-w-md">
                <SearchBar
                  value={searchQuery}
                  onChange={setSearchQuery}
                  placeholder="ابحث بالبريد، رقم المرجع، أو ملخص العملية..."
                  ariaLabel="البحث في سجل النشاط"
                />
              </div>

              <select
                aria-label="تصفية نوع الإجراء"
                value={actionFilter}
                onChange={(e) => setActionFilter(e.target.value as 'all' | AuditActionType)}
                className="admin-field h-10 px-3 text-[13px] font-semibold"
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
                <AdminBadge
                  tone="primary"
                  label={ACTION_LABEL_MAP[row.actionType] || row.actionType}
                />
                <span
                  className="text-[11px] font-nums text-[var(--admin-text-secondary)]"
                  dir="ltr"
                >
                  {row.timestampIso.slice(0, 16).replace('T', ' ')}
                </span>
              </div>
              <p className="text-[13px] font-semibold text-[var(--admin-text-primary)]">
                {row.summaryAr}
              </p>
              {row.note && (
                <p className="text-[12px] text-[var(--admin-text-secondary)]">{row.note}</p>
              )}
              <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--admin-text-secondary)] pt-1.5 border-t border-[var(--admin-border)]">
                <span className="font-nums truncate" dir="ltr">
                  {row.actorEmail}
                </span>
                {row.referenceId && (
                  <button
                    type="button"
                    onClick={() =>
                      row.targetType === 'application' || row.targetType === 'document'
                        ? onOpenApplication(
                            row.targetType === 'document'
                              ? row.referenceId || row.targetId
                              : row.targetId
                          )
                        : undefined
                    }
                    className="font-bold font-nums text-[var(--admin-primary)]"
                  >
                    {row.referenceId}
                  </button>
                )}
              </div>
            </div>
          )}
        />
      </div>
    </SectionCard>
  );
}
