import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {
  SERVER_ROLE_PERMISSIONS_MATRIX,
  ServerPermissionKey,
  ServerStaffRole,
  buildNonDestructiveDataQualityReport,
  evaluateApplicationPurgeGuard,
  evaluateCustomerSoftDeleteGuard,
} from '../../server/operationsCore';
import { deriveAdminCustomers } from './adminCustomers';
import {
  AdminApplicationRecord,
  ApplicationRecordStatus,
  DocumentVerificationStatus,
  ProgressiveLeadRecord,
} from '../types/admin';
import { BankStatementStatus } from '../types/visa';

function makeAppRecord(
  overrides: Partial<AdminApplicationRecord> = {}
): AdminApplicationRecord {
  const createdAt = overrides.createdAt || '2026-06-01T10:00:00.000Z';
  const count = overrides.applicantsCount ?? 1;
  return {
    id: overrides.id || 'app_001',
    referenceId: overrides.referenceId || 'NSK-2026-100001',
    customerId: overrides.customerId || 'CUST-NSK-2026-100001',
    fullName: overrides.fullName || 'أحمد محمد علي',
    phoneNumber: overrides.phoneNumber || '01012345678',
    nationality: overrides.nationality || 'مصري',
    currentProfession: overrides.currentProfession || 'مهندس برمجيات',
    expectedTravelDate: overrides.expectedTravelDate || '2026-08-15',
    applicantsCount: count,
    totalAmountEgp: overrides.totalAmountEgp ?? count * 7900,
    bankStatementStatus: overrides.bankStatementStatus || BankStatementStatus.AVAILABLE_IF_REQUESTED,
    explanatoryNotes: overrides.explanatoryNotes || '',
    status: overrides.status || ApplicationRecordStatus.NEW_SUBMISSION,
    documents: overrides.documents || [
      {
        id: 'doc_passport_1',
        type: 'passport',
        labelAr: 'صورة جواز السفر',
        fileName: 'passport.jpg',
        storedFileName: '100-abc.jpg',
        fileSizeBytes: 120000,
        mimeType: 'image/jpeg',
        verificationStatus: DocumentVerificationStatus.PENDING,
      },
      {
        id: 'doc_photo_1',
        type: 'personal_photo',
        labelAr: 'صورة شخصية',
        fileName: 'photo.jpg',
        storedFileName: '100-def.jpg',
        fileSizeBytes: 85000,
        mimeType: 'image/jpeg',
        verificationStatus: DocumentVerificationStatus.PENDING,
      },
    ],
    createdAt,
    source: overrides.source || 'cloud_firestore',
    ...overrides,
  };
}

test('Admin V1.0 navigation exposes strictly the 6 primary sidebar sections', () => {
  const layoutSource = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/layout/AdminLayout.tsx'),
    'utf-8'
  );
  const navMatch = layoutSource.match(
    /ADMIN_PRIMARY_NAV_ITEMS[\s\S]*?\[([\s\S]*?)\]\s*as const/
  );
  assert.ok(navMatch, 'ADMIN_PRIMARY_NAV_ITEMS must be defined in AdminLayout.tsx');
  const keyMatches = Array.from(navMatch[1].matchAll(/key:\s*'([^']+)'/g)).map((m) => m[1]);
  assert.deepEqual(keyMatches, [
    'overview',
    'applications',
    'customers',
    'documents',
    'testimonials',
    'settings',
  ]);
});

test('Client ADMIN_ROLES_MATRIX and SERVER_ROLE_PERMISSIONS_MATRIX share exact 14-key RBAC parity', () => {
  const contentSource = fs.readFileSync(
    path.resolve(process.cwd(), 'src/constants/content.ts'),
    'utf-8'
  );

  const roles: { enumName: string; serverKey: ServerStaffRole }[] = [
    { enumName: 'SUPER_ADMIN', serverKey: 'super_admin' },
    { enumName: 'VISA_OPERATIONS_MANAGER', serverKey: 'visa_operations_manager' },
    { enumName: 'DOCUMENT_REVIEWER', serverKey: 'document_reviewer' },
    { enumName: 'CUSTOMER_SUPPORT', serverKey: 'customer_support' },
  ];

  const expectedPermissionKeys: ServerPermissionKey[] = [
    'viewApplications',
    'updateApplicationStatus',
    'reviewDocuments',
    'manageCustomers',
    'managePayments',
    'manageUsersAndRoles',
    'deleteOrders',
    'deleteCustomers',
    'softDeleteRecords',
    'restoreTrash',
    'permanentPurge',
    'exportData',
    'manageIntegrations',
    'viewAuditLogs',
  ];

  for (const { enumName, serverKey } of roles) {
    const roleBlockRegex = new RegExp(
      `role:\\s*AdminRole\\.${enumName}[\\s\\S]*?permissions:\\s*\\{([\\s\\S]*?)\\}`
    );
    const blockMatch = contentSource.match(roleBlockRegex);
    assert.ok(blockMatch, `Missing role permissions block for ${enumName} in content.ts`);
    const permBlock = blockMatch[1];

    for (const permKey of expectedPermissionKeys) {
      const valMatch = permBlock.match(new RegExp(`${permKey}:\\s*(true|false)`));
      assert.ok(valMatch, `Missing permission ${permKey} in ${enumName}`);
      const clientVal = valMatch[1] === 'true';
      const serverVal = SERVER_ROLE_PERMISSIONS_MATRIX[serverKey][permKey];
      assert.equal(
        clientVal,
        serverVal,
        `RBAC parity mismatch for role=${serverKey}, permission=${permKey}`
      );
    }

    // Only Super Admin may permanently purge records
    if (serverKey === 'super_admin') {
      assert.equal(SERVER_ROLE_PERMISSIONS_MATRIX[serverKey].permanentPurge, true);
      assert.equal(SERVER_ROLE_PERMISSIONS_MATRIX[serverKey].deleteOrders, true);
      assert.equal(SERVER_ROLE_PERMISSIONS_MATRIX[serverKey].deleteCustomers, true);
    } else {
      assert.equal(SERVER_ROLE_PERMISSIONS_MATRIX[serverKey].permanentPurge, false);
    }

    if (serverKey === 'visa_operations_manager') {
      assert.equal(SERVER_ROLE_PERMISSIONS_MATRIX[serverKey].deleteOrders, true);
      assert.equal(SERVER_ROLE_PERMISSIONS_MATRIX[serverKey].deleteCustomers, true);
    } else if (serverKey === 'document_reviewer' || serverKey === 'customer_support') {
      assert.equal(SERVER_ROLE_PERMISSIONS_MATRIX[serverKey].deleteOrders, false);
      assert.equal(SERVER_ROLE_PERMISSIONS_MATRIX[serverKey].deleteCustomers, false);
    }
  }
});

test('evaluateCustomerSoftDeleteGuard blocks active or paid customers and allows closed unpaid ones', () => {
  const paidCustomerApp = makeAppRecord({
    id: 'app_paid',
    referenceId: 'NSK-2026-100010',
    fullName: 'محمود عادل',
    phoneNumber: '01099887766',
    status: ApplicationRecordStatus.VISA_ISSUED,
    payment: {
      status: 'confirmed',
      paidAmountEgp: 7900,
      currency: 'EGP',
      paymentSource: 'bank_transfer',
      paymentReference: 'TRX-8899',
      confirmedAtIso: '2026-06-01T12:00:00.000Z',
      confirmedByEmail: 'nashkatourism@gmail.com',
    },
  });

  const paidGuard = evaluateCustomerSoftDeleteGuard({
    fullName: 'محمود عادل',
    phoneNumber: '01099887766',
    applications: [paidCustomerApp],
  });
  assert.equal(paidGuard.allowed, false);
  assert.deepEqual(paidGuard.blockingReferenceIds, ['NSK-2026-100010']);

  const activeUnpaidApp = makeAppRecord({
    id: 'app_active',
    referenceId: 'NSK-2026-100011',
    fullName: 'ياسر حسن',
    phoneNumber: '01122334455',
    status: ApplicationRecordStatus.DOCUMENTS_UNDER_REVIEW,
  });
  const activeGuard = evaluateCustomerSoftDeleteGuard({
    fullName: 'ياسر حسن',
    phoneNumber: '01122334455',
    applications: [activeUnpaidApp],
  });
  assert.equal(activeGuard.allowed, false);

  const rejectedUnpaidApp = makeAppRecord({
    id: 'app_rejected',
    referenceId: 'NSK-2026-100012',
    fullName: 'سمير سالم',
    phoneNumber: '01233445566',
    status: ApplicationRecordStatus.REJECTED,
  });
  const closedGuard = evaluateCustomerSoftDeleteGuard({
    fullName: 'سمير سالم',
    phoneNumber: '01233445566',
    applications: [rejectedUnpaidApp],
  });
  assert.equal(closedGuard.allowed, true);
  assert.deepEqual(closedGuard.blockingReferenceIds, []);
});

test('evaluateApplicationPurgeGuard requires soft-delete and protects paid or visa-issued orders', () => {
  const activePurge = evaluateApplicationPurgeGuard({
    referenceId: 'NSK-2026-200001',
    status: ApplicationRecordStatus.NEW_SUBMISSION,
  });
  assert.equal(activePurge.canPurge, false);

  const trashedPaidPurge = evaluateApplicationPurgeGuard({
    referenceId: 'NSK-2026-200002',
    status: ApplicationRecordStatus.READY_FOR_PROCESSING,
    payment: { status: 'confirmed' },
    softDelete: {
      deletedAtIso: '2026-06-02T10:00:00.000Z',
      deletedByEmail: 'nashkatourism@gmail.com',
      deletedByRole: 'super_admin',
      deleteReason: 'اختبار الحماية',
    },
  });
  assert.equal(trashedPaidPurge.canPurge, false);

  const trashedIssuedPurge = evaluateApplicationPurgeGuard({
    referenceId: 'NSK-2026-200003',
    status: ApplicationRecordStatus.VISA_ISSUED,
    softDelete: {
      deletedAtIso: '2026-06-02T10:00:00.000Z',
      deletedByEmail: 'nashkatourism@gmail.com',
      deletedByRole: 'super_admin',
      deleteReason: 'أرشفة اختبارية',
    },
  });
  assert.equal(trashedIssuedPurge.canPurge, false);

  const safeDraftTrashedPurge = evaluateApplicationPurgeGuard({
    referenceId: 'NSK-2026-200004',
    status: ApplicationRecordStatus.REJECTED,
    softDelete: {
      deletedAtIso: '2026-06-02T10:00:00.000Z',
      deletedByEmail: 'nashkatourism@gmail.com',
      deletedByRole: 'super_admin',
      deleteReason: 'طلب مكرر ملغى بدون سداد',
    },
  });
  assert.equal(safeDraftTrashedPurge.canPurge, true);
});

test('deriveAdminCustomers excludes soft-deleted items, keeps leads, and preserves shared-phone identities non-destructively', () => {
  const recA = makeAppRecord({
    id: 'a1',
    referenceId: 'NSK-2026-300001',
    fullName: 'محمد إبراهيم',
    phoneNumber: '01055556666',
  });
  const recB = makeAppRecord({
    id: 'a2',
    referenceId: 'NSK-2026-300002',
    fullName: 'فاطمة إبراهيم',
    phoneNumber: '01055556666',
  });
  const trashedApp = makeAppRecord({
    id: 'a3',
    referenceId: 'NSK-2026-300003',
    fullName: 'سجل محذوف',
    phoneNumber: '01077778888',
    softDelete: {
      deletedAtIso: '2026-06-02T10:00:00.000Z',
      deletedByEmail: 'nashkatourism@gmail.com',
      deletedByRole: 'super_admin',
      deleteReason: 'تجربة سلة المحذوفات',
    },
  });

  const leads: ProgressiveLeadRecord[] = [
    {
      id: 'lead_1',
      leadSessionId: 'sess_1',
      fullName: 'كريم طارق',
      phoneNumber: '01511223344',
      nationality: 'مصري',
      currentProfession: 'طبيب',
      status: 'preliminary_lead',
      sourceStep: 1,
      createdAt: '2026-06-02T09:00:00.000Z',
      updatedAt: '2026-06-02T09:00:00.000Z',
    },
    {
      id: 'lead_deleted',
      leadSessionId: 'sess_2',
      fullName: 'عميل محتمل محذوف',
      phoneNumber: '01599887766',
      nationality: 'مصري',
      currentProfession: 'محاسب',
      status: 'preliminary_lead',
      sourceStep: 1,
      createdAt: '2026-06-02T09:00:00.000Z',
      updatedAt: '2026-06-02T09:00:00.000Z',
      softDelete: {
        deletedAtIso: '2026-06-02T10:00:00.000Z',
        deletedByEmail: 'nashkatourism@gmail.com',
        deletedByRole: 'super_admin',
        deleteReason: 'بيانات ناقصة',
      },
    },
  ];

  const derived = deriveAdminCustomers([recA, recB, trashedApp], leads);
  assert.equal(derived.length, 3, 'Must keep distinct identities without auto-merging and hide trashed items');

  const sharedRecords = derived.filter((c) => c.phoneNumber === '01055556666');
  assert.equal(sharedRecords.length, 2);
  assert.equal(sharedRecords[0].hasSharedPhoneConflict, true);
  assert.equal(sharedRecords[1].hasSharedPhoneConflict, true);

  const leadCustomer = derived.find((c) => c.leadId === 'lead_1');
  assert.ok(leadCustomer);
  assert.equal(leadCustomer.isLeadOnly, true);
  assert.equal(leadCustomer.hasActiveOrConfirmedOrders, false);
});

test('buildNonDestructiveDataQualityReport reports honest emptyScope and skips soft-deleted records', () => {
  const emptyDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nashka-dq-'));
  try {
    const emptyReport = buildNonDestructiveDataQualityReport([], 0, emptyDir);
    assert.equal(emptyReport.emptyScope, true);
    assert.equal(emptyReport.scanStatus, 'clean_within_scope');
    assert.equal(emptyReport.issues.length, 0);

    const sampleTestApp = makeAppRecord({
      id: 'dq_1',
      referenceId: 'NSK-2026-400001',
      fullName: 'Test Sandbox User',
      phoneNumber: '12345',
      documents: [],
    });
    const trashedDuplicate = makeAppRecord({
      id: 'dq_trashed',
      referenceId: 'NSK-2026-400001',
      fullName: 'Ignored Trashed',
      phoneNumber: '01012345678',
      softDelete: {
        deletedAtIso: '2026-06-02T10:00:00.000Z',
        deletedByEmail: 'nashkatourism@gmail.com',
        deletedByRole: 'super_admin',
        deleteReason: 'اختبار',
      },
    });

    const findingsReport = buildNonDestructiveDataQualityReport(
      [sampleTestApp, trashedDuplicate],
      0,
      emptyDir
    );
    assert.equal(findingsReport.emptyScope, false);
    assert.equal(findingsReport.totalRecordsScanned, 1);
    assert.equal(findingsReport.scanStatus, 'findings');
    assert.ok(findingsReport.issues.some((i) => i.code === 'invalid_phone_format'));
    assert.ok(findingsReport.issues.some((i) => i.code === 'test_data_contamination'));
    assert.ok(
      !findingsReport.issues.some((i) => i.code === 'duplicate_reference_id'),
      'Soft-deleted record must not trigger active duplicate reference finding'
    );
  } finally {
    fs.rmSync(emptyDir, { recursive: true, force: true });
  }
});

test('DocumentsReviewTab enforces preview-before-approve and preview error state', () => {
  const docTabSource = fs.readFileSync(
    path.resolve(process.cwd(), 'src/pages/Admin/components/DocumentsReviewTab.tsx'),
    'utf-8'
  );
  assert.ok(
    docTabSource.includes('disabled={!isPreviewLoadedForActive'),
    'Approve button must stay disabled until the active document preview has loaded'
  );
  assert.ok(
    docTabSource.includes('previewError'),
    'DocumentsReviewTab must pass previewError state cleanly to InlineDocumentViewer'
  );
});
