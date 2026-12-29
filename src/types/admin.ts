import { BankStatementStatus } from './visa';

export enum ApplicationRecordStatus {
  NEW_SUBMISSION = 'new_submission',
  DOCUMENTS_UNDER_REVIEW = 'documents_under_review',
  ADDITIONAL_INFO_NEEDED = 'additional_info_needed',
  CUSTOMER_NO_ANSWER = 'customer_no_answer',
  CUSTOMER_POSTPONED = 'customer_postponed',
  CONTACT_REQUESTED = 'contact_requested',
  READY_FOR_PROCESSING = 'ready_for_processing',
  VISA_ISSUED = 'visa_issued',
  REJECTED = 'rejected',
}

export enum AdminRole {
  SUPER_ADMIN = 'super_admin',
  VISA_OPERATIONS_MANAGER = 'visa_operations_manager',
  DOCUMENT_REVIEWER = 'document_reviewer',
  CUSTOMER_SUPPORT = 'customer_support',
}

export enum DocumentVerificationStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REPLACEMENT_REQUIRED = 'replacement_required',
}

export interface SoftDeleteMetadata {
  deletedAtIso: string;
  deletedByEmail: string;
  deletedByRole: string;
  deleteReason: string;
  originalStatus?: string;
}

export interface AdminDocumentItem {
  id: string;
  type: 'passport' | 'personal_photo';
  labelAr: string;
  fileName: string;
  storedFileName?: string;
  fileSizeBytes: number;
  mimeType: string;
  verificationStatus: DocumentVerificationStatus;
  replacementReason?: string;
  softDelete?: SoftDeleteMetadata;
}

export interface WhatsappConfirmationState {
  status: 'sent' | 'failed';
  idempotencyKey: string;
  recipientPhone: string;
  attempts: number;
  lastAttemptAtIso: string;
  sentAtIso?: string;
  failureReason?: string;
  templateParameters: [string, string, string, string];
  messagePreview: string;
}

export interface ApplicationHistoryEntry {
  id: string;
  timestampIso: string;
  actorEmail: string;
  actorRoleAr: string;
  actionType:
    | 'status_change'
    | 'document_review'
    | 'note_update'
    | 'assignment_update'
    | 'whatsapp_notification'
    | 'soft_delete'
    | 'restore_record';
  summaryAr: string;
  note?: string;
}

export interface ApplicationApplicantItem {
  id: string;
  fullName: string;
  relationAr: string;
  passportStatus: DocumentVerificationStatus;
  photoStatus: DocumentVerificationStatus;
  biometricStatus: 'pending' | 'scheduled' | 'completed';
  notes?: string;
}

export interface ApplicationQualificationInfo {
  qualifiedAtIso: string;
  qualifiedByEmail: string;
  note?: string;
  capiEventId?: string;
  capiSent?: boolean;
  capiMode?: string;
  capiSkippedReason?: string;
  metaErrorCode?: number;
  metaErrorSubcode?: number;
  fbtraceId?: string;
}

export type PaymentConfirmationSource =
  | 'bank_transfer'
  | 'instapay'
  | 'cash_office'
  | 'pos_card'
  | 'online_gateway';

export interface ApplicationPaymentInfo {
  status: 'confirmed';
  paidAmountEgp: number;
  currency: 'EGP';
  paymentSource: PaymentConfirmationSource;
  paymentReference: string;
  confirmedAtIso: string;
  confirmedByEmail: string;
  capiEventId?: string;
  capiSent?: boolean;
  capiMode?: string;
  capiSkippedReason?: string;
  metaErrorCode?: number;
  metaErrorSubcode?: number;
  fbtraceId?: string;
}

export interface AdminApplicationRecord {
  id: string;
  referenceId: string;
  trackingKey?: string;
  customerId: string;
  fullName: string;
  phoneNumber: string;
  nationality: string;
  currentProfession: string;
  expectedTravelDate: string;
  applicantsCount: number;
  totalAmountEgp: number;
  bankStatementStatus: BankStatementStatus;
  explanatoryNotes: string;
  internalNotes?: string;
  assignedToEmail?: string;
  assignedToNameAr?: string;
  biometricsAppointmentDate?: string;
  biometricsCenter?: string;
  applicants?: ApplicationApplicantItem[];
  status: ApplicationRecordStatus;
  documents: AdminDocumentItem[];
  statusHistory?: ApplicationHistoryEntry[];
  whatsappConfirmation?: WhatsappConfirmationState;
  qualification?: ApplicationQualificationInfo;
  payment?: ApplicationPaymentInfo;
  softDelete?: SoftDeleteMetadata;
  createdAt: string;
  source: 'backend_persisted' | 'cloud_firestore';
}

export interface AdminCustomerSummary {
  id: string;
  fullName: string;
  phoneNumber: string;
  nationality: string;
  currentProfession: string;
  applicationsCount: number;
  totalSpentEgp: number;
  lastActivityAt: string;
  hasSharedPhoneConflict?: boolean;
  sharedPhoneDistinctNamesCount?: number;
  sharedPhoneCounterpartNames?: string[];
  latestReferenceId?: string;
  latestStatus?: ApplicationRecordStatus;
  hasLeadOrigin?: boolean;
  isLeadOnly?: boolean;
  leadId?: string;
  hasActiveOrConfirmedOrders?: boolean;
}

export interface AdminPermissions {
  viewApplications: boolean;
  updateApplicationStatus: boolean;
  reviewDocuments: boolean;
  manageCustomers: boolean;
  managePayments: boolean;
  manageUsersAndRoles: boolean;
  deleteOrders: boolean;
  deleteCustomers: boolean;
  softDeleteRecords: boolean;
  restoreTrash: boolean;
  permanentPurge: boolean;
  exportData: boolean;
  manageIntegrations: boolean;
  viewAuditLogs: boolean;
}

export interface RolePermissionMatrix {
  role: AdminRole;
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  permissions: AdminPermissions;
}

export type AssignableStaffRole = Exclude<AdminRole, AdminRole.SUPER_ADMIN>;

export interface StaffDirectoryEntry {
  staffKey: string;
  email: string;
  displayName: string;
  role: AssignableStaffRole;
  ownerAdminEmail: string;
  addedByUid: string;
  createdAtIso?: string;
}

export interface ProgressiveLeadRecord {
  id: string;
  leadSessionId: string;
  fullName: string;
  phoneNumber: string;
  nationality: string;
  currentProfession: string;
  status: 'preliminary_lead' | 'converted';
  sourceStep: 1;
  createdAt: string;
  updatedAt: string;
  convertedReferenceId?: string;
  convertedAt?: string;
  softDelete?: SoftDeleteMetadata;
}

export type IntegrationServiceStatus =
  | 'active'
  | 'unverified'
  | 'attention_needed'
  | 'disabled';

export type AuditActionType =
  | 'application_created'
  | 'status_change'
  | 'document_review'
  | 'note_update'
  | 'assignment_update'
  | 'whatsapp_notification'
  | 'document_viewed'
  | 'csv_exported'
  | 'staff_role_change'
  | 'staff_revoked'
  | 'testimonial_change'
  | 'diagnostics_run'
  | 'soft_delete'
  | 'restore_record'
  | 'permanent_purge'
  | 'bulk_action';

export interface AuditLogEntry {
  id: string;
  timestampIso: string;
  actorEmail: string;
  actorRole: AdminRole | string;
  actorRoleAr: string;
  actionType: AuditActionType;
  targetType: 'application' | 'document' | 'customer' | 'staff' | 'testimonial' | 'system';
  targetId: string;
  referenceId?: string;
  summaryAr: string;
  note?: string;
}

export type DiagnosticIssueCode =
  | 'duplicate_reference_id'
  | 'near_duplicate_submission'
  | 'shared_phone_multiple_names'
  | 'invalid_phone_format'
  | 'missing_uploaded_file'
  | 'missing_cloud_sync_hint'
  | 'incomplete_application'
  | 'status_inconsistency'
  | 'arithmetic_mismatch'
  | 'test_data_contamination';

export type DataQualityRunState =
  | 'unrun'
  | 'loading'
  | 'clean_within_scope'
  | 'findings'
  | 'failed';

export interface DataQualityDiagnosticItem {
  id: string;
  code: DiagnosticIssueCode;
  severity: 'critical' | 'warning' | 'info';
  titleAr: string;
  detailAr: string;
  affectedIds: string[];
  referenceIds: string[];
}

export interface DataQualityReport {
  checkedAtIso: string;
  totalRecordsScanned: number;
  totalLeadsScanned: number;
  criticalCount: number;
  warningCount: number;
  infoCount: number;
  scanStatus?: 'clean_within_scope' | 'findings';
  emptyScope?: boolean;
  issues: DataQualityDiagnosticItem[];
}

export type TrashRecordType = 'application' | 'lead' | 'customer' | 'testimonial' | 'document';

export interface AdminTrashItem {
  id: string;
  recordType: TrashRecordType;
  recordId: string;
  parentApplicationId?: string;
  referenceId?: string;
  displayName: string;
  subtitleAr: string;
  amountEgp?: number;
  deletedAtIso: string;
  deletedByEmail: string;
  deletedByRole: string;
  deletedByRoleAr: string;
  deleteReason: string;
  canPurge: boolean;
  purgeBlockedReasonAr?: string;
  source: 'backend_persisted' | 'cloud_firestore';
}
