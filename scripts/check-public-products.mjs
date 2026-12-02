#!/usr/bin/env node
// Product Registry vs product-owned snapshots (HORO-2648). For every product
// that publishes a pinned public-product.json snapshot
// (src/generated/public-products.mjs, projected from horonomy/.github), the
// Product Registry entry (src/data/product-registry.data.mjs) must carry the same
// name, maturity, canonical URL, docs URL (a trailing slash is not a
// difference) and GitHub URL. A snapshot with no registry entry, or a
// registry entry that disagrees, fails.
//
// Usage: node scripts/check-public-products.mjs [registry-data-module] [public-products.mjs]
// Exit 0 consistent, 1 drift, 2 the check cannot run.

import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

const registryPath = process.argv[2] ?? new URL('../src/data/product-registry.data.mjs', import.meta.url);
const snapshotsPath = process.argv[3] ?? new URL('../src/generated/public-products.mjs', import.meta.url);

// registry id -> snapshot id, where they differ.
const SNAPSHOT_ID = {libra: 'libra-governor'};

function broken(message) {
  console.error(`FAIL: ${message}; the check itself is broken.`);
  process.exit(2);
}

const moduleUrl = (path) => (path instanceof URL ? path.href : pathToFileURL(path).href);

let registry;
let snapshots;
try {
  registry = (await import(moduleUrl(registryPath))).PRODUCT_ENTRIES;
  snapshots = (await import(moduleUrl(snapshotsPath))).PUBLIC_PRODUCTS;
} catch (error) {
  broken(`cannot read an input file (${error.code ?? error.message})`);
}
if (!Array.isArray(registry) || !Array.isArray(snapshots) || registry.length === 0 || snapshots.length === 0) broken('could not parse the registry or the snapshots');

const trim = (url) => (url === null || url === undefined ? null : url.replace(/\/+$/, ''));
const byId = new Map(registry.map((r) => [r.id, r]));
const registryIdFor = (snapshotId) => Object.keys(SNAPSHOT_ID).find((k) => SNAPSHOT_ID[k] === snapshotId) ?? snapshotId;

const errors = [];
for (const p of snapshots) {
  const rid = registryIdFor(p.id);
  const r = byId.get(rid);
  if (!r) {
    errors.push(`${p.id}: pinned snapshot has no Product Registry entry "${rid}"`);
    continue;
  }
  if (r.name !== p.name) errors.push(`${p.id}: registry name "${r.name}" differs from snapshot name "${p.name}"`);
  if (r.maturity !== p.maturity) errors.push(`${p.id}: registry maturity "${r.maturity}" differs from snapshot maturity "${p.maturity}"`);
  if (trim(r.canonicalUrl) !== trim(p.canonical_url)) errors.push(`${p.id}: registry canonicalUrl "${r.canonicalUrl}" differs from snapshot canonical_url "${p.canonical_url}"`);
  if (trim(r.docsUrl) !== trim(p.docs_url)) errors.push(`${p.id}: registry docsUrl "${r.docsUrl}" differs from snapshot docs_url "${p.docs_url}"`);
  if (trim(r.githubUrl) !== trim(p.github_url)) {
    errors.push(`${p.id}: registry githubUrl "${r.githubUrl}" differs from snapshot github_url "${p.github_url}"`);
  }
}
if (errors.length > 0) {
  console.error(`FAIL: ${errors.length} snapshot consistency finding(s):`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}
console.log(`OK: ${snapshots.length} pinned product snapshots agree with the Product Registry.`);
