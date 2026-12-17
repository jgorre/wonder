/** Layout A, "among equals": the featured card two thirds wide, two small ones beside it, three below. */
import { build, small, type Card } from '../wall';

const [X, Y, W, H, GX, GY] = [88, 92, 444, 210, 46, 52];
const at = (name: Card['name'], i: number, j: number) => small(name, X + i * (W + GX), Y + j * (H + GY), W, H, 40);
const CARDS: Card[] = [
  { name: 'cattle', x: X, y: Y, w: W * 2 + GX, h: H * 2 + GY, s: 0.66, at: 0.64, hy: 318, size: 104, lines: 'How did a\ncattle drive\nwork?', pad: 58, r: 28, live: 0, gain: 1 },
  at('chip', 2, 0),
  at('volcano', 2, 1),
  at('sea', 0, 2),
  at('aurora', 1, 2),
  at('honey', 2, 2),
];
export const wall = (host: HTMLElement) => build(host, CARDS);
export const hover = (host: HTMLElement) => build(host, CARDS, 'aurora');
