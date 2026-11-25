// Fail-closed destination resolution for the Product Atlas (HORO-285).
//
// An allowlist, not a denylist: a registry entry only gets a live link once
// its canonical host is proven to actually resolve and is added here by a
// reviewed change. A new/broken registry entry renders "pending" by
// default rather than publishing a dead link — and the Atlas renderer omits
// every pending entry, so a not-yet-public product is never named on horo.run.
//
// Verified 2026-08-23, re-verified 2026-08-31, reconciled to the
// horo.run -> horonom.com migration (HORO-566/572) 2026-09-06 (HORO-594) —
// do not re-add/remove a host without re-verifying live:
//   - agent-assembly.com: 200, live (unchanged since 2026-08-23).
//   - octans.horonom.com: product-owned experimental marketing and
//     same-host /docs/ verified by HORO-1703. The legacy marketing host
//     is excluded from canonical links; it is not a runtime boundary.
//   - circinus.horonom.com / ophiuchus.horonom.com / fornax.horonom.com /
//     horologium.horonom.com: canonical marketing hosts as of the HORO-566
//     domain migration, each confirmed 200/live 2026-09-06 (HORO-572/594).
//     The legacy circinus.horo.run/ophiuchus.horo.run/fornax.horo.run hosts
//     are intentionally NOT on this allowlist any more — they now issue a
//     real 301 redirect to their horonom.com replacement (see each
//     product's own edge Worker: ophiuchus-edge, fornax-edge; Circinus's
//     equivalent) rather than serving a second indexable copy, per
//     ADR-0006 §3's "avoid duplicate indexable copies" rule this file has
//     followed since 2026-08-31.
//   - eridanus.horo.run / eridanus.horonom.com: deliberately NOT added.
//     horonomy/.github's metadata/release-evidence/eridanus.yaml records
//     claimed_lifecycle: not_yet_public — no website, no docs, no hosted
//     service exists. Adding either host here would fabricate a public
//     surface for a release-gated product; the Eridanus registry entry keeps
//     canonicalUrl null and therefore resolves "pending", which the Atlas
//     omits entirely (HORO-2643) until that changes.
//   - horonomy/{octans,circinus,ophiuchus,horologium} GitHub repos are
//     PRIVATE, so githubUrl is not a usable fallback for any of them.
//   - familyAliasUrl (e.g. agent-assembly.horo.run) must never be linked —
//     it is not in this allowlist and check:claims' canonical-link rule
//     would fail the build if it were rendered as an href. As of 2026-08-31
//     agent-assembly.horo.run resolves (301 to agent-assembly.com, via a
//     Cloudflare Pages `_redirects` project — not a Redirect Rule, which
//     this account's tokens don't have scope for) but the Atlas must keep
//     linking the canonical https://agent-assembly.com directly, never the
//     alias, per HORO-286's "avoid duplicate indexable copies" AC.
//   - libra.horonom.com / eltanin.horonom.com: added 2026-10-09 (HORO-1706
//     final-gate reconciliation) — both published this same campaign
//     (HORO-1701/1702, founder-approved Developer Preview/Experimental MVP
//     publication, HORO-1695 comment 26198/26199), each confirmed live
//     200/real TLS/correct canonical tag before being added here. Omitting
//     them would have left horo.run's Atlas rendering "pending" for two
//     products horonom.com's own System Map already shows as live — this
//     is exactly the drift this allowlist's "reconciled registry truth"
//     requirement exists to catch.

/** @type {ReadonlySet<string>} */
export const LIVE_HOSTS = new Set([
  'agent-assembly.com',
  'octans.horonom.com',
  'circinus.horonom.com',
  'ophiuchus.horonom.com',
  'fornax.horonom.com',
  'horologium.horonom.com',
  'libra.horonom.com',
  'eltanin.horonom.com',
]);

/**
 * @param {{canonicalUrl: string|null}} entry
 * @returns {{state: 'live', href: string} | {state: 'pending', href: null}}
 */
export function resolveDestination(entry) {
  let host;
  try {
    if (!entry.canonicalUrl) return {state: 'pending', href: null};
    host = new URL(entry.canonicalUrl).host;
  } catch {
    return {state: 'pending', href: null};
  }
  if (LIVE_HOSTS.has(host)) {
    return {state: 'live', href: entry.canonicalUrl};
  }
  return {state: 'pending', href: null};
}
