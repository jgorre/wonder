/**
 * Checks that a topic's content file says exactly what its approved script says.
 *
 *   npm run check:script            (all topics)
 *   npm run check:script ai-chip
 *
 * Parses topics/<slug>/03-script.md and compares, shot by shot: words, the optional Say line
 * (how the narrator says them), label, screen line, hover items, sources, and the last-checked
 * line. Exits non-zero on any difference.
 * This is the mechanical half of the bible's rule: on-screen text comes from the script.
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type { TopicContent } from '../src/engine/types';
import { splitSentences } from '../src/engine/util';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

interface ScriptShot {
  id: string;
  heading?: string;
  words?: string;
  say?: string;
  screen?: string;
  label?: string;
  bullets: string[];
}

function parseScript(md: string) {
  const shots: ScriptShot[] = [];
  const chapters: string[] = [];
  let cur: ScriptShot | null = null;
  let lastChecked: string | undefined;

  for (const raw of md.split('\n')) {
    const line = raw.trim();
    const chapter = line.match(/^## Chapter \d+: (.+)$/);
    if (chapter) {
      chapters.push(chapter[1]);
      cur = null;
      continue;
    }
    const head = line.match(/^\*\*(\d+\.\d+)(?:: (.+?))?\*\*/);
    if (head) {
      cur = { id: head[1], heading: head[2], bullets: [] };
      shots.push(cur);
      continue;
    }
    const checked = line.match(/^\*(Last checked: .+)\*$/);
    if (checked) {
      lastChecked = checked[1];
      continue;
    }
    if (!cur) continue;
    if (line.startsWith('Words: ')) cur.words = line.slice(7);
    else if (line.startsWith('Say: ')) cur.say = line.slice(5);
    else if (line.startsWith('Screen: ')) cur.screen = line.slice(8);
    else if (line.startsWith('Label: ')) cur.label = line.slice(7).replace(/^\*|\*$/g, '');
    else if (line.startsWith('- ')) cur.bullets.push(line.slice(2));
  }
  return { shots, chapters, lastChecked };
}

async function check(slug: string): Promise<number> {
  const dir = join(root, 'topics', slug);
  const script = parseScript(readFileSync(join(dir, '03-script.md'), 'utf8'));
  const mod = (await import(pathToFileURL(join(dir, 'content.ts')).href)) as { content: TopicContent };
  const content = mod.content;
  const problems: string[] = [];
  let says = 0;
  const same = (what: string, got: string | undefined, want: string | undefined) => {
    if ((got ?? '') !== (want ?? '')) problems.push(`${what}\n    content: ${got ?? '(none)'}\n    script:  ${want ?? '(none)'}`);
  };

  same('chapter titles', content.chapters.map((c) => c.title).join(' | '), script.chapters.join(' | '));
  same('last checked', content.lastChecked, script.lastChecked);

  const contentShots = content.chapters.flatMap((c) => c.shots);
  same('shot ids', contentShots.map((s) => s.id).join(' '), script.shots.map((s) => s.id).join(' '));

  for (const s of script.shots) {
    const c = contentShots.find((x) => x.id === s.id);
    if (!c) continue;
    if (c.sources) {
      same(`${s.id} heading`, c.heading, s.heading);
      same(`${s.id} sources`, c.sources.join('\n'), s.bullets.join('\n'));
      // Bible: sources are links. Every source line must carry one https URL.
      for (const line of c.sources) {
        if (!/\*\* \(https:\/\/[^\s)]+\)\. /.test(line)) problems.push(`${s.id} source has no link: ${line.slice(0, 60)}...`);
      }
      continue;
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
      if (!s.screen?.includes(c.touch.answerText)) problems.push(`${s.id} reveal "${c.touch.answerText}" is not in the script's screen line`);
    }
  }

  const words = contentShots.reduce((n, s) => n + s.words.split(/\s+/).filter(Boolean).length, 0);
  if (problems.length) {
    console.error(`✗ ${slug}: ${problems.length} difference(s) from 03-script.md`);
    for (const p of problems) console.error('  - ' + p);
  } else {
    console.log(`✓ ${slug}: ${contentShots.length} shots, ${words} words${says ? `, ${says} spoken form(s)` : ''}, all match 03-script.md`);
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
