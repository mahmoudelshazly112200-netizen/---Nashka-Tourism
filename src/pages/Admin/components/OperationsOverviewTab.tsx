import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowUpLeft,
  CheckCircle2,
  ClipboardCheck,
  FileWarning,
  FolderClock,
  MessageSquareWarning,
  ShieldAlert,
  Users,
} from 'lucide-react';
import {
  AdminApplicationRecord,
  AdminCustomerSummary,
  ApplicationRecordStatus,
  DocumentVerificationStatus,
} from '../../../types/admin';
import { formatEgpAmount, getApplicationStatusLabel } from '../../../utils/formatters';
import { NashkaIcon, NashkaIconBox } from '../../../components/ui/NashkaIcon';
import { Button } from '../../../components/ui/Button';
import { AdminTabKey } from '../../../components/layout/AdminLayout';

interface OperationsOverviewTabProps {
  records: AdminApplicationRecord[];
  customers: AdminCustomerSummary[];
  isLoading: boolean;
  onSelectTab: (tab: AdminTabKey) => void;
  onOpenApplication: (appId: string) => void;
  onFilterNewSubmissions: () => void;
}

interface OperationalTaskItem {
  id: string;
  priority: 'high' | 'medium';
  categoryAr: string;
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
    const inReviewCount = records.filter(
      (r) =>
        r.status === ApplicationRecordStatus.DOCUMENTS_UNDER_REVIEW ||
        r.status === ApplicationRecordStatus.ADDITIONAL_INFO_NEEDED ||
        r.status === ApplicationRecordStatus.READY_FOR_PROCESSING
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
      inReviewCount,
      issuedCount,
      pendingDocsCount,
      replacementDocsCount,
      totalPackageEgp,
      customersCount: customers.length,
      sharedPhoneCustomers,
    };
  }, [records, customers]);

  const priorityQueue = useMemo<OperationalTaskItem[]>(() => {
    const tasks: OperationalTaskItem[] = [];

    for (const r of records) {
      const hasPendingDoc = r.documents.some(
        (d) => d.verificationStatus === DocumentVerificationStatus.PENDING
      );
      const hasReplacementDoc = r.documents.some(
        (d) => d.verificationStatus === DocumentVerificationStatus.REPLACEMENT_REQUIRED
      );

      if (r.status === ApplicationRecordStatus.NEW_SUBMISSION) {
        tasks.push({
          id: `task-new-${r.id}`,
          priority: 'high',
          categoryAr: 'طلب جديد',
          titleAr: `مراجعة طلب ${r.fullName}`,
          subtitleAr: `${r.referenceId} • ${r.applicantsCount} أفراد • مقدم منذ ${r.createdAt.slice(0, 10)}`,
          actionLabelAr: 'فتح الطلب',
          onAction: () => onOpenApplication(r.id),
        });
      }

      if (hasPendingDoc && r.status !== ApplicationRecordStatus.REJECTED) {
        tasks.push({
          id: `task-doc-${r.id}`,
          priority: 'high',
          categoryAr: 'فحص مستندات',
          titleAr: `مستندات بانتظار الاعتماد — ${r.fullName}`,
          subtitleAr: `${r.referenceId}`,
          actionLabelAr: 'مركز المستندات',
          onAction: () => onSelectTab('documents'),
        });
      }

      if (hasReplacementDoc) {
        tasks.push({
          id: `task-rep-${r.id}`,
          priority: 'medium',
          categoryAr: 'استبدال مطلوب',
          titleAr: `متابعة استبدال مستندات ${r.fullName}`,
          subtitleAr: `${r.referenceId}`,
          actionLabelAr: 'عرض التفاصيل',
          onAction: () => onOpenApplication(r.id),
        });
      }

      if (r.whatsappConfirmation?.status === 'failed') {
        tasks.push({
          id: `task-wa-${r.id}`,
          priority: 'medium',
          categoryAr: 'إشعار واتساب',
          titleAr: `تعذر تسليم تأكيد واتساب — ${r.fullName}`,
          subtitleAr: `${r.referenceId} • ${r.whatsappConfirmation.failureReason || 'بحاجة لإعادة محاولة'}`,
          actionLabelAr: 'إدارة الإشعار',
          onAction: () => onOpenApplication(r.id),
        });
      }
    }

    if (stats.sharedPhoneCustomers > 0) {
      tasks.push({
        id: 'task-shared-phone',
        priority: 'medium',
        categoryAr: 'جودة البيانات',
        titleAr: `يوجد ${stats.sharedPhoneCustomers} سجلات عملاء يشتركون في رقم هاتف واحد`,
        subtitleAr: 'مراجعة غير مدمرة للتحقق من الطلبات العائلية أو الوكلاء',
        actionLabelAr: 'مراجعة العملاء',
        onAction: () => onSelectTab('customers'),
      });
    }

    return tasks.slice(0, 10);
  }, [records, stats.sharedPhoneCustomers, onOpenApplication, onSelectTab]);

  const statusDistribution = useMemo(() => {
    const statuses: ApplicationRecordStatus[] = [
      ApplicationRecordStatus.NEW_SUBMISSION,
      ApplicationRecordStatus.DOCUMENTS_UNDER_REVIEW,
      ApplicationRecordStatus.ADDITIONAL_INFO_NEEDED,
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#1B1C54]">
            مركز عمليات التأشيرات — نظرة عامة
          </h1>
          <p className="text-sm text-[#4B5565] mt-0.5">
            متابعة المهام التشغيلية العاجلة وحالة الطلبات والمستندات والخدمات في مكان واحد.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onSelectTab('audit')}
          >
            فحص جودة البيانات وسجل النشاط
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={() => onSelectTab('applications')}
          >
            استعراض جميع الطلبات
          </Button>
        </div>
      </div>

      {/* 4 Clean Actionable KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={onFilterNewSubmissions}
          className="text-right bg-white rounded-2xl border border-[#DFE5EC] hover:border-[#C9A13B] shadow-[var(--shadow-card)] p-5 transition-colors cursor-pointer group"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#4B5565]">طلبات جديدة بانتظار المراجعة</span>
            <NashkaIconBox icon={FolderClock} size="sm" tone="soft" shape="circle" />
          </div>
          <p className="mt-3 text-3xl font-bold font-nums text-[#1B1C54]">
            {isLoading ? '—' : stats.newCount}
          </p>
          <p className="mt-1.5 text-xs text-[#2E2F7F] font-semibold inline-flex items-center gap-1 group-hover:underline">
            <span>فتح الطلبات الجديدة</span>
            <NashkaIcon icon={ArrowUpLeft} size="sm" tone="primary" />
          </p>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('documents')}
          className="text-right bg-white rounded-2xl border border-[#DFE5EC] hover:border-[#C9A13B] shadow-[var(--shadow-card)] p-5 transition-colors cursor-pointer group"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#4B5565]">مستندات بانتظار الفحص</span>
            <NashkaIconBox icon={FileWarning} size="sm" tone="goldRing" shape="circle" iconTone="gold" />
          </div>
          <p className="mt-3 text-3xl font-bold font-nums text-[#1B1C54]">
            {isLoading ? '—' : stats.pendingDocsCount}
          </p>
          <p className="mt-1.5 text-xs text-[#88681C] font-semibold inline-flex items-center gap-1 group-hover:underline">
            <span>
              {stats.replacementDocsCount > 0
                ? `${stats.replacementDocsCount} مستندات بانتظار الاستبدال`
                : 'فتح مركز مراجعة المستندات'}
            </span>
            <NashkaIcon icon={ArrowUpLeft} size="sm" tone="gold" />
          </p>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('applications')}
          className="text-right bg-white rounded-2xl border border-[#DFE5EC] hover:border-[#C9A13B] shadow-[var(--shadow-card)] p-5 transition-colors cursor-pointer group"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#4B5565]">تأشيرات صادرة / إجمالي الطلبات</span>
            <NashkaIconBox
              icon={ClipboardCheck}
              size="sm"
              tone="soft"
              shape="circle"
              iconTone="inherit"
              className="!bg-[#ECFDF5] !border-[#A7F3D0] text-[#15803D]"
            />
          </div>
          <p className="mt-3 text-3xl font-bold font-nums text-[#1B1C54]">
            {isLoading ? '—' : `${stats.issuedCount} / ${stats.totalOrders}`}
          </p>
          <p className="mt-1.5 text-xs text-[#4B5565] font-semibold font-nums">
            قيمة الباقات المسجلة: {formatEgpAmount(stats.totalPackageEgp)}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('customers')}
          className="text-right bg-white rounded-2xl border border-[#DFE5EC] hover:border-[#C9A13B] shadow-[var(--shadow-card)] p-5 transition-colors cursor-pointer group"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#4B5565]">العملاء المميزون</span>
            <NashkaIconBox icon={Users} size="sm" tone="goldRing" shape="circle" />
          </div>
          <p className="mt-3 text-3xl font-bold font-nums text-[#1B1C54]">
            {isLoading ? '—' : stats.customersCount}
          </p>
          <p className="mt-1.5 text-xs text-[#4B5565] font-semibold">
            {stats.sharedPhoneCustomers > 0
              ? `${stats.sharedPhoneCustomers} سجلات تشترك في رقم هاتف`
              : 'سجل العملاء الموحّد'}
          </p>
        </button>
      </div>

      {/* Main Split Workspace: Priority Queue + Operational Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section className="lg:col-span-8 bg-white rounded-2xl border border-[#DFE5EC] shadow-[var(--shadow-card)] overflow-hidden">
          <header className="px-5 py-4 border-b border-[#DFE5EC] bg-[#F7F8FB] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <NashkaIconBox icon={AlertTriangle} size="sm" tone="goldRing" shape="circle" iconTone="gold" />
              <h2 className="text-base font-bold text-[#1B1C54]">قائمة المهام التشغيلية ذات الأولوية</h2>
            </div>
            <span className="text-xs font-bold font-nums text-[#4B5565]">
              {priorityQueue.length} مهام
            </span>
          </header>

          {isLoading ? (
            <div className="p-8 text-center text-sm text-[#4B5565]">جاري تحليل المهام...</div>
          ) : priorityQueue.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <div className="w-10 h-10 rounded-full bg-[#ECFDF5] text-[#15803D] flex items-center justify-center mx-auto">
                <NashkaIcon icon={CheckCircle2} size="md" tone="inherit" />
              </div>
              <p className="text-sm font-bold text-[#1B1C54]">جميع المهام التشغيلية مكتملة</p>
              <p className="text-xs text-[#4B5565]">
                لا توجد طلبات جديدة أو مستندات معلقة أو إشعارات فاشلة في الوقت الحالي.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#EDF1F6]">
              {priorityQueue.map((task) => (
                <div
                  key={task.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F7F8FB] transition-colors"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={[
                          'px-2 py-0.5 rounded-md text-[11px] font-bold',
                          task.priority === 'high'
                            ? 'bg-[#FFF8EB] text-[#B45309] border border-[#F3D19B]'
                            : 'bg-[#EEF1FA] text-[#2E2F7F] border border-[#DFE5EC]',
                        ].join(' ')}
                      >
                        {task.categoryAr}
                      </span>
                      <p className="text-sm font-bold text-[#161616] truncate">{task.titleAr}</p>
                    </div>
                    <p className="text-xs text-[#4B5565] truncate">{task.subtitleAr}</p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={task.onAction}
                    className="shrink-0 min-h-[38px]"
                  >
                    {task.actionLabelAr}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </section>

        <aside className="lg:col-span-4 space-y-4">
          <div className="bg-white rounded-2xl border border-[#DFE5EC] shadow-[var(--shadow-card)] p-5 space-y-4">
            <h2 className="text-sm font-bold text-[#1B1C54] pb-2.5 border-b border-[#EDF1F6]">
              توزيع حالات الطلبات الحالية
            </h2>
            <div className="space-y-3">
              {statusDistribution.map((item) => {
                const pct =
                  stats.totalOrders > 0
                    ? Math.round((item.count / stats.totalOrders) * 100)
                    : 0;
                return (
                  <div key={item.status} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#161616]">{item.labelAr}</span>
                      <span className="font-bold font-nums text-[#2E2F7F]">{item.count}</span>
                    </div>
                    <div className="h-2 rounded-full bg-[#EDF1F6] overflow-hidden">
                      <div
                        className="h-full bg-[#2E2F7F] rounded-full transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#DFE5EC] shadow-[var(--shadow-card)] p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#1B1C54]">اختصارات سريعة</h2>
            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                onClick={() => onSelectTab('integrations')}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFE5EC] hover:border-[#C9A13B] hover:bg-[#F7F8FB] text-xs font-bold text-[#1B1C54] flex items-center justify-between transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  <NashkaIconBox icon={MessageSquareWarning} size="sm" tone="soft" shape="circle" />
                  <span>فحص حالة واتساب والخدمات</span>
                </span>
                <NashkaIcon icon={ArrowUpLeft} size="sm" tone="muted" />
              </button>
              <button
                type="button"
                onClick={() => onSelectTab('audit')}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFE5EC] hover:border-[#C9A13B] hover:bg-[#F7F8FB] text-xs font-bold text-[#1B1C54] flex items-center justify-between transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  <NashkaIconBox icon={ShieldAlert} size="sm" tone="goldRing" shape="circle" iconTone="gold" />
                  <span>عرض سجل النشاط وفحص البيانات</span>
                </span>
                <NashkaIcon icon={ArrowUpLeft} size="sm" tone="muted" />
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
