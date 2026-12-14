// Resolve fixtures relative to the cinematic source even when a test is run from the site root.
import {readFileSync} from 'node:fs';

export function readPublic(path, encoding) {
  return readFileSync(new URL('../public/' + path, import.meta.url), encoding);
}
