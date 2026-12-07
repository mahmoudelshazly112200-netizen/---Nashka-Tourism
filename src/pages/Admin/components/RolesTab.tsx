import React, { useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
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
import { Button } from '../../../components/ui/Button';
import { NashkaIcon, NashkaIconBox } from '../../../components/ui/NashkaIcon';

interface RolesTabProps {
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
  onSaveStaffMember: (e: React.FormEvent) => Promise<void>;
  onUpdateStaffRole: (entry: StaffDirectoryEntry, nextRole: AssignableStaffRole) => Promise<void>;
  onRemoveStaffMember: (entry: StaffDirectoryEntry) => Promise<void>;
}

const PERMISSION_LABELS_AR: { key: keyof AdminPermissions; labelAr: string }[] = [
  { key: 'viewApplications', labelAr: 'عرض الطلبات' },
  { key: 'updateApplicationStatus', labelAr: 'تحديث الحالة' },
  { key: 'reviewDocuments', labelAr: 'مراجعة المستندات' },
  { key: 'manageCustomers', labelAr: 'إدارة العملاء' },
  { key: 'managePayments', labelAr: 'المدفوعات' },
  { key: 'manageUsersAndRoles', labelAr: 'إدارة الصلاحيات' },
];

function PermissionCellBadge({ allowed }: { allowed: boolean }) {
  if (allowed) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#E9F8F0] border border-[#16A36A]/30 text-xs font-bold text-[#15803D] whitespace-nowrap">
        <Check className="w-3.5 h-3.5" aria-hidden="true" />
        <span>مسموح</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded bg-[#FEF2F2] border border-[#FECACA] text-xs font-bold text-[#991B1B] whitespace-nowrap">
      غير مصرح
    </span>
  );
}

export function RolesTab({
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
  const [expandedRoleCards, setExpandedRoleCards] = useState<Record<string, boolean>>({
    [AdminRole.SUPER_ADMIN]: true,
  });

  const toggleRoleAccordion = (role: string) => {
    setExpandedRoleCards((prev) => ({
      ...prev,
      [role]: !prev[role],
    }));
  };

  return (
    <div className="space-y-6">
      {/* Section 1: Team Management (Starts Immediately at Top of Tab) */}
      <div className="bg-white rounded-2xl border border-[#E8EDF4] overflow-hidden">
        <div className="p-4 sm:p-6 border-b border-[#E8EDF4] flex items-start gap-3">
          <NashkaIconBox icon={Users} size="md" tone="soft" />
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-[#0B0B0D]">
              إدارة أعضاء فريق العمل
            </h1>
            <p className="text-xs sm:text-sm text-[#5A657D] mt-0.5">
              تعيين الأدوار الوظيفية وإدارة صلاحيات الوصول عبر حسابات Google المعتمدة
            </p>
          </div>
        </div>

        <div className="p-4 sm:p-6 space-y-5">
          {canManageUsers ? (
            <form
              onSubmit={(e) => void onSaveStaffMember(e)}
              className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-end bg-[#F4F8FC] p-4 rounded-xl border border-[#E8EDF4]"
            >
              <div className="md:col-span-3">
                <label
                  htmlFor="staff-name-input"
                  className="block text-xs font-bold text-[#0B0B0D] mb-1.5"
                >
                  الاسم
                </label>
                <input
                  id="staff-name-input"
                  type="text"
                  required
                  value={staffNameInput}
                  onChange={(e) => onStaffNameChange(e.target.value)}
                  placeholder="مثال: أحمد مصطفى"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E8EDF4] bg-white text-sm text-[#0B0B0D] focus:outline-none focus:border-[#161A8D]"
                />
              </div>

              <div className="md:col-span-3">
                <label
                  htmlFor="staff-email-input"
                  className="block text-xs font-bold text-[#0B0B0D] mb-1.5"
                >
                  البريد الإلكتروني
                </label>
                <input
                  id="staff-email-input"
                  type="email"
                  dir="ltr"
                  required
                  value={staffEmailInput}
                  onChange={(e) => onStaffEmailChange(e.target.value)}
                  placeholder="staff@gmail.com"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E8EDF4] bg-white text-sm text-[#0B0B0D] font-nums text-right focus:outline-none focus:border-[#161A8D]"
                />
              </div>

              <div className="md:col-span-4">
                <label
                  htmlFor="staff-role-select"
                  className="block text-xs font-bold text-[#0B0B0D] mb-1.5"
                >
                  الدور
                </label>
                <select
                  id="staff-role-select"
                  value={staffRoleInput}
                  onChange={(e) => onStaffRoleChange(e.target.value as AssignableStaffRole)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#E8EDF4] bg-white text-sm font-semibold text-[#0B0B0D] focus:outline-none focus:border-[#161A8D]"
                >
                  {ASSIGNABLE_ROLE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.labelAr}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  fullWidth
                  leadingIcon={UserPlus}
                  isLoading={isSavingStaff}
                  className="min-h-[44px]"
                >
                  <span>إضافة عضو</span>
                </Button>
              </div>
            </form>
          ) : (
            <div className="rounded-xl bg-[#F4F8FC] border border-[#E8EDF4] p-3.5 text-xs sm:text-sm font-semibold text-[#5A657D]">
              تقتصر صلاحية إضافة الأعضاء وتعديل أو إزالة أدوار فريق العمل على حساب المدير العام
              المعتمد فقط
            </div>
          )}

          {staffFeedback && (
            <div
              role="status"
              className={[
                'rounded-xl border p-3.5 text-xs sm:text-sm font-semibold flex items-center gap-2',
                staffFeedback.type === 'ok'
                  ? 'bg-[#E9F8F0] border-[#16A36A]/30 text-[#15803D]'
                  : 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]',
              ].join(' ')}
            >
              {staffFeedback.type === 'ok' ? (
                <NashkaIcon icon={CheckCircle2} size="sm" tone="inherit" />
              ) : (
                <NashkaIcon icon={AlertCircle} size="sm" tone="inherit" />
              )}
              <span>{staffFeedback.text}</span>
            </div>
          )}

          {/* Desktop Team Table (Protected Super Admin + Staff Directory) */}
          <div className="hidden md:block overflow-x-auto border border-[#E8EDF4] rounded-xl">
            <table className="w-full text-right text-sm">
              <thead className="bg-[#F4F8FC] border-b border-[#E8EDF4] text-xs font-bold text-[#5A657D]">
                <tr>
                  <th className="py-3 px-4">الاسم</th>
                  <th className="py-3 px-4">البريد الإلكتروني</th>
                  <th className="py-3 px-4">الدور</th>
                  <th className="py-3 px-4">الإجراء / الحالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8EDF4]">
                {/* Explicitly Protected Super Admin Row */}
                <tr className="bg-[#F4F8FC]/60">
                  <td className="py-3.5 px-4 font-bold text-[#161A8D]">
                    الحساب الرئيسي للنظام
                  </td>
                  <td className="py-3.5 px-4 font-nums text-[#0B0B0D] text-right" dir="ltr">
                    {BOOTSTRAPPED_SUPER_ADMIN_EMAIL}
                  </td>
                  <td className="py-3.5 px-4 font-bold text-[#0B0B0D]">
                    {ADMIN_ROLE_LABELS_AR[AdminRole.SUPER_ADMIN]}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#EFF4FF] border border-[#C5E5FF] text-xs font-bold text-[#161A8D]">
                      <Shield className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>محمي · لا يمكن إزالته أو خفض صلاحيته</span>
                    </span>
                  </td>
                </tr>

                {staffEntries.map((entry) => (
                  <tr key={entry.staffKey}>
                    <td className="py-3 px-4 font-bold text-[#0B0B0D]">{entry.displayName}</td>
                    <td className="py-3 px-4 font-nums text-[#334155] text-right" dir="ltr">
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
                          className="min-h-[38px] px-3 py-1 rounded-lg border border-[#E8EDF4] bg-white text-xs font-bold text-[#0B0B0D] focus:outline-none focus:border-[#161A8D]"
                        >
                          {ASSIGNABLE_ROLE_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.labelAr}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="font-semibold text-[#334155]">
                          {ADMIN_ROLE_LABELS_AR[entry.role]}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      {canManageUsers ? (
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          leadingIcon={Trash2}
                          onClick={() => void onRemoveStaffMember(entry)}
                        >
                          <span>إزالة</span>
                        </Button>
                      ) : (
                        <span className="text-xs text-[#5A657D]">للعرض فقط</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Team Cards */}
          <div className="md:hidden space-y-3">
            <div className="p-4 rounded-xl bg-[#F4F8FC] border border-[#C5E5FF] space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-[#161A8D]">الحساب الرئيسي للنظام</p>
                  <p className="text-xs text-[#334155] font-nums text-right mt-0.5" dir="ltr">
                    {BOOTSTRAPPED_SUPER_ADMIN_EMAIL}
                  </p>
                </div>
                <span className="text-xs font-bold text-[#0B0B0D]">
                  {ADMIN_ROLE_LABELS_AR[AdminRole.SUPER_ADMIN]}
                </span>
              </div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border border-[#C5E5FF] text-[12px] font-bold text-[#161A8D]">
                <Shield className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>محمي · لا يمكن إزالته أو خفض صلاحيته</span>
              </span>
            </div>

            {staffEntries.map((entry) => (
              <div
                key={entry.staffKey}
                className="p-4 rounded-xl border border-[#E8EDF4] bg-white space-y-3"
              >
                <div>
                  <p className="text-sm font-bold text-[#0B0B0D]">{entry.displayName}</p>
                  <p className="text-xs text-[#5A657D] font-nums text-right mt-0.5" dir="ltr">
                    {entry.email}
                  </p>
                </div>
                {canManageUsers ? (
                  <div className="space-y-2">
                    <select
                      aria-label={`تغيير دور ${entry.displayName}`}
                      value={entry.role}
                      onChange={(e) =>
                        void onUpdateStaffRole(entry, e.target.value as AssignableStaffRole)
                      }
                      className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#E8EDF4] bg-white text-sm font-bold text-[#0B0B0D]"
                    >
                      {ASSIGNABLE_ROLE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.labelAr}
                        </option>
                      ))}
                    </select>
                    <Button
                      type="button"
                      variant="destructive"
                      size="md"
                      fullWidth
                      leadingIcon={Trash2}
                      onClick={() => void onRemoveStaffMember(entry)}
                      className="min-h-[44px]"
                    >
                      <span>إزالة العضو</span>
                    </Button>
                  </div>
                ) : (
                  <p className="text-xs font-bold text-[#161A8D]">
                    الدور: {ADMIN_ROLE_LABELS_AR[entry.role]}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Section 2: Permissions Matrix */}
      <div className="bg-white rounded-2xl border border-[#E8EDF4] overflow-hidden">
        <div className="p-4 sm:p-6 border-b border-[#E8EDF4]">
          <h2 className="text-lg sm:text-xl font-bold text-[#0B0B0D]">مصفوفة الصلاحيات</h2>
          <p className="text-xs sm:text-sm text-[#5A657D] mt-0.5">
            توزيع الصلاحيات المعتمد لكل دور وظيفي داخل لوحة الإدارة والخادم
          </p>
        </div>

        {/* Desktop Matrix Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead className="bg-[#F4F8FC] border-b border-[#E8EDF4] text-xs font-bold text-[#5A657D]">
              <tr>
                <th className="py-3.5 px-4">الدور الوظيفي</th>
                {PERMISSION_LABELS_AR.map((perm) => (
                  <th key={perm.key} className="py-3.5 px-4">
                    {perm.labelAr}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8EDF4]">
              {ADMIN_ROLES_MATRIX.map((item) => (
                <tr key={item.role}>
                  <td className="py-4 px-4">
                    <p className="font-bold text-[#0B0B0D]">{item.titleAr}</p>
                    <p className="text-xs text-[#5A657D] mt-0.5">{item.descriptionAr}</p>
                  </td>
                  {PERMISSION_LABELS_AR.map((perm) => (
                    <td key={perm.key} className="py-4 px-4">
                      <PermissionCellBadge allowed={item.permissions[perm.key]} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile Collapsible Accordions per Role (Zero Horizontal Scroll) */}
        <div className="md:hidden divide-y divide-[#E8EDF4]">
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
                    <p className="text-sm font-bold text-[#0B0B0D]">{item.titleAr}</p>
                    <p className="text-xs text-[#5A657D] mt-0.5">{item.descriptionAr}</p>
                  </div>
                  {isExpanded ? (
                    <ChevronUp className="w-5 h-5 text-[#161A8D] shrink-0" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-[#5A657D] shrink-0" aria-hidden="true" />
                  )}
                </button>

                {isExpanded && (
                  <div className="mt-3 pt-3 border-t border-[#E8EDF4] space-y-2.5">
                    {PERMISSION_LABELS_AR.map((perm) => (
                      <div
                        key={perm.key}
                        className="flex items-center justify-between gap-2 text-xs"
                      >
                        <span className="font-bold text-[#334155]">{perm.labelAr}</span>
                        <PermissionCellBadge allowed={item.permissions[perm.key]} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
