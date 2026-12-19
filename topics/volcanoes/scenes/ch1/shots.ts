/**
 * Chapter 1: the mountain that fell. Five shots on one picture: the mountain on its ground,
 * a little left of the middle, so that its north side (the right) has room to fall.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { ease, lerp, seg, type Ctx } from '../../../../src/engine/draw';
import { lightLine, pulse, serif, size } from '../../../../src/engine/house-kit';
import { COLD, stage, V } from '../../look';
import { blast } from '../blast';
import { label, labelOf, plan } from '../kit';
import { ground, mountain, outline, shake, shudder, tremor, VENT, type MountainNow } from '../mountain';

/** Where the mountain stands. */
export const AT = { x: 700, y: 522 };

/** The mountain on its ground, at its place, shaking by `shaking` and with rings running out by `rings`. */
export function place(c: Ctx, f: Frame, m: MountainNow, o: { rings?: number; shaking?: number; ground?: number } = {}, after?: () => void) {
  ground(c, AT.x + 70, AT.y, 900, o.ground ?? 1);
  c.save();
  c.translate(AT.x, AT.y);
  tremor(c, f.film, o.rings ?? 0);
  const [dx, dy] = shake(f.film, o.shaking ?? 0);
  c.translate(dx, dy);
  mountain(c, { film: f.film, ...m });
  after?.();
  c.restore();
}

// ---------------------------------------------------------------- 1.1

export const T11 = plan('1.1', { lead: 2.2, gap: [0.5, 0.9], tail: 3.2 });
/** The shot's air, and the moment from which the mountain is all there. (Its card on the Question Wall is this picture: ../../tile.ts.) */
export const AIR11 = { glow: 0.3, bloom: 0.22 };
export const HERE11 = 3.0;
/** The ground shakes from here on. */
const SHAKES = T11.cues[2] + 1.0;

export function paint11(c: Ctx, f: Frame) {
  const { t } = f;
  const drawn = seg(t, 0.3, 2.0, ease.io);
  const there = seg(t, 1.2, 2.6, ease.io);
  const quake = seg(t, SHAKES, SHAKES + 1.6, ease.io);
  stage(c, f, AIR11, () => {
    place(c, f, { a: there, snow: seg(t, 1.6, HERE11, ease.io) }, { rings: quake, shaking: 0.55 * quake, ground: seg(t, 0.2, 1.6) }, () => {
      // drawn in one stroke, out of the dark
      if (there < 1) lightLine(c, { ...V, halo: COLD.pale, pale: COLD.snow }, outline(), drawn, 1 - there);
    });
    label(c, f, labelOf('1.1'), AT.x, 138, seg(t, T11.cues[1] + 0.4, T11.cues[1] + 1.6, ease.io));
  });
}

// ---------------------------------------------------------------- 1.2

export const T12 = plan('1.2', { lead: 0.6, gap: [0.5, 0.9], tail: 2.6 });

export function paint12(c: Ctx, f: Frame) {
  const { t } = f;
  // all spring: the side swells, slowly, for as long as the narrator speaks of it
  const bulge = seg(t, T12.cues[0] + 0.4, T12.ends[1] + 0.6, ease.sine);
  // something is pushing: the rock lets the light inside show
  const seen = seg(t, T12.cues[2] - 0.2, T12.cues[2] + 1.6, ease.io);
  const risen = seg(t, T12.cues[2] + 0.1, T12.cues[2] + 2.8, ease.io);
  stage(c, f, { glow: 0.3 + 0.25 * seen }, () => {
    place(c, f, { bulge, xray: seen, heat: 0.85 * seen, rise: risen }, { rings: 1, shaking: 0.55 });
    label(c, f, labelOf('1.1'), AT.x, 138, 1 - seg(t, 0.2, 1.4, ease.io));
    // its name, as the narrator says it
    const named = seg(t, T12.ends[2] - 0.9, T12.ends[2] + 0.1, ease.io);
    label(c, f, 'magma', AT.x - 70, AT.y - 96, named, 'right', V.pale);
  });
}

// ---------------------------------------------------------------- 1.3

export const T13 = plan('1.3', { lead: 0.5, gap: [0.5, 0.7], room: [0, 6.2], tail: 2.4 });
/** The earthquake, and the moment the side lets go. */
const QUAKE = T13.cues[0] + 2.3;
const GOES = T13.cues[1] + 0.2;
const SLIDE = 6.4;

/** The picture 1.3 ends on, and 1.4 opens on. */
export const FALLEN: MountainNow = { bulge: 1, slide: 1, xray: 1, heat: 1, rise: 1 };

export function paint13(c: Ctx, f: Frame) {
  const { t } = f;
  const jolt = pulse(t, QUAKE, QUAKE + 1.5);
  const slide = seg(t, GOES, GOES + SLIDE, ease.sine);
  // the steady tremor gives way to the one shudder, and then the ground is still
  const rings = 1 - seg(t, QUAKE - 0.8, QUAKE + 0.4);
  const open = seg(t, GOES + 1.2, GOES + SLIDE, ease.io);
  stage(c, f, { glow: 0.55 + 0.15 * open }, () => {
    place(
      c,
      f,
      { bulge: 1, slide, crack: seg(t, QUAKE + 0.15, QUAKE + 1.3, ease.io), xray: 1, heat: lerp(0.85, 1, open), rise: 1 },
      { rings, shaking: 0.55 * rings + 2.4 * jolt + 0.5 * pulse(t, GOES, GOES + SLIDE) },
      () => shudder(c, seg(t, QUAKE, QUAKE + 2.4)),
    );
    label(c, f, 'magma', AT.x - 70, AT.y - 96, 1 - seg(t, 0.4, 1.6, ease.io), 'right', V.pale);
  });
}

// ---------------------------------------------------------------- 1.4

export const T14 = plan('1.4', { lead: 1.1, tail: 5.2 });
/** "...explodes." */
const BLOWS = T14.cues[0] + 1.5;

export function paint14(c: Ctx, f: Frame) {
  const { t } = f;
  const since = t - BLOWS;
  const out = seg(since, 0, 1.4, ease.io);
  stage(c, f, { intensity: lerp(0.3, 0.6, out), glow: lerp(0.7, 1, out) }, () => {
    place(c, f, FALLEN, { shaking: 1.6 * pulse(t, BLOWS - 0.2, BLOWS + 3.2) + 0.5 * out }, () => {
      c.save();
      // (it hugs the ground: nothing of it goes below)
      c.beginPath();
      c.rect(-2000, -2000, 4000, 2000);
      c.clip();
      c.translate(...VENT);
      blast(c, since, f.film);
      c.restore();
    });
  });
}

// ---------------------------------------------------------------- 1.5

export const T15 = plan('1.5', { lead: 1.2, gap: [0.6, 0.8], tail: 2.6 });
/** "First the mountain fell," and "and then it blew up." */
const FELL = T15.cues[1] + 0.1;
const BLEW = lerp(T15.cues[1], T15.ends[1], 0.5) + 0.3;

/** The two moments, small: where each stands, and how small. */
const SMALL = 0.5;
const ONE = { x: 400, y: 470 };
const TWO = { x: 1080, y: 470 };

export function paint15(c: Ctx, f: Frame) {
  const { t } = f;
  const here = seg(t, 0.2, 1.4, ease.io);
  const slide = seg(t, FELL, FELL + 2.4, ease.sine);
  const since = t - BLEW;
  // each is lit while it is the one being spoken of; afterwards both rest, side by side
  const both = seg(t, T15.cues[2] - 0.3, T15.cues[2] + 0.9, ease.io);
  const first = lerp(1 - 0.45 * seg(since, -0.2, 0.8, ease.io), 1, both);
  stage(c, f, { glow: 0.5 }, () => {
    const small = (at: { x: number; y: number }, a: number, draw: () => void) => {
      ground(c, at.x + 40, at.y, 330, here * a);
      c.save();
      c.globalAlpha *= here * a;
      c.translate(at.x, at.y);
      c.scale(SMALL, SMALL);
      draw();
      c.restore();
    };
    small(ONE, first, () => mountain(c, { bulge: 1, slide, xray: 1, heat: 0.85, px: SMALL, film: f.film }));
    small(TWO, 1, () => {
      mountain(c, { ...FALLEN, px: SMALL, film: f.film });
      c.beginPath();
      c.rect(-2000, -2000, 4000, 2000);
      c.clip();
      c.translate(...VENT);
      blast(c, since, f.film, SMALL, 0.9);
    });
    // numbered 1 and 2
    const n = size(f, 60, 26);
    serif(c, V, '1', ONE.x, ONE.y - 215, n, here * first, 'center', V.ink, 440);
    serif(c, V, '2', TWO.x, TWO.y - 215, n, here * lerp(0.45 + 0.55 * seg(since, -0.2, 0.8, ease.io), 1, both), 'center', V.ink, 440);
  });
}
