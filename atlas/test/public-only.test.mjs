// HORO-2643 regression guard: the rendered Atlas must never name a product
// the company has not made public. horo.run once rendered a "pending" card
// for a release-gated product (release-evidence claimed_lifecycle: not_yet_public) —
// premature exposure under the org's release-reconcile gate.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PRODUCT_REGISTRY} from '../../src/data/productRegistry.ts';
import {resolveDestination} from '../destinations.mjs';
import {renderPage} from '../render.mjs';

const html = renderPage([...PRODUCT_REGISTRY], resolveDestination);

// A synthetic release-gated entry: no canonical URL, so its destination is not live.
const GATED_FIXTURE = {
  ...PRODUCT_REGISTRY[1],
  id: 'gated-fixture',
  name: 'Gated Fixture Product',
  slug: 'gated-fixture',
  problem: 'A synthetic release-gated product used only by this test.',
  canonicalUrl: null,
  familyAliasUrl: null,
  docsUrl: null,
  appUrl: null,
  apiUrl: null,
  githubUrl: null,
  legacyAliases: [],
  order: 99,
};

test('the real registry renders no product whose destination is not live', () => {
  for (const entry of PRODUCT_REGISTRY.filter((e) => resolveDestination(e).state !== 'live')) {
    assert.ok(!html.includes(entry.name), `${entry.name} must not appear on the public Atlas`);
    assert.ok(!html.includes(entry.problem), `${entry.name}'s description must not appear on the public Atlas`);
  }
});

test('a release-gated entry added to the registry is not rendered', () => {
  assert.notEqual(resolveDestination(GATED_FIXTURE).state, 'live', 'fixture sanity: the synthetic entry is gated');
  const gatedHtml = renderPage([...PRODUCT_REGISTRY, GATED_FIXTURE], resolveDestination);
  assert.ok(!gatedHtml.includes(GATED_FIXTURE.name));
  assert.ok(!gatedHtml.includes(GATED_FIXTURE.problem));
  assert.equal(gatedHtml, html, 'a gated entry must not change the rendered page at all');
});

test('every rendered card is a live product with a real link', () => {
  const cards = html.match(/<li class="hn-atlas-card"/g) ?? [];
  const links = html.match(/class="hn-atlas-card__link" href="https:\/\//g) ?? [];
  assert.ok(cards.length > 0);
  assert.equal(links.length, cards.length);
  assert.doesNotMatch(html, /Not yet available/);
});
