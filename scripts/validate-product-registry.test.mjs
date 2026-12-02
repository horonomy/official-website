import {test} from 'node:test';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {dataSource, withStagedRegistry} from './registry-fixture.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const validator = join(root, 'scripts', 'validate-product-registry.mjs');

async function runWith(mutator) {
  return withStagedRegistry({data: mutator(dataSource)}, ({dataPath}) => spawnSync(process.execPath, [validator, dataPath], {encoding: 'utf8'}));
}

// A synthetic gated entry (null canonical URL), inserted ahead of the last one.
const gated = (overrides = {}) => `  {
    id: 'gated-fixture',
    name: 'Gated Fixture Product',
    slug: 'gated-fixture',
    category: 'Fixture',
    problem: 'A synthetic gated product.',
    maturity: 'experimental',
    canonicalUrl: null,
    familyAliasUrl: null,
    docsUrl: null,
    appUrl: null,
    apiUrl: null,
    githubUrl: null,
    celestialIdentity: 'Fixture',
    relationship: 'Standalone.',
    legacyAliases: [],
    order: 99,
    ...${JSON.stringify(overrides)},
  },
`;
test('accepts a gated entry with no public surface', async () => {
  const result = await runWith((source) => source.replace("const REGISTRY_BASE = /** @type {const} */ ([\n", `const REGISTRY_BASE = /** @type {const} */ ([\n${gated()}`));
  assert.equal(result.status, 0, result.stderr);
});

test('rejects a released beta entry without a canonical identity', async () => {
  const result = await runWith((source) => source.replace("const REGISTRY_BASE = /** @type {const} */ ([\n", `const REGISTRY_BASE = /** @type {const} */ ([\n${gated({maturity: 'beta'})}`));
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /null canonicalUrl is only valid/);
});

test('rejects a gated null identity with secondary public surfaces', async () => {
  const result = await runWith((source) => source.replace("const REGISTRY_BASE = /** @type {const} */ ([\n", `const REGISTRY_BASE = /** @type {const} */ ([\n${gated({familyAliasUrl: 'https://gated.example.com'})}`));
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /must not expose familyAliasUrl/);
});

test('rejects malformed or insecure secondary URLs', async () => {
  const result = await runWith((source) => source.replace(
    "docsUrl: 'https://docs.agent-assembly.com'",
    "docsUrl: 'https://'",
  ));
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /docsUrl must be an https URL/);
});

test('rejects an entry that lost a presentation field the type no longer guarantees', async () => {
  const result = await runWith((source) => source.replace("celestialIdentity: 'Octans',\n", ''));
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /octans: missing celestialIdentity/);
});
