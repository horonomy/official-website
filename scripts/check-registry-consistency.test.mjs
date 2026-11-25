import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';

const root = fileURLToPath(new URL('..', import.meta.url));
const script = join(root, 'scripts', 'check-registry-consistency.mjs');
const registrySource = await readFile(join(root, 'src', 'data', 'productRegistry.ts'), 'utf8');
const catalogSource = await readFile(join(root, 'src', 'generated', 'company-metadata.ts'), 'utf8');

async function run(registry, catalog) {
  const dir = await mkdtemp(join(tmpdir(), 'registry-consistency-'));
  await writeFile(join(dir, 'registry.ts'), registry);
  await writeFile(join(dir, 'catalog.ts'), catalog);
  const result = spawnSync(process.execPath, [script, join(dir, 'registry.ts'), join(dir, 'catalog.ts')], {encoding: 'utf8'});
  await rm(dir, {recursive: true, force: true});
  return result;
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

test('catches a stale canonical URL', async () => {
  const stale = registrySource.replace("canonicalUrl: 'https://libra.horonom.com'", "canonicalUrl: 'https://libra.horo.run'");
  assert.notEqual(stale, registrySource);
  const result = await run(stale, catalogSource);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Libra Governor: registry canonicalUrl/);
});

test('fails loudly when nothing can be compared', async () => {
  const result = await run(registrySource, catalogSource.replace(/name: "/g, 'name: "x '));
  assert.equal(result.status, 2);
});
