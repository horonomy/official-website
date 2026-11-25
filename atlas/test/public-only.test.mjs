// HORO-2643 regression guard: the rendered Atlas must never name a product
// the company has not made public. horo.run once rendered a "pending" card
// for Eridanus (release-evidence claimed_lifecycle: not_yet_public) —
// premature exposure under the org's release-reconcile gate.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PRODUCT_REGISTRY} from '../../src/data/productRegistry.ts';
import {resolveDestination} from '../destinations.mjs';
import {renderPage} from '../render.mjs';

const html = renderPage([...PRODUCT_REGISTRY], resolveDestination);

test('the real registry renders no product whose destination is not live', () => {
  const notLive = PRODUCT_REGISTRY.filter((entry) => resolveDestination(entry).state !== 'live');
  assert.ok(notLive.some((entry) => entry.id === 'eridanus'), 'fixture sanity: Eridanus is still registry-gated');
  for (const entry of notLive) {
    assert.ok(!html.includes(entry.name), `${entry.name} must not appear on the public Atlas`);
    assert.ok(!html.includes(entry.problem), `${entry.name}'s description must not appear on the public Atlas`);
  }
});

test('every rendered card is a live product with a real link', () => {
  const cards = html.match(/<li class="hn-atlas-card"/g) ?? [];
  const links = html.match(/class="hn-atlas-card__link" href="https:\/\//g) ?? [];
  assert.ok(cards.length > 0);
  assert.equal(links.length, cards.length);
  assert.doesNotMatch(html, /Not yet available/);
});
