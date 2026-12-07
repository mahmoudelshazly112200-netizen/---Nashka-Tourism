import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPreEligibilityWhatsappMessage,
  evaluatePreEligibility,
} from './eligibility';

test('Egyptian applicant with valid used US/UK/Schengen visa qualifies via supporting-visas', () => {
  const result = evaluatePreEligibility({
    nationalityGroup: 'egyptian',
    ageBracket: 'adult_18_plus',
    residencyStatus: 'egypt',
    supportingPermit: 'valid_used_us_uk_schengen',
  });

  assert.equal(result.isPotentiallyEligible, true);
  assert.equal(result.recommendedTrackId, 'supporting-visas');
});

test('Egyptian applicant with GCC residency qualifies via gcc-residency', () => {
  const result = evaluatePreEligibility({
    nationalityGroup: 'egyptian',
    ageBracket: 'adult_18_plus',
    residencyStatus: 'gcc',
    supportingPermit: 'unused_or_none',
  });

  assert.equal(result.isPotentiallyEligible, true);
  assert.equal(result.recommendedTrackId, 'gcc-residency');
});

test('Applicant with permanent residency in US/UK/EU qualifies via permanent-residency', () => {
  const result = evaluatePreEligibility({
    nationalityGroup: 'arab_other',
    ageBracket: 'adult_18_plus',
    residencyStatus: 'us_uk_eu_permanent',
    supportingPermit: 'unused_or_none',
  });

  assert.equal(result.isPotentiallyEligible, true);
  assert.equal(result.recommendedTrackId, 'permanent-residency');
});

test('Applicant from eligible nationality qualifies directly', () => {
  const result = evaluatePreEligibility({
    nationalityGroup: 'eligible_foreign',
    ageBracket: 'adult_18_plus',
    residencyStatus: 'other_country',
    supportingPermit: 'unused_or_none',
  });

  assert.equal(result.isPotentiallyEligible, true);
  assert.equal(result.recommendedTrackId, 'eligible-nationalities');
});

test('Minor traveling alone is flagged as requiring guardian', () => {
  const result = evaluatePreEligibility({
    nationalityGroup: 'egyptian',
    ageBracket: 'minor_alone',
    residencyStatus: 'gcc',
    supportingPermit: 'valid_used_us_uk_schengen',
  });

  assert.equal(result.isPotentiallyEligible, false);
  assert.equal(result.recommendedTrackId, null);
});

test('Egyptian without supporting visa or qualifying residency gets consultation path', () => {
  const input = {
    nationalityGroup: 'egyptian' as const,
    ageBracket: 'adult_18_plus' as const,
    residencyStatus: 'egypt' as const,
    supportingPermit: 'unused_or_none' as const,
  };
  const result = evaluatePreEligibility(input);
  const message = buildPreEligibilityWhatsappMessage(input, result);

  assert.equal(result.isPotentiallyEligible, false);
  assert.equal(result.recommendedTrackId, null);
  assert.ok(message.includes('مصري / مصرية'));
  assert.ok(message.includes('مقيم في مصر'));
});
