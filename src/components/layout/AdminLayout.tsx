import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  FileCheck2,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareQuote,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { NashkaLogo } from '../ui/NashkaLogo';
import { AdminButton } from '../admin';

export type AdminTabKey =
  | 'overview'
  | 'applications'
  | 'customers'
  | 'documents'
  | 'testimonials'
  | 'settings';

export type AdminSettingsSubTab =
  | 'team'
  | 'permissions'
  | 'integrations'
  | 'audit'
  | 'diagnostics'
  | 'trash';

export const ADMIN_PRIMARY_NAV_ITEMS: readonly {
  key: AdminTabKey;
  labelAr: string;
  Icon: React.ComponentType<{ size?: number; className?: string }>;
}[] = [
  { key: 'overview', labelAr: 'نظرة عامة', Icon: LayoutDashboard },
  { key: 'applications', labelAr: 'الطلبات', Icon: FolderKanban },
  { key: 'customers', labelAr: 'العملاء', Icon: Users },
  { key: 'documents', labelAr: 'المستندات', Icon: FileCheck2 },
  { key: 'testimonials', labelAr: 'التقييمات', Icon: MessageSquareQuote },
  { key: 'settings', labelAr: 'الإعدادات', Icon: Settings },
] as const;

interface AdminLayoutProps {
  activeTab: AdminTabKey;
  onSelectTab: (tab: AdminTabKey) => void;
  newSubmissionsCount?: number;
  pendingDocsCount?: number;
  adminEmail?: string;
  adminRoleLabelAr?: string;
  settingsSectionLabelAr?: string;
  onSignOut?: () => void;
  children: React.ReactNode;
}

const SIDEBAR_COLLAPSE_KEY = 'nashka_admin_sidebar_collapsed_v1';

export function AdminLayout({
  activeTab,
  onSelectTab,
  newSubmissionsCount = 0,
  pendingDocsCount = 0,
  adminEmail,
  adminRoleLabelAr,
  settingsSectionLabelAr,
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

  const activeNavLabel =
    ADMIN_PRIMARY_NAV_ITEMS.find((item) => item.key === activeTab)?.labelAr || 'نظرة عامة';

  return (
    <div
      className="nashka-admin-root min-h-screen flex flex-col lg:flex-row"
      dir="rtl"
    >
      {/* Desktop Collapsible Sidebar (240px Open / 72px Collapsed per V1.0 §05) */}
      <aside
        className={[
          'hidden lg:flex shrink-0 flex-col bg-[var(--admin-primary-dark)] text-white border-l border-white/10 admin-transition sticky top-0 h-screen',
          collapsed ? 'lg:w-[72px]' : 'lg:w-[240px]',
        ].join(' ')}
      >
        <div className="h-[64px] px-3.5 flex items-center justify-between gap-2 border-b border-white/10 shrink-0">
          {!collapsed && <NashkaLogo variant="dark" size="sm" />}
          <button
            type="button"
            onClick={handleToggleCollapse}
            aria-label={collapsed ? 'توسيع القائمة الجانبية' : 'طي القائمة الجانبية'}
            title={collapsed ? 'توسيع القائمة' : 'طي القائمة'}
            className="w-9 h-9 rounded-[var(--admin-radius-btn)] bg-white/10 hover:bg-white/20 text-[var(--admin-gold)] flex items-center justify-center shrink-0 cursor-pointer admin-transition mx-auto lg:mx-0"
          >
            {collapsed ? (
              <ChevronLeft size={18} aria-hidden="true" />
            ) : (
              <ChevronRight size={18} aria-hidden="true" />
            )}
          </button>
        </div>

        {!collapsed && adminEmail && (
          <div className="px-4 py-3 border-b border-white/10">
            <p className="text-[12px] font-semibold text-white/90 truncate font-en" dir="ltr">
              {adminEmail}
            </p>
            {adminRoleLabelAr && (
              <p className="text-[12px] text-[var(--admin-gold)] font-semibold mt-0.5 truncate">
                {adminRoleLabelAr}
              </p>
            )}
          </div>
        )}

        <nav aria-label="القائمة الرئيسية للوحة الإدارة" className="flex-1 p-2.5 space-y-1 overflow-y-auto">
          {ADMIN_PRIMARY_NAV_ITEMS.map(({ key, labelAr, Icon }) => {
            const isActive = activeTab === key;
            // §06: Show badges ONLY when items require genuine operational action
            const badgeCount =
              key === 'applications'
                ? newSubmissionsCount
                : key === 'documents'
                ? pendingDocsCount
                : 0;
            return (
              <button
                key={key}
                type="button"
                onClick={() => handleTabChange(key)}
                title={collapsed ? labelAr : undefined}
                aria-current={isActive ? 'page' : undefined}
                className={[
                  'w-full min-h-[44px] px-3 py-2 rounded-[var(--admin-radius-btn)] flex items-center justify-between text-[14px] font-semibold admin-transition cursor-pointer relative',
                  isActive
                    ? 'bg-[var(--admin-primary)] text-white border border-[var(--admin-gold)]/60'
                    : 'text-white/80 hover:bg-white/10 hover:text-white border border-transparent',
                ].join(' ')}
              >
                <span
                  className={[
                    'flex items-center gap-2.5 min-w-0',
                    collapsed ? 'mx-auto' : '',
                  ].join(' ')}
                >
                  <Icon
                    size={20}
                    className={
                      isActive ? 'text-[var(--admin-gold)] shrink-0' : 'text-[var(--admin-gold)]/90 shrink-0'
                    }
                    aria-hidden="true"
                  />
                  {!collapsed && <span className="truncate">{labelAr}</span>}
                </span>
                {!collapsed && badgeCount > 0 && (
                  <span
                    className="text-[12px] font-bold font-nums px-1.5 py-0.5 rounded bg-white/15 text-[var(--admin-gold)] shrink-0"
                    title="عناصر بانتظار إجراء"
                  >
                    {badgeCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-2.5 border-t border-white/10 space-y-2 shrink-0">
          {onSignOut && (
            <button
              type="button"
              onClick={onSignOut}
              title="تسجيل الخروج"
              className="w-full min-h-[40px] px-3 py-2 rounded-[var(--admin-radius-btn)] bg-white/10 hover:bg-[var(--admin-danger)] border border-white/15 text-[13px] font-semibold text-white flex items-center justify-center gap-2 admin-transition cursor-pointer"
            >
              <LogOut size={16} aria-hidden="true" />
              {!collapsed && <span>تسجيل الخروج</span>}
            </button>
          )}
          {!collapsed && (
            <Link
              to="/"
              className="w-full min-h-[38px] px-3 py-1.5 rounded-[var(--admin-radius-btn)] bg-white/5 hover:bg-white/15 text-[12px] font-semibold text-white/90 flex items-center justify-center gap-2 admin-transition"
            >
              <ArrowRight size={15} aria-hidden="true" />
              <span>واجهة العملاء</span>
            </Link>
          )}
        </div>
      </aside>

      {/* Main Content Workspace (Full-Width Flex) */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-[64px] bg-[var(--admin-surface)] border-b border-[var(--admin-border)] px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen((prev) => !prev)}
              aria-label={sidebarOpen ? 'إغلاق قائمة الإدارة' : 'فتح قائمة الإدارة'}
              aria-expanded={sidebarOpen}
              title={sidebarOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
              className="lg:hidden w-10 h-10 rounded-[var(--admin-radius-btn)] border border-[var(--admin-border)] text-[var(--admin-primary)] flex items-center justify-center shrink-0 cursor-pointer"
            >
              {sidebarOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
            </button>

            <nav
              aria-label="مسار التنقل"
              className="text-[14px] font-semibold text-[var(--admin-text-secondary)] truncate flex items-center gap-2"
            >
              <button
                type="button"
                onClick={() => handleTabChange('overview')}
                className="text-[var(--admin-primary)] font-bold hover:underline cursor-pointer"
              >
                إدارة نشكا
              </button>
              <span aria-hidden="true">/</span>
              <span className="text-[var(--admin-text-primary)] font-bold truncate">
                {activeNavLabel}
              </span>
              {activeTab === 'settings' && settingsSectionLabelAr && (
                <>
                  <span aria-hidden="true">/</span>
                  <span className="text-[var(--admin-text-secondary)] truncate">
                    {settingsSectionLabelAr}
                  </span>
                </>
              )}
            </nav>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/crm"
              className="hidden md:inline-flex items-center justify-center min-h-[36px] px-3 py-1.5 rounded-[var(--admin-radius-btn)] bg-[var(--admin-primary)] hover:bg-[var(--admin-primary-dark)] text-[13px] font-bold text-white admin-transition"
            >
              بوابة العملاء والطلبات
            </Link>
            <Link
              to="/apply"
              className="hidden sm:inline-flex items-center justify-center min-h-[36px] px-3 py-1.5 rounded-[var(--admin-radius-btn)] border border-[var(--admin-border)] bg-[var(--admin-surface)] hover:bg-[var(--admin-surface-muted)] text-[13px] font-semibold text-[var(--admin-text-primary)] admin-transition"
            >
              معاينة التقديم
            </Link>
            {onSignOut && (
              <AdminButton
                variant="secondary"
                size="sm"
                leadingIcon={LogOut}
                onClick={onSignOut}
                aria-label="تسجيل الخروج"
                className="lg:hidden"
              >
                <span className="hidden sm:inline">خروج</span>
              </AdminButton>
            )}
          </div>
        </header>

        {/* Mobile Drawer */}
        {sidebarOpen && (
          <div className="lg:hidden bg-[var(--admin-primary-dark)] text-white border-b border-white/10 px-4 py-4 space-y-1.5">
            <div className="pb-3 mb-2 border-b border-white/10 flex items-center justify-between gap-2">
              <NashkaLogo variant="dark" size="sm" />
              {adminEmail && (
                <span className="text-[12px] text-white/80 truncate font-en" dir="ltr">
                  {adminEmail}
                </span>
              )}
            </div>
            {ADMIN_PRIMARY_NAV_ITEMS.map(({ key, labelAr, Icon }) => {
              const isActive = activeTab === key;
              const badgeCount =
                key === 'applications'
                  ? newSubmissionsCount
                  : key === 'documents'
                  ? pendingDocsCount
                  : 0;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleTabChange(key)}
                  className={[
                    'w-full min-h-[44px] px-3.5 py-2 rounded-[var(--admin-radius-btn)] flex items-center justify-between text-[14px] font-semibold cursor-pointer',
                    isActive
                      ? 'bg-[var(--admin-primary)] text-white border border-[var(--admin-gold)]/55'
                      : 'text-white/85 hover:bg-white/10',
                  ].join(' ')}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon size={20} className="text-[var(--admin-gold)]" aria-hidden="true" />
                    <span>{labelAr}</span>
                  </span>
                  {badgeCount > 0 && (
                    <span className="text-[12px] font-bold font-nums px-1.5 py-0.5 rounded bg-white/15 text-[var(--admin-gold)]">
                      {badgeCount}
                    </span>
                  )}
                </button>
              );
            })}
            <div className="pt-2 border-t border-white/10 space-y-1">
              {onSignOut && (
                <button
                  type="button"
                  onClick={onSignOut}
                  className="w-full flex items-center gap-2 min-h-[42px] px-3.5 text-[13px] font-semibold text-white/90 hover:text-white cursor-pointer"
                >
                  <LogOut size={16} aria-hidden="true" />
                  <span>تسجيل الخروج</span>
                </button>
              )}
              <Link
                to="/"
                className="flex items-center gap-2 min-h-[42px] px-3.5 text-[13px] text-white/80 hover:text-white"
              >
                <ArrowRight size={16} aria-hidden="true" />
                <span>العودة لواجهة العملاء</span>
              </Link>
            </div>
          </div>
        )}

        {/* §04: Workspace Padding 16px Mobile, 24px Desktop */}
        <main className="flex-1 p-4 lg:p-6 w-full min-w-0">{children}</main>
      </div>
    </div>
  );
}
