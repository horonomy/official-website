#!/usr/bin/env node
// Cross-registry drift check (HORO-2648): the Product Registry
// (src/data/productRegistry.ts, rendered by the Atlas and org profile) and the
// pinned company catalog (src/generated/company-metadata.ts, projected from
// horonomy/.github) describe the same products with different vocabularies.
// For every product present in both (matched by display name), the canonical
// URL must equal the catalog website and the maturity must map to the catalog
// lifecycle: experimental -> coming_soon (the catalog schema has no
// experimental tier), every other value must be equal.
//
// Products in only one of the two are allowed (a gated product has no catalog
// entry; an incubating initiative has no registry entry).
//
// Usage: node scripts/check-registry-consistency.mjs [registry.ts] [catalog.ts]
// Exit 0 = consistent. Exit 1 = drift. Exit 2 = the check itself cannot run
// (a file is missing or neither registry can be parsed).

import {readFileSync} from 'node:fs';

const registryPath = process.argv[2] ?? new URL('../src/data/productRegistry.ts', import.meta.url);
const catalogPath = process.argv[3] ?? new URL('../src/generated/company-metadata.ts', import.meta.url);
function broken(message) {
  console.error(`FAIL: ${message}; the check itself is broken.`);
  process.exit(2);
}

let registrySource;
let catalogSource;
try {
  registrySource = readFileSync(registryPath, 'utf8');
  catalogSource = readFileSync(catalogPath, 'utf8');
} catch (error) {
  broken(`cannot read an input file (${error.code ?? error.message})`);
}

const key = (name) => name.toLowerCase().replace(/[-\s]+/g, ' ').trim();

function registryEntries(source) {
  const array = source.match(/PRODUCT_REGISTRY:[^=]*=\s*\[([\s\S]*)\]\s*as const;/);
  if (!array) throw new Error('could not locate PRODUCT_REGISTRY');
  const chunks = array[1].split(/\n\s*\{\s*\n\s*id:/).slice(1).map((c) => 'id:' + c);
  const pick = (text, name) => {
    const m = text.match(new RegExp(`${name}:\\s*(?:'([^']*)'|null)`));
    return m ? (m[1] === undefined ? null : m[1]) : undefined;
  };
  return chunks.map((c) => ({name: pick(c, 'name'), maturity: pick(c, 'maturity'), canonicalUrl: pick(c, 'canonicalUrl')}));
}

function catalogEntries(source) {
  return [...source.matchAll(/\{id:\s*"([^"]+)",\s*name:\s*"([^"]+)",\s*website:\s*(null|"[^"]*"),\s*githubOrg:\s*(?:null|"[^"]*"),\s*lifecycle:\s*"([a-z_]+)"\}/g)].map(
    (m) => ({id: m[1], name: m[2], website: m[3] === 'null' ? null : m[3].slice(1, -1), lifecycle: m[4]}),
  );
}

let registry;
try {
  registry = registryEntries(registrySource);
} catch (error) {
  broken(error.message);
}
const catalog = catalogEntries(catalogSource);
if (registry.length === 0 || catalog.length === 0) {
  console.error('FAIL: could not parse the registry or the catalog; the check itself is broken.');
  process.exit(2);
}

const byName = new Map(catalog.map((c) => [key(c.name), c]));
const errors = [];
let compared = 0;
for (const r of registry) {
  const c = byName.get(key(r.name));
  if (!c) continue;
  compared += 1;
  const expectedLifecycle = r.maturity === 'experimental' ? 'coming_soon' : r.maturity;
  if (c.lifecycle !== expectedLifecycle) {
    errors.push(`${r.name}: registry maturity "${r.maturity}" expects catalog lifecycle "${expectedLifecycle}", catalog has "${c.lifecycle}"`);
  }
  if ((r.canonicalUrl ?? null) !== c.website) {
    errors.push(`${r.name}: registry canonicalUrl "${r.canonicalUrl}" differs from catalog website "${c.website}"`);
  }
}
if (compared === 0) {
  console.error('FAIL: no product appears in both registries; the name match is broken.');
  process.exit(2);
}
if (errors.length > 0) {
  console.error(`FAIL: ${errors.length} registry consistency finding(s):`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}
console.log(`OK: ${compared} products agree between the Product Registry and the company catalog.`);
