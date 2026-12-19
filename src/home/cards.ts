/**
 * Where the cards hang: Eclipse cards in layout A (BIBLE.md, "The homepage", decided 2026-12-17;
 * docs/site-concepts-5/live/ is the approved reference). The first card is the featured one. The order of the
 * cards affects how the wall looks: neighbours should not share a colour.
 */
import { topics } from '../topics';
import type { Framing, Tile } from './tile';

/** The topics' slugs, in the order they hang. */
const ORDER = ['cattle-drive', 'chip-v3', 'volcanoes'];
/** How many places the wall has. Those no topic has taken yet hang empty (BIBLE.md, "The homepage"). */
const PLACES = 6;

export interface Card extends Required<Framing> {
  name: string;
  tile: Tile;
  x: number;
  y: number;
  w: number;
  h: number;
  size: number;
  pad: number;
  r: number;
}
/** A place with no topic in it yet: a card's size and shape, and nothing else. */
export interface Empty { x: number; y: number; w: number; h: number; r: number }
export interface Layout { w: number; h: number; cards: Card[]; empty: Empty[]; head: [number, number]; note: [number, number] }

const named = ORDER.flatMap((name) => {
  const tile = topics.find((t) => t.content.slug === name)?.tile;
  return tile ? [{ name, tile }] : [];
});
/** The empty places come after the cards. */
const places = Array.from({ length: Math.max(PLACES, named.length) }, (_, i) => i);

/** The featured card and a small one as they were drawn; any other size is one of these, scaled. */
const [BIG_W, BIG_H, SMALL_W, SMALL_H] = [934, 472, 444, 210];
const shape = (big: boolean) => (big ? { w: BIG_W, h: BIG_H, size: 100, pad: 58, r: 28 } : { w: SMALL_W, h: SMALL_H, size: 40, pad: 30, r: 22 });
function empty(i: number, x: number, y: number, k = 1): Empty {
  const own = shape(i === 0);
  return { x, y, w: own.w * k, h: own.h * k, r: own.r * k };
}
function card(i: number, x: number, y: number, k = 1): Card {
  const { name, tile } = named[i];
  const big = i === 0;
  const f = (big ? tile.big : tile.small) ?? tile.small ?? tile.big!;
  // (the framings are drawn for cards 208 and 472 high)
  const q = k * ((big ? BIG_H : SMALL_H) / (f === tile.big ? BIG_H : 208));
  const own = shape(big);
  return { name, tile, x, y, w: own.w * k, h: own.h * k, size: own.size * k, pad: own.pad * k, r: own.r * k, lines: f.lines, s: f.s * q, hy: f.hy * q, at: f.at ?? 0.755, dark: f.dark ?? 0 };
}

const [X, Y, GX, GY] = [88, 92, 46, 52];
/** Hang every place: a card if a topic has it, an empty one if not. */
function hang(at: (i: number) => [x: number, y: number, k?: number]) {
  const cards: Card[] = [];
  const blank: Empty[] = [];
  for (const i of places) {
    if (i < named.length) cards.push(card(i, ...at(i)));
    else blank.push(empty(i, ...at(i)));
  }
  return { cards, empty: blank };
}
const WIDE: Layout = {
  w: 1600,
  h: 900,
  ...hang((i) => (i === 0 ? [X, Y] : [X + (i < 3 ? 2 : i - 3) * (SMALL_W + GX), Y + (i < 3 ? i - 1 : 2) * (SMALL_H + GY)])),
  head: [X, 38],
  note: [X, 861],
};
/** A phone held upright: the same cards in one column, and the wall scrolls. */
const TALL: Layout = (() => {
  const w = 540;
  let y = 108;
  const hung = hang((i) => {
    const k = w / (i === 0 ? BIG_W : SMALL_W);
    const at: [number, number, number] = [40, y, k];
    y += (i === 0 ? BIG_H : SMALL_H) * k + 48;
    return at;
  });
  return { w: 620, h: y + 60, ...hung, head: [40, 44], note: [40, y + 8] };
})();
export const layout = (tall: boolean) => (tall ? TALL : WIDE);
