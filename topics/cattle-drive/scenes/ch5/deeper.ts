/**
 * 5.5: Go deeper. The film's last light. The sun is nearly down behind the plain, the first
 * stars are out, and the herd goes on walking along the bottom of the picture, small, for as
 * long as anyone stays. In the dark of the sky over it are four ways on, each with its one
 * reason. The words are the script's own lines (content.ts); this only sets them.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { ease, prng, seg, type Ctx } from '../../../../src/engine/draw';
import { glow } from '../../../../src/engine/house';
import type { Scene } from '../../../../src/engine/types';
import { h } from '../../../../src/engine/util';
import { lens, type Lens } from '../../herd/camera';
import { edgeAt, placeAll, rider, strungOut, trailThrough, type Herd, type Placed } from '../../herd/herd';
import { dustOf, finish, paintHerd, type Sun } from '../../herd/render';
import { content } from '../../content';
import { CATTLE } from '../../look';
import { PACE } from '../ch1/s11';

// ------------------------------------------------------------------ the picture

const S = 0.4;
const REACH = 1300;
/** The sun is all but gone: only its top edge is over the plain. */
const LAST_SUN: Sun = { bearing: Math.PI / 2 - Math.atan(330 / (S * REACH)), stretch: 5, across: 330, above: -84 };
/** Where the herd's front is, ahead of the middle of the picture. */
const BACK = 1500;
const FRONT = 5000;

let herd: Herd | null = null;
const placed: Placed[] = [];
function build(): Herd {
  // (a trail runs straight on past its own end, so the herd never comes to the end of it)
  const trail = trailThrough([[-FRONT + BACK, 0], [4000, 0]], 200);
  const it = strungOut({ trail, speed: PACE, front: FRONT, length: 4400, half: 250, count: 190, gapAlong: 128, gapAcross: 70, leaders: 5, seed: 73 });
  const rand = prng(19);
  const beside = (back: number, side: 1 | -1, out: number, coat: number) => {
    const e = edgeAt(it, FRONT - back);
    it.beasts.push(rider(rand, FRONT - back, side > 0 ? e.left + out : e.right - out, { coat }));
  };
  beside(40, 1, 130, 0);
  beside(150, -1, 150, 1);
  beside(1500, -1, 150, 3);
  beside(2500, 1, 150, 2);
  it.beasts.push(rider(rand, FRONT + 420, -20, { coat: 1, drift: [0, 0, 0] }));
  return it;
}

/** The first stars: few, high up, and none where the sky is still light. */
const STARS = (() => {
  const r = prng(404);
  return Array.from({ length: 46 }, () => ({ x: r() * 1600, y: 8 + r() ** 1.5 * 430, r: 1.3 + r() ** 3 * 2.4, a: 0.25 + 0.5 * r(), w: 0.3 + r() * 0.7, p: r() * 7 }));
})();

/** How much night there is, from the top of the picture down to the last of the light. */
const NIGHT: [number, number][] = [
  [0, 1],
  [0.3, 0.9],
  [0.6, 0.74],
  [0.8, 0.5],
  [0.92, 0.18],
  [1, 0],
];

function stars(c: Ctx, time: number) {
  for (const s of STARS) glow(c, s.x, s.y, s.r * 2.2, '#ffe9cf', s.a * (1 - s.y / 560) * (0.82 + 0.18 * Math.sin(time * s.w + s.p)));
}

export function paint55(c: Ctx, f: Frame) {
  herd ??= build();
  const time = f.life;
  placeAll(herd, time, placed);
  const L: Lens = lens({ tx: PACE * time, tz: 0, elev: 0.1, S, k: 1 / REACH, px: 800, py: 786 });
  paintHerd(c, f, L, placed, {
    sun: LAST_SUN,
    time,
    f0: S * REACH,
    puffs: dustOf(herd, time, 80),
    dust: 0.8,
    focus: [800, 700],
    beyond: (g) => {
      // the night comes down from above, and the words stand in it
      const night = g.createLinearGradient(0, 0, 0, 716);
      for (const [at, a] of NIGHT) night.addColorStop(at, `rgba(13,6,24,${a})`);
      g.fillStyle = night;
      g.fillRect(0, 0, 1600, 716);
      stars(g, time);
    },
  });
  finish(c, f, L);
  // it comes up out of the dark
  const open = 1 - seg(f.t, 0, 1.4, ease.sine);
  if (open > 0.003) {
    c.setTransform(f.k, 0, 0, f.k, 0, 0);
    c.globalAlpha = open;
    c.fillStyle = CATTLE.bg0;
    c.fillRect(0, 0, 1600, 900);
    c.globalAlpha = 1;
  }
}
export const REHEARSE55 = [0.5, 3];

// ------------------------------------------------------------------ the page

/** One small drawing for each kind, in a line of light: an open book, a moving picture, a long page, and a way down. */
const SIGNS: Record<string, string> = {
  Book: '<path d="M24 13c-5-4-11-5-18-5v28c7 0 13 1 18 5 5-4 11-5 18-5V8c-7 0-13 1-18 5Z"/><path d="M24 13v28"/>',
  Video: '<rect x="5" y="9" width="38" height="30" rx="4"/><path d="M20 17.5v13l11-6.5Z" class="full"/>',
  'Long read': '<path d="M11 5h20l7 7v31H11Z"/><path d="M31 5v7h7M17 20h15M17 27h15M17 34h9"/>',
  'Rabbit hole': '<ellipse cx="24" cy="24" rx="19" ry="17"/><ellipse cx="24" cy="27" rx="12.5" ry="10.5"/><ellipse cx="24" cy="30" rx="6" ry="4.6" class="full"/>',
};

/** "*so*" in the script is a title, in italics. */
const set = (el: HTMLElement, md: string) =>
  md.split('*').forEach((part, i) => {
    if (i % 2) h('em', '', el, part);
    else el.append(part);
  });

export const deeper: Scene = (ctx) => {
  const { overlay, shot, tl } = ctx;
  ctx.look('house');
  ctx.ownLoop();
  ctx.paint(paint55, { seconds: 1.4, ambient: true });
  const page = h('div', 'deeper', overlay);
  const heading = h('h2', 'deeper-heading', page, shot.heading ?? '');
  const list = h('ul', 'deeper-list', page);
  const items = (shot.sources ?? []).map((md) => {
    // "<emoji> **Kind: Title** (https://link). Why it is worth your time."
    const m = md.match(/^\S+\s+\*\*([^:]+): (.+?)\*\* \((https:\/\/[^\s)]+)\)\. (.*)$/);
    if (!m) throw new Error(`5.5: a source is not in the script's shape: ${md}`);
    const [, kind, title, url, why] = m;
    const li = h('li', 'deeper-source', list);
    const sign = h('span', 'deeper-sign', li);
    sign.innerHTML = `<svg viewBox="0 0 48 48" aria-hidden="true">${SIGNS[kind] ?? SIGNS.Book}</svg>`;
    const body = h('div', 'deeper-body', li);
    h('span', 'deeper-kind', body, kind);
    const link = h('a', 'deeper-link', body);
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    set(h('span', 'deeper-title', link), title);
    h('p', 'deeper-why', body, why);
    return li;
  });
  const checked = h('p', 'deeper-checked', page, content.lastChecked);
  tl.from(heading, { autoAlpha: 0, y: 10, duration: 0.9, ease: 'power2.out' }, 0.7);
  tl.from(items, { autoAlpha: 0, y: 14, duration: 0.9, stagger: 0.28, ease: 'power2.out' }, 1.1);
  tl.from(checked, { autoAlpha: 0, duration: 0.8 }, '>-0.2');
};
