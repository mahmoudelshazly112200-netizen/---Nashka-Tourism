#!/usr/bin/env node
/**
 * NASHKA — Read-Only Project Cleanup & Asset Hygiene Audit
 * Default mode: strictly READ-ONLY (never modifies or deletes files).
 * Usage: npm run audit:cleanup
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = process.cwd();
const SKIP_TOP_DIRS = new Set(['node_modules', '.git', '.aistudio', '.data', 'dist']);

function walkFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (dir === ROOT && SKIP_TOP_DIRS.has(entry.name)) continue;
    if (entry.isSymbolicLink()) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, out);
    } else if (entry.isFile()) {
      out.push(path.relative(ROOT, full).replace(/\\/g, '/'));
    }
  }
  return out;
}

const files = walkFiles(ROOT);
const textCorpus = files
  .filter((f) => /\.(ts|tsx|js|jsx|mjs|css|html|json|rules)$/i.test(f))
  .map((f) => `/*${f}*/\n${fs.readFileSync(path.join(ROOT, f), 'utf8')}`)
  .join('\n');

const totalBytes = files.reduce((sum, f) => sum + fs.statSync(path.join(ROOT, f)).size, 0);

// Unused public assets
const publicFiles = files.filter((f) => f.startsWith('public/'));
const unusedPublic = publicFiles.filter((f) => {
  const base = path.basename(f);
  const webPath = f.replace(/^public/, '');
  return !textCorpus.includes(base) && !textCorpus.includes(webPath);
});

// Unused src/assets files
const srcAssets = files.filter((f) => f.startsWith('src/assets/'));
const unusedSrcAssets = srcAssets.filter((f) => !textCorpus.includes(path.basename(f)));

// Exact SHA-256 duplicates
const byHash = new Map();
for (const f of files) {
  const hash = crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, f))).digest('hex');
  if (!byHash.has(hash)) byHash.set(hash, []);
  byHash.get(hash).push(f);
}
const duplicates = [...byHash.values()].filter((group) => group.length > 1);

// Empty directories
const emptyDirs = [];
function scanEmpty(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  if (entries.length === 0) {
    emptyDirs.push(path.relative(ROOT, dir).replace(/\\/g, '/'));
    return;
  }
  for (const e of entries) {
    if (dir === ROOT && SKIP_TOP_DIRS.has(e.name)) continue;
    if (e.isDirectory()) scanEmpty(path.join(dir, e.name));
  }
}
scanEmpty(ROOT);

console.log('=== NASHKA READ-ONLY CLEANUP AUDIT ===');
console.log(`Active files: ${files.length}`);
console.log(`Active size:  ${(totalBytes / 1024 / 1024).toFixed(2)} MB (${totalBytes} bytes)`);
console.log(`Unused public assets: ${unusedPublic.length}`);
unusedPublic.forEach((f) => console.log(`  - ${f}`));
console.log(`Unused src/assets:    ${unusedSrcAssets.length}`);
unusedSrcAssets.forEach((f) => console.log(`  - ${f}`));
console.log(`Exact duplicates:     ${duplicates.length}`);
duplicates.forEach((g) => console.log(`  - ${g.join(' | ')}`));
console.log(`Empty directories:    ${emptyDirs.length}`);
emptyDirs.forEach((d) => console.log(`  - ${d}`));
