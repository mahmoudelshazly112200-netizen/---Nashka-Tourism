import React from 'react';
import { Button } from '../ui/Button';
import {
  DocInfoDuotoneIcon,
  NavRefreshDuotoneIcon,
} from '../ui/NashkaDuotoneIcons';
import { NashkaIcon } from '../ui/NashkaIcon';

interface FirestoreErrorBoundaryProps {
  children: React.ReactNode;
}

interface FirestoreErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class FirestoreErrorBoundary extends React.Component<
  FirestoreErrorBoundaryProps,
  FirestoreErrorBoundaryState
> {
  public state: FirestoreErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): FirestoreErrorBoundaryState {
    let friendly = 'حدث خطأ غير متوقع أثناء عرض الصفحة. يرجى إعادة المحاولة أو تحديث الصفحة.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed.error && parsed.error.includes('Quota exceeded')) {
        friendly = 'تم تجاوز الحصة اليومية المجانية لقاعدة البيانات السحابية. يتم تجديد الحصة تلقائياً في اليوم التالي';
      } else if (parsed.error && parsed.error.includes('Missing or insufficient permissions')) {
        friendly = 'غير مصرح بتنفيذ هذه العملية وفق قواعد الحماية الأمنية المعتمدة';
      } else if (parsed.error) {
        friendly = 'حدث خطأ أثناء الاتصال بقاعدة البيانات السحابية';
      }
    } catch {
      // Non-JSON runtime or network chunk error
    }
    return {
      hasError: true,
      errorMessage: friendly,
    };
  }

  public render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="min-h-[50vh] flex items-center justify-center p-6 bg-[var(--color-surface-subtle)]"
        >
          <div className="max-w-md w-full bg-[var(--color-surface-canvas)] rounded-[var(--comp-card-radius)] border border-[var(--color-error)]/35 p-[var(--comp-card-padding)] space-y-4 text-right shadow-[var(--shadow-card)]">
            <div className="flex items-center gap-3 text-[var(--color-error)]">
              <NashkaIcon icon={DocInfoDuotoneIcon} size="lg" tone="destructive" />
              <h2 className="font-cairo text-base font-bold leading-[var(--line-height-h4)] text-[var(--color-text-primary)]">تنبيه من النظام</h2>
            </div>
            <p className="font-cairo text-sm text-[var(--color-text-secondary)] leading-[var(--line-height-body)]">
              {this.state.errorMessage}
            </p>
            <Button
              type="button"
              variant="primary"
              size="md"
              leadingIcon={NavRefreshDuotoneIcon}
              onClick={() => this.setState({ hasError: false, errorMessage: '' })}
            >
              <span>إعادة المحاولة</span>
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
