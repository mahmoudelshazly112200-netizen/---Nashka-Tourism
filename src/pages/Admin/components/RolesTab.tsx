import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Search,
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
import { AdminSlideOverDrawer } from './AdminSlideOverDrawer';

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
  onSaveStaffMember: (e: React.FormEvent) => Promise<boolean>;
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
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#E9F8F0] border border-[#16A36A]/30 text-xs font-bold text-[#15803D] whitespace-nowrap">
        <Check className="w-3.5 h-3.5" aria-hidden="true" />
        <span>مسموح</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#FEF2F2] border border-[#FECACA] text-xs font-bold text-[#991B1B] whitespace-nowrap">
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
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmRemoveKey, setConfirmRemoveKey] = useState<string | null>(null);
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
    }
  };

  return (
    <div className="space-y-6">
      {/* Section 1: Team Management */}
      <div className="bg-white rounded-2xl border border-[#DFE5EC] shadow-[var(--shadow-card)] overflow-hidden">
        <div className="p-4 sm:p-6 border-b border-[#DFE5EC] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <NashkaIconBox icon={Users} size="md" tone="goldRing" shape="circle" className="mt-0.5 shrink-0" />
            <div>
              <h1 className="text-lg sm:text-xl font-bold text-[#1B1C54]">
                فريق العمل والصلاحيات
              </h1>
              <p className="text-xs sm:text-sm text-[#4B5565] mt-0.5">
                إدارة أعضاء الفريق المصرح لهم وتعيين الأدوار الوظيفية بدقة عبر حسابات Google المعتمدة.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="px-3 py-1.5 rounded-xl bg-[#F7F8FB] border border-[#DFE5EC] text-xs font-bold text-[#2E2F7F] font-nums">
              أعضاء الفريق: {staffEntries.length + 1}
            </span>
            {canManageUsers && (
              <Button
                type="button"
                variant="primary"
                size="sm"
                leadingIcon={UserPlus}
                onClick={() => setDrawerOpen(true)}
                className="min-h-[40px]"
              >
                <span>إضافة عضو جديد</span>
              </Button>
            )}
          </div>
        </div>

        <div className="p-4 sm:p-6 space-y-4">
          {!canManageUsers && (
            <div className="rounded-xl bg-[#F7F8FB] border border-[#DFE5EC] p-3.5 text-xs sm:text-sm font-semibold text-[#4B5565]">
              تقتصر صلاحية إضافة الأعضاء وتعديل أو إزالة أدوار فريق العمل على حساب المدير العام المعتمد فقط.
            </div>
          )}

          {staffFeedback && !drawerOpen && (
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

          {/* Team Search Filter */}
          <div className="relative max-w-md">
            <Search
              className="w-4 h-4 text-[#4B5565] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث بالاسم أو البريد الإلكتروني أو الدور..."
              className="w-full min-h-[40px] pr-9 pl-3 py-1.5 rounded-xl border border-[#DFE5EC] bg-[#F7F8FB] focus:bg-white text-xs sm:text-sm text-[#161616] focus:outline-none focus:border-[#2E2F7F]"
            />
          </div>

          {/* Desktop Team Table (Protected Super Admin + Staff Directory) */}
          <div className="hidden md:block overflow-x-auto border border-[#DFE5EC] rounded-xl">
            <table className="w-full text-right text-sm">
              <thead className="bg-[#F7F8FB] border-b border-[#DFE5EC] text-xs font-bold text-[#4B5565]">
                <tr>
                  <th className="py-3 px-4">الاسم</th>
                  <th className="py-3 px-4">البريد الإلكتروني</th>
                  <th className="py-3 px-4">الدور</th>
                  <th className="py-3 px-4">الإجراء / الحالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF1F6]">
                {/* Explicitly Protected Super Admin Row */}
                <tr className="bg-[#F7F8FB]/75">
                  <td className="py-3.5 px-4 font-bold text-[#1B1C54]">
                    الحساب الرئيسي للنظام
                  </td>
                  <td className="py-3.5 px-4 font-nums text-[#161616] text-right" dir="ltr">
                    {BOOTSTRAPPED_SUPER_ADMIN_EMAIL}
                  </td>
                  <td className="py-3.5 px-4 font-bold text-[#161616]">
                    {ADMIN_ROLE_LABELS_AR[AdminRole.SUPER_ADMIN]}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#EEF1FA] border border-[#DFE5EC] text-xs font-bold text-[#2E2F7F]">
                      <Shield className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>محمي · لا يمكن إزالته أو خفض صلاحيته</span>
                    </span>
                  </td>
                </tr>

                {filteredStaff.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-6 px-4 text-center text-xs text-[#4B5565]">
                      {staffEntries.length === 0
                        ? 'لم يتم إضافة موظفين آخرين بعد. استخدم زر «إضافة عضو جديد» لتفويض صلاحيات الفريق.'
                        : 'لا توجد نتائج مطابقة لبحثك في قائمة الفريق.'}
                    </td>
                  </tr>
                ) : (
                  filteredStaff.map((entry) => (
                    <tr key={entry.staffKey} className="hover:bg-[#F7F8FB] transition-colors">
                      <td className="py-3 px-4 font-bold text-[#161616]">{entry.displayName}</td>
                      <td className="py-3 px-4 font-nums text-[#4B5565] text-right" dir="ltr">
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
                            className="min-h-[38px] px-3 py-1 rounded-lg border border-[#DFE5EC] bg-white text-xs font-bold text-[#161616] focus:outline-none focus:border-[#2E2F7F]"
                          >
                            {ASSIGNABLE_ROLE_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.labelAr}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span className="font-semibold text-[#4B5565]">
                            {ADMIN_ROLE_LABELS_AR[entry.role]}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        {canManageUsers ? (
                          confirmRemoveKey === entry.staffKey ? (
                            <div className="inline-flex items-center gap-1.5">
                              <Button
                                type="button"
                                variant="destructive"
                                size="sm"
                                onClick={() => {
                                  void onRemoveStaffMember(entry).finally(() =>
                                    setConfirmRemoveKey(null)
                                  );
                                }}
                              >
                                <span>تأكيد الإزالة</span>
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setConfirmRemoveKey(null)}
                              >
                                <span>إلغاء</span>
                              </Button>
                            </div>
                          ) : (
                            <Button
                              type="button"
                              variant="destructive"
                              size="sm"
                              leadingIcon={Trash2}
                              onClick={() => setConfirmRemoveKey(entry.staffKey)}
                            >
                              <span>إزالة</span>
                            </Button>
                          )
                        ) : (
                          <span className="text-xs text-[#4B5565]">للعرض فقط</span>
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
            <div className="p-4 rounded-xl bg-[#F7F8FB] border border-[#DFE5EC] space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-[#1B1C54]">الحساب الرئيسي للنظام</p>
                  <p className="text-xs text-[#4B5565] font-nums text-right mt-0.5" dir="ltr">
                    {BOOTSTRAPPED_SUPER_ADMIN_EMAIL}
                  </p>
                </div>
                <span className="text-xs font-bold text-[#161616]">
                  {ADMIN_ROLE_LABELS_AR[AdminRole.SUPER_ADMIN]}
                </span>
              </div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border border-[#DFE5EC] text-[12px] font-bold text-[#2E2F7F]">
                <Shield className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>محمي · لا يمكن إزالته أو خفض صلاحيته</span>
              </span>
            </div>

            {filteredStaff.map((entry) => (
              <div
                key={entry.staffKey}
                className="p-4 rounded-xl border border-[#DFE5EC] hover:border-[#C9A13B] shadow-[var(--shadow-card)] bg-white space-y-3 transition-colors"
              >
                <div>
                  <p className="text-sm font-bold text-[#161616]">{entry.displayName}</p>
                  <p className="text-xs text-[#4B5565] font-nums text-right mt-0.5" dir="ltr">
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
                      className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#DFE5EC] bg-white text-sm font-bold text-[#161616]"
                    >
                      {ASSIGNABLE_ROLE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.labelAr}
                        </option>
                      ))}
                    </select>
                    {confirmRemoveKey === entry.staffKey ? (
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          variant="destructive"
                          size="md"
                          fullWidth
                          onClick={() => {
                            void onRemoveStaffMember(entry).finally(() =>
                              setConfirmRemoveKey(null)
                            );
                          }}
                          className="min-h-[44px]"
                        >
                          <span>تأكيد إزالة العضو</span>
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="md"
                          onClick={() => setConfirmRemoveKey(null)}
                          className="min-h-[44px]"
                        >
                          <span>إلغاء</span>
                        </Button>
                      </div>
                    ) : (
                      <Button
                        type="button"
                        variant="destructive"
                        size="md"
                        fullWidth
                        leadingIcon={Trash2}
                        onClick={() => setConfirmRemoveKey(entry.staffKey)}
                        className="min-h-[44px]"
                      >
                        <span>إزالة العضو</span>
                      </Button>
                    )}
                  </div>
                ) : (
                  <p className="text-xs font-bold text-[#2E2F7F]">
                    الدور: {ADMIN_ROLE_LABELS_AR[entry.role]}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Section 2: Permissions Matrix */}
      <div className="bg-white rounded-2xl border border-[#DFE5EC] shadow-[var(--shadow-card)] overflow-hidden">
        <div className="p-4 sm:p-6 border-b border-[#DFE5EC] flex items-start gap-3">
          <NashkaIconBox icon={Shield} size="md" tone="goldRing" shape="circle" className="mt-0.5 shrink-0" />
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-[#1B1C54]">مصفوفة الصلاحيات</h2>
            <p className="text-xs sm:text-sm text-[#4B5565] mt-0.5">
              توزيع الصلاحيات المعتمد لكل دور وظيفي داخل مركز العمليات والخادم.
            </p>
          </div>
        </div>

        {/* Desktop Matrix Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead className="bg-[#F7F8FB] border-b border-[#DFE5EC] text-xs font-bold text-[#4B5565]">
              <tr>
                <th className="py-3.5 px-4">الدور الوظيفي</th>
                {PERMISSION_LABELS_AR.map((perm) => (
                  <th key={perm.key} className="py-3.5 px-4">
                    {perm.labelAr}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF1F6]">
              {ADMIN_ROLES_MATRIX.map((item) => (
                <tr key={item.role}>
                  <td className="py-4 px-4">
                    <p className="font-bold text-[#161616]">{item.titleAr}</p>
                    <p className="text-xs text-[#4B5565] mt-0.5">{item.descriptionAr}</p>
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

        {/* Mobile Collapsible Accordions per Role */}
        <div className="md:hidden divide-y divide-[#EDF1F6]">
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
                    <p className="text-sm font-bold text-[#161616]">{item.titleAr}</p>
                    <p className="text-xs text-[#4B5565] mt-0.5">{item.descriptionAr}</p>
                  </div>
                  {isExpanded ? (
                    <ChevronUp className="w-5 h-5 text-[#2E2F7F] shrink-0" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-[#4B5565] shrink-0" aria-hidden="true" />
                  )}
                </button>

                {isExpanded && (
                  <div className="mt-3 pt-3 border-t border-[#DFE5EC] space-y-2.5">
                    {PERMISSION_LABELS_AR.map((perm) => (
                      <div
                        key={perm.key}
                        className="flex items-center justify-between gap-2 text-xs"
                      >
                        <span className="font-bold text-[#4B5565]">{perm.labelAr}</span>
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

          <div>
            <label
              htmlFor="staff-name-input"
              className="block text-xs font-bold text-[#1B1C54] mb-1.5"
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
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#DFE5EC] bg-white text-sm text-[#161616] focus:outline-none focus:border-[#2E2F7F]"
            />
          </div>

          <div>
            <label
              htmlFor="staff-email-input"
              className="block text-xs font-bold text-[#1B1C54] mb-1.5"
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
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#DFE5EC] bg-white text-sm text-[#161616] font-nums text-right focus:outline-none focus:border-[#2E2F7F]"
            />
          </div>

          <div>
            <label
              htmlFor="staff-role-select"
              className="block text-xs font-bold text-[#1B1C54] mb-1.5"
            >
              الدور الوظيفي
            </label>
            <select
              id="staff-role-select"
              value={staffRoleInput}
              onChange={(e) => onStaffRoleChange(e.target.value as AssignableStaffRole)}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#DFE5EC] bg-white text-sm font-semibold text-[#161616] focus:outline-none focus:border-[#2E2F7F]"
            >
              {ASSIGNABLE_ROLE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.labelAr}
                </option>
              ))}
            </select>
          </div>

          <div className="pt-3 border-t border-[#DFE5EC] flex items-center gap-3">
            <Button
              type="submit"
              variant="primary"
              size="md"
              leadingIcon={UserPlus}
              isLoading={isSavingStaff}
              className="min-h-[44px]"
            >
              <span>حفظ وإضافة العضو</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={() => setDrawerOpen(false)}
              className="min-h-[44px]"
            >
              <span>إلغاء</span>
            </Button>
          </div>
        </form>
      </AdminSlideOverDrawer>
    </div>
  );
}
