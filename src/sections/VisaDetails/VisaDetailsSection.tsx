import type { ComponentType, SVGProps } from 'react';
import {
  CalendarDays,
  CalendarRange,
  Clock,
  Fingerprint,
  LogIn,
  Plane,
} from 'lucide-react';
import { NashkaSection } from '../../components/layout/NashkaSection';
import { SectionHeader } from '../../components/common/SectionHeader';
import { VISA_DETAILS_HEADER } from '../../constants/content';

type DetailIconComponent = ComponentType<
  SVGProps<SVGSVGElement> & { strokeWidth?: number }
>;

interface VisaDetailCardItem {
  id: string;
  label: string;
  value: string;
  unit?: string;
  isNumeric: boolean;
  Icon: DetailIconComponent;
}

const VISA_DETAIL_CARDS: VisaDetailCardItem[] = [
  {
    id: 'validity',
    label: 'مدة الصلاحية',
    value: '90',
    unit: 'يومًا',
    isNumeric: true,
    Icon: CalendarDays,
  },
  {
    id: 'stay-duration',
    label: 'مدة الإقامة',
    value: '90',
    unit: 'يومًا',
    isNumeric: true,
    Icon: CalendarRange,
  },
  {
    id: 'processing-time',
    label: 'مدة الإصدار',
    value: '3',
    unit: 'أيام عمل',
    isNumeric: true,
    Icon: Clock,
  },
  {
    id: 'visa-type',
    label: 'نوع التأشيرة',
    value: 'سياحة',
    isNumeric: false,
    Icon: Plane,
  },
  {
    id: 'entries',
    label: 'مرات الدخول',
    value: 'مرة واحدة',
    isNumeric: false,
    Icon: LogIn,
  },
  {
    id: 'biometric',
    label: 'البصمة',
    value: 'مطلوبة',
    isNumeric: false,
    Icon: Fingerprint,
  },
];

export function VisaDetailsSection() {
  return (
    <NashkaSection
      id="visa-details"
      dir="rtl"
      ariaLabelledBy="nk-visa-title"
      variant="compact"
      surface="canvas"
      divider={false}
      containerClassName="visa-details-container"
      className="visa-details nashka-scroll-target"
    >
      <SectionHeader
        id="nk-visa-title"
        title={VISA_DETAILS_HEADER.title}
        align="center"
        spacing="none"
        className="section-heading"
      />

      <ul
        className="visa-details-grid"
        data-testid="visa-details-grid"
      >
        {VISA_DETAIL_CARDS.map(({ id, label, value, unit, isNumeric, Icon }) => (
          <li key={id} className="visa-detail-card">
            <div className="visa-detail-icon-box" aria-hidden="true">
              <Icon className="visa-detail-icon" strokeWidth={1.85} />
            </div>
            <div className="visa-detail-content">
              <p className="visa-detail-label">{label}</p>
              <p
                className={
                  isNumeric
                    ? 'visa-detail-value visa-detail-value--numeric'
                    : 'visa-detail-value visa-detail-value--text'
                }
              >
                {isNumeric ? (
                  <>
                    <bdi dir="ltr" className="visa-detail-number">
                      {value}
                    </bdi>
                    {unit ? <span className="visa-detail-unit">{unit}</span> : null}
                  </>
                ) : (
                  value
                )}
              </p>
            </div>
          </li>
        ))}
      </ul>

      <p className="visa-details-note">
        مدة الإقامة هي الحد الأقصى المسموح به، ومدة الإصدار تقديرية.
      </p>
    </NashkaSection>
  );
}
