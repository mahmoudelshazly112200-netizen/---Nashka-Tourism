/**
 * Visa Application Form Lifecycle Tracking Hook — NASHKA TOURISM
 *
 * Implements the 6-stage form lifecycle without sending any PII or form values:
 * 1. FormView
 * 2. FormStart (once on first field/file interaction)
 * 3. FormError (validation, file validation, or server errors — field names only)
 * 4. FormSubmitAttempt (immediately prior to network submit after validation passes)
 * 5. Lead (ONLY after server & database confirmation with confirmedReferenceId)
 * 6. SubmitApplication (ONLY after server & database confirmation with confirmedReferenceId)
 */

import { useCallback, useEffect, useRef } from 'react';
import { VISA_SERVICE_CONFIG } from '../constants/brand';
import { SubmissionOutcome, SubmissionOutcomeStatus } from '../types/visa';
import {
  trackConfirmedConversion,
  trackFormError,
  trackFormStart,
  trackFormSubmitAttempt,
  trackFormView,
} from './trackingManager';

export function useVisaFormTracking(params: {
  currentStep: number;
  outcome: SubmissionOutcome;
  applicantsCount: number;
}) {
  const hasTrackedViewRef = useRef(false);
  const hasStartedFormRef = useRef(false);
  const trackedServerErrorTimestampRef = useRef<string | null>(null);
  const confirmedRefHandledRef = useRef<string | null>(null);

  // 1. FormView — fire once when unconfirmed form mounts
  useEffect(() => {
    if (
      !hasTrackedViewRef.current &&
      params.outcome.status !== SubmissionOutcomeStatus.SUBMITTED_CONFIRMED
    ) {
      hasTrackedViewRef.current = true;
      trackFormView(params.currentStep);
    }
  }, [params.currentStep, params.outcome.status]);

  // 2. FormStart — fire once upon first interaction with any form control
  const markFormStarted = useCallback(
    (stepNumber = params.currentStep) => {
      if (hasStartedFormRef.current) return;
      hasStartedFormRef.current = true;
      trackFormStart(stepNumber);
    },
    [params.currentStep]
  );

  // 3. FormError — step/full validation or file upload errors (zero PII)
  const reportFormErrors = useCallback(
    (
      errorType: 'validation' | 'file_validation',
      stepNumber: number,
      invalidFields: string[]
    ) => {
      if (invalidFields.length === 0) return;
      trackFormError({
        error_type: errorType,
        step_number: stepNumber,
        error_count: invalidFields.length,
        invalid_fields: invalidFields.slice(0, 12),
      });
    },
    []
  );

  // 4. FormSubmitAttempt
  const reportSubmitAttempt = useCallback(() => {
    trackFormSubmitAttempt(params.applicantsCount);
  }, [params.applicantsCount]);

  // 3b & 5 & 6. Observe server outcome -> FormError on ERROR; Lead + SubmitApplication ONLY on SUBMITTED_CONFIRMED
  useEffect(() => {
    if (params.outcome.status === SubmissionOutcomeStatus.ERROR) {
      const errTs = params.outcome.timestamp || 'error';
      if (trackedServerErrorTimestampRef.current !== errTs) {
        trackedServerErrorTimestampRef.current = errTs;
        trackFormError({
          error_type: 'server_error',
          step_number: params.currentStep,
          error_count: 1,
          invalid_fields: ['server_submission'],
        });
      }
      return;
    }

    if (
      params.outcome.status === SubmissionOutcomeStatus.SUBMITTED_CONFIRMED &&
      params.outcome.confirmedReferenceId
    ) {
      const refId = params.outcome.confirmedReferenceId;
      if (confirmedRefHandledRef.current === refId) {
        return;
      }
      confirmedRefHandledRef.current = refId;
      trackConfirmedConversion({
        referenceId: refId,
        applicantsCount: params.applicantsCount,
        totalAmountEgp:
          params.outcome.calculatedTotalEgp ??
          params.applicantsCount * VISA_SERVICE_CONFIG.pricePerPersonEgp,
      });
    }
  }, [
    params.outcome.status,
    params.outcome.timestamp,
    params.outcome.confirmedReferenceId,
    params.outcome.calculatedTotalEgp,
    params.applicantsCount,
    params.currentStep,
  ]);

  const resetFormTrackingSession = useCallback(() => {
    hasTrackedViewRef.current = false;
    hasStartedFormRef.current = false;
    trackedServerErrorTimestampRef.current = null;
    confirmedRefHandledRef.current = null;
  }, []);

  return {
    markFormStarted,
    reportFormErrors,
    reportSubmitAttempt,
    resetFormTrackingSession,
  };
}
