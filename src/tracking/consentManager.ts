/**
 * Privacy & Tracking Consent Manager — NASHKA TOURISM
 *
 * Manages user consent independently from visa form data-processing consent.
 * Optional tracking (analytics / marketing) stays disabled until explicitly granted
 * whenever `TRACKING_CONFIG.CONSENT_REQUIRED` is true.
 */

import { TRACKING_CONFIG } from './config';

export type ConsentCategory = 'necessary' | 'analytics' | 'marketing';
export type ConsentDecision = 'pending' | 'accepted_all' | 'rejected_optional' | 'custom';

export interface ConsentState {
  version: number;
  necessary: true;
  analytics: boolean;
  marketing: boolean;
  decision: ConsentDecision;
  updatedAtIso: string | null;
}

const CONSENT_STORAGE_KEY = 'nashka_tracking_consent_v1';
const CONSENT_VERSION = 1;

const DEFAULT_PENDING_CONSENT: ConsentState = {
  version: CONSENT_VERSION,
  necessary: true,
  analytics: false,
  marketing: false,
  decision: 'pending',
  updatedAtIso: null,
};

type ConsentListener = (state: ConsentState) => void;
type PreferencesModalListener = (open: boolean) => void;

const consentListeners = new Set<ConsentListener>();
const modalListeners = new Set<PreferencesModalListener>();

let memoryConsentState: ConsentState | null = null;

function isValidStoredConsent(candidate: unknown): candidate is ConsentState {
  if (!candidate || typeof candidate !== 'object') return false;
  const obj = candidate as Partial<ConsentState>;
  return (
    obj.version === CONSENT_VERSION &&
    obj.necessary === true &&
    typeof obj.analytics === 'boolean' &&
    typeof obj.marketing === 'boolean' &&
    (obj.decision === 'pending' ||
      obj.decision === 'accepted_all' ||
      obj.decision === 'rejected_optional' ||
      obj.decision === 'custom')
  );
}

function readStoredConsent(): ConsentState {
  if (typeof window === 'undefined') {
    return memoryConsentState ?? DEFAULT_PENDING_CONSENT;
  }

  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (isValidStoredConsent(parsed)) {
        memoryConsentState = parsed;
        return parsed;
      }
    }
  } catch {
    // Fallback to memory state if localStorage is blocked
  }

  return memoryConsentState ?? DEFAULT_PENDING_CONSENT;
}

function persistConsentState(nextState: ConsentState): void {
  memoryConsentState = nextState;

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(nextState));
    } catch {
      // Non-fatal if storage unavailable
    }
  }

  for (const listener of consentListeners) {
    try {
      listener(nextState);
    } catch {
      // Keep notifying remaining listeners
    }
  }
}

export function getConsentState(): ConsentState {
  return readStoredConsent();
}

export function hasDecidedConsent(): boolean {
  return getConsentState().decision !== 'pending';
}

export function isCategoryAllowed(
  category: Exclude<ConsentCategory, 'necessary'>,
  options?: { consentRequired?: boolean; trackingEnabled?: boolean }
): boolean {
  const trackingEnabled = options?.trackingEnabled ?? TRACKING_CONFIG.TRACKING_ENABLED;
  if (!trackingEnabled) return false;

  const consentRequired = options?.consentRequired ?? TRACKING_CONFIG.CONSENT_REQUIRED;
  if (!consentRequired) return true;

  const current = getConsentState();
  if (current.decision === 'pending') return false;
  return Boolean(current[category]);
}

export function acceptAllConsent(): ConsentState {
  const next: ConsentState = {
    version: CONSENT_VERSION,
    necessary: true,
    analytics: true,
    marketing: true,
    decision: 'accepted_all',
    updatedAtIso: new Date().toISOString(),
  };
  persistConsentState(next);
  return next;
}

export function rejectOptionalConsent(): ConsentState {
  const next: ConsentState = {
    version: CONSENT_VERSION,
    necessary: true,
    analytics: false,
    marketing: false,
    decision: 'rejected_optional',
    updatedAtIso: new Date().toISOString(),
  };
  persistConsentState(next);
  return next;
}

export function saveCustomConsent(prefs: { analytics: boolean; marketing: boolean }): ConsentState {
  const analytics = Boolean(prefs.analytics);
  const marketing = Boolean(prefs.marketing);
  const decision: ConsentDecision =
    analytics && marketing
      ? 'accepted_all'
      : !analytics && !marketing
      ? 'rejected_optional'
      : 'custom';

  const next: ConsentState = {
    version: CONSENT_VERSION,
    necessary: true,
    analytics,
    marketing,
    decision,
    updatedAtIso: new Date().toISOString(),
  };
  persistConsentState(next);
  return next;
}

export function resetConsentState(): void {
  memoryConsentState = DEFAULT_PENDING_CONSENT;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(CONSENT_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }
  for (const listener of consentListeners) {
    listener(DEFAULT_PENDING_CONSENT);
  }
}

export function subscribeConsent(listener: ConsentListener): () => void {
  consentListeners.add(listener);
  return () => {
    consentListeners.delete(listener);
  };
}

export function openConsentPreferences(): void {
  for (const listener of modalListeners) {
    listener(true);
  }
}

export function subscribeConsentPreferencesModal(listener: PreferencesModalListener): () => void {
  modalListeners.add(listener);
  return () => {
    modalListeners.delete(listener);
  };
}
