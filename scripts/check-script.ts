/**
 * Checks that a topic's content file says exactly what its approved script says.
 *
 *   npm run check:script            (all topics)
 *   npm run check:script ai-chip
 *
 * Parses topics/<slug>/03-script.md, or the file SCRIPT_FILES names (scripts/lib/script-md.ts), and compares: the chapters (an
 * interlude included, in its place), and shot by shot the words, the optional Say line (how the
 * narrator says them), label, screen line, hover items, sources, and the last-checked line.
 * Exits non-zero on any difference.
 * This is the mechanical half of the bible's rule: on-screen text comes from the script.
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type { TopicContent } from '../src/engine/types';
import { splitSentences } from '../src/engine/util';
import { chapterHeading, parseScript, scriptFile } from './lib/script-md';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

async function check(slug: string): Promise<number> {
  const dir = join(root, 'topics', slug);
  const file = scriptFile(slug);
  const script = parseScript(readFileSync(join(root, file), 'utf8'));
  const mod = (await import(pathToFileURL(join(dir, 'content.ts')).href)) as { content: TopicContent };
  const content = mod.content;
  const problems: string[] = [];
  let says = 0;
  const same = (what: string, got: string | undefined, want: string | undefined) => {
    if ((got ?? '') !== (want ?? '')) problems.push(`${what}\n    content: ${got ?? '(none)'}\n    script:  ${want ?? '(none)'}`);
  };

  same('chapters', content.chapters.map(chapterHeading).join(' | '), script.chapters.map(chapterHeading).join(' | '));
  same('last checked', content.lastChecked, script.lastChecked);

  const contentShots = content.chapters.flatMap((c) => c.shots);
  same('shot ids', contentShots.map((s) => s.id).join(' '), script.shots.map((s) => s.id).join(' '));

  for (const s of script.shots) {
    const c = contentShots.find((x) => x.id === s.id);
    if (!c) continue;
    if (c.sources) {
      same(`${s.id} heading`, c.heading, s.heading);
      same(`${s.id} sources`, c.sources.join('\n'), s.bullets.join('\n'));
      // Bible: sources are links. Every source line must carry exactly one https URL.
      for (const line of c.sources) {
        if ((line.match(/https:\/\/[^\s)]+/g) ?? []).length !== 1) problems.push(`${s.id} source has no link (or more than one): ${line.slice(0, 60)}...`);
      }
      // (an ending card with no words of its own is the pilot's: it has nothing else to compare)
      if (s.words === undefined && !c.words) continue;
    }
    same(`${s.id} words`, c.words, s.words);
    // The spoken form, where the script gives one: the same sentences, said differently.
    same(`${s.id} say`, c.say, s.say);
    if (c.say !== undefined) {
      says++;
      const [w, y] = [splitSentences(c.words), splitSentences(c.say)];
      if (w.length !== y.length) problems.push(`${s.id} Say line has ${y.length} sentence(s), the words have ${w.length}: it must be the same sentences, written as they are said`);
      if (c.say === c.words) problems.push(`${s.id} Say line is the same as the words: leave it out`);
    }
    same(`${s.id} label`, c.label, s.label);
    same(`${s.id} screen`, c.screen, s.screen);
    if (c.touch?.kind === 'hover-inspect') {
      same(`${s.id} hover items`, c.touch.items.map((i) => i.md).join('\n'), s.bullets.join('\n'));
    }
    for (const [name, quote] of Object.entries(c.quotes ?? {})) {
      if (!s.screen?.includes(`"${quote}"`)) problems.push(`${s.id} quote "${name}" is not in the script's screen line, in quotation marks`);
    }
    if (c.touch?.kind === 'guess-reveal') {
      // the reveal is written in the shot's screen line, or it is the label of the shot it leads into
      const after = script.shots[script.shots.indexOf(s) + 1];
      if (!s.screen?.includes(c.touch.answerText) && !after?.label?.split(' · ').includes(c.touch.answerText))
        problems.push(`${s.id} reveal "${c.touch.answerText}" is not in the script's screen line, nor the next shot's label`);
    }
  }

  const words = contentShots.reduce((n, s) => n + s.words.split(/\s+/).filter(Boolean).length, 0);
  if (problems.length) {
    console.error(`✗ ${slug}: ${problems.length} difference(s) from ${file}`);
    for (const p of problems) console.error('  - ' + p);
  } else {
    console.log(`✓ ${slug}: ${contentShots.length} shots, ${words} words${says ? `, ${says} spoken form(s)` : ''}, all match ${file}`);
  }
  return problems.length;
}

const arg = process.argv[2];
const slugs = arg
  ? [arg]
  : readdirSync(join(root, 'topics')).filter((d) => existsSync(join(root, 'topics', d, 'content.ts')));
let failures = 0;
for (const slug of slugs) failures += await check(slug);
process.exit(failures ? 1 : 0);
