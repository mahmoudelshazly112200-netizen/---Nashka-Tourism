import type { ComponentType, SVGProps } from 'react';
import {
  ClipboardCheck,
  MapPin,
  Plane,
  UserCheck,
  UserRound,
  UsersRound,
} from 'lucide-react';
import { NashkaSection } from '../../components/layout/NashkaSection';
import { SectionHeader } from '../../components/common/SectionHeader';
import { VISA_BENEFITS_HEADER } from '../../constants/content';

type BenefitIconComponent = ComponentType<
  SVGProps<SVGSVGElement> & { strokeWidth?: number }
>;

interface BenefitFeatureItem {
  id: string;
  title: string;
  description: string;
  Icon: BenefitIconComponent;
}

function KaabaIcon({ strokeWidth = 1.85, ...props }: SVGProps<SVGSVGElement> & { strokeWidth?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M12 3 4 7v10l8 4 8-4V7l-8-4Z" />
      <path d="M4 7l8 4 8-4" />
      <path d="M12 11v10" />
      <path d="M4 10.5 12 14.5l8-4" />
      <path d="M14.5 15.2v3.3" />
    </svg>
  );
}

const UNIFIED_VISA_BENEFITS: BenefitFeatureItem[] = [
  {
    id: 'mobility',
    title: 'حرية التنقّل',
    description: 'التنقّل بين مدن المملكة',
    Icon: MapPin,
  },
  {
    id: 'airport',
    title: 'مرونة السفر',
    description: 'عبر مطارات المملكة الدولية',
    Icon: Plane,
  },
  {
    id: 'umrah',
    title: 'أداء العمرة',
    description: 'باستخدام التأشيرة السياحية',
    Icon: KaabaIcon,
  },
  {
    id: 'family-relatives',
    title: 'زيارة الأقارب',
    description: 'زيارة الأهل والأصدقاء',
    Icon: UsersRound,
  },
  {
    id: 'no-sponsor',
    title: 'دون كفيل',
    description: 'لا يشترط وجود كفيل أو قريب',
    Icon: UserCheck,
  },
  {
    id: 'no-mahram',
    title: 'دون محرم',
    description: 'سفر السيدات دون محرم',
    Icon: UserRound,
  },
  {
    id: 'no-medical',
    title: 'دون فحص طبي',
    description: 'لا يلزم فحص طبي مسبق',
    Icon: ClipboardCheck,
  },
];

export function VisaBenefitsSection() {
  return (
    <NashkaSection
      id="benefits"
      dir="rtl"
      ariaLabelledBy="benefits-section-heading"
      variant="compact"
      surface="subtle"
      divider={false}
      containerClassName="benefits-container"
      className="vb-section nashka-scroll-target"
    >
      <SectionHeader
        id="benefits-section-heading"
        title={VISA_BENEFITS_HEADER.title}
        description={VISA_BENEFITS_HEADER.subtitle}
        align="center"
        spacing="none"
        className="section-heading"
      />

      <ul
        data-testid="visa-benefits-grid"
        className="vb-grid m-0 p-0 list-none"
      >
        {UNIFIED_VISA_BENEFITS.map(({ id, title, description, Icon }) => (
          <li key={id} className="vb-card">
            <div className="vb-icon-box" aria-hidden="true">
              <Icon className="vb-icon" strokeWidth={1.85} />
            </div>
            <div className="vb-copy">
              <h3 className="vb-card-title">{title}</h3>
              <p className="vb-card-desc">{description}</p>
            </div>
          </li>
        ))}
      </ul>
    </NashkaSection>
  );
}
