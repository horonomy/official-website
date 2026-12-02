#!/usr/bin/env node
// Deterministic validation for the Product Registry data
// (src/data/product-registry.data.mjs; HORO-282, HORO-2854).
//
// TypeScript's structural typing already guarantees every entry has the
// required fields at the right *type* — this script checks the invariants
// TypeScript cannot express: non-empty strings, unique ids/slugs/order,
// well-formed URLs, and that maturity is one of the controlled vocabulary
// values (defence in depth if the type ever gets widened by mistake).
//
// Usage: node scripts/validate-product-registry.mjs
// Exit 0 = clean. Exit 1 = a registry entry is invalid.

import {pathToFileURL} from 'node:url';

// Usage: node scripts/validate-product-registry.mjs [registry-data-module]
// The registry is imported, never parsed as text: product-registry.data.mjs
// (HORO-2854) exports PRODUCT_ENTRIES and PRODUCT_MATURITIES.
const modulePath = process.argv[2]
  ? pathToFileURL(process.argv[2]).href
  : new URL('../src/data/product-registry.data.mjs', import.meta.url).href;
let loaded;
try {
  loaded = await import(modulePath);
} catch (error) {
  console.error(`FAIL: cannot import the product registry data module (${error.message})`);
  process.exit(1);
}
const {PRODUCT_ENTRIES: entries, PRODUCT_MATURITIES} = loaded;
const MATURITY_VALUES = new Set(PRODUCT_MATURITIES);

if (!Array.isArray(entries) || entries.length === 0) {
  console.error('FAIL: PRODUCT_ENTRIES is empty — the public portfolio must not be empty.');
  process.exit(1);
}

const errors = [];
const seenIds = new Set();
const seenSlugs = new Set();
const seenOrders = new Set();
function isValidHttpsUrl(value) {
  if (typeof value !== 'string') return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && Boolean(url.hostname) && !url.username && !url.password;
  } catch {
    return false;
  }
}

for (const entry of entries) {
  const id = entry.id;
  const name = entry.name;
  const slug = entry.slug;
  const problem = entry.problem;
  const maturity = entry.maturity;
  const canonicalUrl = entry.canonicalUrl;
  const githubUrl = entry.githubUrl;
  const familyAliasUrl = entry.familyAliasUrl;
  const docsUrl = entry.docsUrl;
  const appUrl = entry.appUrl;
  const apiUrl = entry.apiUrl;
  const order = typeof entry.order === 'number' ? entry.order : undefined;
  const label = id || name || '(unknown entry)';

  if (!id) errors.push(`${label}: missing id`);
  if (!name) errors.push(`${label}: missing name`);
  if (!slug) errors.push(`${label}: missing slug`);
  if (!problem) errors.push(`${label}: missing problem`);
  // The registry type is a cast over the composed entries (HORO-2855), so the
  // presentation fields the type used to guarantee are checked here instead.
  for (const field of ['category', 'celestialIdentity', 'relationship']) {
    if (typeof entry[field] !== 'string' || entry[field].trim() === '') errors.push(`${label}: missing ${field}`);
  }
  if (!Array.isArray(entry.legacyAliases) || entry.legacyAliases.some((a) => typeof a !== 'string')) {
    errors.push(`${label}: legacyAliases must be an array of strings`);
  }
  if (!maturity || !MATURITY_VALUES.has(maturity)) {
    errors.push(`${label}: maturity "${maturity}" is not in the controlled vocabulary (${[...MATURITY_VALUES].join(', ')})`);
  }
  if (canonicalUrl !== null && !isValidHttpsUrl(canonicalUrl)) {
    errors.push(`${label}: canonicalUrl must be an https URL, got "${canonicalUrl}"`);
  }
  if (canonicalUrl === null) {
    if (maturity !== 'experimental') {
      errors.push(`${label}: null canonicalUrl is only valid for experimental/gated products`);
    }
    for (const [fieldName, value] of [['familyAliasUrl', familyAliasUrl], ['docsUrl', docsUrl], ['appUrl', appUrl], ['apiUrl', apiUrl], ['githubUrl', githubUrl]]) {
      if (value !== null && value !== undefined) errors.push(`${label}: gated product with null canonicalUrl must not expose ${fieldName}`);
    }
    if (Array.isArray(entry.legacyAliases) && entry.legacyAliases.length > 0) {
      errors.push(`${label}: gated product with null canonicalUrl must not expose legacyAliases`);
    }
  }
  for (const [fieldName, value] of [['docsUrl', docsUrl], ['appUrl', appUrl], ['apiUrl', apiUrl], ['familyAliasUrl', familyAliasUrl]]) {
    if (value !== null && value !== undefined && !isValidHttpsUrl(value)) {
      errors.push(`${label}: ${fieldName} must be an https URL or null, got "${value}"`);
    }
  }
  if (githubUrl === undefined) {
    errors.push(`${label}: missing githubUrl (use null if the repo is not public-visitable)`);
  } else if (githubUrl !== null && !isValidHttpsUrl(githubUrl)) {
    errors.push(`${label}: githubUrl must be an https URL or null, got "${githubUrl}"`);
  }
  if (id) {
    if (seenIds.has(id)) errors.push(`duplicate id "${id}"`);
    seenIds.add(id);
  }
  if (slug) {
    if (seenSlugs.has(slug)) errors.push(`duplicate slug "${slug}"`);
    seenSlugs.add(slug);
  }
  if (order === undefined) {
    errors.push(`${label}: missing order`);
  } else if (seenOrders.has(order)) {
    errors.push(`duplicate order value ${order}`);
  } else {
    seenOrders.add(order);
  }
}

if (errors.length > 0) {
  console.error(`FAIL: ${errors.length} product registry finding(s):`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

console.log(`OK: ${entries.length} product registry entr${entries.length === 1 ? 'y' : 'ies'} valid.`);
