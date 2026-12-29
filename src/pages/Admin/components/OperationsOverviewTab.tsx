import React, { useMemo } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  FileWarning,
  FolderClock,
  Users,
} from 'lucide-react';
import {
  AdminApplicationRecord,
  AdminCustomerSummary,
  ApplicationRecordStatus,
  DocumentVerificationStatus,
} from '../../../types/admin';
import {
  formatApplicantsLabel,
  formatEgpAmount,
  getApplicationStatusLabel,
} from '../../../utils/formatters';
import { AdminTabKey } from '../../../components/layout/AdminLayout';
import {
  AdminBadge,
  AdminButton,
  EmptyState,
  LoadingState,
  MetricCard,
  PageHeader,
  SectionCard,
} from '../../../components/admin';

interface OperationsOverviewTabProps {
  records: AdminApplicationRecord[];
  customers: AdminCustomerSummary[];
  isLoading: boolean;
  onSelectTab: (tab: AdminTabKey) => void;
  onOpenApplication: (appId: string) => void;
  onFilterNewSubmissions: () => void;
}

interface ConsolidatedUrgentTask {
  id: string;
  applicationId?: string;
  priority: 'high' | 'medium';
  reasonsAr: string[];
  titleAr: string;
  subtitleAr: string;
  actionLabelAr: string;
  onAction: () => void;
}

export function OperationsOverviewTab({
  records,
  customers,
  isLoading,
  onSelectTab,
  onOpenApplication,
  onFilterNewSubmissions,
}: OperationsOverviewTabProps) {
  const stats = useMemo(() => {
    const newCount = records.filter(
      (r) => r.status === ApplicationRecordStatus.NEW_SUBMISSION
    ).length;
    const issuedCount = records.filter(
      (r) => r.status === ApplicationRecordStatus.VISA_ISSUED
    ).length;

    let pendingDocsCount = 0;
    let replacementDocsCount = 0;
    let totalPackageEgp = 0;
    for (const r of records) {
      totalPackageEgp += r.totalAmountEgp || 0;
      for (const d of r.documents) {
        if (d.verificationStatus === DocumentVerificationStatus.PENDING) pendingDocsCount += 1;
        if (d.verificationStatus === DocumentVerificationStatus.REPLACEMENT_REQUIRED)
          replacementDocsCount += 1;
      }
    }

    const sharedPhoneCustomers = customers.filter((c) => c.hasSharedPhoneConflict).length;

    return {
      totalOrders: records.length,
      newCount,
      issuedCount,
      pendingDocsCount,
      replacementDocsCount,
      totalPackageEgp,
      customersCount: customers.length,
      sharedPhoneCustomers,
    };
  }, [records, customers]);

  // §23: Consolidated Urgent Tasks — strictly MAX 1 row per order, skipping completed/closed orders
  const urgentTasks = useMemo<ConsolidatedUrgentTask[]>(() => {
    const tasks: ConsolidatedUrgentTask[] = [];

    for (const r of records) {
      if (
        r.softDelete ||
        r.status === ApplicationRecordStatus.VISA_ISSUED ||
        r.status === ApplicationRecordStatus.REJECTED
      ) {
        continue;
      }

      const reasons: string[] = [];
      let isHigh = false;
      let primaryAction: { label: string; handler: () => void } = {
        label: 'فتح الطلب',
        handler: () => onOpenApplication(r.id),
      };

      if (r.status === ApplicationRecordStatus.NEW_SUBMISSION) {
        reasons.push('طلب جديد');
        isHigh = true;
      }

      const hasPendingDoc = r.documents.some(
        (d) => !d.softDelete && d.verificationStatus === DocumentVerificationStatus.PENDING
      );
      if (hasPendingDoc) {
        reasons.push('مستندات بانتظار المراجعة');
        isHigh = true;
        if (r.status !== ApplicationRecordStatus.NEW_SUBMISSION) {
          primaryAction = {
            label: 'مراجعة المستندات',
            handler: () => onSelectTab('documents'),
          };
        }
      }

      const hasReplacementDoc = r.documents.some(
        (d) =>
          !d.softDelete &&
          d.verificationStatus === DocumentVerificationStatus.REPLACEMENT_REQUIRED
      );
      if (hasReplacementDoc) {
        reasons.push('مطلوب استبدال مستند');
      }

      if (r.whatsappConfirmation?.status === 'failed') {
        reasons.push('فشل إشعار واتساب');
      }

      if (reasons.length > 0) {
        tasks.push({
          id: `order-task-${r.id}`,
          applicationId: r.id,
          priority: isHigh ? 'high' : 'medium',
          reasonsAr: reasons,
          titleAr: r.fullName,
          subtitleAr: `${r.referenceId} • ${formatApplicantsLabel(r.applicantsCount)} • ${r.createdAt.slice(0, 10)}`,
          actionLabelAr: primaryAction.label,
          onAction: primaryAction.handler,
        });
      }
    }

    if (stats.sharedPhoneCustomers > 0) {
      tasks.push({
        id: 'task-shared-phone-summary',
        priority: 'medium',
        reasonsAr: ['تطابق أرقام هواتف'],
        titleAr: `${stats.sharedPhoneCustomers} سجلات عملاء يشتركون في رقم هاتف`,
        subtitleAr: 'مراجعة غير مدمرة للتحقق من الطلبات العائلية أو الوكلاء',
        actionLabelAr: 'مراجعة العملاء',
        onAction: () => onSelectTab('customers'),
      });
    }

    return tasks.slice(0, 12);
  }, [records, stats.sharedPhoneCustomers, onOpenApplication, onSelectTab]);

  const statusDistribution = useMemo(() => {
    const statuses: ApplicationRecordStatus[] = [
      ApplicationRecordStatus.NEW_SUBMISSION,
      ApplicationRecordStatus.DOCUMENTS_UNDER_REVIEW,
      ApplicationRecordStatus.ADDITIONAL_INFO_NEEDED,
      ApplicationRecordStatus.CUSTOMER_NO_ANSWER,
      ApplicationRecordStatus.CUSTOMER_POSTPONED,
      ApplicationRecordStatus.CONTACT_REQUESTED,
      ApplicationRecordStatus.READY_FOR_PROCESSING,
      ApplicationRecordStatus.VISA_ISSUED,
      ApplicationRecordStatus.REJECTED,
    ];
    return statuses.map((s) => ({
      status: s,
      labelAr: getApplicationStatusLabel(s),
      count: records.filter((r) => r.status === s).length,
    }));
  }, [records]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="نظرة عامة على العمليات"
        subtitle="المؤشرات اليومية والمهام التشغيلية ذات الأولوية في مكان واحد."
        actions={
          <AdminButton variant="primary" size="md" onClick={() => onSelectTab('applications')}>
            استعراض جميع الطلبات
          </AdminButton>
        }
      />

      {/* §23: Strictly 4 Core KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricCard
          label="الطلبات الجديدة"
          value={isLoading ? '—' : stats.newCount}
          hint="طلبات بانتظار المراجعة الأولية"
          icon={FolderClock}
          tone="primary"
          onClick={onFilterNewSubmissions}
        />

        <MetricCard
          label="مستندات بانتظار المراجعة"
          value={isLoading ? '—' : stats.pendingDocsCount}
          hint={
            stats.replacementDocsCount > 0
              ? `${stats.replacementDocsCount} مستندات بانتظار الاستبدال`
              : 'مستندات تتطلب الاعتماد أو الفحص'
          }
          icon={FileWarning}
          tone="warning"
          onClick={() => onSelectTab('documents')}
        />

        <MetricCard
          label="التأشيرات الصادرة"
          value={isLoading ? '—' : stats.issuedCount}
          hint={`من إجمالي ${stats.totalOrders} طلب (${formatEgpAmount(stats.totalPackageEgp)} ج.م)`}
          icon={ClipboardCheck}
          tone="success"
          onClick={() => onSelectTab('applications')}
        />

        <MetricCard
          label="العملاء المسجلون"
          value={isLoading ? '—' : stats.customersCount}
          hint={
            stats.sharedPhoneCustomers > 0
              ? `${stats.sharedPhoneCustomers} سجلات تشترك في رقم هاتف`
              : 'سجل العملاء الموحد'
          }
          icon={Users}
          tone="gold"
          onClick={() => onSelectTab('customers')}
        />
      </div>

      {/* Main Split Workspace: Consolidated Urgent Tasks + Status Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <SectionCard
          className="lg:col-span-8"
          title="المهام العاجلة"
          subtitle="بحد أقصى سطر واحد لكل طلب نشط يتطلب إجراءً فورياً"
          icon={AlertTriangle}
          noPadding
          actions={
            <span className="text-[12px] font-bold font-nums text-[var(--admin-text-secondary)]">
              {urgentTasks.length} مهمة
            </span>
          }
        >
          {isLoading ? (
            <LoadingState label="جاري تحليل المهام العاجلة..." rows={4} />
          ) : urgentTasks.length === 0 ? (
            <EmptyState
              icon={CheckCircle2}
              title="جميع المهام التشغيلية مكتملة"
              description="لا توجد طلبات جديدة أو مستندات معلقة أو إشعارات فاشلة في الوقت الحالي."
            />
          ) : (
            <div className="divide-y divide-[var(--admin-border)]">
              {urgentTasks.map((task) => (
                <div
                  key={task.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[var(--admin-surface-muted)] admin-transition"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <AdminBadge
                        tone={task.priority === 'high' ? 'warning' : 'info'}
                        label={task.reasonsAr.join(' · ')}
                      />
                      <span className="text-[14px] font-bold text-[var(--admin-text-primary)] truncate">
                        {task.titleAr}
                      </span>
                    </div>
                    <p className="text-[12px] text-[var(--admin-text-secondary)] font-nums truncate">
                      {task.subtitleAr}
                    </p>
                  </div>
                  <AdminButton
                    variant="secondary"
                    size="sm"
                    onClick={task.onAction}
                    className="shrink-0"
                  >
                    {task.actionLabelAr}
                  </AdminButton>
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        <SectionCard
          className="lg:col-span-4"
          title="توزيع حالات الطلبات"
          subtitle="نظرة سريعة على تقدم الطلبات"
        >
          <div className="space-y-3">
            {statusDistribution.map((item) => {
              const pct =
                stats.totalOrders > 0
                  ? Math.round((item.count / stats.totalOrders) * 100)
                  : 0;
              return (
                <div key={item.status} className="space-y-1.5">
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="font-semibold text-[var(--admin-text-primary)]">
                      {item.labelAr}
                    </span>
                    <span className="font-bold font-nums text-[var(--admin-primary)]">
                      {item.count}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[var(--admin-surface-subtle)] overflow-hidden">
                    <div
                      className="h-full bg-[var(--admin-primary)] rounded-full admin-transition"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
