import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  FolderKanban,
  Home,
  Inbox,
  LogOut,
  Settings,
  ShieldAlert,
  Users,
  X,
} from 'lucide-react';
import {
  FirebaseAdminAuthProvider,
  useAdminAuth,
} from '../../context/AdminAuthContext';
import { NashkaLogo } from '../../components/ui/NashkaLogo';
import { AdminApplicationRecord } from '../../types/admin';
import {
  CrmCustomer,
  CrmNavKey,
  CrmPayment,
  CrmVisaOrder,
  CrmWorkspaceSettings,
} from '../../types/crm';
import { CRM_NAV_ITEMS, CRM_ORDER_STATUS_META } from '../../utils/crmHelpers';
import {
  buildDefaultCrmSettings,
  fetchCrmSettings,
  subscribeCrmCustomers,
  subscribeCrmOrders,
  subscribeCrmPayments,
} from '../../services/crmService';
import { subscribeToAdminApplications } from '../../services/applicationService';
import { CrmHomeView } from './components/CrmHomeView';
import { CrmIncomingView } from './components/CrmIncomingView';
import { CrmCustomersView } from './components/CrmCustomersView';
import { CrmOrdersView } from './components/CrmOrdersView';
import { CrmPaymentsView } from './components/CrmPaymentsView';
import { CrmSettingsView } from './components/CrmSettingsView';
import { CrmOrderDetailDrawer } from './components/CrmOrderDetailDrawer';
import {
  CustomerFormModal,
  OrderFormModal,
  RecordPaymentModal,
} from './components/CrmModals';

const NAV_ICONS: Record<CrmNavKey, React.ComponentType<{ size?: number; className?: string }>> = {
  home: Home,
  incoming: Inbox,
  customers: Users,
  orders: FolderKanban,
  payments: CreditCard,
  settings: Settings,
};

const SIDEBAR_KEY = 'nashka_crm_sidebar_collapsed_v1';

interface ToastState {
  id: number;
  tone: 'success' | 'error';
  message: string;
}

function CrmWorkspaceInner() {
  const {
    user,
    authReady,
    isSigningIn,
    isAuthorizedAdmin,
    isSuperAdmin,
    adminRoleLabelAr,
    authError,
    signInWithGoogle,
    signOutAdmin,
  } = useAdminAuth();

  const [activeNav, setActiveNav] = useState<CrmNavKey>('home');
  const [boardPreset, setBoardPreset] = useState<
    'all' | 'new' | 'in_progress' | 'needs_action' | 'issued'
  >('all');
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(SIDEBAR_KEY) === '1';
    } catch {
      return false;
    }
  });

  // Live Firestore State
  const [customers, setCustomers] = useState<CrmCustomer[]>([]);
  const [orders, setOrders] = useState<CrmVisaOrder[]>([]);
  const [payments, setPayments] = useState<CrmPayment[]>([]);
  const [websiteApplications, setWebsiteApplications] = useState<AdminApplicationRecord[]>([]);
  const [settings, setSettings] = useState<CrmWorkspaceSettings>(() => buildDefaultCrmSettings());
  const [dataLoading, setDataLoading] = useState(true);

  // Active Drawers / Modals
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [showNewCustomerModal, setShowNewCustomerModal] = useState(false);
  const [showNewOrderModal, setShowNewOrderModal] = useState(false);
  const [orderDefaultCustomer, setOrderDefaultCustomer] = useState<CrmCustomer | null>(null);
  const [paymentTargetOrder, setPaymentTargetOrder] = useState<CrmVisaOrder | null>(null);

  // Toast Feedback
  const [toast, setToast] = useState<ToastState | null>(null);

  const notify = useCallback((message: string) => {
    setToast({ id: Date.now(), tone: 'success', message });
  }, []);

  const notifyError = useCallback((message: string) => {
    setToast({ id: Date.now(), tone: 'error', message });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Toggle sidebar persistence
  const toggleSidebar = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_KEY, next ? '1' : '0');
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  // Subscribe to CRM collections once authorized
  useEffect(() => {
    if (!authReady || !isAuthorizedAdmin) {
      setCustomers([]);
      setOrders([]);
      setPayments([]);
      setWebsiteApplications([]);
      setDataLoading(false);
      return;
    }

    setDataLoading(true);
    let readyCount = 0;
    const markReady = () => {
      readyCount += 1;
      if (readyCount >= 2) setDataLoading(false);
    };

    const unsubCustomers = subscribeCrmCustomers(
      (rows) => {
        setCustomers(rows);
        markReady();
      },
      (msg) => {
        notifyError(msg);
        markReady();
      }
    );

    const unsubOrders = subscribeCrmOrders(
      (rows) => {
        setOrders(rows);
        markReady();
      },
      (msg) => {
        notifyError(msg);
        markReady();
      }
    );

    const unsubPayments = subscribeCrmPayments(
      (rows) => setPayments(rows),
      (msg) => notifyError(msg)
    );

    let unsubApps: (() => void) | null = null;
    try {
      unsubApps = subscribeToAdminApplications(
        (apps) => setWebsiteApplications(apps),
        () => {
          // Graceful fallback if staff role doesn't have direct website applications feed
          setWebsiteApplications([]);
        }
      );
    } catch {
      setWebsiteApplications([]);
    }

    void fetchCrmSettings()
      .then((loaded) => setSettings(loaded))
      .catch(() => {
        // Keep defaults if settings doc not initialized yet
      });

    return () => {
      unsubCustomers();
      unsubOrders();
      unsubPayments();
      if (unsubApps) unsubApps();
    };
  }, [authReady, isAuthorizedAdmin, notifyError]);

  const activeOrder = useMemo(
    () => (selectedOrderId ? orders.find((o) => o.id === selectedOrderId) || null : null),
    [orders, selectedOrderId]
  );

  const activeCustomer = useMemo(
    () =>
      selectedCustomerId ? customers.find((c) => c.id === selectedCustomerId) || null : null,
    [customers, selectedCustomerId]
  );

  const incomingAppsCount = useMemo(() => {
    const linkedIds = new Set(orders.map((o) => o.linkedApplicationId).filter(Boolean));
    const pendingWeb = websiteApplications.filter((a) => !a.softDelete && !linkedIds.has(a.id)).length;
    const receivedCrm = orders.filter((o) => o.status === 'received').length;
    return pendingWeb + receivedCrm;
  }, [websiteApplications, orders]);

  const needsActionCount = useMemo(
    () => orders.filter((o) => CRM_ORDER_STATUS_META[o.status].boardGroup === 'needs_action').length,
    [orders]
  );

  const handleNavigate = (
    tab: CrmNavKey,
    preset?: 'all' | 'new' | 'in_progress' | 'needs_action' | 'issued'
  ) => {
    setActiveNav(tab);
    if (preset) setBoardPreset(preset);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenNewOrder = (customer?: CrmCustomer | null) => {
    setOrderDefaultCustomer(customer || null);
    setShowNewOrderModal(true);
  };

  // Loading auth state
  if (!authReady) {
    return (
      <div id="crm-app" dir="rtl" className="crm-gate">
        <div className="crm-gate-card">
          <div className="crm-spinner" aria-hidden="true" />
          <p className="crm-gate-text">جاري التحقق من جلسة العمل...</p>
        </div>
      </div>
    );
  }

  // Auth Gate — Google Sign-In required
  if (!user || !isAuthorizedAdmin) {
    return (
      <div id="crm-app" dir="rtl" className="crm-gate">
        <div className="crm-gate-card">
          <div className="crm-gate-logo">
            <NashkaLogo variant="light" size="md" />
          </div>
          <h1 className="crm-gate-title">بوابة إدارة طلبات التأشيرات والعملاء</h1>
          <p className="crm-gate-desc">
            بيئة تشغيل داخلية لفريق نشكا للسياحة لإدارة العملاء والمستفيدين وطلبات التأشيرات
            والمدفوعات والمستندات. يرجى تسجيل الدخول بحساب Google المعتمد.
          </p>

          {user && !isAuthorizedAdmin && (
            <div className="crm-alert crm-alert--danger" role="alert">
              <ShieldAlert size={19} className="shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <strong>حساب غير مصرح له:</strong> الحساب{' '}
                <span className="font-en" dir="ltr">
                  {user.email}
                </span>{' '}
                غير مضاف ضمن فريق نشكا المعتمد. يمكنك تسجيل الخروج والدخول بالحساب المعتمد.
              </div>
            </div>
          )}

          {authError && (
            <div className="crm-alert crm-alert--danger" role="alert">
              <span>{authError}</span>
            </div>
          )}

          <div className="crm-gate-actions">
            <button
              type="button"
              onClick={signInWithGoogle}
              disabled={isSigningIn}
              className="crm-btn crm-btn--primary crm-btn--full"
            >
              <span>{isSigningIn ? 'جاري تسجيل الدخول...' : 'تسجيل الدخول عبر Google'}</span>
            </button>

            {user && !isAuthorizedAdmin && (
              <button
                type="button"
                onClick={signOutAdmin}
                className="crm-btn crm-btn--secondary crm-btn--full"
              >
                <LogOut size={17} aria-hidden="true" />
                <span>تسجيل الخروج وتبديل الحساب</span>
              </button>
            )}

            <div className="crm-gate-links">
              <Link to="/admin" className="crm-inline-link">
                لوحة الإدارة الأساسية
              </Link>
              <span aria-hidden="true">•</span>
              <Link to="/" className="crm-inline-link">
                العودة للموقع
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const activeNavMeta = CRM_NAV_ITEMS.find((i) => i.key === activeNav) || CRM_NAV_ITEMS[0];

  return (
    <div id="crm-app" dir="rtl" className="crm-shell">
      {/* Desktop RTL Sidebar */}
      <aside className={`crm-sidebar ${sidebarCollapsed ? 'crm-sidebar--collapsed' : ''}`}>
        <div className="crm-sidebar-brand">
          {!sidebarCollapsed && <NashkaLogo variant="dark" size="sm" />}
          <button
            type="button"
            onClick={toggleSidebar}
            className="crm-sidebar-toggle"
            aria-label={sidebarCollapsed ? 'توسيع القائمة' : 'طي القائمة'}
            title={sidebarCollapsed ? 'توسيع القائمة' : 'طي القائمة'}
          >
            {sidebarCollapsed ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}
          </button>
        </div>

        {!sidebarCollapsed && user.email && (
          <div className="crm-sidebar-user">
            <div className="crm-sidebar-email font-en" dir="ltr">
              {user.email}
            </div>
            {adminRoleLabelAr && <div className="crm-sidebar-role">{adminRoleLabelAr}</div>}
          </div>
        )}

        <nav className="crm-sidebar-nav" aria-label="التنقل الرئيسي">
          {CRM_NAV_ITEMS.map(({ key, labelAr }) => {
            const Icon = NAV_ICONS[key];
            const isActive = activeNav === key;
            const badge =
              key === 'incoming'
                ? incomingAppsCount
                : key === 'orders'
                ? needsActionCount
                : 0;
            return (
              <button
                key={key}
                type="button"
                onClick={() => handleNavigate(key)}
                title={sidebarCollapsed ? labelAr : undefined}
                aria-current={isActive ? 'page' : undefined}
                className={`crm-nav-btn ${isActive ? 'crm-nav-btn--active' : ''}`}
              >
                <span className="crm-nav-btn-main">
                  <Icon size={20} className="crm-nav-icon" aria-hidden="true" />
                  {!sidebarCollapsed && <span className="truncate">{labelAr}</span>}
                </span>
                {!sidebarCollapsed && badge > 0 && (
                  <span
                    className={`crm-nav-badge ${key === 'orders' ? 'crm-nav-badge--amber' : ''}`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="crm-sidebar-foot">
          <button
            type="button"
            onClick={signOutAdmin}
            className="crm-sidebar-foot-btn crm-sidebar-foot-btn--danger"
            title="تسجيل الخروج"
          >
            <LogOut size={16} aria-hidden="true" />
            {!sidebarCollapsed && <span>تسجيل الخروج</span>}
          </button>
          {!sidebarCollapsed && (
            <Link to="/admin" className="crm-sidebar-foot-btn">
              <ArrowRight size={15} aria-hidden="true" />
              <span>لوحة الإدارة الأساسية</span>
            </Link>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="crm-main-wrap">
        <header className="crm-topbar">
          <div className="crm-topbar-right">
            <span className="crm-topbar-brand">نشكا</span>
            <span className="crm-topbar-sep" aria-hidden="true">
              /
            </span>
            <span className="crm-topbar-current">{activeNavMeta.labelAr}</span>
          </div>

          <div className="crm-topbar-actions">
            <Link to="/" className="crm-btn crm-btn--secondary crm-btn--sm crm-hide-xs">
              واجهة العملاء
            </Link>
            <button
              type="button"
              onClick={signOutAdmin}
              className="crm-icon-btn crm-show-mobile"
              aria-label="تسجيل الخروج"
              title="تسجيل الخروج"
            >
              <LogOut size={18} aria-hidden="true" />
            </button>
          </div>
        </header>

        <main className="crm-content">
          {dataLoading ? (
            <div className="crm-card crm-loading-card">
              <div className="crm-spinner" aria-hidden="true" />
              <p className="crm-muted m-0">جاري تحميل بيانات العملاء والطلبات...</p>
            </div>
          ) : (
            <>
              {activeNav === 'home' && (
                <CrmHomeView
                  customers={customers}
                  orders={orders}
                  incomingAppsCount={incomingAppsCount}
                  onNavigate={handleNavigate}
                  onOpenOrder={(o) => setSelectedOrderId(o.id)}
                  onNewCustomer={() => setShowNewCustomerModal(true)}
                  onNewOrder={() => handleOpenNewOrder(null)}
                />
              )}

              {activeNav === 'incoming' && (
                <CrmIncomingView
                  websiteApplications={websiteApplications}
                  customers={customers}
                  orders={orders}
                  onOpenOrder={(o) => setSelectedOrderId(o.id)}
                  onConverted={(msg, order) => {
                    notify(msg);
                    setSelectedOrderId(order.id);
                  }}
                  onError={notifyError}
                />
              )}

              {activeNav === 'customers' && (
                <CrmCustomersView
                  customers={customers}
                  orders={orders}
                  activeCustomer={activeCustomer}
                  onSelectCustomer={(c) => setSelectedCustomerId(c?.id || null)}
                  onAddCustomer={() => setShowNewCustomerModal(true)}
                  onCreateOrderForCustomer={(c) => handleOpenNewOrder(c)}
                  onOpenOrder={(o) => setSelectedOrderId(o.id)}
                  onNotify={notify}
                  onError={notifyError}
                />
              )}

              {activeNav === 'orders' && (
                <CrmOrdersView
                  orders={orders}
                  boardPreset={boardPreset}
                  onBoardPresetChange={setBoardPreset}
                  onOpenOrder={(o) => setSelectedOrderId(o.id)}
                  onNewOrder={() => handleOpenNewOrder(null)}
                />
              )}

              {activeNav === 'payments' && (
                <CrmPaymentsView
                  orders={orders}
                  payments={payments}
                  onRecordPayment={(o) => setPaymentTargetOrder(o)}
                  onOpenOrder={(o) => setSelectedOrderId(o.id)}
                />
              )}

              {activeNav === 'settings' && (
                <CrmSettingsView
                  settings={settings}
                  onSaved={(next) => setSettings(next)}
                  onNotify={notify}
                  onError={notifyError}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Fixed Mobile Bottom Navigation (Exact 6 Labels) */}
      <nav className="crm-bottom-nav" aria-label="التنقل السفلي للهاتف">
        {CRM_NAV_ITEMS.map(({ key, labelAr }) => {
          const Icon = NAV_ICONS[key];
          const isActive = activeNav === key;
          const badge =
            key === 'incoming' ? incomingAppsCount : key === 'orders' ? needsActionCount : 0;
          return (
            <button
              key={key}
              type="button"
              onClick={() => handleNavigate(key)}
              aria-current={isActive ? 'page' : undefined}
              className={`crm-bnav-btn ${isActive ? 'crm-bnav-btn--active' : ''}`}
            >
              <span className="crm-bnav-icon-wrap">
                <Icon size={19} aria-hidden="true" />
                {badge > 0 && <span className="crm-bnav-dot">{badge > 9 ? '9+' : badge}</span>}
              </span>
              <span className="crm-bnav-label">{labelAr}</span>
            </button>
          );
        })}
      </nav>

      {/* Toast Notification */}
      {toast && (
        <div
          role={toast.tone === 'error' ? 'alert' : 'status'}
          className={`crm-toast ${toast.tone === 'error' ? 'crm-toast--error' : 'crm-toast--success'}`}
        >
          <div className="flex items-center gap-2 min-w-0">
            {toast.tone === 'error' ? (
              <ShieldAlert size={18} className="shrink-0" aria-hidden="true" />
            ) : (
              <CheckCircle2 size={18} className="shrink-0" aria-hidden="true" />
            )}
            <span className="text-[13.5px] font-bold">{toast.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="crm-toast-close"
            aria-label="إغلاق الإشعار"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Modals & Order Detail Drawer */}
      <CustomerFormModal
        open={showNewCustomerModal}
        onClose={() => setShowNewCustomerModal(false)}
        existingCustomers={customers}
        onCreated={(customer) => {
          notify(`تم إضافة العميل «${customer.fullName}» بنجاح.`);
          setActiveNav('customers');
          setSelectedCustomerId(customer.id);
        }}
        onOpenExistingCustomer={(customer) => {
          setShowNewCustomerModal(false);
          setActiveNav('customers');
          setSelectedCustomerId(customer.id);
        }}
      />

      <OrderFormModal
        open={showNewOrderModal}
        onClose={() => setShowNewOrderModal(false)}
        customers={customers}
        defaultCustomer={orderDefaultCustomer}
        defaultPrices={settings.defaultVisaPricesEgp}
        onCreated={(order) => {
          notify(`تم إنشاء طلب التأشيرة ${order.orderCode} بنجاح.`);
          setSelectedOrderId(order.id);
        }}
        onRequestNewCustomer={() => {
          setShowNewOrderModal(false);
          setShowNewCustomerModal(true);
        }}
      />

      <RecordPaymentModal
        open={Boolean(paymentTargetOrder)}
        onClose={() => setPaymentTargetOrder(null)}
        order={paymentTargetOrder}
        onRecorded={() => {
          notify('تم تسجيل الدفعة وتحديث المتبقي بنجاح.');
        }}
      />

      <CrmOrderDetailDrawer
        order={activeOrder}
        payments={payments}
        settings={settings}
        isSuperAdmin={isSuperAdmin}
        onClose={() => setSelectedOrderId(null)}
        onRecordPayment={(order) => setPaymentTargetOrder(order)}
        onNotify={notify}
        onError={notifyError}
      />
    </div>
  );
}

export function CrmPortalPage() {
  return (
    <FirebaseAdminAuthProvider>
      <CrmWorkspaceInner />
    </FirebaseAdminAuthProvider>
  );
}
