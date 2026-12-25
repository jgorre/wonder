/**
 * 1.4: surely there is a pile of cash behind the promises. The one promise becomes a wall of
 * them, and behind it the pile everyone pictures, unsure of itself. Let's check: all the
 * money in a country, as a field of lights. What share of it is cash?
 */
import { glow, haze, tag } from '../../../../src/engine/house';
import { CX, G, WARM } from '../../look';
import { at, ease, fade, lerp, noise, onward, plan, pulse, rise, seg, size, stage, type Ctx, type Frame } from '../kit';
import { ask, field, FIELD, note, promise } from '../symbols';
import { calm, MID, sweep } from './field';
import { PROMISE } from './s12';

export const T14 = plan('1.4', { lead: 0.7, gap: [0.5, 0.7], tail: 1.4 });
const now = onward();

/** The wall of promises: three rows of nine. */
const WALL = { cols: 9, rows: 3, w: 118, h: 48, dx: 134, dy: 64, y: 390 };
/** The pile behind it: a pyramid of notes. */
const HEAP = (() => {
  const out: { x: number; y: number; n: number }[] = [];
  let n = 0;
  for (let row = 0; row < 5; row++) for (let i = 0; i < 10 - row * 2; i++) out.push({ x: (i - (9 - row * 2) / 2) * 76, y: 300 - row * 34, n: n++ });
  return out;
})();

export function paint14(c: Ctx, f: Frame) {
  const t = now(f);
  const T = T14;
  const many = seg(t, 0.2, 1.7, ease.io);
  const pictured = rise(t, T.at(0, 0.3), 1.4);
  const check = T.at(1, -0.25);
  const away = seg(t, check, check + 0.9, ease.io);
  const lit = seg(t, check + 0.5, check + 2.2);
  const share = T.at(2, 0.62);
  const asked = rise(t, share, 0.9);

  stage(c, f, { glow: lerp(0.55, 0.75, away), intensity: lerp(0.3, 0.36, away), rings: [{ ring: [CX, 300, 300] }] }, () => {
    // the picture in everyone's head
    fade(c, 1 - away, () => {
      // the pile, behind: never quite there
      fade(c, pictured * (0.42 + 0.1 * Math.sin(t * 1.7)), () => {
        haze(c, CX, 220, 430, 150, WARM.amber, 0.22);
        for (const n of HEAP) at(c, CX + n.x, n.y + 4 * Math.sin(t * 1.1 + n.n), () => note(c, 70, { a: 0.55 + 0.35 * noise(n.n * 5), lit: 0 }));
      });
      at(c, CX, 96, () => ask(c, size(f, 78, 20), t, pictured, WARM.hot));
      tag(c, 'as everyone pictures it', CX, 40, WARM.gold, 0.8 * rise(t, T.at(0, 0.45), 0.8), 'center', size(f, 13, 10));
      // the promises, in front: one, then a wall of them
      for (let r = 0; r < WALL.rows; r++)
        for (let i = 0; i < WALL.cols; i++) {
          const mid = r === 1 && i === 4;
          const far = Math.hypot(i - 4, (r - 1) * 1.6) / 4.6;
          const a = mid ? 1 : seg(many, 0.15 + 0.5 * far, 0.5 + 0.5 * far);
          if (a <= 0) continue;
          const x = lerp(PROMISE.x, CX + (i - 4) * WALL.dx, many);
          const y = lerp(PROMISE.y, WALL.y + (r - 1) * WALL.dy, many);
          const w = mid ? lerp(PROMISE.w, WALL.w, many) : WALL.w;
          const h = mid ? lerp(PROMISE.h, WALL.h, many) : WALL.h;
          at(c, x, y, () => promise(c, w, h, t + i * 0.3 + r, { a, word: 'a promise', size: mid ? lerp(size(f, 46, 16), size(f, 17, 10), many) : size(f, 17, 10) }));
        }
    });

    // let's check: all the money in a country
    if (away > 0) {
      const u = ((t - share) / 5.5) % 1;
      const gold = asked * (t > share ? pulse(u, 0, 1) : 0);
      fade(c, away, () => {
        haze(c, CX, MID + FIELD.h / 2, 700, 170, G.jade, 0.12 + 0.05 * lit);
        if (gold > 0) haze(c, FIELD.x + FIELD.w * u, MID + FIELD.h / 2, 150, 150, WARM.amber, 0.22 * gold);
        field(
          c,
          MID,
          (i, j) => {
            const on = seg(lit, (i / FIELD.cols) * 0.8 + 0.1 * noise(i * 31 + j), (i / FIELD.cols) * 0.8 + 0.2);
            return on * (calm(i, j, t) + 0.5 * sweep(i, lit * 1.3 - 0.1) + 0.55 * gold * sweep(i, u, 0.05));
          },
          (i) => gold > 0.05 && Math.abs(i / FIELD.cols - u) < 0.06,
        );
        tag(c, 'all the money in a country', CX, MID - 22, G.pale, 0.85 * rise(t, T.at(2, 0.02), 0.8), 'center', size(f, 14, 10.5));
      });
      // what share is actual cash?
      fade(c, asked, () => {
        at(c, CX - 44, 112, () => note(c, 104, {}));
        at(c, CX + 62, 110, () => ask(c, size(f, 74, 20), t, 1, WARM.hot));
        glow(c, CX, 112, 190, WARM.amber, 0.12);
      });
    }
  });
}
