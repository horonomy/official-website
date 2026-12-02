import {test} from 'node:test';
import assert from 'node:assert/strict';
import {LIVE_HOSTS} from '../destinations.mjs';

// Regression guard (HORO-594/HORO-566): these legacy horo.run marketing
// hosts were retired by the domain migration — each now issues a real 301
// redirect to its horonom.com replacement (see each product's own edge
// Worker: ophiuchus-edge, fornax-edge, Circinus's equivalent) rather than
// serving a second indexable copy. Re-adding one here would resurrect the
// duplicate-canonical defect that migration fixed (see HORO-572's Fornax
// finding specifically).
const RETIRED_LEGACY_HOSTS = ['circinus.horo.run', 'ophiuchus.horo.run', 'fornax.horo.run'];

test('retired legacy horo.run marketing hosts never re-enter the allowlist', () => {
  for (const host of RETIRED_LEGACY_HOSTS) {
    assert.equal(
      LIVE_HOSTS.has(host),
      false,
      `${host} must stay off LIVE_HOSTS — it is a redirect-only legacy host now, not a second live copy`,
    );
  }
});

// Allowlist guard (HORO-594, HORO-2856): the live host set is exactly the hosts
// of the products the company has decided to show. A host for a release-gated
// product would fabricate a public surface, so adding one must be a reviewed
// publication decision that changes this list in the same change.
const EXPECTED_LIVE_HOSTS = [
  'agent-assembly.com',
  'circinus.horonom.com',
  'eltanin.horonom.com',
  'fornax.horonom.com',
  'horologium.horonom.com',
  'libra.horonom.com',
  'octans.horonom.com',
  'ophiuchus.horonom.com',
];

test('the live host allowlist is exactly the listed products', () => {
  assert.deepEqual([...LIVE_HOSTS].sort(), EXPECTED_LIVE_HOSTS);
});
