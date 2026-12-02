/**
 * Horonom Product Registry (HORO-282) — the canonical, version-controlled
 * source of truth for the public product portfolio: name, category, one-line
 * problem statement, maturity, and canonical/family/repo URLs.
 *
 * WHY A SEPARATE FILE FROM `src/generated/company-metadata.ts`
 * --------------------------------------------------------------
 * `company-metadata.ts` is generated from a *different*, narrower, pinned
 * cross-repo contract (AAASM-5520: `horonomy/.github`'s
 * `metadata/generated/company.json`) that exists to keep the footer's company
 * name/contact/catalog from drifting. Its `PRODUCTS_CATALOG` has only four
 * fields (id/name/website/githubOrg/lifecycle) — not enough for a System Map
 * card (no category, no problem statement, no celestial identity, no
 * docs/app/API URLs, no controlled maturity vocabulary with an
 * "experimental" tier). Re-pointing that pinned contract to carry the richer
 * shape is a change to a different repo's registry and a different Jira
 * project's ticket (AAASM-5520) — out of this epic's scope to alter
 * autonomously. This registry is additive, not a replacement; reconciling
 * the two (if ever warranted) is a future decision, not this one.
 *
 * HOW TO ADD OR UPDATE A PRODUCT
 * --------------------------------
 * 1. Add/edit one `ProductEntry` in `PRODUCT_ENTRIES` in
 *    `product-registry.data.mjs` (the types are below).
 * 2. `slug` must be unique and match the `<product>.horo.run` subdomain the
 *    product would use under the Horo Run Product Atlas namespace (ADR-0002
 *    in `horonomy/internal-docs`), even before that DNS is live (HORO-286).
 * 3. `maturity` must be one of `ProductMaturity` — never invent a label
 *    inline, and never mark a product `available` unless it is genuinely
 *    generally available. When unsure, use the more conservative label.
 * 4. Run `pnpm check:registry` (schema + invariants) and `pnpm typecheck`
 *    before opening a PR. `pnpm check:claims` also re-validates that every
 *    maturity label rendered on a page is one this file defines.
 * 5. Do not publish an internal HVDL/JPD idea here — only products the
 *    company is ready to show publicly.
 */

import {PRODUCT_ENTRIES, PRODUCT_MATURITIES} from './product-registry.data.mjs';

/** Controlled maturity vocabulary, defined in product-registry.data.mjs. */
export type ProductMaturity = (typeof PRODUCT_MATURITIES)[number];

export interface ProductEntry {
  /** Stable identifier — never reused, never renamed once published. */
  id: string;
  /** Public display name. */
  name: string;
  /** `<slug>.horo.run` — the Product Atlas subdomain (may not resolve yet;
   * see HORO-286). */
  slug: string;
  /** Plain-language category, no jargon. */
  category: string;
  /** One sentence: the problem this product owns. */
  problem: string;
  /** Optional short tagline for card/hero use. */
  tagline?: string;
  maturity: ProductMaturity;
  /** The URL this product actually wants visitors to land on today. May be
   * a family alias (`<slug>.horo.run`) or an existing standalone domain
   * that stays canonical per the rebrand's non-goals (e.g. Agent Assembly
   * keeps `agent-assembly.com`). */
  /** `null` when product is intentionally gated and has no public surface. */
  canonicalUrl: string | null;
  /** `<slug>.horo.run` family alias, when distinct from `canonicalUrl`
   * (e.g. redirects to a standalone canonical domain). `null` when the
   * canonical URL *is* the family alias. */
  familyAliasUrl: string | null;
  docsUrl: string | null;
  appUrl: string | null;
  apiUrl: string | null;
  /** `null` when the product's repo is not genuinely public-visitable (e.g.
   * a private-repo Alpha experiment) — never point this at a URL that
   * 404s/access-denies for the public audience the Atlas serves. */
  githubUrl: string | null;
  /** The celestial name backing this product's identity (ADR-0002). */
  celestialIdentity: string;
  /** Short plain-language description of how this product relates to the
   * rest of the portfolio. Not a hard technical dependency graph — several
   * products can and do stand alone. */
  relationship: string;
  /** Previously-used slugs/URLs that should redirect here, if any. */
  legacyAliases: readonly string[];
  /** Lower sorts first on the System Map / Atlas. */
  order: number;
}

/** The entries are authored in product-registry.data.mjs; this assignment
 * checks them against `ProductEntry`. */
export const PRODUCT_REGISTRY: readonly ProductEntry[] = PRODUCT_ENTRIES;
