#!/usr/bin/env node
// Product Registry vs product-owned snapshots (HORO-2648). For every product
// that publishes a pinned public-product.json snapshot
// (src/generated/public-products.ts, projected from horonomy/.github), the
// Product Registry entry (src/data/productRegistry.ts) must carry the same
// name, maturity, canonical URL, docs URL (a trailing slash is not a
// difference) and GitHub URL. A snapshot with no registry entry, or a
// registry entry that disagrees, fails.
//
// KNOWN_LISTING_OVERRIDES records a deliberate difference awaiting an owner
// decision. Fornax's snapshot has github_url null while the registry (and the
// org profile) link horonomy/fornax-core; the override preserves the existing
// listing and is rejected once the snapshot itself carries a GitHub URL.
//
// Usage: node scripts/check-public-products.mjs [registry.ts] [public-products.ts]
// Exit 0 consistent, 1 drift, 2 the check cannot run.

import {readFileSync} from 'node:fs';

const registryPath = process.argv[2] ?? new URL('../src/data/productRegistry.ts', import.meta.url);
const snapshotsPath = process.argv[3] ?? new URL('../src/generated/public-products.ts', import.meta.url);

// registry id -> snapshot id, where they differ.
const SNAPSHOT_ID = {libra: 'libra-governor'};
const KNOWN_LISTING_OVERRIDES = {fornax: {githubUrl: 'https://github.com/horonomy/fornax-core'}};

function broken(message) {
  console.error(`FAIL: ${message}; the check itself is broken.`);
  process.exit(2);
}

let registrySource;
let snapshotSource;
try {
  registrySource = readFileSync(registryPath, 'utf8');
  snapshotSource = readFileSync(snapshotsPath, 'utf8');
} catch (error) {
  broken(`cannot read an input file (${error.code ?? error.message})`);
}

function registryEntries(source) {
  const array = source.match(/PRODUCT_REGISTRY:[^=]*=\s*\[([\s\S]*)\]\s*as const;/);
  if (!array) throw new Error('could not locate PRODUCT_REGISTRY');
  const chunks = array[1].split(/\n\s*\{\s*\n\s*id:/).slice(1).map((c) => 'id:' + c);
  const pick = (text, name) => {
    const m = text.match(new RegExp(`(?:^|\\n)\\s*${name}:\\s*(?:'([^']*)'|null)`));
    return m ? (m[1] === undefined ? null : m[1]) : undefined;
  };
  return chunks.map((c) => ({
    id: pick(c, 'id'),
    name: pick(c, 'name'),
    maturity: pick(c, 'maturity'),
    canonicalUrl: pick(c, 'canonicalUrl'),
    docsUrl: pick(c, 'docsUrl'),
    githubUrl: pick(c, 'githubUrl'),
  }));
}

function snapshotEntries(source) {
  return [...source.matchAll(/^ {2}(\{"blob".*\}),$/gm)].map((m) => JSON.parse(m[1]).product);
}

let registry;
let snapshots;
try {
  registry = registryEntries(registrySource);
  snapshots = snapshotEntries(snapshotSource);
} catch (error) {
  broken(error.message);
}
if (registry.length === 0 || snapshots.length === 0) broken('could not parse the registry or the snapshots');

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
  const override = KNOWN_LISTING_OVERRIDES[rid]?.githubUrl;
  if (override !== undefined) {
    if (p.github_url !== null) errors.push(`${p.id}: listing override for githubUrl is stale; the snapshot now carries "${p.github_url}"`);
    else if (r.githubUrl !== override) errors.push(`${p.id}: registry githubUrl "${r.githubUrl}" differs from the recorded listing override "${override}"`);
  } else if (trim(r.githubUrl) !== trim(p.github_url)) {
    errors.push(`${p.id}: registry githubUrl "${r.githubUrl}" differs from snapshot github_url "${p.github_url}"`);
  }
}
if (errors.length > 0) {
  console.error(`FAIL: ${errors.length} snapshot consistency finding(s):`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}
console.log(`OK: ${snapshots.length} pinned product snapshots agree with the Product Registry.`);
