/** Layout B, "the star": the featured card across the whole wall, two rows of three below. */
import { build, small, type Card } from '../wall';

const [X, Y, W, H, GX, GY, TALL] = [88, 88, 444, 174, 46, 48, 300];
const at = (name: Card['name'], i: number, j: number) => small(name, X + i * (W + GX), Y + TALL + GY + j * (H + GY), W, H, 38);
const CARDS: Card[] = [
  { name: 'cattle', x: X, y: Y, w: 1424, h: TALL, s: 0.62, at: 0.715, hy: 200, size: 100, lines: 'How did a cattle\ndrive work?', pad: 60, r: 28, live: 0, gain: 1 },
  at('sea', 0, 0),
  at('stars', 1, 0),
  at('honey', 2, 0),
  at('aurora', 0, 1),
  at('chip', 1, 1),
  at('volcano', 2, 1),
];
export const wall = (host: HTMLElement) => build(host, CARDS);
export const hover = (host: HTMLElement) => build(host, CARDS, 'stars');
