// Pure HTML renderer for the Product Atlas (HORO-285). Zero client-side
// JavaScript by design for the page's core content — a card list does not
// need a framework, and zero JS makes the keyboard/reduced-motion/mobile
// AC nearly free. HORO-595 adds one small, deliberate exception: the
// analytics/consent scripts from analytics.mjs, which need real DOM event
// listeners for consent choice and card-click measurement — see that
// module's own header for why a tiny vanilla script here doesn't reopen
// the "no framework" decision.
//
// Every href in the output goes through resolveDestination — nothing is
// hand-added. A product whose destination is not live (pending: gated,
// not yet public, or not on the allowlist) is NOT rendered at all: the
// org's release-reconcile gate treats even naming a not-yet-public product
// on a public page as premature exposure, and horonom.com's homepage
// already filters the same way (HORO-688). Every card therefore has a real
// anchor, and `product_card_click` can only fire for a live destination.
//
// Copy is deliberately plain and matches scripts/claim-gate-config.json's
// banned-absolutes list (no "complete", "comprehensive", "universal",
// "every action", etc.) and the maturity vocabulary the claim gate expects
// elsewhere on the corporate site — see the maturity-pill note below for
// why this page does NOT reuse that corporate pill markup.

import {destinationTypeFor, renderAnalyticsHead, renderConsentBanner, renderInteractionScript} from './analytics.mjs';

/** @param {string} s */
export function esc(s) {
  return s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/**
 * Render a quiet, non-interactive figure for the card's registry position.
 * The list and its links remain the information architecture; this SVG only
 * gives each registry entry a repeatable celestial mark behind that content.
 * @param {number} order
 */
export function renderConstellation(order) {
  const patterns = [
    'M10 38 L29 16 L51 31 L76 10',
    'M9 17 L31 38 L55 12 L78 34',
    'M10 31 L27 11 L49 39 L72 20',
  ];
  const points = [
    [[10, 38], [29, 16], [51, 31], [76, 10]],
    [[9, 17], [31, 38], [55, 12], [78, 34]],
    [[10, 31], [27, 11], [49, 39], [72, 20]],
  ][Math.abs(order) % 3];
  const line = patterns[Math.abs(order) % 3];
  const stars = points.map(([cx, cy], index) =>
    `<circle cx="${cx}" cy="${cy}" r="${index === 0 ? 2.5 : 2}" />`,
  ).join('');
  return `<svg class="hn-atlas-card__constellation" viewBox="0 0 88 48" aria-hidden="true" focusable="false"><path d="${line}" />${stars}</svg>`;
}

/**
 * @param {import('../src/data/productRegistry.js').ProductEntry[]} entries
 * @param {(entry: {canonicalUrl: string|null}) => {state: 'live'|'pending', href: string|null}} resolve
 * @returns {string}
 */
export function renderPage(entries, resolve) {
  const sorted = [...entries]
    .map((entry) => ({entry, dest: resolve(entry)}))
    .filter(({dest}) => dest.state === 'live')
    .sort((a, b) => a.entry.order - b.entry.order);

  const cards = sorted
    .map(({entry, dest}) => {
      const name = esc(entry.name);
      const category = esc(entry.category);
      const problem = esc(entry.problem);
      const celestial = esc(entry.celestialIdentity);

      // The Atlas's own maturity pill, NOT the corporate site's
      // `title="Portfolio stage…"` pill markup: the two maturity axes are
      // genuinely different vocabularies (HORO-282's ProductMaturity —
      // experimental/beta/release_candidate/available — vs. the corporate
      // company-metadata lifecycle — available/beta/release_candidate/
      // coming_soon), and the same product can legitimately carry a
      // different label in each (a product's wording on the two axes may differ in principle). Reusing
      // the corporate pill's `title` attribute would make
      // scripts/check-product-claims.mjs validate this page's labels
      // against the WRONG vocabulary and redden CI on a later edit.
      const maturityLabel = esc(entry.maturity.replace('_', ' '));

      // HORO-595: every rendered card is live, so every card has a real
      // destination to measure.
      const href = /** @type {string} */ (dest.href);
      const slug = esc(entry.slug ?? entry.id);
      const status = esc(entry.maturity);
      const destinationType = esc(destinationTypeFor(href));
      const entryPoint = `<a class="hn-atlas-card__link" href="${esc(href)}" data-ga-event="product_card_click" data-product-slug="${slug}" data-product-status="${status}" data-destination-type="${destinationType}">Visit ${name}<span aria-hidden="true"> →</span></a>`;

      const constellation = renderConstellation(entry.order);

      return `      <li class="hn-atlas-card" data-celestial-identity="${celestial}" data-atlas-state="idle">
        ${constellation}
        <p class="hn-atlas-card__eyebrow">${category} · <span class="hn-atlas-card__celestial">${celestial}</span></p>
        <h2 class="hn-atlas-card__name">${name}</h2>
        <p class="hn-atlas-card__problem">${problem}</p>
        <p class="hn-atlas-card__maturity">Status: ${maturityLabel}</p>
        ${entryPoint}
      </li>`;
    })
    .join('\n');

  return `<!doctype html>
<html lang="en">
<head>
  <link rel="canonical" href="https://horo.run/">
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Product Atlas — Horonom</title>
  <meta name="description" content="The Horonom product family: what each product does and where to find it." />
  <link rel="stylesheet" href="./atlas.css" />
${renderAnalyticsHead()}
</head>
<body>
  <a class="hn-atlas-skip" href="#hn-atlas-main">Skip to product list</a>
  <header class="hn-atlas-header">
    <p class="hn-atlas-header__kicker">Systems by Horonom</p>
    <h1 class="hn-atlas-header__title">Horonom Product Atlas</h1>
    <p class="hn-atlas-header__framing">The Horonom product family — what each product does, and where it lives.</p>
    <a class="hn-atlas-header__back" href="https://horonom.com" data-ga-event="company_home_click" data-destination-type="marketing">← Horonom</a>
  </header>
  <main id="hn-atlas-main">
    <ul class="hn-atlas-grid">
${cards}
    </ul>
  </main>
${renderConsentBanner()}
${renderInteractionScript()}
</body>
</html>
`;
}
