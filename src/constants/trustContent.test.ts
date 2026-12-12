import test from 'node:test';
import assert from 'node:assert/strict';
import { HERO_GUARANTEE_TERMS, HERO_TRUST_RAIL } from './trustContent';

test('hero trust rail includes the exact four approved pillars in order', () => {
  assert.equal(HERO_TRUST_RAIL.length, 4);
  assert.deepEqual(
    HERO_TRUST_RAIL.map((item) => item.title),
    ['شركة مرخصة', 'خبرة متخصصة', 'ضمان الإصدار', 'ضمان الاسترداد']
  );
  assert.deepEqual(
    HERO_TRUST_RAIL.map((item) => item.num),
    ['01', '02', '03', '04']
  );
  assert.equal(HERO_TRUST_RAIL.find((item) => item.id === 'issuance-guarantee')?.featured, true);
});

test('hero trust rail copy and guarantee terms contain no trailing periods', () => {
  for (const item of HERO_TRUST_RAIL) {
    assert.equal(
      item.title.trim().endsWith('.'),
      false,
      `Unexpected trailing period in title: ${item.title}`
    );
  }
  for (const term of HERO_GUARANTEE_TERMS) {
    assert.equal(
      term.title.trim().endsWith('.'),
      false,
      `Unexpected trailing period in guarantee title: ${term.title}`
    );
    assert.equal(
      term.summary.trim().endsWith('.'),
      false,
      `Unexpected trailing period in guarantee summary: ${term.summary}`
    );
  }
});
