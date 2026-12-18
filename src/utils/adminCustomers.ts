import {
  AdminApplicationRecord,
  AdminCustomerSummary,
  ApplicationRecordStatus,
  ProgressiveLeadRecord,
} from '../types/admin';

export function validateStatusChangeReason(
  status: ApplicationRecordStatus,
  note?: string
): string | null {
  const cleanNote = note?.trim().slice(0, 300) || '';
  if (
    (status === ApplicationRecordStatus.REJECTED ||
      status === ApplicationRecordStatus.ADDITIONAL_INFO_NEEDED) &&
    cleanNote.length < 4
  ) {
    return 'يرجى كتابة سبب واضح لا يقل عن 4 أحرف عند طلب الاستكمال أو رفض الطلب';
  }
  return null;
}

export function deriveAdminCustomers(
  rawRecords: AdminApplicationRecord[],
  rawLeads: ProgressiveLeadRecord[] = []
): AdminCustomerSummary[] {
  const records = rawRecords.filter((rec) => !rec.softDelete);
  const leads = rawLeads.filter((lead) => !lead.softDelete);

  const namesPerPhone = new Map<string, Map<string, string>>();
  const leadPhoneKeys = new Set<string>();
  const convertedPhoneKeys = new Set<string>();

  for (const lead of leads) {
    const phoneKey = lead.phoneNumber.replace(/[^\d]/g, '').slice(-9);
    if (phoneKey) leadPhoneKeys.add(phoneKey);
  }

  for (const rec of records) {
    const phoneKey = rec.phoneNumber.replace(/[^\d]/g, '').slice(-9);
    if (!phoneKey) continue;
    convertedPhoneKeys.add(phoneKey);
    const normalizedName = rec.fullName.trim().replace(/\s+/g, ' ').toLowerCase();
    const bucket = namesPerPhone.get(phoneKey) || new Map<string, string>();
    if (!bucket.has(normalizedName)) {
      bucket.set(normalizedName, rec.fullName.trim());
    }
    namesPerPhone.set(phoneKey, bucket);
  }

  const byCustomerIdentity = new Map<string, AdminCustomerSummary>();

  for (const rec of records) {
    const rawDigits = rec.phoneNumber.replace(/[^\d]/g, '');
    const phoneKey = rawDigits.slice(-9) || rawDigits || rec.customerId;
    const normalizedName = rec.fullName.trim().replace(/\s+/g, ' ').toLowerCase();
    // Do NOT auto-merge distinct names sharing the same phone number
    const identityKey = `${phoneKey}::${normalizedName}`;
    const bucket = namesPerPhone.get(phoneKey);
    const distinctNamesCount = bucket?.size ?? 1;
    const hasSharedPhoneConflict = distinctNamesCount > 1;
    const counterpartNames = bucket
      ? Array.from(bucket.entries())
          .filter(([k]) => k !== normalizedName)
          .map(([, display]) => display)
      : [];

    const recActiveOrPaid =
      rec.payment?.status === 'confirmed' ||
      (rec.status !== ApplicationRecordStatus.VISA_ISSUED &&
        rec.status !== ApplicationRecordStatus.REJECTED);

    const existing = byCustomerIdentity.get(identityKey);
    if (!existing) {
      byCustomerIdentity.set(identityKey, {
        id: `${rec.customerId}-${normalizedName.slice(0, 12)}`,
        fullName: rec.fullName,
        phoneNumber: rec.phoneNumber,
        nationality: rec.nationality,
        currentProfession: rec.currentProfession,
        applicationsCount: 1,
        totalSpentEgp: rec.totalAmountEgp || 0,
        lastActivityAt: rec.createdAt,
        hasSharedPhoneConflict,
        sharedPhoneDistinctNamesCount: distinctNamesCount,
        sharedPhoneCounterpartNames: counterpartNames,
        latestReferenceId: rec.referenceId,
        latestStatus: rec.status,
        hasLeadOrigin: leadPhoneKeys.has(phoneKey),
        isLeadOnly: false,
        hasActiveOrConfirmedOrders: recActiveOrPaid,
      });
    } else {
      existing.applicationsCount += 1;
      existing.totalSpentEgp += rec.totalAmountEgp || 0;
      if (recActiveOrPaid) {
        existing.hasActiveOrConfirmedOrders = true;
      }
      if (rec.createdAt > existing.lastActivityAt) {
        existing.lastActivityAt = rec.createdAt;
        existing.latestReferenceId = rec.referenceId;
        existing.latestStatus = rec.status;
      }
      if (hasSharedPhoneConflict) {
        existing.hasSharedPhoneConflict = true;
        existing.sharedPhoneDistinctNamesCount = distinctNamesCount;
        existing.sharedPhoneCounterpartNames = counterpartNames;
      }
    }
  }

  for (const lead of leads) {
    if (lead.status === 'converted') continue;
    const rawDigits = lead.phoneNumber.replace(/[^\d]/g, '');
    const phoneKey = rawDigits.slice(-9) || rawDigits || lead.id;
    const normalizedName = lead.fullName.trim().replace(/\s+/g, ' ').toLowerCase();
    const identityKey = `${phoneKey}::${normalizedName}`;
    if (byCustomerIdentity.has(identityKey) || convertedPhoneKeys.has(phoneKey)) continue;

    byCustomerIdentity.set(identityKey, {
      id: `lead-${lead.id}`,
      fullName: lead.fullName,
      phoneNumber: lead.phoneNumber,
      nationality: lead.nationality,
      currentProfession: lead.currentProfession,
      applicationsCount: 0,
      totalSpentEgp: 0,
      lastActivityAt: lead.updatedAt || lead.createdAt,
      hasLeadOrigin: true,
      isLeadOnly: true,
      leadId: lead.id,
      hasActiveOrConfirmedOrders: false,
    });
  }

  return Array.from(byCustomerIdentity.values()).sort((a, b) =>
    b.lastActivityAt.localeCompare(a.lastActivityAt)
  );
}
