import { clamp, ease, lerp, prng, rgba, seg, TAU, W, type Ctx } from '../../../src/engine/draw';
import { glow } from '../../../src/engine/house';
import type { Scene } from '../../../src/engine/types';
import { beast, CREW, drawCrew, drawHerd, dust, ground, HERD, placeBeast, rider, Trail, type HerdView } from '../herd';
import { air, C, framed, shot, timesOf } from '../look';
import { turnStampede } from '../moments/turn';

const AR = air(6, [1250, 280], 950);
/** Night: the same air, barely lit. */
const AN = air(7, [800, 300], 700);

const T41 = timesOf('4.1', { 2: 5.5 });
const T42 = timesOf('4.2', { 2: 2.0 });
const T43 = timesOf('4.3', { 1: 3.6 });
const T44 = timesOf('4.4', { 1: 3.6 });
const T46 = timesOf('4.6', { 0: 3.4 }, 0.4, 2.4);

const night = (c: Ctx, a: number) => {
  c.fillStyle = rgba(C.night, a);
  c.fillRect(0, 0, W, 900);
};

// ---------------------------------------------------------------- the river

const STRAIGHT = new Trail([[-1600, 330], [3200, 330]]);
const RIVER_X = (y: number) => 760 + (y / 640) * 70;
const RIVER_W = 90;
function river(c: Ctx, life: number) {
  c.fillStyle = '#24160F';
  c.beginPath();
  c.moveTo(RIVER_X(-20) - RIVER_W, -20);
  c.lineTo(RIVER_X(660) - RIVER_W, 660);
  c.lineTo(RIVER_X(660) + RIVER_W, 660);
  c.lineTo(RIVER_X(-20) + RIVER_W, -20);
  c.fill();
  // the banks
  c.strokeStyle = rgba(C.dust, 0.35);
  c.lineWidth = 1.5;
  for (const side of [-1, 1]) {
    c.beginPath();
    c.moveTo(RIVER_X(-20) + side * RIVER_W, -20);
    c.lineTo(RIVER_X(660) + side * RIVER_W, 660);
    c.stroke();
  }
  // the current: slow lines going downstream
  c.strokeStyle = rgba(C.water, 0.35);
  c.lineWidth = 1.2;
  const r = prng(3);
  for (let i = 0; i < 26; i++) {
    const off = (r() - 0.5) * 1.6 * RIVER_W;
    const y = ((r() * 700 + life * 22) % 700) - 30;
    c.beginPath();
    c.moveTo(RIVER_X(y) + off, y);
    c.lineTo(RIVER_X(y + 26) + off, y + 26);
    c.stroke();
  }
}
const inRiver = (x: number, y: number) => clamp((RIVER_W + 6 - Math.abs(x - RIVER_X(y))) / 22);

// ---------------------------------------------------------------- the bed ground

const BED = (() => {
  const r = prng(9);
  return HERD.map(() => {
    const u = Math.sqrt(r());
    const a = r() * TAU;
    return { x: 800 + Math.cos(a) * u * 300, y: 320 + Math.sin(a) * u * 105, a: r() * TAU };
  });
})();

function bedded(c: Ctx, life: number, a = 1) {
  c.save();
  c.globalAlpha *= a;
  HERD.forEach((b, i) => {
    const p = BED[i];
    beast(c, p.x, p.y + Math.sin(life * 0.5 + b.ph) * 0.4, p.a, b.size * 0.95, C.beastDim, C.horn);
  });
  c.restore();
}

// ---------------------------------------------------------------- the mill

const MILL = { x: 800, y: 330 };
function mill(c: Ctx, t: number, stopAt: number, life: number) {
  const u = clamp(t / stopAt);
  const rad = lerp(150, 92, ease.io(u));
  const w0 = 200 / 150;
  const theta0 = (w0 * stopAt * (1 - (1 - u) ** 3)) / 3 + w0 * 1.5;
  const L = 880;
  HERD.forEach((b) => {
    const d = b.lag * L;
    const th = theta0 - d / rad;
    const r = rad + b.side * lerp(26, 18, u) + (d / (TAU * rad)) * lerp(10, 34, u);
    const wob = (1 - u) * Math.sin(life * 6 + b.ph) * 2;
    beast(c, MILL.x + Math.cos(th) * (r + wob), MILL.y + Math.sin(th) * (r + wob), th + Math.PI / 2, b.size, C.beastDim, C.horn);
  });
  return 1 - u;
}

/** Chapter 4: When it goes wrong */
export const ch4: Record<string, Scene> = {
  // A wide brown river. The leaders wade in and swim; the line follows them, bending with the current, and climbs out.
  '4.1': (ctx) =>
    shot(
      ctx,
      T41,
      (c, f) =>
        framed(c, f, AR, 0.3, () => {
          river(c, f.life);
          const go = seg(f.t, T41.at[2] + 0.3, T41.at[2] + 6.5, ease.sine);
          const view: HerdView = {
            trail: STRAIGHT,
            head: 1600 + 640 + 760 * go,
            length: 820,
            width: 30,
            life: f.life,
            leaders: 1,
            place: (x, y) => {
              const wet = inRiver(x, y);
              return { x, y: y + 26 * wet, wet };
            },
          };
          drawHerd(c, view);
          drawCrew(c, view, { lit: (r) => (r.role === 'point' ? 0.9 : 0.3), alpha: (r) => (r.role === 'boss' || r.role === 'wrangler' ? 0 : 1) });
        }),
      { cut: true },
    ),

  // Darkness. The herd lies still. Two riders circle it in opposite directions; a soft, wordless song.
  '4.2': (ctx) =>
    shot(
      ctx,
      T42,
      (c, f) =>
        framed(c, f, AN, 0.15, () => {
          const dark = seg(f.t, 0, T42.at[0] + 1.2, ease.io);
          bedded(c, f.life);
          night(c, 0.55 * dark);
          const riders = seg(f.t, T42.at[2], T42.at[2] + 1, ease.out);
          for (const dir of [1, -1]) {
            const a = dir * f.life * 0.16 + (dir > 0 ? 0 : Math.PI);
            const x = 800 + Math.cos(a) * 360;
            const y = 320 + Math.sin(a) * 150;
            c.save();
            c.globalAlpha *= riders;
            rider(c, x, y, a + (dir * Math.PI) / 2, 0.8);
            // a little light around each, for the song
            glow(c, x, y, 70, C.violet, 0.25 + 0.1 * Math.sin(f.life * 2 + dir));
            c.restore();
          }
        }),
      { cut: true },
    ),

  // A lightning flash freezes the herd for an instant. Then everything runs.
  '4.3': (ctx) =>
    shot(ctx, T43, (c, f) =>
      framed(c, f, AN, 0.15, () => {
        const flashAt = T43.at[1] + 1.4;
        const run = seg(f.t, flashAt + 0.3, flashAt + 3.2, ease.in);
        const view: HerdView = { trail: STRAIGHT, head: 1600 + 900 + 500 * run * run, length: 880, width: 34, life: f.life, run };
        // each animal gets up and runs, the leaders first
        HERD.forEach((b, i) => {
          const k = clamp(run * 1.6 - b.lag * 0.6);
          const bed = BED[i];
          const p = placeBeast(b, view);
          const x = lerp(bed.x, p.x, k);
          const y = lerp(bed.y, p.y, k);
          beast(c, x, y, k > 0.05 ? p.a : bed.a, b.size, C.beastDim, C.horn);
        });
        if (run > 0) dust(c, 700, 330, 600, 140, 0.3 * run);
        night(c, 0.55);
        // one flash: up fast, down over half a second (a single flash, well under the limits)
        const flash = f.t < flashAt ? 0 : Math.max(0, 1 - (f.t - flashAt) / 0.6);
        if (flash > 0) {
          c.fillStyle = rgba('#E8E4FF', 0.32 * flash);
          c.fillRect(0, 0, W, 900);
          c.strokeStyle = rgba('#FFFFFF', 0.85 * flash);
          c.lineWidth = 2.5;
          c.beginPath();
          c.moveTo(1180, 0);
          c.lineTo(1150, 60);
          c.lineTo(1190, 90);
          c.lineTo(1140, 170);
          c.lineTo(1175, 200);
          c.lineTo(1130, 270);
          c.stroke();
        }
      }),
    ),

  // Two riders sprint along the side of the running herd toward its front.
  '4.4': (ctx) =>
    shot(
      ctx,
      T44,
      (c, f) =>
        framed(c, f, AN, 0.15, () => {
          const view: HerdView = { trail: STRAIGHT, head: 1600 + 1300, length: 980, width: 34, life: f.life, run: 1, leaders: 0.6 };
          ground(c, f.life, 160);
          drawHerd(c, view);
          dust(c, 600, 330, 700, 150, 0.3);
          const race = seg(f.t, T44.at[1] + 0.3, T44.at[1] + 3.6, ease.io);
          drawCrew(c, view, {
            crew: [
              { ...CREW[3], lag: lerp(0.62, 0.02, race), side: 1.2 },
              { ...CREW[5], lag: lerp(0.72, 0.08, race), side: 1.9 },
            ],
            lit: () => 1,
          });
          night(c, 0.4);
        }),
      { cut: true },
    ),

  // Turn the stampede: drag the leaders into a curve; the line winds into a circle.
  '4.5': (ctx) => {
    ctx.look('house');
    ctx.cut();
    ctx.cue(0, 0.3);
    ctx.touch(turnStampede(ctx));
  },

  // The circle slows, tightens, and stops. Dust settles. Silence.
  '4.6': (ctx) =>
    shot(
      ctx,
      T46,
      (c, f) =>
        framed(c, f, AN, 0.15, () => {
          const moving = mill(c, f.t, T46.at[1] + 1.5, f.life);
          dust(c, MILL.x, MILL.y, 420, 260, 0.35 * moving + 0.05);
          night(c, 0.35);
        }),
      { cut: true },
    ),
};
