/**
 * Product Registry data (HORO-282; moved from productRegistry.ts by HORO-2854).
 *
 * The entries live in a plain-JS module so every script and the Atlas build
 * can `import` them. The scripts used to regex-parse productRegistry.ts as
 * source text, which breaks silently when the file's layout changes.
 * `productRegistry.ts` keeps the types and re-exports this data; its
 * assignment to `readonly ProductEntry[]` is the type check, so a missing or
 * mistyped field still fails `pnpm typecheck`.
 *
 * See productRegistry.ts for the ownership rules and how to add a product.
 */

import {PUBLIC_PRODUCTS} from '../generated/public-products.mjs';

/** Controlled maturity vocabulary. Never imply GA ("available") for a
 * product still validating/experimenting — see HORO-284's content
 * constraints and `check-product-claims.mjs`'s banned-absolutes gate. */
export const PRODUCT_MATURITIES = /** @type {const} */ (['experimental', 'beta', 'release_candidate', 'available']);

const REGISTRY_BASE = /** @type {const} */ ([
  {
    id: 'ai-agent-assembly',
    name: 'AI Agent Assembly',
    slug: 'agent-assembly',
    category: 'Agent runtime & governance',
    problem:
      'Gives AI agents a runtime with permissions, approval checkpoints, and an audit trail instead of unrestricted tool access.',
    tagline: 'Argo Navis',
    // The product's own docs hub publishes "Release candidate" for the whole
    // product (`v0.0.1-rc`; ai-agent-assembly/docs, docs/src/source-of-truth.md),
    // and its latest published build is a `v0.0.1-rc.N` pre-release. `beta`
    // here (carried since HORO-282) understated that and disagreed with the
    // company registry's `release_candidate` (HORO-2648).
    maturity: 'release_candidate',
    // Agent Assembly is the one product that keeps its own standalone
    // canonical domain per the rebrand's explicit non-goal — see the
    // Horo Run family-alias row below.
    canonicalUrl: 'https://agent-assembly.com',
    familyAliasUrl: 'https://agent-assembly.horo.run',
    // Canonical hosted documentation, verified live (HORO-1698).
    docsUrl: 'https://docs.agent-assembly.com',
    appUrl: null,
    apiUrl: null,
    githubUrl: 'https://github.com/ai-agent-assembly',
    celestialIdentity: 'Argo Navis',
    relationship: 'Runtime and governance layer other products assume agent execution passes through.',
    legacyAliases: [],
    order: 0,
  },
  {
    id: 'octans',
    slug: 'octans',
    category: 'Change safety',
    problem: 'Examines supported OpenAPI contract changes and proposes repairs for human review; an experimental static-analysis prototype.',
    familyAliasUrl: null,
    appUrl: null,
    apiUrl: null,
    celestialIdentity: 'Octans',
    relationship: 'Standalone — usable without any other Horonom product.',
    legacyAliases: ['https://octans.horo.run'],
    order: 1,
  },
  {
    id: 'circinus',
    slug: 'circinus',
    // Comments carried over from the fields now owned by the pinned product snapshot
    // (name, maturity, canonicalUrl, docsUrl, githubUrl):
    // Migrated HORO-566/569: canonical marketing moved from
    // circinus.horo.run to circinus.horonom.com, verified live 2026-09-06.
    // The old host now issues a real 301 redirect here (see legacyAliases).
    category: 'Provenance & authority',
    problem: 'Establishes who or what is authorized to take a sensitive action, and proves it after the fact.',
    familyAliasUrl: null,
    appUrl: null,
    apiUrl: 'https://api.circinus.horo.run',
    celestialIdentity: 'Circinus',
    relationship: 'Standalone — usable without any other Horonom product.',
    legacyAliases: ['https://circinus.horo.run'],
    order: 2,
  },
  {
    id: 'ophiuchus',
    slug: 'ophiuchus',
    // Comments carried over from the fields now owned by the pinned product snapshot
    // (name, maturity, canonicalUrl, docsUrl, githubUrl):
    // Migrated HORO-566/568: canonical marketing moved from
    // ophiuchus.horo.run to ophiuchus.horonom.com, verified live 2026-09-06.
    // The old host now issues a real 301 redirect here (see legacyAliases).
    category: 'Context continuity',
    problem: 'Carries context across machine, tool, and user boundaries so it is not re-derived or lost at each hop.',
    familyAliasUrl: null,
    appUrl: null,
    apiUrl: null,
    celestialIdentity: 'Ophiuchus',
    relationship: 'Standalone — usable without any other Horonom product.',
    legacyAliases: ['https://ophiuchus.horo.run'],
    order: 3,
  },
  {
    id: 'fornax',
    slug: 'fornax',
    // Comments carried over from the fields now owned by the pinned product snapshot
    // (name, maturity, canonicalUrl, docsUrl, githubUrl):
    // Migrated HORO-566/FORNX-328: canonical marketing is fornax.horonom.com
    // (verified live 2026-09-06).
    //
    // HORO-1700 correction (2026-10-09): the HORO-572 redirect this comment
    // used to describe for fornax.horo.run no longer applies. FORNX-241
    // (2026-09-19, founder-approved) deliberately repurposed that host as
    // the live Fornax SaaS/dashboard frontend (served by fornax-cloud's own
    // Worker), superseding the redirect. It is therefore the product's real
    // appUrl, not a legacyAlias to redirect away from.
    // Public OSS product repository; the marketing site remains a separate
    // presentation repository and is not substituted here.
    category: 'Agent integrity',
    problem: 'Verifies real evidence for what an AI agent claims it did.',
    familyAliasUrl: null,
    appUrl: 'https://fornax.horo.run',
    // Documented, live API surface (e.g. /v1/devices/register) at the same
    // host as appUrl, not a separate domain — see docs.fornax.horonom.com's
    // own quick-start.
    apiUrl: 'https://fornax.horo.run/v1',
    celestialIdentity: 'Fornax',
    relationship: 'Standalone — usable without any other Horonom product.',
    legacyAliases: [],
    order: 4,
  },
  {
    id: 'horologium',
    name: 'Horologium',
    slug: 'horologium',
    category: 'Product truth & integrity',
    problem: 'Keeps what a product claims and what a product actually does from silently drifting apart.',
    maturity: 'experimental',
    // Public Alpha, migrated HORO-566/571: canonical marketing is
    // horologium.horonom.com, verified live 2026-09-06. Docs are nested at
    // /docs/* on the same host (a dedicated docs.horologium.horonom.com
    // subdomain was attempted and reverted — Cloudflare Universal SSL does
    // not cover this second-level subdomain on the current plan, HORO-571).
    canonicalUrl: 'https://horologium.horonom.com',
    familyAliasUrl: null,
    docsUrl: 'https://horologium.horonom.com/docs',
    // HORO-1700 correction (2026-10-09): horologium.horo.run/app is a real,
    // live demo the marketing site itself publicly links to — appUrl: null
    // understated what's already public. /v1/* is a real, anonymously-
    // readable API at the same host (capability-scoped read:truth default).
    appUrl: 'https://horologium.horo.run/app',
    apiUrl: 'https://horologium.horo.run/v1',
    // horonomy/horologium is a private repo (Public Alpha) — no
    // public-visitable link to show.
    githubUrl: null,
    celestialIdentity: 'Horologium',
    relationship: 'Standalone — usable without any other Horonom product.',
    legacyAliases: [],
    order: 5,
  },
  {
    id: 'eridanus',
    name: 'Eridanus',
    slug: 'eridanus',
    category: 'Forensic provenance',
    problem: 'Traces a data leak back through transformations to its point of origin, after the fact.',
    maturity: 'experimental',
    // Intentionally NOT public: horonomy/eridanus's own release-evidence
    // record (metadata/release-evidence/eridanus.yaml in horonomy/.github)
    // states claimed_lifecycle: not_yet_public — no website, no docs, no
    // No public identity surface exists until its independent release gate
    // crosses. Keep this nullable rather than inventing a placeholder URL.
    canonicalUrl: null,
    familyAliasUrl: null,
    docsUrl: null,
    appUrl: null,
    apiUrl: null,
    // horonomy/eridanus is a private validation/research repo — no
    // public-visitable link to show.
    githubUrl: null,
    celestialIdentity: 'Eridanus',
    relationship: 'Standalone — usable without any other Horonom product.',
    legacyAliases: [],
    order: 6,
  },
  {
    id: 'libra',
    slug: 'libra',
    // Comments carried over from the fields now owned by the pinned product snapshot
    // (name, maturity, canonicalUrl, docsUrl, githubUrl):
    // HORO-1701: published as Developer Preview per founder approval
    // (HORO-1695 comment 26198/26199) — local-first only, no hosted
    // runtime/SaaS/account. Verified live 2026-10-09.
    category: 'Agentic work governance',
    problem: 'Estimates the cost and time of an agentic task before admitting it, then tracks actual spend against that estimate.',
    tagline: 'Never start work you are unlikely to afford to finish.',
    familyAliasUrl: null,
    // Local-first by design — no hosted control plane in this Developer
    // Preview. Do not add one here merely because ProductEntry has the field.
    appUrl: null,
    apiUrl: null,
    celestialIdentity: 'Libra',
    relationship: 'Standalone — runs alongside Claude Code/Codex, not a dependency of any other Horonom product.',
    legacyAliases: [],
    order: 7,
  },
  {
    id: 'eltanin',
    slug: 'eltanin',
    // Comments carried over from the fields now owned by the pinned product snapshot
    // (name, maturity, canonicalUrl, docsUrl, githubUrl):
    // HORO-1702: published as Experimental MVP per founder approval
    // (HORO-1695 comment 26198/26199). No site analytics (the product's own
    // footer states this explicitly) — not a gap, a deliberate choice.
    // Linux/NVIDIA device-level enforcement evidence (E3) is still pending;
    // do not promote maturity past 'experimental' until that gate closes.
    // Verified live 2026-10-09.
    category: 'Compute authorization',
    problem: 'Authorizes protected local compute with a scoped, expiring lease and explicit platform evidence, instead of ambient trust.',
    familyAliasUrl: null,
    appUrl: null,
    apiUrl: null,
    celestialIdentity: 'Eltanin',
    relationship: 'Standalone — usable without any other Horonom product.',
    legacyAliases: [],
    order: 8,
  },
]);

/** Registry id -> pinned snapshot id, where they differ. */
const SNAPSHOT_ID = {libra: 'libra-governor'};

/** Fields a pinned product snapshot owns (ADR-0016): the website keeps no copy. */
const SNAPSHOT_OWNED = /** @type {const} */ (['name', 'maturity', 'canonicalUrl', 'docsUrl', 'githubUrl']);

/**
 * Fill the snapshot-owned fields of every snapshot-backed entry from the pinned
 * product snapshots (src/generated/public-products.mjs). Presentation (category,
 * problem, tagline, celestial identity, relationship, order), slug, aliases and
 * which products are listed stay hand-kept. An entry with no snapshot passes
 * through unchanged; ai-agent-assembly (its own org's registry) and horologium
 * (no public-product.json yet) are the hand-kept ones.
 *
 * Fails closed: a hand-set owned field on a snapshot-backed entry is a second
 * copy that can drift, so it throws at import time rather than being overridden.
 *
 * @param {ReadonlyArray<Partial<import('./productRegistry.ts').ProductEntry> & {id: string}>} base
 * @param {ReadonlyArray<import('../generated/public-products.mjs').PublicProduct>} snapshots
 * @returns {readonly import('./productRegistry.ts').ProductEntry[]}
 */
export function composeEntries(base, snapshots) {
  const byId = new Map(snapshots.map((p) => [p.id, p]));
  const used = new Set();
  const composed = base.map((entry) => {
    const snapshot = byId.get(SNAPSHOT_ID[/** @type {keyof typeof SNAPSHOT_ID} */ (entry.id)] ?? entry.id);
    if (!snapshot) return entry;
    const handSet = SNAPSHOT_OWNED.filter((key) => key in entry);
    if (handSet.length > 0) {
      throw new Error(`${entry.id}: ${handSet.join(', ')} come from the pinned product snapshot and must not be set in the registry`);
    }
    used.add(snapshot.id);
    return {
      ...entry,
      name: snapshot.name,
      maturity: snapshot.maturity,
      canonicalUrl: snapshot.canonical_url,
      docsUrl: snapshot.docs_url,
      githubUrl: snapshot.github_url,
    };
  });
  const unused = snapshots.filter((p) => !used.has(p.id)).map((p) => p.id);
  if (unused.length > 0) throw new Error(`pinned snapshot(s) with no registry entry: ${unused.join(', ')}`);
  return /** @type {readonly import('./productRegistry.ts').ProductEntry[]} */ (composed);
}

export const PRODUCT_ENTRIES = composeEntries(REGISTRY_BASE, PUBLIC_PRODUCTS);
