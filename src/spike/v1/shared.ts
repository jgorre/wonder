/**
 * What the v1 stills share across rounds: the palettes, the approved words, the caption
 * (serif on a soft scrim) and the small label.
 */
import { rgba, wrapLines, H, W, type Ctx } from '../canvas';
import type { Painter } from '../types';

export interface Still {
  id: string;
  name: string;
  /** One line under the picture on the comparison page. */
  note: string;
  paint: Painter;
}

export const SERIF = '"Newsreader Variable", "Iowan Old Style", Georgia, serif';
export const SANS = '"Instrument Sans Variable", "Helvetica Neue", Arial, sans-serif';

/** The chip topic: deep blue and violet. */
export const CHIP = {
  bg0: '#04051A',
  bg1: '#0A0B2C',
  tint: '#1A1658',
  body: '#1B1A4E',
  mid: '#2B2A7A',
  hi: '#4D48B8',
  line: '#7F7AE6',
  violet: '#9E7BFF',
  blue: '#5B7BFF',
  pale: '#B9CCFF',
  hot: '#F1F0FF',
  ink: '#F4F0FF',
  dim: '#8F8BD0',
};
/** The bank topic: warm gold and green. */
export const BANK = {
  bg0: '#030A07',
  bg1: '#07140E',
  tint: '#0E2F21',
  block: '#0F2B1F',
  blockHi: '#17402E',
  line: '#3E7F60',
  gold: '#F5B94A',
  amber: '#E99A2B',
  hot: '#FFE9B8',
  ink: '#FBF3E0',
  dim: '#A9A27C',
};

// Words. 2.4 and 6.3 are the approved sentences from topics/ai-chip/03-script.md, verbatim.
// The bank topic has no approved script yet: its line is a placeholder supplied with the brief.
export const WORDS_24 = 'A normal computer chip is like a few dozen geniuses: brilliant, but few. An AI chip is like an army of thousands of simple clerks, all working at once.';
export const WORDS_63 =
  'So the chip is placed right next to towers of memory: memory chips stacked on top of each other, like floors of a building. Three companies make nearly all of this kind of memory.';
export const WORDS_BANK = 'When a bank lends 10,000, it creates brand-new money: the same 10,000 appears on both sides of its books.';

/**
 * Break into the fewest lines that fit, trying every set of break points: the most even
 * lines win, with a strong preference for breaking where a sentence or clause ends.
 */
function balanced(c: Ctx, words: string, maxW: number): string[] {
  const n = wrapLines(c, words, maxW).length;
  const ws = words.split(' ');
  let best = wrapLines(c, words, maxW);
  let bestScore = Infinity;
  const walk = (from: number, lines: string[]) => {
    if (lines.length === n - 1) return score([...lines, ws.slice(from).join(' ')]);
    for (let to = from + 1; to < ws.length; to++) walk(to, [...lines, ws.slice(from, to).join(' ')]);
  };
  const score = (lines: string[]) => {
    const widths = lines.map((l) => c.measureText(l).width);
    if (Math.max(...widths) > maxW) return;
    let sc = Math.max(...widths) - Math.min(...widths);
    for (const l of lines.slice(0, -1)) if (/[.:,]$/.test(l)) sc -= /[.:]$/.test(l) ? 160 : 40;
    if (sc < bestScore) {
      bestScore = sc;
      best = lines;
    }
  };
  walk(0, []);
  return best;
}

/** Caption, treatment A: serif on a soft scrim of the frame's own dark. No card, no edge. */
export function caption(c: Ctx, words: string, dark: string, ink: string) {
  c.save();
  const gr = c.createLinearGradient(0, 560, 0, H);
  gr.addColorStop(0, rgba(dark, 0));
  gr.addColorStop(0.35, rgba(dark, 0.5));
  gr.addColorStop(0.7, rgba(dark, 0.86));
  gr.addColorStop(1, rgba(dark, 0.95));
  c.fillStyle = gr;
  c.fillRect(0, 560, W, H - 560);

  c.font = `420 38px ${SERIF}`;
  c.letterSpacing = '-0.2px';
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  const lines = balanced(c, words, 1240);
  const lh = 52;
  const y0 = 788 - ((lines.length - 1) * lh) / 2 + 12;
  c.fillStyle = ink;
  c.shadowColor = rgba(dark, 0.7);
  c.shadowBlur = 16;
  lines.forEach((line, i) => c.fillText(line, W / 2, y0 + i * lh));
  c.restore();
}

/** A short label: small capitals, widely spaced. */
export function tag(c: Ctx, str: string, x: number, y: number, color: string, a = 1, align: CanvasTextAlign = 'center') {
  c.save();
  c.globalAlpha *= a;
  c.font = `600 14px ${SANS}`;
  c.letterSpacing = '3.2px';
  c.textAlign = align;
  c.textBaseline = 'alphabetic';
  c.fillStyle = color;
  // (the tracking adds a trailing gap: nudge so the letters, not the gap, are centred)
  c.fillText(str.toUpperCase(), x + (align === 'center' ? 1.6 : align === 'right' ? 3.2 : 0), y);
  c.restore();
}

export type Pt = [number, number];
export function quad(c: Ctx, a: Pt, b: Pt, d: Pt, e: Pt, fill: string | CanvasGradient) {
  c.beginPath();
  c.moveTo(a[0], a[1]);
  c.lineTo(b[0], b[1]);
  c.lineTo(d[0], d[1]);
  c.lineTo(e[0], e[1]);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
}
