import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {changed, dataSource, snapshotSource, withStagedRegistry} from './registry-fixture.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const script = join(root, 'scripts', 'check-registry-consistency.mjs');
const registrySource = dataSource;
const catalogSource = await readFile(join(root, 'src', 'generated', 'company-metadata.ts'), 'utf8');

// `snapshots` replaces the pinned snapshot module the staged registry is composed from.
async function run(registry, catalog, snapshots = snapshotSource) {
  return withStagedRegistry({data: registry, snapshots}, async ({dir, dataPath}) => {
    await writeFile(join(dir, 'catalog.ts'), catalog);
    return spawnSync(process.execPath, [script, dataPath, join(dir, 'catalog.ts')], {encoding: 'utf8'});
  });
}

test('passes on the current registry and catalog', async () => {
  const result = await run(registrySource, catalogSource);
  assert.equal(result.status, 0, result.stderr);
});

test('catches a stale maturity label (the AI Agent Assembly Beta case)', async () => {
  const stale = registrySource.replace("maturity: 'release_candidate',", "maturity: 'beta',");
  assert.notEqual(stale, registrySource);
  const result = await run(stale, catalogSource);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /AI Agent Assembly: registry maturity "beta" expects catalog lifecycle "beta"/);
});

test('catches a stale canonical URL (a pin that disagrees with the catalog)', async () => {
  const moved = changed(snapshotSource, '"canonical_url":"https://libra.horonom.com"', '"canonical_url":"https://libra.horo.run"');
  const result = await run(registrySource, catalogSource, moved);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Libra Governor: registry canonicalUrl/);
});

test('fails loudly when nothing can be compared', async () => {
  const result = await run(registrySource, catalogSource.replace(/name: "/g, 'name: "x '));
  assert.equal(result.status, 2);
});

test('exits 2, not 1, when the registry cannot be parsed or is missing', async () => {
  const garbage = await run('export const nothing = 1;\n', catalogSource);
  assert.equal(garbage.status, 2);
  const missing = spawnSync(process.execPath, [script, join(tmpdir(), 'no-such-registry.mjs'), join(tmpdir(), 'no-such-catalog.ts')], {encoding: 'utf8'});
  assert.equal(missing.status, 2);
});

test('catches a catalog lifecycle that disagrees with the registry', async () => {
  const stale = catalogSource.replace(/(name: "Octans"[^}]*lifecycle: )"coming_soon"/, '$1"beta"');
  assert.notEqual(stale, catalogSource);
  const result = await run(registrySource, stale);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Octans: registry maturity "experimental" expects catalog lifecycle "coming_soon", catalog has "beta"/);
});

test('allows a product that exists in only one registry (the catalog lists incubating initiatives)', async () => {
  const result = await run(registrySource, catalogSource);
  assert.equal(result.status, 0);
  assert.match(catalogSource, /name: "ArcheWeave"/);
  assert.doesNotMatch(registrySource, /ArcheWeave/);
});
