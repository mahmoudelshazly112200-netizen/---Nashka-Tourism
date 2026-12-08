import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Database,
  FileCheck2,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareQuote,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { NashkaLogo } from '../ui/NashkaLogo';
import { NashkaIcon, NashkaIconComponent } from '../ui/NashkaIcon';
import { Button } from '../ui/Button';

export type AdminTabKey =
  | 'overview'
  | 'applications'
  | 'customers'
  | 'documents'
  | 'testimonials'
  | 'roles'
  | 'integrations'
  | 'audit';

interface AdminLayoutProps {
  activeTab: AdminTabKey;
  onSelectTab: (tab: AdminTabKey) => void;
  sessionCount: number;
  pendingDocsCount?: number;
  adminEmail?: string;
  adminRoleLabelAr?: string;
  onSignOut?: () => void;
  children: React.ReactNode;
}

const ADMIN_NAV_ITEMS: {
  key: AdminTabKey;
  labelAr: string;
  Icon: NashkaIconComponent;
}[] = [
  { key: 'overview', labelAr: 'نظرة عامة', Icon: LayoutDashboard },
  { key: 'applications', labelAr: 'إدارة طلبات التأشيرة', Icon: FolderKanban },
  { key: 'customers', labelAr: 'إدارة العملاء', Icon: Users },
  { key: 'documents', labelAr: 'مركز مراجعة المستندات', Icon: FileCheck2 },
  { key: 'testimonials', labelAr: 'آراء العملاء', Icon: MessageSquareQuote },
  { key: 'roles', labelAr: 'فريق العمل والصلاحيات', Icon: ShieldCheck },
  { key: 'integrations', labelAr: 'الخدمات والتكاملات', Icon: Database },
  { key: 'audit', labelAr: 'سجل النشاط والفحص', Icon: ClipboardList },
];

const SIDEBAR_COLLAPSE_KEY = 'nashka_admin_sidebar_collapsed_v1';

export function AdminLayout({
  activeTab,
  onSelectTab,
  sessionCount,
  pendingDocsCount = 0,
  adminEmail,
  adminRoleLabelAr,
  onSignOut,
  children,
}: AdminLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(SIDEBAR_COLLAPSE_KEY) === '1';
    } catch {
      return false;
    }
  });

  const handleToggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_COLLAPSE_KEY, next ? '1' : '0');
      } catch {
        // Ignore storage restrictions
      }
      return next;
    });
  };

  const handleTabChange = (tab: AdminTabKey) => {
    onSelectTab(tab);
    setSidebarOpen(false);
  };

  return (
    <div
      className="min-h-screen bg-[var(--color-surface-subtle)] text-[var(--color-text-primary)] flex flex-col lg:flex-row"
      dir="rtl"
    >
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={[
          'hidden lg:flex shrink-0 flex-col bg-[var(--color-midnight-navy)] text-[var(--color-white)] border-l border-[var(--color-border-hairline)]/15 transition-all duration-200',
          collapsed ? 'lg:w-[78px]' : 'lg:w-[252px]',
        ].join(' ')}
      >
        <div className="px-4 py-4 flex flex-col gap-2 border-b border-white/10">
          <div className="flex items-center justify-between gap-2">
            {!collapsed && <NashkaLogo variant="dark" size="sm" />}
            <button
              type="button"
              onClick={handleToggleCollapse}
              aria-label={collapsed ? 'توسيع القائمة الجانبية' : 'طي القائمة الجانبية'}
              title={collapsed ? 'توسيع القائمة' : 'طي القائمة'}
              className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 text-[var(--color-gold)] flex items-center justify-center shrink-0 cursor-pointer transition-colors mx-auto lg:mx-0"
            >
              <NashkaIcon
                icon={collapsed ? ChevronLeft : ChevronRight}
                size="sm"
                tone="gold"
              />
            </button>
          </div>
          {!collapsed && adminEmail && (
            <div className="pt-1.5 border-t border-white/10">
              <p
                className="text-[12px] font-semibold text-[var(--color-secondary)] truncate font-nums"
                dir="ltr"
              >
                {adminEmail}
              </p>
              {adminRoleLabelAr && (
                <p className="text-[12px] text-[var(--color-gold)] font-semibold mt-0.5">
                  {adminRoleLabelAr}
                </p>
              )}
            </div>
          )}
        </div>

        <nav aria-label="قائمة لوحة الإدارة" className="flex-1 p-3 space-y-1">
          {ADMIN_NAV_ITEMS.map(({ key, labelAr, Icon }) => {
            const isActive = activeTab === key;
            const badgeCount =
              key === 'applications'
                ? sessionCount
                : key === 'documents'
                ? pendingDocsCount
                : 0;
            return (
              <button
                key={key}
                type="button"
                onClick={() => handleTabChange(key)}
                title={collapsed ? labelAr : undefined}
                className={[
                  'w-full min-h-[44px] px-3 py-2 rounded-xl flex items-center justify-between text-[13px] font-semibold transition-colors cursor-pointer relative',
                  isActive
                    ? 'bg-[var(--color-primary)] text-[var(--color-white)] border border-[var(--color-gold)]/60'
                    : 'text-[var(--color-secondary)]/85 hover:bg-white/10 hover:text-[var(--color-white)]',
                ].join(' ')}
              >
                <span
                  className={[
                    'flex items-center gap-2.5 min-w-0',
                    collapsed ? 'mx-auto' : '',
                  ].join(' ')}
                >
                  <NashkaIcon icon={Icon} size="sm" tone="gold" />
                  {!collapsed && <span className="truncate">{labelAr}</span>}
                </span>
                {!collapsed && badgeCount > 0 && (
                  <span
                    className={[
                      'text-[12px] font-bold font-nums px-1.5 py-0.5 rounded-md',
                      key === 'documents'
                        ? 'bg-[#C9A13B]/20 text-[#F2C96B]'
                        : 'text-[var(--color-gold)]',
                    ].join(' ')}
                  >
                    {badgeCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10 space-y-2">
          {onSignOut && (
            <button
              type="button"
              onClick={onSignOut}
              title="تسجيل الخروج"
              className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-white/10 hover:bg-[var(--color-error)] border border-white/20 hover:border-[var(--color-error)] text-xs font-bold text-[var(--color-white)] flex items-center justify-center gap-2 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-gold)]"
            >
              <NashkaIcon icon={LogOut} size="sm" tone="inherit" />
              {!collapsed && <span>تسجيل الخروج</span>}
            </button>
          )}
          {!collapsed && (
            <Button
              to="/"
              variant="ghost"
              size="md"
              fullWidth
              leadingIcon={ArrowRight}
              className="bg-white/10 hover:bg-white/15 text-xs font-semibold text-white hover:text-white"
            >
              <span>العودة لواجهة العملاء</span>
            </Button>
          )}
        </div>
      </aside>

      {/* Main Content Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-[var(--color-surface-canvas)] border-b border-[var(--color-border-hairline)] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sticky top-0 z-[var(--z-sticky-nav)]">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen((prev) => !prev)}
              aria-label={sidebarOpen ? 'إغلاق قائمة الإدارة' : 'فتح قائمة الإدارة'}
              aria-expanded={sidebarOpen}
              className="lg:hidden w-11 h-11 rounded-[var(--radius-btn)] border border-[var(--color-border-hairline)] text-[var(--color-primary)] flex items-center justify-center shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
            >
              <NashkaIcon icon={sidebarOpen ? X : Menu} size="md" tone="primary" />
            </button>
            <nav
              aria-label="مسار التنقل"
              className="text-sm font-semibold text-[var(--color-text-secondary)] truncate"
            >
              <button
                type="button"
                onClick={() => handleTabChange('overview')}
                className="text-[var(--color-primary)] font-bold hover:underline cursor-pointer"
              >
                مركز العمليات
              </button>
              <span className="mx-2 text-[var(--color-text-secondary)]/60" aria-hidden="true">
                /
              </span>
              <span className="text-[var(--color-text-primary)]">
                {ADMIN_NAV_ITEMS.find((item) => item.key === activeTab)?.labelAr}
              </span>
            </nav>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <Button
              to="/apply"
              variant="secondary"
              size="sm"
              className="min-h-[44px] md:min-h-[40px]"
            >
              معاينة نموذج التقديم
            </Button>
            {onSignOut && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                leadingIcon={LogOut}
                onClick={onSignOut}
                aria-label="تسجيل الخروج من الإدارة"
                className="lg:hidden min-h-[44px] md:min-h-[40px] text-[var(--color-text-primary)]"
              >
                <span className="hidden sm:inline">خروج</span>
              </Button>
            )}
          </div>
        </header>

        {/* Mobile Drawer */}
        {sidebarOpen && (
          <div className="lg:hidden bg-[var(--color-midnight-navy)] text-[var(--color-white)] border-b border-white/10 px-4 py-4 space-y-1.5">
            <div className="pb-3 mb-2 border-b border-white/10 flex items-center justify-between gap-2">
              <NashkaLogo variant="dark" size="sm" />
              {adminEmail && (
                <span
                  className="text-xs text-[var(--color-secondary)] truncate font-nums"
                  dir="ltr"
                >
                  {adminEmail}
                </span>
              )}
            </div>
            {ADMIN_NAV_ITEMS.map(({ key, labelAr, Icon }) => {
              const isActive = activeTab === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleTabChange(key)}
                  className={[
                    'w-full min-h-[46px] px-3.5 py-2.5 rounded-xl flex items-center justify-between text-sm font-semibold cursor-pointer',
                    isActive
                      ? 'bg-[var(--color-primary)] text-[var(--color-white)] border border-[var(--color-gold)]/55'
                      : 'text-[var(--color-secondary)] hover:bg-white/10',
                  ].join(' ')}
                >
                  <span className="flex items-center gap-2.5">
                    <NashkaIcon icon={Icon} size="sm" tone="gold" />
                    <span>{labelAr}</span>
                  </span>
                </button>
              );
            })}
            <div className="pt-2 border-t border-white/10 space-y-1">
              {onSignOut && (
                <button
                  type="button"
                  onClick={onSignOut}
                  className="w-full flex items-center gap-2 min-h-[44px] px-3.5 text-sm text-[var(--color-error-border)] hover:text-white cursor-pointer"
                >
                  <NashkaIcon icon={LogOut} size="sm" tone="inherit" />
                  <span>تسجيل الخروج</span>
                </button>
              )}
              <Link
                to="/"
                className="flex items-center gap-2 min-h-[44px] px-3.5 text-sm text-[var(--color-secondary)] hover:text-white"
              >
                <NashkaIcon icon={ArrowRight} size="sm" tone="inherit" />
                <span>العودة لواجهة العملاء</span>
              </Link>
            </div>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
