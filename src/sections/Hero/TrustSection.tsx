import type { ComponentType, SVGProps } from 'react';
import { Link } from 'react-router-dom';
import { Award, BadgeCheck, ShieldCheck, Wallet } from 'lucide-react';

type TrustIconComponent = ComponentType<
  SVGProps<SVGSVGElement> & { strokeWidth?: number }
>;

interface TrustBarItem {
  id: string;
  line1: string;
  line2: string;
  Icon: TrustIconComponent;
}

const TRUST_BAR_ITEMS: TrustBarItem[] = [
  {
    id: 'licensed',
    line1: 'شركة',
    line2: 'مرخصة',
    Icon: BadgeCheck,
  },
  {
    id: 'experience',
    line1: 'خبرة',
    line2: 'متخصصة',
    Icon: Award,
  },
  {
    id: 'issuance',
    line1: 'ضمان',
    line2: 'الإصدار',
    Icon: ShieldCheck,
  },
  {
    id: 'refund',
    line1: 'ضمان',
    line2: 'الاسترداد',
    Icon: Wallet,
  },
];

export function TrustSection() {
  return (
    <section
      id="trust"
      dir="rtl"
      aria-label="الثقة والضمانات"
      className="tb-section nashka-scroll-target"
    >
      <div className="tb-inner">
        <ul data-testid="hero-trust-rail" className="tb-grid" role="list">
          {TRUST_BAR_ITEMS.map(({ id, line1, line2, Icon }) => (
            <li key={id} className="tb-item">
              <Icon className="tb-icon" strokeWidth={1.75} aria-hidden="true" />
              <span className="tb-label">
                <span className="tb-word">{line1}</span>{' '}
                <span className="tb-word">{line2}</span>
              </span>
            </li>
          ))}
        </ul>

        <p className="tb-note" data-testid="trust-policy-disclosure">
          الضمانات وفق{' '}
          <Link to="/faq#service-policy" className="tb-note-link">
            شروط الخدمة
          </Link>
          ، وقرار الإصدار للجهات المختصة.
        </p>
      </div>
    </section>
  );
}
