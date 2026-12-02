// Test support (HORO-2855): stage a copy of the Product Registry data module
// and its pinned-snapshot module in a temporary tree with the same relative
// layout (src/data and src/generated), so a test can mutate either file and run
// a check script against the copy. The data module imports the snapshot module
// by a relative path, so the two must stay siblings of each other's directories.
import {cp, mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));

export const dataSource = await readFile(join(root, 'src', 'data', 'product-registry.data.mjs'), 'utf8');
export const snapshotSource = await readFile(join(root, 'src', 'generated', 'public-products.mjs'), 'utf8');

/** Replace `from` with `to`, failing loudly when the fixture text moved. */
export function changed(source, from, to) {
  const next = source.replace(from, to);
  if (next === source) throw new Error(`fixture did not contain ${from}`);
  return next;
}

export async function withStagedRegistry({data = dataSource, snapshots = snapshotSource} = {}, use) {
  const dir = await mkdtemp(join(tmpdir(), 'registry-fixture-'));
  try {
    await mkdir(join(dir, 'src', 'data'), {recursive: true});
    await mkdir(join(dir, 'src', 'generated'), {recursive: true});
    const dataPath = join(dir, 'src', 'data', 'product-registry.data.mjs');
    const snapshotsPath = join(dir, 'src', 'generated', 'public-products.mjs');
    await writeFile(dataPath, data);
    await writeFile(snapshotsPath, snapshots);
    return await use({dir, dataPath, snapshotsPath});
  } finally {
    await rm(dir, {recursive: true, force: true});
  }
}
