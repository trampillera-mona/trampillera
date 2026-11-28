#!/usr/bin/env node
/**
 * Generate or verify SHA-256 digests for registered Worlds & Play assets.
 * Usage: node scripts/worlds-play-integrity.mjs --write
 *        node scripts/worlds-play-integrity.mjs --check
 */
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const registryPath = resolve(root, 'app/public/worlds-play/provenance/registry.json');
const manifestPath = resolve(root, 'app/public/worlds-play/provenance/sha256-manifest.json');
const mode = process.argv[2] ?? '--write';

const registry = JSON.parse(await readFile(registryPath, 'utf8'));
const ids = new Set();
const paths = new Set();
const entries = [];

for (const asset of registry.assets ?? []) {
  if (!asset.id || !asset.path) throw new Error('Registry asset is missing id or path');
  if (ids.has(asset.id)) throw new Error(`Duplicate asset ID: ${asset.id}`);
  if (paths.has(asset.path)) throw new Error(`Duplicate asset path: ${asset.path}`);
  ids.add(asset.id);
  paths.add(asset.path);
  const relative = asset.path.replace(/^\\//, '');
  const absolute = resolve(root, 'app/public', relative.replace(/^worlds-play\\//, 'worlds-play/'));
  const bytes = await readFile(absolute);
  entries.push({
    id: asset.id,
    path: asset.path,
    sha256: createHash('sha256').update(bytes).digest('hex')
  });
}

entries.sort((a, b) => a.path.localeCompare(b.path));
const manifest = {
  schema: 'trampillera.provenance.sha256.v1',
  registry_schema: registry.schema,
  release: registry.release,
  algorithm: 'SHA-256',
  notice: 'Integrity digests only. This manifest is not a digital signature or proof of legal ownership.',
  assets: entries
};
const output = JSON.stringify(manifest, null, 2) + '\\n';

if (mode === '--write') {
  await writeFile(manifestPath, output);
  process.stdout.write(`Wrote ${entries.length} asset digests to ${manifestPath}\\n`);
} else if (mode === '--check') {
  const expected = JSON.parse(await readFile(manifestPath, 'utf8'));
  if (JSON.stringify(expected) !== JSON.stringify(manifest)) {
    process.stderr.write('Worlds & Play integrity mismatch. Do not overwrite the manifest automatically.\\n');
    process.exitCode = 1;
  } else {
    process.stdout.write(`Verified ${entries.length} registered asset digests.\\n`);
  }
} else {
  throw new Error('Use --write or --check');
}
