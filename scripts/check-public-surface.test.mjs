import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, mkdir, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {PRODUCT_ENTRIES} from '../src/data/product-registry.data.mjs';
import {PUBLIC_PRODUCT_IDS, findings} from './check-public-surface.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const script = join(root, 'scripts', 'check-public-surface.mjs');
const PIN = '927d92f8a266485a97c2128f5f665cd7dbabac00';
const entries = PRODUCT_ENTRIES.map(({id, githubUrl}) => ({id, githubUrl}));
const run = (overrides = {}) => findings({entries, pinnedCommit: PIN, files: [], ...overrides});
const file = (text) => [{path: 'build/index.html', text}];

test('the registry lists exactly the public products', () => {
  assert.deepEqual([...entries.map((e) => e.id)].sort(), [...PUBLIC_PRODUCT_IDS].sort());
  assert.deepEqual(run(), []);
});

test('a registry product missing from the public list is a finding', () => {
  const errors = run({entries: [...entries, {id: 'unlisted-fixture', githubUrl: null}]});
  assert.match(errors.join('\n'), /not in the public list: unlisted-fixture/);
});

test('a public-list product missing from the registry is a finding', () => {
  const errors = run({entries: entries.slice(1)});
  assert.match(errors.join('\n'), /missing from the registry/);
});

test('a commit id other than the pinned .github one is a finding; the pin is allowed', () => {
  assert.deepEqual(run({files: file(`pinned ${PIN}`)}), []);
  const errors = run({files: file(`leak ${'a'.repeat(40)}`)});
  assert.match(errors.join('\n'), /carries commit id aaaaaaaaaaaa/);
});

test('registry repository links (and paths under them) are allowed; any other horonomy repo is not', () => {
  const listed = entries.find((e) => e.githubUrl?.includes('horonomy/'))?.githubUrl;
  assert.deepEqual(run({files: file(`<a href="${listed}">src</a> <a href="${listed}/releases">r</a>`)}), []);
  assert.deepEqual(run({files: file('<a href="https://github.com/horonomy/official-website/tree/main/docs/intro.md">edit</a>')}), []);
  const errors = run({files: file('<a href="https://github.com/horonomy/some-private-repo">x</a>')});
  assert.match(errors.join('\n'), /links https:\/\/github.com\/horonomy\/some-private-repo, which is not a listed product repository/);
});

test('uppercase commit ids and slash-escaped links in bundles are still caught', () => {
  assert.match(run({files: file(`leak ${'A'.repeat(40)}`)}).join('\n'), /carries commit id aaaaaaaaaaaa/);
  const escaped = run({files: file('{"u":"https:\\/\\/github.com\\/horonomy\\/some-private-repo"}')});
  assert.match(escaped.join('\n'), /some-private-repo/);
});

test('a sentence-ending dot after a listed repository link is not part of the link', () => {
  const listed = entries.find((e) => e.githubUrl?.includes('horonomy/'))?.githubUrl;
  assert.deepEqual(run({files: file(`See ${listed}.`)}), []);
});

test('the real build output of a clean tree passes, and a missing build exits 2', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'public-surface-'));
  try {
    await mkdir(join(dir, 'out'));
    await writeFile(join(dir, 'out', 'index.html'), '<html><a href="https://github.com/ai-agent-assembly">org</a></html>');
    const ok = spawnSync(process.execPath, [script, join(dir, 'out')], {encoding: 'utf8'});
    assert.equal(ok.status, 0, ok.stderr);
    await writeFile(join(dir, 'out', 'bad.html'), `<html>${'b'.repeat(40)}</html>`);
    const bad = spawnSync(process.execPath, [script, join(dir, 'out')], {encoding: 'utf8'});
    assert.equal(bad.status, 1);
    const none = spawnSync(process.execPath, [script, join(dir, 'missing')], {encoding: 'utf8'});
    assert.equal(none.status, 2);
  } finally {
    await rm(dir, {recursive: true, force: true});
  }
});
