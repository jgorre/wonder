/**
 * cattle-drive: the topic's look in the house style (docs/art-direction.md, v1). Dusk oranges
 * and purples, and the topic's air: dust hanging in low sun, at low intensity.
 *
 * Chapter 1 is produced; Chapters 2 to 5 are still the animatic's placeholders, in the same
 * palette and air and with the same herd (herd.ts).
 */
import './look.css';
import { AIR, atmosphere, type AirMoment, type Atmosphere } from '../../src/engine/atmosphere';
import type { Frame } from '../../src/engine/canvas';
import type { Ctx } from '../../src/engine/draw';
import type { SceneContext } from '../../src/engine/types';
import { readTime, splitSentences } from '../../src/engine/util';
import { content } from './content';

export const C = {
  sun: '#FFB45E',
  amber: '#E8893A',
  rose: '#C8566A',
  violet: '#7A4FA0',
  dusk: '#3A1F4A',
  ground: '#1E1020',
  beast: '#B98E6C',
  beastDim: '#6E4E52',
  horn: '#F2DCC0',
  rider: '#FFE3B0',
  hot: '#FFF6E8',
  ink: '#FFF1E2',
  dim: '#A0808E',
  faint: '#4A3046',
  dust: '#E9B886',
  river: '#4A3324',
  water: '#7E6A8A',
  green: '#6F9A5A',
  night: '#070818',
  shadow: '#07030C',
};

/** The middle of the picture above the words. */
export const CX = 800;
export const CY = 320;

/** The topic's air. The light is a low sun; the dial defaults to low. */
export function air(seed: number, light: [number, number] = [1250, 300], reach = 900): Atmosphere {
  return atmosphere(AIR.cattle, { seed, light, reach, bloom: 0.3 });
}

/** How fast the air may change while the film runs (as the chip topic's: no pops across cuts). */
const AIR_RATE = 0.4;
let last = { film: -1, intensity: 0, glow: 0 };
export function airAt(f: Frame, intensity = 0.3, glow = 1): AirMoment {
  const dt = f.film - last.film;
  if (f.live && dt >= 0 && dt < 0.25) {
    const step = dt * AIR_RATE;
    intensity = last.intensity + Math.max(-step, Math.min(step, intensity - last.intensity));
    glow = last.glow + Math.max(-step, Math.min(step, glow - last.glow));
  }
  last = { film: f.film, intensity, glow };
  return { k: f.k, life: f.film, intensity, glow };
}

/** Paint a frame in the topic's air: the air behind, the shot's things, the air over them. */
export function framed(c: Ctx, f: Frame, a: Atmosphere, intensity: number, draw: () => void) {
  const at = airAt(f, intensity);
  a.behind(c, at);
  draw();
  a.over(c, at);
  a.grain(c, at);
}

const shotOf = (id: string) => content.chapters.flatMap((ch) => ch.shots).find((s) => s.id === id)!;

/**
 * When each sentence of a shot arrives: one reading-length after the last, plus room for the
 * motion that sentence sets off (`room[k]`, seconds after sentence k). Returns the cue times
 * and the shot's length; the painter places its motion by them.
 */
export function timesOf(id: string, room: Record<number, number> = {}, start = 0.4, tail = 1.2) {
  const sentences = splitSentences(shotOf(id).words);
  const at: number[] = [];
  let t = start;
  sentences.forEach((s, k) => {
    at.push(t);
    t += readTime(s) + (room[k] ?? 0);
  });
  return { at, end: (k: number) => at[k] + readTime(sentences[k]), seconds: t + tail };
}

/** A canvas shot: the house look, the painter, and the sentences at their times. */
export function shot(ctx: SceneContext, T: ReturnType<typeof timesOf>, painter: (c: Ctx, f: Frame) => void, opts: { cut?: boolean } = {}) {
  ctx.look('house');
  if (opts.cut) ctx.cut();
  ctx.paint(painter, { seconds: T.seconds, ambient: true });
  T.at.forEach((at, i) => ctx.cue(i, at));
}
