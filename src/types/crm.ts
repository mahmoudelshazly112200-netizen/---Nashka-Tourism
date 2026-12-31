export type CrmNavKey =
  | 'home'
  | 'incoming'
  | 'customers'
  | 'orders'
  | 'payments'
  | 'settings';

export type CrmVisaType =
  | 'tourist_standard'
  | 'tourist_evisa'
  | 'umrah'
  | 'visit'
  | 'other';

export type CrmOrderStatus =
  | 'received'
  | 'under_review'
  | 'needs_action'
  | 'biometrics'
  | 'ready_submission'
  | 'issued'
  | 'rejected'
  | 'postponed';

export type CrmOrderPriority = 'normal' | 'urgent';

export type CrmPaymentStatus = 'unpaid' | 'partial' | 'paid';

export type CrmPaymentMethod =
  | 'bank_transfer'
  | 'instapay'
  | 'cash'
  | 'pos_card'
  | 'online'
  | 'other';

export type CrmDocumentCategory =
  | 'passport'
  | 'personal_photo'
  | 'supporting_visa'
  | 'bank_statement'
  | 'biometrics_appointment'
  | 'payment_receipt'
  | 'issued_visa'
  | 'other';

export type CrmDocumentVerification = 'pending' | 'approved' | 'needs_replacement';

export type CrmTimelineCategory =
  | 'conversation'
  | 'status_action'
  | 'document_action'
  | 'payment_action'
  | 'biometrics_action'
  | 'whatsapp_draft'
  | 'system_note';

export type CrmTimelineChannel =
  | 'internal'
  | 'phone_call'
  | 'whatsapp_manual'
  | 'whatsapp_future_hook'
  | 'in_person'
  | 'email';

export interface CrmCustomer {
  id: string;
  fullName: string;
  normalizedName: string;
  phoneNumber: string;
  phoneLast9: string;
  email?: string;
  nationality: string;
  profession?: string;
  passportNumber?: string;
  notes?: string;
  beneficiariesCount: number;
  ordersCount: number;
  totalQuotedEgp: number;
  totalPaidEgp: number;
  ownerAdminEmail: string;
  createdByUid: string;
  createdAtIso: string;
}

export interface CrmBeneficiary {
  id: string;
  customerId: string;
  fullName: string;
  relationshipAr: string;
  nationality: string;
  passportNumber?: string;
  passportExpiryDate?: string;
  phoneNumber?: string;
  notes?: string;
  ownerAdminEmail: string;
  createdByUid: string;
  createdAtIso: string;
}

export interface CrmVisaOrder {
  id: string;
  orderCode: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  linkedApplicationId?: string;
  beneficiaryIds: string[];
  beneficiaryNames: string[];
  applicantsCount: number;
  visaType: CrmVisaType;
  status: CrmOrderStatus;
  priority: CrmOrderPriority;
  expectedTravelDate?: string;
  biometricsDate?: string;
  biometricsCenter?: string;
  totalAmountEgp: number;
  paidAmountEgp: number;
  remainingAmountEgp: number;
  paymentStatus: CrmPaymentStatus;
  documentsCount: number;
  notes?: string;
  ownerAdminEmail: string;
  createdByUid: string;
  createdAtIso: string;
}

export interface CrmPayment {
  id: string;
  orderId: string;
  orderCode: string;
  customerId: string;
  customerName: string;
  amountEgp: number;
  method: CrmPaymentMethod;
  reference?: string;
  paymentDate: string;
  notes?: string;
  recordedByEmail: string;
  recordedByUid: string;
  ownerAdminEmail: string;
  createdAtIso: string;
}

export interface CrmDocument {
  id: string;
  orderId?: string;
  customerId: string;
  beneficiaryName?: string;
  category: CrmDocumentCategory;
  labelAr: string;
  fileName: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp' | 'application/pdf';
  fileSizeBytes: number;
  verificationStatus: CrmDocumentVerification;
  dataUrl: string;
  notes?: string;
  uploadedByEmail: string;
  uploadedByUid: string;
  ownerAdminEmail: string;
  createdAtIso: string;
}

export interface CrmTimelineEntry {
  id: string;
  orderId?: string;
  customerId: string;
  category: CrmTimelineCategory;
  channel: CrmTimelineChannel;
  titleAr: string;
  body?: string;
  actorEmail: string;
  actorUid: string;
  ownerAdminEmail: string;
  createdAtIso: string;
}

export interface CrmWhatsappTemplate {
  key: string;
  labelAr: string;
  triggerStatus?: CrmOrderStatus | 'payment_recorded';
  bodyAr: string;
  enabled: boolean;
}

export interface CrmWorkspaceSettings {
  id: 'workspace';
  defaultVisaPricesEgp: Record<CrmVisaType, number>;
  whatsappHookEnabled: boolean;
  whatsappProviderPlaceholder?: string;
  whatsappTemplates: CrmWhatsappTemplate[];
  autoLogStatusChanges: boolean;
  ownerAdminEmail: string;
  updatedByUid: string;
  updatedAtIso: string;
}

export interface DuplicateCheckResult {
  exactMatch: CrmCustomer | null;
  sharedPhoneMatches: CrmCustomer[];
  similarNameMatches: CrmCustomer[];
}
