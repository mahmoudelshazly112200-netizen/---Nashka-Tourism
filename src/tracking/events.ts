/**
 * Canonical Event Definitions & Non-PII Event Architecture — NASHKA TOURISM
 */

export const META_STANDARD_EVENTS = {
  PAGE_VIEW: 'PageView',
  VIEW_CONTENT: 'ViewContent',
  LEAD: 'Lead',
  PURCHASE: 'Purchase',
  SUBMIT_APPLICATION: 'SubmitApplication',
  CONTACT: 'Contact',
  INITIATE_CHECKOUT: 'InitiateCheckout',
  COMPLETE_REGISTRATION: 'CompleteRegistration',
} as const;

export const CUSTOM_EVENTS = {
  WHATSAPP_CLICK: 'WhatsAppClick',
  PHONE_CLICK: 'PhoneClick',
  FORM_VIEW: 'FormView',
  FORM_START: 'FormStart',
  FORM_ERROR: 'FormError',
  FORM_SUBMIT_ATTEMPT: 'FormSubmitAttempt',
  CTA_CLICK: 'CTA_Click',
  QUALIFIED_LEAD: 'QualifiedLead',
} as const;

export type MetaStandardEventName =
  (typeof META_STANDARD_EVENTS)[keyof typeof META_STANDARD_EVENTS];

export type CustomEventName = (typeof CUSTOM_EVENTS)[keyof typeof CUSTOM_EVENTS];

export type TrackableEventName = MetaStandardEventName | CustomEventName;

export const GA4_EVENT_NAME_MAP: Record<TrackableEventName, string> = {
  PageView: 'page_view',
  ViewContent: 'view_content',
  Lead: 'generate_lead',
  QualifiedLead: 'qualified_lead',
  Purchase: 'purchase',
  SubmitApplication: 'submit_application',
  Contact: 'contact',
  InitiateCheckout: 'begin_checkout',
  CompleteRegistration: 'sign_up',
  WhatsAppClick: 'whatsapp_click',
  PhoneClick: 'phone_click',
  FormView: 'form_view',
  FormStart: 'form_start',
  FormError: 'form_error',
  FormSubmitAttempt: 'form_submit_attempt',
  CTA_Click: 'cta_click',
};

export interface ActionTrackingMetadata {
  button_name: string;
  button_location: string;
  section_name: string;
  event_source?: string;
  target_path?: string;
}

export interface FormErrorTrackingMetadata {
  error_type: 'validation' | 'file_validation' | 'server_error';
  step_number: number;
  error_count: number;
  invalid_fields: string[];
}

export interface ConfirmedConversionInput {
  referenceId: string;
  applicantsCount: number;
  totalAmountEgp: number;
}

export function generateTrackingEventId(prefix = 'evt'): string {
  const cleanPrefix = prefix.replace(/[^a-z0-9_-]/gi, '').slice(0, 16) || 'evt';
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.randomUUID) {
    return `${cleanPrefix}_${globalThis.crypto.randomUUID()}`;
  }
  const randomPart = Math.random().toString(36).slice(2, 10);
  return `${cleanPrefix}_${Date.now().toString(36)}_${randomPart}`;
}

export function buildOrderConversionEventId(
  eventType: 'Lead' | 'QualifiedLead' | 'Purchase' | 'SubmitApplication',
  referenceId: string
): string {
  const cleanRef = referenceId
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '');
  if (!cleanRef) {
    return generateTrackingEventId(eventType.toLowerCase());
  }

  const prefixMap: Record<typeof eventType, string> = {
    Lead: 'lead',
    QualifiedLead: 'qlead',
    Purchase: 'purch',
    SubmitApplication: 'app',
  };

  return `${prefixMap[eventType]}_${cleanRef}`;
}
