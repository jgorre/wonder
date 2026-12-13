/**
 * Look at the page as it really plays (not frozen): open a route, wait, take pictures.
 *
 *   npx tsx scripts/peek.ts '#/ai-chip/4.5' 1 4 9                 pictures 1, 4 and 9 seconds in
 *   npx tsx scripts/peek.ts '#/ai-chip/4.5' 1 4 9 --reduced       as someone who asked for reduced motion
 *   npx tsx scripts/peek.ts '#/ai-chip/1.1' 2 --mobile            on a phone-sized portrait screen
 *   npx tsx scripts/peek.ts '#/ai-chip/1.1' 1 --gate              a narrated topic's start screen, left up
 *   npx tsx scripts/peek.ts '#/ai-chip/1.1' 1 4 12 --voice        with the sound on ("Start"); add --no-captions to hide the words
 *
 * Without --gate or --voice a narrated topic plays with the sound off ("Read instead").
 *
 * Pictures land in shots/peek/ (not committed), with one contact sheet.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const reduced = args.includes('--reduced');
const mobile = args.includes('--mobile');
const landscape = args.includes('--landscape'); // a phone held sideways
const [hash, ...times] = args.filter((a) => !a.startsWith('--'));
if (!hash) {
  console.error("Usage: npx tsx scripts/peek.ts '<#/route>' [seconds...] [--reduced] [--mobile] [--landscape]");
  process.exit(1);
}
const server = await createServer({ root, logLevel: 'error', server: { port: 5199, hmr: false, watch: null } });
await server.listen();
const gate = args.includes('--gate');
const voice = args.includes('--voice');
// (the narrator really speaks in the page; nothing is sent to the speakers)
const browser = await chromium.launch({ args: ['--mute-audio'] });
const page = await browser.newPage({
  viewport: mobile ? { width: 390, height: 844 } : landscape ? { width: 844, height: 390 } : { width: 1600, height: 900 },
  deviceScaleFactor: mobile || landscape ? 2 : 1,
  hasTouch: mobile || landscape,
  isMobile: mobile || landscape,
  reducedMotion: reduced ? 'reduce' : 'no-preference',
});
const errors: string[] = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(`${server.resolvedUrls!.local[0]}${gate || voice || hash.includes('sound=') ? '' : '?sound=off'}${hash}`);
if (voice) {
  await page.locator('.gate-start').click();
  if (args.includes('--no-captions')) await page.keyboard.press('c');
}
const started = Date.now();
const out = join(root, 'shots', 'peek');
mkdirSync(out, { recursive: true });
const name = hash.replace(/[^a-z0-9.]+/gi, '-').replace(/^-|-$/g, '') + (gate ? '-gate' : '') + (voice ? '-voice' : '') + (reduced ? '-reduced' : '') + (mobile ? '-mobile' : '') + (landscape ? '-landscape' : '');
const files: string[] = [];
for (const t of (times.length ? times : ['1']).map(Number)) {
  await page.waitForTimeout(Math.max(0, t * 1000 - (Date.now() - started)));
  const file = join(out, `${name}-${t}s.png`);
  await page.screenshot({ path: file });
  files.push(file);
}
await browser.close();
await server.close();
const sheet = join(out, `_${name}.png`);
execFileSync('npx', ['tsx', join(root, 'scripts/montage.ts'), sheet, String(Math.min(mobile ? 6 : 3, files.length)), '1800', ...files], { stdio: 'inherit' });
console.log(`sheet: ${sheet}`);
if (errors.length) {
  console.error('Page errors:\n  ' + [...new Set(errors)].join('\n  '));
  process.exit(1);
}
