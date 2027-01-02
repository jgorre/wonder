/**
 * bank: what the produced film is drawn with (BIBLE, "The look"). A dark green night, and in it
 * a few simple things made of light. Each has a body you could pick up: a lit face, a bright top
 * edge, a glow in the air round it and a reflection in the floor under it.
 *
 * Two kinds of thing, and the difference between them is the film's whole point:
 *   solid light     cash, and whatever holds it: slabs with weight, hard edges, a reflection.
 *   a thread        a promise: a filament with no body at all, only light travelling along it.
 *
 * Words and symbols in the picture are the clean sans-serif; the subtitles keep their serif.
 * Everything is a pure function of the shot's clock (./clock.ts).
 */
import { atmosphere, type AirPreset } from '../../src/engine/atmosphere';
import type { Frame } from '../../src/engine/canvas';
import { cached, circle, clamp, hexMix, lerp, offscreen, rgba, rr, TAU, W, type Ctx } from '../../src/engine/draw';
import { glow, haze, put, SANS, shade, sprite } from '../../src/engine/house';
import type { Scene, SceneContext } from '../../src/engine/types';
import { noise, pace, running, type Pace } from './clock';
// (the film's palette for the words, the chrome and the kit; the storyboard's parts used to load it)
import './look.css';

export { cyc, env, noise, rise, stream, type Pace } from './clock';
export { clamp, glow, haze, lerp, shade, TAU, type Ctx };

/** The palette: one green, from the dark of the room to the white heart of a light. */
export const C = {
  night: '#020A07',
  night2: '#04130E',
  glass: '#0A261C',
  deep: '#0B5A40',
  jade: '#1FBF83',
  mint: '#7DF2BF',
  pale: '#D9FFED',
  white: '#FFFFFF',
  /**
   * The lightest a lit body gets, and the light of a large number: mint with a little more light
   * in it. Never white: a body has area, the bloom adds to it, and white over an area glares.
   */
  lit: '#A4F4D0',
  /** A number: pale, a step down from white, because its glow is added to it. */
  number: '#CBFCE4',
  /** Small words in the picture. */
  soft: '#9BDDBD',
};

/** The made-up example balance, the same all through (checks/onscreen-facts.md). */
export const BALANCE = 2000;

// ---------------------------------------------------------------- the room

const ROOM: AirPreset = {
  palette: { bg0: C.night, bg1: C.night2, tint: '#0D3B2B', orbs: [], line: C.mint, dust: '#BFFFE1' },
  haze: 0.7,
  lamp: 0.3,
  bokeh: 0,
  near: 0,
  flare: false,
  rings: false,
  ledger: 0,
  dust: 22,
  motes: 0,
};

export type Draw = (c: Ctx, t: number, P: Pace, f: Frame) => void;
export interface Room {
  /** Where the shot's light is: the air is lit from there. */
  light?: [number, number];
  /** Reshuffles the dust. */
  seed?: number;
  /** How far bright things bleed into the air. */
  bloom?: number;
  /** How long the shot lasts, for a shot with no words to take its time from (6.6). */
  seconds?: number;
}

/**
 * Bloom: what is bright in the picture bleeds into the air around it. The engine's own bloom
 * (atmosphere.ts) starts from a half-size copy of the whole picture, and two of those at once
 * (the old shot and the new, while one dissolves into the other) cost frames. This one starts
 * from a quarter-size copy and each shot keeps its own small copies.
 */
function bloomer() {
  const mips: HTMLCanvasElement[] = [];
  const LEVELS = 5;
  return (c: Ctx, strength: number) => {
    if (strength <= 0.003) return;
    const src = c.canvas;
    let prev: HTMLCanvasElement = src;
    for (let i = 0; i < LEVELS; i++) {
      const cv = (mips[i] ??= document.createElement('canvas'));
      const w = Math.max(1, Math.round(src.width / 2 ** (i + 2)));
      const h = Math.max(1, Math.round(src.height / 2 ** (i + 2)));
      if (cv.width !== w || cv.height !== h) {
        cv.width = w;
        cv.height = h;
      }
      const g = cv.getContext('2d')!;
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'copy';
      g.imageSmoothingQuality = 'high';
      g.drawImage(prev, 0, 0, w, h);
      if (i === 0) {
        // keep the light, drop the dark: the picture multiplied by itself, twice over
        g.globalCompositeOperation = 'multiply';
        g.drawImage(cv, 0, 0);
        g.drawImage(cv, 0, 0);
      }
      prev = cv;
    }
    // back up the chain, each level adding the wider one below it: a smooth, wide falloff
    for (let i = LEVELS - 2; i >= 1; i--) {
      const g = mips[i].getContext('2d')!;
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = 0.9;
      g.imageSmoothingQuality = 'high';
      g.drawImage(mips[i + 1], 0, 0, mips[i].width, mips[i].height);
    }
    // (screened, not added: in the dark air round a light it is the same glow, but it does not pile
    // up on a body that is already bright and turn it white, which glares)
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = 'screen';
    c.imageSmoothingQuality = 'high';
    c.globalAlpha = Math.min(1, strength);
    c.drawImage(mips[1], 0, 0, src.width, src.height);
    c.restore();
  };
}

/**
 * A produced shot. `draw` paints the frame at time t, between the room's air behind it and its
 * bloom in front. t runs on past the end of the shot for as long as the viewer waits.
 */
export const lit = (draw: Draw, room: Room = {}): Scene => litWith(() => draw, room);
/** The same, for a shot that sets something up first (a touch moment). */
export function litWith(make: (ctx: SceneContext) => Draw, room: Room = {}): Scene {
  return (ctx) => {
    ctx.look('house');
    const P = pace(ctx);
    const draw = make(ctx);
    const seconds = room.seconds ?? P.total + 1;
    const clock = running(seconds);
    const air = atmosphere(ROOM, { seed: room.seed ?? 5, light: room.light ?? [800, 300], intensity: 0.55, reach: 820, bloom: 0, grain: 0.035 });
    const bloom = bloomer();
    const strength = room.bloom ?? 0.4;
    ctx.ownLoop();
    ctx.paint(
      (c, f) => {
        const at = { k: f.k, life: f.film };
        air.behind(c, at);
        c.save();
        c.lineCap = 'round';
        c.lineJoin = 'round';
        draw(c, clock(f), P, f);
        c.restore();
        air.over(c, at);
        // (one bloom at a time: while the shot before dissolves away under this one, it still has
        // its own, so this one's comes up just after)
        const up = f.live ? clamp((f.life - 0.5) / 0.45) : 1;
        bloom(c, strength * up * up * (3 - 2 * up));
        air.grain(c, at);
      },
      { seconds, ambient: true },
    );
  };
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
export function about(c: Ctx, x: number, y: number, o: { dx?: number; dy?: number; turn?: number; s?: number; sx?: number }, draw: () => void) {
  c.save();
  c.translate(x + (o.dx ?? 0), y + (o.dy ?? 0));
  c.rotate(o.turn ?? 0);
  c.scale(Math.max((o.s ?? 1) * (o.sx ?? 1), 0.0001), Math.max(o.s ?? 1, 0.0001));
  c.translate(-x, -y);
  draw();
  c.restore();
}

/** The floor: the faintest sheen where the light meets it, so things have somewhere to stand. */
export function floor(c: Ctx, y: number, cx = 800, a = 1) {
  if (a <= 0.004) return;
  haze(c, cx, y + 44, 640, 62, C.deep, 0.3 * a);
  const g = c.createLinearGradient(cx - 700, 0, cx + 700, 0);
  g.addColorStop(0, rgba(C.mint, 0));
  g.addColorStop(0.5, rgba(C.mint, 0.13 * a));
  g.addColorStop(1, rgba(C.mint, 0));
  c.fillStyle = g;
  c.fillRect(cx - 700, y - 0.5, 1400, 1);
}

let glassy: HTMLCanvasElement | undefined;
/**
 * What stands on the floor is seen again in it, upside down and soon lost. `draw` paints the
 * things themselves on the context it is given; they are drawn once more, mirrored in the line y.
 */
export function mirror(c: Ctx, f: Frame, y: number, draw: (g: Ctx) => void, a = 0.3, depth = 150) {
  if (a <= 0.004) return;
  const cv = (glassy ??= document.createElement('canvas'));
  const w = Math.round(W * f.k);
  const h = Math.round(depth * f.k);
  if (cv.width !== w || cv.height !== h) {
    cv.width = w;
    cv.height = h;
  }
  const g = cv.getContext('2d')!;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';
  g.clearRect(0, 0, w, h);
  g.setTransform(f.k, 0, 0, -f.k, 0, y * f.k);
  g.lineCap = 'round';
  g.lineJoin = 'round';
  draw(g);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'destination-in';
  const lost = g.createLinearGradient(0, 0, 0, h);
  lost.addColorStop(0, `rgba(0,0,0,${a})`);
  lost.addColorStop(0.5, `rgba(0,0,0,${a * 0.3})`);
  lost.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = lost;
  g.fillRect(0, 0, w, h);
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.drawImage(cv, 0, y, W, depth);
  c.restore();
}

// ---------------------------------------------------------------- words and symbols

interface Type {
  a?: number;
  col?: string;
  align?: CanvasTextAlign;
  weight?: number;
  /** Letter-spacing, as a share of the size. */
  track?: number;
}
/** Words in the picture: the clean sans-serif. */
export function text(c: Ctx, str: string, x: number, y: number, size = 22, o: Type = {}) {
  if ((o.a ?? 1) <= 0.004) return;
  c.save();
  c.globalAlpha *= clamp(o.a ?? 1);
  c.font = `${o.weight ?? 500} ${size}px ${SANS}`;
  c.letterSpacing = `${(o.track ?? 0.01) * size}px`;
  c.textAlign = o.align ?? 'center';
  c.textBaseline = 'middle';
  c.fillStyle = o.col ?? C.pale;
  c.fillText(str, x, y);
  c.restore();
}
/** A small name for what is drawn. */
export const label = (c: Ctx, str: string, x: number, y: number, a = 1, o: Type & { size?: number } = {}) =>
  text(c, str, x, y, o.size ?? 21, { col: C.soft, track: 0.035, ...o, a });

/**
 * A number, each digit in a place of its own width, so it does not shiver as it counts. It is
 * light itself: a pale heart, and its glow in the air.
 */
export function figure(c: Ctx, str: string, x: number, y: number, size: number, o: { a?: number; col?: string; weight?: number; glow?: number } = {}) {
  const a = o.a ?? 1;
  if (a <= 0.004) return;
  c.save();
  c.globalAlpha *= clamp(a);
  c.font = `${o.weight ?? 560} ${size}px ${SANS}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const digit = c.measureText('0').width;
  const wide = [...str].map((ch) => (/\d/.test(ch) ? digit : c.measureText(ch).width));
  const all = wide.reduce((n, w) => n + w, 0);
  if (o.glow) haze(c, x, y, all * 0.8 + size * 0.5, size * 1.25, C.jade, 0.4 * o.glow);
  c.fillStyle = o.col ?? C.number;
  let at = x - all / 2;
  [...str].forEach((ch, i) => {
    c.fillText(ch, at + wide[i] / 2, y);
    at += wide[i];
  });
  c.restore();
}
/** A question mark of light that floats a little. (A large one has area, so it is mint and not pale.) */
export function ask(c: Ctx, x: number, y: number, size: number, t: number, a = 1) {
  if (a <= 0.004) return;
  const dy = Math.sin(t * 1.3 + x * 0.01) * size * 0.05;
  glow(c, x, y + dy, size * 0.95, C.jade, 0.32 * a);
  text(c, '?', x, y + dy, size, { a, weight: 520, col: hexMix(C.pale, C.mint, clamp((size - 70) / 110)) });
}

// ---------------------------------------------------------------- solid light

/** How a body's light falls across it, top to bottom, at a brightness 0 (unlit glass) to 1. */
const face = (c: Ctx, y: number, h: number, on: number) => {
  const g = c.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, hexMix('#1A4A39', C.lit, on));
  g.addColorStop(0.45, hexMix('#0F3327', '#62E0AA', on));
  g.addColorStop(1, hexMix('#081E17', '#25B37D', on));
  return g;
};

/**
 * A block of solid light: the thing everything with weight is built from. A lit face, a bright
 * top edge, and its glow in the air.
 */
export function slab(c: Ctx, x: number, y: number, w: number, h: number, o: { r?: number; a?: number; on?: number; air?: number } = {}) {
  const a = o.a ?? 1;
  if (a <= 0.004 || w <= 0.5 || h <= 0.5) return;
  const on = clamp(o.on ?? 1);
  const r = Math.min(o.r ?? 4, w / 2, h / 2);
  c.save();
  c.globalAlpha *= clamp(a);
  const air = (o.air ?? 1) * on;
  if (air > 0.01) {
    const pad = 22 + Math.min(w, h) * 0.8;
    haze(c, x + w / 2, y + h / 2, w / 2 + pad, h / 2 + pad, C.jade, 0.3 * air);
  }
  rr(c, x, y, w, h, r);
  c.fillStyle = face(c, y, h, on);
  c.fill();
  // the top edge catches the light
  c.fillStyle = rgba(C.white, lerp(0.16, 0.9, on));
  c.fillRect(x + r, y + 0.6, w - 2 * r, Math.min(1.6, h * 0.3));
  c.restore();
}

/** A pillar of light: round, so the light falls across it from one side. */
export function pillar(c: Ctx, x: number, y: number, w: number, h: number, o: { a?: number; on?: number } = {}) {
  const a = o.a ?? 1;
  if (a <= 0.004) return;
  const on = clamp(o.on ?? 1);
  c.save();
  c.globalAlpha *= clamp(a);
  haze(c, x + w / 2, y + h / 2, w * 1.7 + 20, h * 0.62, C.jade, 0.2 * on);
  const g = c.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, hexMix('#0F3327', '#3FCB95', on));
  g.addColorStop(0.3, hexMix('#1A4A39', C.lit, on));
  g.addColorStop(0.62, hexMix('#0F3327', '#62E0AA', on));
  g.addColorStop(1, hexMix('#081E17', '#178A60', on));
  c.fillStyle = g;
  rr(c, x, y, w, h, 2);
  c.fill();
  // lost a little towards the floor, as a standing light is
  const v = c.createLinearGradient(0, y, 0, y + h);
  v.addColorStop(0, rgba(C.night, 0));
  v.addColorStop(1, rgba(C.night, 0.38));
  c.fillStyle = v;
  c.fill();
  c.restore();
}

const NOTE: [number, number, number, number] = [-150, -100, 300, 200];
/** A banknote: a slab of solid light with a seal at its middle. The only money here that was ever printed. */
export function note(c: Ctx, f: { k: number }, x: number, y: number, w: number, o: { a?: number; turn?: number; sx?: number } = {}) {
  const a = o.a ?? 1;
  if (a <= 0.004 || w <= 0.5) return;
  // (painted once, 200 wide, at the sharpness the largest one on screen needs)
  const s = sprite('bank-note', Math.max(0.6, Math.min(2, f.k)), NOTE, (g) => {
    shade(g, 0, 12, 128, 72, C.night, 0.75);
    haze(g, 0, 0, 148, 96, C.jade, 0.42);
    rr(g, -100, -50, 200, 100, 9);
    g.fillStyle = face(g, -50, 100, 1);
    g.fill();
    // the seal, and the line of the print round it
    g.lineWidth = 2;
    g.strokeStyle = rgba(C.deep, 0.36);
    rr(g, -88, -38, 176, 76, 4);
    g.stroke();
    circle(g, 0, 0, 24);
    g.fillStyle = rgba(C.deep, 0.5);
    g.fill();
    g.strokeStyle = rgba(C.white, 0.55);
    g.lineWidth = 1.6;
    g.stroke();
    g.fillStyle = rgba(C.white, 0.92);
    g.fillRect(-91, -49.2, 182, 2);
  });
  c.save();
  c.globalAlpha *= clamp(a);
  c.translate(x, y);
  c.rotate(o.turn ?? 0);
  const k = w / 200;
  c.scale(k * (o.sx ?? 1), k);
  put(c, s);
  c.restore();
}

// ---------------------------------------------------------------- light with no body

export type Path = (u: number) => [number, number];
/** A curve from a to b, bent towards q. */
export const bend = (ax: number, ay: number, qx: number, qy: number, bx: number, by: number): Path => (u) => {
  const v = 1 - u;
  return [v * v * ax + 2 * v * u * qx + u * u * bx, v * v * ay + 2 * v * u * qy + u * u * by];
};

/**
 * A thread of light: a promise. It has no body, only a bright core and its glow, and light
 * travelling along it the way the promise points. `from`..`to` is how much of it is there.
 * `root` is for many threads that leave one place: each is faint there and comes up to its full
 * light that far along (0..1), so that where they all lie on top of each other they do not add up
 * to white.
 */
export function thread(
  c: Ctx,
  path: Path,
  t: number,
  o: { a?: number; from?: number; to?: number; flow?: number; beads?: number; fine?: number; lost?: boolean; root?: number; tone?: number; bead?: number } = {},
) {
  const a = o.a ?? 1;
  const from = clamp(o.from ?? 0);
  const to = clamp(o.to ?? 1);
  if (a <= 0.004 || to - from <= 0.002) return;
  const fine = o.fine ?? 1;
  // (a deeper thread, for a promise that is never money: stepped, so its glows are few sprites)
  const tone = Math.round(clamp(o.tone ?? 0) * 4) / 4;
  const N = 44;
  c.save();
  c.globalCompositeOperation = 'lighter';
  const pts: [number, number][] = [];
  for (let i = 0; i <= N; i++) pts.push(path(lerp(from, to, i / N)));
  // it is lost towards its far end when it leads off into the dark
  const at = (i: number) => (o.lost ? (1 - lerp(from, to, i / N)) ** 0.9 : 1);
  const [r0, r1] = o.root ? [path(0), path(o.root)] : [];
  for (const [lw, col, k] of [[11 * fine, hexMix(C.jade, C.deep, tone), 0.1], [4.4 * fine, hexMix(C.mint, C.jade, tone), 0.3], [1.5 * fine, hexMix(C.pale, C.mint, tone), 0.95]] as const) {
    c.lineWidth = lw;
    c.strokeStyle = col;
    if (r0 && r1) {
      const g = c.createLinearGradient(r0[0], r0[1], r1[0], r1[1]);
      g.addColorStop(0, rgba(col, 0.22));
      g.addColorStop(1, rgba(col, 1));
      c.strokeStyle = g;
    }
    if (!o.lost) {
      c.globalAlpha = clamp(a * k);
      c.beginPath();
      pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
      c.stroke();
    } else
      for (let i = 0; i < N; i += 2) {
        c.globalAlpha = clamp(a * k * at(i + 1));
        c.beginPath();
        c.moveTo(pts[i][0], pts[i][1]);
        c.lineTo(pts[i + 1][0], pts[i + 1][1]);
        c.lineTo(pts[Math.min(N, i + 2)][0], pts[Math.min(N, i + 2)][1]);
        c.stroke();
      }
  }
  c.restore();
  // the light travelling along it
  const beads = o.beads ?? 3;
  const flow = o.flow ?? 0.16;
  for (let n = 0; n < beads; n++) {
    const u = (((t * flow + n / beads) % 1) + 1) % 1;
    if (u < from || u > to) continue;
    const [x, y] = path(u);
    const edge = clamp((u - from) / 0.08) * clamp((to - u) / 0.08) * (o.lost ? (1 - u) ** 1.2 : 1);
    const size = fine * (o.bead ?? 1);
    glow(c, x, y, 26 * size, hexMix(C.mint, C.jade, tone * 0.6), 0.75 * a * edge);
    glow(c, x, y, 9 * size, hexMix(C.white, C.pale, tone), a * edge);
  }
}

/** A mote: one speck of light adrift. Call between `motes(c)` and `c.restore()`. */
export function mote(c: Ctx, x: number, y: number, r: number, a: number) {
  if (a <= 0.004) return;
  const dot = cached('bank-mote', () => {
    const [cv, g] = offscreen(48, 48);
    const grad = g.createRadialGradient(24, 24, 0, 24, 24, 24);
    for (const [stop, alpha, col] of [[0, 1, C.white], [0.12, 0.9, C.pale], [0.3, 0.42, C.mint], [0.6, 0.1, C.jade], [1, 0, C.jade]] as const) grad.addColorStop(stop, rgba(col, alpha));
    g.fillStyle = grad;
    g.fillRect(0, 0, 48, 48);
    return cv;
  });
  c.globalAlpha = Math.min(1, a);
  c.drawImage(dot, x - r, y - r, r * 2, r * 2);
}
/** Begin a cloud of motes: they add their light to whatever is behind them. */
export function motes(c: Ctx) {
  c.save();
  c.globalCompositeOperation = 'lighter';
}

// ---------------------------------------------------------------- the things

/** Your phone: a slab of dark glass, lit from within by the number in your app. */
export function phone(c: Ctx, cx: number, cy: number, h: number, o: { a?: number; wake?: number; amount?: number; shine?: number; bare?: boolean } = {}) {
  const a = o.a ?? 1;
  if (a <= 0.004) return;
  const wake = clamp(o.wake ?? 1);
  const w = h * 0.5;
  const r = h * 0.085;
  const [x, y] = [cx - w / 2, cy - h / 2];
  const ny = cy - h * 0.05;
  c.save();
  c.globalAlpha *= clamp(a);
  // its light in the air
  haze(c, cx, cy, w * 1.5, h * 0.82, C.jade, 0.2 * wake);
  // the slab has a thickness: its far edge, a little behind
  rr(c, x + 7, y + 5, w, h, r);
  c.fillStyle = '#03100C';
  c.fill();
  c.lineWidth = 1.4;
  c.strokeStyle = rgba(C.jade, 0.3);
  c.stroke();
  // the face: dark glass
  rr(c, x, y, w, h, r);
  const body = c.createLinearGradient(x, y, x + w * 0.5, y + h);
  body.addColorStop(0, '#0D3327');
  body.addColorStop(0.45, '#071E16');
  body.addColorStop(1, '#04120D');
  c.fillStyle = body;
  c.fill();
  // lit from within
  c.save();
  c.clip();
  haze(c, cx, ny, w * 0.95, h * 0.36, C.jade, (0.28 + 0.12 * (o.shine ?? 0)) * wake);
  c.restore();
  // its edge catches the light
  const rim = c.createLinearGradient(0, y, 0, y + h);
  rim.addColorStop(0, rgba(C.pale, lerp(0.5, 0.95, wake)));
  rim.addColorStop(0.5, rgba(C.mint, lerp(0.25, 0.55, wake)));
  rim.addColorStop(1, rgba(C.jade, 0.3));
  c.lineWidth = 2.2;
  c.strokeStyle = rim;
  c.stroke();
  rr(c, cx - w * 0.09, y + h * 0.045, w * 0.18, 5, 2.5);
  c.fillStyle = rgba(C.mint, 0.35);
  c.fill();
  // the app (`bare`: the shot writes its own)
  if (!o.bare) {
    label(c, 'your account', cx, cy - h * 0.2, lerp(0.35, 0.95, wake), { size: Math.max(14, h * 0.05) });
    figure(c, Math.round(o.amount ?? BALANCE).toLocaleString('en-US'), cx, ny, h * 0.14, { a: lerp(0.3, 1, wake), glow: wake * (0.65 + 0.35 * (o.shine ?? 0)) });
    for (let i = 0; i < 2; i++) {
      rr(c, cx - w * 0.3, cy + h * (0.16 + i * 0.075), w * (i ? 0.36 : 0.6), 6, 3);
      c.fillStyle = rgba(C.mint, 0.1 + 0.06 * wake);
      c.fill();
    }
  }
  c.restore();
}

/** Where the number sits on a phone drawn at (cx, cy, h). */
export const numberOn = (cy: number, h: number) => cy - h * 0.05;

/**
 * Your bank: a hall of pillars of light, between a step and a beam. `base` is the floor; it is
 * 0.8 w tall.
 */
export function bank(c: Ctx, cx: number, base: number, w: number, o: { a?: number; on?: number; weak?: number } = {}) {
  const a = o.a ?? 1;
  if (a <= 0.004) return;
  const on = o.on ?? 1;
  const h = w * 0.8;
  const top = base - h;
  c.save();
  c.globalAlpha *= clamp(a);
  haze(c, cx, base - h * 0.5, w * 0.95, h * 0.9, C.deep, 0.5 * on);
  // the pillars further in: thinner, dimmer
  for (let i = 0; i < 3; i++) pillar(c, cx - w * 0.24 + i * w * 0.24 - w * 0.022, top + h * 0.13, w * 0.044, h * 0.75, { on: on * 0.34 });
  // the four in front
  // (`weak`: one of them is not steady)
  for (let i = 0; i < 4; i++) pillar(c, cx - w * 0.36 + i * w * 0.24 - w * 0.04, top + h * 0.12, w * 0.08, h * 0.79, { on: i === 2 ? on * (1 - (o.weak ?? 0)) : on });
  // the beam they carry, and the step they stand on
  slab(c, cx - w * 0.46, top + h * 0.045, w * 0.92, h * 0.075, { r: 3, on, air: 0.6 });
  slab(c, cx - w * 0.5, top, w, h * 0.045, { r: 3, on, air: 0.4 });
  slab(c, cx - w * 0.46, base - h * 0.09, w * 0.92, h * 0.045, { r: 3, on, air: 0.5 });
  slab(c, cx - w * 0.5, base - h * 0.045, w, h * 0.045, { r: 3, on, air: 0.5 });
  c.restore();
}

/** A vault's door: a great ring of solid light round dark glass, and the wheel that turns it. */
export function vault(c: Ctx, cx: number, cy: number, R: number, turn: number, a = 1) {
  if (a <= 0.004) return;
  c.save();
  c.globalAlpha *= clamp(a);
  haze(c, cx, cy, R * 1.7, R * 1.7, C.deep, 0.6);
  haze(c, cx, cy, R * 1.25, R * 1.25, C.jade, 0.16);
  // the ring
  c.beginPath();
  c.arc(cx, cy, R, 0, TAU);
  c.arc(cx, cy, R * 0.8, 0, TAU, true);
  c.fillStyle = face(c, cy - R, R * 2, 1);
  c.fill('evenodd');
  c.lineWidth = 2;
  c.strokeStyle = rgba(C.white, 0.85);
  c.beginPath();
  c.arc(cx, cy, R - 1, TAU * 0.56, TAU * 0.94);
  c.stroke();
  // the door inside it: dark glass
  circle(c, cx, cy, R * 0.8);
  const g = c.createRadialGradient(cx - R * 0.25, cy - R * 0.3, 0, cx, cy, R * 0.8);
  g.addColorStop(0, '#0F3A2C');
  g.addColorStop(1, '#04140F');
  c.fillStyle = g;
  c.fill();
  c.lineWidth = 1.6;
  c.strokeStyle = rgba(C.mint, 0.3);
  circle(c, cx, cy, R * 0.62);
  c.stroke();
  // the wheel
  glow(c, cx, cy, R * 0.7, C.jade, 0.22);
  c.save();
  c.translate(cx, cy);
  c.rotate(turn);
  for (let i = 0; i < 3; i++) {
    c.rotate(TAU / 6);
    rr(c, -R * 0.4, -R * 0.028, R * 0.8, R * 0.056, R * 0.028);
    c.fillStyle = face(c, -R * 0.03, R * 0.06, 0.9);
    c.fill();
  }
  c.restore();
  c.lineWidth = R * 0.05;
  c.strokeStyle = C.mint;
  circle(c, cx, cy, R * 0.4);
  c.stroke();
  circle(c, cx, cy, R * 0.12);
  c.fillStyle = face(c, cy - R * 0.12, R * 0.24, 1);
  c.fill();
  c.restore();
}

// ---------------------------------------------------------------- all the money there is

/**
 * All the money in a country: a plane of dark glass lying in front of us, 100 columns across (so
 * each column is one percent) and a few rows deep. Money that is only a number is a tile of light
 * in the glass, with no body. Cash you can hold stands up out of it: a block of solid light.
 */
export const PLANE = { x: 300, w: 1000, cols: 100, rows: 12 };
/** How the plane is seen: where its near and far edges are, and how much narrower the far one looks. */
export interface View {
  near: number;
  far: number;
  pinch: number;
}
export const between = (a: View, b: View, k: number): View => ({ near: lerp(a.near, b.near, k), far: lerp(a.far, b.far, k), pinch: lerp(a.pinch, b.pinch, k) });
/** Where a point of the plane is on screen: u across (0..1), v into the distance (0..1), h above it. */
export function seen(view: View, u: number, v: number, h = 0): [number, number] {
  const s = 1 / (1 + v * (1 / view.pinch - 1));
  return [PLANE.x + PLANE.w / 2 + (u - 0.5) * PLANE.w * s, view.near - ((view.near - view.far) * (1 - s)) / (1 - view.pinch) - h * s];
}
/** The four corners of tile (i, j), near edge first. */
export function tileAt(view: View, i: number, j: number): number[] {
  const [u0, u1] = [(i + 0.16) / PLANE.cols, (i + 0.84) / PLANE.cols];
  const [v0, v1] = [(j + 0.1) / PLANE.rows, (j + 0.9) / PLANE.rows];
  return [...seen(view, u0, v0), ...seen(view, u1, v0), ...seen(view, u1, v1), ...seen(view, u0, v1)];
}
const quad = (p: Path2D | Ctx, q: number[], lift0 = 0, lift1 = 0) => {
  p.moveTo(q[0], q[1] - lift0);
  p.lineTo(q[2], q[3] - lift0);
  p.lineTo(q[4], q[5] - lift1);
  p.lineTo(q[6], q[7] - lift1);
  p.closePath();
};

/** The glass itself: a dark slab with a lit edge, and its light on the floor under it. */
export function glass(c: Ctx, view: View, a = 1) {
  if (a <= 0.004) return;
  const m = 0.014;
  const [ax, ay] = seen(view, -m, -0.05);
  const [bx, by] = seen(view, 1 + m, -0.05);
  const [cx, cy] = seen(view, 1 + m, 1.04);
  const [dx, dy] = seen(view, -m, 1.04);
  c.save();
  c.globalAlpha *= clamp(a);
  haze(c, 800, ay + 26, 640, 64, C.deep, 0.5);
  c.beginPath();
  c.moveTo(ax, ay);
  c.lineTo(bx, by);
  c.lineTo(cx, cy);
  c.lineTo(dx, dy);
  c.closePath();
  const g = c.createLinearGradient(0, cy, 0, ay);
  g.addColorStop(0, '#04130E');
  g.addColorStop(1, '#082A1F');
  c.fillStyle = g;
  c.fill();
  c.lineWidth = 1.2;
  c.strokeStyle = rgba(C.mint, 0.22);
  c.stroke();
  // its thickness: the near edge, catching the light
  const edge = c.createLinearGradient(ax, 0, bx, 0);
  edge.addColorStop(0, rgba(C.mint, 0.15));
  edge.addColorStop(0.5, rgba(C.pale, 0.7));
  edge.addColorStop(1, rgba(C.mint, 0.15));
  c.fillStyle = '#0B3527';
  c.fillRect(ax, ay, bx - ax, 7);
  c.fillStyle = edge;
  c.fillRect(ax, ay, bx - ax, 1.5);
  c.restore();
}

const SHADES = 9;
/**
 * The money on the glass. `on(i, j)` is how brightly tile (i, j) shines, 0..1; `tall(i)` is how
 * far column i stands up as cash, in stage units (0: it is only light).
 */
export function plane(c: Ctx, view: View, on: (i: number, j: number) => number, tall: (i: number) => number = () => 0) {
  const { cols, rows } = PLANE;
  const heights: number[] = [];
  let highest = 0;
  let standing = 0;
  for (let i = 0; i < cols; i++) {
    highest = Math.max(highest, (heights[i] = Math.max(0, tall(i))));
    standing += clamp(heights[i] / 20);
  }
  // (a guess can stand half the plane up, and that much lit area glares: the more of it stands,
  // the lower its light)
  const many = clamp((standing - 3) / 22);
  // light in the glass: tiles of the same brightness are filled together
  const flat = Array.from({ length: SHADES }, () => new Path2D());
  for (let i = 0; i < cols; i++) {
    if (heights[i] > 1.5) continue;
    for (let j = 0; j < rows; j++) {
      const b = Math.round(clamp(on(i, j)) * SHADES) - 1;
      if (b >= 0) quad(flat[b], tileAt(view, i, j));
    }
  }
  c.save();
  const base = c.globalAlpha;
  c.fillStyle = C.mint;
  flat.forEach((p, b) => {
    c.globalAlpha = base * ((b + 1) / SHADES) * 0.92;
    c.fill(p);
  });
  c.globalAlpha = base;
  // cash: blocks of solid light, the far rows first
  if (highest > 1.5)
    for (let j = rows - 1; j >= 0; j--) {
      const fronts = new Path2D();
      const tops = new Path2D();
      let y0 = 0;
      let s0 = 1;
      for (let i = 0; i < cols; i++) {
        const h = heights[i];
        if (h <= 1.5) continue;
        const q = tileAt(view, i, j);
        s0 = (q[2] - q[0]) / ((PLANE.w / cols) * 0.68);
        const s1 = (q[4] - q[6]) / ((PLANE.w / cols) * 0.68);
        y0 = q[1];
        fronts.rect(q[0], q[1] - h * s0, q[2] - q[0], h * s0);
        quad(tops, q, h * s0, h * s1);
      }
      const g = c.createLinearGradient(0, y0 - highest * s0, 0, y0);
      g.addColorStop(0, hexMix('#82E8BB', '#4FC897', many));
      g.addColorStop(0.5, hexMix('#3FCB95', '#2CA577', many));
      g.addColorStop(1, '#0F6E4E');
      c.fillStyle = g;
      c.fill(fronts);
      c.fillStyle = hexMix(j % 2 ? '#A0EFCB' : '#8DE4BC', j % 2 ? '#62CFA0' : '#58C395', many);
      c.fill(tops);
    }
  c.restore();
}

// ---------------------------------------------------------------- shared by the chapters after the first

/** The floor things stand on, in the shots that have one. */
export const FLOOR = 548;
/** How the glass of all the money is seen: further off (1.4, 1.5), and close (1.6, 1.7, 2.1). */
export const SMALL: View = { near: 262, far: 122, pinch: 0.86 };
export const LARGE: View = { near: 474, far: 232, pinch: 0.82 };
/** How tall cash stands, in each. */
export const TALL = { small: 44, large: 92 };
/** The middle of everything that is not cash. */
export const REST = PLANE.x + PLANE.w * 0.515;
/** The script's own example loan (checks/onscreen-facts.md). */
export const LOAN = '10,000';
export const soft = (v: number) => v * v * (3 - 2 * v);

/** Someone's account: a small phone, lit. `on` 0: its light is out. */
export function account(c: Ctx, x: number, y: number, s: number, a = 1, on = 1) {
  if (a <= 0.004) return;
  c.save();
  c.globalAlpha *= clamp(a);
  haze(c, x, y, 40 * s, 46 * s, C.jade, 0.34 * on);
  rr(c, x - 11 * s, y - 20 * s, 22 * s, 40 * s, 5 * s);
  c.fillStyle = '#082218';
  c.fill();
  c.lineWidth = Math.max(1.5, s * 1.1);
  c.strokeStyle = rgba(C.mint, lerp(0.3, 0.85, on));
  c.stroke();
  rr(c, x - 6 * s, y - 5 * s, 12 * s, 4 * s, 2 * s);
  c.fillStyle = hexMix('#1D5A44', C.white, on);
  c.fill();
  c.restore();
}

/** A plate of dark glass with a lit edge, for a few words that belong to a thing. */
export function plate(c: Ctx, x: number, y: number, w: number, h: number, o: { a?: number; edge?: number; r?: number } = {}) {
  fade(c, o.a ?? 1, () => {
    shade(c, x, y, w * 0.85, h, C.night, 0.8);
    rr(c, x - w / 2, y - h / 2, w, h, o.r ?? 16);
    c.fillStyle = '#06201A';
    c.fill();
    c.lineWidth = 1.8;
    c.strokeStyle = rgba(C.mint, o.edge ?? 0.6);
    c.stroke();
  });
}

/** A car of solid light, side on. `base` is the floor; `roll` is how far it has driven. */
export function car(c: Ctx, cx: number, base: number, w: number, roll: number, o: { a?: number; on?: number } = {}) {
  const a = o.a ?? 1;
  if (a <= 0.004) return;
  const on = clamp(o.on ?? 1);
  const r = w * 0.095;
  c.save();
  c.globalAlpha *= clamp(a);
  haze(c, cx, base - w * 0.2, w * 0.78, w * 0.4, C.jade, 0.26 * on);
  // the cabin, and its windows of dark glass
  const cabin = (k: number) => {
    const y0 = base - w * 0.25;
    const top = y0 - w * 0.2 * k;
    c.beginPath();
    c.moveTo(cx - w * (0.05 + 0.27 * k), y0);
    c.bezierCurveTo(cx - w * (0.05 + 0.2 * k), top + w * 0.02, cx - w * (0.05 + 0.15 * k), top, cx - w * (0.05 + 0.06 * k), top);
    c.lineTo(cx + w * (-0.05 + 0.16 * k), top);
    c.bezierCurveTo(cx + w * (-0.05 + 0.26 * k), top, cx + w * (-0.05 + 0.32 * k), top + w * 0.08, cx + w * (-0.05 + 0.4 * k), y0);
    c.closePath();
  };
  cabin(1);
  c.fillStyle = face(c, base - w * 0.45, w * 0.22, on * 0.72);
  c.fill();
  cabin(0.74);
  c.fillStyle = '#062019';
  c.fill();
  c.fillStyle = face(c, base - w * 0.45, w * 0.22, on * 0.72);
  c.fillRect(cx - w * 0.035, base - w * 0.42, w * 0.022, w * 0.17);
  // the body
  rr(c, cx - w / 2, base - w * 0.27, w, w * 0.17, w * 0.06);
  c.fillStyle = face(c, base - w * 0.27, w * 0.17, on);
  c.fill();
  c.fillStyle = rgba(C.white, lerp(0.16, 0.85, on));
  c.fillRect(cx - w * 0.44, base - w * 0.27 + 0.6, w * 0.88, 1.6);
  // the wheels
  for (const s of [-1, 1]) {
    const x = cx + s * w * 0.29;
    circle(c, x, base - r, r * 1.18);
    c.fillStyle = C.night;
    c.fill();
    circle(c, x, base - r, r);
    c.fillStyle = '#062019';
    c.fill();
    c.lineWidth = w * 0.014;
    c.strokeStyle = hexMix(C.deep, C.mint, on);
    c.stroke();
    c.lineWidth = w * 0.008;
    c.beginPath();
    for (let i = 0; i < 3; i++) {
      const turn = roll / r + (i * TAU) / 6;
      c.moveTo(x - Math.cos(turn) * r * 0.8, base - r - Math.sin(turn) * r * 0.8);
      c.lineTo(x + Math.cos(turn) * r * 0.8, base - r + Math.sin(turn) * r * 0.8);
    }
    c.stroke();
  }
  c.restore();
}

/** The interest the bank has kept: a few thin bars of light on its roof. `n` of them (the last may be part-way there). */
export function kept(c: Ctx, cx: number, roof: number, n: number, t: number, lift = 0) {
  if (n <= 0.01) return;
  haze(c, cx, roof - n * 3.2, 92, 26 + n * 4, C.jade, (0.24 + 0.2 * lift * (0.6 + 0.4 * Math.sin(t * 1.9))) * clamp(n));
  for (let k = 0; k < Math.ceil(n); k++) slab(c, cx - 46, roof - (k + 1) * 6.4, 92, 4.8, { r: 2, a: clamp(n - k), air: 0 });
}

/** Light with no body, standing as a bar: an amount to compare with another. `hot`: it is the part that matters. */
export function bar(c: Ctx, x: number, y: number, w: number, h: number, o: { a?: number; hot?: number } = {}) {
  const a = o.a ?? 1;
  if (a <= 0.004 || h <= 0.5) return;
  const hot = clamp(o.hot ?? 0.5);
  c.save();
  c.globalAlpha *= clamp(a);
  haze(c, x + w / 2, y + h / 2, w * 1.3, h / 2 + 34, C.jade, lerp(0.12, 0.4, hot));
  const g = c.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, hexMix('#2E9E76', C.lit, hot));
  g.addColorStop(1, hexMix('#17684C', '#3FCB95', hot));
  c.fillStyle = g;
  rr(c, x, y, w, h, 3);
  c.fill();
  c.restore();
}

/** A home of solid light, for a loan that takes decades: walls, a roof, a door of dark glass. `base` is the floor. */
export function house(c: Ctx, cx: number, base: number, w: number, o: { a?: number; on?: number } = {}) {
  const a = o.a ?? 1;
  if (a <= 0.004) return;
  const on = clamp(o.on ?? 1);
  const wall = w * 0.5;
  c.save();
  c.globalAlpha *= clamp(a);
  haze(c, cx, base - w * 0.42, w * 0.85, w * 0.7, C.jade, 0.28 * on);
  // the roof
  c.beginPath();
  c.moveTo(cx - w * 0.6, base - wall + 1);
  c.lineTo(cx, base - w * 0.94);
  c.lineTo(cx + w * 0.6, base - wall + 1);
  c.closePath();
  c.fillStyle = face(c, base - w * 0.94, w * 0.44, on * 0.72);
  c.fill();
  // the walls
  c.fillStyle = face(c, base - wall, wall, on);
  c.fillRect(cx - w * 0.46, base - wall, w * 0.92, wall);
  c.fillStyle = rgba(C.white, lerp(0.16, 0.8, on));
  c.fillRect(cx - w * 0.46, base - wall, w * 0.92, Math.max(1.2, w * 0.014));
  // the door
  c.fillStyle = '#062019';
  rr(c, cx - w * 0.09, base - wall * 0.62, w * 0.18, wall * 0.62 + 2, w * 0.02);
  c.fill();
  c.restore();
}

/** A ring of light with no body, widening: a tap, a call, a piece of news going round. */
export function ring(c: Ctx, x: number, y: number, r: number, a: number, lw = 2) {
  if (a <= 0.004 || r <= 0.5) return;
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha = clamp(a);
  c.strokeStyle = C.mint;
  c.lineWidth = lw;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.stroke();
  c.restore();
}

/** How long a comet is in the air before it lands. */
const FLIGHT = 1.5;
/**
 * A comet: light arriving from a long way off. A small bright head, and strung out behind it,
 * along the way it came, the light it sheds: a fine bright streak, a wider breath of dust, and
 * sparks that are left hanging in the air and go out. Its head flies `path` and reaches the end of
 * it at the moment `lands`, where it is taken in; the tail follows it in. Before and after, there
 * is nothing of it.
 */
export function comet(c: Ctx, path: Path, t: number, lands: number, a = 1) {
  const t0 = lands - FLIGHT;
  const p = (t - t0) / FLIGHT;
  if (a <= 0.004 || p <= 0 || p > 2.1) return;
  // where the head is along the path: it gathers a little speed; past 1 it is inside, and the tail is drawn in after it
  const u = p < 1 ? 0.5 * p + 0.5 * p * p : 1 + 2.6 * (p - 1);
  /** The moment the head passed the place v. */
  const passed = (v: number) => t0 + (Math.sqrt(0.25 + 2 * v) - 0.5) * FLIGHT;
  /** Which way it is flying at v. */
  const way = (v: number): [number, number] => {
    const [x0, y0] = path(v - 0.01);
    const [x1, y1] = path(v + 0.01);
    const d = Math.hypot(x1 - x0, y1 - y0) || 1;
    return [(x1 - x0) / d, (y1 - y0) / d];
  };
  const TAIL = 0.5;
  c.save();
  c.globalCompositeOperation = 'lighter';
  // the dust: a wide, faint breath, longer than the streak
  for (let i = 0; i < 34; i++) {
    const s = (i + 0.5) / 34;
    const v = u - s * TAIL * 1.3;
    if (v > 1) continue;
    const [x, y] = path(v);
    const r = lerp(22, 74, s ** 0.8);
    haze(c, x, y, r, r, s < 0.3 ? C.mint : C.jade, a * 0.12 * (1 - s) ** 1.6);
  }
  // the streak: bright at the head, drawn out to a point
  const from = Math.max(0, (u - 1) / TAIL);
  if (from < 1) {
    const N = 26;
    const at = (i: number) => lerp(from, 1, i / N);
    const pts = Array.from({ length: N + 1 }, (_, i) => path(u - at(i) * TAIL));
    const dirs = pts.map((_, i) => way(u - at(i) * TAIL));
    for (const [w, col, k] of [[11, C.jade, 0.4], [5.4, C.mint, 0.6], [2.2, C.pale, 0.95]] as const) {
      // (how it fades along its length is in the gradient, from the head to the point)
      const g = c.createLinearGradient(pts[0][0], pts[0][1], pts[N][0], pts[N][1]);
      for (let j = 0; j <= 8; j++) g.addColorStop(j / 8, rgba(col, (1 - lerp(from, 1, j / 8)) ** 1.5));
      c.beginPath();
      pts.forEach(([x, y], i) => {
        const h = w * (1 - at(i)) ** 0.9;
        const [px, py] = [x - dirs[i][1] * h, y + dirs[i][0] * h];
        if (i) c.lineTo(px, py);
        else c.moveTo(px, py);
      });
      for (let i = N; i >= 0; i--) {
        const h = w * (1 - at(i)) ** 0.9;
        c.lineTo(pts[i][0] + dirs[i][1] * h, pts[i][1] - dirs[i][0] * h);
      }
      c.closePath();
      c.globalAlpha = clamp(a * k);
      c.fillStyle = g;
      c.fill();
    }
  }
  // the sparks it sheds: each is left where it came off, drifts a little, and goes out
  for (let k = 0; k < 52; k++) {
    const n = (j: number) => noise(k * 11 + j);
    const v = 0.2 + (0.74 * (k + n(1))) / 52;
    const age = t - passed(v);
    const life = 0.4 + 0.8 * n(2);
    if (age < 0 || age >= life) continue;
    const e = age / life;
    const [x, y] = path(v);
    const [dx, dy] = way(v);
    const side = (n(3) - 0.5) * 2;
    const out = side * (5 + 44 * (1 - (1 - e) ** 2));
    const on = 30 * n(4) * (1 - (1 - e) ** 2);
    mote(c, x - dy * out + dx * on, y + dx * out + dy * on + 16 * e * e, (3.4 + 5.6 * n(5)) * (1 - 0.45 * e), a * (1 - e) ** 1.3 * (0.45 + 0.55 * n(6)));
  }
  c.restore();
  // the head
  const head = a * (p < 1 ? clamp(p / 0.06) : clamp(1 - ((p - 1) * FLIGHT) / 0.16));
  if (head > 0.004) {
    const [x, y] = path(Math.min(u, 1));
    glow(c, x, y, 210, C.jade, 0.4 * head);
    glow(c, x, y, 84, C.mint, 0.66 * head);
    motes(c);
    mote(c, x, y, 34, head);
    c.restore();
  }
}

/**
 * A promise made to everyone at once: a curtain of fine threads of light, standing behind what it
 * backs. It rises from the floor `base` to its rim `top`, and no higher: the rim is its limit.
 * `lit` 0: it waits; 1: it holds. `dash` 1: the rim is drawn as a limit, in marching dashes.
 * `open` 1: it has no rim, and its threads are lost upwards: no limit is shown.
 */
export function curtain(c: Ctx, x0: number, x1: number, top: number, base: number, t: number, o: { a?: number; lit?: number; dash?: number; open?: number } = {}) {
  const a = o.a ?? 1;
  if (a <= 0.004) return;
  const open = clamp(o.open ?? 0);
  const hot = clamp(o.lit ?? 0.5);
  const dash = clamp(o.dash ?? 0);
  const SHADES = 6;
  const STEP = 9;
  // (it is lost towards its ends, so it has no edge)
  const edge = (x: number) => soft(clamp((x - x0) / 190)) * soft(clamp((x1 - x) / 190));
  c.save();
  c.globalAlpha *= clamp(a);
  const base0 = c.globalAlpha;
  haze(c, (x0 + x1) / 2, lerp(top, base, 0.45), (x1 - x0) * 0.46, (base - top) * 0.95, C.deep, lerp(0.3, 0.6, hot));
  c.globalCompositeOperation = 'lighter';
  // the threads: each a little brighter or fainter than the next, and never quite still
  const fine = Array.from({ length: SHADES }, () => new Path2D());
  for (let i = 0, x = x0; x <= x1; x += STEP, i++) {
    const shimmer = 0.5 + 0.5 * Math.sin(i * 0.43 + t * 0.5) * Math.sin(i * 0.131 - t * 0.23 + 1);
    const k = edge(x) * lerp(0.22, 1, shimmer);
    const b = Math.round(k * SHADES) - 1;
    if (b < 0) continue;
    fine[b].moveTo(x, top + 1);
    fine[b].lineTo(x, base);
  }
  const fall = (col: string, k: number) => {
    const g = c.createLinearGradient(0, top, 0, base);
    g.addColorStop(0, rgba(col, k * (1 - open)));
    if (open > 0) g.addColorStop(0.45, rgba(col, k * lerp(0.63, 0.5, open)));
    g.addColorStop(0.7, rgba(col, k * 0.42));
    g.addColorStop(1, rgba(col, k * 0.12));
    return g;
  };
  for (const [lw, col, k] of [[STEP, C.jade, lerp(0.1, 0.2, hot)], [1.1, C.mint, lerp(0.3, 0.62, hot)]] as const) {
    c.lineWidth = lw;
    c.lineCap = 'butt';
    c.strokeStyle = fall(col, 1);
    fine.forEach((p, b) => {
      c.globalAlpha = base0 * k * ((b + 1) / SHADES);
      c.stroke(p);
    });
  }
  // the rim
  const along = (col: string) => {
    const g = c.createLinearGradient(x0, 0, x1, 0);
    for (const [stop, k] of [[0, 0], [0.14, 1], [0.86, 1], [1, 0]] as const) g.addColorStop(stop, rgba(col, k));
    return g;
  };
  const rim = (k: number) => {
    c.globalAlpha = base0 * k * (1 - open);
    c.beginPath();
    c.moveTo(x0, top);
    c.lineTo(x1, top);
    c.stroke();
  };
  c.lineCap = 'round';
  c.strokeStyle = along(C.jade);
  c.lineWidth = 8;
  rim(lerp(0.12, 0.24, hot));
  c.strokeStyle = along(C.pale);
  c.lineWidth = 1.8;
  rim(lerp(0.4, 0.9, hot) * (1 - dash));
  if (dash > 0.004) {
    c.setLineDash([14, 12]);
    c.lineDashOffset = -t * 10;
    c.lineWidth = 2.2;
    rim(0.95 * dash);
  }
  c.restore();
}
