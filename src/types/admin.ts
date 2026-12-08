import { BankStatementStatus } from './visa';

export enum ApplicationRecordStatus {
  NEW_SUBMISSION = 'new_submission',
  DOCUMENTS_UNDER_REVIEW = 'documents_under_review',
  ADDITIONAL_INFO_NEEDED = 'additional_info_needed',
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
    | 'whatsapp_notification';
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
}

export interface AdminPermissions {
  viewApplications: boolean;
  updateApplicationStatus: boolean;
  reviewDocuments: boolean;
  manageCustomers: boolean;
  managePayments: boolean;
  manageUsersAndRoles: boolean;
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
  | 'testimonial_change'
  | 'diagnostics_run';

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
  | 'missing_cloud_sync_hint';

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
  issues: DataQualityDiagnosticItem[];
}
