/**
 * Round five: round four's layout A and its cards, on round three's Eclipse wall.
 * The light stands behind each card and escapes softly all the way round; nothing else lights the wall.
 *
 *   npx tsx docs/site-concepts-4/render.ts ../site-concepts-5
 */
import { RING, wall as plaster, type Light } from '../site-concepts-3/kit/wall';
import type { SceneName } from '../site-concepts-3/kit/scenes';
import { build, picture, small, type Card } from '../site-concepts-4/wall';

const [X, Y, W, H, GX, GY] = [88, 92, 444, 210, 46, 52];
const at = (name: Card['name'], i: number, j: number) => small(name, X + i * (W + GX), Y + j * (H + GY), W, H, 40);
export const CARDS: Card[] = [
  { name: 'cattle', x: X, y: Y, w: W * 2 + GX, h: H * 2 + GY, s: 0.66, at: 0.74, hy: 334, size: 100, lines: 'How did a cattle\ndrive work?', pad: 58, r: 28, live: 0, gain: 1, dark: 0.12 },
  at('chip', 2, 0),
  at('volcano', 2, 1),
  at('sea', 0, 2),
  at('aurora', 1, 2),
  at('honey', 2, 2),
];

function light(a: Card): Light {
  const name = a.name as SceneName;
  const paint = (c: CanvasRenderingContext2D) => {
    const e = a.live ? 13 : 7;
    c.beginPath();
    c.roundRect(a.x - e, a.y - e, a.w + e * 2, a.h + e * 2, a.r + e);
    c.clip();
    // the scene centred behind the card, so its light reaches every edge
    const g = a.live ? 1.13 : 1.07;
    picture(c, { ...a, at: 0.5, x: a.x - (a.w * (g - 1)) / 2, y: a.y - (a.h * (g - 1)) / 2, w: a.w * g, h: a.h * g, s: a.s * g, hy: a.hy * g });
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = 0.3;
    c.fillStyle = RING[name];
    c.fillRect(a.x - e, a.y - e, a.w + e * 2, a.h + e * 2);
  };
  return { name, paint, gain: 0.84 * a.gain, mix: [0.34, 0.56, 0.5, 0.24] };
}
const eclipse = (cards: Card[]) => plaster(cards.map(light));

export const wall = (host: HTMLElement) => build(host, CARDS, undefined, eclipse);
export const hover = (host: HTMLElement) => build(host, CARDS, 'aurora', eclipse);
