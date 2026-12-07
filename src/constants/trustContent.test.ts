import test from 'node:test';
import assert from 'node:assert/strict';
import { HERO_TRUST_RAIL } from './trustContent';

test('hero trust rail includes the exact four approved pillars in order', () => {
  assert.equal(HERO_TRUST_RAIL.length, 4);
  assert.deepEqual(
    HERO_TRUST_RAIL.map((item) => item.title),
    ['شركة مرخصة', 'خبرة بالتأشيرات', 'مصداقية وشفافية', 'التزام ومتابعة']
  );
  assert.deepEqual(
    HERO_TRUST_RAIL.map((item) => item.num),
    ['01', '02', '03', '04']
  );
});

test('hero trust rail copy contains no trailing periods', () => {
  for (const item of HERO_TRUST_RAIL) {
    assert.equal(
      item.title.trim().endsWith('.'),
      false,
      `Unexpected trailing period in title: ${item.title}`
    );
    assert.equal(
      item.description.trim().endsWith('.'),
      false,
      `Unexpected trailing period in description: ${item.description}`
    );
  }
});
