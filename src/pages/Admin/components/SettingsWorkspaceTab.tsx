import React from 'react';
import {
  Activity,
  ClipboardList,
  Shield,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import { AdminSettingsSubTab } from '../../../components/layout/AdminLayout';
import {
  AdminPermissions,
  AdminTrashItem,
  AssignableStaffRole,
  StaffDirectoryEntry,
} from '../../../types/admin';
import { PageHeader, PermissionGuard } from '../../../components/admin';
import { RolesTab } from './RolesTab';
import { IntegrationsTab } from './IntegrationsTab';
import { AuditLogTab } from './AuditLogTab';
import { DataQualityTab } from './DataQualityTab';
import { TrashTab } from './TrashTab';

export const SETTINGS_SUBTAB_META: readonly {
  key: AdminSettingsSubTab;
  labelAr: string;
  Icon: React.ComponentType<{ size?: number; className?: string }>;
  isAllowed: (p: AdminPermissions, isSuperAdmin: boolean) => boolean;
}[] = [
  {
    key: 'team',
    labelAr: 'فريق العمل',
    Icon: Users,
    isAllowed: (p, isSuperAdmin) => isSuperAdmin || p.manageUsersAndRoles,
  },
  {
    key: 'permissions',
    labelAr: 'الأدوار والصلاحيات',
    Icon: Shield,
    isAllowed: (p, isSuperAdmin) => isSuperAdmin || p.viewApplications,
  },
  {
    key: 'integrations',
    labelAr: 'الخدمات والتكاملات',
    Icon: Activity,
    isAllowed: (p, isSuperAdmin) => isSuperAdmin || p.manageIntegrations,
  },
  {
    key: 'audit',
    labelAr: 'سجل النشاط',
    Icon: ClipboardList,
    isAllowed: (p, isSuperAdmin) => isSuperAdmin || p.viewAuditLogs,
  },
  {
    key: 'diagnostics',
    labelAr: 'فحص جودة البيانات',
    Icon: ShieldCheck,
    isAllowed: (p, isSuperAdmin) => isSuperAdmin || p.viewAuditLogs,
  },
  {
    key: 'trash',
    labelAr: 'سلة المحذوفات',
    Icon: Trash2,
    isAllowed: (p, isSuperAdmin) =>
      isSuperAdmin ||
      p.restoreTrash ||
      p.softDeleteRecords ||
      p.deleteOrders ||
      p.deleteCustomers ||
      p.permanentPurge,
  },
];

interface SettingsWorkspaceTabProps {
  activeSubTab: AdminSettingsSubTab;
  onSelectSubTab: (sub: AdminSettingsSubTab) => void;
  permissions: AdminPermissions;
  isSuperAdmin: boolean;
  getIdToken: () => Promise<string | null>;
  onOpenApplication: (appId: string) => void;
  // Team & Roles props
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
  // Trash props
  trashItems: AdminTrashItem[];
  isLoadingTrash: boolean;
  trashError: string | null;
  onRefreshTrash: () => void;
  onRestoreTrashItem: (
    item: AdminTrashItem
  ) => Promise<boolean | { ok: boolean; errorMessage?: string }>;
  onPurgeTrashItem: (
    item: AdminTrashItem
  ) => Promise<boolean | { ok: boolean; errorMessage?: string }>;
}

export function SettingsWorkspaceTab({
  activeSubTab,
  onSelectSubTab,
  permissions,
  isSuperAdmin,
  getIdToken,
  onOpenApplication,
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
  trashItems,
  isLoadingTrash,
  trashError,
  onRefreshTrash,
  onRestoreTrashItem,
  onPurgeTrashItem,
}: SettingsWorkspaceTabProps) {
  const allowedSubTabs = SETTINGS_SUBTAB_META.filter((tab) =>
    tab.isAllowed(permissions, isSuperAdmin)
  );
  const currentTabValid = allowedSubTabs.some((t) => t.key === activeSubTab);
  const effectiveSubTab: AdminSettingsSubTab = currentTabValid
    ? activeSubTab
    : allowedSubTabs[0]?.key || 'permissions';

  return (
    <div className="space-y-6">
      <PageHeader
        title="الإعدادات"
        subtitle="إدارة فريق العمل، الصلاحيات، التكاملات التقنية، سجل التدقيق، جودة البيانات، وسلة المحذوفات."
      />

      {/* Progressive Disclosure Settings Sub-Navigation (§06 & §07) */}
      <div
        role="tablist"
        aria-label="أقسام الإعدادات"
        className="admin-card p-1.5 flex flex-wrap items-center gap-1"
      >
        {allowedSubTabs.map((tab) => {
          const active = tab.key === effectiveSubTab;
          const Icon = tab.Icon;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onSelectSubTab(tab.key)}
              className={[
                'inline-flex items-center gap-2 px-3.5 py-2 rounded-[var(--admin-radius-btn)] text-[13px] font-semibold cursor-pointer admin-transition whitespace-nowrap',
                active
                  ? 'bg-[var(--admin-primary)] text-white'
                  : 'text-[var(--admin-text-secondary)] hover:bg-[var(--admin-surface-muted)] hover:text-[var(--admin-text-primary)]',
              ].join(' ')}
            >
              <Icon size={16} className="shrink-0" aria-hidden="true" />
              <span>{tab.labelAr}</span>
              {tab.key === 'trash' && trashItems.length > 0 && (
                <span
                  className={[
                    'px-1.5 py-0.5 rounded-[var(--admin-radius-btn)] text-[11px] font-nums font-bold',
                    active
                      ? 'bg-white/20 text-white'
                      : 'bg-[var(--admin-surface-subtle)] text-[var(--admin-text-primary)]',
                  ].join(' ')}
                >
                  {trashItems.length}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {effectiveSubTab === 'team' && (
        <PermissionGuard allowed={isSuperAdmin || permissions.manageUsersAndRoles} showDeniedNotice>
          <RolesTab
            mode="team"
            canManageUsers={isSuperAdmin || permissions.manageUsersAndRoles}
            staffEntries={staffEntries}
            staffEmailInput={staffEmailInput}
            staffNameInput={staffNameInput}
            staffRoleInput={staffRoleInput}
            isSavingStaff={isSavingStaff}
            staffFeedback={staffFeedback}
            onStaffEmailChange={onStaffEmailChange}
            onStaffNameChange={onStaffNameChange}
            onStaffRoleChange={onStaffRoleChange}
            onSaveStaffMember={onSaveStaffMember}
            onUpdateStaffRole={onUpdateStaffRole}
            onRemoveStaffMember={onRemoveStaffMember}
          />
        </PermissionGuard>
      )}

      {effectiveSubTab === 'permissions' && (
        <RolesTab
          mode="permissions"
          canManageUsers={isSuperAdmin || permissions.manageUsersAndRoles}
          staffEntries={staffEntries}
          staffEmailInput={staffEmailInput}
          staffNameInput={staffNameInput}
          staffRoleInput={staffRoleInput}
          isSavingStaff={isSavingStaff}
          staffFeedback={staffFeedback}
          onStaffEmailChange={onStaffEmailChange}
          onStaffNameChange={onStaffNameChange}
          onStaffRoleChange={onStaffRoleChange}
          onSaveStaffMember={onSaveStaffMember}
          onUpdateStaffRole={onUpdateStaffRole}
          onRemoveStaffMember={onRemoveStaffMember}
        />
      )}

      {effectiveSubTab === 'integrations' && (
        <PermissionGuard allowed={isSuperAdmin || permissions.manageIntegrations} showDeniedNotice>
          <IntegrationsTab getIdToken={getIdToken} />
        </PermissionGuard>
      )}

      {effectiveSubTab === 'audit' && (
        <PermissionGuard allowed={isSuperAdmin || permissions.viewAuditLogs} showDeniedNotice>
          <AuditLogTab
            getIdToken={getIdToken}
            onOpenApplication={onOpenApplication}
          />
        </PermissionGuard>
      )}

      {effectiveSubTab === 'diagnostics' && (
        <PermissionGuard allowed={isSuperAdmin || permissions.viewAuditLogs} showDeniedNotice>
          <DataQualityTab
            getIdToken={getIdToken}
            onOpenApplication={onOpenApplication}
          />
        </PermissionGuard>
      )}

      {effectiveSubTab === 'trash' && (
        <PermissionGuard
          allowed={
            isSuperAdmin ||
            permissions.restoreTrash ||
            permissions.softDeleteRecords ||
            permissions.deleteOrders ||
            permissions.deleteCustomers ||
            permissions.permanentPurge
          }
          showDeniedNotice
        >
          <TrashTab
            items={trashItems}
            isLoading={isLoadingTrash}
            errorMessage={trashError}
            canRestoreTrash={isSuperAdmin || permissions.restoreTrash}
            canPermanentPurge={isSuperAdmin && permissions.permanentPurge}
            onRefresh={onRefreshTrash}
            onRestoreItem={onRestoreTrashItem}
            onPurgeItem={onPurgeTrashItem}
          />
        </PermissionGuard>
      )}
    </div>
  );
}
