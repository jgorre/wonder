export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Where v sits between a and b, clamped to 0..1. */
export const unlerp = (a: number, b: number, v: number) => clamp((v - a) / (b - a));

/** Small seeded PRNG (mulberry32). Scenes use it so every render is identical. */
export function prng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * A copy of `items` in a shuffled order that is the same on every render. Use it instead
 * of GSAP's `from: 'random'`, which reshuffles each time a shot is rebuilt and so breaks
 * the rule that a shot looks the same at the same moment, every time.
 */
export function shuffled<T>(items: ArrayLike<T>, rand: () => number): T[] {
  const out = Array.from(items);
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Split words into sentences for timed reveal. Joining the result with single spaces
 * gives back the original text, so the script's words are never altered.
 */
export function splitSentences(words: string): string[] {
  return words
    .trim()
    // (the full stop of "St." in a name, as in "St. Helens", does not end a sentence)
    .split(/(?<=[.?!])(?<!\bSt\.)\s+/)
    .filter((s) => s.length > 0);
}

/**
 * What the narrator says for a shot, a sentence at a time: its words exactly, or the spoken
 * form the script gives in a `Say:` line (the same sentences, written the way they are said).
 */
export function spoken(shot: { words: string; say?: string }): string[] {
  return splitSentences(shot.say ?? shot.words);
}

/**
 * A `Say:` line may direct the narrator with audio tags in square brackets ([curious],
 * [short pause]). A narrator that understands them is given them; for one that does not,
 * and for anything compared with what was heard, this takes them out.
 */
export const AUDIO_TAG = /\[[^\]\n]+\]/g;
export function stripTags(text: string): string {
  return text.replace(AUDIO_TAG, ' ').replace(/\s+/g, ' ').replace(/\s+([.,;:?!])/g, '$1').trim();
}

const wordCount = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

/** Seconds a viewer needs for a piece of text: about 215 words a minute plus a beat. */
export function readTime(text: string): number {
  return 0.6 + 0.28 * wordCount(text);
}

/**
 * What each chapter is called in the chrome: "Chapter 3", or "Interlude" for an interlude.
 * Interludes have no number, so the chapters after one keep the numbers the script gives them.
 */
export function chapterNames(chapters: { interlude?: boolean }[]): string[] {
  let n = 0;
  return chapters.map((c) => (c.interlude ? 'Interlude' : `Chapter ${++n}`));
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Markdown-lite to HTML: **bold** and *italic* only. Enough for script lines. */
export function mdLite(md: string): string {
  return escapeHtml(md)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>');
}

/** 336000000000 -> "336,000,000,000" */
export const withCommas = (n: number) => Math.round(n).toLocaleString('en-US');

/** 32000000 -> "32 million". Two significant figures; used for slider readouts. */
export function bigNumberWords(n: number): string {
  const units: [number, string][] = [
    [1e12, 'trillion'],
    [1e9, 'billion'],
    [1e6, 'million'],
    [1e3, 'thousand'],
  ];
  for (const [size, name] of units) {
    if (n >= size * 0.9995) {
      const v = n / size;
      const rounded = v >= 100 ? Math.round(v / 10) * 10 : v >= 10 ? Math.round(v) : Math.round(v * 10) / 10;
      return `${rounded} ${name}`;
    }
  }
  return String(Math.round(n));
}

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  cls?: string,
  parent?: Element | null,
  text?: string,
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  if (parent) parent.appendChild(e);
  return e;
}
