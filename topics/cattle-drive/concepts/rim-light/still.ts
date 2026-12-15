/**
 * Concept 2, "Rim light": the pilot's language, kept pure. A dark canvas, and nothing exists
 * but what the low sun touches: the arc of a pair of horns, the line of a back, a hat brim.
 * From above the herd is a river of embers; the leaders burn brightest, the riders are stars.
 *
 *   npx tsx scripts/draw.ts topics/cattle-drive/concepts/rim-light/still.ts hero topics/cattle-drive/concepts/rim-light/1.1-hero.png
 *   npx tsx scripts/draw.ts topics/cattle-drive/concepts/rim-light/still.ts herd topics/cattle-drive/concepts/rim-light/overhead-herd.png
 */
import { TAU, clamp, lerp, prng, type Ctx } from '../../../../src/engine/draw';
import { caption, grain, herdAlong, horseTopBody, horseTopTail, riderSide, steerSide, steerSideRim, steerTopBody, steerTopHead } from '../kit';

const SCRIM: [number, number, number] = [11, 6, 18];

function glow(c: Ctx, x: number, y: number, r: number, rgb: string, a: number, squash = 1) {
  c.save();
  c.translate(x, y);
  c.scale(1, squash);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
  g.addColorStop(0, `rgba(${rgb},${a})`);
  g.addColorStop(0.5, `rgba(${rgb},${a * 0.3})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g;
  c.fillRect(-r, -r, r * 2, r * 2);
  c.restore();
}

/** A point of light with a thin flare through it, as the pilot draws a star. */
function star(c: Ctx, x: number, y: number, r: number, rgb: string, a = 1, wide = 7) {
  c.save();
  c.globalCompositeOperation = 'lighter';
  glow(c, x, y, r * 5, rgb, 0.3 * a);
  glow(c, x, y, r * 1.7, '255,244,224', 0.95 * a);
  for (const [sx, sy] of [
    [wide, 0.09],
    [0.09, Math.min(wide * 0.4, 2.6)],
  ]) {
    c.save();
    c.translate(x, y);
    c.scale(sx, sy);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, r * 2.2);
    g.addColorStop(0, `rgba(255,236,200,${0.8 * a})`);
    g.addColorStop(1, 'rgba(255,236,200,0)');
    c.fillStyle = g;
    c.fillRect(-r * 2.2, -r * 2.2, r * 4.4, r * 4.4);
    c.restore();
  }
  c.restore();
}

function canvas(c: Ctx) {
  const bg = c.createLinearGradient(0, 0, 0, 900);
  bg.addColorStop(0, '#0a0511');
  bg.addColorStop(0.6, '#170a19');
  bg.addColorStop(1, '#0b0612');
  c.fillStyle = bg;
  c.fillRect(0, 0, 1600, 900);
}

// ------------------------------------------------------------------ 1.1, the hero frame

export function hero(c: Ctx) {
  const HZ = 520;
  const SUN: [number, number] = [1120, HZ - 13];
  const rand = prng(23);
  canvas(c);
  // the low sun: one point on the edge of the world, and the air it lights
  c.globalCompositeOperation = 'lighter';
  glow(c, SUN[0], SUN[1], 1000, '232,120,70', 0.36, 0.5);
  glow(c, SUN[0], SUN[1], 460, '255,170,96', 0.42, 0.6);
  glow(c, SUN[0], HZ, 1200, '255,160,90', 0.5, 0.012); // the horizon, a hair of light
  c.globalCompositeOperation = 'source-over';
  star(c, SUN[0], SUN[1], 17, '255,190,120', 1, 22);

  const rows = [
    { y: HZ + 3, s: 0.2, n: 104, x0: 300, x1: 1400 },
    { y: HZ + 11, s: 0.28, n: 76, x0: 275, x1: 1420 },
    { y: HZ + 23, s: 0.38, n: 56, x0: 250, x1: 1440 },
    { y: HZ + 41, s: 0.52, n: 40, x0: 225, x1: 1455 },
    { y: HZ + 67, s: 0.7, n: 27, x0: 205, x1: 1465 },
    { y: HZ + 103, s: 0.93, n: 18, x0: 185, x1: 1470 },
    { y: HZ + 150, s: 1.2, n: 11, x0: 215, x1: 1420 },
  ];
  const riders: Record<number, number[]> = { 1: [1462], 4: [108], 5: [1528] };
  const lights: [number, number, number][] = [];
  rows.forEach((row, ri) => {
    const depth = ri / (rows.length - 1);
    const stand: { x: number; rider: boolean }[] = [];
    for (let i = 0; i < row.n; i++) stand.push({ x: lerp(row.x0, row.x1, (i + 0.5 + (rand() - 0.5) * 0.9) / row.n), rider: false });
    for (const x of riders[ri] ?? []) stand.push({ x, rider: true });
    stand.sort((a, b) => a.x - b.x);
    for (const st of stand) {
      const y = row.y + (rand() - 0.5) * 7 * row.s;
      const s = row.s * (0.9 + rand() * 0.2);
      const pose = { phase: rand(), head: rand() < 0.16 ? 0.5 + rand() * 0.5 : rand() * 0.18, horn: 0.85 + rand() * 0.4, stride: 0.9 };
      const near = clamp(1 - Math.abs(st.x - SUN[0]) / 1000) ** 1.5;
      c.save();
      c.translate(st.x, y);
      c.scale(s, s);
      // the body is only a darker dark: it hides the light behind it, nothing more
      c.fillStyle = `rgb(${Math.round(lerp(34, 16, depth))},${Math.round(lerp(14, 7, depth))},${Math.round(lerp(27, 17, depth))})`;
      if (st.rider) {
        // lit from behind: a halo first, then the figure over it, so only its outline glows
        c.fillStyle = '#3a1a2a';
        c.shadowColor = 'rgba(255,176,104,0.85)';
        c.shadowBlur = 6;
        riderSide(c, pose);
        c.shadowBlur = 0;
        riderSide(c, pose);
        lights.push([st.x + 4 * s, y - 104 * s, s]);
      } else {
        steerSide(c, pose);
        c.lineCap = 'round';
        // the horns catch the sun
        c.shadowColor = 'rgba(255,170,90,0.9)';
        c.shadowBlur = 7;
        c.strokeStyle = `rgba(255,228,178,${0.4 + 0.6 * near})`;
        c.lineWidth = 1.9 / Math.sqrt(s);
        steerSideRim(c, pose, { back: false });
        c.shadowBlur = 4;
        c.strokeStyle = `rgba(255,170,96,${0.12 + 0.62 * near})`;
        c.lineWidth = 1.2 / Math.sqrt(s);
        steerSideRim(c, pose, { horns: false });
        c.shadowBlur = 0;
      }
      c.restore();
    }
    // dust between the rows, lit from behind
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 12; i++) {
      const x = lerp(row.x0 - 100, row.x1 + 140, rand());
      const near = clamp(1 - Math.abs(x - SUN[0]) / 800);
      glow(c, x, row.y - 10 * row.s - rand() * 30 * row.s, (80 + rand() * 140) * (0.5 + row.s * 0.6), '255,140,76', (0.012 + 0.05 * near) * (1.1 - ri * 0.13), 0.4);
    }
    c.globalCompositeOperation = 'source-over';
  });
  // the riders: three steady lights at the herd's edges
  for (const [x, y, s] of lights) star(c, x, y, 2.6 + s * 2.4, '255,214,160', 0.95, 5);

  // dust hanging in the air
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 130; i++) {
    const x = rand() * 1600;
    const y = 240 + rand() ** 0.8 * 440;
    const near = clamp(1 - Math.hypot(x - SUN[0], (y - SUN[1]) * 1.8) / 800);
    c.fillStyle = `rgba(255,207,148,${(0.06 + 0.6 * near) * rand()})`;
    c.beginPath();
    c.arc(x, y, 0.6 + rand() * 1.4, 0, TAU);
    c.fill();
  }
  c.globalCompositeOperation = 'source-over';
  caption(c, ['A dozen riders are about to walk 3,000 half-wild cattle north.'], SCRIM, '#fff1e2', 0.85);
  grain(c, 0.045);
}

// ------------------------------------------------------------------ the overhead herd

/** The sun's side: every lit edge faces this way (north-west, so it rakes the herd's left flank). */
const SUNWARD = -2.25;

export function herd(c: Ctx) {
  const rand = prng(12);
  canvas(c);
  const S = 0.5;
  const animals = herdAlong({
    line: [
      [-300, 860],
      [40, 790],
      [330, 660],
      [560, 560],
      [820, 498],
      [1030, 388],
      [1170, 248],
      [1290, 142],
    ],
    half: 122,
    count: 176,
    gapAlong: 62,
    gapAcross: 31,
    leaders: 5,
    seed: 6,
  });
  const front = animals.filter((an) => an.lead);

  // the herd's own warmth: dust lit low, running together down the middle of the line
  c.globalCompositeOperation = 'lighter';
  for (const an of animals) glow(c, an.x, an.y, 130, '232,110,60', 0.03);
  for (const an of animals) if (rand() < 0.4) glow(c, an.x + 30 + rand() * 60, an.y + 8 + rand() * 20, 40 + rand() * 50, '255,160,96', 0.03);
  c.globalCompositeOperation = 'source-over';

  const lx = (a: number) => Math.cos(SUNWARD - a);
  const ly = (a: number) => Math.sin(SUNWARD - a);
  for (const an of [...animals].sort((p, q) => p.y - q.y)) {
    const pose = { phase: an.phase, turn: (an.r3 - 0.5) * 0.3, horn: 0.85 + an.r2 * 0.35, stride: 1 };
    const heat = an.lead ? 1 : 0.25 + an.r1 * 0.3;
    c.save();
    c.translate(an.x, an.y);
    c.rotate(an.a);
    c.scale(S, S);
    // an ember: dark, warm at the core
    const body = c.createRadialGradient(0, 0, 2, 0, 0, 46);
    body.addColorStop(0, an.lead ? '#ffd9a0' : `rgb(${Math.round(58 + heat * 30)},${Math.round(22 + heat * 10)},${Math.round(30 + heat * 4)})`);
    body.addColorStop(1, an.lead ? '#e98a46' : '#40181f');
    c.fillStyle = body;
    c.shadowColor = 'rgba(255,190,110,0.95)';
    c.shadowBlur = an.lead ? 22 : 0;
    steerTopBody(c, pose);
    c.fill();
    c.shadowBlur = 0;
    // the flank the sun reaches
    c.save();
    c.clip();
    const g = c.createLinearGradient(lx(an.a) * 20, ly(an.a) * 20, lx(an.a) * 8, ly(an.a) * 8);
    g.addColorStop(0, 'rgba(255,220,160,1)');
    g.addColorStop(0.35, `rgba(255,170,96,${an.lead ? 0.8 : 0.75})`);
    g.addColorStop(1, 'rgba(232,120,70,0)');
    c.fillStyle = g;
    c.fillRect(-60, -40, 120, 80);
    c.restore();
    // head and horns: the horns are the brightest thing an animal has
    c.fillStyle = an.lead ? '#ffc98a' : '#6a2f2a';
    c.shadowColor = 'rgba(255,176,100,0.9)';
    c.shadowBlur = an.lead ? 16 : 6;
    steerTopHead(c, { ...pose, horn: pose.horn * 1.08 }, an.lead ? '#fffaf0' : '#ffe9c2');
    c.restore();
  }
  c.shadowBlur = 0;
  // the leaders: lit
  c.globalCompositeOperation = 'lighter';
  for (const an of front) glow(c, an.x, an.y, 64, '255,190,110', 0.3);
  c.globalCompositeOperation = 'source-over';

  // the riders: stars at the corners and the edges
  const riders: { x: number; y: number; a: number; phase: number }[] = [];
  const beside = (u: number, side: number, out: number) => {
    const near = animals.filter((an) => Math.abs(an.u - u) < 0.025);
    const mid = near.reduce((n, an) => [n[0] + an.x / near.length, n[1] + an.y / near.length, n[2] + an.a / near.length], [0, 0, 0]);
    const a = mid[2];
    riders.push({ x: mid[0] - Math.sin(a) * side * out, y: mid[1] + Math.cos(a) * side * out, a: a - side * 0.1, phase: rand() });
  };
  beside(0.985, -1, 96);
  beside(0.975, 1, 104);
  beside(0.72, -1, 186);
  beside(0.7, 1, 196);
  beside(0.44, -1, 196);
  for (const r of riders) {
    c.save();
    c.translate(r.x, r.y);
    c.rotate(r.a);
    c.scale(S, S);
    c.fillStyle = '#4a2026';
    horseTopTail(c, { phase: r.phase });
    c.fill();
    horseTopBody(c, { phase: r.phase });
    c.fill();
    c.save();
    c.clip();
    const g = c.createLinearGradient(lx(r.a) * 14, ly(r.a) * 14, lx(r.a) * 2, ly(r.a) * 2);
    g.addColorStop(0, 'rgba(255,214,160,0.95)');
    g.addColorStop(1, 'rgba(255,170,100,0)');
    c.fillStyle = g;
    c.fillRect(-70, -30, 140, 60);
    c.restore();
    c.restore();
    c.shadowBlur = 0;
    star(c, r.x, r.y, 5.2, '255,214,160', 1, 6);
  }

  // dust in the air, catching light near the herd
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 260; i++) {
    const an = animals[Math.floor(rand() * animals.length)];
    const x = an.x + (rand() - 0.3) * 420;
    const y = an.y + (rand() - 0.5) * 320;
    c.fillStyle = `rgba(255,207,148,${0.05 + rand() * 0.3})`;
    c.beginPath();
    c.arc(x, y, 0.5 + rand() * 1.3, 0, TAU);
    c.fill();
  }
  c.globalCompositeOperation = 'source-over';
  caption(c, ['So the riders steer the leaders, hold the edges,', 'and let the herd walk itself.'], SCRIM);
  grain(c, 0.045);
}
