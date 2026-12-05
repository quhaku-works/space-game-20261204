import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const output = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');

function canonicalPath(path: string): string {
  if (existsSync(path)) return realpathSync(path);
  const parent = dirname(path);
  return join(canonicalPath(parent), path.slice(parent.length));
}

const destination = canonicalPath(output);
const repository = realpathSync(root);
const protectedPaths = ['game', 'screenshots', 'vendor', '.makefun', '.git'].map(name => join(repository, name));
const contains = (parent: string, child: string) => parent === child || child.startsWith(parent === sep ? sep : parent + sep);
if (contains(destination, repository) || protectedPaths.some(path => contains(path, destination))) {
  throw new Error('MAKEFUN_OUTPUT_DIR overlaps protected repository files');
}
if (existsSync(output) && lstatSync(output).isSymbolicLink()) {
  throw new Error('MAKEFUN_OUTPUT_DIR must be a directory');
}
mkdirSync(output, { recursive: true });
for (const stale of readdirSync(output)) rmSync(join(output, stale), { recursive: true, force: true });
for (const directory of ['game', 'screenshots']) {
  cpSync(join(root, directory), join(output, directory), { recursive: true });
}
writeFileSync(join(output, 'dossier.json'), buildDossier(output, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 }
}));
