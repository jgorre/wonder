/**
 * Where the cards hang: Eclipse cards in layout A (BIBLE.md, "The homepage", decided 2026-12-17;
 * docs/site-concepts-5/live/ is the approved reference). The first card is the featured one. The order of the
 * cards affects how the wall looks: neighbours should not share a colour.
 */
import { topics } from '../topics';
import { PLACEHOLDERS } from './placeholders'; // (remove with the placeholders)
import type { Framing, Tile } from './tile';

/** The topics' slugs, and the placeholders' names, in the order they hang. */
const ORDER = ['cattle-drive', 'chip-v3', 'volcano', 'sea', 'aurora', 'honey'];

export interface Card extends Required<Framing> {
  name: string;
  tile: Tile;
  /** No film behind it yet. */
  soon: boolean;
  x: number;
  y: number;
  w: number;
  h: number;
  size: number;
  pad: number;
  r: number;
}
export interface Layout { w: number; h: number; cards: Card[]; head: [number, number]; note: [number, number] }

const named = ORDER.map((name) => {
  const tile = topics.find((t) => t.content.slug === name)?.tile;
  return { name, tile: tile ?? PLACEHOLDERS[name], soon: !tile }; // (and `?? PLACEHOLDERS[name]`)
}).filter((q) => q.tile);

/** The featured card and a small one as they were drawn; any other size is one of these, scaled. */
const [BIG_W, BIG_H, SMALL_W, SMALL_H] = [934, 472, 444, 210];
function card(i: number, x: number, y: number, k = 1): Card {
  const { name, tile, soon } = named[i];
  const big = i === 0;
  const f = (big ? tile.big : tile.small) ?? tile.small ?? tile.big!;
  // (the framings are drawn for cards 208 and 472 high)
  const q = k * ((big ? BIG_H : SMALL_H) / (f === tile.big ? BIG_H : 208));
  const own = big ? { w: BIG_W, h: BIG_H, size: 100, pad: 58, r: 28 } : { w: SMALL_W, h: SMALL_H, size: 40, pad: 30, r: 22 };
  return { name, tile, soon, x, y, w: own.w * k, h: own.h * k, size: own.size * k, pad: own.pad * k, r: own.r * k, lines: f.lines, s: f.s * q, hy: f.hy * q, at: f.at ?? 0.755, dark: f.dark ?? 0 };
}

const [X, Y, GX, GY] = [88, 92, 46, 52];
const WIDE: Layout = {
  w: 1600,
  h: 900,
  cards: named.map((_, i) => (i === 0 ? card(0, X, Y) : card(i, X + (i < 3 ? 2 : i - 3) * (SMALL_W + GX), Y + (i < 3 ? i - 1 : 2) * (SMALL_H + GY)))),
  head: [X, 38],
  note: [X, 861],
};
/** A phone held upright: the same cards in one column, and the wall scrolls. */
const TALL: Layout = (() => {
  const w = 540;
  const cards: Card[] = [];
  let y = 108;
  named.forEach((_, i) => {
    const c = card(i, 40, y, w / (i === 0 ? BIG_W : SMALL_W));
    cards.push(c);
    y += c.h + 48;
  });
  return { w: 620, h: y + 60, cards, head: [40, 44], note: [40, y + 8] };
})();
export const layout = (tall: boolean) => (tall ? TALL : WIDE);
