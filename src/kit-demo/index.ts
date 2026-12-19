/**
 * The house kit, in motion (#/kit): every block of src/engine/house-kit on a loop, each
 * painted the way a shot paints it (a painter given a frame). A tool, not part of any topic.
 * What each block is and where it comes from: docs/house-kit.md.
 *
 *   Keys:  P  the other palette (the blocks keep their shape, light and motion)
 *
 * The stills in docs/house-kit/ are made from this page: `npm run kit:shots`.
 */
import '@fontsource-variable/newsreader';
import '@fontsource-variable/instrument-sans';
import './kit-demo.css';
import { AIR } from '../engine/atmosphere';
import { BUDGET } from '../engine/budget';
import type { Frame } from '../engine/canvas';
import { ease, hexToRgb, lerp, seg, TAU, type Ctx } from '../engine/draw';
import * as K from '../engine/house-kit';
import { prefersReducedMotion } from '../engine/motion';
import { h } from '../engine/util';

type Palette = K.Palette;

/**
 * A second palette, for this page only: it is here to show that a block takes a palette, and
 * is nobody's approved look. Warm gold and green over the engine's own bank air.
 */
const WARM: Palette = {
  bg0: '#030A07',
  bg1: '#07140E',
  body: '#0E2418',
  mid: '#1B4230',
  hi: '#3C7A58',
  line: '#B79A55',
  halo: '#E2A93C',
  second: '#4FAE7E',
  pale: '#FFD98A',
  hot: '#FFF4DC',
  ink: '#FFF8EA',
  dim: '#A99C78',
  air: AIR.bank,
};
const PALETTES: Record<string, Palette> = { chip: K.CHIP_PALETTE, warm: WARM };

/** What a block's painter is given: the palette on show, and the stage made from it. */
interface Kit {
  P: Palette;
  stage: K.Stage;
}
interface Block {
  id: string;
  name: string;
  /** Where it comes from. */
  from: string;
  /** One line of use. */
  use: string;
  /** How long its loop is, and the moment its still is taken at. */
  seconds: number;
  still: number;
  /** `mem` is the block's own, and is emptied whenever its loop starts again. */
  paint(c: Ctx, f: Frame, k: Kit, mem: Record<string, unknown>): void;
}

const { CX, CY } = K;
type Pt = [number, number];

/** A loop comes up out of the dark and goes back into it, so it never jumps when it starts again. The air stays. */
function show(c: Ctx, f: Frame, k: Kit, now: K.StageNow, draw: () => void) {
  k.stage(c, f, now, () => {
    c.save();
    c.globalAlpha *= seg(f.t, 0, 0.5, ease.out) * (1 - seg(f.t, f.duration - 0.7, f.duration, ease.io));
    draw();
    c.restore();
  });
}
const label = (c: Ctx, f: Frame, k: Kit, str: string, x: number, y: number, a = 1) => K.tag(c, str, x, y, k.P.pale, 0.8 * a, 'center', K.size(f, 13, 10.5));
/** A level line that is lost towards its ends (the chain of pilot 1.7). */
function level(c: Ctx, P: Palette, x0: number, x1: number, y: number, a = 1) {
  const line = c.createLinearGradient(x0, 0, x1, 0);
  const [r, g, b] = hexToRgb(P.line);
  for (const [u, al] of [[0, 0], [0.12, 0.5], [0.88, 0.5], [1, 0]]) line.addColorStop(u, `rgba(${r},${g},${b},${al * a})`);
  c.strokeStyle = line;
  c.lineWidth = 1.2;
  K.stroke(c, x0, y, x1, y);
}
/** Draw something that is drawn about (0, 0) somewhere else. */
function at(c: Ctx, x: number, y: number, draw: () => void) {
  c.save();
  c.translate(x, y);
  draw();
  c.restore();
}
const quad = (a: Pt, m: Pt, b: Pt) => (u: number): Pt => [(1 - u) ** 2 * a[0] + 2 * u * (1 - u) * m[0] + u * u * b[0], (1 - u) ** 2 * a[1] + 2 * u * (1 - u) * m[1] + u * u * b[1]];

// ---------------------------------------------------------------- what the blocks are shown on

const FLY = quad([330, 440], [760, 20], [1180, 300]);
/** A rounded outline as one path from the middle of its top edge, all the way round. */
const OUTLINE: Pt[] = (() => {
  const [w, hh, r, x, y] = [300, 300, 34, 470, CY];
  const pts: Pt[] = [[x, y - hh / 2]];
  const corner = (cx: number, cy: number, from: number) => {
    for (let i = 0; i <= 10; i++) pts.push([cx + r * Math.cos(from + (i / 10) * (Math.PI / 2)), cy + r * Math.sin(from + (i / 10) * (Math.PI / 2))]);
  };
  corner(x + w / 2 - r, y - hh / 2 + r, -Math.PI / 2);
  corner(x + w / 2 - r, y + hh / 2 - r, 0);
  corner(x - w / 2 + r, y + hh / 2 - r, Math.PI / 2);
  corner(x - w / 2 + r, y - hh / 2 + r, Math.PI);
  pts.push([x, y - hh / 2]);
  return pts;
})();
const WAY: Pt[] = [[830, 470], [990, 170], [1130, 450], [1290, 190], [1420, 400]];
const FIELD = K.lattice(46, 14);
/** A disc of resting places, filled from the side nearest the source. */
const DISC = { x: 1040, y: CY, r: 235, step: 11 };
const POUR = (() => {
  const pts: Pt[] = [];
  const rows = Math.ceil(DISC.r / (DISC.step * 0.866));
  for (let j = -rows; j <= rows; j++)
    for (let i = -22; i <= 22; i++) {
      const x = (i + (j % 2 ? 0.5 : 0)) * DISC.step;
      const y = j * DISC.step * 0.866;
      if (Math.hypot(x, y) < DISC.r) pts.push([DISC.x + x, DISC.y + y]);
    }
  return K.pourOf(pts, 16, (x, _, rand) => 0.72 * ((x - DISC.x + DISC.r) / (2 * DISC.r)) + 0.28 * rand());
})();
const SLITS = { n: 24, pitch: 46, w: 13, h: 62, hot: 17 };
const slitX = (i: number) => CX + (i - (SLITS.n - 1) / 2) * SLITS.pitch;
/** The zoom: a row of seven, the one of them that holds sixteen, the one of those that holds a field. */
const BOX = 520;
const ROW = { n: 7, size: 120, pitch: 170, hot: 4 };
const GRID = { n: 4, size: 90, pitch: 118, hot: [1, 2] };
const PORTALS = [
  K.portal([CX + (ROW.hot - 3) * ROW.pitch, CY], [CX, CY], BOX / ROW.size),
  K.portal([CX + (GRID.hot[1] - 1.5) * GRID.pitch, CY + (GRID.hot[0] - 1.5) * GRID.pitch], [CX, CY], BOX / GRID.size),
];
const box = (c: Ctx, P: Palette, x: number, y: number, s: number, lit: number, px = 1) => K.slab(c, P, x - s / 2, y - s / 2, s, s, lit, s * 0.075, px);

// ---------------------------------------------------------------- the blocks

const BLOCKS: Block[] = [
  {
    id: 'stage',
    name: 'The stage',
    from: 'Pilot 1.1 to 1.7, every shot; chip-v3 scenes/kit.ts, stage',
    use: 'const stage = stageFor(P);  stage(c, f, { intensity: LOW, glow: 0.8 }, () => subject())',
    seconds: 14,
    still: 8.4,
    paint(c, f, k) {
      const up = K.during(f.t, 4.6, 11, 1.4, 1.4);
      show(c, f, k, { intensity: lerp(K.LOW, 0.62, up), glow: lerp(0.55, 1, up) }, () => {
        K.spark(c, k.P, CX, CY, 1 + 0.25 * up);
        label(c, f, k, 'the air, low: most shots', CX, 585, 1 - seg(up, 0, 0.4));
        label(c, f, k, 'the air, up: a spectacle', CX, 585, seg(up, 0.6, 1));
      });
    },
  },
  {
    id: 'spark',
    name: 'The light the eye follows',
    from: 'Pilot 1.1, 1.2 and 1.7 (spark, its tail, the drops); chip-v3 2.2 (the products)',
    use: 'comet(c, P, path, u);  spark(c, P, ...path(u));  bead(c, P, x, y)',
    seconds: 11,
    still: 2.25,
    paint(c, f, k) {
      const { t } = f;
      const fly = seg(t, 1.2, 2.7, ease.io);
      const rows = [0, 1, 2, 3, 4, 5].map((i) => ({ y: 150 + i * 62, leaves: 4.3 + i * 0.52 }));
      show(c, f, k, { glow: 0.7 }, () => {
        K.comet(c, k.P, FLY, fly);
        // small lights wait in a column, and one by one are carried to it
        let fed = 0;
        for (const { y, leaves } of rows) {
          const go = seg(t, leaves, leaves + 1.15, ease.io);
          K.bead(c, k.P, 330, y, 0.7, 0.4 * seg(t, 3.3, 3.9) * (1 - seg(t, leaves - 0.1, leaves + 0.15)));
          if (go > 0 && go < 1) K.bead(c, k.P, lerp(330, 1150, go), lerp(y, 300, ease.in(go)), 1, Math.sin(Math.PI * go) ** 0.6);
          fed += K.pulse(t, leaves + 0.95, leaves + 1.75);
        }
        const [x, y] = FLY(fly);
        K.spark(c, k.P, x, y, (1 + 0.5 * Math.sin(Math.PI * fly)) * (1 + 0.16 * fed));
      });
    },
  },
  {
    id: 'arrivals',
    name: 'Arrivals',
    from: 'Pilot 1.1 (the ring), 1.2 (the landing, the light going in), 1.5 (the answer)',
    use: 'ripple(c, P, x, y, seg(t, at, at + 1.35, ease.out));  landing(...);  flash(c, P, x, y, seg(t, at, at + 0.9))',
    seconds: 11,
    still: 7.55,
    paint(c, f, k) {
      const { t } = f;
      const P = k.P;
      show(c, f, k, { glow: 0.7 }, () => {
        // born: one ring leaves it, and it settles
        const born = seg(t, 0.9, 1.2, ease.out);
        K.ripple(c, P, 360, CY, seg(t, 1.0, 2.35, ease.out), 24, 230);
        K.spark(c, P, 360, CY, 0.8 + 0.8 * (1 - seg(t, 1.0, 2.0, ease.out)), born);
        label(c, f, k, 'ripple', 360, 560, seg(t, 1.0, 1.6));
        // down on a surface: one ripple along it
        const fall = seg(t, 3.0, 3.9, ease.in);
        level(c, P, 600, 1000, 400, seg(t, 2.4, 3.0));
        K.landing(c, P, 800, 400, seg(t, 3.85, 4.8, ease.out));
        K.spark(c, P, 800, lerp(130, 400, fall), 0.7, seg(t, 2.8, 3.1));
        label(c, f, k, 'landing', 800, 560, seg(t, 3.9, 4.5));
        // going in: it hangs, a held breath, and one flash
        const found = 7.3;
        K.spark(c, P, 1240, CY, 0.85 * (1 - 0.8 * seg(t, found - 0.3, found, ease.in)), seg(t, 5.4, 5.9) * (1 - seg(t, found - 0.06, found + 0.1)));
        K.flash(c, P, 1240, CY, seg(t, found - 0.03, found + 0.85), 330);
        label(c, f, k, 'flash', 1240, 560, seg(t, found, found + 0.6));
      });
    },
  },
  {
    id: 'lead',
    name: 'Lead the eye',
    from: 'Pilot 1.2 (the building wakes outwards), 1.3 (all but one go dim), 1.7; the wall (cards come up in turn)',
    use: 'lamp(c, P, x, y, w, h, outward(t, from, d) * letGoOfOthers(t, later, near));  + crest(t, from, d)',
    seconds: 12,
    still: 1.72,
    paint(c, f, k) {
      const { t } = f;
      const P = k.P;
      const far = (i: number) => Math.abs(i - (SLITS.n - 1) / 2);
      const lit = (i: number) => K.outward(t, 1.2, far(i)) * (i === SLITS.hot ? 1 : K.letGoOfOthers(t, 6.2, 1 - Math.min(1, Math.abs(i - SLITS.hot) / 11)));
      let mean = 0;
      for (let i = 0; i < SLITS.n; i++) mean += lit(i) / SLITS.n;
      show(c, f, k, { glow: 0.45 + 0.5 * mean }, () => {
        K.haze(c, CX, CY + 96, 700, 44, P.halo, 0.34 * mean);
        K.slab(c, P, CX - 590, CY - 82, 1180, 164, 0, 7);
        for (let i = 0; i < SLITS.n; i++) {
          K.lamp(c, P, slitX(i), CY, SLITS.w, SLITS.h, lit(i));
          // the wave of light, as it passes: for a moment it burns brighter than it will rest
          K.glow(c, slitX(i), CY, 110, P.pale, 0.42 * K.crest(t, 1.2, far(i)));
        }
        label(c, f, k, 'outwards, from where the eye is', CX, 560, seg(t, 1.3, 1.9) * (1 - seg(t, 5.4, 5.9)));
        label(c, f, k, 'the others let go: the light points first', CX, 560, seg(t, 6.3, 6.9));
      });
    },
  },
  {
    id: 'line',
    name: 'A line of light',
    from: "Pilot 1.2 (the phone's outline, one stroke); chip-v3 7.3 (threads), 4.8 (the beam)",
    use: "lightLine(c, P, points, seg(t, a, b, ease.io));  lightLine(c, P, way, u, 1, 'beam')",
    seconds: 10,
    still: 5.1,
    paint(c, f, k) {
      const { t } = f;
      show(c, f, k, { glow: 0.6 }, () => {
        K.lightLine(c, k.P, OUTLINE, seg(t, 0.7, 2.6, ease.io));
        label(c, f, k, 'drawn in one stroke', 470, 560, seg(t, 1.2, 1.8));
        const head = K.lightLine(c, k.P, WAY, seg(t, 3.4, 6.4, ease.sine), 1, 'beam');
        K.glow(c, head[0], head[1], 46, k.P.pale, 0.5 * seg(t, 3.4, 3.6) * (1 - seg(t, 6.3, 6.9)));
        label(c, f, k, 'a beam, on its way', 1125, 560, seg(t, 3.8, 4.4));
      });
    },
  },
  {
    id: 'zoom',
    name: 'Zoom through scale',
    from: 'Pilot 1.3 (building to chip, one continuous zoom); chip-v3 6.4 (the same, in the hand)',
    use: 'zoomThrough(c, [portal(at, to, times), ...], zoomLegs(t, legs), [picture0, picture1, ...])',
    seconds: 13,
    still: 4.5,
    paint(c, f, k) {
      const { t } = f;
      const P = k.P;
      const z = K.zoomLegs(t, [[2.4, 5.8], [5.8, 9.2]]);
      const wake = seg(t, 0.7, 1.5, ease.out);
      show(c, f, k, { glow: lerp(0.7, 0.95, seg(z, 1.5, 2)) }, () => {
        const { j, into } = K.zoomThrough(c, PORTALS, z, [
          (px) => {
            for (let i = 0; i < ROW.n; i++) {
              const x = CX + (i - 3) * ROW.pitch;
              // the light leads the eye: the others go dim before the camera moves
              const here = i === ROW.hot ? 1 : K.letGoOfOthers(t, 1.3, 1 - Math.abs(i - ROW.hot) / 4, 0.3);
              c.save();
              c.globalAlpha *= here;
              if (i === ROW.hot) K.haze(c, x, CY, 150, 150, P.halo, 0.3 * wake);
              box(c, P, x, CY, ROW.size, i === ROW.hot ? wake : 0, px);
              c.restore();
            }
          },
          (px) => {
            box(c, P, CX, CY, BOX, lerp(1, 0.12, seg(z, 0.45, 1)), px);
            for (let r = 0; r < GRID.n; r++)
              for (let q = 0; q < GRID.n; q++) {
                const hot = r === GRID.hot[0] && q === GRID.hot[1];
                // they arrive from the one the camera is heading for, outwards
                const d = Math.hypot(r - GRID.hot[0], q - GRID.hot[1]);
                c.save();
                c.globalAlpha *= seg(z, 0.3 + 0.06 * d, 0.62 + 0.06 * d, ease.out);
                box(c, P, CX + (q - 1.5) * GRID.pitch, CY + (r - 1.5) * GRID.pitch, GRID.size, hot ? 1 : 0, px);
                c.restore();
              }
          },
          (px) => {
            box(c, P, CX, CY, BOX, lerp(1, 0.1, seg(z, 1.45, 2)), px);
            at(c, CX, CY, () => K.twinkle(c, P, FIELD, BOX * 0.78, f.film, seg(z, 1.5, 2.0), 0.5));
          },
        ]);
        if (j === 0) K.throughLight(c, P, into, 0.16);
      });
    },
  },
  {
    id: 'field',
    name: 'A field that flickers, and the lean in',
    from: 'Pilot 1.4 (the switches appear and the camera leans in), 1.5, 1.6',
    use: 'lean(c, CX, CY, lerp(1, 1.2, seg(t, a, b, ease.io)), () => twinkle(c, P, lattice(46, seed), side, f.film, amount, busy))',
    seconds: 13,
    still: 8.3,
    paint(c, f, k) {
      const { t } = f;
      const P = k.P;
      const alive = seg(t, 1.5, 3.2);
      const all = K.pulse(t, 6.8, 10.2);
      show(c, f, k, { intensity: lerp(K.LOW, 0.42, all), glow: 0.9 }, () => {
        K.lean(c, CX, CY, lerp(1, 1.2, seg(t, 1.3, 4.9, ease.io)), () => {
          K.haze(c, CX, CY, 420, 420, P.halo, 0.22 * (1 + 0.3 * all));
          K.shade(c, CX, CY + 12, 290, 290, P.bg0, 0.75);
          box(c, P, CX, CY, 400, 0.25 + 0.2 * all);
          at(c, CX, CY, () => K.twinkle(c, P, FIELD, 330, f.film, alive, 0.5 + 0.4 * all));
        });
      });
    },
  },
  {
    id: 'pour',
    name: 'A flow that pours',
    from: 'Pilot 1.6 (the switches pour out across the world, and blaze); chip-v3 3.1 (sand)',
    use: 'pour(c, P, pourOf(targets, seed, order), { t, film: f.film, window: [3.1, 6.9], from: [x, y], size })',
    seconds: 13,
    still: 3.4,
    paint(c, f, k) {
      const { t } = f;
      const P = k.P;
      const window: [number, number] = [1.3, 5.3];
      const pouring = seg(t, window[0], window[0] + 0.6) * (1 - seg(t, window[1] - 0.8, window[1]));
      const blaze = seg(t, 6.6, 8.1, ease.io);
      const drain = seg(t, 10.2, 11.9, ease.io);
      show(c, f, k, { intensity: lerp(K.LOW, 0.5, blaze * (1 - drain)), glow: 0.9 }, () => {
        K.haze(c, DISC.x, DISC.y, 520, 360, P.halo, 0.3 * blaze * (1 - drain));
        K.pour(c, P, POUR, { t, film: f.film, window, from: [300, CY], spread: 34, size: DISC.step * 0.5, blaze: blaze * (1 - drain), drain });
        K.haze(c, 300, CY, 170, 170, P.halo, 0.22 + 0.2 * pouring);
        box(c, P, 300, CY, 120, 0.5 + 0.5 * pouring);
      });
    },
  },
  {
    id: 'number',
    name: 'Numbers',
    from: 'Pilot 1.6 (the count to 336 billion); chip-v3 2.2, 4.4 (figures; the picture follows the hand)',
    use: 'bigNumber(c, P, counted(n, ease.quadOut(seg(t, a, b))), n, CX, y, 96, shown, landed);  figures(c, P, str, x, y, 38)',
    seconds: 13,
    still: 5.74,
    paint(c, f, k, mem) {
      const { t } = f;
      const P = k.P;
      const N = 336_000_000_000;
      const count: [number, number] = [0.9, 2.55];
      const landed = seg(t, count[1], count[1] + 0.45, ease.quadOut);
      // a handle that jumps, the way a hand does, and the picture that glides after it
      const hand = t < 5.6 ? 0.18 : t < 7.6 ? 0.86 : t < 9.4 ? 0.42 : 0.7;
      const glide = K.follow((mem.glide ??= K.followed(hand)) as K.Followed, hand, f, 9);
      const row = seg(t, 3.6, 4.3, ease.out);
      const [x0, x1, y] = [520, 1080, 500];
      show(c, f, k, { intensity: lerp(K.LOW, 0.42, landed), glow: 0.9 }, () => {
        K.bigNumber(c, P, K.counted(N, ease.quadOut(seg(t, count[0], count[1]))), N, CX, 300, K.size(f, 96, 30), seg(t, 0.5, 0.9), landed);
        level(c, P, x0 - 60, x1 + 60, y, row);
        K.figures(c, P, (glide * 100).toFixed(1), CX, y - 44, K.size(f, 38, 14), row);
        K.hairline(c, P, 0.8 * row, 1.5);
        c.beginPath();
        c.arc(lerp(x0, x1, hand), y, 13, 0, TAU);
        c.stroke();
        K.bead(c, P, lerp(x0, x1, glide), y, 0.8, row);
        label(c, f, k, 'the hand jumps; the picture glides after it', CX, y + 62, row);
      });
    },
  },
  {
    id: 'type',
    name: 'Labels and type',
    from: 'Pilot 1.7 (the stations\' names); chip-v3 4.11 (a name and what it is), 5.3 (labels on a hairline)',
    use: "named(c, P, f, 'ASML', 'the Netherlands', x, y, a);  tag(c, 'one layer', x, y, P.pale, a);  serif(c, P, str, x, y, size(f, 38))",
    seconds: 10,
    still: 5,
    paint(c, f, k) {
      const { t } = f;
      const P = k.P;
      const fs = K.size(f, 14, 10.5);
      show(c, f, k, { glow: 0.5 }, () => {
        // (laid out with room to spare: on a small screen type keeps a size it can be read at, and so grows)
        K.named(c, P, f, 'Newsreader', 'a name, and what it is', 430, 230, seg(t, 0.6, 1.2, ease.out), 60);
        // a label on a hairline bracket
        const b = seg(t, 2.0, 2.7, ease.out);
        K.hairline(c, P, 0.8 * b);
        K.stroke(c, 888, 190, 900, 190);
        K.stroke(c, 900, 190, 900, 310);
        K.stroke(c, 900, 310, 888, 310);
        K.tag(c, 'Instrument Sans', 924, 238, P.pale, 0.9 * b, 'left', fs);
        K.tag(c, 'for a label', 924, 238 + fs * 2, P.dim, 0.9 * b, 'left', fs);
        K.serif(c, P, 'Words in the picture.', CX, 480, K.size(f, 40, 16), seg(t, 3.4, 4.0, ease.out));
      });
    },
  },
  {
    id: 'shots',
    name: 'From shot to shot',
    from: 'Pilot 1.2 to 1.5 and 1.7 (cuts on one air; 1.7 opens on 1.6 and lets it go); chip-v3 2.1, 3.1',
    use: 'houseShot(plan(id), paint, { cut: true });  letGo(c, seg(t, 0.4, 1.6, ease.io), () => lastPictureOfTheShotBefore())',
    seconds: 13,
    still: 9.2,
    paint(c, f, k) {
      const { t } = f;
      const P = k.P;
      const [CUT1, CUT2] = [4.2, 8.2];
      const row = (at: number) => {
        for (let i = 0; i < 5; i++) {
          const d = Math.abs(i - 2);
          c.save();
          c.globalAlpha *= K.outward(at, 0.2, d, 0.12, 0.7);
          box(c, P, CX + (i - 2) * 190, CY, 130, i === 2 ? 0.8 : 0);
          c.restore();
        }
      };
      show(c, f, k, { glow: t < CUT1 ? 0.6 : 0.8 }, () => {
        if (t < CUT1) {
          K.lightLine(c, P, OUTLINE.map(([x, y]): Pt => [x + 330, y]), seg(t, 0.7, 2.6, ease.io));
        } else if (t < CUT2) {
          row(t - CUT1);
        } else {
          // it opens on the row exactly as it was left, and lets it go while its own subject arrives
          K.letGo(c, seg(t, CUT2 + 0.5, CUT2 + 1.9, ease.io), () => row(99));
          K.ripple(c, P, CX, CY, seg(t, CUT2 + 1.3, CUT2 + 2.65, ease.out));
          K.spark(c, P, CX, CY, 1 + 0.9 * (1 - seg(t, CUT2 + 1.3, CUT2 + 2.3, ease.out)), seg(t, CUT2 + 1.2, CUT2 + 1.5, ease.out));
        }
        const said = t < CUT1 ? 'shot one' : t < CUT2 ? 'shot two: a cut, and the air has not moved' : 'shot three: opens on shot two, and lets it go';
        label(c, f, k, said, CX, 585);
      });
    },
  },
  {
    id: 'awake',
    name: 'Asleep and awake, out of the dark',
    from: "The homepage wall, every card (src/home/wall.ts); the chip's card (topics/chip-v3/tile.ts)",
    use: 'const v = springTo(spring, over ? 1 : 0, dt);  scene(v);  intoDark(c, face, x0, 0, x1, 0)',
    seconds: 13,
    still: 7.5,
    paint(c, f, k) {
      const { t } = f;
      const P = k.P;
      // (the wall steps its spring a frame at a time; here it is stepped from the loop's start, so any moment can be photographed)
      const s = K.asleep();
      let clock = f.film - t;
      for (let at = 0; at < t; at += 1 / 60) {
        const v = K.springTo(s, at > 3.6 && at < 8.6 ? 1 : 0, 1 / 60);
        clock += (1 + 0.8 * v) / 60;
      }
      const v = s.v;
      const breath = lerp(0.9 + 0.07 * Math.sin(clock * 0.55), 1.1 + 0.04 * Math.sin(clock * 0.9), v);
      show(c, f, k, { intensity: lerp(K.LOW, 0.44, v), glow: lerp(0.5, 1, v) }, () => {
        // asleep it only breathes, a few points at work in its middle; awake, every one of them
        K.lean(c, 1090, CY, 1 + 0.05 * v, () => {
          K.haze(c, 1090, CY, 470, 470, P.halo, 0.22 * breath);
          box(c, P, 1090, CY, 440, 0.25 * breath);
          at(c, 1090, CY, () => K.twinkle(c, P, FIELD, 364, clock, lerp(0.36, 1, v), lerp(0.2, 0.56, v)));
        });
        // the dark face, and the scene coming up out of it
        K.intoDark(c, P.bg0, 1600 * lerp(0.36, 0.3, v), 0, 1600 * (lerp(0.36, 0.3, v) + 0.3), 0);
        K.serif(c, P, 'Asleep', 150, 340, K.size(f, 76, 24), 1 - seg(v, 0.1, 0.5), 'left', P.ink, 500);
        K.serif(c, P, 'Awake', 150, 340, K.size(f, 76, 24), seg(v, 0.5, 0.9), 'left', P.ink, 500);
      });
    },
  },
];

// ---------------------------------------------------------------- the page

interface Hung {
  block: Block;
  /** Its own stage: each block is its own small film, with its own air. */
  kit: Kit;
  cv: HTMLCanvasElement;
  c: Ctx;
  seen: boolean;
  mem: Record<string, unknown>;
  last: number;
  ms: number[];
}

declare global {
  interface Window {
    __kit?: {
      ready(): boolean;
      list(): string[];
      /** Hold every block at the moment its still is taken, or all at `at` seconds (true); or let them run (false). */
      freeze(on: boolean, at?: number): void;
      palette(name: string): void;
      /** Milliseconds each block's recent frames took to paint, on average. */
      paint(): Record<string, number>;
    };
  }
}

export function renderKit(host: HTMLElement): () => void {
  const root = h('main', 'kit', host);
  const top = h('header', 'kit-top', root);
  const head = h('div', '', top);
  h('a', 'kit-back', head, '‹ all topics').setAttribute('href', '#/');
  h('h1', '', head, 'The house kit');
  h('p', 'kit-note', head, 'What already works on screen in the pilot’s Chapter 1, the chip film and the wall, as blocks a new topic starts from. Each takes a palette: colour changes, the style does not. See docs/house-kit.md.');
  const picker = h('div', 'kit-palettes', top);
  h('span', '', picker, 'Palette');
  const buttons = Object.keys(PALETTES).map((name) => {
    const b = h('button', '', picker, name === 'chip' ? 'Chip (the pilot)' : 'Warm (this page only)');
    b.type = 'button';
    b.addEventListener('click', () => choose(name));
    return [name, b] as const;
  });

  const grid = h('div', 'kit-grid', root);
  const hung: Hung[] = BLOCKS.map((block) => {
    const fig = h('figure', 'kit-block', grid);
    fig.id = `kit-${block.id}`;
    const cv = h('canvas', '', fig);
    cv.setAttribute('role', 'img');
    cv.setAttribute('aria-label', block.name);
    const cap = h('figcaption', '', fig);
    h('div', 'kit-name', cap, block.name);
    h('div', 'kit-from', cap, block.from);
    h('pre', 'kit-use', cap, block.use);
    return { block, kit: { P: K.CHIP_PALETTE, stage: K.stageFor(K.CHIP_PALETTE) }, cv, c: cv.getContext('2d')!, seen: false, mem: {}, last: -1, ms: [] };
  });

  let on = 'chip';
  let frozen = prefersReducedMotion();
  let heldAt: number | undefined;
  let fontsIn = false;
  let dirty = true;
  const start = performance.now();

  function choose(name: string) {
    const P = PALETTES[name] ?? K.CHIP_PALETTE;
    on = PALETTES[name] ? name : 'chip';
    for (const q of hung) q.kit = { P, stage: K.stageFor(P) };
    for (const [n, b] of buttons) b.setAttribute('aria-pressed', String(n === name));
    const rgb = (hex: string) => hexToRgb(hex).join(', ');
    for (const [key, value] of [['--bg0', P.bg0], ['--bg1', P.bg1], ['--ink', P.ink], ['--dim', P.dim], ['--glow', rgb(P.pale)], ['--halo', rgb(P.halo)]]) root.style.setProperty(key, value);
    document.body.style.setProperty('--kit-bg', `radial-gradient(ellipse 90% 800px at 50% 0%, ${P.bg1}, ${P.bg0} 70%) no-repeat ${P.bg0}`);
    dirty = true;
  }
  choose('chip');

  const fit = () => {
    for (const q of hung) {
      const w = Math.round(q.cv.clientWidth * Math.min(devicePixelRatio || 1, BUDGET.maxPixelRatio));
      if (!w || q.cv.width === w) continue;
      q.cv.width = w;
      q.cv.height = Math.round((w * 660) / 1600);
    }
    dirty = true;
  };
  const watch = new IntersectionObserver((entries) => {
    for (const e of entries) hung.find((q) => q.cv === e.target)!.seen = e.isIntersecting;
    dirty = true;
  }, { rootMargin: '80px' });
  hung.forEach((q) => watch.observe(q.cv));
  addEventListener('resize', fit);
  fit();
  void Promise.allSettled([document.fonts.load('440 40px "Newsreader Variable"'), document.fonts.load('600 14px "Instrument Sans Variable"')]).then(() => {
    fontsIn = true;
    dirty = true;
  });

  const paint = (q: Hung, clock: number) => {
    const { block, cv, c } = q;
    const t = frozen ? Math.min(heldAt ?? block.still, block.seconds) : clock % block.seconds;
    if (t < q.last) q.mem = {};
    q.last = t;
    const k = cv.width / 1600;
    const f: Frame = { t, duration: block.seconds, life: frozen ? t : clock, film: frozen ? t : clock, k, scale: cv.clientWidth / 1600, reduced: false, live: !frozen };
    const began = performance.now();
    c.setTransform(k, 0, 0, k, 0, 0);
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
    c.clearRect(0, 0, 1600, 900);
    block.paint(c, f, q.kit, q.mem);
    q.ms.push(performance.now() - began);
    if (q.ms.length > 120) q.ms.shift();
  };
  let raf = 0;
  const tick = () => {
    raf = requestAnimationFrame(tick);
    const clock = (performance.now() - start) / 1000;
    if (frozen && !dirty) return;
    for (const q of hung) if (q.seen || (frozen && dirty)) paint(q, clock);
    dirty = false;
  };
  raf = requestAnimationFrame(tick);

  const onKey = (e: KeyboardEvent) => {
    if (e.key.toLowerCase() !== 'p' || e.metaKey || e.ctrlKey || e.altKey) return;
    choose(on === 'chip' ? 'warm' : 'chip');
  };
  addEventListener('keydown', onKey);

  window.__kit = {
    ready: () => fontsIn && hung.every((q) => q.cv.width > 0),
    list: () => BLOCKS.map((b) => b.id),
    freeze: (on, at) => {
      frozen = on;
      heldAt = at;
      for (const q of hung) q.mem = {};
      dirty = true;
      if (on) for (const q of hung) paint(q, 0);
    },
    palette: choose,
    paint: () => Object.fromEntries(hung.map((q) => [q.block.id, q.ms.length ? q.ms.reduce((a, b) => a + b, 0) / q.ms.length : 0])),
  };

  return () => {
    cancelAnimationFrame(raf);
    watch.disconnect();
    removeEventListener('resize', fit);
    removeEventListener('keydown', onKey);
    document.body.style.removeProperty('--kit-bg');
    delete window.__kit;
    root.remove();
  };
}
