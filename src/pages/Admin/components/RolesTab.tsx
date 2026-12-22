import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Shield,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  ADMIN_ROLE_LABELS_AR,
  ADMIN_ROLES_MATRIX,
  ASSIGNABLE_ROLE_OPTIONS,
} from '../../../constants/content';
import { BOOTSTRAPPED_SUPER_ADMIN_EMAIL } from '../../../firebase';
import {
  AdminPermissions,
  AdminRole,
  AssignableStaffRole,
  StaffDirectoryEntry,
} from '../../../types/admin';
import { NashkaIcon } from '../../../components/ui/NashkaIcon';
import {
  ActionMenu,
  AdminBadge,
  AdminButton,
  ConfirmDialog,
  InlineAlert,
  SearchBar,
  SectionCard,
  useNotificationCenter,
} from '../../../components/admin';
import { AdminSlideOverDrawer } from './AdminSlideOverDrawer';

interface RolesTabProps {
  mode?: 'team' | 'permissions' | 'both';
  canManageUsers: boolean;
  staffEntries: StaffDirectoryEntry[];
  staffEmailInput: string;
  staffNameInput: string;
  staffRoleInput: AssignableStaffRole;
  isSavingStaff: boolean;
  staffFeedback: { type: 'ok' | 'err'; text: string } | null;
  onStaffEmailChange: (val: string) => void;
  onStaffNameChange: (val: string) => void;
  onStaffRoleChange: (val: AssignableStaffRole) => void;
  onSaveStaffMember: (e: React.FormEvent) => Promise<boolean>;
  onUpdateStaffRole: (entry: StaffDirectoryEntry, nextRole: AssignableStaffRole) => Promise<void>;
  onRemoveStaffMember: (entry: StaffDirectoryEntry) => Promise<void>;
}

export const PERMISSION_LABELS_AR: { key: keyof AdminPermissions; labelAr: string }[] = [
  { key: 'viewApplications', labelAr: 'عرض الطلبات' },
  { key: 'updateApplicationStatus', labelAr: 'تحديث الحالة' },
  { key: 'reviewDocuments', labelAr: 'مراجعة المستندات' },
  { key: 'manageCustomers', labelAr: 'إدارة العملاء' },
  { key: 'managePayments', labelAr: 'المدفوعات' },
  { key: 'manageUsersAndRoles', labelAr: 'إدارة الصلاحيات' },
  { key: 'deleteOrders', labelAr: 'حذف الطلبات' },
  { key: 'deleteCustomers', labelAr: 'حذف العملاء' },
  { key: 'softDeleteRecords', labelAr: 'نقل للمحذوفات' },
  { key: 'restoreTrash', labelAr: 'استعادة المحذوفات' },
  { key: 'permanentPurge', labelAr: 'حذف نهائي دائم' },
  { key: 'exportData', labelAr: 'تصدير البيانات' },
  { key: 'manageIntegrations', labelAr: 'إدارة التكاملات' },
  { key: 'viewAuditLogs', labelAr: 'سجل النشاط' },
];

function PermissionCellBadge({ allowed }: { allowed: boolean }) {
  if (allowed) {
    return (
      <AdminBadge tone="success" label="مسموح" icon={Check} />
    );
  }
  return <AdminBadge tone="neutral" label="غير مصرح" />;
}

export function RolesTab({
  mode = 'both',
  canManageUsers,
  staffEntries,
  staffEmailInput,
  staffNameInput,
  staffRoleInput,
  isSavingStaff,
  staffFeedback,
  onStaffEmailChange,
  onStaffNameChange,
  onStaffRoleChange,
  onSaveStaffMember,
  onUpdateStaffRole,
  onRemoveStaffMember,
}: RolesTabProps) {
  const { notify } = useNotificationCenter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [removeTarget, setRemoveTarget] = useState<StaffDirectoryEntry | null>(null);
  const [isRemoving, setIsRemoving] = useState(false);
  const [expandedRoleCards, setExpandedRoleCards] = useState<Record<string, boolean>>({
    [AdminRole.SUPER_ADMIN]: true,
  });

  const filteredStaff = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return staffEntries;
    return staffEntries.filter(
      (entry) =>
        entry.displayName.toLowerCase().includes(q) ||
        entry.email.toLowerCase().includes(q) ||
        ADMIN_ROLE_LABELS_AR[entry.role].toLowerCase().includes(q)
    );
  }, [staffEntries, searchQuery]);

  const toggleRoleAccordion = (role: string) => {
    setExpandedRoleCards((prev) => ({
      ...prev,
      [role]: !prev[role],
    }));
  };

  const handleSubmitStaff = async (e: React.FormEvent) => {
    const saved = await onSaveStaffMember(e);
    if (saved) {
      setDrawerOpen(false);
      notify({
        type: 'success',
        title: 'تم حفظ بيانات العضو في دليل الفريق',
      });
    }
  };

  const handleConfirmRemove = async () => {
    if (!removeTarget) return;
    setIsRemoving(true);
    try {
      await onRemoveStaffMember(removeTarget);
      notify({
        type: 'success',
        title: `تم سحب صلاحية ${removeTarget.displayName}`,
        message: 'تم إيقاف وصول الحساب مع الإبقاء على سجلات التدقيق التاريخية.',
      });
      setRemoveTarget(null);
    } finally {
      setIsRemoving(false);
    }
  };

  const showTeamSection = mode === 'team' || mode === 'both';
  const showPermissionsSection = mode === 'permissions' || mode === 'both';

  return (
    <div className="space-y-6">
      {showTeamSection && (
        <SectionCard
          title="فريق العمل"
          subtitle="إدارة أعضاء الفريق المصرح لهم وتعيين الأدوار الوظيفية بدقة عبر حسابات Google المعتمدة."
          icon={Users}
          actions={
            <div className="flex items-center gap-2">
              <AdminBadge
                tone="primary"
                label={`أعضاء الفريق: ${staffEntries.length + 1}`}
              />
              {canManageUsers && (
                <AdminButton
                  variant="primary"
                  size="sm"
                  leadingIcon={UserPlus}
                  onClick={() => setDrawerOpen(true)}
                >
                  <span>إضافة عضو جديد</span>
                </AdminButton>
              )}
            </div>
          }
        >
          <div className="space-y-4">
            {!canManageUsers && (
              <InlineAlert
                type="info"
                title="صلاحية عرض فقط"
                message="تقتصر صلاحية إضافة الأعضاء وتعديل أو إزالة أدوار فريق العمل على حساب المدير العام المعتمد فقط."
              />
            )}

            {staffFeedback && !drawerOpen && (
              <InlineAlert
                type={staffFeedback.type === 'ok' ? 'success' : 'error'}
                title={staffFeedback.text}
              />
            )}

            <div className="max-w-md">
              <SearchBar
                value={searchQuery}
                onChange={setSearchQuery}
                placeholder="ابحث بالاسم أو البريد الإلكتروني أو الدور..."
                ariaLabel="البحث في أعضاء فريق العمل"
              />
            </div>

            {/* Desktop Team Table */}
            <div className="hidden md:block overflow-x-auto border border-[var(--admin-border)] rounded-[var(--admin-radius-card)]">
              <table className="w-full text-right text-[13px]">
                <thead className="bg-[var(--admin-surface-muted)] border-b border-[var(--admin-border)] text-[12px] font-semibold text-[var(--admin-text-secondary)]">
                  <tr>
                    <th className="py-3 px-4">الاسم</th>
                    <th className="py-3 px-4">البريد الإلكتروني</th>
                    <th className="py-3 px-4">الدور</th>
                    <th className="py-3 px-4 w-[130px]">الإجراء / الحالة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  <tr className="bg-[var(--admin-surface-muted)]/60">
                    <td className="py-3 px-4 font-bold text-[var(--admin-primary-dark)]">
                      الحساب الرئيسي للنظام
                    </td>
                    <td className="py-3 px-4 font-nums text-[var(--admin-text-primary)] text-right" dir="ltr">
                      {BOOTSTRAPPED_SUPER_ADMIN_EMAIL}
                    </td>
                    <td className="py-3 px-4 font-semibold text-[var(--admin-text-primary)]">
                      {ADMIN_ROLE_LABELS_AR[AdminRole.SUPER_ADMIN]}
                    </td>
                    <td className="py-3 px-4">
                      <AdminBadge tone="primary" label="حساب محمي" icon={Shield} />
                    </td>
                  </tr>

                  {filteredStaff.length === 0 ? (
                    <tr>
                      <td
                        colSpan={4}
                        className="py-8 px-4 text-center text-[13px] text-[var(--admin-text-secondary)]"
                      >
                        {staffEntries.length === 0
                          ? 'لم يتم إضافة موظفين آخرين بعد. استخدم زر «إضافة عضو جديد» لتفويض صلاحيات الفريق.'
                          : 'لا توجد نتائج مطابقة لبحثك في قائمة الفريق.'}
                      </td>
                    </tr>
                  ) : (
                    filteredStaff.map((entry) => (
                      <tr key={entry.staffKey} className="hover:bg-[var(--admin-surface-muted)] admin-transition">
                        <td className="py-3 px-4 font-semibold text-[var(--admin-text-primary)]">
                          {entry.displayName}
                        </td>
                        <td
                          className="py-3 px-4 font-nums text-[var(--admin-text-secondary)] text-right"
                          dir="ltr"
                        >
                          {entry.email}
                        </td>
                        <td className="py-3 px-4">
                          {canManageUsers ? (
                            <select
                              aria-label={`تغيير دور ${entry.displayName}`}
                              value={entry.role}
                              onChange={(e) =>
                                void onUpdateStaffRole(entry, e.target.value as AssignableStaffRole)
                              }
                              className="admin-field h-9 px-3 text-[13px] font-semibold"
                            >
                              {ASSIGNABLE_ROLE_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.labelAr}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span className="font-semibold text-[var(--admin-text-secondary)]">
                              {ADMIN_ROLE_LABELS_AR[entry.role]}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          {canManageUsers ? (
                            <ActionMenu
                              label={`إجراءات ${entry.displayName}`}
                              items={[
                                {
                                  id: 'revoke',
                                  label: 'إزالة الصلاحية',
                                  icon: Trash2,
                                  destructive: true,
                                  onSelect: () => setRemoveTarget(entry),
                                },
                              ]}
                            />
                          ) : (
                            <span className="text-[12px] text-[var(--admin-text-secondary)]">
                              للعرض فقط
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Mobile Team Cards */}
            <div className="md:hidden space-y-3">
              <div className="p-4 rounded-[var(--admin-radius-card)] bg-[var(--admin-surface-muted)] border border-[var(--admin-border)] space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[14px] font-bold text-[var(--admin-primary-dark)]">
                      الحساب الرئيسي للنظام
                    </p>
                    <p
                      className="text-[12px] text-[var(--admin-text-secondary)] font-nums text-right mt-0.5"
                      dir="ltr"
                    >
                      {BOOTSTRAPPED_SUPER_ADMIN_EMAIL}
                    </p>
                  </div>
                  <span className="text-[12px] font-bold text-[var(--admin-text-primary)]">
                    {ADMIN_ROLE_LABELS_AR[AdminRole.SUPER_ADMIN]}
                  </span>
                </div>
                <AdminBadge tone="primary" label="حساب محمي" icon={Shield} />
              </div>

              {filteredStaff.map((entry) => (
                <div
                  key={entry.staffKey}
                  className="admin-card p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[14px] font-bold text-[var(--admin-text-primary)]">
                        {entry.displayName}
                      </p>
                      <p
                        className="text-[12px] text-[var(--admin-text-secondary)] font-nums text-right mt-0.5"
                        dir="ltr"
                      >
                        {entry.email}
                      </p>
                    </div>
                    {canManageUsers && (
                      <ActionMenu
                        label={`إجراءات ${entry.displayName}`}
                        items={[
                          {
                            id: 'revoke',
                            label: 'إزالة الصلاحية',
                            icon: Trash2,
                            destructive: true,
                            onSelect: () => setRemoveTarget(entry),
                          },
                        ]}
                      />
                    )}
                  </div>
                  {canManageUsers ? (
                    <select
                      aria-label={`تغيير دور ${entry.displayName}`}
                      value={entry.role}
                      onChange={(e) =>
                        void onUpdateStaffRole(entry, e.target.value as AssignableStaffRole)
                      }
                      className="admin-field w-full h-10 px-3 text-[13px] font-semibold"
                    >
                      {ASSIGNABLE_ROLE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.labelAr}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <p className="text-[12px] font-bold text-[var(--admin-primary)]">
                      الدور: {ADMIN_ROLE_LABELS_AR[entry.role]}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </SectionCard>
      )}

      {showPermissionsSection && (
        <SectionCard
          title="الأدوار والصلاحيات"
          subtitle="مصفوفة الصلاحيات الموحدة (12 صلاحية) المطبقة على واجهة الإدارة والخادم وقواعد الأمان."
          icon={Shield}
          noPadding
        >
          {/* Desktop Matrix Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-right text-[13px]">
              <thead className="bg-[var(--admin-surface-muted)] border-b border-[var(--admin-border)] text-[12px] font-semibold text-[var(--admin-text-secondary)]">
                <tr>
                  <th className="py-3.5 px-4 min-w-[200px]">الدور الوظيفي</th>
                  {PERMISSION_LABELS_AR.map((perm) => (
                    <th key={perm.key} className="py-3.5 px-3 whitespace-nowrap">
                      {perm.labelAr}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {ADMIN_ROLES_MATRIX.map((item) => (
                  <tr key={item.role} className="hover:bg-[var(--admin-surface-muted)] admin-transition">
                    <td className="py-4 px-4">
                      <p className="font-bold text-[var(--admin-text-primary)]">{item.titleAr}</p>
                      <p className="text-[12px] text-[var(--admin-text-secondary)] mt-0.5">
                        {item.descriptionAr}
                      </p>
                    </td>
                    {PERMISSION_LABELS_AR.map((perm) => (
                      <td key={perm.key} className="py-4 px-3">
                        <PermissionCellBadge allowed={item.permissions[perm.key]} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Collapsible Accordions per Role */}
          <div className="md:hidden divide-y divide-[var(--admin-border)]">
            {ADMIN_ROLES_MATRIX.map((item) => {
              const isExpanded = Boolean(expandedRoleCards[item.role]);
              return (
                <div key={item.role} className="p-4">
                  <button
                    type="button"
                    onClick={() => toggleRoleAccordion(item.role)}
                    aria-expanded={isExpanded}
                    className="w-full min-h-[44px] flex items-center justify-between gap-3 text-right cursor-pointer"
                  >
                    <div>
                      <p className="text-[14px] font-bold text-[var(--admin-text-primary)]">
                        {item.titleAr}
                      </p>
                      <p className="text-[12px] text-[var(--admin-text-secondary)] mt-0.5">
                        {item.descriptionAr}
                      </p>
                    </div>
                    {isExpanded ? (
                      <ChevronUp
                        size={18}
                        className="text-[var(--admin-primary)] shrink-0"
                        aria-hidden="true"
                      />
                    ) : (
                      <ChevronDown
                        size={18}
                        className="text-[var(--admin-text-secondary)] shrink-0"
                        aria-hidden="true"
                      />
                    )}
                  </button>

                  {isExpanded && (
                    <div className="mt-3 pt-3 border-t border-[var(--admin-border)] space-y-2.5">
                      {PERMISSION_LABELS_AR.map((perm) => (
                        <div
                          key={perm.key}
                          className="flex items-center justify-between gap-2 text-[12px]"
                        >
                          <span className="font-semibold text-[var(--admin-text-secondary)]">
                            {perm.labelAr}
                          </span>
                          <PermissionCellBadge allowed={item.permissions[perm.key]} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </SectionCard>
      )}

      {/* Add Staff Slide-Over Drawer */}
      <AdminSlideOverDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="إضافة عضو جديد إلى فريق العمل"
        subtitle="يحصل العضو المضاف على الصلاحيات المحددة عند تسجيل الدخول بحساب Google المعتمد"
        widthClass="max-w-[460px]"
      >
        <form onSubmit={(e) => void handleSubmitStaff(e)} className="space-y-4">
          {staffFeedback && (
            <InlineAlert
              type={staffFeedback.type === 'ok' ? 'success' : 'error'}
              title={staffFeedback.text}
            />
          )}

          <div>
            <label
              htmlFor="staff-name-input"
              className="block text-[13px] font-semibold text-[var(--admin-text-primary)] mb-1.5"
            >
              الاسم الكامل للعضو
            </label>
            <input
              id="staff-name-input"
              type="text"
              required
              value={staffNameInput}
              onChange={(e) => onStaffNameChange(e.target.value)}
              placeholder="مثال: أحمد مصطفى"
              className="admin-field w-full h-10 px-3"
            />
          </div>

          <div>
            <label
              htmlFor="staff-email-input"
              className="block text-[13px] font-semibold text-[var(--admin-text-primary)] mb-1.5"
            >
              البريد الإلكتروني (حساب Google)
            </label>
            <input
              id="staff-email-input"
              type="email"
              dir="ltr"
              required
              value={staffEmailInput}
              onChange={(e) => onStaffEmailChange(e.target.value)}
              placeholder="staff@gmail.com"
              className="admin-field w-full h-10 px-3 font-nums text-right"
            />
          </div>

          <div>
            <label
              htmlFor="staff-role-select"
              className="block text-[13px] font-semibold text-[var(--admin-text-primary)] mb-1.5"
            >
              الدور الوظيفي
            </label>
            <select
              id="staff-role-select"
              value={staffRoleInput}
              onChange={(e) => onStaffRoleChange(e.target.value as AssignableStaffRole)}
              className="admin-field w-full h-10 px-3 font-semibold"
            >
              {ASSIGNABLE_ROLE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.labelAr}
                </option>
              ))}
            </select>
          </div>

          <div className="pt-3 border-t border-[var(--admin-border)] flex items-center gap-2">
            <AdminButton
              type="submit"
              variant="primary"
              size="md"
              leadingIcon={UserPlus}
              loading={isSavingStaff}
            >
              <span>حفظ وإضافة العضو</span>
            </AdminButton>
            <AdminButton
              type="button"
              variant="secondary"
              size="md"
              onClick={() => setDrawerOpen(false)}
            >
              <span>إلغاء</span>
            </AdminButton>
          </div>
        </form>
      </AdminSlideOverDrawer>

      {/* Guarded Staff Removal Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(removeTarget)}
        title="تأكيد إزالة عضو من فريق العمل"
        description={
          removeTarget
            ? `هل تريد إزالة «${removeTarget.displayName}» (${removeTarget.email}) وسحب صلاحية دخوله إلى لوحة الإدارة؟`
            : ''
        }
        consequenceNote="يتم إلغاء صلاحية الوصول فوراً مع الحفاظ الكامل على سجل النشاط التاريخي وجميع العمليات المنسوبة لهذا الموظف دون تعديل أو فقدان."
        confirmLabel="سحب الصلاحية"
        tone="danger"
        loading={isRemoving}
        onConfirm={() => void handleConfirmRemove()}
        onCancel={() => !isRemoving && setRemoveTarget(null)}
      />
    </div>
  );
}
