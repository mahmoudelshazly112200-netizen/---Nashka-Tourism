import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Info,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import {
  DataQualityDiagnosticItem,
  DataQualityReport,
  DataQualityRunState,
} from '../../../types/admin';
import { fetchAdminDataDiagnostics } from '../../../services/applicationService';
import {
  AdminBadge,
  AdminButton,
  ErrorState,
  InlineAlert,
  LoadingState,
  SectionCard,
} from '../../../components/admin';

interface DataQualityTabProps {
  getIdToken: () => Promise<string | null>;
  onOpenApplication: (appId: string) => void;
}

function SeverityBadge({ severity }: { severity: DataQualityDiagnosticItem['severity'] }) {
  if (severity === 'critical') {
    return <AdminBadge tone="danger" label="أولوية قصوى" icon={AlertCircle} />;
  }
  if (severity === 'warning') {
    return <AdminBadge tone="warning" label="تنبيه مراجعة" icon={AlertTriangle} />;
  }
  return <AdminBadge tone="primary" label="معلومة" icon={Info} />;
}

export function DataQualityTab({ getIdToken, onOpenApplication }: DataQualityTabProps) {
  const [report, setReport] = useState<DataQualityReport | null>(null);
  const [runState, setRunState] = useState<DataQualityRunState>('unrun');
  const [errorMessage, setErrorMessage] = useState('');

  const runDiagnostics = useCallback(async () => {
    setRunState('loading');
    setErrorMessage('');
    try {
      const token = await getIdToken();
      const nextReport = await fetchAdminDataDiagnostics(token);
      setReport(nextReport);
      setRunState(nextReport.issues.length > 0 ? 'findings' : 'clean_within_scope');
    } catch (err) {
      setRunState('failed');
      setErrorMessage(
        err instanceof Error ? err.message : 'تعذر تشغيل فحص جودة البيانات من الخادم'
      );
    }
  }, [getIdToken]);

  useEffect(() => {
    void runDiagnostics();
  }, [runDiagnostics]);

  const totalScanned =
    (report?.totalRecordsScanned ?? 0) + (report?.totalLeadsScanned ?? 0);
  const isEmptyScope = Boolean(report && (report.emptyScope || totalScanned === 0));

  return (
    <SectionCard
      title="فحص جودة البيانات والسلامة التشغيلية"
      subtitle="فحص غير مدمر لا يحذف أو يدمج أي سجل، ويكتشف تشابه الأرقام أو التكرار القريب أو نقص الملفات ضمن السجلات النشطة."
      icon={ShieldCheck}
      actions={
        <AdminButton
          variant="primary"
          size="sm"
          leadingIcon={RefreshCw}
          loading={runState === 'loading'}
          onClick={() => void runDiagnostics()}
        >
          <span>تشغيل الفحص الآن</span>
        </AdminButton>
      }
    >
      {runState === 'unrun' && (
        <InlineAlert
          type="info"
          title="جاهز لتشغيل فحص الجودة"
          message="اضغط «تشغيل الفحص الآن» لتحليل السجلات النشطة دون المساس بأي بيانات."
        />
      )}

      {runState === 'loading' && (
        <LoadingState label="جاري فحص السجلات النشطة وتحليل جودة البيانات..." rows={3} />
      )}

      {runState === 'failed' && (
        <ErrorState
          title="تعذر إتمام فحص جودة البيانات"
          message={errorMessage}
          onRetry={() => void runDiagnostics()}
        />
      )}

      {(runState === 'clean_within_scope' || runState === 'findings') && report && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="rounded-[var(--admin-radius-card)] border border-[var(--admin-border)] bg-[var(--admin-surface-muted)] p-3">
              <p className="text-[12px] font-semibold text-[var(--admin-text-secondary)]">
                الطلبات المفحوصة
              </p>
              <p className="text-[20px] font-bold font-nums text-[var(--admin-primary-dark)] mt-0.5">
                {report.totalRecordsScanned}
              </p>
            </div>
            <div className="rounded-[var(--admin-radius-card)] border border-[var(--admin-border)] bg-[var(--admin-surface-muted)] p-3">
              <p className="text-[12px] font-semibold text-[var(--admin-text-secondary)]">
                العملاء المحتملون
              </p>
              <p className="text-[20px] font-bold font-nums text-[var(--admin-primary-dark)] mt-0.5">
                {report.totalLeadsScanned}
              </p>
            </div>
            <div className="rounded-[var(--admin-radius-card)] border border-[var(--admin-danger-border)] bg-[var(--admin-danger-bg)] p-3">
              <p className="text-[12px] font-semibold text-[var(--admin-danger)]">حالات حرجة</p>
              <p className="text-[20px] font-bold font-nums text-[var(--admin-danger)] mt-0.5">
                {report.criticalCount}
              </p>
            </div>
            <div className="rounded-[var(--admin-radius-card)] border border-[var(--admin-warning-border)] bg-[var(--admin-warning-bg)] p-3">
              <p className="text-[12px] font-semibold text-[var(--admin-warning)]">
                تنبيهات مراجعة
              </p>
              <p className="text-[20px] font-bold font-nums text-[var(--admin-warning)] mt-0.5">
                {report.warningCount}
              </p>
            </div>
            <div className="rounded-[var(--admin-radius-card)] border border-[var(--admin-primary-border)] bg-[var(--admin-primary-tint)] p-3 col-span-2 lg:col-span-1">
              <p className="text-[12px] font-semibold text-[var(--admin-primary)]">ملاحظات إعلامية</p>
              <p className="text-[20px] font-bold font-nums text-[var(--admin-primary)] mt-0.5">
                {report.infoCount}
              </p>
            </div>
          </div>

          {isEmptyScope ? (
            <InlineAlert
              type="info"
              title="نطاق الفحص الحالي فارغ (0 سجلات نشطة)"
              message="لا توجد طلبات أو عملاء محتملون نشطون في نطاق الفحص الحالي للخادم. تستثني أداة الفحص السجلات الموجودة في سلة المحذوفات."
            />
          ) : report.issues.length === 0 ? (
            <InlineAlert
              type="success"
              title={`تم فحص ${totalScanned} سجل نشط دون رصد تعارضات`}
              message="جميع الطلبات والعملاء المحتملين ضمن نطاق الفحص الحالي خالون من التكرارات أو نواقص الملفات أو أخطاء الحساب."
            />
          ) : (
            <div className="divide-y divide-[var(--admin-border)] border border-[var(--admin-border)] rounded-[var(--admin-radius-card)] overflow-hidden">
              {report.issues.map((issue) => (
                <div
                  key={issue.id}
                  className="p-4 bg-[var(--admin-surface)] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <SeverityBadge severity={issue.severity} />
                      <h3 className="text-[14px] font-bold text-[var(--admin-text-primary)]">
                        {issue.titleAr}
                      </h3>
                    </div>
                    <p className="text-[12px] text-[var(--admin-text-secondary)] leading-relaxed">
                      {issue.detailAr}
                    </p>
                    {issue.referenceIds.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        {issue.referenceIds.map((ref) => (
                          <span
                            key={ref}
                            className="px-2 py-0.5 rounded-[var(--admin-radius-btn)] bg-[var(--admin-surface-muted)] border border-[var(--admin-border)] text-[11px] font-bold font-nums text-[var(--admin-primary)]"
                          >
                            {ref}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {issue.affectedIds[0] && (
                    <AdminButton
                      variant="secondary"
                      size="sm"
                      onClick={() => onOpenApplication(issue.affectedIds[0])}
                      className="shrink-0"
                    >
                      <span>فتح الطلب</span>
                    </AdminButton>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </SectionCard>
  );
}
