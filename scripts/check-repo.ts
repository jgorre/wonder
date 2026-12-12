/**
 * Keeps the repository light. Fails if git is tracking a recording (they are large and can
 * be made again: see .gitignore) or any single file over the size limit.
 *
 *   npm run check:repo
 *
 * Stills are welcome. The size limit is generous for a picture and far below any video.
 */
import { execFileSync } from 'node:child_process';
import { statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const VIDEO = /\.(webm|mp4|mov|mkv|avi|m4v)$/i;
const MAX_BYTES = 2_000_000;
/** Files that are allowed to be large, with the reason. */
const ALLOWED: Record<string, string> = {};

const files = execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' }).split('\0').filter(Boolean);
const problems: string[] = [];
for (const file of files) {
  if (VIDEO.test(file)) {
    problems.push(`${file}: recordings are not committed (see .gitignore)`);
    continue;
  }
  let size = 0;
  try {
    size = statSync(join(root, file)).size;
  } catch {
    continue; // deleted in the working tree, not yet committed
  }
  if (size > MAX_BYTES && !(file in ALLOWED)) problems.push(`${file}: ${(size / 1e6).toFixed(1)} MB (the limit is ${MAX_BYTES / 1e6} MB a file)`);
}
if (problems.length) {
  console.error(`✗ repository check: ${problems.length} problem(s)`);
  for (const p of problems) console.error('  - ' + p);
  process.exit(1);
}
console.log(`✓ repository check: ${files.length} tracked files, no recordings, none over ${MAX_BYTES / 1e6} MB`);
