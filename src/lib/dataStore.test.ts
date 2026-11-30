import assert from 'node:assert/strict';
import test from 'node:test';
import { mergeRemoteCollection } from './dataStore';

test('mergeRemoteCollection trusts explicit empty remote arrays (never resurrects dummy seed rows)', () => {
  const fallbackSeed = [{ id: 'SEED-1', name: 'Dummy Row' }];
  const merged = mergeRemoteCollection([], fallbackSeed);
  assert.deepEqual(merged, []);
});

test('mergeRemoteCollection falls back only when remote property is undefined/null', () => {
  const fallbackSeed = [{ id: 'SEED-1', name: 'Local Store Row' }];
  assert.deepEqual(mergeRemoteCollection(undefined, fallbackSeed), fallbackSeed);
  assert.deepEqual(mergeRemoteCollection(null, fallbackSeed), fallbackSeed);
});

test('mergeRemoteCollection maps remote rows cleanly when mapper is provided', () => {
  const remoteRows = [{ slug: 'canada', name_en: 'Canada' }];
  const merged = mergeRemoteCollection(remoteRows, [], (r) => ({
    slug: String(r.slug),
    label: String(r.name_en).toUpperCase(),
  }));
  assert.deepEqual(merged, [{ slug: 'canada', label: 'CANADA' }]);
});
