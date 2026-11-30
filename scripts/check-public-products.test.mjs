import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';

const root = fileURLToPath(new URL('..', import.meta.url));
const script = join(root, 'scripts', 'check-public-products.mjs');
const registrySource = await readFile(join(root, 'src', 'data', 'productRegistry.ts'), 'utf8');
const snapshotSource = await readFile(join(root, 'src', 'generated', 'public-products.ts'), 'utf8');

async function run(registry, snapshots) {
  const dir = await mkdtemp(join(tmpdir(), 'public-products-'));
  await writeFile(join(dir, 'registry.ts'), registry);
  await writeFile(join(dir, 'snapshots.ts'), snapshots);
  const result = spawnSync(process.execPath, [script, join(dir, 'registry.ts'), join(dir, 'snapshots.ts')], {encoding: 'utf8'});
  await rm(dir, {recursive: true, force: true});
  return result;
}

function changed(source, from, to) {
  const next = source.replace(from, to);
  assert.notEqual(next, source, `fixture did not contain ${from}`);
  return next;
}

test('passes on the current registry and pinned snapshots', async () => {
  const result = await run(registrySource, snapshotSource);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /4 pinned product snapshots/);
});

test('catches a registry docs URL that drifted from the snapshot', async () => {
  const stale = changed(registrySource, "docsUrl: 'https://libra.horonom.com/docs',", "docsUrl: 'https://libra.horonom.com/guide',");
  const result = await run(stale, snapshotSource);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /libra-governor: registry docsUrl/);
});

test('a trailing slash is not a difference', async () => {
  const slashed = changed(registrySource, "docsUrl: 'https://eltanin.horonom.com/docs',", "docsUrl: 'https://eltanin.horonom.com/docs/',");
  const result = await run(slashed, snapshotSource);
  assert.equal(result.status, 0, result.stderr);
});

test('catches a snapshot whose maturity moved but the registry did not', async () => {
  const moved = changed(snapshotSource, '"id":"eltanin","name":"Eltanin","public":true,"maturity":"experimental"', '"id":"eltanin","name":"Eltanin","public":true,"maturity":"beta"');
  const result = await run(registrySource, moved);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /eltanin: registry maturity "experimental" differs from snapshot maturity "beta"/);
});

test('catches a registry name that differs from the product-owned name', async () => {
  const renamed = changed(registrySource, "name: 'Libra Governor',", "name: 'Libra',");
  const result = await run(renamed, snapshotSource);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /registry name "Libra"/);
});

test('catches a snapshot with no registry entry', async () => {
  const orphan = changed(snapshotSource, '"id":"octans"', '"id":"nova"');
  const result = await run(registrySource, orphan);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /nova: pinned snapshot has no Product Registry entry/);
});

test('Fornax keeps its recorded repository link while its snapshot has none', async () => {
  const dropped = changed(registrySource, "githubUrl: 'https://github.com/horonomy/fornax-core',", 'githubUrl: null,');
  const result = await run(dropped, snapshotSource);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /fornax: registry githubUrl "null" differs from the recorded listing override/);
});

test('the Fornax override is rejected once the snapshot carries a GitHub URL', async () => {
  const linked = changed(snapshotSource, '"id":"fornax","name":"Fornax","public":true,"maturity":"experimental","canonical_url":"https://fornax.horonom.com","docs_url":"https://docs.fornax.horonom.com","github_url":null', '"id":"fornax","name":"Fornax","public":true,"maturity":"experimental","canonical_url":"https://fornax.horonom.com","docs_url":"https://docs.fornax.horonom.com","github_url":"https://github.com/horonomy/fornax-core"');
  const result = await run(registrySource, linked);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /listing override for githubUrl is stale/);
});

test('exits 2 when an input cannot be read or parsed', async () => {
  const missing = spawnSync(process.execPath, [script, '/nonexistent/registry.ts', '/nonexistent/snapshots.ts'], {encoding: 'utf8'});
  assert.equal(missing.status, 2);
  const empty = await run(registrySource, 'export const PUBLIC_PRODUCTS = [];');
  assert.equal(empty.status, 2);
});
