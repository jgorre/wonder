/**
 * 5.3 and 5.4: the layers.
 * 5.3  That was one layer. Now all of them: the chip from the side, like a city. Switches at
 *      street level, wires stacked above. The finest few glow violet; the rest, plain blue.
 * 5.4  The viewer builds it: the first layer step by step, then the rest, layer on layer,
 *      while the weeks go by.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { clamp, ease, lerp, hexMix, seg, type Ctx } from '../../../../src/engine/draw';
import { tag } from '../../../../src/engine/house';
import { CHIP, CX } from '../../look';
import { figures, hairline, plan, serif, size, stage, stroke } from '../kit';
import { city, CITY, CITY_TOP, layerDemo, LAYERS, STEPS } from './parts';

export const T53 = plan('5.3', { lead: 0.4, tail: 1.9 });
export const T54 = plan('5.4', { lead: 0.4, tail: 0.8 });

/** A bracket down the right of the city, from y0 to y1, with its label. */
function bracket(c: Ctx, y0: number, y1: number, str: string, color: string, a: number, fs: number) {
  if (a <= 0.003) return;
  const x = CITY.x1 + 22;
  hairline(c, 0.8 * a, 1.4, color);
  stroke(c, x, y0, x + 10, y0);
  stroke(c, x + 10, y0, x + 10, y1);
  stroke(c, x + 10, y1, x, y1);
  tag(c, str, x + 24, (y0 + y1) / 2 + 5, color, 0.9 * a, 'left', fs);
}

export function paint53(c: Ctx, f: Frame) {
  const { t } = f;
  const [, S2, S3, S4] = T53.cues;
  const shown = seg(t, 0.1, 0.9, ease.out);
  // one layer; then dozens
  const built = 1 + (CITY.n - 1) * seg(t, S2 + 2.6, S2 + 7.0, ease.io);
  const euv = seg(t, S3 + 0.3, S3 + 1.3, ease.io);
  const rest = seg(t, S4 + 0.2, S4 + 1.1, ease.io);
  const fs = size(f, 14, 10.5);

  stage(c, f, { glow: 0.55 }, () => {
    city(c, { built, euv, rest, a: shown });
    const one = seg(t, 0.5, 1.0) * (1 - seg(t, S2 + 0.2, S2 + 0.8));
    tag(c, 'one layer', CITY.x0 - 22, LAYERS[0].y + 9, CHIP.pale, 0.85 * one, 'right', fs);
    const street = seg(t, S2 + 1.2, S2 + 1.7) * (1 - 0.4 * euv);
    tag(c, 'switches', CITY.x0 - 40, CITY.base - 1, CHIP.pale, 0.85 * street, 'right', fs);
    const wires = seg(t, S2 + 3.4, S2 + 3.9) * (1 - 0.4 * euv);
    tag(c, 'wires', CITY.x0 - 40, (CITY_TOP + LAYERS[0].y) / 2 + 5, CHIP.pale, 0.85 * wires, 'right', fs);
    bracket(c, CITY.base, LAYERS[CITY.euv - 1].y - 2, 'extreme ultraviolet', hexMix(CHIP.pale, '#C9A8FF', 1), euv, fs);
    bracket(c, LAYERS[CITY.euv].y + LAYERS[CITY.euv].h, CITY_TOP, 'longer waves', CHIP.pale, rest, fs);
  });
}

export interface BuildState {
  p: number;
  shown: number;
  film: number;
}
export const buildState = (): BuildState => ({ p: 0, shown: 0, film: -1 });
/** How much of the drag the first layer takes, so its five steps can be read. */
const FIRST = 0.34;
const WEEKS = 13;

export function paint54(c: Ctx, f: Frame, s: BuildState) {
  const dt = f.live && s.film >= 0 ? clamp(f.film - s.film, 0, 0.1) : 1;
  s.film = f.film;
  s.shown += (s.p - s.shown) * (1 - Math.exp(-dt * 14));
  const p = s.shown;
  const step = clamp(p / FIRST) * 5;
  const after = clamp((p - FIRST) / (1 - FIRST));
  // the first layer is made large, in the open; then it settles into its place and the rest follow
  const settle = seg(after, 0, 0.1, ease.io);
  const built = 1 + (CITY.n - 1) * seg(after, 0.06, 1);
  const done = p > 0.985 ? 1 : 0;
  const fs = size(f, 14, 10.5);

  stage(c, f, { glow: 0.55 }, () => {
    city(c, { built: step >= 5 ? built : 0, a: 1, from: 0 });
    if (settle < 1) {
      const y = lerp(300, LAYERS[0].y + LAYERS[0].h, settle);
      layerDemo(c, CX, y, lerp(700, CITY.x1 - CITY.x0, settle), step, (p > 0.004 ? 1 : 0.5) * (1 - settle));
    }
    // the loop, named: each step lights as it happens; after the first layer, it just repeats
    const names = [...STEPS, 'repeat'];
    const x0 = CX - 440;
    names.forEach((name, i) => {
      const on = i < 5 ? (step < 5 && p > 0.004 && Math.floor(step) === i ? 1 : 0) : step >= 5 && !done ? 1 : 0;
      serif(c, name, x0 + i * 176, 72, size(f, 28, 15), on ? CHIP.hot : CHIP.dim, on ? 1 : 0.75, 'center', 460);
      if (i < 5) serif(c, '→', x0 + i * 176 + 88, 72, size(f, 24, 14), CHIP.dim, 0.6);
    });
    // the weeks going by
    if (p > 0.004) {
      const week = step < 5 ? 1 : Math.min(WEEKS, 1 + Math.floor(seg(after, 0.06, 1) * (WEEKS - 0.001)));
      tag(c, done ? 'about week' : 'week', 176, 250, CHIP.pale, 0.85, 'center', fs);
      figures(c, String(week), 176, 316, size(f, 78, 28), CHIP.ink, 1, 'center', 500);
    }
  });
}
