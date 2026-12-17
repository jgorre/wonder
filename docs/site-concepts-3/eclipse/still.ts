/**
 * "Eclipse": the card is the darkest thing on the wall. Its light is behind it and escapes all the way round,
 * as the sun's does round the moon. The question is set large on the dark face and the scene comes up out of it.
 */
import { DISPLAY, canvas, el, hand, px } from '../../site-concepts-2/kit/page';
import type { SceneName } from '../kit/scenes';
import { RING, clipTo, frame, grown, picture, wall, type Card, type Light } from '../kit/wall';

const small = (i: number, name: SceneName, lines: string, s: number, hy: number): Card => ({ name, x: 88 + i * 293, y: 526, w: 252, h: 296, s, at: 0.5, hy, size: 35, lines });
const CARDS: Card[] = [
  { name: 'cattle', x: 88, y: 104, w: 1424, h: 372, s: 0.62, at: 0.715, hy: 246, size: 100, lines: 'How did a cattle\ndrive work?' },
  small(0, 'chip', 'How are\nAI chips\nmade?', 0.4, 238),
  small(1, 'sea', 'What lives\nin the\ndeep sea?', 0.42, 284),
  small(2, 'honey', 'How do\nbees make\nhoney?', 0.42, 270),
  small(3, 'aurora', 'What are\nthe northern\nlights?', 0.42, 254),
  small(4, 'volcano', 'Why do\nvolcanoes\nerupt?', 0.44, 278),
];
const FACE: Record<SceneName, string> = { cattle: '#0c0610', chip: '#080516', sea: '#030a14', aurora: '#040d0c', honey: '#100803', volcano: '#100409' };
/** The colour the words pick up from the light below them. */
const LIT: Record<SceneName, string> = { cattle: '#ffc79a', chip: '#c9bcff', sea: '#a6e4ff', aurora: '#a8f5cf', honey: '#ffd68c', volcano: '#ffb3a6' };
const R = 24;

function light(a: Card): Light[] {
  const g = a.gain ?? 1;
  const grow = a.live ? 1.13 : 1.07;
  const back = (c: CanvasRenderingContext2D) => {
    // the light stands a little proud of the card on every side
    const e = a.live ? 13 : 7;
    c.beginPath();
    c.roundRect(a.x - e, a.y - e, a.w + e * 2, a.h + e * 2, R + e);
    c.clip();
    picture(c, grown(a, grow));
    // the whole ring burns, also where the scene is dark
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = 0.3;
    c.fillStyle = RING[a.name];
    c.fillRect(a.x - e, a.y - e, a.w + e * 2, a.h + e * 2);
  };
  return [{ name: a.name, paint: back, gain: 0.84 * g, mix: [0.34, 0.56, 0.5, 0.24] }];
}

function tile(host: HTMLElement, c: CanvasRenderingContext2D, a: Card) {
  const big = a.w > 700;
  const live = a.live ?? 0;
  c.save();
  clipTo(c, a.x, a.y, a.w, a.h, R);
  c.fillStyle = FACE[a.name];
  c.fillRect(a.x, a.y, a.w, a.h);
  const one = document.createElement('canvas');
  one.width = a.w * 2;
  one.height = a.h * 2;
  const q = one.getContext('2d')!;
  q.scale(2, 2);
  picture(q, a, 0, 0);
  q.globalCompositeOperation = 'destination-in';
  const m = big ? q.createLinearGradient(a.w * 0.36, 0, a.w * 0.66, 0) : q.createLinearGradient(0, a.h * (live ? 0.3 : 0.36), 0, a.h * (live ? 0.6 : 0.66));
  for (let i = 0; i <= 8; i++) m.addColorStop(i / 8, `rgba(0,0,0,${(i / 8) ** 2 * (3 - (2 * i) / 8)})`);
  q.fillStyle = m;
  q.fillRect(0, 0, a.w, a.h);
  c.drawImage(one, a.x, a.y, a.w, a.h);
  c.restore();
  const pad = big ? 60 : 22;
  el(
    host,
    {
      left: px(a.x + pad),
      top: px(a.y + (big ? a.h / 2 - a.size * 1.02 : 18)),
      paddingBottom: '8px',
      font: `${big ? 500 : 560} ${a.size}px/${big ? 0.98 : 1.0} ${DISPLAY}`,
      letterSpacing: big ? '-0.032em' : '-0.022em',
      whiteSpace: 'pre',
      color: 'transparent',
      backgroundImage: big ? `linear-gradient(90deg, #fffaf2 45%, ${LIT[a.name]} 108%)` : `linear-gradient(180deg, #fffaf2 35%, ${LIT[a.name]} 100%)`,
      backgroundClip: 'text',
      webkitBackgroundClip: 'text',
    },
    a.lines,
  );
}

function build(host: HTMLElement, cards: Card[]) {
  const [, c] = canvas(host, 0, 0, 1600, 900);
  c.drawImage(wall(cards.flatMap(light)), 0, 0, 1600, 900);
  for (const a of cards) tile(host, c, a);
  frame(host);
}
export const six = (host: HTMLElement) => build(host, CARDS);
export function hover(host: HTMLElement) {
  build(host, CARDS.map((a) => (a.name === 'volcano' ? { ...grown(a, 1.045, -6), live: 1, gain: 1.8 } : { ...a, gain: 0.75 })));
  hand(host, 1440, 770);
}
