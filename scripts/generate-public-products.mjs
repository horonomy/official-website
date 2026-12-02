#!/usr/bin/env node
// Generate src/generated/public-products.ts from the product-owned public
// identity snapshots vendored in horonomy/.github (HORO-2648).
//
// Each product repo publishes `public-product.json`; horonomy/.github pins a
// copy per product under metadata/products/<id>.json. This generator pins that
// set to one horonomy/.github commit and projects it into a typed module, so
// the facts the owning repo publishes (name, maturity, canonical/docs/GitHub
// URLs, latest tag) reach the site without a hand-typed copy, and so
// scripts/check-public-products.mjs can fail when the Product Registry
// (src/data/productRegistry.ts, which also carries editorial fields) disagrees.
//
// Same contract as generate-company-metadata.mjs: pinned (never fetch mutable
// main at build time), network-free, fail-closed. Re-pin by replacing
// REGISTRY_SOURCE and SNAPSHOTS together in one reviewed change.
//
// Usage:
//   node scripts/generate-public-products.mjs           # write in place
//   node scripts/generate-public-products.mjs --check    # exit non-zero on drift

import {readFileSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT_PATH = join(REPO_ROOT, 'src', 'generated', 'public-products.ts');

const REGISTRY_SOURCE = {
  repo: 'horonomy/.github',
  commit: '927d92f8a266485a97c2128f5f665cd7dbabac00',
  path: 'metadata/products/',
};

// Vendored verbatim from the pinned metadata/products/*.json above. `blob` is
// the git blob of each file at the pinned commit.
const SNAPSHOTS = [
  {
    blob: '6e671d0f18182a7865b24cc01c92c63d3acfdd40',
    source: {repo: 'horonomy/octans', commit: '967c06056be7f962387d4b20d9dab61f544b9c37', path: 'public-product.json'},
    product: {schema_version: 1, id: 'octans', name: 'Octans', public: true, maturity: 'experimental', canonical_url: 'https://octans.horonom.com', docs_url: 'https://octans.horonom.com/docs/', github_url: null, latest_published_tag: null},
  },
  {
    blob: 'abecebb98c63e3e880ce1a333954a1fd07a6ab02',
    source: {repo: 'horonomy/fornax-core', commit: 'f3088cc9549bea64232ac258a3c22433ad2b9f1f', path: 'public-product.json'},
    product: {schema_version: 1, id: 'fornax', name: 'Fornax', public: true, maturity: 'experimental', canonical_url: 'https://fornax.horonom.com', docs_url: 'https://docs.fornax.horonom.com', github_url: 'https://github.com/horonomy/fornax-core', latest_published_tag: 'v0.0.8'},
  },
  {
    blob: 'd5ccdd27b633eb32de037cb94acf32d77d9be9f0',
    source: {repo: 'horonomy/libra-governor', commit: '323e395b8db13f5884a14c73d80a9efe59f5289b', path: 'public-product.json'},
    product: {schema_version: 1, id: 'libra-governor', name: 'Libra Governor', public: true, maturity: 'experimental', canonical_url: 'https://libra.horonom.com', docs_url: 'https://libra.horonom.com/docs/', github_url: 'https://github.com/horonomy/libra-governor', latest_published_tag: 'v0.0.5'},
  },
  {
    blob: '890823a7adb08dd257daddd7ec3282f117b5968e',
    source: {repo: 'horonomy/eltanin', commit: '6010df845725cd5a56a301197f96f233f80e2bdf', path: 'public-product.json'},
    product: {schema_version: 1, id: 'eltanin', name: 'Eltanin', public: true, maturity: 'experimental', canonical_url: 'https://eltanin.horonom.com', docs_url: 'https://eltanin.horonom.com/docs/', github_url: 'https://github.com/horonomy/eltanin', latest_published_tag: 'v0.2.0-preview'},
  },
  {
    blob: 'a42fdb42b2e9309caf071c9c8e1d588f8ea99416',
    source: {repo: 'horonomy/ophiuchus', commit: '7ab9e053078971f8a312adf6aa3b37da692799fe', path: 'public-product.json'},
    product: {schema_version: 1, id: 'ophiuchus', name: 'Ophiuchus', public: true, maturity: 'experimental', canonical_url: 'https://ophiuchus.horonom.com', docs_url: 'https://ophiuchus.horonom.com/docs', github_url: null, latest_published_tag: 'v0.0.4'},
  },
  {
    blob: '0aff9fe85d61d25e2d21d3ee38eb09a315e01f49',
    source: {repo: 'horonomy/circinus', commit: '126503ec6460f86adbdc583c15bd003f1ad43de5', path: 'public-product.json'},
    product: {schema_version: 1, id: 'circinus', name: 'Circinus', public: true, maturity: 'experimental', canonical_url: 'https://circinus.horonom.com', docs_url: 'https://circinus.horonom.com/docs', github_url: null, latest_published_tag: 'v0.0.3'},
  },
];

const MATURITY = new Set(['experimental', 'beta', 'release_candidate', 'available']);
const RETIRED_HOSTS = new Set(['circinus.horo.run', 'ophiuchus.horo.run', 'fornax.horo.run']);

function failClosed() {
  const seen = new Set();
  for (const {source, product} of SNAPSHOTS) {
    if (product.public !== true) throw new Error(`${product.id}: only public:true snapshots may be vendored`);
    if (seen.has(product.id)) throw new Error(`duplicate snapshot id ${product.id}`);
    seen.add(product.id);
    if (!MATURITY.has(product.maturity)) throw new Error(`${product.id}: unknown maturity ${product.maturity}`);
    if (!/^[0-9a-f]{40}$/.test(source.commit)) throw new Error(`${product.id}: source commit is not a full sha`);
    for (const key of ['canonical_url', 'docs_url']) {
      const host = new URL(product[key]).host;
      if (!/^https:/.test(product[key]) || RETIRED_HOSTS.has(host)) throw new Error(`${product.id}: ${key} ${product[key]} is not an https, non-retired URL`);
    }
  }
}

function render() {
  return [
    '// DO NOT EDIT. Generated by scripts/generate-public-products.mjs from the',
    '// product-owned public identity snapshots pinned in horonomy/.github (HORO-2648):',
    `//   ${REGISTRY_SOURCE.repo} @ ${REGISTRY_SOURCE.commit}`,
    `//   ${REGISTRY_SOURCE.path} (one JSON per product; each records its own source commit)`,
    '// Re-pin and regenerate; never hand-edit. scripts/check-public-products.mjs compares the',
    '// Product Registry against this module.',
    '',
    'export type PublicProductSnapshot = {',
    '  blob: string;',
    '  source: {repo: string; commit: string; path: string};',
    '  product: {',
    '    schema_version: number;',
    '    id: string;',
    '    name: string;',
    '    public: boolean;',
    '    maturity: "experimental" | "beta" | "release_candidate" | "available";',
    '    canonical_url: string;',
    '    docs_url: string;',
    '    github_url: string | null;',
    '    latest_published_tag: string | null;',
    '  };',
    '};',
    '',
    'export const PUBLIC_PRODUCTS: readonly PublicProductSnapshot[] = [',
    ...SNAPSHOTS.map((s) => `  ${JSON.stringify(s)},`),
    '] as const;',
    '',
  ].join('\n');
}

function main() {
  const check = process.argv.includes('--check');
  let desired;
  try {
    failClosed();
    desired = render();
  } catch (err) {
    process.stderr.write(`ERROR: public-products generation failed — ${err.message}\n`);
    process.exit(2);
  }
  let current = '';
  try {
    current = readFileSync(OUT_PATH, 'utf8');
  } catch {
    // missing file counts as drift
  }
  if (current === desired) {
    console.log('src/generated/public-products.ts is up to date.');
    return;
  }
  if (check) {
    process.stderr.write('DRIFT: src/generated/public-products.ts does not match the pinned snapshots.\nRun: node scripts/generate-public-products.mjs\n');
    process.exit(1);
  }
  writeFileSync(OUT_PATH, desired);
  console.log('Wrote src/generated/public-products.ts.');
}

main();
