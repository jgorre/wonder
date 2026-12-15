/**
 * The comparison of 1.4 and 1.5: the same steer twice, standing level, side by side on one
 * line of lit ground. On the left what it is worth in Texas; on the right, up north.
 * Nothing else is in the picture: the map is gone.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { TAU, clamp, ease, lerp, seg, type Ctx } from '../../../../src/engine/draw';
import { camera, glow, haze } from '../../../../src/engine/house';
import { airAt, CATTLE, figure, hairLabel, mapAir } from '../../look';
import { standingSteer } from './steer';

export interface Pair {
  /** 0 = small, above the guess; 1 = full size, the comparison itself. */
  stage: number;
  /** Everything arriving, 0..1. */
  show: number;
  /** What the light makes of the northern steer, 0..1 (the guess, then the answer). */
  worth: number;
  /** The northern price is known, 0..1: "?" gives way to "$40 or more". */
  known: number;
  /** The question mark over the northern steer, 0..1 (default: there until the price is known). */
  ask?: number;
  /** The place is named, 0..1: "up north" becomes "Chicago". */
  named: number;
  /** The coins counted out, 0..1: one for Texas, twenty for Chicago. */
  coins: number;
}

/** Where the two stand, from the middle of the ground line, and how large. */
const APART = 330;
const SIZE = 2.5;
/** The ground line's height on the stage, and the picture's size, at each stage. */
const GROUND = [238, 442];
const SCALE = [0.56, 1];
/** How much light the Texas steer has behind it: it is worth $2. */
const DIM = 0.07;

/** A coin: a small disc of the sun's gold. */
function coin(c: Ctx, x: number, y: number, r: number, a: number) {
  if (a <= 0.003) return;
  glow(c, x, y, r * 3.2, CATTLE.gold, 0.4 * a);
  c.save();
  c.globalAlpha *= a;
  c.fillStyle = CATTLE.gold;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
  c.fillStyle = CATTLE.hot;
  c.beginPath();
  c.arc(x - r * 0.18, y - r * 0.2, r * 0.6, 0, TAU);
  c.fill();
  c.restore();
}

export function paintPair(c: Ctx, f: Frame, p: Pair) {
  const air = mapAir([800, lerp(GROUND[0], GROUND[1], p.stage) - 60], 0.3);
  const now = airAt(f, lerp(0.34, 0.5, p.worth), 1);
  const u = ease.io(clamp(p.stage));
  const q = lerp(SCALE[0], SCALE[1], u);
  camera(c, f.film, () => {
    air.behind(c, now);
    c.save();
    c.translate(800, lerp(GROUND[0], GROUND[1], u));
    c.scale(q, q);
    c.globalAlpha = p.show;
    // the light is what each is worth. In Texas there is hardly any: a dark shape on a dim
    // strip of ground. Up north the sun is behind it: the ground burns, its back and horns catch.
    const w = p.worth;
    haze(c, 0, 6, 900, 22, CATTLE.ember, 0.2 * p.show);
    haze(c, -APART, -50, 300, 130, CATTLE.ember, 0.13 * p.show);
    haze(c, -APART, 5, 280, 16, CATTLE.ember, 0.3 * p.show);
    const [sx, sy] = [APART - 14, -62];
    glow(c, sx, sy, 520, CATTLE.ember, 0.3 * w * p.show);
    glow(c, sx, sy, 300, CATTLE.gold, 0.5 * w * p.show);
    glow(c, sx, sy, 150, CATTLE.hot, 0.62 * w * p.show);
    haze(c, APART, 5, 420, 20, CATTLE.gold, (0.14 + 0.72 * w) * p.show);
    haze(c, APART, 4, 230, 9, CATTLE.hot, 0.6 * w * p.show);
    for (const side of [-1, 1]) {
      const light = side < 0 ? DIM : lerp(DIM, 1, w);
      c.save();
      c.translate(side * APART - 12, 0);
      standingSteer(c, SIZE, f.film, { light, shadow: lerp(0.5, 0.86, light), seed: side < 0 ? 0 : 1 });
      c.restore();
    }
    // what each is: the place, then the price, set above it as a map's figures are
    const label = lerp(13.5, 17, u) / q;
    const price = lerp(38, 76, u) / q;
    // (above the horns' tips)
    const top = -SIZE * 95;
    const nameY = top - lerp(62, 112, u) / q;
    const priceY = top - lerp(14, 26, u) / q;
    hairLabel(c, 'Texas', -APART, nameY, label, CATTLE.line, p.show);
    figure(c, '$2', -APART, priceY, price, CATTLE.ink, p.show);
    // (one name leaves before the other arrives: two words are never read through each other)
    hairLabel(c, 'Up north', APART, nameY, label, CATTLE.line, p.show * (1 - seg(p.named, 0, 0.45)));
    hairLabel(c, 'Chicago', APART, nameY, label, CATTLE.gold, p.show * seg(p.named, 0.55, 1));
    figure(c, '?', APART, priceY, price, CATTLE.gold, p.show * (p.ask ?? 1 - p.known) * (0.75 + 0.25 * Math.sin(f.film * 2.4)));
    if (p.known > 0) {
      const k = ease.out(p.known);
      c.save();
      c.translate(APART, priceY);
      c.scale(lerp(0.86, 1, k), lerp(0.86, 1, k));
      figure(c, '$40', -price * 0.62, 0, price, CATTLE.hot, p.show * p.known);
      figure(c, 'or more', price * 0.36, 0, price * 0.46, CATTLE.gold, p.show * seg(p.known, 0.35, 1), 'left', 400);
      c.restore();
    }
    // twenty times as much: one coin, and twenty
    if (p.coins > 0) {
      const r = 9.5;
      const y = 74;
      coin(c, -APART, y + 14, r, seg(p.coins, 0, 0.12, ease.out));
      for (let i = 0; i < 20; i++) {
        const k = seg(p.coins, 0.16 + i * 0.036, 0.3 + i * 0.036, ease.out);
        coin(c, APART + ((i % 10) - 4.5) * 28, y + Math.floor(i / 10) * 28 - (1 - k) * 10, r, k);
      }
    }
    c.restore();
    air.over(c, now);
  });
  air.grain(c, now);
}
