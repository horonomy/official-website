import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {changed, dataSource, snapshotSource, withStagedRegistry} from './registry-fixture.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const script = join(root, 'scripts', 'check-public-products.mjs');

// The registry is composed from the snapshot module it sits next to, so the check
// compares that registry against the snapshots it is *given*. `checkedSnapshots`
// stands in for a pin that moved without the registry noticing.
async function run({data = dataSource, composedFrom = snapshotSource, checkedSnapshots = composedFrom} = {}) {
  return withStagedRegistry({data, snapshots: composedFrom}, async ({dir, dataPath}) => {
    const checkedPath = join(dir, 'checked-snapshots.mjs');
    await writeFile(checkedPath, checkedSnapshots);
    return spawnSync(process.execPath, [script, dataPath, checkedPath], {encoding: 'utf8'});
  });
}

test('passes on the current registry and pinned snapshots', async () => {
  const result = await run();
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /6 pinned product snapshots/);
});

test('a pin that moved without the registry is caught (docs URL)', async () => {
  const moved = changed(snapshotSource, '"docs_url":"https://libra.horonom.com/docs/"', '"docs_url":"https://libra.horonom.com/guide"');
  const result = await run({checkedSnapshots: moved});
  assert.equal(result.status, 1);
  assert.match(result.stderr, /libra-governor: registry docsUrl/);
});

test('a trailing slash is not a difference', async () => {
  const slashed = changed(snapshotSource, '"docs_url":"https://eltanin.horonom.com/docs/"', '"docs_url":"https://eltanin.horonom.com/docs"');
  const result = await run({checkedSnapshots: slashed});
  assert.equal(result.status, 0, result.stderr);
});

test('catches a snapshot whose maturity moved but the registry did not', async () => {
  const moved = changed(snapshotSource, '"id":"eltanin","name":"Eltanin","maturity":"experimental"', '"id":"eltanin","name":"Eltanin","maturity":"beta"');
  const result = await run({checkedSnapshots: moved});
  assert.equal(result.status, 1);
  assert.match(result.stderr, /eltanin: registry maturity "experimental" differs from snapshot maturity "beta"/);
});

test('catches a product-owned name that moved (Libra Governor)', async () => {
  const renamed = changed(snapshotSource, '"name":"Libra Governor"', '"name":"Libra"');
  const result = await run({checkedSnapshots: renamed});
  assert.equal(result.status, 1);
  assert.match(result.stderr, /libra-governor: registry name "Libra Governor" differs from snapshot name "Libra"/);
});

test('catches a snapshot with no registry entry', async () => {
  const orphan = changed(snapshotSource, '"id":"octans"', '"id":"nova"');
  const result = await run({checkedSnapshots: orphan});
  assert.equal(result.status, 1);
  assert.match(result.stderr, /nova: pinned snapshot has no Product Registry entry/);
});

test('catches a GitHub link that moved in the snapshot (Fornax)', async () => {
  const dropped = changed(snapshotSource, '"github_url":"https://github.com/horonomy/fornax-core"', '"github_url":null');
  const result = await run({checkedSnapshots: dropped});
  assert.equal(result.status, 1);
  assert.match(result.stderr, /fornax: registry githubUrl "https:\/\/github.com\/horonomy\/fornax-core" differs from snapshot github_url "null"/);
});

test('the registry cannot hand-set a snapshot-owned field (the module refuses to load)', async () => {
  const handSet = changed(dataSource, "    id: 'octans',\n", "    id: 'octans',\n    docsUrl: 'https://octans.example.com/docs',\n");
  const result = await run({data: handSet});
  assert.equal(result.status, 2);
  assert.match(result.stderr, /octans: docsUrl come from the pinned product snapshot/);
});

test('a pinned snapshot with no registry entry stops the registry from loading', async () => {
  const extra = changed(snapshotSource, '  {"id":"octans"', '  {"id":"zeta","name":"Zeta","maturity":"experimental","canonical_url":"https://zeta.example.com","docs_url":"https://zeta.example.com/docs","github_url":null},\n  {"id":"octans"');
  const result = await run({composedFrom: extra});
  assert.equal(result.status, 2);
  assert.match(result.stderr, /pinned snapshot\(s\) with no registry entry: zeta/);
});

test('exits 2 when an input cannot be read or parsed', async () => {
  const missing = spawnSync(process.execPath, [script, '/nonexistent/registry.mjs', '/nonexistent/snapshots.mjs'], {encoding: 'utf8'});
  assert.equal(missing.status, 2);
  const empty = await run({checkedSnapshots: 'export const PUBLIC_PRODUCTS = [];'});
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
