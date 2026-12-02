import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';

const root = fileURLToPath(new URL('..', import.meta.url));
const script = join(root, 'scripts', 'check-public-products.mjs');
const registrySource = await readFile(join(root, 'src', 'data', 'product-registry.data.mjs'), 'utf8');
const snapshotSource = await readFile(join(root, 'src', 'generated', 'public-products.mjs'), 'utf8');

async function run(registry, snapshots) {
  const dir = await mkdtemp(join(tmpdir(), 'public-products-'));
  await writeFile(join(dir, 'registry.data.mjs'), registry);
  await writeFile(join(dir, 'snapshots.mjs'), snapshots);
  const result = spawnSync(process.execPath, [script, join(dir, 'registry.data.mjs'), join(dir, 'snapshots.mjs')], {encoding: 'utf8'});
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
  assert.match(result.stdout, /6 pinned product snapshots/);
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
  const moved = changed(snapshotSource, '"id":"eltanin","name":"Eltanin","maturity":"experimental"', '"id":"eltanin","name":"Eltanin","maturity":"beta"');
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

test('catches a registry GitHub link that differs from the snapshot (Fornax)', async () => {
  const dropped = changed(registrySource, "githubUrl: 'https://github.com/horonomy/fornax-core',", 'githubUrl: null,');
  const result = await run(dropped, snapshotSource);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /fornax: registry githubUrl "null" differs from snapshot github_url/);
});

test('exits 2 when an input cannot be read or parsed', async () => {
  const missing = spawnSync(process.execPath, [script, '/nonexistent/registry.ts', '/nonexistent/snapshots.ts'], {encoding: 'utf8'});
  assert.equal(missing.status, 2);
  const empty = await run(registrySource, 'export const PUBLIC_PRODUCTS = [];');
  assert.equal(empty.status, 2);
});

const generator = join(root, 'scripts', 'generate-public-products.mjs');

async function runGenerator(source, args) {
  const dir = await mkdtemp(join(tmpdir(), 'gen-public-products-'));
  await mkdir(join(dir, 'scripts'));
  await mkdir(join(dir, 'src', 'generated'), {recursive: true});
  await writeFile(join(dir, 'scripts', 'generate-public-products.mjs'), source);
  const result = spawnSync(process.execPath, [join(dir, 'scripts', 'generate-public-products.mjs'), ...args], {encoding: 'utf8'});
  await rm(dir, {recursive: true, force: true});
  return result;
}

test('the generator rejects a vendored record that does not reproduce its pinned blob', async () => {
  const generatorSource = await readFile(generator, 'utf8');
  const tampered = changed(generatorSource, "name: 'Circinus'", "name: 'Circinus Pro'");
  const result = await runGenerator(tampered, []);
  assert.equal(result.status, 2);
  assert.match(result.stderr, /circinus: vendored record does not reproduce pinned blob/);
});

test('the shipped module carries no provenance (source repo, commit or blob)', async () => {
  const module = await readFile(join(root, 'src', 'generated', 'public-products.mjs'), 'utf8');
  assert.doesNotMatch(module, /"source"|"blob"|"commit"|horonomy\/(circinus|ophiuchus)\b/);
  const pinned = module.match(/horonomy\/\.github @ ([0-9a-f]{40})/)[1];
  const shas = module.match(/\b[0-9a-f]{40}\b/g) ?? [];
  assert.deepEqual([...new Set(shas)], [pinned], 'only the public .github pin may appear');
});
