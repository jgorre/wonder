/**
 * bank: the storyboard's parts. Rough, labelled 2D shapes, white on dark grey, drawn on a canvas
 * as a function of one clock that never stops: a shot's motion simply runs on while the viewer
 * waits on the arrow (BIBLE, "A shot never ends on a frozen frame").
 */
import './look.css';
import type { Frame } from '../../src/engine/canvas';
import { clamp, ease, lerp, rr, seg, TAU, type Ctx } from '../../src/engine/draw';
import type { Scene, SceneContext, ShotContent } from '../../src/engine/types';
import { splitSentences } from '../../src/engine/util';
import manifest from './voice/manifest.json';

export { clamp, lerp, seg, TAU, type Ctx };

export const BG = '#26272a';
export const WHITE = '#f2f2f2';
export const GREY = '#a6a6a6';
export const DIM = '#6a6a6a';
const FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

/** Made-up example amounts, the same all through (checks/onscreen-facts.md). */
export const BALANCE = 2000;
export const LOAN = '10,000';

// ---------------------------------------------------------------- the clock

const clips = (manifest as { shots: Record<string, { seconds: number }[]> }).shots;

export interface Pace {
  /** The moment the last sentence has been said. */
  total: number;
  /** A moment `f` of the way through sentence k (0: as it begins, 1: as it ends). */
  at(k: number, f?: number): number;
}

/** The shot's sentences, timed to the narrator's clips: one after another, with a breath between. */
function pace(ctx: SceneContext): Pace {
  const from: number[] = [];
  const to: number[] = [];
  let t = 0.5;
  splitSentences(ctx.shot.words).forEach((s, k) => {
    const seconds = clips[ctx.shot.id]?.[k]?.seconds ?? 0.4 + s.split(/\s+/).length / 2.6;
    ctx.cue(k, t);
    from.push(t);
    to.push(t + seconds);
    t += seconds + 0.45;
  });
  return {
    total: to[to.length - 1],
    at: (k, f = 0) => {
      if (k >= from.length) throw new Error(`${ctx.shot.id} has no sentence ${k + 1}`);
      return lerp(from[k], to[k], f);
    },
  };
}

export type Draw = (c: Ctx, t: number, P: Pace) => void;

/**
 * A shot. `draw` paints the whole frame at time t. t follows the shot's timeline to the end of
 * its motion, then runs on in real time for as long as the viewer waits.
 */
export const shot = (draw: Draw): Scene => shotWith(() => draw);
/** The same, for a shot that sets something up first (a touch moment, its labels). */
export function shotWith(make: (ctx: SceneContext) => Draw): Scene {
  return (ctx) => {
    const P = pace(ctx);
    const draw = make(ctx);
    const seconds = P.total + 1;
    let held = -1;
    const clock = (f: Frame) => {
      if (f.t < seconds - 0.001) {
        held = -1;
        return f.t;
      }
      if (!f.live) return seconds;
      if (held < 0 || held > f.life) held = f.life;
      return seconds + f.life - held;
    };
    ctx.ownLoop();
    ctx.paint(
      (c, f) => {
        c.save();
        c.fillStyle = BG;
        c.fillRect(0, 0, 1600, 900);
        c.lineCap = 'round';
        c.lineJoin = 'round';
        draw(c, clock(f), P);
        c.restore();
      },
      { seconds, ambient: true },
    );
  };
}

/** The parts of the shot's Label line. */
export const labels = (s: ShotContent): string[] => (s.label ? s.label.split(' · ') : []);

// ---------------------------------------------------------------- motion

/** 0 → 1 from a, over d seconds, eased. */
export const rise = (t: number, a: number, d = 0.7) => seg(t, a, a + d, ease.io);
/** Where t is in a cycle, 0..1. */
export const cyc = (t: number, period: number, off = 0) => (((t / period + off) % 1) + 1) % 1;
/** Soft in, soft out, across u 0..1. */
export const env = (u: number, edge = 0.14) => clamp(u / edge) * clamp((1 - u) / edge);
/**
 * Things that set off one after another, for ever: number k leaves at t0 + k * every and takes
 * `lasts` seconds. It starts from nothing and has no end, so it has no restart to see.
 */
export function stream(t: number, t0: number, every: number, lasts: number, each: (u: number, k: number) => void) {
  if (t < t0) return;
  for (let k = Math.max(0, Math.ceil((t - t0 - lasts) / every)); k <= Math.floor((t - t0) / every); k++) each(clamp((t - t0 - k * every) / lasts), k);
}
/** A fixed scatter: the same number for the same n, every time. */
export const noise = (n: number) => {
  let h = Math.imul(Math.round(n) ^ 0x9e3779b9, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

// ---------------------------------------------------------------- strokes and words

interface Style {
  a?: number;
  col?: string;
  lw?: number;
  dash?: number[];
  /** How far the dashes have marched. */
  off?: number;
  fill?: string;
  r?: number;
}

/** Draw at an opacity; nothing at all when it is invisible. */
export function fade(c: Ctx, a: number, draw: () => void) {
  if (a <= 0.004) return;
  c.save();
  c.globalAlpha *= clamp(a);
  draw();
  c.restore();
}
/** Draw moved, turned and scaled about a point. */
export function about(c: Ctx, x: number, y: number, o: { dx?: number; dy?: number; turn?: number; s?: number }, draw: () => void) {
  c.save();
  c.translate(x + (o.dx ?? 0), y + (o.dy ?? 0));
  c.rotate(o.turn ?? 0);
  c.scale(Math.max(o.s ?? 1, 0.0001), Math.max(o.s ?? 1, 0.0001));
  c.translate(-x, -y);
  draw();
  c.restore();
}
function ink(c: Ctx, s: Style) {
  c.globalAlpha *= clamp(s.a ?? 1);
  c.strokeStyle = s.col ?? WHITE;
  c.lineWidth = s.lw ?? 2.5;
  c.setLineDash(s.dash ?? []);
  c.lineDashOffset = -(s.off ?? 0);
}
export function line(c: Ctx, x0: number, y0: number, x1: number, y1: number, s: Style = {}) {
  c.save();
  ink(c, s);
  c.beginPath();
  c.moveTo(x0, y0);
  c.lineTo(x1, y1);
  c.stroke();
  c.restore();
}
/** A curve through a control point. */
export function curve(c: Ctx, x0: number, y0: number, qx: number, qy: number, x1: number, y1: number, s: Style = {}) {
  c.save();
  ink(c, s);
  c.beginPath();
  c.moveTo(x0, y0);
  c.quadraticCurveTo(qx, qy, x1, y1);
  c.stroke();
  c.restore();
}
export function box(c: Ctx, x: number, y: number, w: number, h: number, s: Style = {}) {
  if (w <= 0 || h <= 0) return;
  c.save();
  ink(c, s);
  rr(c, x, y, w, h, Math.min(s.r ?? 4, h / 2, w / 2));
  if (s.fill) {
    c.fillStyle = s.fill;
    c.fill();
  }
  if (s.lw !== 0) c.stroke();
  c.restore();
}
export function ring(c: Ctx, x: number, y: number, r: number, s: Style = {}) {
  c.save();
  ink(c, s);
  c.beginPath();
  c.arc(x, y, Math.max(0, r), 0, TAU);
  if (s.fill) {
    c.fillStyle = s.fill;
    c.fill();
  }
  if (s.lw !== 0) c.stroke();
  c.restore();
}
export function txt(c: Ctx, str: string, x: number, y: number, size = 24, o: { a?: number; col?: string; align?: CanvasTextAlign; weight?: number } = {}) {
  if ((o.a ?? 1) <= 0.004) return;
  c.save();
  c.globalAlpha *= clamp(o.a ?? 1);
  c.font = `${o.weight ?? 500} ${size}px ${FONT}`;
  c.textAlign = o.align ?? 'center';
  c.textBaseline = 'middle';
  c.fillStyle = o.col ?? WHITE;
  c.fillText(str, x, y);
  c.restore();
}
/** A question mark that floats a little. */
export const ask = (c: Ctx, x: number, y: number, size: number, t: number, a = 1) => txt(c, '?', x, y + Math.sin(t * 1.6) * size * 0.06, size, { a, weight: 600 });

// ---------------------------------------------------------------- money

/** New money: a block whose stripes never stop moving. */
export function hatch(c: Ctx, x: number, y: number, w: number, h: number, t: number, a = 1) {
  if (w <= 1 || h <= 1 || a <= 0.004) return;
  fade(c, a, () => {
    box(c, x, y, w, h, { fill: BG });
    c.save();
    rr(c, x, y, w, h, Math.min(4, h / 2));
    c.clip();
    c.strokeStyle = WHITE;
    c.globalAlpha *= 0.38;
    c.lineWidth = 4;
    const gap = 20;
    c.beginPath();
    for (let d = -h - gap + ((t * 14) % gap); d < w + gap; d += gap) {
      c.moveTo(x + d, y + h);
      c.lineTo(x + d + h, y);
    }
    c.stroke();
    c.restore();
    box(c, x, y, w, h);
  });
}
/** A label on a block, on a plate of its own so it can be read over stripes. */
export function plate(c: Ctx, str: string, x: number, y: number, size = 22, a = 1) {
  if (a <= 0.004) return;
  fade(c, a, () => {
    c.font = `500 ${size}px ${FONT}`;
    const w = c.measureText(str).width + 18;
    box(c, x - w / 2, y - size * 0.72, w, size * 1.44, { fill: BG, lw: 0, r: 6 });
    txt(c, str, x, y, size);
  });
}
/** A banknote: the only money here that was ever printed. */
export function note(c: Ctx, x: number, y: number, w = 54, o: { a?: number; turn?: number } = {}) {
  fade(c, o.a ?? 1, () =>
    about(c, x, y, { turn: o.turn }, () => {
      box(c, x - w / 2, y - w / 4, w, w / 2, { fill: BG, lw: 2 });
      ring(c, x, y, w * 0.12, { lw: 2 });
    }),
  );
}
/** A small solid tile of money, on its way somewhere. */
export const tile = (c: Ctx, x: number, y: number, s = 22, a = 1) => box(c, x - s / 2, y - s / 2, s, s, { fill: WHITE, lw: 0, a, r: 3 });

// ---------------------------------------------------------------- people and places

/** A person: a head and shoulders, no more. `y` is where they stand. */
export function person(c: Ctx, x: number, y: number, s = 60, o: { a?: number; lit?: number } = {}) {
  fade(c, o.a ?? 1, () => {
    const fill = (o.lit ?? 0) > 0.01;
    const body = () => {
      c.beginPath();
      c.arc(x, y - s * 0.78, s * 0.2, 0, TAU);
      c.moveTo(x - s * 0.36, y);
      c.bezierCurveTo(x - s * 0.36, y - s * 0.62, x + s * 0.36, y - s * 0.62, x + s * 0.36, y);
      c.closePath();
    };
    body();
    c.fillStyle = BG;
    c.fill();
    if (fill)
      fade(c, o.lit!, () => {
        body();
        c.fillStyle = WHITE;
        c.fill();
      });
    c.strokeStyle = WHITE;
    c.lineWidth = Math.max(1.6, s * 0.04);
    c.setLineDash([]);
    body();
    c.stroke();
  });
}
/** A bank: steps, columns, a roof. `base` is the ground; it stands 0.62 w tall. */
export function bank(c: Ctx, cx: number, base: number, w: number, o: { a?: number; dark?: number; name?: string } = {}) {
  fade(c, o.a ?? 1, () => {
    const col = (o.dark ?? 0) > 0.5 ? DIM : WHITE;
    const h = w * 0.62;
    box(c, cx - w / 2, base - h * 0.1, w, h * 0.1, { col, fill: BG });
    box(c, cx - w * 0.45, base - h * 0.68, w * 0.9, h * 0.58, { col, fill: BG });
    for (let i = 0; i < 4; i++) {
      const x = cx - w * 0.36 + i * w * 0.24;
      box(c, x - w * 0.03, base - h * 0.64, w * 0.06, h * 0.54, { col, lw: 2 });
    }
    c.save();
    c.beginPath();
    c.moveTo(cx - w / 2, base - h * 0.68);
    c.lineTo(cx, base - h);
    c.lineTo(cx + w / 2, base - h * 0.68);
    c.closePath();
    c.fillStyle = BG;
    c.fill();
    c.strokeStyle = col;
    c.lineWidth = 2.5;
    c.stroke();
    c.restore();
    if (o.name) txt(c, o.name, cx, base + 28, 22, { col: GREY });
  });
}
/** A car, side on. `roll` is how far it has driven. */
export function car(c: Ctx, cx: number, base: number, w: number, roll: number, a = 1) {
  fade(c, a, () => {
    const r = w * 0.095;
    box(c, cx - w * 0.28, base - w * 0.43, w * 0.52, w * 0.2, { fill: BG, lw: 3, r: 14 });
    line(c, cx - w * 0.02, base - w * 0.43, cx - w * 0.02, base - w * 0.25, { lw: 2 });
    box(c, cx - w / 2, base - w * 0.27, w, w * 0.18, { fill: BG, lw: 3, r: 12 });
    for (const s of [-1, 1]) {
      const x = cx + s * w * 0.29;
      ring(c, x, base - r, r, { fill: BG, lw: 3 });
      line(c, x - Math.cos(roll / r) * r, base - r - Math.sin(roll / r) * r, x + Math.cos(roll / r) * r, base - r + Math.sin(roll / r) * r, { lw: 2 });
    }
  });
}
/** A printing press: a box with two rollers turning. */
export function press(c: Ctx, cx: number, cy: number, t: number, a = 1) {
  fade(c, a, () => {
    box(c, cx - 60, cy - 40, 120, 80, { r: 8, fill: BG });
    for (const x of [cx - 25, cx + 25]) {
      ring(c, x, cy, 18);
      line(c, x, cy, x + Math.cos(t * 2) * 18, cy + Math.sin(t * 2) * 18);
    }
  });
}
/** The viewer's phone, with the number in the app. */
export function phone(c: Ctx, cx: number, cy: number, h: number, o: { amount?: number; a?: number; glow?: number; blank?: boolean } = {}) {
  fade(c, o.a ?? 1, () => {
    const w = h * 0.52;
    box(c, cx - w / 2, cy - h / 2, w, h, { r: h * 0.07, fill: BG, lw: 3 });
    line(c, cx - w * 0.1, cy - h * 0.44, cx + w * 0.1, cy - h * 0.44, { lw: 3, col: GREY });
    if (o.blank) return;
    txt(c, 'your account', cx, cy - h * 0.17, Math.max(13, h * 0.056), { col: GREY });
    txt(c, Math.round(o.amount ?? BALANCE).toLocaleString('en-US'), cx, cy - h * 0.04, h * 0.135, { weight: 650 });
    for (let i = 0; i < 3; i++) line(c, cx - w * 0.34, cy + h * (0.14 + i * 0.085), cx + w * (i === 1 ? 0.12 : 0.3), cy + h * (0.14 + i * 0.085), { lw: 2, col: DIM });
    if (o.glow) box(c, cx - w * 0.41, cy - h * 0.13, w * 0.82, h * 0.18, { a: o.glow, r: 10 });
  });
}
/** A safety net, slung between two points and swaying a little. Returns the height of its middle. */
export function net(c: Ctx, cx: number, y: number, half: number, t: number, o: { a?: number; sag?: number; depth?: number } = {}) {
  const sag = (o.sag ?? 46) + Math.sin(t * 1.3 + y) * 5;
  const depth = o.depth ?? 22;
  const on = (u: number) => y + 4 * u * (1 - u) * sag;
  fade(c, o.a ?? 1, () => {
    for (const d of [0, depth]) curve(c, cx - half, y + d, cx, y + d + sag * 2, cx + half, y + d, { lw: 2.2 });
    const n = Math.round(half / 14);
    c.save();
    c.strokeStyle = GREY;
    c.lineWidth = 1.4;
    c.beginPath();
    for (let i = 0; i < n; i++) {
      const x = (u: number) => cx - half + 2 * half * u;
      c.moveTo(x(i / n), on(i / n));
      c.lineTo(x((i + 1) / n), on((i + 1) / n) + depth);
      c.moveTo(x((i + 1) / n), on((i + 1) / n));
      c.lineTo(x(i / n), on(i / n) + depth);
    }
    c.stroke();
    c.restore();
    for (const s of [-1, 1]) line(c, cx + s * half, y - 14, cx + s * half, y + depth + 14, { lw: 3 });
  });
  return y + sag;
}

// ---------------------------------------------------------------- the two promises

/** Where the bank, your phone and you stand, in 1.3 and all through Chapter 2's one loan. */
export const BANK = { x: 330, base: 560, w: 400 };
export const APP = { x: 1180, y: 320, h: 480 };
export const YOU = { x: 1425, base: 560, s: 150 };
/** Where each promise comes to rest: the bank's in your app, yours at the bank. */
export const IN_APP = { x: APP.x, y: 335 };
export const AT_BANK = { x: BANK.x, y: 456 };

/** The bank's promise to you. `lit`: it is money, and it is the only thing here drawn solid. */
export function bankPromise(c: Ctx, x: number, y: number, lit: number, o: { a?: number; s?: number; text?: string } = {}) {
  const s = o.s ?? 1;
  const str = o.text ?? LOAN;
  fade(c, o.a ?? 1, () => {
    box(c, x - 105 * s, y - 42 * s, 210 * s, 84 * s, { fill: BG, lw: 3, r: 10 });
    box(c, x - 105 * s, y - 42 * s, 210 * s, 84 * s, { fill: WHITE, lw: 0, r: 10, a: lit });
    txt(c, str, x, y, 38 * s, { weight: 700, a: 1 - lit });
    txt(c, str, x, y, 38 * s, { weight: 700, a: lit, col: BG });
  });
}
/** Your promise to the bank: a signed paper. Dashed and grey, always; it is never money. */
export function yourPromise(c: Ctx, x: number, y: number, t: number, o: { a?: number; s?: number; text?: string } = {}) {
  const s = o.s ?? 1;
  fade(c, o.a ?? 1, () => {
    box(c, x - 105 * s, y - 48 * s, 210 * s, 96 * s, { fill: BG, col: GREY, dash: [10, 9], off: t * 14, r: 2 });
    txt(c, o.text ?? LOAN, x, y - 16 * s, 28 * s, { col: GREY });
    txt(c, 'to pay back', x, y + 14 * s, 19 * s, { col: GREY });
    line(c, x - 50 * s, y + 34 * s, x + 50 * s, y + 34 * s, { col: DIM, lw: 2 });
  });
}
/** An arrow along a curve, its dashes marching the way it points. */
export function arrow(c: Ctx, x0: number, y0: number, qx: number, qy: number, x1: number, y1: number, t: number, s: Style = {}) {
  curve(c, x0, y0, qx, qy, x1, y1, { dash: [12, 12], off: t * 26, lw: 3, ...s });
  const turn = Math.atan2(y1 - qy, x1 - qx);
  for (const d of [-0.5, 0.5]) line(c, x1, y1, x1 - Math.cos(turn + d) * 20, y1 - Math.sin(turn + d) * 20, { a: s.a, col: s.col, lw: 3 });
}

// ---------------------------------------------------------------- the ledger

export interface Block {
  h: number;
  kind?: 'plain' | 'solid' | 'new' | 'ghost';
  label?: string;
  a?: number;
}
export interface LedgerBox {
  x: number;
  y: number;
  w: number;
  h: number;
}
/**
 * The film's central picture: what a bank owns on the left, what it owes on the right, each a
 * stack of blocks on one base line. Returns where every block is.
 */
export function ledger(
  c: Ctx,
  t: number,
  o: { cx?: number; base?: number; col?: number; gap?: number; top?: number; own: Block[]; owe: Block[]; a?: number; size?: number; heads?: [number, number]; names?: [string, string] },
): { own: LedgerBox[]; owe: LedgerBox[] } {
  const { cx = 800, base = 570, col = 320, gap = 40, top = 130, size = 22 } = o;
  const place = (blocks: Block[], x: number) => {
    let y = base;
    return blocks.map((b) => ({ x, y: (y -= b.h), w: col, h: b.h }));
  };
  const out = { own: place(o.own, cx - gap / 2 - col), owe: place(o.owe, cx + gap / 2) };
  fade(c, o.a ?? 1, () => {
    const [ha, hb] = o.heads ?? [1, 1];
    const [na, nb] = o.names ?? ['what it owns', 'what it owes'];
    txt(c, na, cx - gap / 2 - col / 2, top, size + 4, { a: ha });
    txt(c, nb, cx + gap / 2 + col / 2, top, size + 4, { a: hb });
    line(c, cx, top - 20, cx, base, { col: GREY });
    line(c, cx - gap / 2 - col - 16, base + 3, cx + gap / 2 + col + 16, base + 3, { lw: 3 });
    const draw = (blocks: Block[], at: LedgerBox[]) =>
      blocks.forEach((b, i) => {
        const r = at[i];
        if (b.h < 1) return;
        const pad = 3;
        const [x, y, w, h] = [r.x, r.y + pad, r.w, r.h - pad * 2];
        if (h <= 1) return;
        fade(c, b.a ?? 1, () => {
          if (b.kind === 'new') hatch(c, x, y, w, h, t);
          else if (b.kind === 'ghost') box(c, x, y, w, h, { dash: [10, 10], off: t * 16, col: GREY });
          else box(c, x, y, w, h, b.kind === 'solid' ? { fill: WHITE } : { col: GREY });
          if (b.label && h > size * 1.2) {
            if (b.kind === 'new') plate(c, b.label, x + w / 2, y + h / 2, size);
            else txt(c, b.label, x + w / 2, y + h / 2, size, { col: b.kind === 'solid' ? BG : b.kind === 'ghost' ? WHITE : GREY, weight: b.kind === 'solid' ? 650 : 500 });
          }
        });
      });
    draw(o.own, out.own);
    draw(o.owe, out.owe);
  });
  return out;
}

// ---------------------------------------------------------------- all the money there is

/** All the money in a country, as a field of cells: 100 columns, so each column is one percent. */
export const FIELD = { x: 300, w: 1000, cols: 100, rows: 9 };
export function field(c: Ctx, y: number, h: number, light: (col: number, row: number) => number) {
  const pw = FIELD.w / FIELD.cols;
  const ph = h / FIELD.rows;
  c.save();
  const base = c.globalAlpha;
  c.fillStyle = WHITE;
  for (let i = 0; i < FIELD.cols; i++)
    for (let j = 0; j < FIELD.rows; j++) {
      const a = light(i, j);
      if (a <= 0.01) continue;
      c.globalAlpha = base * clamp(a);
      c.fillRect(FIELD.x + i * pw + 1.5, y + j * ph + 2, pw - 3, ph - 4);
    }
  c.restore();
}
