import { clamp, ease, lerp, mixHex, prng, rgba, seg, TAU, W, type Ctx } from '../../../src/engine/draw';
import { glow } from '../../../src/engine/house';
import type { Scene } from '../../../src/engine/types';
import { haze } from '../../../src/engine/house';
import { beast, CREW, drawCrew, drawHerd, dust, ground, HERD, LEADERS, placeBeast, rider, Trail, type HerdView, type Placed } from '../herd';
import { air, C, framed, shot, timesOf } from '../look';
import { overhead } from './common';
import { AH } from './ch2';

const AR = air(6, [1250, 280], 950);
/** Night: the same air, barely lit. */
const AN = air(7, [800, 300], 700);

const T41 = timesOf('4.1', { 1: 2.6, 2: 2.6 });
const T42 = timesOf('4.2', { 1: 2.4, 2: 1.0 });
const T43 = timesOf('4.3', { 0: 3.0, 1: 3.2, 3: 4.0 });
const T44 = timesOf('4.4', { 0: 3.4 }, 0.6, 2.0);
const T45 = timesOf('4.5', { 0: 1.6, 1: 2.0 });
const T46 = timesOf('4.6', { 1: 3.6 });
const T47 = timesOf('4.7', { 1: 3.6 });
const T48 = timesOf('4.8', { 0: 2.6, 1: 3.4, 2: 0.6 }, 0.4, 2.4);

const night = (c: Ctx, a: number) => {
  c.fillStyle = rgba(C.night, a);
  c.fillRect(0, 0, W, 900);
};

// ---------------------------------------------------------------- the river

const STRAIGHT = new Trail([[-1600, 330], [3200, 330]]);
const RIVER_X = (y: number) => 760 + (y / 640) * 70;
const RIVER_W = 90;
/** The river, `dx` along the stage; `speed` is how fast its current runs. */
function river(c: Ctx, life: number, dx = 0, speed = 22) {
  c.save();
  c.translate(dx, 0);
  c.fillStyle = '#4A3020';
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
  c.strokeStyle = rgba(mixHex(C.water, C.dust, 0.4), 0.55);
  c.lineWidth = 1.4;
  const r = prng(3);
  for (let i = 0; i < 26; i++) {
    const off = (r() - 0.5) * 1.6 * RIVER_W;
    const y = ((r() * 700 + life * speed * (0.8 + 0.4 * r())) % 700) - 30;
    c.beginPath();
    c.moveTo(RIVER_X(y) + off, y);
    c.lineTo(RIVER_X(y + 26) + off, y + 26);
    c.stroke();
  }
  c.restore();
}
const inRiver = (x: number, y: number) => clamp((RIVER_W + 6 - Math.abs(x - RIVER_X(y))) / 22);
/** Where the near bank is on the line the herd walks (y 330), measured along STRAIGHT. */
const BANK = 1600 + RIVER_X(330) - RIVER_W - 18;
const MID = 1600 + RIVER_X(330);
/** The leaders panic midstream and swim in a circle: the line runs into a loop. */
const LOOP_R = 52;
const LOOP = new Trail([
  [-1600, 330],
  ...Array.from({ length: 90 }, (_, i): [number, number] => {
    const ph = (i / 89) * TAU * 1.5;
    return [RIVER_X(330) + LOOP_R * Math.sin(ph), 330 - LOOP_R + LOOP_R * Math.cos(ph)];
  }),
]);
const current = (x: number, y: number) => {
  const wet = inRiver(x, y);
  return { x, y: y + 22 * wet, wet };
};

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


/** The herd as given (each animal's place), drawn as drawHerd draws it. */
function herdAt(c: Ctx, placed: Placed[], lit: number) {
  if (lit > 0) for (let i = 0; i < LEADERS; i++) glow(c, placed[i].x, placed[i].y, 34, C.sun, 0.42 * lit);
  for (let i = HERD.length - 1; i >= 0; i--) {
    const b = HERD[i];
    const p = placed[i];
    const tone = mixHex(C.beastDim, C.beast, 0.35 + 0.65 * b.tone);
    const leader = i < LEADERS;
    beast(c, p.x, p.y, p.a, b.size, leader ? mixHex(tone, C.hot, lit) : tone, leader ? mixHex(C.horn, '#FFFFFF', lit) : C.horn, p.wet);
  }
}

/** A horse from above, with an empty saddle and no rider's light. */
function horse(c: Ctx, x: number, y: number, a: number, s: number, wet: number, graze = 0) {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  c.scale(s, s);
  if (wet > 0) {
    c.strokeStyle = rgba(C.water, 0.6 * wet);
    c.lineWidth = 0.6;
    for (const k of [1, 1.5]) {
      c.beginPath();
      c.ellipse(0, 0, 11 * k, 5 * k, 0, 0, TAU);
      c.stroke();
    }
  }
  c.fillStyle = mixHex(C.beastDim, '#3A2430', 0.4);
  c.beginPath();
  c.ellipse(0, 0, 7.5, 2.6, 0, 0, TAU);
  c.fill();
  c.beginPath();
  c.ellipse(8.5 - 1.5 * graze, 0, 2.6, 1.4, 0, 0, TAU);
  c.fill();
  // the empty saddle
  c.fillStyle = '#8A5A3C';
  c.beginPath();
  c.roundRect(-2.4, -2.2, 4.2, 4.4, 1.2);
  c.fill();
  c.restore();
}

/** The mill (4.8): a straight run that winds into a tightening circle. */
const MILL = { x: 800, y: 310 };
const MILL_TURNS = 2.4;
const MILL_PATH = (() => {
  const pts: [number, number][] = [[-1600, MILL.y + 150]];
  const n = 240;
  for (let i = 0; i <= n; i++) {
    const ph = (i / n) * TAU * MILL_TURNS;
    const r = lerp(150, 78, i / n);
    pts.push([MILL.x + r * Math.sin(ph), MILL.y + r * Math.cos(ph)]);
  }
  return new Trail(pts);
})();
const MILL_IN = 1600 + MILL.x;

/** Chapter 4: What can go wrong */
export const ch4: Record<string, Scene> = {
  // Clouds gather on the horizon. Ahead, a wide brown river.
  '4.1': (ctx) =>
    shot(
      ctx,
      T41,
      (c, f) =>
        framed(c, f, AH, 0.3, () => {
          const ahead = seg(f.t, T41.at[2] + 0.2, T41.at[2] + 2.6, ease.out);
          if (ahead > 0) river(c, f.life, lerp(1000, 620, ahead));
          overhead(c, f, { crew: { lit: () => 0.35 } });
          const clouds = seg(f.t, T41.at[1] + 0.2, T41.at[1] + 2.6, ease.io);
          if (clouds > 0) {
            c.fillStyle = rgba('#0A0814', 0.45 * clouds);
            c.fillRect(0, 0, W, 900);
            for (let i = 0; i < 7; i++) haze(c, 120 + i * 230, lerp(-120, 20, clouds) + (i % 2) * 30, 260, 110, '#2A2238', 0.9 * clouds);
          }
        }),
      { cut: true },
    ),

  // The herd bunches at the bank. Brown water, fast.
  '4.2': (ctx) =>
    shot(
      ctx,
      T42,
      (c, f) =>
        framed(c, f, AR, 0.3, () => {
          const fast = seg(f.t, T42.at[2] + 0.2, T42.at[2] + 1.2, ease.io);
          river(c, f.life, 0, lerp(30, 90, fast));
          const bunch = seg(f.t, T42.at[1] + 0.2, T42.at[1] + 2.4, ease.io);
          const view: HerdView = { trail: STRAIGHT, head: lerp(BANK - 160, BANK, ease.out(seg(f.t, 0, T42.at[1] + 2.4))), length: lerp(820, 420, bunch), width: lerp(30, 64, bunch), life: f.life };
          drawHerd(c, view);
          drawCrew(c, view, { lit: () => 0.3, alpha: (r) => (r.role === 'boss' || r.role === 'wrangler' ? 0 : 1) });
        }),
      { cut: true },
    ),

  // The leaders swim; the line follows. Then the leaders turn back on themselves and the swimming herd
  // knots into a ring. A rider plunges in and breaks it; the line straightens toward the far bank.
  '4.3': (ctx) =>
    shot(
      ctx,
      T43,
      (c, f) =>
        framed(c, f, AR, 0.3, () => {
          river(c, f.life, 0, 60);
          const t = f.t;
          const L = 560;
          const swim = seg(t, T43.at[0] + 0.2, T43.at[0] + 3.0, ease.io);
          const knot = seg(t, T43.at[1] + 0.2, T43.at[1] + 3.2, ease.io);
          const plunge = seg(t, T43.at[3] + 0.1, T43.at[3] + 1.2, ease.io);
          const free = seg(t, T43.at[3] + 1.0, T43.at[3] + 4.0, ease.io);
          const loopV: HerdView = { trail: LOOP, head: lerp(BANK, MID, swim) + TAU * LOOP_R * 1.05 * knot, length: L, width: 30, life: f.life, place: current };
          const lineV: HerdView = { trail: STRAIGHT, head: lerp(MID + 140, MID + 420, free), length: L, width: 28, life: f.life, place: current };
          const placed = HERD.map((b) => {
            const p = placeBeast(b, loopV);
            if (free <= 0) return p;
            const q = placeBeast(b, lineV);
            return { x: lerp(p.x, q.x, free), y: lerp(p.y, q.y, free), a: free > 0.5 ? q.a : p.a, wet: lerp(p.wet, q.wet, free) };
          });
          herdAt(c, placed, 0.7);
          // riders on the near bank, and one who plunges in
          drawCrew(c, { trail: STRAIGHT, head: BANK + 40, length: L, width: 30, life: f.life }, { lit: () => 0.3, crew: CREW.filter((r) => r.role === 'swing') });
          if (plunge > 0) {
            const ring: [number, number] = [RIVER_X(330) + LOOP_R * 0.2, 330 - LOOP_R * 0.4];
            const x = lerp(RIVER_X(420) - RIVER_W - 30, ring[0], plunge) + 60 * free;
            const y = lerp(420, ring[1] + 40, plunge) - 30 * free;
            rider(c, x, y, -0.6, 1, 1.05);
          }
        }),
      { cut: true },
    ),

  // The far bank, quiet. One riderless horse climbs out.
  '4.4': (ctx) =>
    shot(
      ctx,
      T44,
      (c, f) =>
        framed(c, f, AR, 0.15, () => {
          const z = { s: 2.2, x: 600, y: 320 };
          c.save();
          c.translate(z.x, z.y);
          c.scale(z.s, z.s);
          c.translate(-z.x, -z.y);
          river(c, f.life, -300, 30);
          const out = seg(f.t, T44.at[0] + 0.3, T44.at[0] + 3.4, ease.io);
          const x = lerp(RIVER_X(330) - 300 - 10, RIVER_X(330) - 300 + RIVER_W + 60, out);
          horse(c, x, 336 - 8 * out, -0.08, 2.4, inRiver(x + 300, 330), seg(f.t, T44.at[0] + 3.2, T44.at[1] + 2, ease.io));
          c.restore();
          // the evening comes on
          c.fillStyle = rgba(C.night, 0.25);
          c.fillRect(0, 0, W, 900);
        }),
      { cut: true },
    ),

  // Darkness. The herd lies still. Two riders circle it in opposite directions; a soft, wordless song.
  '4.5': (ctx) =>
    shot(
      ctx,
      T45,
      (c, f) =>
        framed(c, f, AN, 0.15, () => {
          const dark = seg(f.t, 0, T45.at[1], ease.io);
          bedded(c, f.life);
          night(c, 0.55 * dark);
          const riders = seg(f.t, T45.at[1] + 0.2, T45.at[1] + 1.2, ease.out);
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
  '4.6': (ctx) =>
    shot(ctx, T46, (c, f) =>
      framed(c, f, AN, 0.15, () => {
        const flashAt = T46.at[1] + 1.4;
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
  '4.7': (ctx) =>
    shot(
      ctx,
      T47,
      (c, f) =>
        framed(c, f, AN, 0.15, () => {
          const view: HerdView = { trail: STRAIGHT, head: 1600 + 1300, length: 980, width: 34, life: f.life, run: 1, leaders: 0.6 };
          ground(c, f.life, 160);
          drawHerd(c, view);
          dust(c, 600, 330, 700, 150, 0.3);
          const race = seg(f.t, T47.at[1] + 0.3, T47.at[1] + 3.6, ease.io);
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

  // Overhead, the running line bends after the leaders and winds into a circle. It slows, tightens, and stops.
  // Dust settles. Silence.
  '4.8': (ctx) =>
    shot(
      ctx,
      T48,
      (c, f) =>
        framed(c, f, AN, 0.15, () => {
          const stop = T48.at[2] + 0.6;
          const u = seg(f.t, 0, stop);
          const head = MILL_IN - 260 + (MILL_PATH.total - MILL_IN + 260 - 40) * (1 - (1 - u) ** 2);
          const still = seg(f.t, stop - 2.4, stop, ease.io);
          const view: HerdView = { trail: MILL_PATH, head, length: 880, width: 30, life: f.life, run: 1 - still, leaders: 0.8 * (1 - still) };
          drawHerd(c, view);
          drawCrew(c, view, { lit: () => 1, alpha: () => 1 - seg(f.t, T48.at[1], T48.at[1] + 1.2), crew: [{ role: 'point', lag: 0.02, side: 1.6 }, { role: 'point', lag: 0.1, side: 1.9 }] });
          dust(c, MILL.x, MILL.y, 420, 260, 0.35 * (1 - seg(f.t, T48.at[1], stop + 1.5)) + 0.05);
          night(c, 0.35);
        }),
      { cut: true },
    ),
};
