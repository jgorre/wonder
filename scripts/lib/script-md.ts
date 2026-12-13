/**
 * Reads a topic's approved script (topics/<slug>/03-script.md, or the file SCRIPT_FILES names)
 * into plain data.
 *
 * The format (process/brief-script.md):
 *   ## Chapter 2: Printed with light        a chapter
 *   ## Interlude: The surface               an interlude: a short chapter between two others,
 *                                           with its own scene ids (I.1, I.2) and no number
 *   **2.1**                                 a shot (any id of the form <letters or digits>.<n>)
 *   Words: / Say: / Screen: / Label:        its lines
 *   - ...                                   a bullet (hover items, or a source)
 *   ## Go deeper                            the curated sources: its bullets belong to the
 *                                           topic's last shot, the ending card
 * The pilot's older form, a shot headed **7.5: Go deeper** with its sources as bullets, still reads.
 */
/**
 * Topics whose script is not topics/<slug>/03-script.md: a build of another topic's newer
 * draft (chip-v3 plays topics/chip/03-script-v3.md). Paths from the repository root.
 */
export const SCRIPT_FILES: Record<string, string> = { 'chip-v3': 'topics/chip/03-script-v3.md' };

/** The script a topic is checked against, from the repository root. */
export const scriptFile = (slug: string) => SCRIPT_FILES[slug] ?? `topics/${slug}/03-script.md`;

export interface ScriptShot {
  id: string;
  heading?: string;
  words?: string;
  say?: string;
  screen?: string;
  label?: string;
  bullets: string[];
}

export interface ScriptChapter {
  title: string;
  interlude: boolean;
}

export interface Script {
  shots: ScriptShot[];
  chapters: ScriptChapter[];
  /** The `*Last checked: ...*` line, if the script has one. */
  lastChecked?: string;
}

export function parseScript(md: string): Script {
  const shots: ScriptShot[] = [];
  const chapters: ScriptChapter[] = [];
  let cur: ScriptShot | null = null;
  let lastChecked: string | undefined;

  for (const raw of md.split('\n')) {
    const line = raw.trim();
    const chapter = line.match(/^## Chapter \d+: (.+)$/);
    const interlude = line.match(/^## Interlude: (.+)$/);
    if (chapter || interlude) {
      chapters.push({ title: (chapter ?? interlude)![1], interlude: !!interlude });
      cur = null;
      continue;
    }
    if (/^## Go deeper\s*$/.test(line)) {
      // the sources section: its bullets are the ending card's (the last shot so far)
      cur = shots[shots.length - 1] ?? null;
      if (cur) cur.heading = 'Go deeper';
      continue;
    }
    if (/^## /.test(line)) {
      cur = null;
      continue;
    }
    const head = line.match(/^\*\*([A-Za-z0-9]+\.\d+)(?:: (.+?))?\*\*/);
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

/** How a chapter is written in the script's heading: "Interlude: The surface", or just its title. */
export const chapterHeading = (c: { title: string; interlude?: boolean }) => (c.interlude ? `Interlude: ${c.title}` : c.title);
