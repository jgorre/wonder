/**
 * chip-v3 (copied from ai-chip): shared placeholder drawings. Things that appear in more than one shot (the
 * chip, the chat bubble, the stations, the wafer, the clerks, the zoom levels) are drawn
 * once here so shots that should match do match.
 *
 * Everything is animatic-rough on purpose. Real visuals come in production.
 */
import { gsap } from 'gsap';
import { circle, crect, ellipse, g, line, path, polygon, rect, tag, text } from '../../src/engine/svg';
import type { ZoomLevel } from '../../src/engine/kit';
import type { Timeline } from '../../src/engine/types';
import { content } from './content';

/** Centre of the safe area: where most things sit. */
export const CX = 800;
export const CY = 320;

/**
 * Fix the point an element scales or turns around. Always do this before the first tween:
 * if GSAP meets a new origin in the same tween as a new scale, the element ends up shifted.
 */
export const pivot = (els: gsap.TweenTarget, x: number, y: number) => gsap.set(els, { svgOrigin: `${x} ${y}` });

export const hide = (els: gsap.TweenTarget) => gsap.set(els, { autoAlpha: 0 });
export const show = (tl: Timeline, els: gsap.TweenTarget, at: number | string, duration = 0.5) =>
  tl.to(els, { autoAlpha: 1, duration }, at);
export const gone = (tl: Timeline, els: gsap.TweenTarget, at: number | string, duration = 0.4) =>
  tl.to(els, { autoAlpha: 0, duration }, at);

// ---------------------------------------------------------------- chat bubble

/**
 * The question and the answer in the chat, exactly as the script's 1.1 Screen line gives them.
 * v3 does not give the answer's words, so it types itself out as placeholder strokes: no text
 * goes on screen that the script does not hold.
 */
const QUOTES = content.chapters[0].shots[0].quotes!;
export const CHAT = {
  question: QUOTES.question,
  answer: QUOTES.answer ?? [7, 8, 5, 3, 6, 7, 4, 9, 2, 5, 6, 4, 8, 3, 6, 5, 7, 4, 6, 3, 8, 5].map((n) => '–'.repeat(n)).join(' '),
};

/** Break a string into lines no wider than `maxW`, measured with the real font. */
function wrapText(p: Element, str: string, maxW: number, fontSize: number): string[] {
  const probe = text(p, 0, 0, '', { 'font-size': fontSize });
  const width = (s: string) => {
    probe.textContent = s;
    return probe.getComputedTextLength() || s.length * fontSize * 0.5;
  };
  const lines: string[] = [];
  let cur = '';
  for (const word of str.split(' ')) {
    const next = cur ? `${cur} ${word}` : word;
    if (cur && width(next) > maxW) {
      lines.push(cur);
      cur = word;
    } else cur = next;
  }
  if (cur) lines.push(cur);
  probe.remove();
  return lines;
}

/**
 * The chat from 1.1 (and 6.5, 7.2): the viewer's question in a small bubble, the AI's
 * answer in a larger one below it. `cx, cy` is the middle of the pair. `type` adds the
 * answer typing itself out to a timeline and returns when it finishes.
 */
export function bubble(p: Element, cx: number, cy: number) {
  const el = g(p);
  const w = 640;
  const size = 26;
  const lineH = 38;
  const lines = wrapText(el, CHAT.answer, w - 84, size);
  const ah = lines.length * lineH + 50;
  const qw = 340;
  const qh = 62;
  const top = cy - (qh + 24 + ah) / 2;

  rect(el, cx + w / 2 - qw, top, qw, qh, { rx: 26, cls: 'solid accent' });
  text(el, cx + w / 2 - qw / 2, top + 40, CHAT.question, { 'font-size': size });

  const ay = top + qh + 24;
  rect(el, cx - w / 2, ay, w, ah, { rx: 28, cls: 'solid' });
  path(el, `M ${cx - w / 2 + 56} ${ay + ah - 1} l -18 34 l 58 -34`, { cls: 'solid' });
  const texts = lines.map((_, i) =>
    text(el, cx - w / 2 + 42, ay + 52 + i * lineH, '', { 'font-size': size, 'text-anchor': 'start' }),
  );

  const total = CHAT.answer.length;
  /** Show the first `n` characters of the answer. */
  const showChars = (n: number) => {
    let left = Math.round(n);
    texts.forEach((t, i) => {
      t.textContent = lines[i].slice(0, Math.max(0, left));
      left -= lines[i].length + 1;
    });
  };
  showChars(total);
  const type = (tl: Timeline, at: number, duration = total / 46) => {
    const typed = { n: 0 };
    showChars(0);
    tl.to(typed, { n: total, duration, ease: 'none', onUpdate: () => showChars(typed.n) }, at);
    return at + duration;
  };
  return { el, type };
}

// ---------------------------------------------------------------- the chip

/** The AI chip package, seen from above: a substrate with a lit die. */
export function chip(p: Element, cx: number, cy: number, size = 380) {
  const el = g(p);
  crect(el, cx, cy, size, size, { rx: size * 0.06, cls: 'solid' });
  const n = 9;
  for (let i = 0; i < n; i++) {
    const o = -size * 0.4 + (i * size * 0.8) / (n - 1);
    for (const [dx, dy] of [
      [o, -size * 0.45],
      [o, size * 0.45],
      [-size * 0.45, o],
      [size * 0.45, o],
    ]) {
      circle(el, cx + dx, cy + dy, size * 0.012, { cls: 'dimfill' });
    }
  }
  const die = crect(el, cx, cy, size * 0.62, size * 0.62, { rx: size * 0.02, cls: 'accent glow' });
  return { el, die, cx, cy, size, dieSize: size * 0.62 };
}

/** A grid of tiny cells inside the die: the "switches" that shimmer. */
export function dieCells(p: Element, cx: number, cy: number, dieSize: number, n = 12) {
  const cells: SVGRectElement[] = [];
  const cell = (dieSize * 0.9) / n;
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++)
      cells.push(
        rect(p, cx - dieSize * 0.45 + c * cell + 1, cy - dieSize * 0.45 + r * cell + 1, cell - 2, cell - 2, {
          cls: 'accentfill',
        }),
      );
  return cells;
}

// ---------------------------------------------------------------- stations

/** The five stations of the journey are chapters 2 to 6; their names are the script's (1.7). */
export const STATION_CHAPTERS = [1, 2, 3, 4, 5];
export const STATION_NAMES = ['design', 'sand', 'light', 'layers', 'memory'];
export const STATION_XS = [320, 560, 800, 1040, 1280];

const glyphs: ((p: Element) => void)[] = [
  // blueprint
  (p) => {
    crect(p, 0, 0, 46, 34, {});
    for (const y of [-8, 0, 8]) line(p, -16, y, 16, y, { cls: 'thin' });
  },
  // ingredients: a disc and a few grains
  (p) => {
    ellipse(p, 0, 6, 24, 8, {});
    for (const [x, y] of [[-12, -12], [0, -18], [10, -10], [-2, -6]]) circle(p, x, y, 2.5, { cls: 'soft' });
  },
  // machine: a box with a flash
  (p) => {
    crect(p, 0, 4, 48, 28, {});
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      line(p, Math.cos(a) * 4, 4 + Math.sin(a) * 4, Math.cos(a) * 11, 4 + Math.sin(a) * 11, { cls: 'thin' });
    }
  },
  // factory
  (p) => {
    path(p, 'M -24 18 V -4 L -10 -16 V -4 L 4 -16 V -4 L 18 -16 V 18 Z', {});
  },
  // chip beside a memory tower
  (p) => {
    crect(p, -8, 6, 24, 24, {});
    for (const y of [-12, -4, 4, 12]) crect(p, 18, y + 2, 14, 5, {});
  },
];

export interface Station {
  el: SVGGElement;
  ring: SVGCircleElement;
  title: SVGTextElement;
  x: number;
  y: number;
}

/** The chain of five stations (1.7, 7.1 to 7.4). */
export function stations(p: Element, y = 290, xs = STATION_XS, r = 52) {
  const chain = line(p, xs[0], y, xs[xs.length - 1], y, { cls: 'dimline' });
  const items: Station[] = xs.map((x, i) => {
    const el = g(p);
    const ring = circle(el, x, y, r, { cls: 'solid' });
    const glyph = g(el, { transform: `translate(${x} ${y})` });
    glyphs[i](glyph);
    const title = text(el, x, y + r + 40, STATION_NAMES[i], { 'font-size': 22 });
    return { el, ring, title, x, y };
  });
  return { chain, items };
}

// ---------------------------------------------------------------- wafer

export interface Die {
  el: SVGRectElement;
  x: number;
  y: number;
}

/** A wafer seen from above: a disc covered in a grid of chips. */
export function wafer(p: Element, cx: number, cy: number, r: number, dieSize: number) {
  const el = g(p);
  circle(el, cx, cy, r, { cls: 'solid' });
  const dies: Die[] = [];
  const pitch = dieSize + 3;
  const n = Math.floor(r / pitch);
  for (let j = -n; j <= n; j++)
    for (let i = -n; i <= n; i++) {
      const x = cx + i * pitch;
      const y = cy + j * pitch;
      // keep only chips whose corners are all on the disc
      if (Math.hypot(Math.abs(x - cx) + dieSize / 2, Math.abs(y - cy) + dieSize / 2) > r - 4) continue;
      dies.push({ el: crect(el, x, y, dieSize, dieSize, { cls: 'dimfill' }), x, y });
    }
  return { el, dies, cx, cy, r };
}

// ---------------------------------------------------------------- clerks

/** The army of clerks (2.4, 6.2, 6.3): a grid of tiny identical figures. */
export function clerkGrid(p: Element, x: number, y: number, cols: number, rows: number, pitch: number) {
  const el = g(p);
  const clerks: SVGRectElement[] = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      clerks.push(
        rect(el, x + c * pitch, y + r * pitch, pitch * 0.55, pitch * 0.7, { rx: pitch * 0.2, cls: 'soft' }),
      );
  return { el, clerks };
}

/** A very simple figure: head and body. People stay abstract (bible). */
export function figure(p: Element, x: number, y: number, s = 1) {
  const el = g(p);
  circle(el, x, y - 46 * s, 16 * s, { cls: 'solid' });
  path(el, `M ${x - 26 * s} ${y + 30 * s} v -34 a ${26 * s} ${26 * s} 0 0 1 ${52 * s} 0 v 34 z`, { cls: 'solid' });
  return el;
}

/** A stack of paper: thin sheets from the ground up. */
export function paperStack(p: Element, x: number, baseY: number, n: number, w = 70, gap = 7) {
  const sheets: SVGRectElement[] = [];
  for (let i = 0; i < n; i++) sheets.push(rect(p, x - w / 2, baseY - (i + 1) * gap, w, 4, { cls: 'ink' }));
  return sheets;
}

// ---------------------------------------------------------------- places

export function globe(p: Element, cx: number, cy: number, r: number) {
  const el = g(p);
  circle(el, cx, cy, r, { cls: 'solid' });
  for (const f of [0.35, 0.7]) {
    ellipse(el, cx, cy, r * f, r, { cls: 'dimline thin' });
    const ry = r * Math.sqrt(1 - f * f);
    line(el, cx - ry, cy - r * f, cx + ry, cy - r * f, { cls: 'dimline thin' });
    line(el, cx - ry, cy + r * f, cx + ry, cy + r * f, { cls: 'dimline thin' });
  }
  line(el, cx - r, cy, cx + r, cy, { cls: 'dimline thin' });
  line(el, cx, cy - r, cx, cy + r, { cls: 'dimline thin' });
  return el;
}

/** The vast, low building full of machines. Drawn in a full 1600x900 frame. */
export function building(p: Element) {
  const el = g(p);
  line(el, 120, 470, 1480, 470, { cls: 'dimline' });
  rect(el, 250, 300, 1100, 170, { cls: 'solid' });
  line(el, 250, 330, 1350, 330, { cls: 'dimline' });
  const windows: SVGRectElement[] = [];
  for (let i = 0; i < 20; i++) windows.push(rect(el, 290 + i * 52, 360, 30, 46, { cls: 'accentfill win' }));
  return { el, windows };
}

export function factory(p: Element, x: number, y: number, w = 360, h = 150) {
  const el = g(p);
  const teeth = 4;
  const tw = w / teeth;
  let d = `M ${x} ${y + h} V ${y + 40}`;
  for (let i = 0; i < teeth; i++) d += ` L ${x + (i + 0.6) * tw} ${y} V ${y + 40} H ${x + (i + 1) * tw}`;
  d += ` V ${y + h} Z`;
  const body = path(el, d, { cls: 'solid' });
  const windows: SVGRectElement[] = [];
  for (let i = 0; i < 6; i++) windows.push(rect(el, x + 26 + i * ((w - 52) / 6) + 6, y + 80, 30, 36, { cls: 'dimfill' }));
  return { el, body, windows, x, y, w, h };
}

/** The light machine, as a box of boxes. `cx, cy` is its centre. */
export function machine(p: Element, cx: number, cy: number, w = 520, h = 220) {
  const el = g(p);
  const x = cx - w / 2;
  const y = cy - h / 2;
  const body = rect(el, x, y, w, h, { rx: 10, cls: 'solid' });
  const laser = rect(el, x + 20, y + h * 0.45, w * 0.28, h * 0.42, { rx: 6 });
  const optics = rect(el, x + w * 0.38, y + 20, w * 0.36, h * 0.55, { rx: 6 });
  const stage = rect(el, x + w * 0.38, y + h * 0.72, w * 0.56, h * 0.18, { rx: 6 });
  return { el, body, laser, optics, stage, x, y, w, h, cx, cy };
}

// ---------------------------------------------------------------- zoom levels

/**
 * The scales between "one chip" and "the globe". 1.3 zooms in through some of them on its
 * own; 6.5 lets the viewer zoom back out. Each is drawn in a 1600x900 frame and says where
 * the next level in sits.
 */
export const levels: Record<string, ZoomLevel> = {
  globe: {
    name: 'globe',
    portal: { x: 930, y: 190, w: 100 },
    draw: (p) => {
      globe(p, CX, CY, 270);
      circle(p, 980, 218, 7, { cls: 'accentfill glow' });
      tag(p, CX, 630, 'globe');
    },
  },
  building: {
    name: 'building',
    portal: { x: 700, y: 344, w: 200 },
    draw: (p) => {
      building(p);
      tag(p, CX, 520, 'building');
    },
  },
  aisle: {
    name: 'aisle',
    portal: { x: 710, y: 270, w: 180 },
    draw: (p) => {
      line(p, 60, 540, 1540, 540, { cls: 'dimline' });
      for (let i = 0; i < 9; i++) {
        const x = 110 + i * 156;
        rect(p, x, 110, 132, 430, { cls: 'solid' });
        for (let s = 0; s < 9; s++) rect(p, x + 12, 126 + s * 45, 108, 32, { cls: 'dimline thin' });
        circle(p, x + 104, 142 + (i % 9) * 45, 4, { cls: 'accentfill' });
      }
      tag(p, CX, 590, 'aisle');
    },
  },
  rack: {
    name: 'rack',
    portal: { x: 700, y: 262, w: 200 },
    draw: (p) => {
      rect(p, 470, 30, 660, 590, { cls: 'solid' });
      for (let s = 0; s < 7; s++) {
        const y = 48 + s * 80;
        rect(p, 492, y, 616, 64, { rx: 4 });
        for (let k = 0; k < 4; k++) circle(p, 520 + k * 26, y + 32, 6, { cls: k === s % 4 ? 'accentfill' : 'dimfill' });
        for (let k = 0; k < 10; k++) line(p, 680 + k * 40, y + 14, 680 + k * 40, y + 50, { cls: 'dimline thin' });
      }
      tag(p, 300, CY, 'rack');
    },
  },
  computer: {
    name: 'computer',
    portal: { x: 600, y: 200, w: 420 },
    draw: (p) => {
      rect(p, 180, 60, 1240, 540, { rx: 10, cls: 'solid' });
      for (let i = 0; i < 5; i++) {
        circle(p, 270, 120 + i * 105, 42, {});
        circle(p, 270, 120 + i * 105, 8, { cls: 'dimfill' });
      }
      rect(p, 600, 200, 420, 236, { rx: 6 });
      rect(p, 380, 100, 180, 440, { rx: 6, cls: 'dimline' });
      rect(p, 1070, 100, 300, 190, { rx: 6, cls: 'dimline' });
      rect(p, 1070, 330, 300, 210, { rx: 6, cls: 'dimline' });
      tag(p, CX, 580, 'computer');
    },
  },
  board: {
    name: 'board',
    portal: { x: 640, y: 230, w: 320 },
    draw: (p) => {
      rect(p, 150, 50, 1300, 560, { rx: 12, cls: 'solid' });
      for (let i = 0; i < 8; i++) {
        rect(p, 240 + i * 46, 110, 30, 110, { cls: 'dimline' });
        rect(p, 1010 + i * 46, 420, 30, 110, { cls: 'dimline' });
        circle(p, 250 + i * 50, 500, 14, { cls: 'dimline' });
        line(p, 640 + i * 40, 410, 640 + i * 40, 560, { cls: 'faint' });
        line(p, 640 + i * 40, 80, 640 + i * 40, 230, { cls: 'faint' });
      }
      crect(p, CX, CY, 320, 180, { rx: 8 });
      crect(p, CX, CY, 150, 110, { cls: 'accent' });
      tag(p, 330, 290, 'server board');
    },
  },
  package: {
    name: 'chip',
    draw: (p) => {
      chip(p, CX, CY, 380);
      tag(p, CX, 580, 'one chip');
    },
  },
};

// ---------------------------------------------------------------- rough maps

/** Very rough continents in a 1000x500 box. Placeholder for "a world map". */
export const CONTINENTS: [number, number][][] = [
  [[60, 90], [150, 60], [260, 70], [300, 110], [270, 160], [230, 190], [210, 240], [170, 230], [150, 180], [100, 150]],
  [[230, 260], [290, 270], [320, 320], [300, 400], [270, 450], [250, 400], [235, 330]],
  [[450, 90], [520, 70], [560, 100], [540, 140], [500, 150], [460, 140]],
  [[450, 170], [540, 165], [580, 230], [560, 320], [520, 380], [490, 330], [460, 260], [440, 210]],
  [[570, 70], [700, 50], [840, 60], [900, 110], [860, 170], [800, 200], [760, 240], [700, 210], [640, 200], [590, 150]],
  [[800, 330], [870, 320], [900, 360], [860, 400], [810, 380]],
];

/** Very rough outline of Germany in a 300x400 box. Placeholder for "a map of Germany". */
export const GERMANY: [number, number][] = [
  [110, 20], [150, 8], [165, 40], [215, 30], [250, 60], [262, 120], [280, 170], [262, 200], [282, 250],
  [240, 290], [262, 340], [215, 372], [150, 388], [95, 378], [70, 392], [50, 340], [28, 290], [22, 230],
  [10, 180], [32, 120], [42, 70], [80, 60],
];

export const mapPolygon = (p: Element, pts: [number, number][], ox: number, oy: number, s: number, cls = 'solid') =>
  polygon(p, pts.map(([x, y]) => [ox + x * s, oy + y * s] as [number, number]), { cls });
