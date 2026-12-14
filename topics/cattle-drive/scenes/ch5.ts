import { ease, lerp, mixHex, rgba, seg, TAU, type Ctx } from '../../../src/engine/draw';
import { glow, SERIF } from '../../../src/engine/house';
import type { Scene } from '../../../src/engine/types';
import { person, type Person } from '../figures';
import { label } from '../herd';
import { air, C, framed, shot, timesOf } from '../look';
import { baseMap, lineTo, P, TRAIL } from '../map';

const AP = air(8, [800, 260], 900);
const AM = air(2, [900, 200], 900);

const T51 = timesOf('5.1', { 2: 4.2 });
const T52 = timesOf('5.2', {}, 0.4, 1.6);
const T53 = timesOf('5.3', { 1: 4.4 });
const T54 = timesOf('5.4', { 0: 3.2 });

/** The row: everyone the same, then each their own. */
const SAME: Person = { h: 1, w: 1, brim: 9, crown: 9, light: C.sun };
const ROW: Person[] = [
  { h: 0.92, w: 0.95, brim: 9, crown: 8, light: C.sun },
  { h: 1.05, w: 1.05, brim: 16, crown: 12, light: C.amber },
  { h: 0.86, w: 0.9, brim: 7, crown: 7, light: C.rose },
  { h: 1.0, w: 1.1, brim: 11, crown: 10, light: '#F0C98A' },
  { h: 0.95, w: 0.92, brim: 20, crown: 11, light: C.sun },
  { h: 1.08, w: 1.0, brim: 8, crown: 13, light: '#D98AA0' },
  { h: 0.9, w: 0.98, brim: 13, crown: 8, light: C.amber },
  { h: 1.02, w: 1.04, brim: 10, crown: 9, light: '#E9B886' },
  { h: 0.94, w: 0.9, brim: 15, crown: 10, light: C.rose },
];
const X = (i: number) => 800 + (i - (ROW.length - 1) / 2) * 140;
const mix = (a: Person, b: Person, k: number): Person => ({ h: lerp(a.h, b.h, k), w: lerp(a.w, b.w, k), brim: lerp(a.brim, b.brim, k), crown: lerp(a.crown, b.crown, k), light: mixHex(a.light, b.light, k) });

function row(c: Ctx, change: (i: number) => number, lit: (i: number) => number) {
  ROW.forEach((p, i) => {
    const k = change(i);
    const q = mix(SAME, p, k);
    const l = lit(i);
    glow(c, X(i), 390, 130, q.light, 0.22 + 0.4 * l * k);
    person(c, X(i), 500, 1.9, q, mixHex('#2A1C2A', '#3E2836', k), mixHex('#7A6A76', q.light, k), 0.6 + 0.4 * l);
  });
}

/** The words that came from the vaqueros: Spanish first, then English (00-02-groundwork.md). */
const WORDS: [string, string][] = [['lazo', 'lasso'], ['rodeo', 'rodeo'], ['chaparreras', 'chaps'], ['bronco', 'bronco']];

function rope(c: Ctx, x: number, y: number, a: number) {
  c.save();
  c.strokeStyle = rgba(C.horn, 0.75 * a);
  c.lineWidth = 3;
  for (let k = 0; k < 4; k++) {
    c.beginPath();
    c.ellipse(x, y + k * 5, 60 - k * 6, 16 - k, 0, 0, TAU);
    c.stroke();
  }
  c.restore();
}

/** Chapter 5: Who rode */
export const ch5: Record<string, Scene> = {
  // A row of identical silhouettes. One by one, they turn into different people.
  '5.1': (ctx) =>
    shot(
      ctx,
      T51,
      (c, f) =>
        framed(c, f, AP, 0.3, () =>
          row(
            c,
            (i) => seg(f.t, T51.at[2] + 0.3 + i * 0.38, T51.at[2] + 1.0 + i * 0.38, ease.io),
            () => 0.6,
          ),
        ),
      { cut: true },
    ),

  // The row of riders, each distinct. No faces in close-up; the light carries them.
  '5.2': (ctx) =>
    shot(ctx, T52, (c, f) =>
      framed(c, f, AP, 0.3, () => {
        // a slow light passes along the row
        const sweep = lerp(-1, ROW.length, (f.life * 0.08) % 1);
        row(
          c,
          () => 1,
          (i) => 0.5 + 0.5 * Math.max(0, 1 - Math.abs(i - sweep) / 2),
        );
      }),
    ),

  // The four words drift up from a coiled rope, each in Spanish first, then English.
  '5.3': (ctx) =>
    shot(
      ctx,
      T53,
      (c, f) =>
        framed(c, f, AP, 0.3, () => {
          const r = seg(f.t, 0, 1, ease.out);
          rope(c, 800, 470, r);
          WORDS.forEach(([es, en], i) => {
            const start = T53.at[1] + 0.3 + i * 0.6;
            const up = seg(f.t, start, start + 1.4, ease.out);
            if (up <= 0) return;
            const x = lerp(800, 320 + i * 320, up);
            const y = lerp(450, 220, up);
            const turn = seg(f.t, start + 1.9, start + 2.5, ease.io);
            c.save();
            c.textAlign = 'center';
            c.fillStyle = rgba(C.ink, up * (1 - turn));
            c.font = `italic 400 44px ${SERIF}`;
            c.fillText(es, x, y);
            c.fillStyle = rgba(C.sun, up * turn);
            c.font = `500 50px ${SERIF}`;
            c.fillText(en, x, y);
            c.restore();
            label(c, 'Spanish', x, y + 34, up * (1 - turn) * 0.8, C.dim, 12);
          });
        }),
      { cut: true },
    ),

  // The trail line crosses a region on the map, Native nations' land. A small toll marker appears at its edge.
  '5.4': (ctx) =>
    shot(
      ctx,
      T54,
      (c, f) =>
        framed(c, f, AM, 0.25, () => {
          const land = seg(f.t, 0.2, 1.4, ease.out);
          baseMap(c, 1, land);
          label(c, "Native nations' land", 770, 255, land, C.ink, 15);
          lineTo(c, TRAIL, seg(f.t, T54.at[0] + 0.3, T54.at[0] + 2.2, ease.io), C.sun, 0.95, 3, 'dash');
          const toll = seg(f.t, T54.at[0] + 1.8, T54.at[0] + 2.6, ease.back);
          const [tx, ty] = P(-97.9, 33.95);
          if (toll > 0) {
            glow(c, tx, ty, 40, C.sun, 0.6 * toll);
            c.fillStyle = rgba(C.hot, toll);
            c.fillRect(tx - 18, ty - 3, 36 * toll, 5);
            c.fillRect(tx - 20, ty - 14, 4, 22);
            label(c, 'toll', tx + 40, ty + 5, toll, C.sun, 13);
          }
        }),
      { cut: true },
    ),
};
