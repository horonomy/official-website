#!/usr/bin/env node
// Public-surface privacy gate (HORO-2856, ADR-0016).
//
// Allowlist, not denylist: a denylist would have to name the product it
// protects. Three checks over the Product Registry and the built output:
//
//   1. The registry lists exactly the products the company has decided to show
//      (PUBLIC_PRODUCT_IDS). Adding or removing a listed product is a reviewed
//      publication decision, so it must change this list in the same change.
//   2. No built page or feed carries a 40-hex commit id other than the pinned
//      horonomy/.github one: a snapshot's source commit would identify a private
//      repository's history.
//   3. Every github.com link in the build is a registry githubUrl (or a path under
//      one), the site's own repository, or a known third-party. A link to any other
//      horonomy repository would publish a repo the registry does not list.
//
// Usage: node scripts/check-public-surface.mjs [build-dir ...]
//   defaults to build/ and atlas/dist/ (whichever exist; at least one must).
// Exit 0 clean. Exit 1 a finding. Exit 2 the check cannot run.

import {existsSync, readdirSync, readFileSync, statSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

/** The products the company has decided to show. Update only with a publication decision. */
export const PUBLIC_PRODUCT_IDS = ['ai-agent-assembly', 'octans', 'circinus', 'ophiuchus', 'fornax', 'horologium', 'libra', 'eltanin'];

// Links the built site legitimately carries that are not product repositories.
const OTHER_ALLOWED_GITHUB = ['https://github.com/horonomy/official-website', 'https://github.com/jpmonette/feed'];

const GITHUB_LINK = /https?:\/\/github\.com\/[A-Za-z0-9._/-]*/g;
const SHA = /\b[0-9a-f]{40}\b/gi;

function broken(message) {
  console.error(`FAIL: ${message}; the check itself is broken.`);
  process.exit(2);
}

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) out.push(...walk(path));
    else if (/\.(html|xml|txt|css|js|json|mjs|map)$/.test(name) || name === '_headers') out.push(path);
  }
  return out;
}

/** Findings for a registry (entries) and a set of already-read files [{path, text}]. */
export function findings({entries, pinnedCommit, files, publicIds = PUBLIC_PRODUCT_IDS}) {
  const errors = [];
  const ids = entries.map((e) => e.id);
  const unexpected = ids.filter((id) => !publicIds.includes(id));
  const missing = publicIds.filter((id) => !ids.includes(id));
  if (unexpected.length) errors.push(`registry lists product(s) not in the public list: ${unexpected.join(', ')}`);
  if (missing.length) errors.push(`public list names product(s) missing from the registry: ${missing.join(', ')}`);
  const allowedGithub = [...entries.map((e) => e.githubUrl).filter(Boolean), ...OTHER_ALLOWED_GITHUB];
  for (const {path, text} of files) {
    // JSON and JS bundles escape slashes (https:\/\/github.com\/...); look through that.
    const plain = text.replaceAll('\\/', '/');
    for (const sha of new Set((plain.match(SHA) ?? []).map((value) => value.toLowerCase()))) {
      if (sha !== pinnedCommit) errors.push(`${path}: carries commit id ${sha.slice(0, 12)}…`);
    }
    for (const link of new Set(plain.match(GITHUB_LINK) ?? [])) {
      // a sentence-ending dot, comma or slash is not part of the link
      const clean = link.replace(/[./,]+$/, '');
      const ok = allowedGithub.some((allowed) => clean === allowed || clean.startsWith(`${allowed}/`) || allowed.startsWith(`${clean}/`) );
      if (!ok) errors.push(`${path}: links ${clean}, which is not a listed product repository`);
    }
  }
  return errors;
}

async function main() {
  const registry = await import(new URL('../src/data/product-registry.data.mjs', import.meta.url).href);
  const snapshots = await import(new URL('../src/generated/public-products.mjs', import.meta.url).href);
  const header = readFileSync(join(ROOT, 'src', 'generated', 'public-products.mjs'), 'utf8');
  const pinnedCommit = header.match(/horonomy\/\.github @ ([0-9a-f]{40})/)?.[1];
  if (!pinnedCommit || !snapshots.PUBLIC_PRODUCTS?.length) broken('cannot read the pinned snapshot module');
  const dirs = (process.argv.length > 2 ? process.argv.slice(2) : [join(ROOT, 'build'), join(ROOT, 'atlas', 'dist')]).filter(existsSync);
  if (dirs.length === 0) broken('no build output to scan (run pnpm build and pnpm build:atlas first)');
  const files = dirs.flatMap((dir) => walk(dir)).map((path) => ({path: path.replace(`${ROOT}/`, ''), text: readFileSync(path, 'utf8')}));
  if (files.length === 0) broken('the build directories contain no scannable files');
  const errors = findings({entries: registry.PRODUCT_ENTRIES, pinnedCommit, files});
  if (errors.length > 0) {
    console.error(`FAIL: ${errors.length} public-surface finding(s):`);
    for (const e of errors) console.error(`  - ${e}`);
    process.exit(1);
  }
  console.log(`OK: ${registry.PRODUCT_ENTRIES.length} listed products; ${files.length} built files carry no foreign commit ids or unlisted repository links.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
